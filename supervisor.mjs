// Stable launcher. Only the child process changes during an in-app release.
import { execFile, fork } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdtempSync,
  appendFileSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
process.chdir(dirname(fileURLToPath(import.meta.url)));
const test = process.argv.includes("--test");
const root = test ? ".releases-test" : ".releases";
const file = root + "/state.json";
mkdirSync(root, { recursive: true, mode: 0o700 });
const run = promisify(execFile);
const git = async (...args) =>
  (
    await run("git", args, {
      timeout: 40000,
      maxBuffer: 4000000,
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    })
  ).stdout;
const revision = async (ref) =>
  (await git("rev-parse", "--verify", ref + "^{commit}")).trim();
const base = await revision("HEAD");
let state = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : { active: base, previous: null, notice: "Instalasi awal" };
const valid = (h) => /^[a-f0-9]{40}$/.test(h);
const runtime = [
  "src/server.ts",
  "src/wa.ts",
  "public/app.js",
  "public/style.css",
  "public/index.html",
];
const read = (hash, path) => git("show", hash + ":" + path);
async function stage(hash) {
  if (!valid(hash)) throw Error("Revisi tidak valid.");
  const manifest = JSON.parse(await read(hash, "package.json"));
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version))
    throw Error("Versi tidak valid.");
  await git("update-ref", "refs/saad/releases/" + hash, hash);
  const dir = mkdtempSync(root + "/build-");
  for (const path of runtime) {
    mkdirSync(dirname(dir + "/" + path), { recursive: true });
    writeFileSync(dir + "/" + path, await read(hash, path));
    if (/\.[jt]s$/.test(path))
      await run(process.execPath, ["--check", dir + "/" + path]);
  }
  return { dir, version: manifest.version, hash };
}
async function check() {
  const url = (await git("config", "--get", "remote.origin.url")).trim();
  if (
    !/^(https:\/\/github\.com\/|git@github\.com:)rullyperdhana\/saadwa(\.git)?$/.test(
      url,
    )
  )
    throw Error("Origin harus rullyperdhana/saadwa.");
  await git("fetch", "--no-tags", "origin", "refs/heads/main");
  const hash = await revision("FETCH_HEAD");
  await git("merge-base", "--is-ancestor", state.active, hash).catch(() => {
    throw Error("Riwayat main bercabang. Periksa manual.");
  });
  const paths = (
    await git("diff", "--name-only", "-z", "--no-renames", base, hash, "--")
  )
    .split("\0")
    .filter(Boolean);
  const deployment = paths.filter((path) =>
    /^deploy\/[a-zA-Z0-9_-]+\.(service|timer|conf)$/.test(path),
  );
  const blocked = paths.filter(
    (path) =>
      !runtime.includes(path) &&
      !deployment.includes(path) &&
      !/^((docs|tests|mockup|integrations)\/|[^/]+\.md$|package(-lock)?\.json$)/.test(
        path,
      ),
  );
  for (const name of ["package.json", "package-lock.json"]) {
    const normalize = async (h) => {
      const m = JSON.parse(await read(h, name));
      delete m.version;
      if (m.packages?.[""]) delete m.packages[""].version;
      return JSON.stringify(m);
    };
    if ((await normalize(base)) !== (await normalize(hash))) blocked.push(name);
  }
  return {
    hash,
    blocked,
    deployment,
    version: JSON.parse(await read(hash, "package.json")).version,
  };
}
function record(next) {
  writeFileSync(file + ".tmp", JSON.stringify(next), { mode: 0o600 });
  renameSync(file + ".tmp", file);
  state = next;
  try {
    appendFileSync(
      root + "/history.jsonl",
      JSON.stringify({ at: new Date(), ...next }) + "\n",
    );
  } catch {
    console.error("Riwayat rilis tidak dapat dicatat");
  }
}
let child,
  busy = false,
  changing = false,
  closing = false,
  current;
async function launch(build) {
  const p = fork(resolve(build.dir, "src/server.ts"), test ? ["--test"] : [], {
    env: { ...process.env, SAAD_REV: build.hash },
  });
  child = p;
  p.on("message", (m) => {
    if (m?.op && child === p) void command(p, m);
  });
  p.once("exit", (code) => {
    if (!changing && !closing && child === p) process.exit(code || 1);
  });
  for (let i = 0; i < 60 && p.exitCode === null && !p.signalCode; i++) {
    await wait(250);
    try {
      const res = await fetch(
        "http://127.0.0.1:" + (test ? 15053 : 5053) + "/healthz",
        { signal: AbortSignal.timeout(1000) },
      );
      const body = await res.json();
      if (
        body.revision === build.hash &&
        body.status === "ok" &&
        p.exitCode === null
      ) {
        current = build;
        return;
      }
    } catch {}
  }
  throw Error("Pemeriksaan kesehatan gagal.");
}
async function stop() {
  const p = child;
  if (!p || p.exitCode !== null || p.signalCode) return;
  const exited = once(p, "exit");
  p.kill("SIGTERM");
  const timer = setTimeout(() => p.kill("SIGKILL"), 45000);
  try {
    await exited;
  } finally {
    clearTimeout(timer);
  }
}
async function swap(target, op) {
  changing = true;
  const before = current;
  try {
    await stop();
    await launch(target);
    record({
      active: target.hash,
      previous: before.hash,
      notice: op === "rollback" ? "Rollback berhasil" : "Pembaruan berhasil",
    });
  } catch {
    await stop();
    await launch(before);
    record({
      ...state,
      notice: "Aktivasi gagal. Versi sebelumnya dipulihkan.",
    });
  } finally {
    changing = false;
    busy = false;
  }
}
async function command(p, { op, id, hash }) {
  const reply = (result) => {
    if (p.connected) p.send({ id, result });
  };
  if (busy || !current)
    return reply({ error: "Proses rilis sedang berjalan." });
  busy = true;
  let swapping = false;
  try {
    const meta = { ...state, version: current.version };
    if (op === "status") return reply(meta);
    if (op === "check") return reply({ ...meta, remote: await check() });
    if (!["update", "rollback"].includes(op) || !valid(hash))
      throw Error("Periksa versi terlebih dahulu.");
    if (
      (await git("status", "--porcelain", "--untracked-files=no")).trim() ||
      (await revision("HEAD")) !== base
    )
      throw Error("Ada perubahan lokal. Tinjau terlebih dahulu.");
    if (op === "update") {
      const remote = await check();
      if (
        remote.hash !== hash ||
        remote.blocked.length ||
        hash === state.active
      )
        throw Error("Periksa kembali target pembaruan.");
    } else if (hash !== state.previous) throw Error("Rollback tidak tersedia.");
    const build = await stage(hash);
    reply({ restarting: true });
    swapping = true;
    setTimeout(() => swap(build, op).catch(() => process.exit(1)), 700);
  } catch (e) {
    reply({
      error:
        e.code || e.stderr
          ? "Periksa akses Git, revisi dan sintaks rilis."
          : e.message,
    });
  } finally {
    if (!swapping) busy = false;
  }
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    closing = true;
    await stop();
    process.exit(0);
  });
changing = true;
try {
  await launch(await stage(state.active));
} catch (e) {
  await stop();
  throw e;
}
changing = false;
