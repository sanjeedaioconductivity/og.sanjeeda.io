#!/usr/bin/env node
/**
 * One-time LOCAL database setup for development (never touches production).
 *
 * - Connects to the local MySQL/MariaDB at DB_HOST:DB_PORT (from .env.local).
 * - If root has no password yet (fresh XAMPP), sets it to DB_PASS.
 * - Creates DB_NAME and the `sanjeedausers` table the auth API uses.
 *   (sanjeedausers is "external" to Prisma — see prisma.config.ts — so Prisma
 *   migrations do not create it.)
 *
 * Run:  node scripts/setup-local-db.mjs
 */
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const host = process.env.DB_HOST || "127.0.0.1";
const port = Number(process.env.DB_PORT) || 3306;
const user = process.env.DB_USER || "root";
const password = process.env.DB_PASS ?? "";
const database = process.env.DB_NAME || "sanjeedadb";

if (!/^(127\.0\.0\.1|localhost|::1)$/i.test(host)) {
  console.error(`[setup-local-db] Refusing to run: DB_HOST "${host}" is not local.`);
  process.exit(1);
}

async function connect(pw) {
  return mysql.createConnection({ host, port, user, password: pw, multipleStatements: false });
}

let conn;
try {
  conn = await connect(password);
  console.log(`[setup-local-db] Connected as ${user} with the password from .env.local.`);
} catch (err) {
  if (err.code === "ECONNREFUSED") {
    console.error(`[setup-local-db] Nothing is listening on ${host}:${port}. Start MySQL (XAMPP Control Panel → MySQL → Start) and run this again.`);
    process.exit(1);
  }
  if (err.code !== "ER_ACCESS_DENIED_ERROR") throw err;
  // Fresh XAMPP: root has an empty password. Set it to DB_PASS.
  conn = await connect("");
  console.log(`[setup-local-db] ${user} had no password — setting it to DB_PASS from .env.local.`);
  const [hosts] = await conn.query("SELECT Host FROM mysql.user WHERE User = ?", [user]);
  for (const { Host } of hosts) {
    await conn.query("ALTER USER ?@? IDENTIFIED BY ?", [user, Host, password]);
  }
  await conn.query("FLUSH PRIVILEGES");
  await conn.end();
  conn = await connect(password);
}

await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await conn.query(`USE \`${database}\``);
await conn.query(`
  CREATE TABLE IF NOT EXISTS sanjeedausers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NULL,
    google_id VARCHAR(255) NULL,
    reset_code VARCHAR(20) NULL,
    reset_code_expiry DATETIME NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
console.log(`[setup-local-db] Database "${database}" and table "sanjeedausers" are ready.`);
await conn.end();
