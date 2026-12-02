import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { DatabaseSync } from "node:sqlite";
import { createCatalogMysqlPool, initializeMysqlCatalog, sqlInsertImage, sqlInsertProduct } from "../src/lib/mysql-catalog-core.mjs";

if (existsSync(".env.local")) loadEnvFile(".env.local");

async function migrateCatalog() {
  const source = resolve(process.env.CATALOG_DB_PATH?.trim() || "data/catalog.sqlite");
  if (!existsSync(source)) throw new Error("SQLite source catalog was not found. Check CATALOG_DB_PATH.");
  const pool = createCatalogMysqlPool();
  let sqlite;
  try {
    sqlite = new DatabaseSync(source, { readOnly: true });
    sqlite.exec("PRAGMA busy_timeout = 5000; BEGIN");

    const products = sqlite.prepare("SELECT id, body, is_published, revision FROM catalog_products ORDER BY rowid");
    const images = sqlite.prepare("SELECT hash, bytes FROM catalog_images ORDER BY hash");
    let productCount = 0;
    let imageCount = 0;

    await initializeMysqlCatalog(pool, async (connection) => {
      for (const row of products.iterate()) {
        await connection.execute(sqlInsertProduct, [row.id, row.body, row.is_published, row.revision]);
        productCount += 1;
      }
      for (const row of images.iterate()) {
        await connection.execute(sqlInsertImage, [row.hash, Buffer.from(row.bytes)]);
        imageCount += 1;
      }
    }, true);

    console.log("Copied " + productCount + " products and " + imageCount + " uploaded photos to MySQL. The SQLite source was left intact.");
  } finally {
    try {
      sqlite?.close();
    } finally {
      await pool.end();
    }
  }
}

migrateCatalog().catch((error) => {
  console.error("Catalog migration failed. " + (error instanceof Error ? error.message : "An unexpected database error occurred."));
  process.exitCode = 1;
});
