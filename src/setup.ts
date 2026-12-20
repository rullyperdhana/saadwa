import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import mysql from "mysql2/promise";
const test = process.argv.includes("--test");
const database = test ? "saad_whatsapp_test" : "saad_whatsapp";
const user = test ? "saad_test" : "saad_local";
const file = test ? ".env.test" : ".env";
if (existsSync(file) || !process.env.MYSQL_PWD)
  throw Error("Periksa file lingkungan atau akses administrator MAMP.");
const admin = await mysql.createConnection({
  host: "127.0.0.1",
  port: Number(process.env.SAAD_DB_PORT || 8889),
  user: "root",
  password: process.env.MYSQL_PWD,
});
try {
  const [existing] = await admin.execute<mysql.RowDataPacket[]>(
    "SELECT User FROM mysql.user WHERE User=?",
    [user],
  );
  if (existing.length) throw Error("Nama akun sudah dipakai.");
  const password = randomBytes(32).toString("hex");
  const schema =
    readFileSync("schema.sql", "utf8") + readFileSync("stage3.sql", "utf8");
  await admin.query(
    "CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
    [database],
  );
  await admin.query("USE ??", [database]);
  for (const sql of schema.split(";")) if (sql.trim()) await admin.query(sql);
  await admin.query("CREATE USER ?@'localhost' IDENTIFIED BY ?", [
    user,
    password,
  ]);
  await admin.query(
    "GRANT SELECT,INSERT,UPDATE,DELETE ON ??.* TO ?@'localhost'",
    [database, user],
  );
  writeFileSync(
    file,
    "SAAD_DB_PORT=" +
      (process.env.SAAD_DB_PORT || 8889) +
      "\nSAAD_DB_PASSWORD=" +
      password +
      "\n" +
      (test
        ? "SAAD_TEST_PASSWORD=" + randomBytes(24).toString("hex") + "\n"
        : ""),
    { mode: 0o600, flag: "wx" },
  );
  console.log(database, "siap");
} finally {
  await admin.end();
}
