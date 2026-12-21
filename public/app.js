const $ = (q) => document.querySelector(q),
  paths = {
    home: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    app: "M12 3L2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5",
    phone: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2",
    send: "M22 2L2 10l8 4 4 8zM10 14L22 2",
    chat: "M21 12a9 9 0 0 1-13 8l-6 2 2-6A9 9 0 1 1 21 12M8 10h8M8 14h5",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
    paper: "M5 2h10l5 5v15H5zM14 2v6h6M9 12h7M9 16h5",
    check: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6",
    fail: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6M12 16v.2",
    plus: "M12 5v14M5 12h14",
    next: "M9 5l7 7-7 7",
    close: "M6 6l12 12M6 18L18 6",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1",
    moon: "M20 15A9 9 0 0 1 9 3 9 9 0 1 0 20 15z",
    bell: "M5 16c3-3-2-12 7-12s4 9 7 12l1 2H4zM10 21h4M12 2v2",
    menu: "M3 6h18M3 12h18M3 18h18",
    gear: "M3 7h8M15 7h6M3 17h3M10 17h11M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    code: "M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18",
  };
const I = (k) =>
    '<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    paths[k] +
    '"/></svg>',
  ic = (k, c = "") => '<span class="ico ' + c + '">' + I(k) + "</span>",
  pill = (s, c = "green") => '<span class="pill ' + c + '">' + s + "</span>",
  btn = (t, fn, icon = "", cl = "") =>
    '<button type="button" class="' +
    cl +
    '" onclick="' +
    fn +
    '">' +
    (icon ? I(icon) : "") +
    t +
    "</button>",
  fmt = (n) => n.toLocaleString("id-ID"),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
let apps = [],
  devices = [],
  templates = [],
  messages = [],
  data,
  adminName;
async function request(path, body) {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const obj = await res.json();
  if (!res.ok) {
    if (res.status === 401 && path !== "login") location.reload();
    throw Error(obj.error);
  }
  return obj;
}
let live = true;
function hydrate(db) {
  $("#channel").textContent = live ? "WhatsApp" : "Simulasi";
  if (live) {
    db.messages = db.jobs.map((j) => ({ ...j, title: "WhatsApp #" + j.id }));
    db.totals = db.liveTotals.map((t) => ({ ...t, status: t.category }));
    db.devices.forEach((d) => {
      d.label = "WhatsApp #" + d.id;
      d.enabled = ["Online", "Uji"].includes(d.wa);
    });
  }
  data = db;
  devices = db.devices.map((d) => [esc(d.name), esc(d.label), !!d.enabled]);
  apps = db.apps.map((a) => [
    esc(a.name),
    db.links
      .filter((l) => l.app_id === a.id)
      .map((l) => db.devices.findIndex((d) => d.id === l.device_id)),
    ...["sent", "queued", "failed"].map(
      (k) =>
        db.totals.find(
          (t) => t.app_id === a.id && t.ago === 0 && t.status === k,
        )?.n || 0,
    ),
  ]);
  templates = db.templates.map((t) => [esc(t.name), esc(t.body)]);
  messages = db.messages.map((m) => [
    esc(m.title),
    db.apps.findIndex((a) => a.id === m.app_id),
    db.devices.findIndex((d) => d.id === m.device_id),
    ["sent", "queued", "failed", "sending", "unknown", "cancelled"].indexOf(
      m.status,
    ),
    m.created_at.slice(5, 16),
    esc(m.recipient),
    esc(m.body),
  ]);
}
async function save(path, body, target = view) {
  const button = modal.open
    ? modal.querySelector("button[type=submit],#ok,form .primary")
    : null;
  if (button) button.disabled = true;
  try {
    hydrate(await request(path, body));
    go(target);
    toast(
      path === "simulate"
        ? "Simulasi tersimpan. Tidak ada pesan keluar."
        : "Perubahan tersimpan.",
    );
  } catch (e) {
    if (modal.open) {
      let msg =
        modal.querySelector(".error") ||
        modal.appendChild(document.createElement("p"));
      msg.className = "error";
      msg.textContent = e.message;
    } else toast(e.message);
  } finally {
    if (button) button.disabled = false;
  }
}
function volume(ago, status = "sent") {
  return data.totals
    .filter(
      (t) =>
        t.ago === ago &&
        (!status || t.status === status) &&
        (filter < 0 || data.apps[filter].id === t.app_id),
    )
    .reduce((n, t) => n + t.n, 0);
}
const pages = [
  ["Ringkasan", "home"],
  ["Aplikasi", "app"],
  ["Perangkat", "phone"],
  ["Riwayat pesan", "chat"],
  ["Template pesan", "paper"],
  ["Integrasi API", "code"],
  ["Pengaturan", "gear"],
];
let view = 0,
  filter = -1,
  days = 7,
  dark = matchMedia("(prefers-color-scheme:dark)").matches,
  statusFilter = -1,
  timer;
