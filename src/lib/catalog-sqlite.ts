import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { products as seedProducts } from "@/lib/catalog";
import type { Product } from "@/lib/catalog";
import type { CatalogImage, CatalogListing } from "@/lib/catalog-records";
import { mediaUrl } from "@/lib/catalog-records";
import { menswearCatalogVersion, retiredSampleIds } from "@/lib/catalog-upgrade";

type ProductRow = { body: string; is_published: number; revision: number };

let instance: DatabaseSync | undefined;

function catalogDatabase() {
  if (instance) return instance;

  const configuredPath = process.env.CATALOG_DB_PATH?.trim();
  const path = configuredPath ? resolve(/* turbopackIgnore: true */ configuredPath) : resolve("data", "catalog.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;");
    db.exec(`
      CREATE TABLE IF NOT EXISTS catalog_products (
        id TEXT PRIMARY KEY,
        body TEXT NOT NULL,
        is_published INTEGER NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1
      ) STRICT;
      CREATE TABLE IF NOT EXISTS catalog_images (
        hash TEXT PRIMARY KEY,
        bytes BLOB NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS catalog_setup (version INTEGER PRIMARY KEY) STRICT;
    `);
    if (!db.prepare("SELECT version FROM catalog_setup WHERE version = 1").get()) {
      transaction(db, () => {
        if (!db.prepare("SELECT version FROM catalog_setup WHERE version = 1").get()) {
          const insert = db.prepare("INSERT INTO catalog_products (id, body, is_published) VALUES (?, ?, 1)");
          for (const product of seedProducts) insert.run(product.id, JSON.stringify(product));
          db.exec("INSERT INTO catalog_setup (version) VALUES (1)");
        }
      });
    }
    if (!db.prepare("SELECT version FROM catalog_setup WHERE version = ?").get(menswearCatalogVersion)) {
      transaction(db, () => {
        const version = db.prepare("INSERT OR IGNORE INTO catalog_setup (version) VALUES (?)").run(menswearCatalogVersion);
        if (!version.changes) return;

        const placeholders = retiredSampleIds.map(() => "?").join(", ");
        db.prepare("UPDATE catalog_products SET is_published = 0, revision = revision + 1 WHERE revision = 1 AND is_published = 1 AND id IN (" + placeholders + ")")
          .run(...retiredSampleIds);

        const insert = db.prepare("INSERT INTO catalog_products (id, body, is_published) VALUES (?, ?, 1) ON CONFLICT (id) DO NOTHING");
        for (const product of seedProducts) insert.run(product.id, JSON.stringify(product));
      });
    }
  } catch (error) {
    db.close();
    throw error;
  }
  instance = db;
  return db;
}

function transaction<T>(db: DatabaseSync, change: () => T) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = change();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getPublishedProducts(): Product[] {
  return catalogDatabase().prepare("SELECT body FROM catalog_products WHERE is_published = 1 ORDER BY rowid")
    .all().map(({ body }) => JSON.parse(String(body)) as Product);
}

export function getPublishedProduct(id: string): Product | undefined {
  const row = catalogDatabase().prepare("SELECT body FROM catalog_products WHERE id = ? AND is_published = 1").get(id);
  return row ? JSON.parse(String(row.body)) as Product : undefined;
}

function fromRow(row: ProductRow): CatalogListing {
  return { product: JSON.parse(row.body) as Product, published: row.is_published === 1, revision: row.revision };
}

export function getCatalogListings() {
  return (catalogDatabase().prepare("SELECT body, is_published, revision FROM catalog_products ORDER BY rowid DESC").all() as ProductRow[]).map(fromRow);
}

export function getCatalogListing(id: string) {
  const row = catalogDatabase().prepare("SELECT body, is_published, revision FROM catalog_products WHERE id = ?").get(id) as ProductRow | undefined;
  return row ? fromRow(row) : undefined;
}

export function getCatalogImage(hash: string, isAdmin: boolean) {
  const db = catalogDatabase();
  const url = mediaUrl(hash);
  const live = db.prepare(`
    SELECT 1 FROM catalog_products WHERE is_published = 1
      AND (json_extract(body, '$.image') = ? OR json_extract(body, '$.detailImage') = ?)
    LIMIT 1
  `).get(url, url);
  if (!live && !isAdmin) return undefined;
  const row = db.prepare("SELECT bytes FROM catalog_images WHERE hash = ?").get(hash);
  return row ? { bytes: row.bytes as Uint8Array } : undefined;
}

export function saveCatalogListing(product: Product, published: boolean, revision: number | undefined, images: CatalogImage[]) {
  const db = catalogDatabase();
  return transaction(db, () => {
    const updated = revision === undefined
      ? db.prepare("INSERT INTO catalog_products (id, body, is_published) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING")
          .run(product.id, JSON.stringify(product), Number(published))
      : db.prepare("UPDATE catalog_products SET body = ?, is_published = ?, revision = revision + 1 WHERE id = ? AND revision = ?")
          .run(JSON.stringify(product), Number(published), product.id, revision);
    if (!updated.changes) return false;

    const insert = db.prepare("INSERT OR IGNORE INTO catalog_images (hash, bytes) VALUES (?, ?)");
    for (const image of images) insert.run(image.hash, image.bytes);
    return true;
  });
}
