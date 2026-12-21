import { drain } from "./wa.ts";
import { control, info, worker } from "./wa.ts";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import mysql from "mysql2/promise";

const test = process.argv.includes("--test");
const port = test ? 15053 : 5053;
process.loadEnvFile(test ? ".env.test" : ".env");
const db = mysql.createPool({
  host: "127.0.0.1",
  port: Number(process.env.SAAD_DB_PORT || 8889),
  user: test ? "saad_test" : "saad_local",
  password: process.env.SAAD_DB_PASSWORD,
  database: test ? "saad_whatsapp_test" : "saad_whatsapp",
  connectionLimit: 4,
  dateStrings: true,
  decimalNumbers: true,
});
const assets: Record<string, string> = {
  "/": "index.html",
  "/app.js": "app.js",
  "/style.css": "style.css",
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = promisify(scrypt);
class Problem extends Error {
  code: number;
  constructor(msg: string, code = 400) {
    super(msg);
    this.code = code;
  }
}
function text(v: unknown, max: number) {
  if (typeof v != "string" || !v.trim() || v.trim().length > max)
    throw new Problem("Isian wajib diisi dan panjangnya harus sesuai.");
  return v.trim();
}
function id(v: unknown): number {
  if (typeof v != "number" || !Number.isSafeInteger(v) || v <= 0)
    throw new Problem("Pilihan tidak valid.");
  return v;
}
async function rows(c: mysql.PoolConnection, sql: string, args: any[] = []) {
  return (await c.execute<mysql.RowDataPacket[]>(sql, args))[0];
}
async function enqueue(c: mysql.PoolConnection, app: number, b: Data) {
  const dev = id(b.device),
    to = text(b.to, 16).replace(/^\+/, ""),
    body = text(b.message, 500),
    key = text(b.key, 36);
  if (
    !/^[1-9]\d{7,14}$/.test(to) ||
    !/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(key)
  )
    throw new Problem("Gunakan nomor internasional dan UUID.");
  await c.beginTransaction();
  if (
    !(
      await rows(
        c,
        "SELECT app_id FROM app_devices WHERE app_id=? AND device_id=? FOR UPDATE",
        [app, dev],
      )
    ).length
  )
    throw new Problem("Perangkat tidak diizinkan.", 403);
  const old = (
    await rows(c, "SELECT * FROM outbox WHERE app_id=? AND request_id=?", [
      app,
      key,
    ])
  )[0];
  if (old) {
    if (old.device_id !== dev || old.body !== body || old.recipient !== to)
      throw new Problem("UUID telah digunakan.", 409);
    await c.commit();
    return { id: old.id, status: old.status };
  }
  const sender = info(dev).sender;
  if (!sender) throw new Problem("Hubungkan WhatsApp terlebih dahulu.", 409);
  if (
    (
      await rows(
        c,
        "SELECT COUNT(*) n FROM outbox WHERE device_id=? AND created_at>NOW()-INTERVAL 1 MINUTE",
        [dev],
      )
    )[0].n >= 15
  )
    throw new Problem("Batas 15 pesan per menit.", 429);
  const [r] = await c.execute<mysql.ResultSetHeader>(
    "INSERT INTO outbox(app_id,device_id,sender,recipient,body,request_id) VALUES(?,?,?,?,?,?)",
    [app, dev, sender, to, body, key],
  );
  await c.commit();
  return { id: r.insertId, status: "queued" };
}
async function state(c: mysql.PoolConnection) {
  const apps = await rows(
    c,
    "SELECT a.*,k.suffix FROM apps a LEFT JOIN api_keys k ON a.id=k.app_id ORDER BY a.id",
  );
  const devices = await rows(c, "SELECT * FROM devices ORDER BY id");
  const links = await rows(c, "SELECT * FROM app_devices");
  const templates = await rows(c, "SELECT * FROM templates ORDER BY id");
  const messages = await rows(
    c,
    "SELECT id,app_id,device_id,title,recipient,body,status,created_at FROM messages ORDER BY id DESC LIMIT 500",
  );
  const totals = await rows(
    c,
    "SELECT app_id,DATEDIFF(CURDATE(),created_at) ago,status,COUNT(*) n FROM messages WHERE created_at>=CURDATE()-INTERVAL 29 DAY GROUP BY app_id,ago,status",
  );
  return {
    apps,
    devices: devices.map((d) => ({ ...d, wa: info(d.id).state })),
    liveTotals: await rows(
      c,
      "SELECT app_id,DATEDIFF(CURDATE(),created_at) ago,CASE WHEN status='sending' THEN 'queued' WHEN status='unknown' THEN 'failed' ELSE status END category,COUNT(*) n FROM outbox WHERE created_at>=CURDATE()-INTERVAL 29 DAY AND status<>'cancelled' GROUP BY app_id,ago,category",
    ),
    jobs: await rows(
      c,
      "SELECT id,app_id,device_id,recipient,body,status,reason,created_at FROM outbox ORDER BY status='queued' DESC,id DESC LIMIT 500",
    ),
    links,
    templates,
    messages,
    totals,
    today: (await rows(c, "SELECT CURDATE() AS d"))[0].d,
  };
}
type Data = Record<string, unknown>;
async function update(c: mysql.PoolConnection, path: string, b: Data) {
  const insert = async (sql: string, args: any[]) =>
    (await c.execute<mysql.ResultSetHeader>(sql, args))[0].insertId;
  if (path == "/api/apps" || path == "/api/links") {
    if (!Array.isArray(b.devices) || !b.devices.length)
      throw new Problem("Pilih minimal satu perangkat.");
    const ids = [...new Set(b.devices.map(id))];
    const app =
      path == "/api/apps"
        ? await insert("INSERT INTO apps(name) VALUES(?)", [text(b.name, 50)])
        : id(b.app);
    if (
      !(await rows(c, "SELECT id FROM apps WHERE id=? FOR UPDATE", [app]))
        .length
    )
      throw new Problem("Aplikasi tidak ditemukan.");
    await c.execute("DELETE FROM app_devices WHERE app_id=?", [app]);
    for (const dev of ids)
      await c.execute("INSERT INTO app_devices VALUES (?,?)", [app, dev]);
  } else if (path == "/api/devices") {
    const dev = await insert("INSERT INTO devices(name) VALUES(?)", [
      text(b.name, 50),
    ]);
    await c.execute("INSERT INTO app_devices VALUES (?,?)", [id(b.app), dev]);
  } else if (path == "/api/status") {
    if (typeof b.enabled != "boolean") throw new Problem("Status tidak valid.");
    await c.execute("UPDATE devices SET enabled=? WHERE id=?", [
      b.enabled,
      id(b.device),
    ]);
  } else if (path == "/api/templates") {
    await insert("INSERT INTO templates(name,body) VALUES(?,?)", [
      text(b.name, 50),
      text(b.body, 500),
    ]);
  } else if (path == "/api/simulate") {
    const app = id(b.app),
      dev = id(b.device),
      key = text(b.key, 36);
    if (!/^[0-9a-f-]{36}$/i.test(key))
      throw new Problem("ID permintaan tidak valid.");
    const match = await rows(
      c,
      "SELECT d.enabled FROM app_devices l JOIN devices d ON d.id=l.device_id WHERE l.app_id=? AND l.device_id=? FOR UPDATE",
      [app, dev],
    );
    if (!match[0]?.enabled)
      throw new Problem(
        "Perangkat belum terhubung atau tidak terdaftar pada aplikasi.",
        409,
      );
    await c.execute(
      "INSERT INTO messages(request_id,app_id,device_id,recipient,title,body,status) VALUES (?,?,?,?,?,?,'sent')",
      [
        key,
        app,
        dev,
        text(b.recipient, 80),
        text(b.title, 50),
        text(b.body, 500),
      ],
    );
  } else throw new Problem("Tidak tersedia.", 404);
}
let attempts: number[] = [];
const pending = new Map<string, (value: any) => void>();
process.on("message", (m: any) => pending.get(m?.id)?.(m.result));
function release(op: string, hash: unknown) {
  if (!process.send || !["check", "status", "update", "rollback"].includes(op))
    throw new Problem("Jalankan SAAD melalui npm start.", 409);
  return new Promise<any>((resolve, reject) => {
    const id = randomBytes(16).toString("hex");
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Problem("Pemeriksaan rilis melewati batas waktu.", 504));
    }, 65000);
    pending.set(id, (result) => {
      clearTimeout(timeout);
      pending.delete(id);
      resolve(result);
    });
    process.send!({ op, hash, id });
  });
}
let ready = false;
const server = createServer(async (req, res) => {
  const path = req.url || "/",
    post = req.method == "POST";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; script-src-attr 'unsafe-inline'; form-action 'self'",
  );
  const json = (obj: unknown, code = 200) => {
    res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(obj));
  };
  let c: mysql.PoolConnection | undefined;
  try {
    const external = path.startsWith("/api/v1/");
    const origin = "http://" + req.headers.host;
    if (
      !["127.0.0.1", "localhost"].some(
        (h) => req.headers.host === h + ":" + port,
      )
    )
      throw new Problem("Akses lokal saja.", 403);
    if (
      post &&
      ((external ? !!req.headers.origin : req.headers.origin !== origin) ||
        req.headers["content-type"] !== "application/json")
    )
      throw new Problem("Permintaan ditolak.", 403);
    if (!post && req.method !== "GET")
      throw new Problem("Metode tidak didukung.", 405);
    if (path === "/favicon.ico") {
      res.writeHead(204).end();
      return;
    }
    if (!post && Object.hasOwn(assets, path)) {
      const file = assets[path];
      res.setHeader(
        "Content-Type",
        (file.endsWith("js")
          ? "text/javascript"
          : file.endsWith("css")
            ? "text/css"
            : "text/html") + "; charset=utf-8",
      );
      res.end(readFileSync(new URL("../public/" + file, import.meta.url)));
      return;
    }
    let b: Data = {};
    if (post) {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 12000) throw new Problem("Data terlalu besar.", 413);
      }
      try {
        b = JSON.parse(raw);
        if (!b || Array.isArray(b) || typeof b != "object") throw Error();
      } catch {
        throw new Problem("JSON tidak valid.");
      }
    }
    c = await db.getConnection();
    await c.query("SET time_zone='+08:00'");
    if (path === "/healthz")
      return json({
        app: "SAAD WhatsApp Gateway",
        mode: test ? "test" : "whatsapp-local",
        status: ready ? "ok" : "starting",
        revision: process.env.SAAD_REV,
        database: "mysql",
      });
    if (external) {
      const bearer = req.headers.authorization?.match(
        /^Bearer (saad_[a-f0-9]{64})$/,
      )?.[1];
      const key =
        bearer &&
        (
          await rows(c, "SELECT app_id FROM api_keys WHERE digest=?", [
            hash(bearer),
          ])
        )[0];
      if (!key) throw new Problem("Kunci tidak valid.", 401);
      if (!post && path === "/api/v1/devices") {
        const devices = await rows(
          c,
          "SELECT d.id,d.name FROM devices d JOIN app_devices l ON l.device_id=d.id WHERE l.app_id=? ORDER BY d.id",
          [key.app_id],
        );
        return json({
          devices: devices.map(({ id, name }) => ({
            id,
            name,
            online: Boolean(info(id).sender),
          })),
        });
      }
      const match = path.match(/^\/api\/v1\/messages\/(\d+)$/);
      if (!post && match) {
        const job = (
          await rows(
            c,
            "SELECT id,status,reason FROM outbox WHERE app_id=? AND id=?",
            [key.app_id, match[1]],
          )
        )[0];
        if (!job) throw new Problem("Pesan tidak ditemukan.", 404);
        return json(job);
      }
      if (!post || path != "/api/v1/messages")
        throw new Problem("Tidak tersedia.", 404);
      return json(await enqueue(c, key.app_id, b), 202);
    }
    const token = hash(
      req.headers.cookie?.match(/(?:^|; *)saad_session=([a-f0-9]{64})/)?.[1] ||
        "",
    );
    const admin = (
      await rows(c, "SELECT name,password_hash FROM admin WHERE id=1")
    )[0];
    const auth =
      admin &&
      (
        await rows(
          c,
          "SELECT 1 FROM sessions WHERE digest=? AND expires>NOW()",
          [token],
        )
      ).length > 0;
    if (path === "/api/session")
      return json({ setup: !admin, name: auth ? admin.name : null });
    if (post && path === "/api/login") {
      attempts = attempts.filter((t) => t > Date.now() - 60000);
      if (attempts.length >= 8)
        throw new Problem("Tunggu satu menit sebelum mencoba lagi.", 429);
      attempts.push(Date.now());
      const pass = b.password;
      if (
        typeof pass !== "string" ||
        pass.trim().length < 12 ||
        pass.length > 128
      )
        throw new Problem("Gunakan kata sandi 12–128 karakter.");
      if (!admin && b.setup !== true)
        throw new Problem("Buat administrator dahulu.");
      if (admin && b.setup === true)
        throw new Problem("Administrator sudah tersedia.", 409);
      const salt = admin
        ? admin.password_hash.split(":")[0]
        : randomBytes(16).toString("hex");
      const derived = (await derive(pass, salt, 64)) as Buffer;
      if (
        admin &&
        !timingSafeEqual(
          derived,
          Buffer.from(admin.password_hash.split(":")[1], "hex"),
        )
      )
        throw new Problem("Kata sandi salah.", 401);
      await c.beginTransaction();
      if (!admin)
        await c.execute("INSERT INTO admin VALUES (1,?,?)", [
          text(b.name, 60),
          salt + ":" + derived.toString("hex"),
        ]);
      const secret = randomBytes(32).toString("hex");
      await c.execute("DELETE FROM sessions WHERE expires<=NOW() OR digest=?", [
        token,
      ]);
      await c.execute("INSERT INTO sessions VALUES (?,NOW()+INTERVAL 8 HOUR)", [
        hash(secret),
      ]);
      await c.commit();
      attempts = [];
      res.setHeader(
        "Set-Cookie",
        "saad_session=" +
          secret +
          "; HttpOnly; SameSite=Strict; Path=/api; Max-Age=28800",
      );
      return json({ ok: true });
    }
    if (post && path === "/api/logout") {
      await c.execute("DELETE FROM sessions WHERE digest=?", [token]);
      res.setHeader(
        "Set-Cookie",
        "saad_session=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
      );
      return json({ ok: true });
    }
    if (!auth) throw new Problem("Silakan masuk kembali.", 401);
    if (post && path === "/api/releases") {
      c.release();
      c = undefined;
      const result = await release(text(b.op, 12), b.hash);
      return json(result, result.error ? 409 : 200);
    }
    if (post && path === "/api/key") {
      const app = id(b.app);
      if (b.revoke === true) {
        await c.execute("DELETE FROM api_keys WHERE app_id=?", [app]);
        return json({ ok: true });
      }
      const secret = "saad_" + randomBytes(32).toString("hex");
      await c.execute(
        "INSERT INTO api_keys VALUES(?,?,?) ON DUPLICATE KEY UPDATE digest=?,suffix=?",
        [app, hash(secret), secret.slice(-6), hash(secret), secret.slice(-6)],
      );
      return json({ secret });
    }
    if (post && path === "/api/wa") {
      const dev = id(b.device);
      if (!(await rows(c, "SELECT id FROM devices WHERE id=?", [dev])).length)
        throw new Problem("Perangkat tidak ada.");
      const action = text(b.action, 10);
      if (!["status", "start", "stop", "logout"].includes(action))
        throw new Problem("Aksi tidak tersedia.");
      if (action !== "status")
        try {
          await control(dev, action);
        } catch {
          throw new Problem("Perangkat sedang sibuk atau sesi terputus.", 409);
        }
      return json(info(dev));
    }
    if (post && path === "/api/send")
      return json(await enqueue(c, id(b.app), b), 202);
    if (post && path === "/api/cancel") {
      const [r] = await c.execute<mysql.ResultSetHeader>(
        "UPDATE outbox SET status='cancelled' WHERE id=? AND status='queued'",
        [id(b.id)],
      );
      if (!r.affectedRows) throw new Problem("Pesan sudah diproses.", 409);
      return json({ ok: true });
    }

    await c.beginTransaction();
    if (post) await update(c, path, b);
    else if (path != "/api/state") throw new Problem("Tidak tersedia.", 404);
    const result = await state(c);
    await c.commit();
    return json(result);
  } catch (e: any) {
    if (c) await c.rollback().catch(() => {});
    if (e instanceof Problem) return json({ error: e.message }, e.code);
    if (e.code === "ER_DUP_ENTRY")
      return json({ error: "Nama atau permintaan sudah ada." }, 409);
    if (e.code === "ER_NO_REFERENCED_ROW_2")
      return json({ error: "Perangkat atau aplikasi tidak ditemukan." }, 400);
    console.error(e.code || e.name);
    json({ error: "Penyimpanan SAAD tidak tersedia." }, 503);
  } finally {
    c?.release();
  }
});
server.listen(port, "127.0.0.1", async () => {
  await worker(db);
  ready = true;
  console.log("SAAD http://127.0.0.1:" + port);
});

async function shutdown() {
  if (!ready) process.exit(0);
  ready = false;
  const closed = new Promise((resolve) => server.close(resolve));
  await Promise.all([closed, drain()]);
  await db.end();
  process.exit(0);
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
process.once("disconnect", shutdown);