const modal = $("#modal"),
  page = $("#page"),
  state = [
    "Terkirim",
    "Antrean",
    "Gagal",
    "Mengirim",
    "Perlu dicek",
    "Dibatalkan",
  ],
  colors = ["green", "amber", "red", "amber", "red", "amber"];
const opt = (a, v) =>
  a
    .map(
      (s, i) =>
        '<option value="' +
        i +
        '" ' +
        (v == i ? "selected" : "") +
        ">" +
        s +
        "</option>",
    )
    .join("");
function theme(v) {
  dark = v;
  localStorage.setItem("saad-theme", v ? "dark" : "light");
  document.body.classList.toggle("dark", v);
  $(".mode").innerHTML =
    btn("Terang", "theme(false)", "sun", v ? "" : "active") +
    btn("Gelap", "theme(true)", "moon", v ? "active" : "");
  $("#quick").innerHTML = btn("", "theme(!dark)", v ? "sun" : "moon", "bare");
  $("#quick button").ariaLabel = "Ganti tema";
}
function go(i) {
  view = i;
  document.body.classList.remove("open");
  modal.close();
  statusFilter = -1;
  render();
  scrollTo(0, 0);
}
function toast(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 3200);
}
function pop(title, body) {
  modal.innerHTML =
    '<div class="row between"><h2>' +
    title +
    "</h2>" +
    btn("×", "modal.close()", "", "bare") +
    "</div>" +
    body;
  modal.showModal();
}
function spark(i, c) {
  let vals = Array.from({ length: 7 }, (_, j) =>
      volume(6 - j, [null, "sent", "queued", "failed"][i]),
    ),
    high = Math.max(1, ...vals),
    a = vals.map((v, j) => [j * 14, 38 - (33 * v) / high].join(" ")).join(" ");
  return (
    '<svg class="spark" viewBox="0 0 84 45"><defs><linearGradient id="s' +
    i +
    '" x2="0" y2="1"><stop stop-color="' +
    c +
    '" stop-opacity=".24"/><stop offset="1" stop-color="' +
    c +
    '" stop-opacity="0"/></linearGradient></defs><path d="M' +
    a +
    ' V45H0Z" fill="url(#s' +
    i +
    ')"/><polyline points="' +
    a +
    '" stroke="' +
    c +
    '" stroke-width="2.5" fill="none" stroke-linejoin="round"/></svg>'
  );
}
function selected() {
  return apps.filter((a, i) => filter < 0 || filter == i);
}
function used() {
  return devices
    .map((d, i) => i)
    .filter((i) => filter < 0 || apps[filter][1].includes(i));
}
function stats() {
  let [sent, queue, failed] = [2, 3, 4].map((k) =>
      selected().reduce((v, a) => v + a[k], 0),
    ),
    total = sent + queue + failed;
  return (
    '<div class="stats">' +
    ["Total pesan", "Terkirim", "Dalam antrean", "Gagal"]
      .map(
        (s, i) =>
          '<div class="panel stat"><div class="row">' +
          ic(["send", "check", "clock", "fail"][i], colors[i - 1]) +
          s +
          '</div><b class="num">' +
          fmt([total, sent, queue, failed][i]) +
          "</b><small>" +
          [
            "Hari ini",
            (total ? (100 * sent) / total : 0).toFixed(1).replace(".", ",") +
              "% berhasil",
            "Menunggu",
            "Perlu dicek",
          ][i] +
          "</small>" +
          spark(i, ["#fff", "#11b98a", "#eda039", "#f3647b"][i]) +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function chart() {
  let el = $(".plot");
  if (!el) return;
  let w = el.clientWidth,
    h = el.clientHeight - 27,
    l = 42,
    step = (w - l) / (days - 1);
  let values = Array.from({ length: days }, (_, i) => volume(days - i - 1));
  let max = Math.max(4, Math.ceil(Math.max(...values) / 4) * 4),
    date = (i) => {
      let d = new Date(data.today + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() - days + i + 1);
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      });
    };
  let svg =
    '<defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#5268ff" stop-opacity=".3"/><stop offset="1" stop-color="#5268ff" stop-opacity=".01"/></linearGradient></defs>';
  for (let i = 0; i < 5; i++) {
    let y = 6 + ((h - 6) * i) / 4;
    svg +=
      '<path stroke="var(--edge)" stroke-dasharray="4 4" d="M' +
      l +
      " " +
      y +
      "H" +
      w +
      '"/><text y="' +
      (y + 4) +
      '" x="0">' +
      fmt((max * (4 - i)) / 4) +
      "</text>";
  }
  let pts = values.map((v, i) => [l + i * step, h - (v / max) * (h - 6)]),
    line = "M" + pts[0];
  pts.forEach(([x, y], i) => {
    if (i) line += " C" + [x - step / 2, pts[i - 1][1], x - step / 2, y, x, y];
  });
  svg +=
    '<path d="' +
    line +
    "V" +
    h +
    "H" +
    l +
    'Z" fill="url(#fill)"/><path d="' +
    line +
    '" stroke="var(--blue)" fill="none" stroke-width="3"/>';
  pts.forEach(([x, y], i) => {
    if (
      i == days - 1 ||
      (i % Math.ceil(days / (w < 390 ? 4 : 7)) == 0 &&
        days - i - 1 >= Math.ceil(days / (w < 390 ? 4 : 7)))
    )
      svg +=
        '<text text-anchor="' +
        (i == days - 1 ? "end" : "middle") +
        '" x="' +
        x +
        '" y="' +
        (h + 23) +
        '">' +
        date(i) +
        "</text>";
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (days == 7 ? 4 : 2) +
      '" stroke="var(--blue)" stroke-width="2" fill="var(--paper)"/>';
  });
  el.innerHTML =
    '<svg fill="var(--dim)" font-size="11">' +
    svg +
    '</svg><div class="tip" hidden></div>';
  el.onpointermove = (e) => {
    let i = Math.max(
      0,
      Math.min(
        days - 1,
        Math.round((e.clientX - el.getBoundingClientRect().left - l) / step),
      ),
    );
    let t = el.lastChild;
    t.hidden = false;
    t.style.left = Math.max(76, Math.min(w - 72, pts[i][0])) + "px";
    t.textContent = date(i) + " · " + fmt(values[i]) + " terkirim";
  };
  el.onpointerleave = () => (el.lastChild.hidden = true);
}
function listing(short = false) {
  let rows = messages
    .map((m, i) => [m, i])
    .filter(
      ([m]) =>
        (filter < 0 || filter == m[1]) &&
        (short || statusFilter < 0 || statusFilter == m[3]),
    );
  return (
    '<section class="panel"><div class="row between tabletop"><h2>' +
    (short ? "Pesan terbaru" : "Riwayat pengiriman") +
    "</h2>" +
    (short
      ? btn("Lihat semua →", "go(3)", "", "link")
      : '<select class="compact" aria-label="Status" onchange="statusFilter=+this.value;render()"><option value="-1">Semua status</option>' +
        opt(state, statusFilter) +
        "</select>") +
    '</div><div class="scroll"><table><thead><tr><th>Pesan</th><th>Aplikasi</th><th>Perangkat</th><th>Status</th><th>Bulan-Hari · WITA</th></tr></thead><tbody>' +
    rows
      .slice(0, short ? 4 : undefined)
      .map(
        ([m, i]) =>
          '<tr><td><button class="bare" style="padding:0;color:var(--ink)" onclick="detail(' +
          i +
          ')">' +
          ic("chat") +
          m[0] +
          "</button></td><td>" +
          apps[m[1]][0] +
          "</td><td>" +
          devices[m[2]][0] +
          "</td><td>" +
          pill(state[m[3]], colors[m[3]]) +
          "</td><td>" +
          m[4] +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    (!rows.length
      ? '<div class="empty">Belum ada pesan. Gunakan Pesan baru untuk memulai.</div>'
      : "") +
    "</section>"
  );
}
function dev(i) {
  let d = devices[i];
  return (
    '<div class="device row">' +
    ic("phone") +
    "<div><b>" +
    d[0] +
    "</b><small>" +
    d[1] +
    "</small></div>" +
    pill(d[2] ? "Terhubung" : "Terputus", d[2] ? "green" : "amber") +
    "</div>"
  );
}
function dashboard() {
  let ids = used();
  return (
    stats() +
    '<div class="middle"><section class="panel pad"><div class="row between"><h2>Aktivitas pesan</h2><select aria-label="Periode grafik" class="compact" onchange="days=+this.value;render()">' +
    [7, 14, 30]
      .map(
        (d) =>
          '<option value="' +
          d +
          '" ' +
          (days == d ? "selected" : "") +
          ">" +
          d +
          " hari terakhir</option>",
      )
      .join("") +
    '</select></div><div class="legend row"><span><i class="dot" style="color:var(--blue)"></i>Pesan terkirim</span></div><div class="plot"></div></section><section class="panel pad devices"><div class="row between"><h2>Perangkat</h2>' +
    btn("Kelola →", "go(2)", "", "link") +
    "</div><small>" +
    ids.filter((i) => devices[i][2]).length +
    " dari " +
    ids.length +
    " terhubung</small>" +
    ids.map(dev).join("") +
    btn("Tambah perangkat", "add(2)", "plus") +
    "</section></div>" +
    listing(true)
  );
}
function cards() {
  let list = view == 2 ? devices : view == 4 ? templates : apps;
  return (
    '<div class="cards">' +
    list
      .map(
        (a, i) =>
          '<section class="panel pad">' +
          (view == 2
            ? dev(i) +
              "<p>Dipakai oleh " +
              apps
                .filter((x) => x[1].includes(i))
                .map((x) => x[0])
                .join(", ") +
              "</p>" +
              (live
                ? btn(
                    a[2] ? "Kelola sesi" : "Tautkan WhatsApp",
                    "sessionWA(" + i + ")",
                    "phone",
                  )
                : btn(
                    a[2] ? "Putuskan simulasi" : "Hubungkan simulasi",
                    "toggleDevice(" + i + ")",
                    "phone",
                  ))
            : view == 4
              ? ic("paper") +
                "<h3>" +
                a[0] +
                "</h3><p>" +
                a[1] +
                "</p>" +
                btn("Gunakan template", "compose(" + i + ")", "send")
              : '<div class="row">' +
                ic(view == 1 ? "app" : "code") +
                "<h3>" +
                a[0] +
                "</h3></div>" +
                (view == 1
                  ? "<p>" +
                    a[1].map((j) => devices[j][0]).join(" · ") +
                    "</p><b>" +
                    fmt(a[2]) +
                    " terkirim</b>" +
                    btn("Kelola perangkat", "manage(" + i + ")", "gear") +
                    btn("Integrasi API", "api(" + i + ")", "code") +
                    btn("Buka ringkasan", "filter=" + i + ";go(0)", "", "link")
                  : "<p>Kunci API</p><code>" +
                    (data.apps[i].suffix
                      ? "••••••" + data.apps[i].suffix
                      : "Belum dibuat") +
                    "</code>" +
                    btn("Kelola API", "api(" + i + ")", "code"))) +
          "</section>",
      )
      .join("") +
    "</div>"
  );
}
function render() {
  let title = pages[view][0];
  $("nav").innerHTML = pages
    .map(
      ([t, k], i) =>
        (({ 0: "UTAMA", 3: "PESAN", 5: "SISTEM" })[i]
          ? '<div class="group">' +
            { 0: "UTAMA", 3: "PESAN", 5: "SISTEM" }[i] +
            "</div>"
          : "") +
        '<a href="#' +
        k +
        '" onclick="go(' +
        i +
        ');return false" class="' +
        (i == view ? "on" : "") +
        '">' +
        I(k) +
        t +
        ([1, 2].includes(i)
          ? '<span class="count">' +
            (i == 1 ? apps : devices).length +
            "</span>"
          : "") +
        "</a>",
    )
    .join("");
  $("#crumb").textContent = title;
  let actions =
    view == 0 || view == 3
      ? '<select aria-label="Filter aplikasi" onchange="filter=+this.value;render()"><option value="-1">Semua aplikasi</option>' +
        opt(
          apps.map((a) => a[0]),
          filter,
        ) +
        "</select>" +
        btn("Pesan baru", "compose()", "plus", "primary")
      : [1, 2, 4].includes(view)
        ? btn(
            "Tambah " + { 1: "aplikasi", 2: "perangkat", 4: "template" }[view],
            "add(" + view + ")",
            "plus",
            "primary",
          )
        : "";
  page.innerHTML =
    '<div class="intro row between"><div><h1>' +
    title +
    "</h1><p>" +
    [
      new Date(data.today + "T12:00:00Z").toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }) +
        " · " +
        selected().length +
        " aplikasi · " +
        used().length +
        " perangkat",
      "Atur perangkat pengirim untuk setiap aplikasi.",
      "Satu perangkat dapat dipakai beberapa aplikasi.",
      "Pilih pesan untuk melihat rincian dari 500 pesan terakhir.",
      "Siapkan isi pesan yang sering digunakan.",
      "Kunci API berlaku untuk WhatsApp nyata. Jangan bagikan kunci.",
      "Preferensi tampilan dan pengiriman.",
    ][view] +
    '</p></div><div class="row">' +
    actions +
    "</div></div>" +
    (view == 0
      ? dashboard()
      : view == 3
        ? listing()
        : view == 6
          ? settings()
          : cards()) +
    '<small style="margin-top:18px">SAAD WhatsApp Gateway · Lokal · ' +
    (live ? "WhatsApp · Pengiriman nyata" : "Simulasi · Tanpa pengiriman") +
    "</small>";
  chart();
}
function toggleDevice(i) {
  save("status", { device: data.devices[i].id, enabled: !devices[i][2] });
}
function notice() {
  let off = devices.filter((d) => !d[2]);
  pop(
    "Notifikasi",
    '<div class="info">' +
      (off.length
        ? off.map((d) => d[0]).join(", ") + " terputus."
        : "Semua perangkat terhubung.") +
      "</div>" +
      btn("Kelola perangkat", "go(2)", "phone") +
      btn(
        "Cek pesan gagal",
        "filter=-1;go(3);statusFilter=2;render()",
        "",
        "link",
      ),
  );
}
function detail(i) {
  let m = messages[i];
  pop(
    m[0],
    '<div class="info">' +
      apps[m[1]][0] +
      " · " +
      devices[m[2]][0] +
      "<br>Tujuan: " +
      m[5] +
      " · " +
      m[4] +
      " WITA</div>" +
      pill(state[m[3]], colors[m[3]]) +
      '<p style="margin-top:14px">' +
      (m[6] ||
        templates.find((t) => t[0] == m[0])?.[1] ||
        "Contoh pemberitahuan otomatis aplikasi.") +
      "</p>" +
      (live
        ? esc(data.messages[i].reason || "") +
          (m[3] === 1
            ? btn("Batalkan antrean", "cancelJob(" + data.messages[i].id + ")")
            : "")
        : m[3] == 2
          ? btn(
              "Pilih pengirim lain",
              "filter=messages[" + i + "][1];compose()",
              "",
              "link",
            )
          : ""),
  );
}
async function refresh() {
  const db = await request("state");
  hydrate(db);
  render();
}
async function switchMode() {
  live = !live;
  statusFilter = -1;
  await refresh();
}
async function sessionWA(i, action = "status") {
  const device = data.devices[i].id;
  if (
    action === "logout" &&
    !confirm("Keluarkan perangkat dari WhatsApp? Sesi harus ditautkan kembali.")
  )
    return;
  pop(devices[i][0], '<div id="pair" class="info">Memuat sesi…</div>');
  const el = $("#pair");
  async function poll(cmd) {
    try {
      const s = await request("wa", { device, action: cmd });
      if (!modal.open || !el.isConnected) return;
      const online = !!s.sender;
      const button = (name, act) =>
        btn(name, "sessionWA(" + i + ",'" + act + "')", "phone");
      el.innerHTML =
        "<b>" +
        esc(s.state) +
        "</b><p>Perangkat #" +
        device +
        (online ? " · +" + esc(s.sender) : "") +
        "</p>" +
        (s.qr
          ? '<img alt="QR WhatsApp" style="width:100%;max-width:300px" src="' +
            s.qr +
            '"><p>Di WhatsApp, buka Perangkat tertaut → Tautkan perangkat. Jangan bagikan kode ini.</p>'
          : "") +
        (online
          ? button("Keluar dari WhatsApp", "logout")
          : ["Offline", "Terputus"].includes(s.state)
            ? button("Hubungkan via QR", "start")
            : button("Hentikan", "stop"));
      if (!online && !["Offline", "Terputus"].includes(s.state))
        setTimeout(() => {
          if (el.isConnected && modal.open) poll("status");
        }, 2000);
      else await refresh();
    } catch (e) {
      el.textContent = e.message;
    }
  }
  await poll(action);
}
function api(i) {
  const a = data.apps[i];
  const base = "https://wa.appsaad.site/api/v1";
  pop(
    apps[i][0],
    "<p>Hubungkan backend aplikasi melalui HTTPS. Simpan kunci hanya di server aplikasi.</p>" +
      "<b>Perangkat yang diizinkan</b><br>" +
      apps[i][1]
        .map((j) => "#" + data.devices[j].id + " · " + devices[j][0] + " · " + esc(data.devices[j].wa))
        .join("<br>") +
      '<p>Uji koneksi tanpa mengirim pesan</p>' +
      '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">curl -H "Authorization: Bearer $SAAD_API_KEY" ' +
      base + "/devices</pre>" +
      '<p>Pengiriman nyata, termasuk saat tampilan dalam mode simulasi</p>' +
      '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">POST ' +
      base +
      "/messages\nAuthorization: Bearer &lt;KUNCI&gt;\nContent-Type: application/json\n\n" +
      JSON.stringify(
        {
          device: data.devices[apps[i][1][0]].id,
          key: crypto.randomUUID(),
          to: "62xxxxxxxxxx",
          message: "Ada pemberitahuan baru untuk Anda.",
        },
        null,
        2,
      ) +
      "</pre><p>Gunakan UUID baru per notifikasi dan penerima. Untuk percobaan ulang, pertahankan UUID dan isi yang sama.</p>" +
      '<p><a href="https://wa.appsaad.site/openapi.json" target="_blank" rel="noopener">Buka spesifikasi OpenAPI</a></p>' +
      btn(
        a.suffix ? "Ganti kunci" : "Buat kunci",
        "changeKey(" + i + ",false)",
      ) +
      (a.suffix ? btn("Cabut kunci", "changeKey(" + i + ",true)") : ""),
  );
}
async function changeKey(i, revoke) {
  if (
    data.apps[i].suffix &&
    !confirm("Kunci lama akan langsung berhenti berfungsi. Lanjutkan?")
  )
    return;
  try {
    const result = await request("key", { app: data.apps[i].id, revoke });
    if (revoke) modal.close();
    else
      pop(
        "Simpan kunci ini",
        "<p>Hanya ditampilkan sekali. Simpan di konfigurasi server pemanggil.</p><textarea readonly>" +
          result.secret +
          "</textarea>",
      );
    await refresh();
  } catch (e) {
    toast(e.message);
  }
}
async function cancelJob(id) {
  try {
    await request("cancel", { id });
    modal.close();
    await refresh();
  } catch (e) {
    alert(e.message);
  }
}
modal.addEventListener("close", () => {
  if (!modal.open) modal.innerHTML = "";
});
setInterval(() => {
  if (
    live &&
    data?.apps &&
    !modal.open &&
    !document.hidden &&
    [0, 2, 3].includes(view)
  )
    refresh().catch(() => {});
}, 10000);
function field(t, x) {
  return '<label class="field">' + t + x + "</label>";
}
function form(title, fields, save, caption = "Simpan") {
  pop(
    title,
    "<form>" +
      fields +
      '<small>Data disimpan di MySQL lokal. Periksa kembali sebelum menyimpan.</small><div class="row end">' +
      btn("Batal", "modal.close()") +
      '<button class="primary">' +
      caption +
      "</button></div></form>",
  );
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    save(new FormData(e.target));
  };
}
function boxes(ids) {
  return devices
    .map(
      (d, i) =>
        '<label class="device row"><input type="checkbox" name="dev" value="' +
        i +
        '" ' +
        (ids.includes(i) ? "checked" : "") +
        ">" +
        d[0] +
        "</label>",
    )
    .join("");
}
function manage(i) {
  form(apps[i][0], boxes(apps[i][1]), (fd) => {
    let ids = fd.getAll("dev").map(Number);
    if (!ids.length) return alert("Pilih minimal satu perangkat.");
    save(
      "links",
      { app: data.apps[i].id, devices: ids.map((j) => data.devices[j].id) },
      1,
    );
  });
}
function add(type) {
  let what = { 1: "aplikasi", 2: "perangkat", 4: "template" }[type];
  form(
    "Tambah " + what,
    field(
      "Nama " + what,
      '<input required maxlength="50" name="name" placeholder="Nama ' +
        what +
        '">',
    ) +
      (type == 1
        ? "<p>Pilih perangkat yang boleh digunakan aplikasi ini.</p>" + boxes([])
        : type == 2
          ? field(
              "Gunakan untuk aplikasi",
              '<select name="app">' +
                opt(
                  apps.map((a) => a[0]),
                  Math.max(filter, 0),
                ) +
                "</select>",
            )
          : field(
              "Isi template",
              '<textarea required maxlength="500" name="body"></textarea>',
            )),
    (fd) => {
      const name = fd.get("name");
      if (type == 1)
        save(
          "apps",
          { name, devices: fd.getAll("dev").map((i) => data.devices[i].id) },
          1,
        );
      if (type == 2)
        save("devices", { name, app: data.apps[fd.get("app")].id }, 2);
      if (type == 4) save("templates", { name, body: fd.get("body") }, 4);
    },
  );
}
function compose(t = -1) {
  form(
    "Pesan baru",
    field(
      "Aplikasi",
      '<select id="app" name="app">' +
        opt(
          apps.map((a) => a[0]),
          Math.max(filter, 0),
        ) +
        "</select>",
    ) +
      field(
        "Perangkat pengirim",
        '<select required name="device" id="device"></select>',
      ) +
      field(
        live ? "Nomor WhatsApp dengan kode negara" : "Penerima contoh",
        live
          ? '<input required name="target" type="tel" placeholder="628…" pattern="[1-9][0-9]{7,14}">'
          : '<select name="target"><option>Dinas Kehutanan</option><option>Dinas Sosial</option><option>Operator SKPD</option></select>',
      ) +
      field(
        "Template",
        '<select id="sample" name="sample"><option value="-1">Pesan bebas</option>' +
          opt(
            templates.map((a) => a[0]),
            t,
          ) +
          "</select>",
      ) +
      field(
        "Isi pesan",
        '<textarea id="msg" required maxlength="500" name="msg">' +
          (templates[t]?.[1] || "") +
          "</textarea>",
      ),
    (fd) => {
      let a = +fd.get("app"),
        d = +fd.get("device"),
        m = esc(fd.get("msg")),
        target = esc(fd.get("target"));
      if (!apps[a][1].includes(d) || !devices[d][2])
        return alert("Hubungkan perangkat terlebih dahulu.");
      pop(
        "Pratinjau pesan",
        "<small>" +
          apps[a][0] +
          " · " +
          devices[d][0] +
          '</small><div class="info" style="white-space:pre-wrap;overflow-wrap:anywhere"><b>' +
          target +
          "</b><br>" +
          m +
          "</div><p>" +
          (live
            ? "Pesan nyata akan dikirim ke nomor ini. Pastikan penerima menyetujuinya."
            : "Tidak ada pesan yang dikirim ke WhatsApp.") +
          '</p><div class="row end">' +
          btn("Batal", "modal.close()") +
          '<button class="primary" id="ok">' +
          (live ? "Kirim ke WhatsApp" : "Simulasikan kirim") +
          "</button></div>",
      );
      const key = crypto.randomUUID();
      $("#ok").onclick = async () => {
        if (live) {
          const button = $("#ok");
          button.disabled = true;
          try {
            await request("send", {
              app: data.apps[a].id,
              device: data.devices[d].id,
              to: fd.get("target"),
              message: fd.get("msg"),
              key,
            });
            modal.close();
            filter = a;
            go(3);
            await refresh();
            toast("Pesan masuk antrean WhatsApp.");
          } catch (e) {
            alert(e.message);
            button.disabled = false;
          }
          return;
        }
        filter = a;
        save(
          "simulate",
          {
            key,
            app: data.apps[a].id,
            device: data.devices[d].id,
            recipient: fd.get("target"),
            body: fd.get("msg"),
            title: data.templates[fd.get("sample")]?.name || "Pesan simulasi",
          },
          3,
        );
      };
    },
    "Pratinjau",
  );
  $("#sample").onchange = (e) =>
    ($("#msg").value = data.templates[e.target.value]?.body || "");
  $("#app").onchange = () => {
    $("#device").innerHTML = apps[+$("#app").value][1]
      .map(
        (i) =>
          '<option value="' +
          i +
          '" ' +
          (!devices[i][2] ? "disabled" : "") +
          ">" +
          devices[i][0] +
          (!devices[i][2] ? " · Terputus" : "") +
          "</option>",
      )
      .join("");
  };
  $("#app").onchange();
}
function releasePanel() {
  return '<section class="panel pad" style="margin-top:18px"><h2>Pembaruan aplikasi</h2><p>rullyperdhana/saadwa · main</p><div id="releaseInfo" class="info">Memuat versi…</div><div class="row" id="releaseButtons" style="flex-wrap:wrap"></div></section>';
}
async function releases(op = "status", hash) {
  const panel = $("#releaseInfo"),
    buttons = $("#releaseButtons");
  if (!panel) return;
  const apply = ["update", "rollback"].includes(op);
  if (
    apply &&
    !confirm(
      (op === "update" ? "Aktifkan" : "Pulihkan") +
        " revisi " +
        hash.slice(0, 9) +
        "? SAAD akan dimulai ulang. Koneksi WhatsApp terputus sementara.",
    )
  )
    return;
  buttons.innerHTML = "";
  panel.textContent = "Memeriksa rilis…";
  try {
    const result = await request("releases", { op, hash });
    if (result.restarting) {
      panel.textContent =
        "SAAD sedang dimulai ulang. Menunggu pemeriksaan kesehatan…";
      await new Promise((r) => setTimeout(r, 2500));
      for (let i = 0; i < 55; i++) {
        try {
          await request("releases", { op: "status" });
          location.reload();
          return;
        } catch {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
      throw Error(
        "Belum ada respons. Periksa layanan SAAD sebelum mencoba lagi.",
      );
    }
    const remote = result.remote;
    panel.textContent =
      "Aktif v" +
      result.version +
      " · " +
      result.active.slice(0, 9) +
      " — " +
      result.notice;
    function action(label, command, revision) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => releases(command, revision);
      buttons.appendChild(b);
    }
    action("Periksa GitHub", "check");
    if (remote) {
      if (remote.deployment?.length)
        panel.textContent +=
          " · Konfigurasi berbeda dari instalasi awal. Tinjau manual, tidak dipasang otomatis: " +
          remote.deployment.join(", ");
      if (remote.hash === result.active)
        panel.textContent += " · Sudah terbaru.";
      else if (remote.blocked.length)
        panel.textContent += " · Tinjau manual: " + remote.blocked.join(", ");
      else
        action(
          "Perbarui ke v" + remote.version + " · " + remote.hash.slice(0, 9),
          "update",
          remote.hash,
        );
    }
    if (result.previous)
      action(
        "Rollback · " + result.previous.slice(0, 9),
        "rollback",
        result.previous,
      );
  } catch (e) {
    panel.textContent = e.message;
    buttons.innerHTML = btn("Coba lagi", "releases()");
  }
}
function settings() {
  queueMicrotask(() => releases());
  return (
    '<section class="panel pad"><h2>Tampilan</h2><div class="row" style="margin:16px 0">' +
    btn("Terang", "theme(false)", "sun") +
    btn("Gelap", "theme(true)", "moon") +
    '</div><div class="info">Gunakan tombol WhatsApp atau Simulasi di bagian atas untuk berganti mode. Mode simulasi hanya berlaku pada tampilan ini. API tetap aktif.</div><h3>' +
    esc(adminName) +
    "</h3><small>Administrator lokal · Sesi 8 jam</small><br>" +
    btn("Keluar", "logout()") +
    "</section>" +
    releasePanel()
  );
}
async function logout() {
  await request("logout", {});
  location.reload();
}
async function start() {
  $("#menu").innerHTML = I("menu");
  $(".bell").innerHTML = I("bell");
  theme(
    localStorage.getItem("saad-theme")
      ? localStorage.getItem("saad-theme") === "dark"
      : dark,
  );
  try {
    const session = await request("session");
    if (!session.name) {
      const setup = session.setup;
      $("#login").innerHTML =
        "<h1>" +
        (setup ? "Buat akun administrator" : "Selamat datang kembali") +
        "</h1><p>" +
        (setup
          ? "Siapkan akses pertama untuk SAAD di komputer ini."
          : "Masuk ke ruang kerja SAAD.") +
        "</p><form>" +
        (setup
          ? field(
              "Nama administrator",
              '<input required maxlength="60" name="name" autocomplete="name">',
            )
          : "") +
        field(
          "Kata sandi",
          '<input name="password" type="password" required minlength="12" maxlength="128" placeholder="Minimal 12 karakter" autocomplete="' +
            (setup ? "new-password" : "current-password") +
            '">',
        ) +
        (setup
          ? field(
              "Ulangi kata sandi",
              '<input name="confirm" type="password" required autocomplete="new-password">',
            )
          : "") +
        '<div class="error" role="alert"></div><button class="primary">' +
        (setup ? "Buat akun dan masuk" : "Masuk") +
        " →</button></form><small>Mode lokal · SAAD WhatsApp Gateway</small>";
      $("#login form").onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target),
          password = fd.get("password");
        try {
          if (setup && password !== fd.get("confirm"))
            throw Error("Kedua kata sandi harus sama.");
          await request("login", { setup, password, name: fd.get("name") });
          location.reload();
        } catch (err) {
          $(".error").textContent = err.message;
        }
      };
      return;
    }
    adminName = session.name;
    $(".profile b").textContent = adminName;
    $(".avatar").textContent = adminName.slice(0, 2).toUpperCase();
    hydrate(await request("state"));
    document.body.classList.remove("locked");
    render();
    window.onresize = chart;
  } catch (e) {
    $("#login").textContent = e.message;
  }
}
start();
