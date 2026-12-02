import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

export function createCatalogMysqlPool() {
  let url;
  try { url = new URL(process.env.MYSQL_URL ?? ""); } catch {
    throw new Error("Set MYSQL_URL to a valid MySQL connection URL.");
  }
  if (url.protocol !== "mysql:" || !url.hostname || !url.username || !/^\/[^/]+$/.test(url.pathname) || url.search || url.hash) {
    throw new Error("MYSQL_URL must include a MySQL username, hostname, and database name without query parameters.");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  const loopback = ["localhost", "127.0.0.1", "::1"].includes(host);
  const caFile = process.env.MYSQL_CA_FILE?.trim();
  const publicKeyFile = process.env.MYSQL_PUBLIC_KEY_FILE?.trim();
  return mysql.createPool({
    host,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: !loopback || caFile ? { ca: caFile ? readFileSync(/* turbopackIgnore: true */ caFile) : undefined, rejectUnauthorized: true, verifyIdentity: true } : undefined,
    serverPublicKey: publicKeyFile ? readFileSync(/* turbopackIgnore: true */ publicKeyFile) : undefined,
    charset: "utf8mb4",
    connectionLimit: 8,
    queueLimit: 32,
    connectTimeout: 8000,
  });
}

/**
 * @template T
 * @param {import("mysql2/promise").Pool} pool
 * @param {(connection: import("mysql2/promise").PoolConnection) => Promise<T>} operation
 */
export async function withMysqlTransaction(pool, operation) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    try {
      const result = await operation(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback().catch(() => {});
      throw error;
    }
  } finally {
    connection.release();
  }
}

/**
 * @param {import("mysql2/promise").Pool} pool
 * @param {(connection: import("mysql2/promise").PoolConnection) => Promise<void>} populate
 * @param {boolean} [requireEmpty]
 */
export async function initializeMysqlCatalog(pool, populate, requireEmpty = false) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS catalog_products (
      id VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
      sort_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE,
      body JSON NOT NULL,
      is_published TINYINT UNSIGNED NOT NULL,
      revision INT UNSIGNED NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS catalog_images (
      hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
      bytes LONGBLOB NOT NULL
    ) ENGINE=InnoDB
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS catalog_setup (
      version INT UNSIGNED PRIMARY KEY
    ) ENGINE=InnoDB
  `);

  const [versions] = await pool.query("SELECT version FROM catalog_setup WHERE version = 1");
  if (Array.isArray(versions) && versions.length) {
    if (requireEmpty) throw new Error("The MySQL catalog already exists. Use an empty target database for migration.");
    return;
  }

  await withMysqlTransaction(pool, async (connection) => {
    const [result] = await connection.execute("INSERT IGNORE INTO catalog_setup (version) VALUES (1)");
    if (!("affectedRows" in result) || result.affectedRows !== 1) {
      if (requireEmpty) throw new Error("The MySQL catalog already exists. Use an empty target database for migration.");
      return;
    }

    const [rows] = await connection.query("SELECT EXISTS(SELECT 1 FROM catalog_products) OR EXISTS(SELECT 1 FROM catalog_images) AS has_catalog");
    if (Array.isArray(rows) && Number(/** @type {{has_catalog?: number}} */ (rows[0]).has_catalog)) {
      throw new Error("The MySQL catalog contains existing rows. Use an empty database.");
    }
    await populate(connection);
  });
}

export const sqlInsertProduct = "INSERT INTO catalog_products (id, body, is_published, revision) VALUES (?, ?, ?, ?)";
export const sqlInsertImage = "INSERT INTO catalog_images (hash, bytes) VALUES (?, ?)";
