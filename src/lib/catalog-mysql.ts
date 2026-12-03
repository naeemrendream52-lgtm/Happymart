import "server-only";

import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { products as seedProducts } from "@/lib/catalog";
import type { Product } from "@/lib/catalog";
import type { CatalogImage, CatalogListing } from "@/lib/catalog-records";
import { mediaUrl } from "@/lib/catalog-records";
import { menswearCatalogVersion, retiredSampleIds } from "@/lib/catalog-upgrade";
import { createCatalogMysqlPool, initializeMysqlCatalog, sqlInsertImage, sqlInsertProduct, withMysqlTransaction } from "./mysql-catalog-core.mjs";

type ProductRow = RowDataPacket & { body: string; is_published: number; revision: number };
type ImageRow = RowDataPacket & { bytes: Buffer };
const columns = "CAST(body AS CHAR CHARACTER SET utf8mb4) AS body, is_published, revision";
let ready: Promise<Pool> | undefined;

function catalogPool() {
  if (ready) return ready;
  const pool = createCatalogMysqlPool();
  ready = initializeMysqlCatalog(pool, async (connection) => {
    for (const product of seedProducts) {
      await connection.execute(sqlInsertProduct, [product.id, JSON.stringify(product), 1, 1]);
    }
  }).then(async () => {
    const [applied] = await pool.execute<RowDataPacket[]>("SELECT version FROM catalog_setup WHERE version = ?", [menswearCatalogVersion]);
    if (!applied.length) {
      await withMysqlTransaction(pool, async (connection) => {
        const [version] = await connection.execute<ResultSetHeader>("INSERT IGNORE INTO catalog_setup (version) VALUES (?)", [menswearCatalogVersion]);
        if (!version.affectedRows) return;

        const placeholders = retiredSampleIds.map(() => "?").join(", ");
        await connection.execute(
          "UPDATE catalog_products SET is_published = 0, revision = revision + 1 WHERE revision = 1 AND is_published = 1 AND id IN (" + placeholders + ")",
          [...retiredSampleIds],
        );
        for (const product of seedProducts) {
          await connection.execute(sqlInsertProduct + " ON DUPLICATE KEY UPDATE id = catalog_products.id", [product.id, JSON.stringify(product), 1, 1]);
        }
      });
    }
    return pool;
  }).catch(async (error: unknown) => {
    await pool.end().catch(() => {});
    ready = undefined;
    throw error;
  });
  return ready;
}

function fromRow(row: ProductRow): CatalogListing {
  return { product: JSON.parse(row.body) as Product, published: row.is_published === 1, revision: row.revision };
}

export async function getPublishedProducts() {
  const [rows] = await (await catalogPool()).query<ProductRow[]>(
    "SELECT " + columns + " FROM catalog_products WHERE is_published = 1 ORDER BY sort_id",
  );
  return rows.map((row) => fromRow(row).product);
}

export async function getPublishedProduct(id: string) {
  const [rows] = await (await catalogPool()).execute<ProductRow[]>(
    "SELECT " + columns + " FROM catalog_products WHERE id = ? AND is_published = 1", [id],
  );
  return rows[0] ? fromRow(rows[0]).product : undefined;
}

export async function getCatalogListings() {
  const [rows] = await (await catalogPool()).query<ProductRow[]>(
    "SELECT " + columns + " FROM catalog_products ORDER BY sort_id DESC",
  );
  return rows.map(fromRow);
}

export async function getCatalogListing(id: string) {
  const [rows] = await (await catalogPool()).execute<ProductRow[]>(
    "SELECT " + columns + " FROM catalog_products WHERE id = ?", [id],
  );
  return rows[0] ? fromRow(rows[0]) : undefined;
}

export async function getCatalogImage(hash: string, isAdmin: boolean) {
  const url = mediaUrl(hash);
  const [rows] = await (await catalogPool()).execute<ImageRow[]>(`
    SELECT bytes FROM catalog_images WHERE hash = ? AND (
      ? = 1 OR EXISTS (
        SELECT 1 FROM catalog_products WHERE is_published = 1
          AND (JSON_UNQUOTE(JSON_EXTRACT(body, '$.image')) = ? OR JSON_UNQUOTE(JSON_EXTRACT(body, '$.detailImage')) = ?)
      )
    )
  `, [hash, Number(isAdmin), url, url]);
  return rows[0] ? { bytes: rows[0].bytes } : undefined;
}

export async function saveCatalogListing(product: Product, published: boolean, revision: number | undefined, images: CatalogImage[]) {
  return withMysqlTransaction(await catalogPool(), async (connection) => {
    const body = JSON.stringify(product);
    if (revision === undefined) {
      try {
        await connection.execute(sqlInsertProduct, [product.id, body, Number(published), 1]);
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") return false;
        throw error;
      }
    } else {
      const [result] = await connection.execute<ResultSetHeader>(
        "UPDATE catalog_products SET body = ?, is_published = ?, revision = revision + 1 WHERE id = ? AND revision = ?",
        [body, Number(published), product.id, revision],
      );
      if (result.affectedRows !== 1) return false;
    }

    for (const image of images) {
      await connection.execute(sqlInsertImage + " ON DUPLICATE KEY UPDATE hash = catalog_images.hash", [image.hash, image.bytes]);
    }
    return true;
  });
}
