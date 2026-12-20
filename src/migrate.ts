import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
const c = await mysql.createConnection({
  host: "127.0.0.1",
  port: Number(process.env.SAAD_DB_PORT || 8889),
  user: "root",
  password: process.env.MYSQL_PWD,
});
try {
  for (const db of ["saad_whatsapp", "saad_whatsapp_test"]) {
    await c.query("USE ??", [db]);
    for (const sql of readFileSync("stage3.sql", "utf8").split(";"))
      if (sql.trim()) await c.query(sql);
    console.log(db, "OK");
  }
} finally {
  await c.end();
}
