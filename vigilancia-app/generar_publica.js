// Genera la página de voluntarios (con usuario y contraseña) a partir de los datos de la app.
// Uso: node generar_publica.js datos.json salida.html
// datos.json = { cfg, vols: {id: {...}}, ovr: {id: {...}}, updated: "AAAA-MM-DD" }
// Reutiliza la misma función build() de index.html para que la asignación sea idéntica.
// Cada voluntario con usuario (u) y contraseña (k) recibe sus turnos cifrados con AES-GCM,
// con una clave derivada de su contraseña (PBKDF2). En la página no queda ningún nombre a la vista.
const fs = require("fs"), path = require("path"), { webcrypto: wc } = require("crypto");
const IT = 150000;
(async () => {
  const [, , dataFile, outFile] = process.argv;
  const D = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  const app = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const src = app.slice(app.indexOf("function build(){"), app.indexOf("\nconst cls="));
  const pd = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const ks = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dow = d => (d.getDay() + 6) % 7;
  const S = { vols: D.vols || {}, ovr: D.ovr || {} };
  const volList = () => Object.entries(S.vols).map(([id, v]) => ({ id, ...v })).filter(v => v.n).sort((a, b) => (a.o || 0) - (b.o || 0) || a.id.localeCompare(b.id));
  const build = new Function("S", "cfg", "volList", "pd", "ks", "dow", "CODES", src + "\nreturn build();");
  const R = build(S, () => D.cfg, volList, pd, ks, dow, ["A", "ES", "B", "C", "D"]);
  const enc = new TextEncoder(), b64 = b => Buffer.from(b).toString("base64");
  const acc = {}; const sin = [];
  for (const v of volList()) {
    if (!v.u || !v.k) { sin.push(v.n); continue; }
    const u = String(v.u).trim().toLowerCase(), k = String(v.k).trim().toLowerCase();
    const r = R.rows.filter(x => x.v1 === v.n || x.v2 === v.n).map(x => ({ ds: x.ds, code: x.code, h: x.h, g: x.g, f: x.f, est: x.est, p: x.v1 === v.n ? x.v2 : x.v1 }));
    const id = Buffer.from(await wc.subtle.digest("SHA-256", enc.encode("vig|" + u))).toString("hex");
    const salt = wc.getRandomValues(new Uint8Array(16)), iv = wc.getRandomValues(new Uint8Array(12));
    const base = await wc.subtle.importKey("raw", enc.encode(k), "PBKDF2", false, ["deriveKey"]);
    const key = await wc.subtle.deriveKey({ name: "PBKDF2", salt, iterations: IT, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const d = await wc.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify({ n: v.n, c: v.c || "", r })));
    acc[id] = { s: b64(salt), i: b64(iv), d: b64(d) };
  }
  const data = { direccion: D.cfg.direccion, inicio: D.cfg.inicio, termino: D.cfg.termino, updated: D.updated, it: IT, acc };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const tpl = fs.readFileSync(path.join(__dirname, "voluntarios.tpl.html"), "utf8");
  fs.writeFileSync(outFile, tpl.replace("/*DATA*/", () => json));
  console.log("accesos", Object.keys(acc).length, "sin usuario", sin.length, sin.slice(0, 10).join(", "));
})();
