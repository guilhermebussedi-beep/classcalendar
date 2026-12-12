#!/usr/bin/env node
/* Rewrites one year-plan page from the lesson calendar's records.
   Usage: node plan_sync.js <records.json> <teacher.html> <plan_script.js> <plan.html> <out.html>
   records.json = {"checks": {"<cls>|<slot>": {...answer...}}, "settings": {"tt": {...}}}
   Exit 0: out.html written with changes. Exit 3: nothing recorded yet for this class (out.html = unchanged copy). */
const fs = require("fs");
const [recF, teacherF, scriptF, planF, outF] = process.argv.slice(2);
const rec = JSON.parse(fs.readFileSync(recF, "utf8"));
const teacher = fs.readFileSync(teacherF, "utf8");
const planHtml = fs.readFileSync(planF, "utf8");
const pScript = fs.readFileSync(scriptF, "utf8");

const pm = planHtml.match(/^const P=(\{.*\});$/m);
if (!pm) { console.error("no P line in plan page"); process.exit(2); }
const P = JSON.parse(pm[1]);
if (!P.meta) P.meta = { year: "Year 7", cls: "7A", days: [0, 1, 2, 3, 4] };
const cls = P.meta.cls;

// run the calendar's own scheduling code with the records
const src = teacher.match(/<script>\n([\s\S]*?)\n<\/script>\s*<\/body>/);
if (!src) { console.error("calendar script not found"); process.exit(2); }
let code = src[1].trim(); code = code.slice(0, code.lastIndexOf("}")) + "\nglobalThis.__C=C;\n}";
const store = { "lc2027-checks": JSON.stringify(rec.checks || {}) };
if (rec.settings && rec.settings.tt) store["lc2027-timetable"] = JSON.stringify(rec.settings.tt);
const els = {};
const el = id => els[id] || (els[id] = { id, innerHTML: "", textContent: "", value: "", dataset: {}, hidden: true, style: { setProperty() {} }, className: "", setAttribute() {}, scrollIntoView() {}, appendChild() {}, addEventListener() {}, requestSubmit() {} });
const env = {
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem() {}, removeItem() {} },
  location: { hash: "" }, addEventListener() {}, setInterval() {}, fetch: async () => { throw new Error("offline"); },
  document: { visibilityState: "hidden", getElementById: el, addEventListener() {}, querySelectorAll: () => [], createElement: () => ({ style: {} }), head: { insertAdjacentHTML() {} } }
};
new Function(...Object.keys(env), code)(...Object.values(env));
const C = globalThis.__C, c = C.find(x => x.cls === cls);
if (!c) { console.error("class not in calendar: " + cls); process.exit(2); }

const now = new Date(), TK = process.env.TODAY || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const CK = JSON.parse(store["lc2027-checks"]);
const mine = Object.keys(CK).filter(k => k.startsWith(cls + "|") && k.split("|")[1].slice(0, 10) <= TK).sort();
if (!mine.length) { fs.writeFileSync(outF, planHtml); console.log(cls + ": nothing recorded yet, no change"); process.exit(3); }

const plan = c.rows.map(r => {
  const e = { d: r.date }; if (r.p) e.p = r.p;
  const ck = CK[cls + "|" + r.d];
  if (r.k !== "L") { e.k = r.k; return e; }
  e.k = "L"; e.t = String(r.t); e.s = (r.s || []).slice();
  if (c.offd[r.d] !== undefined) { e.st = "off"; e.note = c.offd[r.d] || ""; return e; }
  e.i = r.tn || 0; e.n = c.tc[r.t] || 0; if (r.cu) e.cu = 1; if (r.note) e.note = r.note;
  if (ck && r.date <= TK) {
    e.st = ck.a;
    e.fin = ck.a === "all" ? e.s.map(s => e.t + ":" + s) : (ck.done || []).slice();
    if (ck.a === "part") e.sta = (ck.st || []).slice();
    const ex = c.extra[r.d] || [];
    if (ex.length) e.add = ex.map(x => ({ t: String(x.t), s: x.s, started: (ck.xs || []).includes(x.t + ":" + x.s) ? 1 : 0 }));
  }
  return e;
});
const Ls = plan.filter(e => e.k === "L" && e.st !== "off");
const days = new Set(plan.map(e => e.d));
const topics = P.topics.map(t => Object.assign({}, t, { n: c.tc[t.code] || 0 }));
const stats = Object.assign({}, P.stats, {
  teach: days.size, total: Ls.length, flex: plan.filter(e => e.k === "F").length,
  first: Ls.length ? Ls[0].d : P.stats.first, last: Ls.length ? Ls[Ls.length - 1].d : P.stats.last
});
if (plan.some(e => e.k === "R")) stats.rev = plan.filter(e => e.k === "R").length;
const synced = mine.map(k => k.split("|")[1].slice(0, 10)).sort().pop();
const NP = Object.assign({}, P, { plan, topics, stats, synced });

let out = planHtml.replace(pm[0], () => "const P=" + JSON.stringify(NP).replace(/</g, "\\u003c") + ";");
const a = out.indexOf("const MN="), b = out.lastIndexOf("</script>");
if (a < 0 || b < a) { console.error("plan script markers not found"); process.exit(2); }
out = out.slice(0, a) + pScript.trim() + "\n" + out.slice(b);
fs.writeFileSync(outF, out);
console.log(`${cls}: rewritten from ${mine.length} recorded lessons up to ${synced}; ${Ls.length} lessons, last ${stats.last}, ${stats.flex} flex left`);
