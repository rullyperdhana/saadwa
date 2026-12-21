// Temporary local remote and disposable HTTP worker. No database or WhatsApp.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  readFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const root = mkdtempSync(tmpdir() + "/saad-release-");
process.env.GIT_AUTHOR_NAME = process.env.GIT_COMMITTER_NAME = "SAAD test";
process.env.GIT_AUTHOR_EMAIL = process.env.GIT_COMMITTER_EMAIL =
  "test@example.invalid";
const git = (cwd, ...args) =>
  execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const source = root + "/source",
  run = root + "/run";
git(root, "init", "-b", "main", source);
const save = (file, s) => writeFileSync(source + "/" + file, s);
for (const path of ["src", "public"]) mkdirSync(source + "/" + path);
for (const path of [
  "supervisor.mjs",
  "package.json",
  "package-lock.json",
  ".gitignore",
])
  copyFileSync(path, source + "/" + path);
for (const path of ["src/wa.ts", "public/style.css", "public/index.html"])
  save(path, "");
save(
  "src/server.ts",
  `import {createServer} from 'node:http'
createServer((req,res)=>{
if(req.url==='/healthz')return res.end(JSON.stringify({status:'ok',revision:process.env.SAAD_REV}))
const [,op,hash]=req.url.split('/')
process.once('message',m=>res.end(JSON.stringify(m.result)))
process.send({id:'test',op,hash})
}).listen(15053,'127.0.0.1')`,
);
function commit() {
  git(source, "add", ".");
  git(source, "commit", "-m", "test");
  return git(source, "rev-parse", "HEAD");
}
save("public/app.js", "// release one");
const a = commit();
git(root, "clone", source, run);
const url = "https://github.com/rullyperdhana/saadwa.git";
git(run, "remote", "set-url", "origin", url);
git(run, "config", "url." + source + ".insteadOf", url);
writeFileSync(run + "/.env", "test-only");
const child = spawn(process.execPath, ["supervisor.mjs", "--test"], {
  cwd: run,
  stdio: "inherit",
});
const call = async (path) =>
  (await fetch("http://127.0.0.1:15053/" + path)).json();
async function until(hash, failed = false) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode != null) throw Error("Port 15053 harus kosong");
    try {
      const s = await call("status");
      if (s.active === hash && (!failed || s.notice.includes("gagal"))) return;
    } catch {}
    await wait(150);
  }
  throw Error("Timeout " + hash);
}
try {
  await until(a);
  for (const folder of ["deploy", "docs", "integrations"])
    mkdirSync(source + "/" + folder);
  save("docs/API.md", "API");
  save("integrations/client.py", "pass");
  const configs = ["deploy/site.conf", "deploy/web.service", "deploy/web.timer"];
  for (const config of configs) save(config, "manual");
  save("public/app.js", "// release two");
  const b = commit();
  const { remote } = await call("check");
  assert.equal(remote.hash, b);
  assert.deepEqual(remote.deployment, configs);
  assert.deepEqual(remote.blocked, []);
  assert.ok((await call("update/" + b)).restarting);
  await until(b);
  for (const config of configs) assert.equal(existsSync(run + "/" + config), false);
  assert.ok((await call("rollback/" + a)).restarting);
  await until(a);
  save("src/server.ts", "process.exit(2)");
  const bad = commit();
  assert.ok((await call("update/" + bad)).restarting);
  await until(a, true);
  save("schema.sql", "-- manual");
  save("deploy/install.sh", "exit 1");
  save("supervisor.mjs", "process.exit(1)");
  const blocked = commit();
  assert.deepEqual((await call("check")).remote.blocked, [
    "deploy/install.sh",
    "schema.sql",
    "supervisor.mjs",
  ]);
  assert.ok((await call("update/" + blocked)).error);
  assert.equal(readFileSync(run + "/.env", "utf8"), "test-only");
  assert.equal(git(run, "rev-parse", "HEAD"), a);
  console.log("OK update, rollback, recovery, schema guard, .env, HEAD");
} finally {
  if (child.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
}
