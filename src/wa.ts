import wa from "whatsapp-web.js";
import qr from "qrcode";
import { mkdirSync, existsSync } from "node:fs";
import type mysql from "mysql2/promise";
type Slot = {
  client?: wa.Client;
  state: string;
  qr?: string;
  sender?: string;
  busy?: boolean;
};
const root = ".saad-sessions";
const slots = new Map<number, Slot>();
const test = process.argv.includes("--test");
export function info(id: number) {
  const s = slots.get(id);
  return { state: s?.state || "Offline", sender: s?.sender, qr: s?.qr };
}
export async function control(id: number, action: string) {
  const old = slots.get(id);
  if (old?.busy) throw Error("Perangkat sedang digunakan.");
  if (action === "stop" || action === "logout") {
    if (!old?.client) {
      slots.delete(id);
      return;
    }
    old.busy = true;
    try {
      if (action === "logout") await old.client.logout();
      else await old.client.destroy();
      slots.delete(id);
    } finally {
      old.busy = false;
    }
    return;
  }
  if (old?.client) return;
  const s: Slot = { state: "Menghubungkan" };
  slots.set(id, s);
  if (test) {
    s.state = "Uji";
    s.sender = "test-" + id;
    return;
  }
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const auth = new wa.LocalAuth({ clientId: String(id), dataPath: root });
  const client = new wa.Client({
    authStrategy: auth,
    puppeteer: {
      headless: true,
      executablePath:
        process.env.SAAD_CHROME ||
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    },
    webVersionCache: { type: "none" },
    qrMaxRetries: 5,
    authTimeoutMs: 75000,
  });
  // whatsapp-web.js 1.34 uses the former Puppeteer Browser.isConnected() API.
  auth.afterBrowserInitialized = async () => {
    const browser = client.pupBrowser;
    if (browser && !("isConnected" in browser))
      Object.defineProperty(browser, "isConnected", {
        value: () => browser.connected,
      });
    if (slots.get(id) !== s) await client.destroy();
  };
  s.client = client;
  function failed() {
    if (s.client !== client) return;
    s.state = "Terputus";
    s.qr = undefined;
    s.sender = undefined;
    s.client = undefined;
    void client.destroy().catch(() => {});
  }
  client.on("qr", (code) => {
    s.state = "Pindai QR";
    void qr
      .toDataURL(code, { margin: 2, width: 300 })
      .then((url) => {
        if (s.state === "Pindai QR") s.qr = url;
      })
      .catch(failed);
  });
  client.on("authenticated", () => {
    s.qr = undefined;
    s.state = "Memuat sesi";
  });
  client.on("ready", () => {
    s.sender = client.info.wid.user;
    s.qr = undefined;
    s.state = "Online";
    client.pupBrowser?.once("disconnected", failed);
  });
  client.on("auth_failure", failed);
  client.on("disconnected", failed);
  void client.initialize().catch(failed);
}
let active = false,
  stopping = false;
export async function drain() {
  stopping = true;
  while (active) await new Promise((r) => setTimeout(r, 100));
  await Promise.allSettled(
    Array.from(slots.values(), (s) => s.client?.destroy()),
  );
}
export async function worker(db: mysql.Pool) {
  const [known] = await db.query<mysql.RowDataPacket[]>(
    "SELECT id FROM devices",
  );
  if (!test)
    for (const { id } of known)
      if (existsSync(root + "/session-" + id + "/Default/IndexedDB"))
        await control(id, "start");
  await db.query(
    "UPDATE outbox SET status='unknown',reason='Proses terhenti, periksa WhatsApp' WHERE status='sending'",
  );

  setInterval(
    async () => {
      if (active || stopping) return;
      active = true;
      try {
        await db.query(
          "UPDATE outbox SET status='failed',reason='Antrean kedaluwarsa' WHERE status='queued' AND created_at<UTC_TIMESTAMP()+INTERVAL 8 HOUR-INTERVAL 1 HOUR",
        );
        for (const [id, s] of slots) {
          if (stopping) break;
          if (!s.sender || s.busy) continue;
          const [jobs] = await db.execute<mysql.RowDataPacket[]>(
            "SELECT * FROM outbox WHERE device_id=? AND status='queued' ORDER BY id LIMIT 1",
            [id],
          );
          const job = jobs[0];
          if (!job || s.busy) continue;
          s.busy = true;
          try {
            const [r] = await db.execute<mysql.ResultSetHeader>(
              "UPDATE outbox o SET status='sending' WHERE id=? AND status='queued' AND sender=? AND EXISTS(SELECT 1 FROM app_devices l WHERE l.app_id=o.app_id AND l.device_id=o.device_id)",
              [job.id, s.sender || ""],
            );
            if (!r.affectedRows) {
              await db.execute(
                "UPDATE outbox SET status='failed',reason='Perangkat atau izin berubah' WHERE id=? AND status='queued'",
                [job.id],
              );
              continue;
            }
            let result = "sent";
            try {
              if (!test) {
                const msg = await Promise.race([
                  s.client!.sendMessage(job.recipient + "@c.us", job.body, {
                    linkPreview: false,
                    sendSeen: false,
                  }),
                  new Promise<null>((resolve) =>
                    setTimeout(() => resolve(null), 30000).unref(),
                  ),
                ]);
                if (!msg?.id) result = "unknown";
              }
            } catch {
              result = "unknown";
            }
            await db.execute("UPDATE outbox SET status=?,reason=? WHERE id=?", [
              result,
              result === "unknown"
                ? "Periksa WhatsApp sebelum mencoba lagi"
                : null,
              job.id,
            ]);
          } finally {
            s.busy = false;
          }
        }
      } catch {
        console.error("Antrean SAAD tertunda");
      } finally {
        active = false;
      }
    },
    test ? 300 : 4000,
  );
}
