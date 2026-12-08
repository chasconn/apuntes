// Genera la página pública de voluntarios a partir de los datos de la app.
// Uso: node generar_publica.js datos.json salida.html
// datos.json = { cfg, vols: {id: {...}}, ovr: {id: {...}}, updated: "AAAA-MM-DD" }
// Reutiliza la misma función build() de index.html para que la asignación sea idéntica.
const fs = require("fs"), path = require("path");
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
// Solo lo necesario para consultar: sin teléfonos, sexo ni disponibilidad.
const rows = R.rows.map(r => ({ ds: r.ds, code: r.code, h: r.h, g: r.g, f: r.f, v1: r.v1, v2: r.v2, est: r.est }));
const data = { direccion: D.cfg.direccion, inicio: D.cfg.inicio, termino: D.cfg.termino, updated: D.updated, rows };
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const tpl = fs.readFileSync(path.join(__dirname, "voluntarios.tpl.html"), "utf8");
fs.writeFileSync(outFile, tpl.replace("/*DATA*/", () => json));
console.log("filas", rows.length, "vigilantes", new Set(rows.flatMap(r => [r.v1, r.v2]).filter(Boolean)).size);
