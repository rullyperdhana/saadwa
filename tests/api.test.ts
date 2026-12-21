import test from "node:test";
import assert from "node:assert/strict";
process.loadEnvFile(".env.test");
const origin = "http://127.0.0.1:15053";
let cookie = "";
function call(path: string, body?: object, source = origin) {
  return fetch(origin + "/api/" + path, {
    headers: { cookie, origin: source, "content-type": "application/json" },
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
  });
}
test("Isolasi sesi dan validasi simulasi SAAD", async () => {
  assert.equal((await call("state")).status, 401);
  assert.equal((await call("login", {}, "http://example.invalid")).status, 403);
  const { setup } = await (await call("session")).json();
  const login = await call("login", {
    setup,
    name: "Admin Uji",
    password: process.env.SAAD_TEST_PASSWORD,
  });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie")!.split(";")[0];
  try {
    const data = {
      app: 1,
      device: 1,
      key: crypto.randomUUID(),
      recipient: "Operator uji",
      title: "Tes",
      body: "Simulasi",
    };
    for (const device of [3, 999999])
      assert.equal((await call("simulate", { ...data, device })).status, 409);
    assert.equal(
      (await call("simulate", { ...data, app: 2, device: 3 })).status,
      409,
    );
    assert.equal((await call("simulate", data)).status, 200);
    assert.equal((await call("simulate", data)).status, 409);
    assert.equal((await (await call("state")).json()).messages[0].title, "Tes");
  } finally {
    await call("logout", {});
  }
  assert.equal((await call("state")).status, 401);
});

test("API, dua perangkat, antrean, isolasi aplikasi dan pencabutan", async () => {
  const login = await call("login", {
    password: process.env.SAAD_TEST_PASSWORD,
  });
  cookie = login.headers.get("set-cookie")!.split(";")[0];
  const token = async (app: number) =>
    (await (await call("key", { app })).json()).secret;
  const a = await token(1),
    b = await token(2);
  const devices = (secret: string) =>
    fetch(origin + "/api/v1/devices", {
      headers: { authorization: "Bearer " + secret },
    });
  const send = (secret: string, payload?: object, id?: number) =>
    fetch(origin + "/api/v1/messages" + (id ? "/" + id : ""), {
      method: id ? "GET" : "POST",
      headers: {
        authorization: "Bearer " + secret,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  const msg = {
    device: 1,
    key: crypto.randomUUID(),
    to: "628000000000",
    message: "Tes lokal",
  };
  try {
    assert.equal((await send("bad", msg)).status, 401);
    assert.equal((await devices("bad")).status, 401);
    const allowed = (await (await devices(b)).json()).devices;
    assert.deepEqual(allowed.map((device: { id: number }) => device.id), [2, 3]);
    assert.deepEqual(Object.keys(allowed[0]).sort(), ["id", "name", "online"]);
    assert.equal(allowed[0].online, false);
    assert.equal((await send(b, msg)).status, 403);
    assert.equal((await send(a, { ...msg, to: "xyz" })).status, 400);
    assert.equal((await send(a, msg)).status, 409);
    for (const device of [1, 2])
      assert.equal(
        (await (await call("wa", { device, action: "start" })).json()).state,
        "Uji",
      );
    assert.equal((await (await devices(a)).json()).devices[0].online, true);
    const r = await send(a, msg);
    assert.equal(r.status, 202);
    const { id } = await r.json();
    assert.ok(id);
    assert.equal((await (await send(a, msg)).json()).id, id);
    assert.equal((await send(a, { ...msg, message: "lain" })).status, 409);
    assert.equal((await send(b, undefined, id)).status, 404);
    assert.equal((await send(b, { ...msg, device: 2 })).status, 202);
    await new Promise((r) => setTimeout(r, 1100));
    assert.equal((await (await send(a, undefined, id)).json()).status, "sent");
    await call("key", { app: 1, revoke: true });
    assert.equal((await devices(a)).status, 401);
    assert.equal((await send(a, msg)).status, 401);
  } finally {
    for (const device of [1, 2]) {
      await call("wa", { device, action: "stop" });
      await call("key", { app: device, revoke: true });
    }
    await call("logout", {});
  }
});
