(() => {
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
//<calculos> El robot de recordatorios (robot/recordar.js) usa este tramo tal cual: aqui no va nada de la pantalla.
const N = v => { if (v === "" || v == null) return 0; const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[^\d,-]/g, "").replace(",", ".")); return isFinite(n) ? n : 0; };
const fmtN = n => Math.round(n).toLocaleString("es-CO", {maximumFractionDigits:0});
const money = n => (Math.round(n) < 0 ? "−$" : "$") + fmtN(Math.abs(n));
const pl = (n, a, b) => n === 1 ? a : b;
const rid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pctN = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;
const norm = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const J2 = v => JSON.stringify(v);

// mayúscula al empezar el renglón y después de punto ("." o "·") o dos puntos, salvo abreviaturas
const mayus = (s, inicio = true) => { let r = s.replace(/(\S*)([.·:]\s+[¿¡“"(]*)(\p{Ll})/gu, (m, antes, p, l) => p[0] === "." && /^(vs|ej|etc|a|p|m)$/i.test(antes) ? m : antes + p + l.toUpperCase());
  return inicio ? r.replace(/^([\s¿¡“"(•]*)(\p{Ll})/u, (m, a, l) => a + l.toUpperCase()) : r; };

// ---------- fechas ----------
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const today = () => iso(new Date());
const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const monday = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const diffD = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const ym = s => String(s || "").slice(0, 7);
const curM = () => ym(today());
const addM = (m, k) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + k, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
const daysInM = m => { const [y, mo] = m.split("-").map(Number); return lastDay(y, mo - 1); };
const DIAS = ["dom","lun","mar","mié","jue","vie","sáb"];
const DIASL = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const MESL = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const fD = s => { const d = parse(s); return DIAS[d.getDay()] + " " + d.getDate() + " " + MES[d.getMonth()]; };
const fDL = s => { const d = parse(s); return d.getDate() + " " + MES[d.getMonth()] + " " + d.getFullYear(); };
const mesL = m => { const [y, mo] = m.split("-").map(Number); return cap(MESL[mo - 1]) + " " + y; };
const mesC = m => { const [y, mo] = m.split("-").map(Number); return cap(MES[mo - 1]) + " " + String(y).slice(2); };
const dayOf = ts => { try { return iso(new Date(ts)); } catch (e) { return ""; } };
const relD = d => { const k = diffD(today(), d); return k === 0 ? "hoy" : k === 1 ? "mañana" : k === -1 ? "ayer" : k > 1 ? `en ${k} días` : `hace ${-k} días`; };

// ---------- configuración ----------
const bolsillos = () => ["Personal"].concat(C.bolsillos || []);
const METODOS = ["Efectivo","Nequi","Daviplata","Tarjeta","Transferencia"];
const FUENTES = [["Plata semanal","#00C0E8"],["Trabajo","#0088FF"],["Familia","#CB30E0"],["Otro","#AC7F5E"]];
const SEMANAL = "Plata semanal";
// ¿este ingreso cuenta para ahorrar? La plata semanal nunca; los demás sí, salvo que marques "No".
const ahorrable = x => x.tipo === "ingreso" && x.fuente !== SEMANAL && x.ahorra !== false;
const FUENTE_COBRO = ["Cobros","#00C8B3"];
const PRIOR = {Necesito:"bad", Quiero:"ac"};
const prio = a => a.prioridad === "Necesito" ? "Necesito" : "Quiero";
const PLAZO = {corto:"Corto plazo", mediano:"Mediano plazo", largo:"Largo plazo"};
const PLAZO_C = {corto:"bad", mediano:"mid", largo:"n"};
const PLAZO_O = {corto:0, mediano:1, largo:2};
const compCat = a => a.ahCat ? ahcById(a.ahCat) : null;
const MODOL = {vacaciones:"Vacaciones", semestre:"Estudiando"};
const MAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const IC = {"sun": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4\"/></svg>", "book": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z\"/><path d=\"M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5\"/></svg>", "flame": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 22c4 0 7-2.7 7-6.8 0-3.6-2.4-6.1-4.2-8.2-.5 1.9-1.6 3.1-2.8 3.7.4-3.2-1-6.4-4-8.7.3 3.4-1.6 5.6-3 7.6C3.8 11.3 5 14 5 15.2 5 19.3 8 22 12 22z\"/></svg>", "shield": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2.8l7.5 2.8v5.8c0 4.6-3.1 8.6-7.5 9.8-4.4-1.2-7.5-5.2-7.5-9.8V5.6z\"/></svg>", "people": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"8\" r=\"3.2\"/><path d=\"M3 20c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6\"/><path d=\"M16 4.9a3.2 3.2 0 0 1 0 6.2M18 14.6c1.8.6 3 2.4 3 5.4\"/></svg>", "gear": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z\"/></svg>", "pencil": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"M13.5 6.5l4 4\"/></svg>", "wallet": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7.5A2.5 2.5 0 0 1 5.5 5H19v14H5.5A2.5 2.5 0 0 1 3 16.5z\"/><path d=\"M15 12h6v4h-6a2 2 0 0 1 0-4z\"/></svg>", "up": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 19V5M6 11l6-6 6 6\"/></svg>", "down": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 5v14M6 13l6 6 6-6\"/></svg>", "pct": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 5L5 19\"/><circle cx=\"7\" cy=\"7\" r=\"2.5\"/><circle cx=\"17\" cy=\"17\" r=\"2.5\"/></svg>", "chart": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 19V11M10 19V5M16 19v-6M3 19h18\"/></svg>", "tag": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12V4h8l9 9-8 8z\"/><circle cx=\"7.5\" cy=\"8\" r=\"1.4\"/></svg>"};
const ico = (k, c) => `<span class="ic-i${c ? " " + c : ""}" aria-hidden="true">${IC[k]}</span>`;

const MODOC = {vacaciones:"#FF8D28", semestre:"#6155F5"};
const FREQL = {semanal:"semanal", quincenal:"quincenal", mensual:"mensual"};
const FREQP = {semanal:"por semana", quincenal:"por quincena", mensual:"por mes"};
const TIPOS_FIJO = [["Suscripción","suscripciones","#E07A9A"],["Crédito","creditos","#D9A441"],["Servicio","servicios","#5FA3C7"],["Celular","celular","#7CCBA8"],["Otro","otros","#9AA3B2"]];
const PALETA = ["#F2A97A","#7FB2E8","#A797E0","#E99AB3","#CDB98F","#7CCBA8","#5FA3C7","#E07A9A","#6CBF8F","#8C7BD6","#9AA3B2","#D9A441"];
const CAT_DEF = [["comida","Comida","#F2A97A",1],["transporte","Transporte","#7FB2E8",1],["universidad","Universidad","#A797E0",1],["salidas","Salidas","#E99AB3",0],["personal","Personal","#CDB98F",0],["celular","Celular e internet","#7CCBA8",1],["servicios","Servicios","#5FA3C7",1],["suscripciones","Suscripciones","#E07A9A",0],["creditos","Créditos y deudas","#D9A441",1],["regalos","Regalos","#C98BB9",0],["salud","Salud","#6CBF8F",1],["compras","Compras planeadas","#8C7BD6",0],["otros","Otros","#9AA3B2",0]];
const SEC_DEF = [["tecnologia","Tecnología","#7FB2E8"],["ropa","Ropa y accesorios","#E99AB3"],["hogar","Hogar","#CDB98F"],["deporte","Deporte","#7CCBA8"],["universidad","Universidad","#A797E0"],["regalos","Regalos","#FF2D55"],["otros","Otros","#9AA3B2"]];
const FIXED_CATS = ["compras","otros"];
const AHC_DEF = [["general","General","#94A3B8"],["estudio","Estudio","#6366F1"],["viajes","Viajes y paseos","#F59E0B"],["tecnologia","Tecnología","#3B82F6"],["regalos","Regalos","#EC4899"]];
const defConfig = () => ({
  modo:"vacaciones", modoMes:{},
  cats:CAT_DEF.map(([id, nombre, color, basico]) => ({id, nombre, color, basico:!!basico})), catsV:2,
  pres:{vacaciones:{}, semestre:{}},
  pctAhorro:15,
  fondo:{meses:3, fecha:"", ini:0, prog:null},
  bolsillos:[], base:{tr:0, ef:0}, topesV:0,
  secciones:SEC_DEF.map(([id, nombre, color]) => ({id, nombre, color})), secsV:2, fuentesExtra:[], tipos:TIPOS_FIJO.slice(0, -1).map(([nombre, cat, color]) => ({nombre, cat, color, cuotas:cat === "creditos"})),
  sinGasto:[], hormiga:15000,
  ult:{bolsillo:"Personal", metodo:"Efectivo"},
  ahCats:AHC_DEF.map(([id, nombre, color]) => ({id, nombre, color})),
  periodos:[]
});
function mergeConfig(d) {
  const c = defConfig(); if (!d) return c;
  if (d.modo === "semestre" || d.modo === "vacaciones") c.modo = d.modo;
  if (d.modoMes && typeof d.modoMes === "object") c.modoMes = d.modoMes;
  if (Array.isArray(d.cats) && d.cats.length) {
    c.cats = d.cats.filter(x => x && x.id).map(x => ({id:x.id, nombre:x.nombre || "Categoría", color:x.color || "#9AA3B2", basico:!!x.basico}));
    if (!(d.catsV >= 2)) ["suscripciones","creditos"].forEach(id => { if (!c.cats.some(x => x.id === id)) { const d0 = CAT_DEF.find(x => x[0] === id); const i = c.cats.findIndex(x => x.id === "servicios"); c.cats.splice(i >= 0 ? i + 1 : c.cats.length, 0, {id, nombre:d0[1], color:d0[2], basico:!!d0[3]}); } });
  }
  FIXED_CATS.forEach(id => { if (!c.cats.some(x => x.id === id)) { const d0 = CAT_DEF.find(x => x[0] === id); c.cats.push({id, nombre:d0[1], color:d0[2], basico:false}); } });
  if (d.pres) c.pres = {vacaciones:Object.assign({}, d.pres.vacaciones || {}), semestre:Object.assign({}, d.pres.semestre || {})};
  if (d.pctAhorro != null && isFinite(+d.pctAhorro)) c.pctAhorro = +d.pctAhorro;
  if (d.fondo) c.fondo = Object.assign(c.fondo, d.fondo);
  if (Array.isArray(d.secciones) && d.secciones.length) { c.secciones = d.secciones.filter(x => x && x.id).map(x => ({id:x.id, nombre:x.nombre || "Sección", color:x.color || "#9AA3B2"}));
    if (!(d.secsV >= 2) && !c.secciones.some(x => x.id === "regalos")) { const i = c.secciones.findIndex(x => x.id === "otros"); c.secciones.splice(i >= 0 ? i : c.secciones.length, 0, {id:"regalos", nombre:"Regalos", color:"#FF2D55"}); } }
  if (Array.isArray(d.sinGasto)) c.sinGasto = d.sinGasto;
  if (d.hormiga != null) c.hormiga = N(d.hormiga);
  if (Array.isArray(d.ahCats)) c.ahCats = d.ahCats.filter(x => x && x.id).map(x => Object.assign({}, x, {nombre:x.nombre || "Categoría", color:x.color || "#94A3B8"}));
  if (Array.isArray(d.periodos)) c.periodos = d.periodos.filter(p => p && p.desde && (p.modo === "vacaciones" || p.modo === "semestre")).sort((a, b) => a.desde < b.desde ? -1 : 1);
  if (d.ult) c.ult = Object.assign(c.ult, d.ult);
  if (Array.isArray(d.bolsillos)) c.bolsillos = d.bolsillos.map(String).filter(x => x && x !== "Personal");
  c.topesV = N(d.topesV);
  if (d.base && typeof d.base === "object") c.base = {tr:N(d.base.tr), ef:N(d.base.ef)};
  if (Array.isArray(d.tipos)) c.tipos = d.tipos.filter(x => x && x.nombre && x.nombre !== "Otro").map(x => ({nombre:String(x.nombre), color:x.color || "#8E8E93", cat:x.cat || "otros", cuotas:!!x.cuotas}));
  else if (Array.isArray(d.tiposExtra)) c.tipos = c.tipos.concat(d.tiposExtra.filter(x => x && x.nombre).map(x => ({nombre:String(x.nombre), color:x.color || "#8E8E93", cat:x.cat || "otros", cuotas:false})));
  if (Array.isArray(d.fuentesExtra)) c.fuentesExtra = d.fuentesExtra.filter(x => x && x.nombre).map(x => ({nombre:String(x.nombre), color:x.color || "#8E8E93"}));
  return c;
}

let S = {movs:[], metas:[], antojos:[], fijos:[], cobros:[], pendientes:[], caja:[], deudas:[]};
let C = defConfig();
let store = null, mode = "cargando", loaded = false;
let view = "hoy", gCat = "", iFu = ""; const verGI = {g:"cat", i:"cat"}; // categorías o movimientos
const accOpen = new Set();

const catById = id => C.cats.find(c => c.id === id);
const catName = id => (catById(id) || {nombre:"Sin categoría"}).nombre;
const catColor = id => (catById(id) || {color:"#9AA3B2"}).color;
const secById = id => C.secciones.find(s => s.id === id);
const secName = id => (secById(id) || {nombre:"Otros"}).nombre;
const secColor = id => (secById(id) || {color:"#9AA3B2"}).color;
// fuentes fijas + las que agregues (van antes de "Otro")
const fuentesAll = () => { const ex = (C.fuentesExtra || []).map(x => [x.nombre, x.color]); return FUENTES.slice(0, -1).concat(ex, FUENTES.slice(-1)); };
const FX_COL = ["#00C3D0","#6155F5","#34C759","#FF2D55","#FFCC00","#00C0E8","#CB30E0","#FF8D28"];
const fuenteColor = f => (fuentesAll().concat([FUENTE_COBRO]).find(x => x[0] === f) || [0, "#9AA3B2"])[1];

// ---------- cálculos ----------
function modoAt(d) { const ps = C.periodos || []; if (!ps.length) return C.modoMes[ym(d)] || C.modo;
  let m = ps[0].modo; for (const p of ps) { if (p.desde <= d) m = p.modo; else break; } return m; }
const finDeMes = m => m + "-" + pad(daysInM(m));
const modoDe = m => m === curM() ? C.modo : modoAt(finDeMes(m) < today() ? finDeMes(m) : today());
function ensurePeriodos() { let ch = false;
  if (!C.fondo.desde) { C.fondo = Object.assign({}, C.fondo, {desde:today(), dia:C.fondo.dia != null ? C.fondo.dia : 0}); ch = true; }
  if (!(C.periodos || []).length) { const ps = Object.entries(C.modoMes || {}).sort().map(([m, modo]) => ({desde:m + "-01", modo}));
    const clean = []; ps.forEach(p => { if (!clean.length || clean[clean.length - 1].modo !== p.modo) clean.push(p); });
    if (!clean.length) { const first = S.movs.reduce((a, x) => !a || x.fecha < a ? x.fecha : a, "") || today(); clean.push({desde:first < today() ? first : today(), modo:C.modo}); }
    C.periodos = clean; ch = true; }
  if (modoAt(today()) !== C.modo) { C.periodos = C.periodos.filter(p => p.desde !== today()).concat({desde:today(), modo:C.modo}).sort((a, b) => a.desde < b.desde ? -1 : 1); ch = true; }
  return ch; }
function setModo(md) { if (md === C.modo) return; const t0 = today(), prev0 = JSON.parse(JSON.stringify({modo:C.modo, periodos:C.periodos || [], modoMes:C.modoMes || {}})); C.modo = md;
  let ps = (C.periodos || []).filter(p => p.desde !== t0);
  const prev = ps.filter(p => p.desde < t0).pop();
  if (!prev || prev.modo !== md) ps = ps.concat({desde:t0, modo:md});
  C.periodos = ps.sort((a, b) => a.desde < b.desde ? -1 : 1);
  C.modoMes = Object.assign({}, C.modoMes, {[curM()]:md}); saveConfig();
  undoToast(md === "semestre" ? "Ahora estás estudiando." : "Ahora estás de vacaciones.", () => { Object.assign(C, prev0); saveConfig(); toast("Cambio de época deshecho."); }); }
function epocaStats() {
  const t0 = today(), first = S.movs.reduce((a, x) => !a || x.fecha < a ? x.fecha : a, "");
  const out = {vacaciones:{dias:0, movs:[]}, semestre:{dias:0, movs:[]}};
  if (!first) { ["vacaciones","semestre"].forEach(k => Object.assign(out[k], {t:tot([]), ing:0, gas:0, aho:0, tasa:null, cats:[], fuentes:[]})); return out; }
  const ps = (C.periodos || []).length ? C.periodos : [{desde:first, modo:C.modo}];
  ps.forEach((p, i) => { const ini = p.desde > first ? p.desde : first, nx = ps[i + 1] ? addD(ps[i + 1].desde, -1) : t0, fin = nx < t0 ? nx : t0;
    if (i === 0 && p.desde > first) { /* antes de la primera época */ out[p.modo].dias += Math.max(0, diffD(first, p.desde)); }
    if (fin >= ini) out[p.modo].dias += diffD(ini, fin) + 1; });
  S.movs.forEach(x => { if (x.fecha <= t0) out[modoAt(x.fecha)].movs.push(x); });
  ["vacaciones","semestre"].forEach(k => { const o = out[k], t = tot(o.movs), f = o.dias ? 30 / o.dias : 0;
    Object.assign(o, {t, ing:t.ing * f, gas:t.gas * f, aho:t.ahoN * f, tasa:t.ing ? t.ahoN / t.ing * 100 : null,
      cats:Object.entries(t.catAll).map(([id, v]) => [id, v * f]).sort((a, b) => b[1] - a[1]), fuentes:Object.entries(t.fuente).map(([k2, v]) => [k2, v * f]).sort((a, b) => b[1] - a[1])}); });
  return out; }
const presOf = (m, cat) => N((C.pres[modoDe(m)] || {})[cat]);
const presTotal = m => C.cats.reduce((s, c) => s + presOf(m, c.id), 0);
const realPres = (m, t) => C.cats.reduce((s, c) => s + (presOf(m, c.id) ? (t.cat[c.id] || 0) : 0), 0);
const gastoPres = x => Math.max(0, N(x.monto) - N(x.deAhorro));
function tot(list) {
  const r = {ing:0, ingA:0, gas:0, gasPres:0, deAhorro:0, aho:0, ret:0, cat:{}, catAll:{}, fuente:{}, bolG:{}, bolI:{}, nG:0};
  list.forEach(x => { const v = N(x.monto);
    if (x.tipo === "ingreso") { const f = x.fuente || "Otro"; r.ing += v; if (ahorrable(x)) r.ingA += v; r.fuente[f] = (r.fuente[f] || 0) + v; r.bolI[x.bolsillo || "Personal"] = (r.bolI[x.bolsillo || "Personal"] || 0) + v; }
    else if (x.tipo === "gasto") { const p = gastoPres(x); r.nG++; r.gas += v; r.gasPres += p; r.deAhorro += v - p;
      const ck = catById(x.cat) ? x.cat : "otros"; r.cat[ck] = (r.cat[ck] || 0) + p; r.catAll[ck] = (r.catAll[ck] || 0) + v; r.bolG[x.bolsillo || "Personal"] = (r.bolG[x.bolsillo || "Personal"] || 0) + v; }
    else if (x.tipo === "ahorro") r.aho += v;
    else if (x.tipo === "retiro") r.ret += v; });
  r.ahoN = r.aho - r.ret; r.disp = r.ing - r.gas - r.ahoN;
  return r;
}
const movsMes = m => S.movs.filter(x => ym(x.fecha) === m);
const sortMov = arr => arr.slice().sort((a, b) => a.fecha !== b.fecha ? (a.fecha < b.fecha ? 1 : -1) : N(b.creado) - N(a.creado));
function mesesConDatos() { const set = new Set(S.movs.map(x => ym(x.fecha)).filter(Boolean)); set.add(curM()); return [...set].sort().reverse(); }
const ahorroTotal = () => S.movs.reduce((s, x) => s + (x.tipo === "ahorro" ? N(x.monto) : x.tipo === "retiro" ? -N(x.monto) : 0), 0) + N(C.fondo.ini) + S.metas.reduce((s, m) => s + N(m.ini), 0);

// metas
const FONDO = "fondo";
function basicosProm() {
  const basic = C.cats.filter(c => c.basico).map(c => c.id);
  const cm = curM(), prev = [];
  for (let k = 1; k <= 12 && prev.length < 3; k++) { const m = addM(cm, -k); const t = tot(movsMes(m)); if (t.gas > 0) prev.push(basic.reduce((s, id) => s + (t.catAll[id] || 0), 0)); }
  if (prev.length) return {v:prev.reduce((a, b) => a + b, 0) / prev.length, src:`promedio de ${prev.length} ${pl(prev.length,"mes anterior","meses anteriores")}`};
  const p = basic.reduce((s, id) => s + presOf(cm, id), 0);
  if (p > 0) return {v:p, src:"según tu presupuesto de gastos básicos, hasta que tengas meses completos"};
  return {v:0, src:"pon presupuesto a tus gastos básicos o registra un mes completo para calcularlo"};
}
function fondoMeta() { const f = C.fondo || {}; const b = basicosProm();
  return {id:FONDO, nombre:"Fondo de emergencia", objetivo:Math.round(b.v * (N(f.meses) || 3)), fecha:f.fecha || "", ini:N(f.ini), iniProg:f.iniProg, prog:f.prog || null, src:b.src, meses:N(f.meses) || 3, color:"#7CCBA8"}; }
const metasAbiertas = () => S.metas.filter(m => !m.cerrada).sort((a, b) => N(a.creado) - N(b.creado));
const metaById = id => id === FONDO ? fondoMeta() : S.metas.find(m => m.id === id);
const metaName = id => { if (id === FONDO) return "Fondo"; const m = metaById(id); return m ? m.nombre : "Meta borrada"; };
function ahorradoDe(m) { return N(m.ini) + S.movs.reduce((s, x) => x.meta === m.id ? s + (x.tipo === "ahorro" ? N(x.monto) : x.tipo === "retiro" ? -N(x.monto) : 0) : s, 0); }
function occs(prog, from, to) {
  const out = []; if (!prog || !prog.freq || !N(prog.monto) || !from || !to) return out;
  let d = prog.desde && prog.desde > from ? prog.desde : from, guard = 0;
  while (d <= to && guard++ < 4000) { const dt = parse(d), day = dt.getDate(), ld = lastDay(dt.getFullYear(), dt.getMonth()), k = +prog.dia;
    let hit = false;
    if (prog.freq === "semanal") hit = dt.getDay() === k;
    else if (prog.freq === "quincenal") { const a = Math.min(Math.max(1, k), 15), b = Math.min(a + 15, ld); hit = day === a || day === b; }
    else hit = day === Math.min(Math.max(1, k), ld);
    if (hit) out.push(d); d = addD(d, 1); }
  return out;
}
const progHecho = (metaId, d) => S.movs.some(x => x.tipo === "ahorro" && x.meta === metaId && x.prog === d);
function metaStats(m) {
  const t0 = today(), ah = ahorradoDe(m), obj = N(m.objetivo), falta = Math.max(0, obj - ah), p = m.prog && m.prog.freq && N(m.prog.monto) ? m.prog : null;
  const r = {ah, obj, falta, pct:obj > 0 ? Math.min(100, ah / obj * 100) : 0, p};
  if (m.fecha && falta > 0) { const pp = p || {freq:"mensual", dia:parse(t0).getDate(), monto:1};
    const rest = occs(Object.assign({}, pp, {desde:t0}), t0, m.fecha).filter(d => !progHecho(m.id, d));
    r.periodos = rest.length; r.necesario = rest.length ? falta / rest.length : null; r.necFreq = pp.freq;
    if (p) r.alcanza = r.necesario != null && N(p.monto) >= r.necesario - 1; }
  if (p) { const desde = p.desde || t0, pas = occs(p, desde, t0);
    r.esperado = Math.min(obj, N(m.iniProg != null ? m.iniProg : m.ini) + pas.length * N(p.monto));
    r.real = ah; r.pasadas = pas.length; r.hechas = pas.filter(d => progHecho(m.id, d)).length;
    r.proximo = occs(p, t0, addD(t0, 62)).find(d => !progHecho(m.id, d)) || null; }
  const ahMovs = S.movs.filter(x => x.meta === m.id && (x.tipo === "ahorro" || x.tipo === "retiro"));
  const first = ahMovs.reduce((a, x) => !a || x.fecha < a ? x.fecha : a, "") || (p && p.desde) || "";
  const neto = ah - N(m.ini);
  if (first && neto > 0) { const dias = Math.max(14, diffD(first, t0) + 1); r.ritmo = neto / dias; }
  if (falta <= 0 && obj > 0) { r.fechaEst = t0; r.estado = "lista"; }
  else { if (r.ritmo > 0) r.fechaEst = addD(t0, Math.ceil(falta / r.ritmo));
    const tarde = (m.fecha && r.fechaEst && r.fechaEst > m.fecha) || (m.fecha && diffD(t0, m.fecha) < 0);
    const debe = (r.esperado != null && r.real < r.esperado - 1) || r.alcanza === false;
    if (tarde || debe) r.estado = "late";
    else if (!p && !r.ritmo) r.estado = "nd";
    else r.estado = "ok"; }
  return r;
}
const ESTADO = {ok:["A tiempo","ok"], late:["Atrasada","bad"], lista:["¡Lista!","ok"], nd:["Sin ritmo aún","n"]};
function progLista(from, to) { const out = [];
  metasAbiertas().forEach(m => { const p = m.prog; if (!p || !p.freq || !N(p.monto)) return;
    occs(p, from, to).forEach(d => out.push({m, d, monto:N(p.monto), hecho:progHecho(m.id, d)})); });
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); }
function rachaProg() {
  const t0 = today(), all = [];
  metasAbiertas().concat(S.metas.filter(m => m.cerrada)).forEach(m => { const p = m.prog; if (!p || !p.freq || !N(p.monto)) return;
    const hasta = m.cerrada && m.cerradaEl ? (m.cerradaEl < t0 ? m.cerradaEl : t0) : t0;
    occs(p, p.desde || t0, hasta).forEach(d => all.push({d, ok:progHecho(m.id, d)})); });
  all.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
  let n = 0, started = false;
  for (const o of all) { if (!started && o.d === t0 && !o.ok) continue; started = true; if (o.ok) n++; else break; }
  return {n, total:all.length};
}
function rachaReg() {
  const s = new Set(); S.movs.forEach(x => { if (x.fecha) s.add(x.fecha); if (x.creado) s.add(dayOf(x.creado)); }); (C.sinGasto || []).forEach(d => s.add(d));
  const t0 = today(), hoy = s.has(t0);
  let d = hoy ? t0 : addD(t0, -1), n = 0; while (s.has(d) && n < 3660) { n++; d = addD(d, -1); }
  return {n, hoy};
}

// pagos mensuales
const fijoPagado = (f, m) => S.movs.find(x => x.tipo === "gasto" && x.fijo === f.id && x.fijoMes === m);
function fijoFecha(f, m) { const [y, mo] = m.split("-").map(Number); return y + "-" + pad(mo) + "-" + pad(Math.min(N(f.dia) || 1, lastDay(y, mo - 1))); }
function fijoCuota(f) { const pagadas = N(f.cuotasPrev) + S.movs.filter(x => x.tipo === "gasto" && x.fijo === f.id).length; return {pagadas, total:N(f.cuotas), fin:N(f.cuotas) > 0 && pagadas >= N(f.cuotas)}; }
const fijosActivos = () => S.fijos.filter(f => !fijoCuota(f).fin);
function fijosProximos() { const t0 = today(), lim = addD(t0, 5), cm = curM(), out = [];
  fijosActivos().forEach(f => { [cm, addM(cm, 1)].forEach(m => { const d = fijoFecha(f, m);
    if (fijoPagado(f, m)) return;
    if ((m === cm && d < t0) || (d >= t0 && d <= lim)) out.push({f, m, d, dias:diffD(t0, d)}); }); });
  return out.sort((a, b) => a.d < b.d ? -1 : 1); }
// tipos fijos + los que agregues (van antes de "Otro")
const tiposAll = () => (C.tipos || []).map(x => [x.nombre, x.cat || "otros", x.color, !!x.cuotas]).concat(TIPOS_FIJO.slice(-1));
const tipoFijo = f => tiposAll().find(t => t[0] === f.tipo) || TIPOS_FIJO[4];

// cobros
const cobroPagado = c => (c.pagos || []).reduce((s, p) => s + N(p.monto), 0);
const cobroSaldo = c => Math.max(0, N(c.monto) - cobroPagado(c));
const cobrosAbiertos = () => S.cobros.filter(c => cobroSaldo(c) > 0).sort((a, b) => (a.fechaEsperada || "9999") < (b.fechaEsperada || "9999") ? -1 : 1);

// compras deseadas
const compPend = () => S.antojos.filter(a => (a.estado || "pendiente") === "pendiente");

function hormiga(m) { const g = {}, U = N(C.hormiga) || 15000;
  movsMes(m).filter(x => x.tipo === "gasto" && N(x.monto) <= U && !x.fijo && !x.antojo).forEach(x => {
    const k = norm(x.concepto) || "·" + x.cat; const o = g[k] || (g[k] = {k, nombre:x.concepto ? x.concepto.trim() : catName(x.cat) + " (sin concepto)", cat:x.cat, n:0, sum:0});
    o.n++; o.sum += N(x.monto); });
  return Object.values(g).filter(o => o.n >= 2).sort((a, b) => b.n - a.n || b.sum - a.sum).slice(0, 10); }

const ahcById = id => C.ahCats.find(c => c.id === id);
const ahcOf = x => x.meta === FONDO ? "__fondo" : (x.ahCat && ahcById(x.ahCat) ? x.ahCat : "_sin");
const ahcName = id => id === "__fondo" ? "Fondo" : id === "_sin" ? "Sin categoría" : (ahcById(id) || {nombre:"Sin categoría"}).nombre;
const ahcColor = id => id === "__fondo" ? "#00C3D0" : id === "_sin" ? "#8E8E93" : (ahcById(id) || {color:"#94A3B8"}).color;
const ahcAbiertas = () => C.ahCats.filter(c => !c.cerrada);
const compas = c => String((c && c.con) || "").split(",").map(x => x.trim()).filter(Boolean);
const aportesDe = c => (c && c.aportes || []).reduce((s, a) => s + N(a.monto), 0);
function ahorroPorCat() { const r = {}; S.movs.forEach(x => { if (x.tipo !== "ahorro" && x.tipo !== "retiro") return; const k = ahcOf(x); if (k === "__fondo") return; r[k] = (r[k] || 0) + (x.tipo === "ahorro" ? N(x.monto) : -N(x.monto)); }); return r; }

// ---------- FONDO ----------
const fondoPct = () => N(C.pctAhorro);
const fondoDia = () => { const d = C.fondo && C.fondo.dia; return d === 0 || d ? +d : 0; };
const fondoDesde = () => (C.fondo && C.fondo.desde) || today();
const fondoSaldo = () => N(C.fondo.ini) + S.movs.reduce((s, x) => x.meta === FONDO ? s + (x.tipo === "ahorro" ? N(x.monto) : x.tipo === "retiro" ? -N(x.monto) : 0) : s, 0);
const ingresosEntre = (a, b) => S.movs.reduce((s, x) => ahorrable(x) && x.fecha >= a && x.fecha <= b ? s + N(x.monto) : s, 0);
// "Me sobró": plata semanal menos lo que gastaste en la misma semana
const deSemanal = x => x.tipo === "gasto" && x.plata !== "otra";
// lo que sacaste de tu plata propia para completar la semanal y aún no se ha devuelto
const deudaPropia = () => Math.max(0, S.movs.reduce((t, x) => t + (x.tipo === "gasto" && x.desdeSem ? N(x.monto) : 0) - (x.tipo === "ingreso" && x.fuente === SEMANAL ? N(x.reembolso) : 0), 0));
function sobroSemana(d) { const a = addD(d, -6); let sem = 0, gas = 0, otra = 0, desde = 0, pagoP = 0;
  S.movs.forEach(x => { if (x.fecha < a || x.fecha > d) return; if (x.tipo === "ingreso" && x.fuente === SEMANAL) { sem += N(x.monto); gas += N(x.reembolso); pagoP += N(x.reembolso); } else if (deSemanal(x)) gas += N(x.monto); else if (x.tipo === "gasto") { otra += N(x.monto); if (x.desdeSem) desde += N(x.monto); } });
  const sobra = Math.max(0, sem - gas), falta = Math.max(0, gas - sem), monto = Math.round(sobra * fondoPct() / 100), mov = S.movs.find(x => x.tipo === "ahorro" && x.sobro === d);
  return {d, a, sem, gas, otra, desde, pagoP, sobra, falta, monto, hecho:!!mov, real:mov ? N(mov.monto) : 0}; }
function fondoDueOn(dt) { const k = fondoDia(); let d = dt; for (let i = 0; i < 7; i++) { if (parse(d).getDay() === k) return d; d = addD(d, 1); } return dt; }
// ahorro por ingreso: a cada ingreso que se ahorra le toca su % apenas entra
const ingPct = x => x.pf != null ? N(x.pf) : fondoPct();
const ingAparte = x => Math.round(N(x.monto) * ingPct(x) / 100);
const ingMov = x => S.movs.find(m => m.tipo === "ahorro" && m.ingId === x.id);
function fondoSemana(d) { const a = addD(d, -6), ings = S.movs.filter(x => ahorrable(x) && x.fecha >= a && x.fecha <= d && x.fecha >= fondoDesde());
  const ing = ings.reduce((t, x) => t + N(x.monto), 0), monto = ings.reduce((t, x) => t + ingAparte(x), 0);
  const mov = S.movs.find(x => x.tipo === "ahorro" && x.meta === FONDO && x.prog === d), sb = S.movs.find(x => x.tipo === "ahorro" && x.sobro === d);
  const pend = mov ? [] : ings.filter(x => ingAparte(x) > 0 && !ingMov(x));
  const realIng = ings.reduce((t, x) => { const m = ingMov(x); return t + (m ? N(m.monto) : 0); }, 0);
  const real = realIng + (mov ? N(mov.monto) : 0) + (sb ? N(sb.monto) : 0);
  return {d, ing, monto, ings, pend, hecho:monto > 0 && !pend.length, real, mov, sobro:!!sb}; }
function fondoSemanas(from, to) { const out = []; let d = fondoDueOn(from > fondoDesde() ? from : fondoDesde()), g = 0; while (d <= to && g++ < 600) { out.push(fondoSemana(d)); d = addD(d, 7); } return out; }
const fondoActual = () => fondoSemana(fondoDueOn(today()));
// racha: semanas en que apartaste algo; las semanas sin plata para ahorrar no la rompen
function rachaFondo() { const t0 = today(), cur = fondoDueOn(t0), ws = fondoSemanas(fondoDesde(), cur).filter(w => w.monto > 0 || w.real > 0 || w.sobro).reverse(); let n = 0;
  for (const w of ws) { const ok = w.hecho || w.sobro || w.real > 0; if (w.d === cur && !ok) continue; if (ok) n++; else break; } return {n, total:ws.length}; }
const DIAS_FULL = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];

const deudaTit = d => d.quien || d.ref || "Deuda";
const deudaPagada = d => !!(d.pagoId && S.movs.some(m => m.id === d.pagoId)) || !!d.pagada && !d.pagoId;
// ---------- avisos (campana y recordatorios) ----------
function avisosHoy() { const t0 = today(), cm = curM(), lim = addD(t0, 3), out = [], ag = (d, tipo, mal, h, p, r, id) => out.push({d, tipo, id:id || "", c:mal ? "bad" : "mid", h:mayus(h), p:mayus(p), r:mayus(r)}); // r: renglón corto para la notificación
  fijosProximos().forEach(o => ag(o.d, "pago", o.dias < 0, `${o.f.nombre}: ${money(N(o.f.monto))}`, `Pago mensual. ${o.dias < 0 ? "Se venció" : "Vence"} ${relD(o.d)}.`, `${money(N(o.f.monto))} de ${o.f.nombre} · ${o.dias < 0 ? "se venció" : "vence"} ${relD(o.d)}`));
  fondoSemanas(addD(t0, -35), fondoDueOn(t0)).forEach(w => w.pend.forEach(x => ag(x.fecha, "fondo", x.fecha < addD(t0, -2), `Aparta ${money(ingAparte(x))} para el fondo`, `Es el ${ingPct(x)}% de ${x.fuente}, que te entró ${relD(x.fecha)}.`, `${money(ingAparte(x))} de ${x.fuente}`)));
  S.deudas.filter(d => !deudaPagada(d) && d.fecha && d.fecha <= lim).forEach(d => ag(d.fecha, "deuda", d.fecha < t0, `Págale a ${deudaTit(d)}: ${money(N(d.monto))}`, d.fecha < t0 ? `Deuda atrasada: era ${relD(d.fecha)}.` : `Se paga ${relD(d.fecha)}.`, `${money(N(d.monto))} a ${deudaTit(d)} · ${d.fecha < t0 ? "era" : "se paga"} ${relD(d.fecha)}`));
  cobrosAbiertos().filter(c => c.fechaEsperada && c.fechaEsperada <= lim).forEach(c => ag(c.fechaEsperada, "cobro", c.fechaEsperada < t0, `Cóbrale a ${c.persona}: ${money(cobroSaldo(c))}`, `Quedó de pagarte ${relD(c.fechaEsperada)}.`, `${money(cobroSaldo(c))} a ${c.persona} · ${c.fechaEsperada < t0 ? "era" : "te paga"} ${relD(c.fechaEsperada)}`));
  out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const fin = fondoDueOn(t0), sw = sobroSemana(fin), hasta = fin === t0 ? "hoy" : "el " + DIASL[parse(fin).getDay()];
  if (sw.sem && sw.falta) ag("", "semanal", true, "Se acabó la plata semanal", `Te dieron ${money(sw.sem)} y gastaste ${money(sw.gas)}: ${money(sw.falta)} de más.`, `Te pasaste ${money(sw.falta)} de ${money(sw.sem)}`);
  else if (sw.sem && sw.gas >= sw.sem * .8) ag("", "semanal", false, "Te queda poca plata semanal", `Te quedan ${money(sw.sobra)} de ${money(sw.sem)} hasta ${hasta}.`, `Te quedan ${money(sw.sobra)} de ${money(sw.sem)} · hasta ${hasta}`);
  const tm = tot(movsMes(cm));
  C.cats.forEach(c => { const p = presOf(cm, c.id); if (!p) return; const g = tm.cat[c.id] || 0, u = g / p * 100;
    if (u > 100) ag("", "tope", true, `Te pasaste en ${c.nombre}`, `Llevas ${money(g)} y tu tope era ${money(p)}: ${money(g - p)} de más.`, `${c.nombre}: te pasaste ${money(g - p)}`, c.id);
    else if (u >= 80) ag("", "tope", false, `${c.nombre} va en ${Math.round(u)}%`, `Llevas ${money(g)} de ${money(p)}. Te quedan ${money(p - g)}.`, `${c.nombre}: te quedan ${money(p - g)}`, c.id); });
  return out; }
//</calculos>

// ---------- utilidades de interfaz ----------
// los números visibles suben desde 0 al abrir la app o una pestaña; el reloj es uno solo, así que si algo se vuelve a pintar a mitad de camino, sigue donde iba
const CT = new Map(), CT_MS = 900, CT_RE = /^(\s*[−+-]?\s*\$?\s*)(\d{1,3}(?:\.\d{3})+|\d+)(\s*%?\s*)$/;
let ctT0 = -1e9, ctAF = 0, animN = 0;
function animar() { ctT0 = performance.now(); animN++; }
function contar() { const v = document.querySelector(".view.on"); if (!v || performance.now() - ctT0 >= CT_MS || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT), l = []; let n;
  while ((n = w.nextNode())) { if (CT.has(n)) continue; const m = CT_RE.exec(n.data); if (!m) continue; const e = n.parentElement;
    if (!/[$%]/.test(n.data) && !e.closest(".val,.gc,.sumv")) continue; if (e.closest("svg,select,output,.mv,.day-h,.hide,.recharts-wrapper")) continue;
    const q = +m[2].replace(/\./g, ""), b = q && e.getBoundingClientRect(); if (q && b.width && b.bottom > 0 && b.top < innerHeight) l.push([n, {a:m[1], q, z:m[3], fin:n.data}]); }
  l.forEach(([n, o]) => CT.set(n, o)); cancelAnimationFrame(ctAF); ctPaso(); clearTimeout(contar.t); contar.t = setTimeout(ctPaso, CT_MS + 200); }
function ctPaso() { const p = Math.min(1, (performance.now() - ctT0) / CT_MS), k = 1 - Math.pow(1 - p, 4);
  CT.forEach((o, n) => { if (!n.isConnected) CT.delete(n); else n.data = p < 1 ? o.a + Math.round(o.q * k).toLocaleString("es-CO") + o.z : o.fin; });
  if (p < 1) ctAF = requestAnimationFrame(ctPaso); else setTimeout(() => { if (performance.now() - ctT0 >= CT_MS) CT.clear(); }, 50); }
// aplica mayus() a todo lo que se muestra, también a lo que escribes en minúscula; no cambia lo guardado
function mayusEn(raiz) { const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {acceptNode:n => n.nodeType === 1 && /^(svg|script|style|textarea|input)$/i.test(n.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  let n, bloque = null, inicio = true;
  while ((n = w.nextNode())) { if (n.nodeType === 1) { if (n.tagName === "BR") inicio = true; continue; }
    if (!n.data.trim()) continue;
    let b = n.parentElement; while (b !== document.body && getComputedStyle(b).display === "inline") b = b.parentElement;
    if (b !== bloque) { bloque = b; inicio = !b.matches(".val > small"); }
    const t = mayus(n.data, inicio); if (t !== n.data) n.data = t;
    inicio = /[.·:]\s+$/.test(t); }
  raiz.querySelectorAll("[placeholder]").forEach(e => { const t = mayus(e.placeholder); if (t !== e.placeholder) e.placeholder = t; }); }
new MutationObserver(ms => { const s = new Set();
  ms.forEach(m => { if (CT.has(m.target)) return; let e = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!e || !e.isConnected || e.closest("svg")) return; while (e !== document.body && getComputedStyle(e).display === "inline") e = e.parentElement; s.add(e); });
  s.forEach(e => { for (let p = e.parentElement; p; p = p.parentElement) if (s.has(p)) return; mayusEn(e); }); }).observe(document.body, {childList:true, characterData:true, subtree:true});
mayusEn(document.body);
let toastT;
function toast(msg) { const e = $("toast"); e.textContent = msg; e.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => e.style.display = "none", 2600); }
function undoToast(msg, undo) { const e = $("toast"); e.innerHTML = `<span>${esc(msg)}</span><button type="button" class="undo">Deshacer</button>`; e.style.display = "flex"; clearTimeout(toastT);
  e.querySelector(".undo").addEventListener("click", () => { e.style.display = "none"; undo(); }); toastT = setTimeout(() => e.style.display = "none", 7000); }
function note(msg) { const n = $("notice"); n.textContent = msg; n.classList.toggle("show", !!msg); }
async function copyText(txt, okMsg) {
  try { await navigator.clipboard.writeText(txt); toast(okMsg); return true; }
  catch (e) { showView("panel"); const o = $("pn-out"); o.value = txt; o.classList.remove("hide"); o.focus(); o.select(); toast("Selecciona el texto y cópialo."); return false; }
}
const KC = {menta:"#34C759", durazno:"#FF8D28", cielo:"#0088FF", rosa:"#FF383C", lavanda:"#6155F5", arena:"#FFCC00", soft:"#8E8E93"};
const kpi = (lab, val, sub, bg, cls) => `<div class="kpi ${cls || ""}" style="--kc:${KC[bg] || "var(--accent)"}"><div class="lab">${lab}</div><div class="val${String(val).startsWith("−") ? " neg" : ""}">${val}</div><div class="sub">${sub || ""}</div></div>`;
const editing = el => { const a = document.activeElement; return a && el.contains(a) && a.matches("input,select,textarea"); };
function setSeg(id, v, attr) { document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset[attr || "v"] === v))); }
const segVal = (id, attr) => { const b = document.querySelector(`#${id} button[aria-pressed="true"]`); return b ? b.dataset[attr || "v"] : ""; };
const moneyFmtInput = el => { const d = el.value.replace(/\D/g, ""); el.value = d ? fmtN(+d) : ""; };
const mVal = v => v === "" || v == null || !N(v) ? "" : fmtN(N(v));
function chipsHTML(items, sel, sm) { return items.map(([v, l, c]) => `<button type="button" class="chip-t ${sm ? "sm" : ""}" data-v="${esc(v)}" aria-pressed="${v === sel}" style="--ac:${esc(c || "var(--accent)")}">${c ? "<i></i>" : ""}${esc(l)}</button>`).join(""); }
function chipPick(id, cb) { $(id).addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return;
  $(id).querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); if (cb) cb(b.dataset.v); }); }
const chipVal = id => { const b = $(id).querySelector('[aria-pressed="true"]'); return b ? b.dataset.v : ""; };
const barColor = p => p > 100 ? "#FF383C" : p > 80 ? "#FF8D28" : "#34C759";
const usoPill = (p, has) => !has ? `<span class="pill n">Sin tope</span>` : p > 100 ? `<span class="pill bad">${Math.round(p)}%</span>` : p > 80 ? `<span class="pill mid">${Math.round(p)}%</span>` : `<span class="pill ok">${Math.round(p)}%</span>`;
function fillSelect(el, opts, keep) { const prev = el.value; el.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(""); el.value = keep && opts.some(o => o[0] === prev) ? prev : opts[0][0]; }
const mesOpts = () => mesesConDatos().map(m => [m, mesL(m)]);
const mesOptsC = () => mesesConDatos().map(m => [m, cap(MES[+m.slice(5) - 1]) + " " + m.slice(0, 4)]); // corto: cabe junto al título

// ---------- gráficos ----------
const shortM = n => { const a = Math.abs(n), s = n < 0 ? "−" : "";
  if (a >= 1e6) return s + "$" + (Math.round(a / 1e5) / 10).toLocaleString("es-CO") + " M";
  if (a >= 1e3) return s + "$" + Math.round(a / 1e3) + " mil"; return s + "$" + Math.round(a); };
function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
const resolveVars = g => { const cs = getComputedStyle(document.documentElement); return g.replace(/var\(--([\w-]+)\)/g, (m, k) => (cs.getPropertyValue("--" + k) || "").trim() || "#999"); };
const topRound = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h)); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
let gradN = 0;
function smoothPath(pts) { if (!pts.length) return ""; let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), cl = v => Math.max(lo, Math.min(hi, v));
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, cl(p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, cl(p2[1] - (p3[1] - p1[1]) / 6)];
    d += `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`; }
  return d; }
function chart(el, o) {
  const W = Math.max(280, el.clientWidth || 600), H = o.height || 240, L = 6, R = 50, T = 14, B = 28;
  const has = o.series.some(s => s.values.some(v => v != null && v !== 0));
  if (!has) { el.innerHTML = `<div class="empty">Aún no hay datos para este gráfico.</div>`; return; }
  const n = o.labels.length;
  let mx = 0, mn = 0;
  if (o.stacked) o.labels.forEach((_, i) => { let p = 0, q = 0; o.series.forEach(s => { const v = s.values[i] || 0; if (v > 0) p += v; else q += v; }); mx = Math.max(mx, p); mn = Math.min(mn, q); });
  else o.series.forEach(s => s.values.forEach(v => { if (v != null) { mx = Math.max(mx, v); mn = Math.min(mn, v); } }));
  const step = niceMax(Math.max(mx, -mn, 1) / 2);
  const top = Math.max(step, Math.ceil(mx / step) * step), bot = mn < 0 ? -Math.ceil(-mn / step) * step : 0;
  const y = v => T + (top - v) / (top - bot) * (H - T - B);
  const x0 = L, cw = (W - L - R) / n;
  let g = "";
  const ticks = Math.round((top - bot) / step);
  for (let k = 0; k <= ticks; k++) { const v = bot + step * k; const yy = y(v);
    g += `<line x1="${L}" x2="${W - R + 4}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/><text x="${W - R + 10}" y="${yy + 4}" text-anchor="start" font-size="11" fill="var(--gray)">${esc(shortM(v))}</text>`; }
  const lstep = Math.ceil(n / Math.max(1, Math.floor((W - L - R) / 52)));
  o.labels.forEach((lb, i) => { if (i % lstep === 0 || (i === n - 1 && lstep === 1)) g += `<text x="${x0 + cw * i + cw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--gray)">${esc(lb)}</text>`; });
  if (o.type === "line" || o.type === "area") {
    const s = o.series[0], gid = "fg" + (++gradN), pts = [];
    s.values.forEach((v, i) => { if (v != null) pts.push([x0 + cw * i + cw / 2, y(v), i]); });
    const d = smoothPath(pts.map(q => [q[0], q[1]]));
    g += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.color}" stop-opacity=".22"/><stop offset="100%" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs>`;
    if (pts.length) g += `<path class="area" d="${d}L${pts[pts.length - 1][0]} ${y(Math.max(bot, 0))}L${pts[0][0]} ${y(Math.max(bot, 0))}Z" fill="url(#${gid})"/>`;
    g += `<path class="ln" d="${d}" fill="none" stroke="${s.color}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.values.forEach((v, i) => { if (v == null) return; const xx = x0 + cw * i + cw / 2; const tp = esc(o.labels[i] + "\n" + (s.name ? s.name + ": " : "") + money(v));
      g += `<rect class="hit" x="${xx - cw / 2}" y="${T}" width="${cw}" height="${H - T - B}" fill="transparent" data-tip="${tp}"/>`; });
    if (pts.length) { const lp = pts[pts.length - 1]; g += `<circle class="lastpt" cx="${lp[0]}" cy="${lp[1]}" r="5" fill="${s.color}" stroke="var(--surface)" stroke-width="2.5"/>`; }
  } else {
    const bw = Math.min(o.series.length > 1 && !o.stacked ? 54 : 30, cw * .7);
    o.labels.forEach((lb, i) => {
      const cx = x0 + cw * i + cw / 2;
      if (o.stacked) { let p = 0; const tipAll = lb + "\n" + o.series.filter(s => s.values[i]).map(s => s.name + ": " + money(s.values[i])).join("\n");
        const segs = o.series.map(s => s.values[i] || 0), lastK = segs.reduce((a, v, k) => v > 0 ? k : a, -1);
        o.series.forEach((s, k) => { const v = segs[k]; if (v <= 0) return; const y1 = y(p + v), y2 = y(p);
          g += k === lastK ? `<path class="bar" d="${topRound(cx - bw / 2, y1, bw, Math.max(1, y2 - y1), 6)}" fill="${s.color}"/>` : `<rect class="bar" x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${Math.max(1, y2 - y1)}" fill="${s.color}"/>`; p += v; });
        if (segs.some(v => v > 0)) g += `<rect class="hit" x="${cx - cw / 2}" y="${T}" width="${cw}" height="${H - T - B}" fill="transparent" data-tip="${esc(tipAll)}"/>`;
      } else { const k = o.series.length, w = bw / k, tipAll = k > 1 ? lb + "\n" + o.series.map(s => s.name + ": " + money(s.values[i] || 0)).join("\n") : lb + "\n" + (o.series[0].name ? o.series[0].name + ": " : "") + money(o.series[0].values[i] || 0);
        o.series.forEach((s, j) => { const v = s.values[i]; if (v == null || v === 0) return; const c = (o.colors && o.colors[i]) || s.color;
          const y1 = y(Math.max(0, v)), y2 = y(Math.min(0, v)), xx = cx - bw / 2 + j * w, ww = Math.max(2, w - (k > 1 ? 4 : 0));
          g += v >= 0 ? `<path class="bar" d="${topRound(xx, y1, ww, Math.max(1, y2 - y1), Math.min(6, ww / 2))}" fill="${c}"/>` : `<rect class="bar" x="${xx}" y="${y1}" width="${ww}" height="${Math.max(1, y2 - y1)}" rx="3" fill="${c}" opacity=".7"/>`; });
        if (o.series.some(s => s.values[i])) g += `<rect class="hit" x="${cx - cw / 2}" y="${T}" width="${cw}" height="${H - T - B}" fill="transparent" data-tip="${esc(tipAll)}"/>`;
      }
    });
  }
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || "Gráfico")}" style="font-family:var(--text)">${resolveVars(g)}</svg>`;
}
// resumen sobre la gráfica (rótulo, valor grande, unidad y rango)
const sumh = (cap, v, rg) => `<div class="sumh"><span class="cap">${esc(cap)}</span><div class="sumv"><b${v < 0 ? ' class="neg"' : ""}>${money(v)}</b><span>COP</span></div>${rg ? `<span class="rg">${esc(rg)}</span>` : ""}</div>`;
// anillo tipo Actividad
function ringSVG(f, color, size) { size = size || 112; const sw = Math.round(size * .12), r = (size - sw) / 2, c = 2 * Math.PI * r, k = Math.max(0, Math.min(1, f || 0));
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-opacity=".15" stroke-width="${sw}"/><circle class="gp" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - k)).toFixed(1)}" style="--c:${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"${k <= 0 ? ' opacity="0"' : ""}/></svg>`; }
const DOTC = {ok:"#34C759", mid:"#FF8D28", bad:"#FF383C", n:"#8E8E93"};
function gauge(title, f, color, big, small, tone, msg, sub) {
  return `<div class="gauge"><div class="gt">${esc(title)}</div><div class="gb"><div class="gr">${ringSVG(f, color)}<div class="gc"><b>${big}</b><span>${esc(small)}</span></div></div>
    <div><div class="gm"><i style="background:${DOTC[tone] || DOTC.n}"></i><span>${esc(msg)}</span></div>${sub ? `<div class="gsub">${sub}</div>` : ""}</div></div></div>`; }
function donut(el, items, centerLab) {
  const total = items.reduce((s, x) => s + x.v, 0);
  if (!total) { el.innerHTML = `<div class="empty">Aún no hay gastos este mes.</div>`; return; }
  const R = 92, r = 64, cx = 110, cy = 110; let a = -Math.PI / 2, g = "";
  items.forEach((x, k) => { const f = x.v / total, a2 = a + f * Math.PI * 2, gap = items.length > 1 ? 0.018 : 0;
    const s1 = a + gap, s2 = a2 - gap, large = s2 - s1 > Math.PI ? 1 : 0;
    const p = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
    const tp = esc(x.l + "\n" + money(x.v) + " · " + Math.round(f * 100) + "%");
    if (f >= 0.999) g += `<circle class="slice" cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${x.c}" stroke-width="${R - r}" data-tip="${tp}"/>`;
    else if (s2 > s1) { const [x1, y1] = p(R, s1), [x2, y2] = p(R, s2), [x3, y3] = p(r, s2), [x4, y4] = p(r, s1);
      g += `<path class="slice" style="animation-delay:${k * 60}ms" d="M${x1} ${y1}A${R} ${R} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${large} 0 ${x4} ${y4}Z" fill="${x.c}" data-tip="${tp}"/>`; }
    a = a2; });
  el.innerHTML = `<div class="donut"><div class="rc-donut-c"><svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="Gastos por categoría">${resolveVars(g)}</svg><div class="rc-center"><span>Gasto total · ${esc(centerLab)}</span><b>${money(total)}</b></div></div>
    <div class="dl-list">${items.map(x => `<div><i style="background:${esc(x.c)}"></i><span>${esc(x.l)}</span><b>${money(x.v)}</b><span class="p">${Math.round(x.v / total * 100)}%</span></div>`).join("")}</div></div>`;
}

// ----- Recharts (se carga aparte; si no carga, quedan los gráficos SVG de arriba) -----
let RC = null;
const RC_LIBS = [["lib/react.production.min.js"], ["lib/react-dom.production.min.js"], ["lib/prop-types.min.js"], ["lib/Recharts.js"]];
function loadOne(urls) { return new Promise((res, rej) => { let i = 0;
  const next = () => { if (i >= urls.length) return rej(new Error("no cargó")); const sc = document.createElement("script"); let done = false;
    const t = setTimeout(() => { if (!done) { done = true; sc.remove(); next(); } }, 9000);
    sc.src = urls[i++]; sc.async = false; sc.crossOrigin = "anonymous";
    sc.onload = () => { if (done) return; done = true; clearTimeout(t); res(); };
    sc.onerror = () => { if (done) return; done = true; clearTimeout(t); sc.remove(); next(); };
    document.head.appendChild(sc); };
  next(); }); }
async function loadRecharts() {
  try { for (const u of RC_LIBS) await loadOne(u);
    const React = window.React, ReactDOM = window.ReactDOM, R = window.Recharts;
    if (!React || !ReactDOM || !ReactDOM.createRoot || !R || !R.ResponsiveContainer) return;
    class EB extends React.Component { constructor(p) { super(p); this.state = {e:null}; } static getDerivedStateFromError(e) { return {e}; }
      componentDidCatch() { if (RC) { RC = null; setTimeout(render, 0); } } render() { return this.state.e ? null : this.props.children; } }
    RC = {React, ReactDOM, R, h:React.createElement, EB};
    render();
  } catch (e) { RC = null; }
}
function rcMount(el, node) { if (!el._root) { el.innerHTML = ""; el._root = RC.ReactDOM.createRoot(el); } el._root.render(RC.h(RC.EB, {key:animN}, node)); }
function rcFree(el) { if (el._root) { try { el._root.unmount(); } catch (e) {} el._root = null; } }
function RTip(props) { const {active, payload, label} = props, h = RC.h; if (!active || !payload || !payload.length) return null;
  return h("div", {className:"rtip"}, label != null && label !== "" ? h("div", {className:"rtip-h"}, label) : null,
    payload.filter(p => p.value != null).map((p, i) => h("div", {key:i, className:"rtip-r"}, h("i", {style:{background:(p.payload && p.payload.c) || p.color || p.fill}}), h("span", null, p.name), h("b", null, money(p.value))))); }
const axisProps = () => ({tickLine:false, axisLine:false, tick:{fontSize:11, fill:"var(--gray)"}});
function rcEmpty(el, msg) { if (RC && el._root) rcMount(el, RC.h("div", {className:"empty"}, msg)); else { rcFree(el); el.innerHTML = `<div class="empty">${esc(msg)}</div>`; } }
function vBar(el, o) {
  const has = o.series.some(s => s.values.some(v => v)); if (!has) return rcEmpty(el, "Aún no hay datos para este gráfico.");
  if (!RC) { rcFree(el); return chart(el, o); }
  const {R, h} = RC, data = o.labels.map((l, i) => { const d = {label:l}; o.series.forEach((s, j) => d["s" + j] = s.values[i] || 0); return d; });
  rcMount(el, h(R.ResponsiveContainer, {width:"100%", height:o.height || 250},
    h(R.BarChart, {data, margin:{top:10, right:6, left:0, bottom:0}, barGap:4, barCategoryGap:"22%"},
      h(R.CartesianGrid, {vertical:false, stroke:"var(--line)"}),
      h(R.XAxis, Object.assign({dataKey:"label"}, axisProps())),
      h(R.YAxis, Object.assign({tickFormatter:shortM, width:50, orientation:"right", tickCount:3}, axisProps())),
      h(R.Tooltip, {content:h(RTip), cursor:{fill:"rgba(118,118,128,.10)", radius:8}}),
      o.series.map((s, j) => h(R.Bar, {key:j, dataKey:"s" + j, name:s.name, fill:s.color, stackId:o.stacked ? "a" : undefined, maxBarSize:o.stacked ? 34 : 22,
        radius:o.stacked ? (j === o.series.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]) : [6, 6, 0, 0], isAnimationActive:true, animationDuration:700, animationEasing:"ease-out"})))));
}
function vArea(el, o) {
  if (!o.values.some(v => v)) return rcEmpty(el, o.empty || "Aún no hay datos para este gráfico.");
  if (!RC) { rcFree(el); return chart(el, {type:"area", labels:o.labels, height:o.height, aria:o.name, series:[{name:o.name, color:o.color, values:o.values}]}); }
  const {R, h} = RC, gid = "ga-" + el.id, data = o.labels.map((l, i) => ({label:l, v:o.values[i]})), lastI = o.values.reduce((a, v, i) => v != null ? i : a, -1);
  rcMount(el, h(R.ResponsiveContainer, {width:"100%", height:o.height || 250},
    h(R.AreaChart, {data, margin:{top:10, right:8, left:0, bottom:0}},
      h("defs", null, h("linearGradient", {id:gid, x1:0, y1:0, x2:0, y2:1}, h("stop", {offset:"0%", stopColor:o.color, stopOpacity:.22}), h("stop", {offset:"100%", stopColor:o.color, stopOpacity:0}))),
      h(R.CartesianGrid, {vertical:false, stroke:"var(--line)"}),
      h(R.XAxis, Object.assign({dataKey:"label", minTickGap:18}, axisProps())),
      h(R.YAxis, Object.assign({tickFormatter:shortM, width:50, orientation:"right", tickCount:3}, axisProps())),
      h(R.Tooltip, {content:h(RTip), cursor:{stroke:"var(--gray)"}}),
      h(R.Area, {type:"monotone", dataKey:"v", name:o.name, stroke:o.color, strokeWidth:2.8, fill:`url(#${gid})`, dot:(pp) => pp.index === lastI ? h("circle", {key:"l", cx:pp.cx, cy:pp.cy, r:5, fill:o.color, stroke:"var(--surface)", strokeWidth:2.5}) : h("g", {key:pp.index}), activeDot:{r:5, strokeWidth:2.5, stroke:"var(--surface)"}, isAnimationActive:true, animationDuration:900}))));
}
function vDonut(el, items, centerLab) {
  const total = items.reduce((s, x) => s + x.v, 0);
  if (!total) return rcEmpty(el, "Aún no hay gastos este mes.");
  if (!RC) { rcFree(el); return donut(el, items, centerLab); }
  const {R, h} = RC;
  rcMount(el, h("div", {className:"donut"},
    h("div", {className:"rc-donut-c"},
      h(R.ResponsiveContainer, {width:"100%", height:220},
        h(R.PieChart, null,
          h(R.Pie, {data:items, dataKey:"v", nameKey:"l", innerRadius:70, outerRadius:96, paddingAngle:items.length > 1 ? 2 : 0, cornerRadius:8, stroke:"none", isAnimationActive:true, animationDuration:900},
            items.map((d, i) => h(R.Cell, {key:i, fill:d.c}))),
          h(R.Tooltip, {content:h(RTip)}))),
      h("div", {className:"rc-center"}, h("span", null, "Gasto total · " + centerLab), h("b", null, money(total)))),
    h("div", {className:"dl-list"}, items.map((x, i) => h("div", {key:i}, h("i", {style:{background:x.c}}), h("span", null, x.l), h("b", null, money(x.v)), h("span", {className:"p"}, Math.round(x.v / total * 100) + "%"))))));
}
const tip = $("tip");
const verTip = e => { const t = e.target.closest && e.target.closest("[data-tip]"); if (!t) { tip.style.display = "none"; return; }
  tip.textContent = t.getAttribute("data-tip"); tip.style.display = "block";
  const r = t.getBoundingClientRect(); const tw = tip.offsetWidth;
  tip.style.left = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)) + "px";
  tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + "px"; };
["pointerover", "focusin"].forEach(k => document.addEventListener(k, verTip));
document.addEventListener("scroll", () => tip.style.display = "none", {passive:true});

// ---------- filas ----------
function movRow(x, noDate) {
  const v = N(x.monto); let t, parts = [], dot, sign, pill = "";
  const cp = (txt, c) => `<span class="cpill" style="--c:${esc(c)}">${esc(txt)}</span>`;
  if (x.tipo === "gasto") { t = x.concepto || catName(x.cat); dot = catColor(x.cat); sign = "−"; pill = cp(catName(x.cat), catColor(x.cat));
    parts = [x.bolsillo, x.metodo]; pill += `<span class="src ${x.plata === "otra" ? "propia" : "sem"}">${x.plata === "otra" ? "Plata propia" : "Plata semanal"}</span>`; if (N(x.deAhorro)) parts.push(`${money(N(x.deAhorro))} con ahorro`); if (x.fijo) parts.push("pago mensual"); }
  else if (x.tipo === "ingreso") { t = x.fuente === "Cobros" && x.concepto ? x.concepto : x.fuente || "Ingreso"; dot = fuenteColor(x.fuente); sign = "+"; pill = cp(x.fuente === "Cobros" ? "Cuenta por cobrar" : x.fuente || "Ingreso", fuenteColor(x.fuente));
    parts = [x.fuente === "Cobros" ? "" : x.concepto, "a " + (x.bolsillo || "Personal"), x.metodo === "Efectivo" ? "Efectivo" : "Transferencia", ahorrable(x) ? "" : "No se ahorra", N(x.reembolso) > 0 ? `${money(N(x.reembolso))} para pagar tu plata propia` : ""]; }
  else if (x.tipo === "ahorro") { t = x.meta === FONDO ? (x.prog ? "Fondo semanal" : "Abono al fondo") : "A Ahorro" + (x.ahCat && ahcById(x.ahCat) ? " · " + ahcName(x.ahCat) : ""); dot = ahcColor(ahcOf(x)); sign = ""; pill = cp(ahcName(ahcOf(x)), ahcColor(ahcOf(x)));
    parts = ["desde " + (x.bolsillo || "Personal"), x.concepto]; }
  else { t = x.meta === FONDO ? "Retiro del fondo" : "Saqué de Ahorro" + (x.ahCat && ahcById(x.ahCat) ? " · " + ahcName(x.ahCat) : ""); dot = "#F59E0B"; sign = ""; pill = cp("Retiro · " + ahcName(ahcOf(x)), "#F59E0B"); parts = ["a " + (x.bolsillo || "Personal"), x.concepto]; }
  if (!noDate) parts.unshift(cap(fD(x.fecha)));
  const ini = (x.tipo === "gasto" ? catName(x.cat) : t).trim().charAt(0).toUpperCase() || "·";
  return `<button type="button" class="mv" data-mov="${esc(x.id)}"><span class="dot" style="--dc:${esc(dot)}">${esc(ini)}</span><span style="min-width:0"><span class="t">${esc(t)}</span><span class="m">${pill}<span>${esc(parts.filter(Boolean).join(" · "))}</span></span></span><span class="a ${x.tipo}">${sign}${money(v)}</span></button>`;
}
function byDayHTML(list, sumTipo) {
  const byD = {}; list.forEach(x => (byD[x.fecha] = byD[x.fecha] || []).push(x));
  return Object.keys(byD).sort().reverse().map(d => { const s = byD[d].filter(x => x.tipo === sumTipo).reduce((a, x) => a + N(x.monto), 0);
    return `<div class="day-h"><span>${esc(cap(fD(d)))}</span><span>${money(s)}</span></div>${byD[d].map(x => movRow(x, true)).join("")}`; }).join("");
}

// ---------- INDICADORES SUPERIORES ----------
// grafica pequena de Hoy, solo para mirar: la linea del mes, el mes pasado punteado y las barras por dia
function miniSVG(tipo) { const d = finDatos(tipo, "mes", curM(), ""), W = 300, H = 100, yb = 100, y0 = 74, cw = W / d.n, X = i => (i + .5) * cw;
  const mx = Math.max(d.ac[d.hasta], d.hayAnt ? d.aa[d.n - 1] : 0) || 1, Y = v => y0 - v / mx * (y0 - 6), bm = Math.max(...d.dia, 1);
  const pt = d.ac.slice(0, d.hasta + 1).map((v, i) => [X(i), Y(v)]); if (pt.length === 1) pt.unshift([0, y0]);
  const ln = smoothPath(pt), id = "mini-" + tipo, u = pt[pt.length - 1];
  return `<div class="mini-g"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <path class="mb" d="M0 ${y0}H${W}"/>${d.dia.map((v, i) => v ? `<rect x="${i * cw + cw * .15}" y="${yb - Math.max(2, v / bm * 20)}" width="${cw * .7}" height="${Math.max(2, v / bm * 20)}"/>` : "").join("")}
    ${d.hayAnt ? `<path class="ma" d="${smoothPath(d.aa.map((v, i) => [X(i), Y(v)]))}"/>` : ""}<path d="${ln}L${u[0]} ${y0}L${pt[0][0]} ${y0}Z" fill="url(#${id})"/><path class="ml" d="${ln}"/></svg><i style="left:${u[0] / W * 100}%;top:${u[1]}%"></i></div>`; }
let ksHTML = "";
function renderKstrip() {
  const cm = curM(), pm = addM(cm, -1), day = parse(today()).getDate();
  const t = tot(movsMes(cm)), p = tot(movsMes(pm).filter(x => parse(x.fecha).getDate() <= day));
  const pct = (a, b, inv) => { if (!b) return "";
    const d = (a - b) / Math.abs(b) * 100, up = d >= 0, cls = Math.abs(d) < 0.5 ? "n" : (inv ? !up : up) ? "up" : "down";
    return `<div class="foot"><span class="dl ${cls}">${up ? "▲" : "▼"} ${Math.abs(Math.round(d))}%</span><span>Vs. mes pasado</span></div>`; };
  const cab = (ic, lab) => `<div class="lab"><i>${ic}</i>${lab}</div>`, uso = t.ing ? Math.round(t.gas / t.ing * 100) : 0;
  const mini = (tipo, v, ic, lab, val, foot) => `<button type="button" class="ks mini ${tipo}" data-goview="${v}">${cab(ic, lab)}<div class="val">${val}</div>${foot}${miniSVG(tipo)}</button>`;
  const t0 = today(), sg = (C.sinGasto || []).includes(t0), gastoHoy = S.movs.some(x => x.tipo === "gasto" && x.fecha === t0);
  $("no-gaste").classList.toggle("hide", gastoHoy); $("no-gaste").setAttribute("aria-pressed", String(sg));
  const html = `<div class="ks saldo" style="--kc:var(--blue)"><div class="sd-i">${cab(IC.wallet, "Saldo del mes")}<div class="val${t.disp < 0 ? " neg" : ""}">${money(t.disp)}</div>${pct(t.disp, p.disp)}</div>
      ${t.ing ? `<div class="sd-u"><div class="sd-t"><span>Gastaste</span><b>${uso}% de lo que te entró</b></div><div class="progress"><i style="width:${Math.min(100, uso)}%;background:var(--${uso > 100 ? "red" : "blue"})"></i></div></div>` : ""}
</div>`
    + mini("ingreso", "ingresos", IC.up, "Ingresos", money(t.ing), pct(t.ing, p.ing)) + mini("gasto", "gastos", IC.down, "Gastos", money(t.gas), pct(t.gas, p.gas, true));
  if (html !== ksHTML) $("kstrip").innerHTML = ksHTML = html; // sin cambios no se repite la animacion
}

// ---------- HOY ----------
// ---------- efectivo y transferencia ----------
// Ingresos: como te llegaron (sin dato = transferencia). Gastos: método (Efectivo = efectivo; Nequi, Daviplata, tarjeta y transferencia = transferencia).
// Lo que pasas a Ahorro sale de transferencia y lo que sacas de Ahorro vuelve a transferencia.
const medioDe = x => x.metodo === "Efectivo" ? "ef" : "tr";
function cajaSaldos(skipId) {
  const bs = C.base || {}, r = {tr:{v:N(bs.tr), ent:0, sal:0}, ef:{v:N(bs.ef), ent:0, sal:0}};
  const add = (k, v) => { r[k].v += v; if (v >= 0) r[k].ent += v; else r[k].sal -= v; };
  S.movs.forEach(x => { const v = N(x.monto); if (!v) return;
    if (x.tipo === "ingreso") add(medioDe(x), v);
    else if (x.tipo === "gasto") add(medioDe(x), -v);
    else if (x.tipo === "ahorro") add(medioDe(x), -v);
    else if (x.tipo === "retiro") add(medioDe(x), v); });
  S.caja.forEach(c => { if (c.id === skipId) return; const v = N(c.monto);
    if (c.tipo === "retirar") { r.tr.v -= v; r.ef.v += v; }
    else if (c.tipo === "consignar") { r.ef.v -= v; r.tr.v += v; }
    else if (c.tipo === "ajuste" && (c.medio === "tr" || c.medio === "ef")) r[c.medio].v += v; });
  return r;
}
const CJ_T = {retirar:"Retiro", consignar:"Consignación", ajuste:"Ajuste"};
// avisos: campana pequeña; el aviso sale solo de vez en cuando al entrar
let AVISOS = [], avShown = false, avTimer = null;
function avSet(show, auto) { const p = $("av-pop"); p.classList.toggle("hide", !show); clearTimeout(avTimer); if (show && auto) avTimer = setTimeout(() => p.classList.add("hide"), 7000); }
function avAuto() { if (avShown || !AVISOS.length) return; avShown = true; let last = 0; try { last = N(localStorage.getItem("finanzas-av-ts")); } catch (e) {}
  if (Date.now() - last < 6 * 36e5) return; try { localStorage.setItem("finanzas-av-ts", String(Date.now())); } catch (e) {} avSet(true, true); }
$("av-bell").addEventListener("click", e => { e.stopPropagation(); avSet($("av-pop").classList.contains("hide")); });
document.addEventListener("click", e => { if (!e.target.closest("#av-pop")) avSet(false); });
function renderCaja() {
  if (!$("cj-tr")) return;
  const r = cajaSaldos(), m = curM();
  const mes = k => { const t = {ent:0, sal:0}; S.movs.filter(x => ym(x.fecha) === m).forEach(x => { if (medioDe(x) !== k) return; const v = N(x.monto);
    if (x.tipo === "ingreso" || x.tipo === "retiro") t.ent += v; else t.sal += v; }); return t; };
  [["tr", "cj-tr"], ["ef", "cj-ef"]].forEach(([k, id]) => { const v = Math.round(r[k].v), t = mes(k);
    $(id).innerHTML = `<b${v < 0 ? ' class="neg"' : ""}>${money(v)}</b>`;
    const bv = N((C.base || {})[k]);
    $(id + "-b").innerHTML = "";
    $(id + "-s").innerHTML = v < 0 ? `<span class="caja-warn">No puede quedar en negativo: toca la <b>tuerca</b> y escribe lo que tienes de verdad.</span>`
      : `${t.ent ? `<span class="dpill up">+${money(t.ent)}</span>` : ""}${t.sal ? `<span class="dpill dn">−${money(t.sal)}</span>` : ""}`; });
  const list = S.caja.slice().sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || N(b.creado) - N(a.creado));
  $("cj-card").classList.toggle("hide", !list.length);
  $("cj-n").textContent = list.length > 6 ? `Últimos 6 de ${list.length}` : "";
  $("cj-list").innerHTML = list.slice(0, 6).map(c => {
    const det = c.tipo === "retirar" ? "De transferencia a efectivo" : c.tipo === "consignar" ? "De efectivo a transferencia" : `${c.medio === "ef" ? "Efectivo" : "Transferencia"} ajustado a ${money(N(c.real))}`;
    const v = N(c.monto), amt = c.tipo === "ajuste" ? (v >= 0 ? "+" : "−") + money(Math.abs(v)) : money(v);
    return `<button type="button" class="cj-row" data-cajaedit="${esc(c.id)}"><span class="cj-dot ${esc(c.tipo)}"></span><span class="cj-t"><b>${CJ_T[c.tipo] || "Movimiento"}</b><small>${esc(cap(fD(c.fecha)))} · ${esc(det)}${c.nota ? " · " + esc(c.nota) : ""}</small></span><span class="cj-m">${amt}</span></button>`; }).join("");
}
let CJ = null, CJT = "retirar";
function openCaja(tipo, c) {
  CJ = c || null; CJT = c ? (c.tipo === "ajuste" ? "ajuste-" + c.medio : c.tipo) : tipo;
  if (CJT.startsWith("base-")) { const k = CJT.slice(5), bv = N((C.base || {})[k]);
    $("cj-title").textContent = "Base inicial: " + (k === "ef" ? "efectivo" : "transferencia");
    $("cj-h").textContent = "";
    $("cj-lab").textContent = `¿Con cuánto empezaste en ${k === "ef" ? "efectivo" : "transferencia"}?`;
    $("cj-monto").value = bv ? mVal(bv) : ""; $("cj-fecha-f").classList.add("hide"); $("cj-nota").closest(".fld").classList.add("hide");
    $("cj-del").textContent = "Quitar base"; $("cj-del").classList.toggle("hide", !bv); $("cj-err").textContent = ""; openSheet("sh-caja", "cj-monto"); return; }
  $("cj-fecha-f").classList.remove("hide"); $("cj-nota").closest(".fld").classList.remove("hide"); $("cj-del").textContent = "Borrar";
  const r = cajaSaldos(c ? c.id : null), aj = CJT.startsWith("ajuste"), md = aj ? CJT.slice(7) : "";
  const T = {retirar:["Retirar", "", "¿Cuánto retiraste?"],
    consignar:["Consignar", "", "¿Cuánto consignaste?"],
    "ajuste-tr":["Ajustar transferencia", `Según tus registros: ${money(Math.round(r.tr.v))}`, "¿Cuánto tienes de verdad en transferencia?"],
    "ajuste-ef":["Ajustar efectivo", `Según tus registros: ${money(Math.round(r.ef.v))}`, "¿Cuánto tienes de verdad en efectivo?"]}[CJT];
  $("cj-title").textContent = (c ? "Editar: " : "") + T[0]; $("cj-h").textContent = T[1]; $("cj-lab").textContent = T[2];
  $("cj-monto").value = c ? mVal(aj ? N(c.real) : N(c.monto)) : "";
  $("cj-fecha").value = c ? c.fecha : today(); $("cj-nota").value = c ? c.nota || "" : "";
  $("cj-del").classList.toggle("hide", !c); $("cj-err").textContent = "";
  openSheet("sh-caja", c ? null : "cj-monto");
}
function renderSemanal() {
  if (!$("sem-body")) return; const t0 = today(), d = fondoDueOn(t0), sw = sobroSemana(d);
  const diasQ = Math.max(1, Math.round((parse(d) - parse(t0)) / 864e5) + 1);
  $("sem-rg").textContent = `${fD(sw.a)} al ${fD(d)}`;
  const gs = sortMov(S.movs.filter(x => deSemanal(x) && x.fecha >= sw.a && x.fecha <= d));
  $("sem-fold").classList.toggle("hide", !gs.length);
  $("sem-fold-s").textContent = `Ver ${gs.length} ${pl(gs.length, "gasto", "gastos")}`;
  $("sem-list").innerHTML = gs.map(x => movRow(x)).join("");
  const dp = deudaPropia(), dpHTML = dp > 0 ? `<div class="debt-box"><b>Debes ${money(dp)} a tu plata propia</b></div>` : "";
  if (!sw.sem) { $("sem-body").innerHTML = dpHTML + `${sw.gas ? `<p class="hint">Gastado: ${money(sw.gas)}</p>` : ""}
    <button class="ico btn" type="button" id="sem-add" style="margin-top:10px" aria-label="Registrar plata semanal" title="Registrar plata semanal">${MAS}</button>`; return; }
  const u = sw.gas / sw.sem * 100, tone = sw.falta ? "bad" : u > 85 ? "mid" : "ok", col = {ok:"#34C759", mid:"#FF8D28", bad:"#FF383C"}[tone];
  const porDia = sw.sobra / diasQ;
  $("sem-body").innerHTML = `<div class="sem-grid">
      <div class="sem-big"><span class="l">${sw.falta ? "Te hace falta" : "Te queda"}</span><b class="${sw.falta ? "neg" : ""}">${money(sw.falta || sw.sobra)}</b>
        <span class="l">${sw.falta ? "" : `${money(Math.floor(porDia / 100) * 100)} por día`}</span></div>
      <div class="sem-nums"><div><span class="l">Te dieron</span><b>${money(sw.sem)}</b></div><div><span class="l">Gastaste</span><b>${money(sw.gas)}</b></div></div>
    </div>
    <div class="progress" style="margin-top:12px"><i style="width:${Math.min(100, u)}%;background:${col}"></i></div>
    <div class="gm" style="margin-top:8px"><i style="background:${col}"></i><span>${sw.falta ? `Te pasaste ${money(sw.falta)}` : `${Math.round(u)}% gastado`}</span></div>
    ${dpHTML}
    ${sw.otra - sw.desde > 0 ? `<p class="hint" style="margin-top:6px">Además gastaste ${money(sw.otra - sw.desde)} con plata propia (no cuenta aquí).</p>` : ""}`;
}
function renderDC() {
  if (!$("dc-debo")) return; const t0 = today();
  const du = S.deudas.filter(d => !deudaPagada(d)).sort((a, b) => (a.fecha || "9999") < (b.fecha || "9999") ? -1 : 1), cb = cobrosAbiertos();
  const row = (t, sub, v, f) => { const late = f && f < t0; return `<div class="dc-r"><span><b>${esc(t)}</b><small${late ? ' class="late"' : ""}>${esc(sub)}${f ? (sub ? " · " : "") + (late ? "atrasada " : "") + relD(f) : ""}</small></span><span class="v">${money(v)}</span></div>`; };
  $("dc-debo").textContent = money(du.reduce((t, d) => t + N(d.monto), 0));
  $("dc-debo-l").innerHTML = du.length ? du.slice(0, 3).map(d => { const late = d.fecha && d.fecha < t0; return `<div class="dc-r"><span><b>${esc(deudaTit(d))}</b><small${late ? ' class="late"' : ""}>${esc(deudaSub(d))}${d.fecha ? (deudaSub(d) ? " · " : "") + (late ? "atrasada " : "") + relD(d.fecha) : ""}</small></span><span class="v">${money(N(d.monto))} <button class="btn small ok" type="button" data-pague="${esc(d.id)}" style="margin-left:6px">Pagué</button></span></div>`; }).join("") + (du.length > 3 ? `<div class="dc-more">y ${du.length - 3} más</div>` : "") : "";
  { const cm = curM(), act = fijosActivos(), pend = act.filter(f => !fijoPagado(f, cm)).map(f => ({f, d:fijoFecha(f, cm)})).sort((a, b) => a.d < b.d ? -1 : 1);
    const pag = act.length - pend.length;
    $("dc-mens").textContent = money(pend.reduce((t, x) => t + N(x.f.monto), 0));
    $("dc-mens-l").innerHTML = !act.length ? "" : !pend.length ? `<div class="dc-empty">Todo pagado ✓</div>`
      : pend.slice(0, 3).map(x => `<div class="dc-r"><span><b>${esc(x.f.nombre)}</b><small${x.d < t0 ? ' class="late"' : ""}>${x.d < t0 ? "vencido " : "vence "}${relD(x.d)}</small></span><span class="v">${money(N(x.f.monto))}</span></div>`).join("")
        + (pend.length > 3 ? `<div class="dc-more">y ${pend.length - 3} más</div>` : "") + (pag ? `<div class="dc-more">${pag} ${pl(pag, "pagado", "pagados")}</div>` : ""); }
  $("dc-deben").textContent = money(cb.reduce((t, c) => t + cobroSaldo(c), 0));
  $("dc-deben-l").innerHTML = cb.length ? cb.slice(0, 3).map(c => row(c.persona, c.concepto || "", cobroSaldo(c), c.fechaEsperada)).join("") + (cb.length > 3 ? `<div class="dc-more">y ${cb.length - 3} más</div>` : "") : "";
}
function renderHoy() {
  renderCaja(); renderSemanal(); renderDC();
  const t0 = today(), wk = monday(t0), cm = curM();
  const gH = S.movs.filter(x => x.tipo === "gasto" && x.fecha === t0).reduce((s, x) => s + N(x.monto), 0);
  const gW = S.movs.filter(x => x.tipo === "gasto" && x.fecha >= wk && x.fecha <= addD(wk, 6)).reduce((s, x) => s + N(x.monto), 0);
  const tm = tot(movsMes(cm));
  $("hoy-kpis").innerHTML = kpi("Gastado hoy", money(gH), "", "durazno") + kpi("Esta semana", money(gW), "", "cielo");
  // para no olvidar
  const items = [];
  fijosProximos().forEach(o => items.push({d:o.d, html:`<div class="todo"><span><span class="t">${esc(o.f.nombre)} · ${money(N(o.f.monto))}</span><span class="m" style="display:block">${o.dias < 0 ? `<b style="color:var(--bad-ink)">Se venció ${relD(o.d)}</b>` : `Pago mensual · vence ${relD(o.d)}`}</span></span><button class="btn small" type="button" data-pagar="${esc(o.f.id)}|${o.m}">Pagado</button></div>`}));
  fondoSemanas(addD(t0, -35), fondoDueOn(t0)).forEach(w => w.pend.forEach(x => { const v = ingAparte(x), late = x.fecha < addD(t0, -2);
    items.push({d:x.fecha, html:`<div class="todo"><span><span class="t">Fondo: apartar ${money(v)}</span><span class="m" style="display:block">${late ? `<b style="color:var(--bad-ink)">Pendiente desde ${relD(x.fecha)}</b>` : `Te entró ${relD(x.fecha)}`} · ${ingPct(x)}% de ${esc(x.fuente)} (${money(N(x.monto))})</span></span><button class="btn small ok" type="button" data-apartei="${esc(x.id)}">Ya lo aparté</button></div>`}); }));
  S.deudas.filter(d => !deudaPagada(d) && d.fecha && d.fecha <= addD(t0, 3)).forEach(d => items.push({d:d.fecha, html:`<div class="todo"><span><span class="t">Pagarle a ${esc(deudaTit(d))} · ${money(N(d.monto))}</span><span class="m" style="display:block">${d.fecha < t0 ? `<b style="color:var(--bad-ink)">Deuda atrasada: era ${relD(d.fecha)}</b>` : `Deuda · se paga ${relD(d.fecha)}`}</span></span><button class="btn small ok" type="button" data-pague="${esc(d.id)}">Pagué</button></div>`}));
  cobrosAbiertos().filter(c => c.fechaEsperada && c.fechaEsperada <= addD(t0, 3)).forEach(c => items.push({d:c.fechaEsperada, html:`<div class="todo"><span><span class="t">Cobrarle a ${esc(c.persona)} · ${money(cobroSaldo(c))}</span><span class="m" style="display:block">${c.fechaEsperada < t0 ? `<b style="color:var(--bad-ink)">Quedó de pagarte ${relD(c.fechaEsperada)}</b>` : `Quedó de pagarte ${relD(c.fechaEsperada)}`}</span></span><button class="btn small" type="button" data-mepago="${esc(c.id)}">Me pagó</button></div>`}));
  items.sort((a, b) => a.d < b.d ? -1 : 1);
  AVISOS = avisosHoy(); const nA = AVISOS.length;
  $("av-pop").innerHTML = `<b class="av-h">Notificaciones</b>` + (nA ? AVISOS.map(({c, h, p}) => `<div class="av ${c}"><strong>${esc(h)}</strong>${esc(p)}</div>`).join("") : `<div class="av-no">No tienes notificaciones.</div>`) + avPie();
  $("av-n").textContent = nA; $("av-n").classList.toggle("hide", !nA); $("av-bell").classList.toggle("vacia", !nA);
  $("av-bell").setAttribute("aria-label", nA ? `Notificaciones: ${nA}` : "Notificaciones: ninguna"); avAuto();
  $("hoy-todo-card").classList.toggle("hide", !items.length);
  $("hoy-todo").innerHTML = items.map(i => i.html).join("");
  const pend = S.pendientes.filter(p => !p.hecho).sort((a, b) => N(a.creado) - N(b.creado)), hechos = S.pendientes.filter(p => p.hecho).sort((a, b) => N(b.hechoEl) - N(a.hechoEl));
  const pRow = p => `<div class="pd ${p.hecho ? "done" : ""}"><input type="checkbox" data-pendok="${esc(p.id)}"${p.hecho ? " checked" : ""} aria-label="Marcar hecho"><button type="button" class="pd-t" data-pendedit="${esc(p.id)}"><b>${esc(p.titulo)}</b>${p.desc ? `<span>${esc(p.desc)}</span>` : ""}</button>${p.hecho ? `<button class="xb" type="button" data-penddel="${esc(p.id)}" aria-label="Borrar">×</button>` : ""}</div>`;
  $("pend-list").innerHTML = (pend.length ? pend.map(pRow).join("") : `<div class="empty" style="padding:10px 0">Sin pendientes</div>`) +
    (hechos.length ? `<details class="pd-done"><summary>Hechos (${hechos.length})</summary>${hechos.slice(0, 20).map(pRow).join("")}</details>` : "");
  const hm = sortMov(S.movs.filter(x => x.fecha === t0));
  $("hoy-n").textContent = hm.length ? `${hm.length} ${pl(hm.length,"registro","registros")}` : "Nada hoy";
  $("hoy-list").innerHTML = hm.length ? hm.map(x => movRow(x, true)).join("") : `<div class="empty">Nada registrado hoy.</div>`;
}

// ---------- GASTOS ----------
// ---------- deudas ----------
const deudaSub = d => d.quien ? d.ref || "" : "";
const deudaTxt = d => [d.quien, d.ref].filter(Boolean).join(" · ") || "esta deuda";
function renderDeudas() {
  if (!$("deudas-list")) return; const t0 = today();
  const ab = S.deudas.filter(d => !deudaPagada(d)).sort((a, b) => (a.fecha || "9999") < (b.fecha || "9999") ? -1 : 1);
  const tot = ab.reduce((t, d) => t + N(d.monto), 0), late = ab.filter(d => d.fecha && d.fecha < t0).length;
  $("deudas-tot").innerHTML = ab.length ? `<span class="l">Debes en total</span><b>${money(tot)}</b><span class="l">${ab.length} ${pl(ab.length, "deuda", "deudas")}${late ? ` · <span style="color:var(--red-ink);font-weight:600">${late} ${pl(late, "atrasada", "atrasadas")}</span>` : ""}</span>` : "";
  $("deudas-list").innerHTML = ab.length ? ab.map(d => { const lt = d.fecha && d.fecha < t0, soon = d.fecha && !lt && d.fecha <= addD(t0, 3);
    return `<div class="deuda ${lt ? "late" : ""}"><button type="button" class="plain du-main" data-deuda="${esc(d.id)}"><span class="t">${esc(deudaTit(d))}</span>${deudaSub(d) ? `<span class="du-ref">${esc(deudaSub(d))}</span>` : ""}<b>${money(N(d.monto))}</b>
      <span class="pill ${lt ? "bad" : soon ? "mid" : "n"}">${d.fecha ? (lt ? "Atrasada: " : "Se paga ") + esc(relD(d.fecha)) : "Sin fecha"}</span></button>
      <div class="du-acts"><button class="btn small ghost" type="button" data-deuda="${esc(d.id)}">Editar</button><button class="btn small ok" type="button" data-pague="${esc(d.id)}">Pagué</button></div></div>`; }).join("")
    : `<div class="empty">No tienes deudas registradas.</div>`;
  const done = S.deudas.filter(deudaPagada).sort((a, b) => (b.pagadaEl || "") < (a.pagadaEl || "") ? -1 : 1);
  $("deudas-fold").classList.toggle("hide", !done.length);
  $("deudas-pagadas").innerHTML = done.map(d => `<div class="row"><div class="mrow"><span><span class="t">${esc(deudaTit(d))}</span><span class="m" style="display:block">${deudaSub(d) ? esc(deudaSub(d)) + " · " : ""}Pagada${d.pagadaEl ? " el " + esc(fDL(d.pagadaEl)) : ""}</span></span><span class="r">${money(N(d.monto))}</span></div>
    <div class="pills"><span style="flex:1"></span><button class="btn small ghost" type="button" data-despague="${esc(d.id)}">No la pagué</button><button class="btn small danger" type="button" data-deudadel="${esc(d.id)}">Borrar</button></div></div>`).join("");
}
let DU = null;
function openDeuda(d) { DU = d || null; $("du-title").textContent = d ? "Editar deuda" : "Nueva deuda";
  $("du-monto").value = d ? mVal(N(d.monto)) : ""; $("du-ref").value = d ? d.ref || "" : ""; $("du-quien").value = d ? d.quien || "" : "";
  $("du-dl").innerHTML = [...new Set(S.deudas.map(x => (x.quien || "").trim()).filter(Boolean))].map(v => `<option value="${esc(v)}"></option>`).join(""); $("du-fecha").value = d ? d.fecha || "" : "";
  $("du-del").classList.toggle("hide", !d); $("du-err").textContent = ""; openSheet("sh-deuda", d ? null : "du-monto"); }
async function pagarDeuda(d) { if (!store || deudaPagada(d)) return;
  const cat = C.cats.some(c => c.id === "creditos") ? "creditos" : "otros", gid = rid("g");
  try { await store.save("movs", {id:gid, tipo:"gasto", monto:N(d.monto), cat, concepto:"Deuda: " + deudaTxt(d), bolsillo:C.ult.bolsillo, metodo:C.ult.metodo, fecha:today(), deuda:d.id, creado:Date.now()});
    await store.save("deudas", Object.assign({}, d, {pagada:true, pagoId:gid, pagadaEl:today()})); toast(`Pagaste ${money(N(d.monto))}. Quedó como gasto.`); }
  catch (e) { toast("No se pudo guardar."); } }
// ---------- gráfica de Gastos e Ingresos (acumulado, período anterior y barras por día) ----------
const nomF = (tipo, c) => tipo === "gasto" ? catName(c) : c;
const FIN = {gasto:{el:"g-fin", r:"mes"}, ingreso:{el:"i-fin", r:"mes"}};
function finDatos(tipo, r, m, cat) {
  const hoy = today(), prevM = addM(m, -1), y = +m.slice(0, 4), ref = m === curM() ? hoy : m + "-" + pad(daysInM(m));
  const P = r === "sem" ? {ini:addD(ref, -6), n:7, pi:addD(ref, -13), pn:7, nom:m === curM() ? "Últimos 7 días" : "Última semana de " + mesL(m), ant:"7 días anteriores"}
    : r === "mes" ? {ini:m + "-01", n:daysInM(m), pi:prevM + "-01", pn:daysInM(prevM), nom:mesL(m), ant:mesL(prevM)}
    : {ini:y + "-01-01", n:diffD(y + "-01-01", y + "-12-31") + 1, pi:(y - 1) + "-01-01", pn:diffD((y - 1) + "-01-01", (y - 1) + "-12-31") + 1, nom:String(y), ant:String(y - 1)};
  const dia = Array(P.n).fill(0), an = Array(P.n).fill(0); let ult = 0;
  S.movs.forEach(x => { if (x.tipo !== tipo || !x.fecha || (cat && (tipo === "ingreso" ? x.fuente || "Otro" : catById(x.cat) ? x.cat : "otros") !== cat)) return;
    const i = diffD(P.ini, x.fecha), j = diffD(P.pi, x.fecha);
    if (i >= 0 && i < P.n) { dia[i] += N(x.monto); ult = Math.max(ult, i); } else if (j >= 0 && j < P.pn) an[Math.min(j, P.n - 1)] += N(x.monto); });
  const hoyI = diffD(P.ini, hoy), sum = l => { let s = 0; return l.map(v => s += v); };
  P.hasta = hoyI >= P.n - 1 ? P.n - 1 : Math.max(hoyI, ult, 0); P.vivo = hoyI >= 0 && hoyI < P.n;
  return Object.assign(P, {dia, ac:sum(dia), aa:sum(an), hayAnt:an.some(v => v)}); }
function finPinta(tipo, anima) {
  const F = FIN[tipo], el = $(F.el), svg = el.querySelector(".fin-g svg"), W = Math.round(svg.parentElement.clientWidth); if (!W) return;
  const m = $(tipo === "gasto" ? "g-mes" : "i-mes").value || curM(), cat = tipo === "gasto" ? gCat : iFu, d = finDatos(tipo, F.r, m, cat);
  const sig = [F.r, m, cat, cat && nomF(tipo, cat), W, d.hasta, d.dia, d.aa].join("|"); if (sig === F.sig) return;
  const clave = [F.r, m, cat].join("|"); anima = anima || clave !== F.clave; F.clave = clave; F.sig = sig; F.d = d; F.cat = cat;
  el.querySelectorAll(".fin-r button").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === F.r));
  const H = W < 560 ? 214 : 244, L = 4, R = 52, T = 10, hb = 32, yb = H - 22, y0 = yb - hb - 12, cw = (W - L - R) / d.n, X = i => L + (i + .5) * cw;
  const mx = Math.max(d.ac[d.hasta], d.hayAnt ? d.aa[d.n - 1] : 0) || 1e5, pw = Math.pow(10, Math.floor(Math.log10(mx / 2))), st = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].find(k => k * pw >= mx / 2 * .9999) * pw, top = st * 2, Y = v => y0 - v / top * (y0 - T);
  let g = "";
  for (let v = 0; v <= top + 1; v += st) g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${W - R + 8}" y="${Y(v) + 4}">${esc(shortM(v))}</text>`;
  // fechas
  const ini = parse(d.ini), fe = i => { const x = new Date(ini); x.setDate(x.getDate() + i); return x; };
  if (F.r === "ano") { for (let k = 0; k < 12; k++) { if (W < 560 && k % 2) continue; const i = diffD(d.ini, d.nom + "-" + pad(k + 1) + "-01"); g += `<text x="${X(i + 15)}" y="${H - 5}" text-anchor="middle">${esc(cap(MES[k]))}</text>`; } }
  else for (let i = 0; i < d.n; i += F.r === "sem" ? 1 : 7) { const f = fe(i); g += `<text x="${X(i)}" y="${H - 5}" text-anchor="middle">${F.r === "sem" ? esc(cap(DIAS[f.getDay()]) + (W < 560 ? "" : " " + f.getDate())) : f.getDate()}</text>`; }
  // barras: por día, o por mes en el año
  const bs = F.r === "ano" ? Array.from({length:12}, (_, k) => { const a = diffD(d.ini, d.nom + "-" + pad(k + 1) + "-01"), n = daysInM(d.nom + "-" + pad(k + 1)); return {a, n, v:d.dia.slice(a, a + n).reduce((s, v) => s + v, 0)}; }) : d.dia.map((v, a) => ({a, n:1, v}));
  const bm = Math.max(...bs.map(b => b.v), 1); F.bs = bs;
  bs.forEach((b, k) => { const w = Math.min(24, b.n * cw - 2), h = b.v ? Math.max(2, b.v / bm * hb) : 0; if (h) g += `<path class="fb" data-k="${k}" style="animation-delay:${Math.round(k / bs.length * 450)}ms" d="${topRound(L + (b.a + b.n / 2) * cw - w / 2, yb - h, w, h, Math.min(4, w / 2))}"/>`; });
  g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${yb}" y2="${yb}"/>`;
  if (d.hayAnt) g += `<path class="fa" d="${smoothPath(d.aa.map((v, i) => [X(i), Y(v)]))}"/>`;
  const pt = d.ac.slice(0, d.hasta + 1).map((v, i) => [X(i), Y(v)]); if (pt.length === 1) pt.unshift([L, y0]);
  const ln = smoothPath(pt), fx = X(d.hasta), fy = Y(d.ac[d.hasta]), id = "fin-" + tipo;
  g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>` + g
    + `<path class="fr" d="${ln}L${fx} ${y0}L${pt[0][0]} ${y0}Z" fill="url(#${id})"/><path class="fl" pathLength="1" d="${ln}"/>${d.vivo ? `<circle class="fp" cx="${fx}" cy="${fy}" r="5"/>` : ""}<circle class="fd" cx="${fx}" cy="${fy}" r="5"/>`
    + `<g class="fx"><line y1="${T}" y2="${yb}"/><circle class="xa" r="4"/><circle class="xd" r="5.5"/></g>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H); svg.innerHTML = g;
  svg.classList.remove("an"); if (anima) { void svg.getBoundingClientRect(); svg.classList.add("an"); }
  F.g = {X, Y, L, cw}; F.i = null; finTexto(tipo, null, anima);
  svg.setAttribute("aria-label", `${tipo === "gasto" ? "Gastos" : "Ingresos"} acumulados, ${d.nom}: ${money(d.ac[d.hasta])}. Usa las flechas para ver cada día.`); }
function finTexto(tipo, i, anima) {
  const F = FIN[tipo], d = F.d, q = s => $(F.el).querySelector(s), fin = i == null, k = fin ? d.hasta : i, v = d.ac[k], a = d.aa[k];
  const f = parse(addD(d.ini, k)), pre = F.cat ? nomF(tipo, F.cat) : "", rot = !fin ? cap(fD(iso(f))) : F.r !== "mes" ? d.nom : tipo === "gasto" ? "Te salió" : "Te entró";
  q(".fin-t").textContent = pre ? pre + " · " + rot : rot;
  const b = q(".fin-v"); cancelAnimationFrame(F.af);
  if (anima && !matchMedia("(prefers-reduced-motion:reduce)").matches) { const t0 = performance.now(), paso = t => { const p = Math.min(1, Math.max(0, (t - t0) / 650)); b.textContent = money(Math.round(v * (1 - Math.pow(1 - p, 3)))); if (p < 1) F.af = requestAnimationFrame(paso); }; paso(t0); F.af = requestAnimationFrame(paso); }
  else b.textContent = money(v);
  const c = q(".fin-c"), s = q(".fin-s");
  c.classList.toggle("hide", !fin || !a);
  if (fin && a) { const p = Math.round((v - a) / a * 100), bien = tipo === "gasto" ? p < 0 : p > 0; c.className = "fin-c dl " + (p ? bien ? "up" : "down" : "n"); c.textContent = (p > 0 ? "▲ " : p < 0 ? "▼ " : "") + Math.abs(p) + "%"; }
  if (fin) s.textContent = d.hayAnt ? "Vs. " + (F.r === "sem" ? "los " : "") + d.ant + (d.hasta < d.n - 1 ? " a esta fecha" : "") : "";
  else { const bk = F.bs.find(x => k >= x.a && k < x.a + x.n); s.textContent = `${F.r === "ano" ? "Ese mes" : "Ese día"}: ${money(bk.v)}` + (d.hayAnt ? ` · ${d.ant}: ${money(a)}` : ""); }
  q(".fin-l").classList.toggle("hide", !d.hayAnt); q(".l1").textContent = d.nom; q(".l2").textContent = d.ant; }
function finMira(tipo, i) {
  const F = FIN[tipo], svg = $(F.el).querySelector(".fin-g svg"); if (!F.d) return; if (i != null) i = Math.max(0, Math.min(F.d.hasta, i)); if (i === F.i) return; F.i = i;
  svg.classList.toggle("mira", i != null); if (i != null) { const x = F.g.X(i), l = svg.querySelector(".fx line"), p = svg.querySelector(".xd"), o = svg.querySelector(".xa");
    l.setAttribute("x1", x); l.setAttribute("x2", x); p.setAttribute("cx", x); p.setAttribute("cy", F.g.Y(F.d.ac[i])); o.setAttribute("cx", x); o.setAttribute("cy", F.g.Y(F.d.aa[i])); o.style.display = F.d.hayAnt ? "" : "none"; }
  svg.querySelectorAll(".fb").forEach(b => { const k = F.bs[b.dataset.k]; b.classList.toggle("on", i != null && i >= k.a && i < k.a + k.n); });
  finTexto(tipo, i); }
Object.keys(FIN).forEach(tipo => { const F = FIN[tipo], el = $(F.el), svg = el.querySelector(".fin-g svg");
  const en = e => { if (F.g) finMira(tipo, Math.floor((e.clientX - svg.getBoundingClientRect().left - F.g.L) / F.g.cw)); }, sale = () => finMira(tipo, null);
  svg.addEventListener("pointermove", en); svg.addEventListener("pointerdown", en); ["pointerleave", "pointercancel", "blur"].forEach(k => svg.addEventListener(k, sale));
  svg.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") sale(); });
  svg.addEventListener("keydown", e => { const s = {ArrowLeft:-1, ArrowRight:1}[e.key]; if (e.key === "Escape") sale(); if (!s || !F.d) return; e.preventDefault(); finMira(tipo, (F.i == null ? F.d.hasta + (s < 0 ? 1 : 0) : F.i) + s); });
  el.querySelector(".fin-r").addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (b) { F.r = b.dataset.r; finPinta(tipo, true); } });
  if (window.ResizeObserver) new ResizeObserver(() => finPinta(tipo)).observe(svg.parentElement); });
function pintaVer(k) { const v = verGI[k]; $(k + "-ver").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.ver === v)); $(k + "-v-cat").classList.toggle("hide", v !== "cat"); $(k + "-v-mov").classList.toggle("hide", v !== "mov"); }
["g", "i"].forEach(k => $(k + "-ver").addEventListener("click", e => { const b = e.target.closest("[data-ver]"); if (b) { verGI[k] = b.dataset.ver; pintaVer(k); } }));
function renderGastos() {
  renderDeudas();
  if (!editing($("g-mes"))) fillSelect($("g-mes"), mesOpts(), true);
  if (!editing($("g-mes2"))) { fillSelect($("g-mes2"), mesOptsC(), true); $("g-mes2").value = $("g-mes").value; }
  finPinta("gasto");
  const m = $("g-mes").value || curM(), t = tot(movsMes(m)), pt = presTotal(m);
  const rp = realPres(m, t);
  const gp = pt ? rp / pt * 100 : 0, gk = gp > 100 ? "red" : gp >= 80 ? "orange" : "green";
  $("g-tot-h").innerHTML = pt ? `<div class="gm-n"><span><b${gp > 100 ? ' class="neg"' : ""}>${money(rp)}</b> <span>de ${money(pt)}</span></span><span>${Math.round(gp)}%</span></div><div class="progress" role="img" aria-label="${Math.round(gp)}% del presupuesto"><i style="width:${Math.min(100, gp)}%;background:var(--${gk})"></i></div>` : `<button class="linkbtn" type="button" id="go-pres">Poner presupuesto</button>`;
  const rows = C.cats.map(c => ({c, g:t.catAll[c.id] || 0})).filter(r => r.g).sort((a, b) => b.g - a.g);
  $("g-cats-list").innerHTML = rows.length ? rows.map(r => `<button type="button" class="fbar gbar ${gCat === r.c.id ? "sel" : ""}" data-gcat="${esc(r.c.id)}" aria-pressed="${gCat === r.c.id}"><div class="top"><span><i style="background:${esc(r.c.color)}"></i>${esc(r.c.nombre)}</span><span>${money(r.g)}</span></div><div class="progress"><i style="width:${r.g / t.gas * 100}%;background:${esc(r.c.color)}"></i></div></button>`).join("")
    : `<div class="empty">Sin gastos en ${mesL(m)}.</div>`;
  // pagos mensuales
  const cm = curM(), fs = S.fijos.slice().sort((a, b) => N(a.dia) - N(b.dia)), act = fijosActivos();
  const totF = act.reduce((s, f) => s + N(f.monto), 0), pagF = act.filter(f => fijoPagado(f, cm)).reduce((s, f) => s + N(f.monto), 0);
  $("fijos-tot").textContent = act.length ? `Total al mes: ${money(totF)} · pagado este mes: ${money(pagF)} · falta: ${money(totF - pagF)}` : "";
  $("fijos-list").innerHTML = fs.length ? fs.map(f => { const pg = fijoPagado(f, cm), q = fijoCuota(f), tp = tipoFijo(f), d = fijoFecha(f, cm);
    const late = !pg && !q.fin && d < today();
    return `<div class="row"><div class="mrow"><button type="button" class="plain" data-fijo="${esc(f.id)}"><span class="t">${esc(f.nombre)}</span><span class="m" style="display:block">Día ${N(f.dia)} · ${esc(catName(f.cat))}</span></button><span class="r">${money(N(f.monto))}</span></div>
      <div class="pills"><span class="pill" style="background:color-mix(in srgb,${esc(tp[2])} 22%,var(--k-mez))">${esc(f.tipo || "Otro")}</span>${q.total ? `<span class="pill ${q.fin ? "ok" : "n"}">${q.fin ? "Crédito terminado" : `Cuota ${Math.min(q.total, q.pagadas + (pg ? 0 : 1))} de ${q.total} · faltan ${q.total - q.pagadas}`}</span>` : ""}${late ? `<span class="pill bad">Vencido</span>` : ""}
        ${pg ? `<span class="pill ok">Pagado este mes ✓</span>` : ""}<span style="flex:1"></span><button class="btn small ghost" type="button" data-fijo="${esc(f.id)}">Editar</button>${q.fin && !pg ? "" : pg ? `<button class="btn small ghost" type="button" data-fdes="${esc(f.id)}">Desmarcar</button>` : `<button class="btn small ok" type="button" data-fpague="${esc(f.id)}">Pagué</button>`}</div></div>`; }).join("")
    : `<div class="empty">Agrega Spotify, Netflix, tu plan de celular o la cuota de un crédito.</div>`;
  // lista
  const q = norm($("g-q").value);
  const list = sortMov(movsMes(m).filter(x => x.tipo === "gasto" && (!gCat || x.cat === gCat) && (!q || norm(x.concepto).includes(q) || norm(catName(x.cat)).includes(q))));
  pintaVer("g");
  
  $("g-filter").innerHTML = gCat ? `<button class="fchip" type="button" id="g-unf">${esc(catName(gCat))} ×</button>` : "";
  $("g-list").innerHTML = list.length ? byDayHTML(list, "gasto") : `<div class="empty">${q || gCat ? "No hay gastos con ese filtro." : "Aún no hay gastos este mes."}</div>`;
}
// ventana de topes: una epoca a la vez; nombre, color y basico se abren al tocar la categoria
let tpM = "vacaciones", tpAb = "", tpQuieto = false; // tpQuieto: no redibujar al pasar de un campo a otro
const tpTotal = () => { const s = C.cats.reduce((x, c) => x + N(C.pres[tpM][c.id]), 0); $("tp-total").textContent = money(s); $("tp-total-l").textContent = `Tope total al mes en ${MODOL[tpM]}`; };
function tpFila(c) { const ab = tpAb === c.id;
  return `<div class="tp-r${ab ? " ab" : ""}" data-cat="${esc(c.id)}"><div class="tp-l">
    <button class="tp-n" type="button" data-k="abrir" aria-expanded="${ab}"><i style="background:${esc(c.color)}"></i><span>${esc(c.nombre)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
    <input class="inp money" data-k="monto" inputmode="numeric" value="${esc(mVal(C.pres[tpM][c.id]))}" placeholder="Sin tope" aria-label="Tope de ${esc(c.nombre)} en ${MODOL[tpM]}"></div>
    ${ab ? `<div class="tp-d"><label class="tp-c"><span>Nombre</span><input class="inp" data-k="nombre" value="${esc(c.nombre)}"></label>
      <div class="tp-c"><span>Color</span><div class="tp-col">${[...new Set([c.color, ...PALETA])].slice(0, 12).map(x => `<button type="button" data-k="color" data-v="${esc(x)}" style="background:${esc(x)}" aria-pressed="${x === c.color}" aria-label="Color ${esc(x)}"></button>`).join("")}</div></div>
      <label class="tp-c"><span>Gasto básico<small>No lo puedes dejar de pagar</small></span><input class="tp-sw" type="checkbox" role="switch" data-k="basico"${c.basico ? " checked" : ""}></label>
      ${FIXED_CATS.includes(c.id) ? "" : `<button class="tp-del" type="button" data-k="del">Quitar categoría</button>`}</div>` : ""}</div>`; }
function renderCatEd() {
  const el = $("cat-ed"); if (tpQuieto || editing(el)) return;
  const otra = tpM === "semestre" ? "vacaciones" : "semestre", g = (n, l) => l.length ? `<h3 class="tp-g">${n}</h3><div class="tp-box">${l.map(tpFila).join("")}</div>` : "";
  el.innerHTML = g("Gastos básicos", C.cats.filter(c => c.basico)) + g("Otros gastos", C.cats.filter(c => !c.basico));
  document.querySelectorAll("#tp-modo button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === tpM));
  $("tp-copiar").textContent = `Usar los mismos topes de ${MODOL[otra]}`; $("tp-copiar").classList.toggle("hide", !Object.values(C.pres[otra]).some(N)); tpTotal();
}
const abrirTopes = () => { tpM = C.modo; tpAb = ""; renderCatEd(); openSheet("sh-topes"); };

// ---------- PRESUPUESTO ----------
function renderPres() {
  const cm = curM(), t = tot(movsMes(cm)), pt = presTotal(cm), rp = realPres(cm, t), dm = daysInM(cm), dh = parse(today()).getDate(), mark = dh / dm * 100;
  $("pres-t").textContent = mesL(cm).split(" ")[0];
  $("pres-modo").innerHTML = C.modo === "semestre" ? IC.book : IC.sun; ["data-tip", "aria-label"].forEach(a => $("pres-modo").setAttribute(a, MODOL[C.modo]));
  const rows = C.cats.map(c => ({c, p:presOf(cm, c.id), g:t.cat[c.id] || 0})).filter(r => r.p || r.g).sort((a, b) => (a.p ? 0 : 1) - (b.p ? 0 : 1) || (a.p ? b.g / b.p - a.g / a.p : b.g - a.g));
  $("pres-bars").innerHTML = rows.length ? rows.map(r => { if (!r.p) return `<button class="bcat" type="button" data-ptope="${esc(r.c.id)}"><div class="top"><span class="n"><i style="background:${esc(r.c.color)}"></i>${esc(r.c.nombre)}</span><span class="v"><b>${money(r.g)}</b> <span class="pill n">Poner tope</span></span></div></button>`; const u = r.g / r.p * 100;
    return `<div class="bcat"><div class="top"><span class="n"><i style="background:${esc(r.c.color)}"></i>${esc(r.c.nombre)}</span><span class="v"><b>${money(r.g)}</b> de ${money(r.p)}</span></div>
      <div class="progress"><i style="width:${Math.min(100, u)}%;background:${barColor(u)}"></i><b style="left:${mark}%"></b></div>
      <div class="s" style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted);margin-top:4px"><span>${r.g > r.p ? `Te pasaste ${money(r.g - r.p)}` : `Te quedan ${money(r.p - r.g)}`}</span>${usoPill(u, true)}</div></div>`; }).join("")
    : `<div class="empty">Aún no tienes topes para ${MODOL[C.modo].toLowerCase()}. Ponlos con el lápiz.</div>`;
  const sinTope = t.gasPres - rp, proy = dh >= 5 ? rp / dh * dm : null;
  const upr = pt ? rp / pt * 100 : 0;
  $("pres-sum").innerHTML = pt ? gauge("", upr / 100, "#0088FF", Math.round(upr) + "%", "usado", upr > 100 ? "bad" : upr > mark + 2 ? "mid" : "ok", upr > 100 ? "Te pasaste del presupuesto" : upr > mark + 2 ? "Vas más rápido que el mes" : "Vas a buen ritmo", `Día ${dh} de ${dm}`) + `<div class="big" style="color:${rp > pt ? "var(--neg)" : "var(--ink)"}">${money(pt - rp)}</div><div class="muted" style="font-size:12.5px;margin-top:-6px">${rp > pt ? "te pasaste del presupuesto" : "te quedan este mes"}</div>
    <div class="ln"><span>Presupuesto</span><b>${money(pt)}</b></div><div class="ln"><span>Gastado con tope</span><b>${money(rp)} · ${pctN(rp, pt)}%</b></div>
    ${sinTope > 0 ? `<div class="ln"><span>Gastado sin tope</span><b>${money(sinTope)}</b></div>` : ""}
    <div class="ln"><span>Día del mes</span><b>${dh} de ${dm} · ${Math.round(mark)}%</b></div>
    ${proy != null ? `<div class="ln"><span>A este ritmo cierras en</span><b style="color:${proy > pt ? "var(--neg)" : "var(--pos)"}">${money(proy)}</b></div>` : ""}`
    : `<p class="hint">Pon topes abajo para ver cuánto te queda.</p>`;
  renderCatEd();
}

// ---------- INGRESOS ----------
function renderIngresos() {
  if (!editing($("i-mes"))) fillSelect($("i-mes"), mesOpts(), true);
  if (!editing($("i-mes2"))) { fillSelect($("i-mes2"), mesOptsC(), true); $("i-mes2").value = $("i-mes").value; }
  finPinta("ingreso");
  const m = $("i-mes").value || curM(), t = tot(movsMes(m));
  $("i-tot-h").innerHTML = t.ing ? `Ahorraste ${money(t.ahoN)} (${pctN(t.ahoN, t.ing)}%)` : "";
  const fs = Object.entries(t.fuente).sort((a, b) => b[1] - a[1]);
  $("i-fuentes").innerHTML = fs.length ? fs.map(([f, v]) => `<button type="button" class="fbar gbar ${iFu === f ? "sel" : ""}" data-ifu="${esc(f)}"><div class="top"><span><i style="background:${esc(fuenteColor(f))}"></i>${esc(f)}</span><span>${money(v)}</span></div><div class="progress"><i style="width:${v / t.ing * 100}%;background:${esc(fuenteColor(f))}"></i></div></button>`).join("") : `<div class="empty">Sin ingresos en ${mesL(m)}.</div>`;
  const ab = cobrosAbiertos(), totC = ab.reduce((s, c) => s + cobroSaldo(c), 0), venc = ab.filter(c => c.fechaEsperada && c.fechaEsperada < today());
  $("cobros-tot").innerHTML = ab.length ? `Te deben <b style="font-family:var(--display);font-size:17px">${money(totC)}</b>${venc.length ? ` · <span style="color:var(--bad-ink)">${venc.length} ${pl(venc.length,"atrasada","atrasadas")}</span>` : ""}` : "";
  $("cobros-list").innerHTML = ab.length ? ab.map(c => { const pg = cobroPagado(c), late = c.fechaEsperada && c.fechaEsperada < today();
    return `<div class="row"><div class="mrow"><button type="button" class="plain" data-cobro="${esc(c.id)}"><span class="t">${esc(c.persona)}</span><span class="m" style="display:block">${esc(c.concepto || "")}${c.fecha ? (c.concepto ? " · " : "") + "desde el " + esc(fDL(c.fecha)) : ""}</span></button><span class="r">${money(cobroSaldo(c))}</span></div>
      <div class="pills">${pg ? `<span class="pill ok">Abonó ${money(pg)} de ${money(N(c.monto))}</span>` : ""}${c.fechaEsperada ? `<span class="pill ${late ? "bad" : "n"}">${late ? "Atrasada: " : "Paga "}${esc(relD(c.fechaEsperada))}</span>` : ""}<span style="flex:1"></span><button class="btn small ghost" type="button" data-cobro="${esc(c.id)}">Editar</button><button class="btn small ok" type="button" data-mepago="${esc(c.id)}">Me pagó</button></div></div>`; }).join("")
    : `<div class="empty">Nadie te debe plata.</div>`;
  const done = S.cobros.filter(c => cobroSaldo(c) <= 0);
  $("cobrados-fold").classList.toggle("hide", !done.length);
  $("cobrados-list").innerHTML = done.map(c => `<div class="row"><div class="mrow"><button type="button" class="plain" data-cobro="${esc(c.id)}"><span class="t">${esc(c.persona)}</span><span class="m" style="display:block">${esc(c.concepto || "")}${(c.pagos || []).length ? " · pagó el " + esc(fDL(c.pagos[c.pagos.length - 1].fecha)) : ""}</span></button><span class="r">${money(N(c.monto))}</span></div></div>`).join("");
  pintaVer("i"); $("i-filter").innerHTML = iFu ? `<button class="fchip" type="button" id="i-unf">${esc(iFu)} ×</button>` : "";
  const list = sortMov(movsMes(m).filter(x => x.tipo === "ingreso" && (!iFu || (x.fuente || "Otro") === iFu)));
  $("i-list").innerHTML = list.length ? byDayHTML(list, "ingreso") : `<div class="empty">${iFu ? "No hay ingresos con ese filtro." : "Aún no hay ingresos este mes."}</div>`;
}

// ---------- COMPRAS ----------
function renderCompras() {
  const pend = compPend(), cm = curM();
  const comp = S.antojos.filter(a => a.estado === "comprado").sort((a, b) => (b.fechaCompra || "").localeCompare(a.fechaCompra || ""));
  const arch = S.antojos.filter(a => a.estado === "archivado");
  const ahorroArch = arch.reduce((s, a) => s + N(a.precio), 0);
  const compM = comp.filter(a => ym(a.fechaCompra) === cm);
  $("cp-kpis").innerHTML = kpi("Ideas", money(pend.reduce((s, a) => s + N(a.precio), 0)), "", "lavanda") +
    kpi("Compré", money(compM.reduce((s, a) => s + N(a.precioReal), 0)), "", "cielo") +
    kpi("Ahorré", money(ahorroArch), "", "menta");
  const secIds = C.secciones.map(s => s.id); pend.forEach(a => { if (!secIds.includes(a.seccion)) secIds.push(a.seccion); });
  const ord = {Necesito:0, Quiero:1};
  const acc = (key, head, body, cls) => `<details class="acc ${cls || ""}" data-acc="${esc(key)}"${accOpen.has(key) ? " open" : ""}><summary>${head}</summary><div class="acc-body">${body}</div></details>`;
  let html = secIds.map(sid => { const items = pend.filter(a => a.seccion === sid).sort((a, b) => ord[prio(a)] - ord[prio(b)] || (PLAZO_O[a.plazo] ?? 1) - (PLAZO_O[b.plazo] ?? 1) || N(b.precio) - N(a.precio));
    if (!items.length) return "";
    return acc("s:" + sid, `<i style="background:${esc(secColor(sid))}"></i><span class="n">${esc(secName(sid))}</span><span class="c">${items.length}</span><span class="s">${money(items.reduce((s, a) => s + N(a.precio), 0))}</span>`, `<div class="fgrid">${items.map(compCard).join("")}</div>`); }).join("");
  if (!html) html = `<div class="empty">Anota aquí tus ideas de compras a futuro: celular, computador, chaqueta, gorra…</div>`;
  if (comp.length) html += acc("comp", `<i style="background:#10B981"></i><span class="n">Ya compradas</span><span class="c">${comp.length}</span><span class="s">${money(comp.reduce((s, a) => s + N(a.precioReal), 0))}</span>`,
    comp.map(a => `<div class="it"><button type="button" class="nm" data-editcomp="${esc(a.id)}">${esc(a.nombre)}</button><span class="pr">${money(N(a.precioReal))}</span><div class="mt">${a.fechaCompra ? esc(fDL(a.fechaCompra)) : ""} · ${esc(secName(a.seccion))}${a.conAhorro ? " · con ahorro" : ""} · estimado ${money(N(a.precio))}</div><div class="ac"><button class="btn small ghost" type="button" data-editcomp="${esc(a.id)}">Editar</button>${a.gasto && S.movs.some(x => x.id === a.gasto) ? `<button class="btn small ghost" type="button" data-mov="${esc(a.gasto)}">Editar el gasto</button>` : ""}<button class="btn small ghost" type="button" data-deshacer="${esc(a.id)}">Deshacer compra</button><button class="btn small danger" type="button" data-delcomp="${esc(a.id)}">Borrar</button></div></div>`).join(""), "muted");
  if (arch.length) html += acc("arch", `<i style="background:#94A3B8"></i><span class="n">Ya no las quiero</span><span class="c">${arch.length}</span><span class="s">${money(ahorroArch)}</span>`,
    `<p class="hint" style="margin:0 0 4px">Te ahorraste ${money(ahorroArch)} por no comprarlas.</p>` + arch.map(a => `<div class="it"><button type="button" class="nm" data-editcomp="${esc(a.id)}">${esc(a.nombre)}</button><span class="pr">${money(N(a.precio))}</span><div class="mt">${esc(secName(a.seccion))}${a.fechaArchivo ? " · " + esc(fDL(a.fechaArchivo)) : ""}</div><div class="ac"><button class="btn small ghost" type="button" data-restaurar="${esc(a.id)}">Volver a la lista</button><button class="btn small danger" type="button" data-delcomp="${esc(a.id)}">Borrar</button></div></div>`).join(""), "muted");
  $("cp-acc").innerHTML = html;
  const se = $("sec-ed"); if (!editing(se)) se.innerHTML = C.secciones.map(s => `<div class="sec-ed" data-sec="${esc(s.id)}"><input type="color" data-k="color" value="${esc(s.color)}" aria-label="Color"><input class="inp sm" data-k="nombre" value="${esc(s.nombre)}" aria-label="Nombre de la sección"><button class="xb" type="button" data-k="del" aria-label="Quitar sección">×</button></div>`).join("");
}
const flipSet = new Set();
const canHover = () => window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
function compCard(a) {
  const hc = compCat(a), open = hc && !hc.cerrada, v = open ? (ahorroPorCat()[hc.id] || 0) + aportesDe(hc) : 0, o = open ? N(hc.objetivo) || N(a.precio) : 0, pct = o ? Math.min(100, Math.max(0, v / o * 100)) : 0;
  const sc = secColor(a.seccion), ini = (a.nombre || "?").trim().charAt(0).toUpperCase();
  const img = a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy" decoding="async">` : `<div class="fc-ph" style="--c:${esc(sc)}"><span>${esc(ini)}</span></div>`;
  const badge = `<span class="fc-badge ${prio(a) === "Necesito" ? "nd" : "qr"}">${prio(a)}</span>` + (open ? `<span class="fc-badge sv">Ahorrado ${Math.round(pct)}%</span>` : "");
  const cuando = a.fechaDeseada ? esc(fDL(a.fechaDeseada)) : `<span class="muted">Sin fecha</span>`;
  const en = (a.enlace || "").trim(), url = /^(https?:\/\/|www\.)\S+$/i.test(en) ? (/^www\./i.test(en) ? "https://" + en : en) : "";
  let host = en; if (url) { try { host = new URL(url).hostname.replace(/^www\./, ""); } catch (er) { host = en; } }
  const tienda = !en ? "" : url ? `<a class="fc-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(host)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>` : `<span class="fc-shop">${esc(en)}</span>`;
  return `<div class="fc${flipSet.has(a.id) ? " flipped" : ""}${a.para ? " tall" : ""}" data-flip="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.nombre)}, ${money(N(a.precio))}. Toca para ver los detalles.">
  <div class="fc-in">
    <div class="fc-face fc-front">
      <div class="fc-img">${img}${badge}</div>
      <div class="fc-body"><b class="fc-name">${esc(a.nombre)}</b><span class="fc-price">${money(N(a.precio))}</span>${a.para ? `<span class="fc-para">Para ${esc(a.para)}</span>` : ""}${en ? `<span class="fc-store">${esc(host)}</span>` : ""}</div>
      <span class="fc-turn" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/></svg></span>
    </div>
    <div class="fc-face fc-back" style="--c:${esc(sc)}">
      <div class="fc-bh"><b>${esc(a.nombre)}</b><span>${money(N(a.precio))}</span></div>
      <dl class="fc-dl">
        ${a.para ? `<dt>Para</dt><dd class="fc-para-d">${esc(a.para)}</dd>` : ""}
        <dt>Categoría</dt><dd><span class="cpill" style="--c:${esc(sc)}">${esc(secName(a.seccion))}</span></dd>
        <dt>Cuándo</dt><dd>${cuando}</dd>
        <dt>Urgencia</dt><dd><span class="pill ${PLAZO_C[a.plazo || "mediano"]}">${PLAZO[a.plazo || "mediano"]}</span></dd>
        <dt>¿Qué es?</dt><dd><span class="pill ${PRIOR[prio(a)]}">${prio(a) === "Necesito" ? "Lo necesito" : "Lo quiero"}</span></dd>
        ${tienda ? `<dt>Tienda</dt><dd>${tienda}</dd>` : ""}
      </dl>
      ${open ? `<div class="fbar"><div class="top" style="font-size:12px"><span>Ahorrado ${money(v)}</span><span>${Math.round(pct)}%</span></div><div class="progress"><i style="width:${pct}%;background:${esc(hc.color)}"></i></div></div>` : ""}
      ${a.nota ? `<p class="fc-note">${esc(a.nota)}</p>` : ""}
      <div class="fc-acts"><button class="btn small" type="button" data-compre="${esc(a.id)}">Lo compré</button>${open ? `<button class="ico btn small ghost" type="button" data-ahcat="${esc(hc.id)}" aria-label="Ahorrar para esto" title="Ahorrar para esto">${MAS}</button>` : `<button class="btn small ghost" type="button" data-ahorrar="${esc(a.id)}">Ahorrar para esto</button>`}<button class="btn small ghost" type="button" data-editcomp="${esc(a.id)}">Editar</button><button class="btn small danger" type="button" data-noquiero="${esc(a.id)}">Ya no la quiero</button></div>
    </div>
  </div></div>`;
}
function compRow(a) {
  const hc = compCat(a), open = hc && !hc.cerrada, v = open ? (ahorroPorCat()[hc.id] || 0) + aportesDe(hc) : 0, o = open ? N(hc.objetivo) || N(a.precio) : 0, pct = o ? Math.min(100, Math.max(0, v / o * 100)) : 0;
  return `<div class="it"><button type="button" class="nm" data-editcomp="${esc(a.id)}">${esc(a.nombre)}</button><span class="pr">${money(N(a.precio))}</span>
    <div class="mt"><span class="pill ${PRIOR[prio(a)]}">${prio(a)}</span>${a.plazo ? `<span class="pill ${PLAZO_C[a.plazo]}">${PLAZO[a.plazo]}</span>` : ""}<span>${a.fechaDeseada ? "Para el " + esc(fDL(a.fechaDeseada)) : "Anotada el " + esc(fDL(dayOf(a.creado || Date.now())))}</span>${a.nota ? `<span>· ${esc(a.nota)}</span>` : ""}</div>
    ${open ? `<div class="fbar"><div class="top" style="font-size:12.5px"><span>Ahorrado ${money(v)} de ${money(o)}</span><span>${Math.round(pct)}%</span></div><div class="progress"><i style="width:${pct}%;background:${esc(hc.color)}"></i></div></div>` : ""}
    <div class="ac"><button class="btn small" type="button" data-compre="${esc(a.id)}">Lo compré</button>${open ? `<button class="ico btn small ghost" type="button" data-ahcat="${esc(hc.id)}" aria-label="Ahorrar para esto" title="Ahorrar para esto">${MAS}</button>` : `<button class="btn small ghost" type="button" data-ahorrar="${esc(a.id)}">Ahorrar para esto</button>`}<button class="btn small ghost" type="button" data-editcomp="${esc(a.id)}">Editar</button><button class="btn small danger" type="button" data-noquiero="${esc(a.id)}">Ya no la quiero</button></div></div>`;
}

// ---------- AHORRO ----------
function renderAhorro() {
  const cm = curM(), t = tot(movsMes(cm)), pc = ahorroPorCat(), fs = fondoSaldo();
  const conFin = Object.values(pc).reduce((a, v) => a + v, 0);
  $("ah-kpis").innerHTML = kpi("Fondo", money(fs), "", "menta") +
    kpi("Específico", money(conFin), "", "lavanda") +
    kpi("Mes", money(t.ahoN), "", "cielo");
  // fondo
  $("fd-saldo").textContent = money(fs);
  const rf = rachaFondo(); $("fd-racha").innerHTML = rf.total ? `${ico("flame")}${rf.n} ${pl(rf.n,"semana seguida","semanas seguidas")}` : "Empieza esta semana";
  $("fd-dia").innerHTML = [1,2,3,4,5,6,0].map(d => `<button type="button" role="radio" class="fd-day" data-dia="${d}" aria-checked="${d === fondoDia()}" aria-label="${DIAS_FULL[d]}">${"DLMMJVS"[d]}</button>`).join("");
  $("fd-dia-t").textContent = DIAS_FULL[fondoDia()];
  if (document.activeElement !== $("fd-pct")) { $("fd-pct").value = fondoPct(); fdPctPaint(fondoPct()); }
  const w = fondoActual();
  $("fd-semana").innerHTML = `<div class="fd-week wk ${w.hecho ? "ok" : ""}"><div class="wk-h"><div><span class="l">Ahorro de esta semana · ${esc(fD(addD(w.d, -6)))} al ${esc(fD(w.d))}</span><b>${money(w.real)}</b><span class="l">${w.monto ? `apartado de ${money(w.monto)} que te tocaba (${fondoPct()}% de ${money(w.ing)})` : w.real ? "apartado esta semana" : "Aún no te ha entrado plata que se ahorre"}</span></div>
    ${w.hecho ? `<span class="pill ok">Al día ✓</span>` : w.monto > 0 ? `<span class="pill mid">Faltan ${money(w.pend.reduce((t, x) => t + ingAparte(x), 0))}</span>` : `<span class="pill n">Nada para ahorrar</span>`}</div>
    ${w.monto > 0 ? `<div class="progress" style="margin-top:8px"><i style="width:${Math.min(100, w.real / w.monto * 100)}%;background:#00C3D0"></i></div>` : ""}
    ${w.ings.length ? `<div class="wk-list">${w.ings.map(x => { const m = ingMov(x), v = ingAparte(x); return `<div class="wk-r"><span><b>${esc(x.fuente)}</b> · ${esc(fD(x.fecha))}<small>${money(N(x.monto))} → ${ingPct(x)}% = ${money(v)}</small></span>${m || w.mov ? `<span class="pill ok">${m ? money(N(m.monto)) : "Apartado"} ✓</span>` : v > 0 ? `<button class="btn small ok" type="button" data-apartei="${esc(x.id)}">Ya lo aparté</button>` : ""}</div>`; }).join("")}</div>` : ""}</div>`;
  { const sw = sobroSemana(w.d);
    $("fd-sobro").innerHTML = !sw.sem ? "" : `<div class="fd-week sobro ${sw.hecho ? "ok" : ""}"><div><span class="l">Plata semanal · ${sw.falta ? "te faltó" : "¿te sobró?"}</span><b${sw.falta ? ' class="neg"' : ""}>${money(sw.falta ? -sw.falta : sw.sobra)}</b><span class="l">Te dieron ${money(sw.sem)} y gastaste ${money(sw.gas)} de esa plata esta semana</span></div>
      ${sw.hecho ? `<span class="pill ok">Apartaste ${money(sw.real)} ✓</span>` : sw.monto > 0 ? `<button class="btn small" type="button" data-sobro="${w.d}">Me sobró</button>` : `<span class="pill ${sw.falta ? "bad" : "n"}">${sw.falta ? "Te faltó" : "No sobró"}</span>`}</div>`; }
  const fm = sortMov(S.movs.filter(x => x.meta === FONDO)).slice(0, 4);
  $("fd-movs").innerHTML = fm.length ? `<div class="muted" style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin:6px 0 2px">Últimos movimientos</div>` + fm.map(x => movRow(x)).join("") : "";
  // categorías
  const cats = ahcAbiertas(), keys = cats.map(c => c.id).concat(pc._sin ? ["_sin"] : []);
  $("ah-cats").innerHTML = keys.length ? keys.map(k => { const c = ahcById(k), mine = pc[k] || 0, ap = aportesDe(c), totc = mine + ap, obj = c ? N(c.objetivo) : 0, cs = compas(c);
    const pct = obj ? Math.min(100, Math.max(0, totc / obj * 100)) : 0;
    let sub = [];
    if (obj) sub.push(`${money(totc)} de ${money(obj)} · ${Math.round(pct)}%`);
    if (c && c.fecha && obj && totc < obj) { const wk = Math.max(1, Math.ceil(diffD(today(), c.fecha) / 7)); sub.push(diffD(today(), c.fecha) >= 0 ? `aparta ${money((obj - totc) / wk)} por semana` : "se pasó la fecha"); }
    if (cs.length) sub.push(`${ico("people")}tú ${money(mine)} · ${esc(cs.join(", "))} ${money(ap)}`);
    return `<div class="ahc"><i style="background:${esc(ahcColor(k))}"></i><button type="button" class="n plain" ${c ? `data-ahcedit="${esc(k)}"` : ""}>${esc(ahcName(k))}</button><span class="v" style="${totc < 0 ? "color:var(--neg)" : ""}">${money(totc)}</span>${k === "_sin" ? "<span></span>" : `<button class="ahc-add" type="button" data-ahcat="${esc(k)}" aria-label="Ahorrar en ${esc(ahcName(k))}" title="Ahorrar en ${esc(ahcName(k))}">+</button>`}
      ${sub.length ? `<div class="ahc-sub">${sub.join(" · ")}</div>` : ""}${obj ? `<div class="progress"><i style="width:${pct}%;background:${esc(ahcColor(k))}"></i></div>` : ""}</div>`; }).join("")
    : `<div class="empty">Crea una categoría con “+ Categoría”: un viaje, una moto, el computador…</div>`;
  const hist = sortMov(S.movs.filter(x => x.tipo === "ahorro" || x.tipo === "retiro")).slice(0, 60);
  $("ah-hist").innerHTML = hist.length ? hist.map(x => movRow(x)).join("") : `<div class="empty">Aún no has registrado ahorros.</div>`;
}

// ---------- PANEL ----------
function diagnostico(m) {
  const t = tot(movsMes(m)), out = [], pt = presTotal(m), isCur = m === curM(), dias = isCur ? parse(today()).getDate() : daysInM(m), dm = daysInM(m);
  const add = (c, html) => out.push([c, html]);
  if (!t.ing && !t.gas) { add("n", `Aún no hay registros en ${mesL(m)}.`); return out; }
  if (t.ing) add(t.gas > t.ing ? "bad" : t.gas > t.ing * .85 ? "mid" : "ok", `Gastaste <b>${money(t.gas)}</b>, el <b>${pctN(t.gas, t.ing)}%</b> de lo que te entró (${money(t.ing)}).${t.gas > t.ing ? " Gastaste más de lo que te entró." : ""}`);
  else add("mid", `Gastaste <b>${money(t.gas)}</b> y no registraste ingresos este mes.`);
  add(t.disp < 0 ? "bad" : "ok", `${isCur ? "Te quedan" : "Te quedaron"} <b>${money(t.disp)}</b> después de gastos y ahorro.`);
  const fw = fondoSemanas(m + "-01", finDeMes(m) < today() ? finDeMes(m) : today()), fe = fw.reduce((a, w) => a + w.monto, 0), fr = fw.reduce((a, w) => a + w.real, 0);
  if (fw.length) add(fr >= fe - 1 ? "ok" : "mid", `Fondo: este mes debías apartar <b>${money(fe)}</b> (${fondoPct()}% semanal) y apartaste <b>${money(fr)}</b>${fr >= fe - 1 ? ". ¡Cumpliste!" : `: te faltan ${money(fe - fr)}.`} En el fondo tienes ${money(fondoSaldo())}.`);
  if (t.ing) add("n", `En total ahorraste <b>${money(t.ahoN)}</b> este mes${t.ingA ? ` (${pctN(t.ahoN, t.ingA)}% de la plata que se ahorra, ${money(t.ingA)})` : ""}.` + (t.ing - t.ingA > 0 ? ` ${money(t.ing - t.ingA)} fueron plata semanal u otros ingresos que no se ahorran.` : ""));
  if (pt) {
    const over = C.cats.map(c => ({c, p:presOf(m, c.id), g:t.cat[c.id] || 0})).filter(r => r.p && r.g > r.p);
    const rp = realPres(m, t), sinTope = t.gasPres - rp;
    add(over.length ? "bad" : rp > pt * .8 ? "mid" : "ok", (over.length ? `Te pasaste del presupuesto en <b>${over.map(r => `${esc(r.c.nombre)} (+${money(r.g - r.p)})`).join(", ")}</b>. En total llevas ${money(rp)} de ${money(pt)}.` : `Vas dentro del presupuesto: ${money(rp)} de ${money(pt)} (${pctN(rp, pt)}%).`) + (sinTope > 0 ? ` Además gastaste ${money(sinTope)} en categorías sin presupuesto.` : ""));
    if (isCur && dias >= 5 && dias < dm) { const proy = rp / dias * dm; add(proy > pt ? "mid" : "ok", `A este ritmo cerrarías el mes en <b>${money(proy)}</b>, el ${pctN(proy, pt)}% de tu presupuesto.`); }
  } else add("n", "No tienes presupuesto para esta época: ponlo en la pestaña Presupuesto para comparar lo esperado con lo real.");
  const top = Object.entries(t.catAll).sort((a, b) => b[1] - a[1])[0];
  if (top) add("n", `Donde más se te fue la plata: <b>${esc(catName(top[0]))}</b> con ${money(top[1])} (${pctN(top[1], t.gas)}% de tus gastos).`);
  const hm = hormiga(m), hs = hm.reduce((s, o) => s + o.sum, 0);
  if (hm.length) add(hs > t.gas * .1 ? "mid" : "n", `Gastos hormiga: <b>${money(hs)}</b>. El que más se repite: ${esc(hm[0].nombre)} (${hm[0].n} veces, ${money(hm[0].sum)}).`);
  const act = fijosActivos(), tf = act.reduce((s, f) => s + N(f.monto), 0);
  if (act.length) { const pend = act.filter(f => !fijoPagado(f, m)); add(t.ing && tf > t.ing * .3 ? "mid" : "n", `Pagos mensuales: <b>${money(tf)}</b> al mes${t.ing ? ` (${pctN(tf, t.ing)}% de tus ingresos)` : ""}.${pend.length ? ` Pendientes: ${pend.map(f => esc(f.nombre)).join(", ")}.` : " Todos pagados."}`); }
  const ab = cobrosAbiertos(); if (ab.length) { const v = ab.filter(c => c.fechaEsperada && c.fechaEsperada < today()); add(v.length ? "mid" : "n", `Te deben <b>${money(ab.reduce((s, c) => s + cobroSaldo(c), 0))}</b>${v.length ? `; atrasados: ${v.map(c => esc(c.persona)).join(", ")}` : ""}.`); }
  const pend = compPend(), tp = pend.reduce((s, a) => s + N(a.precio), 0);
  if (pend.length) { const nec = pend.filter(a => prio(a) === "Necesito").reduce((s, a) => s + N(a.precio), 0);
    add("n", `Quieres comprar <b>${pend.length} ${pl(pend.length,"cosa","cosas")}</b> por ${money(tp)}${nec ? `; lo que necesitas suma ${money(nec)}` : ""}.${t.ahoN > 0 ? ` Equivale a ${(tp / t.ahoN).toFixed(1).replace(".", ",")} meses de tu ahorro de este mes.` : ""}`); }
  const pcd = ahorroPorCat(), conObj = ahcAbiertas().filter(c => N(c.objetivo)); if (conObj.length) add("n", `Ahorros con objetivo: ${conObj.map(c => `${esc(c.nombre)} ${Math.round(Math.min(100, ((pcd[c.id] || 0) + aportesDe(c)) / N(c.objetivo) * 100))}%`).join(" · ")}.`);
  return out;
}
function renderPanel() {
  if (!editing($("pn-mes"))) fillSelect($("pn-mes"), mesOpts(), true);
  const m = $("pn-mes").value || curM(), t = tot(movsMes(m));
  const dias = m === curM() ? parse(today()).getDate() : daysInM(m);
  const pend = compPend();
  $("pn-kpis").innerHTML =
    kpi("Ingresos", money(t.ing), Object.entries(t.fuente).sort((a, b) => b[1] - a[1]).map(([f, v]) => `${esc(f)} ${money(v)}`).join(" · ") || "Sin ingresos", "menta", "wide2") +
    kpi("Gastos", money(t.gas), `Promedio ${money(t.gas / Math.max(1, dias))} al día`, "durazno") +
    kpi("Ahorro", money(t.ahoN), t.ing ? `${pctN(t.ahoN, t.ing)}% de los ingresos` : "", "lavanda") +
    kpi(m === curM() ? "Te queda" : "Te quedó", money(t.disp), "entró − gastaste − ahorraste", t.disp < 0 ? "rosa" : "cielo") +
    kpi("Por cobrar", money(cobrosAbiertos().reduce((s, c) => s + cobroSaldo(c), 0)), `${cobrosAbiertos().length} ${pl(cobrosAbiertos().length,"persona","personas")}`, "arena") +
    kpi("Pagos mensuales", money(fijosActivos().reduce((s, f) => s + N(f.monto), 0)), "al mes", "rosa") +
    kpi("Compras pendientes", money(pend.reduce((s, a) => s + N(a.precio), 0)), `${pend.length} en la lista`, "soft");
  { const ptm = presTotal(m), rpm = realPres(m, t), dmm = daysInM(m), mk = m === curM() ? parse(today()).getDate() / dmm * 100 : 100;
    const up = ptm ? rpm / ptm * 100 : 0, rate = t.ingA ? t.ahoN / t.ingA * 100 : 0, fp = fondoPct(), gi = t.ing ? t.gas / t.ing * 100 : 0;
    const topC = Object.entries(t.catAll).sort((x, y) => y[1] - x[1])[0];
    $("pn-ins").innerHTML =
      `<div class="insight indigo"><div class="ii">${IC.pct}</div><div><div class="big">${t.ingA ? Math.round(rate) + "%" : "—"}</div><p>${t.ingA ? "de la plata que se ahorra fue al ahorro" : "Aún no hay plata para ahorrar este mes"}</p></div></div>` +
      `<div class="insight teal"><div class="ii">${IC.shield}</div><div><div class="big">${money(fondoSaldo())}</div><p>tienes en el fondo</p></div></div>` +
      `<div class="insight pink"><div class="ii">${IC.tag}</div><div><div class="big">${topC ? esc(catName(topC[0])) : "—"}</div><p>${topC ? `es tu mayor gasto: ${money(topC[1])} · ${pctN(topC[1], t.gas)}%` : "Aún no hay gastos este mes"}</p></div></div>`;
    $("pn-rings").innerHTML =
      (ptm ? gauge("Presupuesto", up / 100, "#0088FF", Math.round(up) + "%", "usado", up > 100 ? "bad" : up > mk + 2 ? "mid" : "ok", up > 100 ? "Te pasaste del presupuesto" : up > mk + 2 ? "Vas más rápido que el mes" : "Vas a buen ritmo", `${money(rpm)} de ${money(ptm)}`)
        : gauge("Presupuesto", 0, "#0088FF", "—", "sin topes", "n", "Aún no tienes topes", "")) +
      gauge("Ahorro", fp ? rate / fp : 0, "#6155F5", t.ingA ? Math.round(rate) + "%" : "—", `meta ${fp}%`, !t.ingA ? "n" : rate >= fp ? "ok" : rate > 0 ? "mid" : "bad", !t.ingA ? "Nada para ahorrar aún" : rate >= fp ? `Cumples tu ${fp}%` : `Te falta para el ${fp}%`, `${money(t.ahoN)} ahorrado`) +
      gauge("Gastos vs. ingresos", gi / 100, "#FF383C", t.ing ? Math.round(gi) + "%" : "—", "de lo que entró", !t.ing ? "n" : gi > 100 ? "bad" : gi > 80 ? "mid" : "ok", !t.ing ? "Sin ingresos aún" : gi > 100 ? "Gastas más de lo que entra" : gi > 80 ? "Queda poco margen" : "Gastas menos de lo que entra", `${money(t.gas)} de ${money(t.ing)}`); }
  $("pn-diag").innerHTML = diagnostico(m).map(([c, h]) => `<div class="dg ${c}"><i></i><span>${h}</span></div>`).join("");
  // esperado vs real
  const rows = C.cats.map(c => ({c, p:presOf(m, c.id), g:t.cat[c.id] || 0})).filter(r => r.p || r.g);
  const tp = rows.reduce((s, r) => s + r.p, 0), tg = rows.filter(r => r.p).reduce((s, r) => s + r.g, 0), tsin = rows.filter(r => !r.p).reduce((s, r) => s + r.g, 0);
  $("evr-cat").innerHTML = rows.length ? `<table><thead><tr><th>Categoría</th><th class="num">Esperado</th><th class="num">Real</th><th class="num">Diferencia</th><th class="num">Uso</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.c.nombre)}</td><td class="num">${r.p ? money(r.p) : "—"}</td><td class="num">${money(r.g)}</td><td class="num ${r.p - r.g < 0 ? "neg" : "pos"}">${r.p ? money(r.p - r.g) : "—"}</td><td class="num">${usoPill(r.p ? r.g / r.p * 100 : 0, !!r.p)}</td></tr>`).join("")}
    <tr class="tot"><td>Total (${MODOL[modoDe(m)]})</td><td class="num">${money(tp)}</td><td class="num">${money(tg)}</td><td class="num ${tp - tg < 0 ? "neg" : "pos"}">${money(tp - tg)}</td><td class="num">${usoPill(tp ? tg / tp * 100 : 0, !!tp)}</td></tr>${tsin ? `<tr><td colspan="2" class="muted">Gastado en categorías sin presupuesto</td><td class="num">${money(tsin)}</td><td colspan="2"></td></tr>` : ""}</tbody></table>`
    : `<div class="empty">Sin presupuesto ni gastos en ${mesL(m)}.</div>`;
  const hist = mesesConDatos().slice(0, 12);
  $("evr-hist").innerHTML = `<table><thead><tr><th>Mes</th><th>Modo</th><th class="num">Ingresos</th><th class="num">Presupuesto</th><th class="num">Gastos</th><th class="num">Diferencia con presupuesto</th><th class="num">Ahorro</th></tr></thead><tbody>
    ${hist.map(x => { const p = presTotal(x), tt = tot(movsMes(x)); return `<tr><td>${esc(mesL(x))}</td><td>${MODOL[modoDe(x)]}</td><td class="num">${money(tt.ing)}</td><td class="num">${p ? money(p) : "—"}</td><td class="num">${money(tt.gas)}</td><td class="num ${p - realPres(x, tt) < 0 ? "neg" : "pos"}">${p ? money(p - realPres(x, tt)) : "—"}</td><td class="num">${money(tt.ahoN)}${tt.ing ? ` <span class="muted">(${pctN(tt.ahoN, tt.ing)}%)</span>` : ""}</td></tr>`; }).join("")}</tbody></table>`;
  const fws = fondoSemanas(addD(today(), -7 * 8), fondoDueOn(today())).reverse();
  $("evr-metas").innerHTML = fws.length ? `<table><thead><tr><th>Semana</th><th class="num">Se ahorra</th><th class="num">Esperado (${fondoPct()}%)</th><th class="num">Real</th><th class="num">Diferencia</th><th>Estado</th></tr></thead><tbody>
    ${fws.map(w => { const d = w.real - w.monto, fut = w.d > today(); return `<tr><td>${esc(fD(addD(w.d, -6)))} – ${esc(fD(w.d))}</td><td class="num">${money(w.ing)}</td><td class="num">${money(w.monto)}</td><td class="num">${money(w.real)}</td><td class="num ${d < -1 ? "neg" : "pos"}">${w.monto || w.real ? money(d) : "—"}</td><td>${w.hecho ? `<span class="pill ok">Cumplido</span>` : !w.monto ? (w.sobro ? `<span class="pill ok">Me sobró ✓</span>` : `<span class="pill n">Nada para ahorrar</span>`) : fut || w.d === today() ? `<span class="pill mid">Pendiente</span>` : `<span class="pill bad">Atrasado</span>`}</td></tr>`; }).join("")}
    <tr class="tot"><td>Total</td><td class="num">${money(fws.reduce((a, w) => a + w.ing, 0))}</td><td class="num">${money(fws.reduce((a, w) => a + w.monto, 0))}</td><td class="num">${money(fws.reduce((a, w) => a + w.real, 0))}</td><td class="num">${money(fws.reduce((a, w) => a + w.real - w.monto, 0))}</td><td></td></tr></tbody></table>`
    : `<div class="empty">El fondo empieza a contar desde ${esc(fDL(fondoDesde()))}.</div>`;
  const pcx = ahorroPorCat(), ccs = ahcAbiertas();
  $("evr-ahcat").innerHTML = ccs.length ? `<table><thead><tr><th>Para qué</th><th class="num">Objetivo</th><th class="num">Llevas</th><th class="num">Falta</th><th>Fecha</th><th class="num">Por semana</th></tr></thead><tbody>
    ${ccs.map(c => { const v = (pcx[c.id] || 0) + aportesDe(c), o = N(c.objetivo), f = Math.max(0, o - v), wk = c.fecha ? Math.max(1, Math.ceil(diffD(today(), c.fecha) / 7)) : 0;
      return `<tr><td>${esc(c.nombre)}${compas(c).length ? ` <span class="muted" style="font-size:12px">${ico("people")}${esc(compas(c).join(", "))}</span>` : ""}</td><td class="num">${o ? money(o) : "—"}</td><td class="num">${money(v)}</td><td class="num">${o ? money(f) : "—"}</td><td>${c.fecha ? esc(fDL(c.fecha)) : "—"}</td><td class="num">${o && c.fecha && f > 0 ? money(f / wk) : "—"}</td></tr>`; }).join("")}</tbody></table>`
    : `<div class="empty">Sin ahorros con finalidad.</div>`;
  const fs = S.fijos.slice().sort((a, b) => N(a.dia) - N(b.dia));
  $("evr-fijos").innerHTML = fs.length ? `<table><thead><tr><th>Pago</th><th>Tipo</th><th class="num">Esperado</th><th class="num">Pagado</th><th>Estado</th></tr></thead><tbody>
    ${fs.map(f => { const pg = fijoPagado(f, m), q = fijoCuota(f); return `<tr><td>${esc(f.nombre)}${q.total ? `<div class="muted" style="font-size:12px">${q.pagadas} de ${q.total} cuotas</div>` : ""}</td><td>${esc(f.tipo || "Otro")}</td><td class="num">${money(N(f.monto))}</td><td class="num">${pg ? money(N(pg.monto)) : "—"}</td><td>${pg ? `<span class="pill ok">Pagado</span>` : q.fin ? `<span class="pill n">Terminado</span>` : fijoFecha(f, m) < today() ? `<span class="pill bad">Vencido</span>` : `<span class="pill mid">Pendiente</span>`}</td></tr>`; }).join("")}</tbody></table>`
    : `<div class="empty">Sin pagos mensuales.</div>`;
  const comp = S.antojos.filter(a => a.estado === "comprado" && ym(a.fechaCompra) === m);
  $("evr-comp").innerHTML = comp.length ? `<table><thead><tr><th>Compra</th><th>Sección</th><th class="num">Estimado</th><th class="num">Real</th><th class="num">Diferencia</th></tr></thead><tbody>
    ${comp.map(a => { const d = N(a.precioReal) - N(a.precio); return `<tr><td>${esc(a.nombre)}</td><td>${esc(secName(a.seccion))}</td><td class="num">${money(N(a.precio))}</td><td class="num">${money(N(a.precioReal))}</td><td class="num ${d > 0 ? "neg" : "pos"}">${d > 0 ? "+" : ""}${money(d)}</td></tr>`; }).join("")}</tbody></table>`
    : `<div class="empty">No compraste nada de tu lista en ${mesL(m)}.</div>`;
  if (document.activeElement !== $("hor-u")) $("hor-u").value = mVal(C.hormiga);
  const hm = hormiga(m);
  $("hormiga").innerHTML = hm.length ? `<table><thead><tr><th>Concepto</th><th>Categoría</th><th class="num">Veces</th><th class="num">Suma</th></tr></thead><tbody>
    ${hm.map(o => `<tr><td>${esc(o.nombre)}</td><td>${esc(catName(o.cat))}</td><td class="num">${o.n}</td><td class="num">${money(o.sum)}</td></tr>`).join("")}
    <tr class="tot"><td colspan="2">Total</td><td class="num">${hm.reduce((s, o) => s + o.n, 0)}</td><td class="num">${money(hm.reduce((s, o) => s + o.sum, 0))}</td></tr></tbody></table>`
    : `<div class="empty">No hay gastos pequeños repetidos. Escribe el concepto al registrar para detectarlos.</div>`;
  $("pn-datos").textContent = respaldoTxt();
  if (view !== "panel") return;
  vDonut($("ch-dona"), Object.entries(t.catAll).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({l:catName(id), v, c:catColor(id)})), mesC(m));
  const fl = flujoMes(m);
  $("flujo-v").textContent = "Te queda " + money(t.disp);
  renderEpocas();
  vArea($("ch-flujo"), {labels:fl.labels, values:fl.values, name:"Te queda", color:"var(--green-ink)", empty:"Aún no hay registros este mes."});
  $("sm-flujo").innerHTML = fl.labels.length ? sumh("Te queda", t.disp, `1–${fl.labels.length} de ${mesL(m)}`) : "";
  const last = []; for (let k = 5; k >= 0; k--) last.push(addM(m, -k));
  const tt = last.map(x => tot(movsMes(x)));
  vBar($("ch-ige"), {labels:last.map(mesC), aria:"Ingresos, gastos y ahorro por mes", series:[
    {name:"Ingresos", color:"#34C759", values:tt.map(x => x.ing)}, {name:"Gastos", color:"#FF383C", values:tt.map(x => x.gas)}, {name:"Ahorro", color:"#6155F5", values:tt.map(x => x.ahoN)}]});
  $("sm-ige").innerHTML = sumh("Ingresos en 6 meses", tt.reduce((a, x) => a + x.ing, 0), `${mesC(last[0])} – ${mesC(last[5])}`);
  const fsrc = fuentesAll().map(f => f[0]); tt.forEach(x => Object.keys(x.fuente).forEach(f => { if (!fsrc.includes(f)) fsrc.push(f); }));
  $("lg-fuente").innerHTML = fsrc.map(f => `<span><i style="background:${esc(fuenteColor(f))}"></i>${esc(f)}</span>`).join("");
  $("sm-fuente").innerHTML = sumh("Promedio al mes", tt.reduce((a, x) => a + x.ing, 0) / 6, `${mesC(last[0])} – ${mesC(last[5])}`);
  vBar($("ch-fuente"), {labels:last.map(mesC), stacked:true, aria:"Ingresos por fuente", series:fsrc.map(f => ({name:f, color:fuenteColor(f), values:tt.map(x => x.fuente[f] || 0)}))});
  const months = mesesConDatos().slice().reverse(); let acc = N(C.fondo.ini) + S.metas.reduce((s, x) => s + N(x.ini), 0);
  const vals = months.map(x => { acc += tot(movsMes(x)).ahoN; return acc; });
  $("sm-ah").innerHTML = months.length ? sumh("Ahorrado en total", vals[vals.length - 1] || 0, months.length > 1 ? `${mesC(months[0])} – ${mesC(months[months.length - 1])}` : mesL(months[0])) : "";
  if (months.length > 1) vArea($("ch-ah-acum"), {labels:months.map(mesC), values:vals, name:"Ahorro acumulado", color:"var(--green-ink)"});
  else vBar($("ch-ah-acum"), {labels:months.map(mesC), series:[{name:"Ahorro acumulado", color:"#6155F5", values:vals}]});
}
function renderEpocas() {
  const e = epocaStats(), V = e.vacaciones, E = e.semestre, has = V.dias && V.movs.length, hasE = E.dias && E.movs.length;
  vBar($("ch-epocas"), {labels:["Ingresos","Gastos","Ahorro"], height:240, series:[{name:"Vacaciones", color:MODOC.vacaciones, values:[V.ing, V.gas, V.aho]}, {name:"Estudiando", color:MODOC.semestre, values:[E.ing, E.gas, E.aho]}]});
  const row = (l, a, b, f, inv, fd) => { const d = a != null && b != null ? b - a : null; return `<tr><td>${l}</td><td class="num">${a == null ? "—" : f(a)}</td><td class="num">${b == null ? "—" : f(b)}</td><td class="num ${d == null || Math.abs(d) < 1 ? "" : (inv ? d < 0 : d > 0) ? "pos" : "neg"}">${d == null ? "—" : (d > 0 ? "+" : "") + (fd || f)(d)}</td></tr>`; };
  const pctF = v => Math.round(v) + "%", dF = v => Math.round(v) + " días";
  const catRows = [...new Set(V.cats.slice(0, 4).map(c => c[0]).concat(E.cats.slice(0, 4).map(c => c[0])))].map(id => row(esc(catName(id)) + " /mes", (V.cats.find(c => c[0] === id) || [0, 0])[1], (E.cats.find(c => c[0] === id) || [0, 0])[1], money, true)).join("");
  $("ep-table").innerHTML = `<table><thead><tr><th></th><th class="num">${ico("sun","sun")}Vacaciones</th><th class="num">${ico("book","book")}Estudiando</th><th class="num">Diferencia</th></tr></thead><tbody>
    ${row("Días registrados", V.dias, E.dias, dF)}${row("Ingresos /mes", V.ing, E.ing, money)}${row("Gastos /mes", V.gas, E.gas, money, true)}${row("Ahorro /mes", V.aho, E.aho, money)}${row("Tasa de ahorro", V.tasa, E.tasa, pctF, false, v => Math.round(v) + " pts")}${catRows}</tbody></table>`;
  const out = [];
  if (!has || !hasE) out.push(["n", `Aún no hay datos de ${!has && !hasE ? "ninguna época" : !has ? "vacaciones" : "cuando estás estudiando"}. Marca arriba en qué época estás; si ya pasaste por la otra, agrégala en “Fechas de cada época”.`]);
  else {
    const dg = E.gas - V.gas, di = E.ing - V.ing;
    out.push([dg > 0 ? "mid" : "ok", `Estudiando gastas <b>${money(Math.abs(dg))} ${dg > 0 ? "más" : "menos"}</b> al mes que en vacaciones.`]);
    out.push([di < 0 ? "mid" : "ok", `Estudiando te entran <b>${money(Math.abs(di))} ${di < 0 ? "menos" : "más"}</b> al mes.`]);
    const bal = E.ing - E.gas - E.aho; out.push([bal < 0 ? "bad" : "ok", `Estudiando te queda en promedio <b>${money(bal)}</b> al mes después de gastar y ahorrar${bal < 0 ? ": en vacaciones tendrías que guardar para cubrirlo" : ""}.`]);
    const big = E.cats[0]; if (big) out.push(["n", `Estudiando, donde más gastas es <b>${esc(catName(big[0]))}</b>: ${money(big[1])} al mes.`]);
  }
  $("ep-diag").innerHTML = out.map(([c, h]) => `<div class="dg ${c}"><i></i><span>${h}</span></div>`).join("");
}
function renderEpList() {
  const ps = C.periodos || [];
  $("ep-list").innerHTML = ps.length ? ps.map((p, i) => { const nx = ps[i + 1]; return `<div class="ep-row"><span><b>${p.modo === "semestre" ? ico("book","book") + "Estudiando" : ico("sun","sun") + "Vacaciones"}</b><span class="muted" style="display:block;font-size:12.5px">Desde ${esc(fDL(p.desde))}${nx ? " hasta " + esc(fDL(addD(nx.desde, -1))) : " hasta hoy"}</span></span><input class="inp sm" type="date" data-epd="${i}" value="${esc(p.desde)}" aria-label="Fecha de inicio"><button class="xb" type="button" data-epx="${i}" aria-label="Quitar"${ps.length < 2 ? " disabled" : ""}>×</button></div>`; }).join("") : `<div class="empty">Sin épocas.</div>`; }
function flujoMes(m) { const isCur = m === curM(), last = isCur ? parse(today()).getDate() : daysInM(m), byD = {};
  movsMes(m).forEach(x => { const d = parse(x.fecha).getDate(), v = N(x.monto), k = x.tipo === "ingreso" ? v : x.tipo === "retiro" ? v : -v; byD[d] = (byD[d] || 0) + k; });
  if (!Object.keys(byD).length) return {labels:[], values:[]};
  const [, mo] = m.split("-").map(Number); let acc = 0; const labels = [], values = [];
  for (let d = 1; d <= last; d++) { acc += byD[d] || 0; labels.push(d + " " + MES[mo - 1]); values.push(acc); }
  return {labels, values}; }
function gastoDiario(m) { const isCur = m === curM(), last = isCur ? parse(today()).getDate() : daysInM(m), byD = {};
  movsMes(m).filter(x => x.tipo === "gasto").forEach(x => { const d = parse(x.fecha).getDate(); byD[d] = (byD[d] || 0) + N(x.monto); });
  const [, mo] = m.split("-").map(Number), labels = [], values = [];
  for (let d = 1; d <= last; d++) { labels.push(d + " " + MES[mo - 1]); values.push(byD[d] || 0); }
  return {labels, values}; }
function buildSummary(m) {
  m = m || $("pn-mes").value || curM();
  const t = tot(movsMes(m)), L = [];
  L.push(`FINANZAS · ${mesL(m)} · modo ${MODOL[modoDe(m)]}${m === curM() ? ` · al ${fDL(today())}` : ""}`);
  L.push("Montos en pesos colombianos. Bolsillos: " + bolsillos().join(", ") + " y Ahorro.");
  L.push("");
  L.push(`INGRESOS POR FUENTE (total ${money(t.ing)}):`);
  Object.entries(t.fuente).sort((a, b) => b[1] - a[1]).forEach(([f, v]) => L.push(`- ${f}: ${money(v)}`)); if (!t.ing) L.push("- Sin ingresos registrados.");
  L.push(`Por bolsillo: ${Object.entries(t.bolI).map(([b, v]) => `${b} ${money(v)}`).join(" · ") || "—"}`);
  L.push("");
  L.push(`GASTOS POR CATEGORÍA VS PRESUPUESTO (esperado vs real; total gastado ${money(t.gas)}):`);
  C.cats.map(c => ({c, p:presOf(m, c.id), g:t.cat[c.id] || 0})).filter(r => r.p || r.g).forEach(r => L.push(`- ${r.c.nombre}: presupuesto ${r.p ? money(r.p) : "no tiene"} · real ${money(r.g)}${r.p ? ` · diferencia ${money(r.p - r.g)} · ${Math.round(r.g / r.p * 100)}%` : ""}`));
  const tp = presTotal(m), rp = realPres(m, t); L.push(`Total categorías con presupuesto: esperado ${money(tp)} · real ${money(rp)}${tp ? ` · ${Math.round(rp / tp * 100)}%` : ""}. Gastado en categorías sin presupuesto: ${money(t.gasPres - rp)}.`);
  if (t.deAhorro) L.push(`Pagado con ahorro de metas (no cuenta contra el presupuesto): ${money(t.deAhorro)}`);
  L.push(`Gastos por bolsillo: ${Object.entries(t.bolG).map(([b, v]) => `${b} ${money(v)}`).join(" · ") || "—"}`);
  const met = {}; movsMes(m).filter(x => x.tipo === "gasto").forEach(x => met[x.metodo || "—"] = (met[x.metodo || "—"] || 0) + N(x.monto));
  L.push(`Gastos por método: ${Object.entries(met).map(([k, v]) => `${k} ${money(v)}`).join(" · ") || "—"}`);
  L.push("");
  const act = fijosActivos();
  L.push(`PAGOS MENSUALES (total ${money(act.reduce((s, f) => s + N(f.monto), 0))} al mes):`);
  S.fijos.forEach(f => { const q = fijoCuota(f), pg = fijoPagado(f, m); L.push(`- ${f.nombre} (${f.tipo || "Otro"}): ${money(N(f.monto))}, día ${N(f.dia)} · ${pg ? "pagado" : q.fin ? "terminado" : "pendiente"}${q.total ? ` · cuotas ${q.pagadas} de ${q.total}` : ""}`); });
  if (!S.fijos.length) L.push("- Ninguno registrado.");
  L.push("");
  L.push(`AHORRO: ahorré ${money(t.aho)}, retiré ${money(t.ret)}, neto ${money(t.ahoN)} (${t.ing ? pctN(t.ahoN, t.ing) + "% de los ingresos" : "sin ingresos"}; fondo ${fondoPct()}% semanal). Ahorro total acumulado: ${money(ahorroTotal())}.`);
    L.push(`Disponible del mes: ${money(t.disp)}.`);
  const ep = epocaStats(), ef = (o) => `${o.dias} días; por mes: ingresos ${money(o.ing)}, gastos ${money(o.gas)}, ahorro ${money(o.aho)}${o.tasa != null ? ` (${Math.round(o.tasa)}%)` : ""}; gastos principales: ${o.cats.slice(0, 3).map(([id, v]) => `${catName(id)} ${money(v)}`).join(", ") || "—"}`;
  L.push(""); L.push("VACACIONES VS. ESTUDIANDO (promedios por 30 días):");
  L.push(`- Vacaciones: ${ef(ep.vacaciones)}`); L.push(`- Estudiando: ${ef(ep.semestre)}`);
  L.push(`- Épocas: ${(C.periodos || []).map(p => `${MODOL[p.modo]} desde ${fDL(p.desde)}`).join("; ") || "—"}`);
  L.push("");
  L.push(`FONDO (ahorro fijo de emergencia): tengo ${money(fondoSaldo())}. Regla: ${fondoPct()}% de lo que me entra cada semana, se aparta los ${DIAS_FULL[fondoDia()]}.`);
  const fws = fondoSemanas(addD(today(), -7 * 4), today()); fws.forEach(w => L.push(`- Semana al ${fDL(w.d)}: me entró ${money(w.ing)}, esperado ${money(w.monto)}, real ${money(w.real)} · ${w.hecho ? "cumplido" : w.monto ? "no cumplido" : "sin ingresos"}`));
  const rets = S.movs.filter(x => x.meta === FONDO && x.tipo === "retiro" && ym(x.fecha) === m); if (rets.length) L.push(`- Retiros del fondo este mes: ${rets.map(x => `${money(N(x.monto))} (${x.concepto || "sin razón"})`).join("; ")}`);
  L.push("AHORROS CON FINALIDAD:");
  const pcs2 = ahorroPorCat(); ahcAbiertas().forEach(c => { const v = (pcs2[c.id] || 0) + aportesDe(c); L.push(`- ${c.nombre}: ${money(v)}${N(c.objetivo) ? ` de ${money(N(c.objetivo))} (${Math.round(v / N(c.objetivo) * 100)}%)` : ""}${c.fecha ? `, para el ${fDL(c.fecha)}` : ""}${compas(c).length ? `, en compañía con ${compas(c).join(", ")} (mi parte ${money(pcs2[c.id] || 0)}, ellos ${money(aportesDe(c))})` : ""}`); });
  if (!ahcAbiertas().length) L.push("- Ninguno.");
  L.push("");
  const pend = compPend();
  L.push(`IDEAS DE COMPRAS A FUTURO, POR SECCIÓN (total ${money(pend.reduce((s, a) => s + N(a.precio), 0))}):`);
  const secs = C.secciones.map(s => s.id); pend.forEach(a => { if (!secs.includes(a.seccion)) secs.push(a.seccion); });
  secs.forEach(id => { const it = pend.filter(a => a.seccion === id); if (!it.length) return;
    L.push(`- ${secName(id)} (${money(it.reduce((s, a) => s + N(a.precio), 0))}): ` + it.map(a => { const hc = a.ahCat ? ahcById(a.ahCat) : null, mt = hc && !hc.cerrada && N(hc.objetivo) ? {pct:Math.round(((ahorroPorCat()[hc.id] || 0) + aportesDe(hc)) / N(hc.objetivo) * 100)} : null;
      return `${a.nombre} ${money(N(a.precio))} [${prio(a)}${a.fechaDeseada ? ", para " + fDL(a.fechaDeseada) : ""}${a.plazo ? ", " + PLAZO[a.plazo].toLowerCase() : ""}${mt ? `, ahorrado ${mt.pct}%` : ""}]`; }).join("; ")); });
  if (!pend.length) L.push("- Ninguna.");
  const comp = S.antojos.filter(a => a.estado === "comprado" && ym(a.fechaCompra) === m);
  L.push(`COMPRADAS DEL MES: ${comp.length ? comp.map(a => `${a.nombre} (${secName(a.seccion)}) estimado ${money(N(a.precio))} vs real ${money(N(a.precioReal))}${a.conAhorro ? ", pagada con ahorro de su meta" : ""}`).join("; ") : "ninguna"}.`);
  const arch = S.antojos.filter(a => a.estado === "archivado" && ym(a.fechaArchivo) === m);
  if (arch.length) L.push(`DESCARTADAS DEL MES: ${arch.map(a => `${a.nombre} ${money(N(a.precio))}`).join("; ")}.`);
  L.push("");
  const ab = cobrosAbiertos();
  L.push(`CUENTAS POR COBRAR: ${ab.length ? ab.map(c => `${c.persona} ${money(cobroSaldo(c))}${c.concepto ? " (" + c.concepto + ")" : ""}${c.fechaEsperada ? (c.fechaEsperada < today() ? ", atrasada desde " : ", paga el ") + fDL(c.fechaEsperada) : ""}`).join("; ") + ` · total ${money(ab.reduce((s, c) => s + cobroSaldo(c), 0))}` : "ninguna"}.`);
  const hm = hormiga(m);
  L.push(`GASTOS HORMIGA (hasta ${money(N(C.hormiga))} que se repiten): ${hm.length ? hm.map(o => `${o.nombre} ${o.n} veces = ${money(o.sum)}`).join("; ") + ` · total ${money(hm.reduce((s, o) => s + o.sum, 0))}` : "ninguno detectado"}.`);
  return L.join("\n");
}
function csv() {
  const sep = ";", q = v => { const s = String(v == null ? "" : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const H = ["fecha","dia","mes","epoca","tipo","monto","categoria","concepto","bolsillo","metodo","fuente","ahorro_para","pagado_con_ahorro","pago_mensual","compra"];
  const rows = [H.join(sep)];
  S.movs.slice().sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : N(a.creado) - N(b.creado)).forEach(x => {
    const ant = x.antojo ? S.antojos.find(a => a.id === x.antojo) : null, fj = x.fijo ? S.fijos.find(f => f.id === x.fijo) : null;
    rows.push([x.fecha, DIASL[parse(x.fecha).getDay()], ym(x.fecha), MODOL[modoAt(x.fecha)], x.tipo === "retiro" ? "retiro de ahorro" : x.tipo, Math.round(N(x.monto)), x.tipo === "gasto" ? catName(x.cat) : "", x.concepto || "", x.bolsillo || "", x.metodo || "", x.fuente || "",
      x.tipo === "ahorro" || x.tipo === "retiro" ? ahcName(ahcOf(x)) : "", N(x.deAhorro) ? Math.round(N(x.deAhorro)) : "", fj ? fj.nombre : "", ant ? ant.nombre : ""].map(q).join(sep)); });
  return "﻿" + rows.join("\r\n");
}

// ---------- render general ----------
// el + grande solo sale en Compras; en las demás pestañas cada cuadro tiene su propio botón
const FAB = {compras:["Agregar idea de compra", () => openCompra(null)]};
function render() {
  document.body.dataset.epoca = C.modo; $("epoca-ico").innerHTML = C.modo === "semestre" ? IC.book : IC.sun; $("epoca-btn").title = "Estoy en " + MODOL[C.modo] + ". Toca para cambiar.";
  $("epoca-btn").setAttribute("aria-label", "Estoy en " + MODOL[C.modo] + ". Toca para cambiar."); renderKstrip(); renderPres(); if (!$("sh-epocas").classList.contains("hide")) renderEpList();
  renderHoy(); renderGastos(); renderIngresos(); renderCompras(); renderAhorro(); renderPanel();
  $("fab").classList.toggle("hide", !FAB[view]); if (FAB[view]) { $("fab").setAttribute("aria-label", FAB[view][0]); $("fab").title = FAB[view][0]; } $("sec-open").classList.toggle("hide", view !== "compras"); $("ah-open").classList.toggle("hide", view !== "ahorro"); chipNube(); contar();
}

const TABS = [...document.querySelectorAll("#tabs [data-view]")];
function showView(v) {
  animar();
  view = v; document.body.dataset.view = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "view-" + v));
  document.querySelectorAll("nav [data-view]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.view === v)));
  $("tabs").style.setProperty("--i", TABS.findIndex(b => b.dataset.view === v));
  window.scrollTo(0, 0); render();
}
// barra de vidrio: tambien se puede deslizar el dedo sobre ella y soltar en la pestaña
{ const nav = $("tabs"); let d = null, movio = false;
  const pos = x => { const r = nav.getBoundingClientRect(), p = 13, w = (r.width - p * 2) / TABS.length; return Math.max(0, Math.min(TABS.length - 1, (x - r.left - p) / w - .5)); };
  const fin = () => { d = null; nav.classList.remove("desliza"); };
  const volver = () => nav.style.setProperty("--i", TABS.findIndex(b => b.dataset.view === view));
  nav.addEventListener("pointerdown", e => { if (e.isPrimary === false || e.button) return; d = {x:e.clientX, id:e.pointerId}; movio = false; });
  nav.addEventListener("pointermove", e => { if (!d || e.pointerId !== d.id) return;
    if (!movio) { if (Math.abs(e.clientX - d.x) < 10) return; movio = true; nav.setPointerCapture(d.id); nav.classList.add("desliza"); }
    nav.style.setProperty("--i", pos(e.clientX)); });
  nav.addEventListener("pointerup", e => { if (!d || e.pointerId !== d.id) return; const m = movio; fin(); if (!m) return;
    const v = TABS[Math.round(pos(e.clientX))].dataset.view; if (v === view) volver(); else showView(v); });
  nav.addEventListener("pointercancel", () => { if (d) { fin(); volver(); } });
  nav.addEventListener("click", e => { if (movio) { movio = false; e.stopPropagation(); e.preventDefault(); } }, true); }
// al volver a la app después de un rato también se anima
let ocultoEn = 0;
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { ocultoEn = Date.now(); return; }
  if (!ocultoEn || Date.now() - ocultoEn < 30000 || document.querySelector(".sheet:not(.hide)") || document.activeElement.matches("input,select,textarea")) return;
  const v = document.querySelector(".view.on"), y = window.scrollY; v.classList.remove("on"); void v.offsetWidth; v.classList.add("on"); window.scrollTo(0, y); animar(); render(); });
let rT; window.addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => { if (view === "panel") renderPanel(); if (view === "gastos") renderGastos(); if (view === "hoy") renderHoy(); }, 150); });
setInterval(() => { if (document.querySelector(".sheet:not(.hide)")) return; if (view === "compras") renderCompras(); if (view === "hoy") renderHoy(); }, 60000);

// ---------- almacenamiento ----------
const COLS = ["movs","metas","antojos","fijos","cobros","pendientes","caja","deudas"];
const K = "finanzas-v1", KR = "finanzas-respaldo-ts";
function leer() { let d = null; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  if (d) aplicar(d); }
function aplicar(d) { COLS.forEach(c => S[c] = Array.isArray(d[c]) ? d[c].filter(x => x && x.id) : []); C = mergeConfig(d.config); }
function escribir(next) { try { localStorage.setItem(K, JSON.stringify(Object.assign({}, next || S, {config:C}))); note(""); }
  catch (e) { note("No se pudo guardar: este navegador no tiene espacio o bloquea el guardado. Descarga un respaldo y borra fotos de ideas viejas."); throw e; } }
function localStore() {
  leer(); loaded = true; if (ensurePeriodos()) { try { escribir(); } catch (e) {} }
  // si hay otra pestaña abierta, se queda con lo último guardado
  window.addEventListener("storage", e => { if (e.key === K && e.newValue) { leer(); render(); } });
  return {
    save: async (c, o) => { const l = S[c].slice(), i = l.findIndex(x => x.id === o.id); if (i >= 0) l[i] = o; else l.push(o);
      escribir(Object.assign({}, S, {[c]:l})); S[c] = l; render(); },
    del: async (c, id) => { const l = S[c].filter(x => x.id !== id); escribir(Object.assign({}, S, {[c]:l})); S[c] = l; render(); },
    saveConfig: async () => { escribir(); render(); }
  };
}
const vacio = () => COLS.every(c => !S[c].length);
function respaldoTxt() { const ts = N(localStorage.getItem(KR)); if (mode !== "local") return "Tus registros están en tu cuenta y se ven igual en todos los dispositivos donde inicies sesión. " + (ts ? "Último respaldo desde aquí: " + relD(dayOf(ts)) + "." : "Descarga un respaldo de vez en cuando, por si acaso.") + " No guardes números de cuenta ni de tarjeta."; return "Tus registros viven solo en este dispositivo: nadie más los ve y no se pasan solos a otro. " + (ts ? "Último respaldo: " + relD(dayOf(ts)) + "." : "Todavía no has descargado un respaldo.") + " Hazlo cada semana: si borras los datos del navegador, es la única forma de recuperarlos."; }
async function bajar(nombre, data, tipo) {
  const f = new File([data], nombre, {type:tipo});
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({files:[f]})) { try { await navigator.share({files:[f]}); return true; } catch (e) { if (e && e.name === "AbortError") return false; } }
  const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); return true;
}
async function respaldar() { if (!store) { toast("Todavía se están cargando tus registros."); return; } const d = Object.assign({app:"finanzas", version:1, creado:new Date().toISOString()}, S, {config:C});
  if (await bajar(`finanzas-respaldo-${today()}.json`, JSON.stringify(d), "application/json")) { localStorage.setItem(KR, String(Date.now())); render(); toast("Respaldo listo. Guárdalo en un lugar seguro."); } }
async function cargarRespaldo(f) { if (!store) { toast("Todavía se están cargando tus registros."); return; } let d = null; try { d = JSON.parse(await f.text()); } catch (e) {}
  if (!d || d.app !== "finanzas" || !Array.isArray(d.movs) || !d.config) { toast("Ese archivo no es un respaldo de Finanzas."); return; }
  const n = COLS.reduce((a, c) => a + (Array.isArray(d[c]) ? d[c].length : 0), 0);
  if (!vacio() && !await ask(`El respaldo trae ${n} registros y reemplaza todo lo que hay ahora${mode === "nube" ? " en tu cuenta, en todos tus dispositivos" : " en este dispositivo"}. ¿Seguir?`)) return;
  const antes = JSON.parse(JSON.stringify(Object.assign({}, S, {config:C})));
  if (mode === "nube") { try { toast("Subiendo tu respaldo…"); await subirRespaldo(d); toast(`Listo: se cargaron ${n} registros.`); } catch (e) { toast("No se pudo cargar el respaldo. Revisa tu conexión."); } return; }
  aplicar(d); ensurePeriodos();
  try { escribir(); } catch (e) { aplicar(antes); render(); return; }
  render(); toast(`Listo: se cargaron ${n} registros.`); }
// ---------- sincronización (Firebase) ----------
let fdb = null, fauth = null, fbase = null, cargadas = null, errNube = "", subiendo = false;
const listo = () => mode !== "nube" || (loaded && cargadas && cargadas.size === COLS.length);
const NUBE = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5a4 4 0 0 1-.5 8z"/>${p}</svg>`;
function chipNube() { const e = $("nube"); if (mode !== "nube") { e.classList.add("hide"); return; }
  const [txt, col, ic] = errNube ? ["No se pudo guardar", "var(--red-ink)", '<path d="M12 11v3M12 16.2v.01"/>'] : !listo() ? ["Conectando…", "#8E8E93", '<path d="M9 14.2v.01M12 14.2v.01M15 14.2v.01"/>'] : !navigator.onLine ? ["Sin internet: se sube al volver", "var(--orange-ink)", '<path d="M4 3.5l16 17"/>'] : subiendo ? ["Guardando…", "#8E8E93", '<path d="M12 16.3v-4.5M10 13.4l2-2 2 2"/>'] : ["Sincronizado", "var(--green-ink)", '<path d="M9.3 13.8l2 2 3.6-3.8"/>'];
  e.classList.remove("hide"); if (e.title === txt) return; e.style.color = col; e.title = txt; e.setAttribute("aria-label", txt); e.innerHTML = NUBE(ic); }
$("nube").addEventListener("click", () => toast($("nube").title));
// modo claro u oscuro
const rotTema = () => { const t = document.documentElement.dataset.theme === "dark" ? "Pasar a modo claro" : "Pasar a modo oscuro"; $("tema-btn").title = t; $("tema-btn").setAttribute("aria-label", t); };
$("tema-btn").addEventListener("click", () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; window.ponerTema(t); try { localStorage.setItem("finanzas-tema", t); } catch (e) {} rotTema(); render(); });
rotTema();
["online","offline"].forEach(k => window.addEventListener(k, chipNube));
let subN = 0;
function seguir(p) { subiendo = true; const n = ++subN; chipNube();
  p.catch(e => { errNube = (e && e.code) || "error"; note(errNube === "resource-exhausted" ? "Se llegó al límite gratuito de Firebase por hoy. Ese último cambio no se guardó." : "Un cambio no se pudo guardar en tu cuenta. Cierra sesión, vuelve a entrar e inténtalo de nuevo."); chipNube(); });
  fdb.waitForPendingWrites().then(() => { if (n === subN) { subiendo = false; chipNube(); } }).catch(() => {}); }
const limpio = v => JSON.parse(JSON.stringify(v));
function nubeStore(uid) {
  mode = "nube"; cargadas = new Set(); fbase = fdb.collection("usuarios").doc(uid);
  const J = v => JSON.stringify(v === undefined ? null : v);
  let srv = mergeConfig(null), cola = null;
  C = mergeConfig(null);
  const dirty = () => Object.keys(C).filter(k => J(C[k]) !== J(srv[k]));
  const falla = () => { note("No se pudieron leer tus registros. Revisa tu conexión y recarga la página."); };
  // un dispositivo nuevo sin internet no sabe aún qué hay en la cuenta: no se da por cargado
  const KN = "finanzas-nube", ya = (() => { try { return localStorage.getItem(KN) === uid; } catch (e) { return false; } })();
  const sirve = s => !s.metadata.fromCache || (s.docs ? ya || s.docs.length > 0 : s.exists);
  const flush = () => { clearTimeout(cola); cola = null; const keys = dirty(); if (!keys.length) return;
    const p = {}; keys.forEach(k => { p[k] = limpio(C[k]); srv[k] = limpio(C[k]); });
    seguir(fbase.set(p, {mergeFields:keys})); };
  const st = {
    save: async (c, o) => { const {id, ...b} = limpio(o), l = S[c].slice(), i = l.findIndex(x => x.id === id); if (i >= 0) l[i] = o; else l.push(o); S[c] = l;
      seguir(fbase.collection(c).doc(id).set(b)); render(); },
    del: async (c, id) => { S[c] = S[c].filter(x => x.id !== id); seguir(fbase.collection(c).doc(id).delete()); render(); },
    saveConfig: async () => { clearTimeout(cola); cola = setTimeout(flush, 350); }
  };
  const abrir = () => { if (store || !listo()) return; store = st; note(""); animar(); if (navigator.onLine) { try { localStorage.setItem(KN, uid); } catch (e) {} } if (ensurePeriodos()) saveConfig(); };
  COLS.forEach(c => fbase.collection(c).onSnapshot({includeMetadataChanges:true}, s => {
    if (s.docChanges().length || !cargadas.has(c)) S[c] = s.docs.map(d => Object.assign({}, d.data(), {id:d.id}));
    const antes = cargadas.size; if (sirve(s)) cargadas.add(c);
    if (s.docChanges().length || cargadas.size !== antes) { abrir(); render(); } }, falla));
  fbase.onSnapshot({includeMetadataChanges:true}, s => {
    if (!sirve(s)) return;
    const keep = dirty(), raw = s.exists ? s.data() : null; srv = mergeConfig(raw);
    const nc = mergeConfig(raw); keep.forEach(k => nc[k] = C[k]);
    const cambio = J(nc) !== J(C) || !loaded; C = nc; loaded = true;
    if (cambio) { abrir(); render(); } }, falla);
  setTimeout(() => { if (!listo()) note(navigator.onLine ? "Tus registros están tardando en cargar. Revisa tu conexión." : "Sin internet. La primera vez en cada dispositivo necesitas conexión para traer tus registros."); }, 8000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && cola) flush(); });
  window.addEventListener("pagehide", () => { if (cola) flush(); });
  render();
}
// reemplaza lo que hay en la cuenta por el respaldo
async function subirRespaldo(d) {
  if (!navigator.onLine) throw new Error("sin internet");
  const ops = [];
  COLS.forEach(c => { const l = (Array.isArray(d[c]) ? d[c] : []).filter(x => x && x.id), ids = new Set(l.map(x => x.id));
    l.forEach(x => { const {id, ...b} = limpio(x); ops.push(w => w.set(fbase.collection(c).doc(id), b)); });
    S[c].filter(x => !ids.has(x.id)).forEach(x => ops.push(w => w.delete(fbase.collection(c).doc(x.id)))); });
  ops.push(w => w.set(fbase, limpio(mergeConfig(d.config))));
  for (let i = 0; i < ops.length; i += 400) { const w = fdb.batch(); ops.slice(i, i + 400).forEach(f => f(w)); await w.commit(); }
}
// ---------- recordatorios en el dispositivo ----------
let robot = null, recSub = null, recRef = null;
const recPuede = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
function avPie() { if (mode !== "nube" || !fbase) return "";
  const caja = t => `<div class="av-rec"><span>${t}</span></div>`, b = (id, t, g) => `<button class="btn small${g ? " ghost" : ""}" type="button" id="${id}">${t}</button>`;
  if (!recPuede()) return caja(/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "Para recibir recordatorios, agrega esta página a la pantalla de inicio desde Safari y ábrela desde ahí." : "Este navegador no permite recordatorios.");
  if (Notification.permission === "denied") return caja("Los recordatorios están bloqueados. Permite las notificaciones de esta página en los ajustes del dispositivo.");
  if (!robot) return caja("Los recordatorios en tus dispositivos aún no están encendidos.");
  const dias = robot.ultima ? diffD(dayOf(robot.ultima), today()) : 0;
  return `<div class="av-rec"><span>${recSub ? "Este dispositivo recibe recordatorios: durante el día si hay algo pendiente y en la noche si no anotaste nada." : "¿Quieres recibir recordatorios en este dispositivo?"}${dias > 2 ? ` <b class="late">El robot no corre desde hace ${dias} días: revísalo en GitHub.</b>` : ""}</span>${recSub ? b("rec-no", "Desactivar", 1) : b("rec-si", "Activar recordatorios")}</div>`; }
const recClave = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function recId(sub) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sub.endpoint)); return [...new Uint8Array(h)].slice(0, 16).map(x => x.toString(16).padStart(2, "0")).join(""); }
async function recGuardar(sub) { recRef = fbase.collection("dispositivos").doc(await recId(sub)); recSub = sub; return recRef.set({sub:JSON.stringify(sub), creado:Date.now()}); }
async function recInit() { fbase.collection("robot").doc("estado").onSnapshot(s => { robot = s.exists ? s.data() : null; renderHoy(); }, () => {});
  if (!recPuede() || Notification.permission !== "granted") return;
  try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) { await recGuardar(sub); renderHoy(); } } catch (e) {} }
async function recActivar(btn) { btn.disabled = true;
  try { if (await Notification.requestPermission() !== "granted") { toast("Sin tu permiso no puedo enviarte recordatorios."); return; }
    const reg = await navigator.serviceWorker.ready, viejo = await reg.pushManager.getSubscription(); if (viejo) await viejo.unsubscribe();
    const sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:recClave(robot.clave)});
    try { await recGuardar(sub); } catch (e) { recSub = null; await sub.unsubscribe().catch(() => {}); throw e; }
    reg.showNotification("Recordatorios activados", {body:"Te avisaré si hay algo pendiente.", icon:"icon-192.png?v=44"}).catch(() => {});
    toast("Recordatorios activados en este dispositivo.");
  } catch (e) { toast("No se pudieron activar. Revisa tu conexión e inténtalo de nuevo."); }
  finally { btn.disabled = false; renderHoy(); } }
async function recQuitar() { const s = recSub, ref = recRef; recSub = recRef = null; if (s) await s.unsubscribe().catch(() => {}); if (ref) ref.delete().catch(() => {}); renderHoy(); }
$("av-pop").addEventListener("click", e => { if (e.target.id === "rec-si") { e.stopPropagation(); recActivar(e.target); } if (e.target.id === "rec-no") { e.stopPropagation(); recQuitar().then(() => toast("Este dispositivo ya no recibe recordatorios.")); } });
const AUTH_ERR = {"auth/invalid-credential":"El correo o la contraseña no coinciden.", "auth/wrong-password":"El correo o la contraseña no coinciden.", "auth/user-not-found":"El correo o la contraseña no coinciden.", "auth/invalid-email":"Escribe un correo válido.", "auth/too-many-requests":"Demasiados intentos. Espera unos minutos.", "auth/network-request-failed":"No hay conexión. Inténtalo de nuevo.", "auth/user-disabled":"Este usuario está desactivado."};
const authErr = e => AUTH_ERR[e && e.code] || "No se pudo entrar. Inténtalo de nuevo.";
async function initNube(cfg) {
  mode = "conectando"; document.body.classList.add("espera"); render();
  try {
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
    fauth = app.auth(); fdb = app.firestore(); fauth.languageCode = "es";
    await fdb.enablePersistence({synchronizeTabs:true}).catch(() => {});
  } catch (e) { document.body.classList.remove("espera"); note("No se pudo iniciar la sincronización. Recarga la página."); return; }
  let uid = null;
  fauth.onAuthStateChanged(u => {
    if (uid && (!u || u.uid !== uid)) { location.reload(); return; }
    document.body.classList.remove("espera"); document.body.classList.toggle("sin-sesion", !u);
    if (!u) { $("lg-mail").focus(); return; }
    if (!uid) { uid = u.uid; $("salir").classList.remove("hide"); nubeStore(uid); recInit(); }
  });
}
$("lg-form").addEventListener("submit", async e => { e.preventDefault(); const b = $("lg-go"); $("lg-err").textContent = ""; b.disabled = true;
  try { await fauth.signInWithEmailAndPassword($("lg-mail").value.trim(), $("lg-pass").value); $("lg-pass").value = ""; } catch (er) { $("lg-err").textContent = authErr(er); } finally { b.disabled = false; } });
$("lg-olvido").addEventListener("click", async () => { const m = $("lg-mail").value.trim(); if (!m) { $("lg-err").textContent = "Escribe primero tu correo."; return; }
  try { await fauth.sendPasswordResetEmail(m); $("lg-err").textContent = "Si ese correo tiene usuario, te llegará un enlace para cambiar la contraseña."; } catch (er) { $("lg-err").textContent = authErr(er); } });
$("salir").addEventListener("click", async () => {
  if (!await ask("¿Cerrar sesión en este dispositivo? Tus registros siguen en tu cuenta y se quitan de aquí.")) return;
  const b = $("salir"); b.disabled = true; await recQuitar();
  await new Promise(r => setTimeout(r, 400)); // deja salir los ajustes en cola
  const subido = await Promise.race([fdb.waitForPendingWrites().then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 6000))]);
  if (!subido && !await ask("Hay cambios de este dispositivo que aún no se han subido. Si cierras sesión ahora, se pierden.", "Cerrar y perderlos")) { b.disabled = false; return; }
  try { localStorage.removeItem("finanzas-nube"); } catch (e) {}
  try { await fdb.terminate(); await fdb.clearPersistence(); } catch (e) {}
  await fauth.signOut().catch(() => {}); location.reload(); });
function initStore() { const cfg = window.FINANZAS_FIREBASE;
  if (cfg && cfg.apiKey && window.firebase) return void initNube(cfg);
  mode = "local"; store = localStore(); animar(); render();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} }
function saveConfig() { render(); if (store) return store.saveConfig().catch(() => {}); return Promise.resolve(); }
function setUlt(b, m) { const n = Object.assign({}, C.ult); if (b) n.bolsillo = b; if (m) n.metodo = m; if (J2(n) !== J2(C.ult)) { C.ult = n; saveConfig(); } }
const ready = err => { if (!store) { $(err).textContent = "Todavía se están cargando tus datos. Intenta en unos segundos."; return false; } return true; };

// ---------- hojas ----------
let askDone = null;
function ask(msg, okL, noL) { return new Promise(res => { if (askDone) askDone(false); $("ask-t").textContent = msg; $("ask-ok").textContent = okL || "Sí, seguir"; $("ask-no").textContent = noL || "Cancelar"; $("sh-ask").classList.remove("hide");
  askDone = v => { askDone = null; $("sh-ask").classList.add("hide"); res(v); }; $("ask-ok").focus(); }); }
$("ask-ok").addEventListener("click", () => askDone && askDone(true));
$("ask-no").addEventListener("click", () => askDone && askDone(false));
$("sh-ask").addEventListener("click", e => { if (e.target.id === "sh-ask" && askDone) askDone(askMet ? null : false); });
let askMet = false;
$("ask-x").addEventListener("click", () => askDone && askDone(null));
// pregunta fácil: Efectivo o Transferencia (null si cancela)
async function askMetodo(msg, xl) { askMet = true; $("ask-x").textContent = xl || "Cancelar"; $("ask-x").classList.remove("hide");
  const r = await ask(msg, "Efectivo", "Transferencia"); askMet = false; $("ask-x").classList.add("hide"); return r === true ? "Efectivo" : r === false ? "Transferencia" : null; }
let lastFocus = null;
function openSheet(id, focusId) { document.querySelectorAll(".sheet:not(.hide)").forEach(s => { if (s.id !== id && s.id !== "sh-ask") s.classList.add("hide"); });
  lastFocus = document.activeElement; $(id).classList.remove("hide"); document.body.style.overflow = "hidden";
  const f = focusId ? $(focusId) : $(id).querySelector("input,button:not(.x-btn)"); if (f && (focusId || window.innerWidth > 700)) { try { f.focus({preventScroll:false}); } catch (e) { f.focus(); } } }
function closeSheet(id) { $(id).classList.add("hide"); if (![...document.querySelectorAll(".sheet")].some(s => !s.classList.contains("hide"))) document.body.style.overflow = ""; if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) lastFocus.focus({preventScroll:true}); render(); }
document.addEventListener("click", e => {
  const c = e.target.closest("[data-close]"); if (c) { closeSheet(c.closest(".sheet").id); return; }
  if (e.target.classList && e.target.classList.contains("sheet") && e.target.id !== "sh-ask") closeSheet(e.target.id);
});
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; if (askDone) { askDone(false); return; } document.querySelectorAll(".sheet:not(.hide)").forEach(s => closeSheet(s.id)); });
document.querySelectorAll(".sheet").forEach(sh => sh.addEventListener("input", e => { if (e.target.classList.contains("money")) moneyFmtInput(e.target); }));
const bolChips = sel => chipsHTML(bolsillos().map(b => [b, b]), sel, true);
const metChips = sel => chipsHTML(METODOS.map(m => [m, m]), sel, true);
const fechaTxt = f => f === today() ? "hoy" : fD(f);
function optsSummary(id, parts) { $(id).innerHTML = parts.filter(Boolean).map(p => `<b>${esc(p)}</b>`).join(" · "); }

// gasto
let G = null;
// ¿cuándo fue? hoy / ayer / otro día (con calendario)
function cuandoSet(px, f) { const t0 = today(), v = !f || f === t0 ? "hoy" : f === addD(t0, -1) ? "ayer" : "otro";
  setSeg(px + "-cuando", v); $(px + "-fecha").value = f || t0; $(px + "-fecha").max = t0; $(px + "-fecha").classList.toggle("hide", v !== "otro"); }
function cuandoWire(px, cb) {
  $(px + "-cuando").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = b.dataset.v, t0 = today(); setSeg(px + "-cuando", v);
    const inp = $(px + "-fecha"); inp.max = t0;
    if (v === "hoy") inp.value = t0; else if (v === "ayer") inp.value = addD(t0, -1); else { if (inp.value >= t0) inp.value = addD(t0, -2); }
    inp.classList.toggle("hide", v !== "otro"); if (v === "otro") { inp.focus(); try { inp.showPicker && inp.showPicker(); } catch (er) {} } if (cb) cb(); });
  $(px + "-fecha").addEventListener("change", () => { const f = $(px + "-fecha").value; if (f === today() || f === addD(today(), -1)) cuandoSet(px, f); if (cb) cb(); }); }
const gOpts = () => {};
function openGasto(x) {
  G = x || null;
  $("g-title").textContent = x ? "Editar gasto" : "Nuevo gasto";
  $("g-monto").value = x ? mVal(x.monto) : "";
  $("g-cnew").classList.add("hide"); $("g-cn").value = ""; $("g-cn-err").textContent = ""; gCatsChips(x ? x.cat : "");
  $("g-conc").value = x ? x.concepto || "" : "";
  const recent = [...new Set(sortMov(S.movs.filter(m => m.tipo === "gasto" && m.concepto)).map(m => m.concepto.trim()))].slice(0, 30);
  $("g-dl").innerHTML = recent.map(c => `<option value="${esc(c)}"></option>`).join("");
  setSeg("g-met", (m => m === "Tarjeta" ? "Tarjeta" : m && m !== "Efectivo" ? "Transferencia" : "Efectivo")(x ? x.metodo : C.ult.metodo));
  setSeg("g-plata", x ? (x.plata === "otra" ? "otra" : "semanal") : (C.ult.plata || "semanal"));
  cuandoSet("g", x ? x.fecha : today());
  const info = x && (x.fijo || x.antojo || N(x.deAhorro)) ? [x.fijo ? "Viene de un pago mensual." : "", x.antojo ? "Viene de una compra de tu lista." : "", N(x.deAhorro) ? `${money(N(x.deAhorro))} se pagaron con ahorro y no cuentan en el presupuesto.` : ""].filter(Boolean).join(" ") : "";
  $("g-info").textContent = info; $("g-info").classList.toggle("hide", !info);
  $("g-del").classList.toggle("hide", !x); $("g-err").textContent = "";
  openSheet("sh-gasto", x ? null : "g-monto");
}
function gCatsChips(sel) {
  $("g-cats").innerHTML = chipsHTML(C.cats.map(c => [c.id, c.nombre, c.color]), sel) + `<button type="button" class="ico chip-t chip-add" id="g-cn-open" aria-expanded="${!$("g-cnew").classList.contains("hide")}" aria-label="Nueva opción" title="Nueva opción">${MAS}</button>`;
  const ed = C.cats.filter(c => !FIXED_CATS.includes(c.id));
  $("g-cn-list").innerHTML = ed.length ? `<span class="lb" style="margin-top:4px">Tus categorías</span>` + ed.map(c => `<div class="fn-row"><i style="background:${esc(c.color)}"></i><input class="inp sm" data-gcren="${esc(c.id)}" value="${esc(c.nombre)}" aria-label="Nombre de la categoría" maxlength="30"><button type="button" class="x-btn" data-gcdel="${esc(c.id)}" aria-label="Borrar ${esc(c.nombre)}">×</button></div>`).join("") : "";
}
$("g-cats").addEventListener("click", e => { if (!e.target.closest("#g-cn-open")) return; const h = $("g-cnew").classList.toggle("hide"); e.target.setAttribute("aria-expanded", String(!h)); if (!h) $("g-cn").focus(); });
const gcExists = (n, skip) => C.cats.some(c => c.nombre.toLowerCase() === n.toLowerCase() && c.id !== skip);
$("g-cn-add").addEventListener("click", () => { const n = $("g-cn").value.trim().replace(/\s+/g, " "), err = $("g-cn-err");
  if (!n) { err.textContent = "Escribe el nombre."; $("g-cn").focus(); return; }
  if (gcExists(n)) { err.textContent = "Esa categoría ya existe."; return; }
  const id = rid("c"), oi = C.cats.findIndex(c => c.id === "otros"), nc = C.cats.slice();
  nc.splice(oi >= 0 ? oi : nc.length, 0, {id, nombre:n, color:PALETA[C.cats.length % PALETA.length], basico:false}); C.cats = nc; saveConfig();
  $("g-cn").value = ""; err.textContent = ""; $("g-cnew").classList.add("hide"); gCatsChips(id); toast(`Categoría "${n}" agregada.`); });
$("g-cn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("g-cn-add").click(); } });
$("g-cn-list").addEventListener("change", e => { const inp = e.target.closest("[data-gcren]"); if (!inp) return; const id = inp.dataset.gcren, c = catById(id), n = inp.value.trim().replace(/\s+/g, " ");
  if (!c) return; if (!n || n === c.nombre) { inp.value = c.nombre; return; }
  if (gcExists(n, id)) { $("g-cn-err").textContent = "Esa categoría ya existe."; inp.value = c.nombre; return; }
  C.cats = C.cats.map(x => x.id === id ? Object.assign({}, x, {nombre:n}) : x); const sel = chipVal("g-cats"); saveConfig(); gCatsChips(sel); $("g-cn-err").textContent = ""; toast("Nombre actualizado."); });
$("g-cn-list").addEventListener("click", async e => { const b = e.target.closest("[data-gcdel]"); if (!b) return; const id = b.dataset.gcdel, c = catById(id); if (!c) return;
  const n = S.movs.filter(x => x.cat === id).length;
  if (!await ask(n ? `“${c.nombre}” tiene ${n} gasto${n === 1 ? "" : "s"}. Se quita la categoría y ${n === 1 ? "ese gasto pasa" : "esos gastos pasan"} a Otros. ¿Seguir?` : `¿Quitar “${c.nombre}”?`)) return;
  const sel = chipVal("g-cats");
  C.cats = C.cats.filter(x => x.id !== id); const p = JSON.parse(JSON.stringify(C.pres)); delete p.vacaciones[id]; delete p.semestre[id]; C.pres = p; saveConfig();
  if (store) { S.movs.filter(x => x.cat === id).forEach(x => store.save("movs", Object.assign({}, x, {cat:"otros"})).catch(() => {}));
    S.fijos.filter(f => f.cat === id).forEach(f => store.save("fijos", Object.assign({}, f, {cat:"otros"})).catch(() => {})); }
  gCatsChips(sel === id ? "" : sel); toast("Categoría quitada."); });
chipPick("g-cats"); $("g-met").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("g-met", b.dataset.v); }); cuandoWire("g");
$("g-plata").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("g-plata", b.dataset.v); });
$("g-save").addEventListener("click", async () => {
  const err = $("g-err"), monto = N($("g-monto").value), cat = chipVal("g-cats");
  if (!(monto > 0)) { err.textContent = "Escribe cuánto fue."; $("g-monto").focus(); return; }
  if (!cat) { err.textContent = "Toca en qué fue."; return; }
  if (!ready("g-err")) return;
  const bol = G ? G.bolsillo || C.ult.bolsillo || "Personal" : C.ult.bolsillo || "Personal", seg = segVal("g-met") || "Efectivo", met = seg === "Transferencia" && G && ["Nequi","Daviplata"].includes(G.metodo) ? G.metodo : seg;
  const o = Object.assign({}, G || {}, {id:G ? G.id : rid("g"), tipo:"gasto", monto, cat, plata:segVal("g-plata") === "otra" ? "otra" : "semanal", concepto:$("g-conc").value.trim(), bolsillo:bol, metodo:met, fecha:$("g-fecha").value || today(), creado:G ? G.creado || Date.now() : Date.now()});
  if (G && N(G.deAhorro)) o.deAhorro = Math.min(N(G.deAhorro), monto);
  let extra = null;
  if (!G && o.plata === "semanal") { const sw = sobroSemana(fondoDueOn(o.fecha)), rest = Math.max(0, sw.sem - sw.gas);
    if (sw.sem > 0 && monto > rest && await ask(`${rest > 0 ? `Solo te quedan ${money(rest)} de la plata semanal.` : "Ya no te queda plata semanal."} ¿Sacas ${money(monto - rest)} de tu plata propia para completar el gasto?`, "Sí, sacar de mi plata propia", "No, dejarlo como falta")) {
      extra = Object.assign({}, o, {id:rid("g"), monto:monto - rest, plata:"otra", desdeSem:true, pareja:o.id, creado:Date.now() + 1});
      if (rest > 0) { o.monto = rest; o.pareja = extra.id; } else { Object.assign(o, extra); extra = null; } } }
  const b = $("g-save"); b.disabled = true;
  try { await store.save("movs", o); if (extra) await store.save("movs", extra); setUlt(bol, met); if (!G && o.plata !== (C.ult.plata || "semanal")) { C.ult = Object.assign({}, C.ult, {plata:o.plata}); saveConfig(); }
    if (G && G.antojo) { const a = S.antojos.find(x => x.id === G.antojo && x.estado === "comprado" && x.gasto === G.id); if (a) await store.save("antojos", Object.assign({}, a, {precioReal:monto, fechaCompra:o.fecha})); }
    closeSheet("sh-gasto"); toast(G ? "Gasto actualizado." : extra ? `Gasto de ${money(monto)} guardado: ${money(extra.monto)} salieron de tu plata propia.` : `Gasto de ${money(monto)} guardado.`); G = null; }
  catch (e) { err.textContent = "No se pudo guardar. Inténtalo de nuevo."; } finally { b.disabled = false; }
});
$("g-del").addEventListener("click", async () => { if (!G) return; const par = G.pareja && S.movs.find(m => m.id === G.pareja); if (!await ask(par ? `¿Borrar este gasto? También se borra la otra parte (${money(N(par.monto))}).` : "¿Borrar este gasto?")) return;
  try { await store.del("movs", G.id); if (par) await store.del("movs", par.id); closeSheet("sh-gasto"); toast("Gasto borrado."); G = null; } catch (e) { $("g-err").textContent = "No se pudo borrar."; } });

// ingreso
let I = null, lastIng = null;
const iOpts = () => optsSummary("i-opts-s", ["a " + (chipVal("i-bol") || "Personal"), $("i-conc").value.trim() ? "con nota" : ""]);
function openIngreso(x) {
  I = x || null; lastIng = null;
  $("i-form").classList.remove("hide"); $("i-sug").classList.add("hide");
  $("i-title").textContent = x ? "Editar ingreso" : "Nuevo ingreso";
  $("i-monto").value = x ? mVal(x.monto) : "";
  iFuentesChips(x ? x.fuente : ""); $("i-fnew").classList.add("hide"); $("i-fn").value = ""; $("i-fn-err").textContent = "";
  $("i-bol").innerHTML = bolChips(x ? x.bolsillo : "Personal");
  setSeg("i-medio", x ? (x.metodo === "Efectivo" ? "Efectivo" : "Transferencia") : (C.ult.metodoIng || "Transferencia"));
  setSeg("i-aho", x && x.ahorra === false ? "no" : "si"); iAhoUI();
  cuandoSet("i", x ? x.fecha : today()); $("i-conc").value = x ? x.concepto || "" : ""; $("i-opts").open = false; iOpts();
  $("i-del").classList.toggle("hide", !x); $("i-err").textContent = "";
  openSheet("sh-ingreso", x ? null : "i-monto");
}
function iAhoUI() { $("i-aho-f").classList.toggle("hide", chipVal("i-fuente") === SEMANAL); }
$("i-aho").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("i-aho", b.dataset.v); });
$("i-medio").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("i-medio", b.dataset.v); });
function iFuentesChips(sel) {
  const fs = fuentesAll(); if (sel === "Cobros") fs.push(FUENTE_COBRO);
  if (sel && !fs.some(f => f[0] === sel)) fs.push([sel, fuenteColor(sel)]);
  $("i-fuente").innerHTML = chipsHTML(fs.map(([f, c]) => [f, f, c]), sel) + `<button type="button" class="ico chip-t chip-add" id="i-fn-open" aria-expanded="${!$("i-fnew").classList.contains("hide")}" aria-label="Nueva opción" title="Nueva opción">${MAS}</button>`;
  const ex = C.fuentesExtra || [];
  $("i-fn-list").innerHTML = ex.length ? `<span class="lb" style="margin-top:4px">Tus fuentes</span>` + ex.map((x, i) => `<div class="fn-row"><i style="background:${esc(x.color)}"></i><input class="inp sm" data-fnren="${i}" value="${esc(x.nombre)}" aria-label="Nombre de la fuente" maxlength="30"><button type="button" class="x-btn" data-fndel="${i}" aria-label="Borrar ${esc(x.nombre)}">×</button></div>`).join("") : "";
}
$("i-fuente").addEventListener("click", e => { if (!e.target.closest("#i-fn-open")) return; const h = $("i-fnew").classList.toggle("hide"); e.target.setAttribute("aria-expanded", String(!h)); if (!h) $("i-fn").focus(); });
const fnExists = (n, skip) => fuentesAll().concat([FUENTE_COBRO]).some((f, i) => f[0].toLowerCase() === n.toLowerCase() && f[0] !== skip);
$("i-fn-add").addEventListener("click", () => { const n = $("i-fn").value.trim().replace(/\s+/g, " "), err = $("i-fn-err");
  if (!n) { err.textContent = "Escribe el nombre."; $("i-fn").focus(); return; }
  if (fnExists(n)) { err.textContent = "Esa fuente ya existe."; return; }
  const ex = C.fuentesExtra || []; C.fuentesExtra = ex.concat({nombre:n, color:FX_COL[ex.length % FX_COL.length]}); saveConfig();
  $("i-fn").value = ""; err.textContent = ""; $("i-fnew").classList.add("hide"); iFuentesChips(n);
  if (!I) $("i-bol").innerHTML = bolChips("Personal"); iAhoUI(); iOpts(); toast(`Fuente "${n}" agregada.`); });
$("i-fn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("i-fn-add").click(); } });
$("i-fn-list").addEventListener("change", e => { const inp = e.target.closest("[data-fnren]"); if (!inp) return; const i = +inp.dataset.fnren, ex = C.fuentesExtra || [], old = ex[i] && ex[i].nombre, n = inp.value.trim().replace(/\s+/g, " ");
  if (!old) return; if (!n || n === old) { inp.value = old; return; }
  if (fnExists(n, old)) { $("i-fn-err").textContent = "Esa fuente ya existe."; inp.value = old; return; }
  C.fuentesExtra = ex.map((x, k) => k === i ? Object.assign({}, x, {nombre:n}) : x);
  S.movs.filter(m => m.tipo === "ingreso" && m.fuente === old).forEach(m => store.save("movs", Object.assign({}, m, {fuente:n})).catch(() => {}));
  const sel = chipVal("i-fuente"); saveConfig(); iFuentesChips(sel === old ? n : sel); $("i-fn-err").textContent = ""; toast("Nombre actualizado."); });
$("i-fn-list").addEventListener("click", async e => { const b = e.target.closest("[data-fndel]"); if (!b) return; const i = +b.dataset.fndel, ex = C.fuentesExtra || [], f = ex[i]; if (!f) return;
  const n = S.movs.filter(m => m.tipo === "ingreso" && m.fuente === f.nombre).length;
  if (!await ask(`¿Borrar la fuente "${f.nombre}"?` + (n ? (n === 1 ? " Tu ingreso con esa fuente se queda como está." : ` Tus ${n} ingresos con esa fuente se quedan como están.`) : ""))) return;
  const sel = chipVal("i-fuente"); C.fuentesExtra = ex.filter((_, k) => k !== i); saveConfig(); iFuentesChips(sel === f.nombre ? "" : sel); toast("Fuente borrada."); });
chipPick("i-fuente", f => { if (!I) $("i-bol").innerHTML = bolChips(bolsillos().includes(f) ? f : "Personal"); iAhoUI(); iOpts(); }); chipPick("i-bol", iOpts); cuandoWire("i"); $("i-conc").addEventListener("input", iOpts);
function metaOptions(sel, withNone) { return (withNone ? [["", "Ahorro general (sin meta)"]] : []).concat(metasAbiertas().map(m => [m.id, m.nombre]))
  .map(([v, l]) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(l)}</option>`).join(""); }
$("i-save").addEventListener("click", async () => {
  const err = $("i-err"), monto = N($("i-monto").value), fuente = chipVal("i-fuente");
  if (!(monto > 0)) { err.textContent = "Escribe cuánto te entró."; return; }
  if (!fuente) { err.textContent = "Toca de dónde vino."; return; }
  if (!ready("i-err")) return;
  const o = Object.assign({}, I || {}, {id:I ? I.id : rid("i"), tipo:"ingreso", monto, fuente, pf:I && I.pf != null ? I.pf : fondoPct(), ahorra:fuente === SEMANAL ? false : segVal("i-aho") !== "no", metodo:segVal("i-medio") || "Transferencia", bolsillo:chipVal("i-bol") || "Personal", fecha:$("i-fecha").value || today(), concepto:$("i-conc").value.trim(), creado:I ? I.creado || Date.now() : Date.now()});
  if (fuente !== SEMANAL) delete o.reembolso;
  else if (I) { if (N(I.reembolso) > 0) o.reembolso = Math.min(N(I.reembolso), monto); }
  else { const re = Math.min(deudaPropia(), monto); if (re > 0) o.reembolso = re; }
  const b = $("i-save"); b.disabled = true;
  try { await store.save("movs", o);
    if (o.metodo !== (C.ult.metodoIng || "Transferencia")) { C.ult = Object.assign({}, C.ult, {metodoIng:o.metodo}); saveConfig(); }
    if (I) { closeSheet("sh-ingreso"); toast("Ingreso actualizado."); I = null; return; }
    closeSheet("sh-ingreso");
    if (!ahorrable(o)) { toast(fuente === SEMANAL ? (N(o.reembolso) > 0 ? `Plata semanal guardada. ${money(o.reembolso)} se usaron para pagar lo que sacaste de tu plata propia.` : "Plata semanal guardada. No cuenta para el fondo.") : "Ingreso guardado. Este no cuenta para el fondo."); return; }
    const v = ingAparte(o); if (!(v > 0)) { toast("Ingreso guardado."); return; }
    const mt = await askMetodo(`Ingreso guardado. ¿Apartas ${money(v)} (${ingPct(o)}%) al fondo? Toca de cuál plata sale.`, "Después");
    if (mt) await apartarIng(o, mt).catch(() => toast("No se pudo apartar. Hazlo desde Para no olvidar."));
    else toast("Queda en Para no olvidar.");
  } catch (e) { err.textContent = "No se pudo guardar. Inténtalo de nuevo."; } finally { b.disabled = false; }
});
async function apartarIng(x, met) { const v = ingAparte(x); if (!(v > 0) || ingMov(x)) return false;
  met = met || await askMetodo(`Apartas ${money(v)} al fondo. ¿De cuál plata?`); if (!met) return false;
  await store.save("movs", {id:rid("a"), tipo:"ahorro", monto:v, meta:FONDO, ingId:x.id, metodo:met, bolsillo:C.ult.bolsillo, fecha:today(), concepto:`Fondo: ${ingPct(x)}% de ${x.fuente} (${money(N(x.monto))})`, creado:Date.now()});
  toast(`${money(v)} al fondo (${met.toLowerCase()}).`); return true; }
function sugerirAhorro(o, txt) {
  lastIng = o; const pct = N(C.pctAhorro), sug = Math.round(N(o.monto) * pct / 100);
  if (!pct || !sug) { closeSheet("sh-ingreso"); toast("Ingreso guardado."); return; }
  $("i-form").classList.add("hide"); $("i-sug").classList.remove("hide"); $("i-title").textContent = "¿Lo pasas a Ahorro?";
  $("i-sug-pct").textContent = pct + "%"; $("i-sug-v").textContent = money(sug); $("i-sug-h").textContent = txt;
  $("i-sug-m").value = fmtN(sug); $("i-sug-meta").innerHTML = metaOptions("", true); $("i-sug-cat").innerHTML = C.ahCats.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
  if ($("sh-ingreso").classList.contains("hide")) openSheet("sh-ingreso");
}
$("i-sug-ok").addEventListener("click", async () => { if (!lastIng || !store) return; const monto = N($("i-sug-m").value); if (!(monto > 0)) return;
  const o = {id:rid("a"), tipo:"ahorro", monto, meta:$("i-sug-meta").value, ahCat:$("i-sug-cat").value || "general", bolsillo:lastIng.bolsillo, metodo:lastIng.metodo === "Efectivo" ? "Efectivo" : "Transferencia", fecha:lastIng.fecha, concepto:`${N(C.pctAhorro)}% de ingreso ${lastIng.fuente}`, ingreso:lastIng.id, creado:Date.now()};
  const b = $("i-sug-ok"); b.disabled = true;
  try { await store.save("movs", o); closeSheet("sh-ingreso"); toast(`${money(monto)} a Ahorro.`); lastIng = null; } catch (e) {} finally { b.disabled = false; } });
$("i-del").addEventListener("click", async () => { if (!I || !await ask("¿Borrar este ingreso?" + (I.cobro ? " También se quita el pago de la cuenta por cobrar." : ""))) return;
  try { if (I.cobro) { const c = S.cobros.find(x => x.id === I.cobro); if (c) await store.save("cobros", Object.assign({}, c, {pagos:(c.pagos || []).filter(p => p.mov !== I.id)})); }
    await store.del("movs", I.id); closeSheet("sh-ingreso"); toast("Ingreso borrado."); I = null; } catch (e) { $("i-err").textContent = "No se pudo borrar."; } });

// ahorro / retiro
let A = null;
function openAhorro(x, metaId, catId) {
  A = x || null;
  const tipo = x ? x.tipo : "ahorro";
  $("a-title").textContent = x ? "Editar ahorro" : "Ahorro";
  setSeg("a-tipo", tipo); $("a-monto").value = x ? mVal(x.monto) : "";
  aCatChips(x ? (x.meta === FONDO ? "__fondo" : x.ahCat || "") : (catId || (metaId === FONDO ? "__fondo" : "")));
  $("a-newcat").classList.add("hide"); $("a-newcat-n").value = "";
  $("a-bol").innerHTML = bolChips(x ? x.bolsillo : C.ult.bolsillo);
  $("a-bol-l").textContent = tipo === "retiro" ? "Al bolsillo" : "Desde el bolsillo";
  $("a-met-l").textContent = tipo === "retiro" ? "¿A dónde llegó?" : "¿De dónde sale?"; setSeg("a-met", x && x.metodo === "Efectivo" ? "Efectivo" : "Transferencia");
  $("a-fecha").value = x ? x.fecha : today(); $("a-conc").value = x ? x.concepto || "" : ""; $("a-opts").open = false;
  $("a-del").classList.toggle("hide", !x); $("a-err").textContent = ""; aQuienUI();
  openSheet("sh-ahorro", x ? null : "a-monto");
}
function aQuienUI() { const c = ahcById(chipVal("a-cat")), cs = compas(c), show = !A && cs.length && segVal("a-tipo") !== "retiro";
  $("a-quien-w").classList.toggle("hide", !show); if (show) $("a-quien").innerHTML = chipsHTML([["", "Yo", "#4F46E5"]].concat(cs.map(n => [n, n, "#94A3B8"])), "", true); }
$("a-tipo").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; setSeg("a-tipo", b.dataset.v); $("a-met-l").textContent = b.dataset.v === "retiro" ? "¿A dónde llegó?" : "¿De dónde sale?"; $("a-bol-l").textContent = b.dataset.v === "retiro" ? "Al bolsillo" : "Desde el bolsillo"; aQuienUI(); });
chipPick("a-quien");
chipPick("a-bol"); $("a-met").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("a-met", b.dataset.v); });
function aCatChips(sel) { const list = [["__fondo", "Fondo", "#00C3D0"]].concat(ahcAbiertas().map(c => [c.id, c.nombre, c.color])); if (sel && sel !== "__fondo" && !ahcAbiertas().some(c => c.id === sel) && ahcById(sel)) list.push([sel, ahcName(sel), ahcColor(sel)]);
  $("a-cat").innerHTML = chipsHTML(list, sel, true) + `<button type="button" class="ico chip-t sm add" id="a-cat-add" aria-label="Nueva opción" title="Nueva opción">${MAS}</button>`; }
$("a-cat").addEventListener("click", e => { if (e.target.closest("#a-cat-add")) { $("a-newcat").classList.remove("hide"); $("a-newcat-n").focus(); return; }
  const b = e.target.closest("[data-v]"); if (!b) return; $("a-cat").querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); aQuienUI(); });
function addAhCat() { const n = $("a-newcat-n").value.trim(); if (!n) return; const ex = C.ahCats.find(c => norm(c.nombre) === norm(n));
  const id = ex ? ex.id : rid("h"); if (!ex) { C.ahCats = C.ahCats.concat({id, nombre:n, color:PALETA[C.ahCats.length % PALETA.length]}); saveConfig(); }
  aCatChips(id); $("a-newcat").classList.add("hide"); $("a-newcat-n").value = ""; aQuienUI(); }
$("a-newcat-ok").addEventListener("click", addAhCat);
$("a-newcat-n").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addAhCat(); } });
$("a-save").addEventListener("click", async () => { const err = $("a-err"), monto = N($("a-monto").value), cat = chipVal("a-cat"); if (!(monto > 0)) { err.textContent = "Escribe cuánto."; return; }
  if (!cat) { err.textContent = "Toca para qué es: el fondo o una categoría."; return; } if (!ready("a-err")) return;
  const quien = !$("a-quien-w").classList.contains("hide") ? chipVal("a-quien") : "";
  if (quien) { const c = ahcById(cat); C.ahCats = C.ahCats.map(x => x.id !== cat ? x : Object.assign({}, x, {aportes:(x.aportes || []).concat({id:rid("p"), quien, monto, fecha:$("a-fecha").value || today()})})); saveConfig(); closeSheet("sh-ahorro"); toast(`Aporte de ${quien} guardado en ${c.nombre}.`); return; }
  const o = Object.assign({}, A || {}, {id:A ? A.id : rid("a"), tipo:segVal("a-tipo") || "ahorro", monto, meta:cat === "__fondo" ? FONDO : "", ahCat:cat === "__fondo" ? "" : cat, bolsillo:chipVal("a-bol") || "Personal", metodo:segVal("a-met") || "Transferencia", fecha:$("a-fecha").value || today(), concepto:$("a-conc").value.trim(), creado:A ? A.creado || Date.now() : Date.now()});
  if (o.tipo === "retiro" && o.meta === FONDO && !o.concepto) { err.textContent = "Para sacar del fondo escribe la razón en la nota (Bolsillo y fecha)."; $("a-opts").open = true; return; }
  try { await store.save("movs", o); closeSheet("sh-ahorro"); toast(o.tipo === "retiro" ? "Retiro guardado." : "Ahorro guardado."); A = null; } catch (e) { err.textContent = "No se pudo guardar."; } });
$("a-del").addEventListener("click", async () => { if (!A || !await ask("¿Borrar este movimiento de ahorro?")) return; try { await store.del("movs", A.id); closeSheet("sh-ahorro"); A = null; } catch (e) {} });

// compra deseada
let W = null, W_img = "";
function imgPrev() { const ini = ($("w-nom").value || (W && W.nombre) || "?").trim().charAt(0).toUpperCase() || "?";
  $("w-img-prev").innerHTML = W_img ? `<img src="${esc(W_img)}" alt="Foto de la idea">` : `<div class="fc-ph"><span>${esc(ini)}</span></div>`; $("w-img-del").classList.toggle("hide", !W_img); }
function shrinkImage(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej;
  fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
    const go = (max, q) => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); return cv.toDataURL("image/jpeg", q); };
    let out = go(640, .74); if (out.length > 160000) out = go(480, .66); if (out.length > 160000) out = go(360, .6); res(out); }; im.src = fr.result; };
  fr.readAsDataURL(file); }); }
function priHint() { $("w-pri-h").textContent = segVal("w-pri") === "Necesito" ? "Algo que de verdad te hace falta." : "Algo que te gustaría tener."; }
function openCompra(a) {
  W = a || null; W_img = a ? a.img || "" : ""; imgPrev();
  $("w-title").textContent = a ? "Editar idea de compra" : "Nueva idea de compra";
  $("w-nom").value = a ? a.nombre : ""; $("w-precio").value = a ? mVal(a.precio) : "";
  $("w-sec").innerHTML = chipsHTML(C.secciones.map(s => [s.id, s.nombre, s.color]), a ? a.seccion : "");
  setSeg("w-pri", a ? prio(a) : "Quiero"); priHint(); setSeg("w-plazo", a ? a.plazo || "mediano" : "mediano");
  $("w-para").value = a ? a.para || "" : ""; wParaUI();
  $("w-para-dl").innerHTML = [...new Set(S.antojos.map(x => (x.para || "").trim()).filter(Boolean))].map(v => `<option value="${esc(v)}"></option>`).join("");
  $("w-fecha").value = a ? a.fechaDeseada || "" : ""; $("w-link").value = a ? a.enlace || "" : ""; $("w-nota").value = a ? a.nota || "" : "";
  $("w-more").open = !!(a && (a.fechaDeseada || a.nota));
  $("w-del").classList.toggle("hide", !a); $("w-err").textContent = "";
  openSheet("sh-compra", a ? null : "w-nom");
}
const wParaUI = () => { const r = chipVal("w-sec") === "regalos" || !!$("w-para").value.trim(); $("w-para-f").classList.toggle("hide", !r);
  $("w-nom").previousElementSibling.textContent = chipVal("w-sec") === "regalos" ? "¿Qué quieres regalar?" : "¿Qué quieres comprar?"; };
chipPick("w-sec", wParaUI);
$("w-img-file").addEventListener("change", async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  if (!/^image\//.test(f.type)) { $("w-err").textContent = "Ese archivo no es una imagen."; return; }
  $("w-img-h").textContent = "Preparando la foto…"; try { W_img = await shrinkImage(f); imgPrev(); $("w-img-h").textContent = "Foto lista. Se guarda al tocar Guardar."; } catch (er) { $("w-img-h").textContent = "No se pudo leer esa imagen. Prueba con otra."; } });
$("w-img-del").addEventListener("click", () => { W_img = ""; imgPrev(); });
$("w-nom").addEventListener("input", () => { if (!W_img) imgPrev(); });
$("w-pri").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; setSeg("w-pri", b.dataset.v); priHint(); });
$("w-plazo").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("w-plazo", b.dataset.v); });
$("w-save").addEventListener("click", async () => { const err = $("w-err"), nom = $("w-nom").value.trim(), sec = chipVal("w-sec");
  if (!nom) { err.textContent = "Escribe qué quieres comprar."; return; } if (!sec) { err.textContent = "Toca una sección."; return; } if (!ready("w-err")) return;
  const pri = segVal("w-pri") || "Quiero";
  const o = Object.assign({}, W || {}, {id:W ? W.id : rid("w"), nombre:nom, seccion:sec, para:$("w-para").value.trim(), precio:N($("w-precio").value), prioridad:pri, plazo:segVal("w-plazo") || "mediano", fechaDeseada:$("w-fecha").value, enlace:$("w-link").value.trim(), nota:$("w-nota").value.trim(),
    img:W_img || "", estado:W ? W.estado || "pendiente" : "pendiente", creado:W ? W.creado || Date.now() : Date.now()});
  try { await store.save("antojos", o); closeSheet("sh-compra"); toast(W ? "Compra actualizada." : "Idea anotada en tu lista."); W = null; } catch (e) { err.textContent = "No se pudo guardar."; } });
$("w-del").addEventListener("click", async () => { if (!W || !await ask("¿Borrar esta compra de la lista? Si ya no la quieres, mejor usa “Ya no la quiero” para sumar lo que te ahorras.")) return; try { await store.del("antojos", W.id); closeSheet("sh-compra"); W = null; } catch (e) {} });

// lo compré
let CP = null;
const cOpts = () => optsSummary("c-opts-s", [chipVal("c-bol"), chipVal("c-met"), fechaTxt($("c-fecha").value)]);
function openCompre(a) {
  const hc = compCat(a), meta = hc && !hc.cerrada ? hc : null, ah = meta ? Math.max(0, ahorroPorCat()[meta.id] || 0) : 0; CP = a;
  $("c-title").textContent = "Compré: " + a.nombre;
  $("c-h").textContent = `Estimado: ${money(N(a.precio))}`;
  $("c-precio").value = mVal(a.precio); $("c-bol").innerHTML = bolChips(C.ult.bolsillo); $("c-met").innerHTML = metChips(C.ult.metodo); $("c-fecha").value = today(); $("c-opts").open = false; cOpts();
  $("c-ah-w").classList.toggle("hide", !(ah > 0)); $("c-ah").checked = ah > 0; $("c-ah-t").textContent = `La pagué con lo ahorrado para esto (${money(ah)})`;
  CP._meta = meta; CP._ah = ah; $("c-err").textContent = ""; compraPrev();
  openSheet("sh-compre");
}
function compraPrev() { if (!CP) return; const p = N($("c-precio").value), ah = CP._ah || 0, use = $("c-ah").checked && ah > 0;
  const d = p - N(CP.precio);
  let t = d ? `Confirmas el pago a ${money(p)}: ${money(Math.abs(d))} ${d > 0 ? "más" : "menos"} que el precio estimado de ${money(N(CP.precio))}.` : `Confirmas el pago a ${money(p)}, igual al precio estimado.`;
  if (CP._meta && ah > 0) t += use ? ` Se saca ${money(ah)} de lo ahorrado para esto y la categoría se cierra. ${money(Math.min(p, ah))} no cuentan contra tu presupuesto${p > ah ? `; los otros ${money(p - ah)} sí` : ""}.` : ` Lo ahorrado (${money(ah)}) se queda en “${CP._meta.nombre}”.`;
  $("c-prev").textContent = t; }
$("sh-compre").addEventListener("input", compraPrev); $("c-ah").addEventListener("change", compraPrev);
chipPick("c-bol", cOpts); chipPick("c-met", cOpts); $("c-fecha").addEventListener("change", cOpts);
$("c-save").addEventListener("click", async () => { if (!CP || !ready("c-err")) return; const p = N($("c-precio").value); if (!(p > 0)) { $("c-err").textContent = "Escribe cuánto te costó."; return; }
  const a = CP, meta = a._meta, ah = a._ah || 0, use = $("c-ah").checked && ah > 0, f = $("c-fecha").value || today(), bol = chipVal("c-bol") || "Personal", met = chipVal("c-met") || "Efectivo";
  const b = $("c-save"); b.disabled = true;
  try {
    const g = {id:rid("g"), tipo:"gasto", monto:p, cat:"compras", concepto:secName(a.seccion) + " · " + a.nombre, bolsillo:bol, metodo:met, fecha:f, antojo:a.id, creado:Date.now()};
    if (use) g.deAhorro = Math.min(p, ah);
    await store.save("movs", g);
    if (meta && use) { await store.save("movs", {id:rid("r"), tipo:"retiro", monto:ah, ahCat:meta.id, meta:"", bolsillo:bol, metodo:met, fecha:f, concepto:"Compra: " + a.nombre, antojo:a.id, creado:Date.now()});
      C.ahCats = C.ahCats.map(x => x.id !== meta.id ? x : Object.assign({}, x, {cerrada:true, cerradaEl:f})); saveConfig(); }
    const {_meta, _ah, ...clean} = a;
    await store.save("antojos", Object.assign(clean, {estado:"comprado", precioReal:p, fechaCompra:f, conAhorro:!!use, gasto:g.id}));
    setUlt(bol, met); closeSheet("sh-compre"); toast(`Compra registrada: pagaste ${money(p)}${p !== N(a.precio) ? ` (estimado ${money(N(a.precio))})` : ""}.`); CP = null;
  } catch (e) { $("c-err").textContent = "No se pudo registrar todo. Revisa la lista de gastos."; } finally { b.disabled = false; } });

// meta
let MT = null, MTfromComp = null;
function diaOptions(freq, sel) {
  if (freq === "semanal") return [1,2,3,4,5,6,0].map(d => `<option value="${d}"${+sel === d ? " selected" : ""}>${cap(DIASL[d])}</option>`).join("");
  if (freq === "quincenal") return Array.from({length:15}, (_, i) => i + 1).map(d => `<option value="${d}"${+sel === d ? " selected" : ""}>Días ${d} y ${d + 15 > 28 ? "fin de mes" : d + 15}</option>`).join("");
  return Array.from({length:31}, (_, i) => i + 1).map(d => `<option value="${d}"${+sel === d ? " selected" : ""}>Día ${d}${d > 28 ? " (o el último)" : ""}</option>`).join("");
}
function setFreqUI(freq, dia) { setSeg("mt-freq", freq || "");
  $("mt-prog-w").classList.toggle("hide", !freq);
  if (freq) { const def = freq === "semanal" ? parse(today()).getDay() : freq === "quincenal" ? 15 : 30;
    $("mt-dia").innerHTML = diaOptions(freq, dia != null && dia !== "" ? dia : def); $("mt-dia-l").textContent = freq === "semanal" ? "Qué día" : "Día"; } }
function openMeta(m, fromComp) {
  MT = m || null; MTfromComp = fromComp || null;
  const isF = m && m.id === FONDO;
  $("mt-title").textContent = isF ? "Fondo de emergencia" : m ? "Editar meta" : fromComp ? "Ahorrar para: " + fromComp.nombre : "Nueva meta";
  $("mt-normal").classList.toggle("hide", !!isF); $("mt-fondo").classList.toggle("hide", !isF);
  if (isF) { setSeg("mt-meses", String(C.fondo.meses || 3)); fondoHint(); }
  $("mt-nom").value = m ? m.nombre : fromComp ? fromComp.nombre : "";
  $("mt-obj").value = m && !isF ? mVal(m.objetivo) : fromComp ? mVal(fromComp.precio) : "";
  $("mt-fecha").value = m ? m.fecha || "" : fromComp ? fromComp.fechaDeseada || "" : "";
  $("mt-ini").value = m ? mVal(m.ini) : "";
  const p = m && m.prog ? m.prog : null;
  setFreqUI(p ? p.freq : (m ? "" : "mensual"), p ? p.dia : null);
  $("mt-monto").value = p ? mVal(p.monto) : "";
  $("mt-close").classList.toggle("hide", !m || isF); $("mt-del").classList.toggle("hide", !m || isF); $("mt-err").textContent = "";
  metaCalc(); openSheet("sh-meta");
}
function fondoHint() { const b = basicosProm(), k = +segVal("mt-meses") || 3; $("mt-fondo-h").textContent = b.v ? `Tus gastos básicos al mes: ${money(b.v)} (${b.src}). Objetivo: ${money(b.v * k)}.` : `Aún no se puede calcular: ${b.src}.`; }
$("mt-meses").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; setSeg("mt-meses", b.dataset.v); fondoHint(); metaCalc(); });
$("mt-freq").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; setFreqUI(b.dataset.v, null); metaCalc(); });
$("sh-meta").addEventListener("input", metaCalc); $("mt-dia").addEventListener("change", metaCalc); $("mt-fecha").addEventListener("change", metaCalc);
function draftMeta() { const isF = MT && MT.id === FONDO, freq = segVal("mt-freq");
  const obj = isF ? Math.round(basicosProm().v * (+segVal("mt-meses") || 3)) : N($("mt-obj").value);
  const prog = freq ? {freq, dia:+$("mt-dia").value, monto:N($("mt-monto").value), desde:MT && MT.prog && MT.prog.freq === freq && +MT.prog.dia === +$("mt-dia").value ? MT.prog.desde || today() : today()} : null;
  return {isF, obj, fecha:$("mt-fecha").value, ini:N($("mt-ini").value), prog}; }
function periodosHasta(d) { return occs(Object.assign({}, d.prog || {freq:"mensual", dia:parse(today()).getDate()}, {monto:1, desde:today()}), today(), d.fecha).filter(x => !(MT && progHecho(MT.id, x))).length; }
function metaCalc() {
  const d = draftMeta(), el = $("mt-calc");
  const ah = MT ? ahorradoDe(Object.assign({}, MT, {ini:d.ini})) : d.ini, falta = Math.max(0, d.obj - ah);
  if (!d.obj) { el.className = "preview info"; el.textContent = d.isF ? "Pon presupuesto a tus gastos básicos para calcular el objetivo." : "Pon cuánto necesitas para calcular cuánto apartar."; return; }
  if (!falta) { el.className = "preview"; el.textContent = "Ya tienes el objetivo completo."; return; }
  if (!d.fecha) { el.className = "preview info"; el.innerHTML = `Te faltan <b>${money(falta)}</b>. Ponle fecha para calcular cuánto apartar.` + (d.prog && d.prog.monto ? ` Con ${money(d.prog.monto)} ${FREQL[d.prog.freq]} llegas en ${Math.ceil(falta / d.prog.monto)} veces.` : ""); return; }
  if (d.fecha <= today()) { el.className = "preview warn"; el.textContent = "Esa fecha ya pasó. Elige una fecha futura."; return; }
  const n = periodosHasta(d), fq = d.prog ? d.prog.freq : "mensual";
  if (!n) { el.className = "preview warn"; el.textContent = `Antes del ${fDL(d.fecha)} no cae ningún día de ahorro. Cambia el día o la fecha.`; return; }
  const nec = Math.ceil(falta / n), ok = d.prog && d.prog.monto >= nec;
  el.className = "preview " + (d.prog && d.prog.monto ? (ok ? "" : "warn") : "info");
  el.innerHTML = `Para tener <b>${money(d.obj)}</b> el ${esc(fDL(d.fecha))} aparta <span class="big" style="display:block">${money(nec)} ${FREQP[fq]}</span>${n} ${pl(n,"vez","veces")} · te faltan ${money(falta)}.` +
    (d.prog && d.prog.monto ? (ok ? " Lo que programaste alcanza." : ` Lo que programaste (${money(d.prog.monto)}) no alcanza.`) : "") +
    (d.prog && !ok ? ` <button type="button" class="btn small" id="mt-usar" style="margin-top:8px;display:block">Usar ${money(nec)}</button>` : "");
}
$("mt-calc").addEventListener("click", e => { if (e.target.id !== "mt-usar") return; const d = draftMeta(); const ah = MT ? ahorradoDe(Object.assign({}, MT, {ini:d.ini})) : d.ini;
  const n = periodosHasta(d); if (n) { $("mt-monto").value = fmtN(Math.ceil(Math.max(0, d.obj - ah) / n)); metaCalc(); } });
$("mt-save").addEventListener("click", async () => { const err = $("mt-err"), d = draftMeta();
  if (d.prog && !(d.prog.monto > 0)) { const ah0 = MT ? ahorradoDe(Object.assign({}, MT, {ini:d.ini})) : d.ini, n0 = d.fecha && d.fecha > today() ? periodosHasta(d) : 0;
    if (n0 && d.obj > ah0) { d.prog.monto = Math.ceil((d.obj - ah0) / n0); $("mt-monto").value = fmtN(d.prog.monto); }
    else { err.textContent = "Pon cuánto vas a apartar cada vez, o elige “No”."; return; } }
  if (d.isF) { const f = Object.assign({}, C.fondo, {meses:+segVal("mt-meses") || 3, fecha:d.fecha, ini:d.ini, prog:d.prog});
    if (d.prog && (!C.fondo.prog || C.fondo.prog.desde !== d.prog.desde)) f.iniProg = ahorradoDe(Object.assign({}, fondoMeta(), {ini:d.ini}));
    C.fondo = f; saveConfig(); closeSheet("sh-meta"); toast("Fondo de emergencia actualizado."); return; }
  const nom = $("mt-nom").value.trim(); if (!nom) { err.textContent = "Ponle nombre a la meta."; return; } if (!(d.obj > 0)) { err.textContent = "Pon cuánto necesitas."; return; } if (!ready("mt-err")) return;
  const o = Object.assign({}, MT || {}, {id:MT ? MT.id : rid("m"), nombre:nom, objetivo:d.obj, fecha:d.fecha, ini:d.ini, prog:d.prog, creado:MT ? MT.creado || Date.now() : Date.now()});
  if (d.prog && (!MT || !MT.prog || MT.prog.desde !== d.prog.desde)) o.iniProg = MT ? ahorradoDe(Object.assign({}, MT, {ini:d.ini})) : d.ini;
  if (MTfromComp) { o.antojo = MTfromComp.id; o.color = secColor(MTfromComp.seccion); }
  try { await store.save("metas", o);
    if (MTfromComp) await store.save("antojos", Object.assign({}, MTfromComp, {meta:o.id}));
    closeSheet("sh-meta"); toast(MTfromComp ? "Meta creada para esta compra." : "Meta guardada."); MT = null; MTfromComp = null; } catch (e) { err.textContent = "No se pudo guardar."; } });
$("mt-close").addEventListener("click", async () => { if (!MT || !await ask("¿Cerrar esta meta? Lo ahorrado sigue contando en tu ahorro.")) return;
  try { await store.save("metas", Object.assign({}, MT, {cerrada:true, cerradaEl:today(), motivo:"Cerrada a mano"})); closeSheet("sh-meta"); MT = null; } catch (e) {} });
async function borrarMeta(m) { if (!m || !store) return false; const n = S.movs.filter(x => x.meta === m.id).length;
  if (!await ask(n ? `“${m.nombre}” tiene ${n} ahorros registrados. Se borra la meta y esa plata queda como ahorro general. ¿Seguir?` : `¿Borrar la meta “${m.nombre}”?`)) return false;
  try { for (const x of S.movs.filter(x => x.meta === m.id)) await store.save("movs", Object.assign({}, x, {meta:""}));
    for (const a of S.antojos.filter(a => a.meta === m.id)) await store.save("antojos", Object.assign({}, a, {meta:""}));
    await store.del("metas", m.id); toast("Meta borrada."); return true; } catch (e) { toast("No se pudo borrar."); return false; } }
$("mt-del").addEventListener("click", async () => { if (await borrarMeta(MT)) { closeSheet("sh-meta"); MT = null; } });

// pago mensual
let FJ = null;
// cuotas: cualquier tipo puede ser a cuotas; Crédito viene en "Sí"
function fjCuotasUI() { $("fj-cuotas-w").classList.toggle("hide", segVal("fj-acuotas") !== "si"); }
function fjTipoUI(t, keep) { if (!keep) setSeg("fj-acuotas", tipoFijo({tipo:t})[3] ? "si" : "no"); fjCuotasUI(); }
$("fj-acuotas").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; setSeg("fj-acuotas", b.dataset.v); fjCuotasUI(); if (b.dataset.v === "si" && !$("fj-cuotas").value) $("fj-cuotas").focus(); });
function openFijo(f) { FJ = f || null; $("fj-title").textContent = f ? "Editar pago mensual" : "Nuevo pago mensual";
  const tipo = f ? f.tipo || "Otro" : tiposAll()[0][0];
  $("fj-tnew").classList.add("hide"); $("fj-tn").value = ""; $("fj-tn-err").textContent = ""; fjTiposChips(tipo);
  if (f) { setSeg("fj-acuotas", N(f.cuotas) > 0 ? "si" : "no"); fjCuotasUI(); } else fjTipoUI(tipo);
  $("fj-nom").value = f ? f.nombre : ""; $("fj-monto").value = f ? mVal(f.monto) : "";
  $("fj-dia").innerHTML = Array.from({length:31}, (_, i) => i + 1).map(d => `<option value="${d}"${(f ? N(f.dia) : parse(today()).getDate()) === d ? " selected" : ""}>${d}</option>`).join("");
  $("fj-cuotas").value = f && N(f.cuotas) ? N(f.cuotas) : ""; $("fj-prev").value = f && N(f.cuotasPrev) ? N(f.cuotasPrev) : "";
  $("fj-del").classList.toggle("hide", !f); $("fj-err").textContent = ""; openSheet("sh-fijo", f ? null : "fj-nom"); }
function fjTiposChips(sel) {
  const ts = tiposAll(); if (sel && !ts.some(t => t[0] === sel)) ts.push([sel, "otros", "#8E8E93"]);
  $("fj-tipo").innerHTML = chipsHTML(ts.map(([t, , c]) => [t, t, c]), sel, true) + `<button type="button" class="ico chip-t chip-add sm" id="fj-tn-open" aria-label="Nuevo tipo" title="Nuevo tipo">${MAS}</button>`;
  const ex = C.tipos || [];
  $("fj-tn-list").innerHTML = ex.length ? `<span class="lb" style="margin-top:4px">Editar tipos</span>` + ex.map((x, i) => `<div class="fn-row"><i style="background:${esc(x.color)}"></i><input class="inp sm" data-tnren="${i}" value="${esc(x.nombre)}" aria-label="Nombre del tipo" maxlength="30"><button type="button" class="x-btn" data-tndel="${i}" aria-label="Borrar ${esc(x.nombre)}">×</button></div>`).join("") : "";
}
$("fj-tipo").addEventListener("click", e => { if (!e.target.closest("#fj-tn-open")) return; const h = $("fj-tnew").classList.toggle("hide"); if (!h) $("fj-tn").focus(); });
const tnExists = (n, skip) => tiposAll().some(t => t[0].toLowerCase() === n.toLowerCase() && t[0] !== skip);
$("fj-tn-add").addEventListener("click", () => { const n = $("fj-tn").value.trim().replace(/\s+/g, " "), err = $("fj-tn-err");
  if (!n) { err.textContent = "Escribe el nombre."; $("fj-tn").focus(); return; }
  if (tnExists(n)) { err.textContent = "Ese tipo ya existe."; return; }
  const ex = C.tipos || [];
  C.tipos = ex.concat({nombre:n, color:FX_COL[(ex.length + 3) % FX_COL.length], cat:"otros", cuotas:false}); saveConfig();
  $("fj-tn").value = ""; err.textContent = ""; $("fj-tnew").classList.add("hide"); fjTiposChips(n); fjTipoUI(n); toast(`Tipo "${n}" agregado.`); });
$("fj-tn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("fj-tn-add").click(); } });
$("fj-tn-list").addEventListener("change", e => { const inp = e.target.closest("[data-tnren]"); if (!inp) return; const i = +inp.dataset.tnren, ex = C.tipos || [], old = ex[i] && ex[i].nombre, n = inp.value.trim().replace(/\s+/g, " ");
  if (!old) return; if (!n || n === old) { inp.value = old; return; }
  if (tnExists(n, old)) { $("fj-tn-err").textContent = "Ese tipo ya existe."; inp.value = old; return; }
  C.tipos = ex.map((x, k) => k === i ? Object.assign({}, x, {nombre:n}) : x);
  S.fijos.filter(f => f.tipo === old).forEach(f => store.save("fijos", Object.assign({}, f, {tipo:n})).catch(() => {}));
  const sel = chipVal("fj-tipo"); saveConfig(); fjTiposChips(sel === old ? n : sel); $("fj-tn-err").textContent = ""; toast("Nombre actualizado."); });
$("fj-tn-list").addEventListener("click", async e => { const b = e.target.closest("[data-tndel]"); if (!b) return; const i = +b.dataset.tndel, ex = C.tipos || [], t = ex[i]; if (!t) return;
  const n = S.fijos.filter(f => f.tipo === t.nombre).length;
  if (!await ask(`¿Borrar el tipo "${t.nombre}"?` + (n ? ` ${n === 1 ? "Tu pago mensual con ese tipo pasa" : `Tus ${n} pagos mensuales con ese tipo pasan`} a "Otro".` : ""))) return;
  S.fijos.filter(f => f.tipo === t.nombre).forEach(f => store.save("fijos", Object.assign({}, f, {tipo:"Otro"})).catch(() => {}));
  const sel = chipVal("fj-tipo"); C.tipos = ex.filter((_, k) => k !== i); saveConfig(); fjTiposChips(sel === t.nombre ? "Otro" : sel); toast("Tipo borrado."); });
chipPick("fj-tipo", t => fjTipoUI(t));
$("fj-save").addEventListener("click", async () => { const nom = $("fj-nom").value.trim(), monto = N($("fj-monto").value), tipo = chipVal("fj-tipo") || "Otro";
  if (!nom || !(monto > 0)) { $("fj-err").textContent = "Pon nombre y valor."; return; } if (!ready("fj-err")) return;
  if (segVal("fj-acuotas") === "si") { const tc = N($("fj-cuotas").value), pv = N($("fj-prev").value);
    if (!(tc >= 1)) { $("fj-err").textContent = "Escribe cuántas cuotas son en total."; $("fj-cuotas").focus(); return; }
    if (pv > tc) { $("fj-err").textContent = "Las cuotas ya pagadas no pueden ser más que el total."; return; } }
  try { await store.save("fijos", Object.assign({}, FJ || {}, {id:FJ ? FJ.id : rid("f"), nombre:nom, tipo, monto, dia:+$("fj-dia").value, cat:catById(tipoFijo({tipo}) [1]) ? tipoFijo({tipo})[1] : "otros",
    cuotas:segVal("fj-acuotas") === "si" ? N($("fj-cuotas").value) : 0, cuotasPrev:segVal("fj-acuotas") === "si" ? N($("fj-prev").value) : 0, creado:FJ ? FJ.creado || Date.now() : Date.now()})); closeSheet("sh-fijo"); toast("Pago mensual guardado."); FJ = null; } catch (e) { $("fj-err").textContent = "No se pudo guardar."; } });
$("fj-del").addEventListener("click", async () => { if (!FJ || !await ask("¿Borrar este pago mensual? Los gastos ya registrados se quedan.")) return; try { await store.del("fijos", FJ.id); closeSheet("sh-fijo"); FJ = null; } catch (e) {} });
async function pagarFijo(id, m, on) { const f = S.fijos.find(x => x.id === id); if (!f || !store) return; const ex = fijoPagado(f, m);
  try { if (on && !ex) { await store.save("movs", {id:rid("g"), tipo:"gasto", monto:N(f.monto), cat:f.cat, concepto:f.nombre, bolsillo:C.ult.bolsillo, metodo:C.ult.metodo, fecha:m === curM() ? today() : (fijoFecha(f, m) < today() ? today() : fijoFecha(f, m)), fijo:f.id, fijoMes:m, creado:Date.now()}); toast(`${f.nombre}: pagado.`); }
    if (!on && ex) { await store.del("movs", ex.id); toast(`${f.nombre}: desmarcado.`); } } catch (e) { toast("No se pudo guardar."); } }

// cuentas por cobrar
let CB = null, MP = null;
function openCobro(c) { CB = c || null; $("cb-title").textContent = c ? "Editar cuenta por cobrar" : "Alguien me debe";
  $("cb-per").value = c ? c.persona : ""; $("cb-monto").value = c ? mVal(c.monto) : ""; $("cb-conc").value = c ? c.concepto || "" : ""; $("cb-fecha").value = c ? c.fechaEsperada || "" : "";
  $("cb-dl").innerHTML = [...new Set(S.cobros.map(x => x.persona))].map(p => `<option value="${esc(p)}"></option>`).join("");
  cbPagosUI(); $("cb-del").classList.toggle("hide", !c); $("cb-err").textContent = ""; openSheet("sh-cobro", c ? null : "cb-per"); }
function cbPagosUI() { const ps = CB ? CB.pagos || [] : [];
  $("cb-pagos-w").classList.toggle("hide", !ps.length);
  $("cb-pagos").innerHTML = ps.map((p, i) => `<div class="todo"><span><span class="t">${money(N(p.monto))}</span><span class="m" style="display:block">${p.fecha ? esc(fDL(p.fecha)) : ""}${p.mov ? " · sumado a ingresos" : ""}</span></span><button class="btn small danger" type="button" data-delpago="${i}">Borrar</button></div>`).join(""); }
$("cb-pagos").addEventListener("click", async e => { const b = e.target.closest("[data-delpago]"); if (!b || !CB || !store) return; const i = +b.dataset.delpago, p = (CB.pagos || [])[i]; if (!p) return;
  if (!await ask(`¿Borrar este pago de ${money(N(p.monto))}?${p.mov ? " También se quita de tus ingresos." : ""}`)) return;
  try { const pagos = (CB.pagos || []).filter((_, k) => k !== i); CB = Object.assign({}, CB, {pagos}); await store.save("cobros", CB);
    if (p.mov && S.movs.some(x => x.id === p.mov)) await store.del("movs", p.mov); cbPagosUI(); toast("Pago borrado."); } catch (er) { toast("No se pudo borrar."); } });
$("cb-save").addEventListener("click", async () => { const per = $("cb-per").value.trim(), monto = N($("cb-monto").value);
  if (!per || !(monto > 0)) { $("cb-err").textContent = "Pon quién y cuánto."; return; } if (!ready("cb-err")) return;
  try { await store.save("cobros", Object.assign({}, CB || {}, {id:CB ? CB.id : rid("c"), persona:per, monto, concepto:$("cb-conc").value.trim(), fechaEsperada:$("cb-fecha").value, fecha:CB ? CB.fecha || today() : today(), pagos:CB ? CB.pagos || [] : [], creado:CB ? CB.creado || Date.now() : Date.now()}));
    closeSheet("sh-cobro"); toast("Guardado."); CB = null; } catch (e) { $("cb-err").textContent = "No se pudo guardar."; } });
$("cb-del").addEventListener("click", async () => { if (!CB || !await ask("¿Borrar esta cuenta por cobrar? Los ingresos ya registrados se quedan.")) return; try { await store.del("cobros", CB.id); closeSheet("sh-cobro"); CB = null; } catch (e) {} });
function openMePago(c) { MP = c; const s = cobroSaldo(c);
  $("mp-title").textContent = `${c.persona} me pagó`; $("mp-h").textContent = `Te debe ${money(s)}${c.concepto ? " por " + c.concepto : ""}. Si te pagó una parte, cambia el valor.`;
  $("mp-monto").value = fmtN(s); $("mp-bol").innerHTML = bolChips("Personal"); $("mp-ing").checked = true; $("mp-err").textContent = ""; openSheet("sh-mepago"); }
chipPick("mp-bol");
$("mp-save").addEventListener("click", async () => { if (!MP || !ready("mp-err")) return; const monto = N($("mp-monto").value); if (!(monto > 0)) { $("mp-err").textContent = "Escribe cuánto te pagó."; return; }
  const bol = chipVal("mp-bol") || "Personal", f = today(), toIng = $("mp-ing").checked;
  const b = $("mp-save"); b.disabled = true;
  try { let mov = null;
    if (toIng) { mov = {id:rid("i"), tipo:"ingreso", monto, fuente:"Cobros", bolsillo:bol, fecha:f, concepto:MP.persona + (MP.concepto ? " · " + MP.concepto : ""), cobro:MP.id, creado:Date.now()}; await store.save("movs", mov); }
    await store.save("cobros", Object.assign({}, MP, {pagos:(MP.pagos || []).concat({fecha:f, monto, mov:mov ? mov.id : ""})}));
    const rest = Math.max(0, cobroSaldo(MP) - monto);
    if (mov) { MP = null; closeSheet("sh-mepago"); toast(rest ? `Abono guardado. Aún te debe ${money(rest)}.` : "¡Pagado completo!"); }
    else { closeSheet("sh-mepago"); toast(rest ? `Abono guardado. Aún te debe ${money(rest)}.` : "¡Pagado completo!"); MP = null; }
  } catch (e) { $("mp-err").textContent = "No se pudo guardar."; } finally { b.disabled = false; } });

// ---------- eventos generales ----------
document.addEventListener("click", async e => {
  const v = e.target.closest("[data-view]"); if (v && v.closest("nav,.barra")) { showView(v.dataset.view); return; }
  if (e.target.id === "sem-add") { openIngreso(null); const b = $("i-fuente").querySelector(`[data-v="${SEMANAL}"]`); if (b) b.click(); return; }
  if (e.target.closest("[data-dcnew]")) { openDeuda(null); return; }
  if (e.target.closest("[data-fjnew]")) { openFijo(null); return; }
  const gv = e.target.closest("[data-goview]"); if (gv) { showView(gv.dataset.goview); window.scrollTo({top:0}); return; }
  const cj = e.target.closest("[data-caja]"); if (cj) { openCaja(cj.dataset.caja); return; }
  const ce = e.target.closest("[data-cajaedit]"); if (ce) { const c = S.caja.find(q => q.id === ce.dataset.cajaedit); if (c) openCaja(c.tipo, c); return; }
  const nw = e.target.closest("[data-new]"); if (nw) { const k = nw.dataset.new;
    ({gasto:() => openGasto(null), ingreso:() => openIngreso(null), compra:() => openCompra(null), ahorro:() => openAhorro(null), cobro:() => openCobro(null), fijo:() => openFijo(null), pendiente:() => openPend(null)})[k](); return; }
  if (e.target.closest("#fab")) { FAB[view][1](); return; }
  const mv = e.target.closest("[data-mov]"); if (mv) { const x = S.movs.find(m => m.id === mv.dataset.mov); if (!x) return; if (x.tipo === "gasto") openGasto(x); else if (x.tipo === "ingreso") openIngreso(x); else openAhorro(x); return; }
  const api = e.target.closest("[data-apartei]"); if (api) { const x = S.movs.find(m => m.id === api.dataset.apartei); if (!x || !store || ingMov(x)) return; api.disabled = true;
    try { if (!await apartarIng(x)) api.disabled = false; } catch (er) { api.disabled = false; } return; }
  const sbb = e.target.closest("[data-sobro]"); if (sbb) { const d = sbb.dataset.sobro, sw = sobroSemana(d); if (!store || !(sw.monto > 0) || sw.hecho) return;
    const met = await askMetodo(`Te sobraron ${money(sw.sobra)} de tu plata semanal. ¿Apartas el ${fondoPct()}% (${money(sw.monto)}) al fondo? Toca de cuál plata sale.`); if (!met) return;
    sbb.disabled = true;
    try { await store.save("movs", {id:rid("a"), tipo:"ahorro", monto:sw.monto, meta:FONDO, sobro:d, metodo:met, bolsillo:C.ult.bolsillo, fecha:today(), concepto:`Me sobró (${fondoPct()}% de ${money(sw.sobra)})`, creado:Date.now()}); toast(`${money(sw.monto)} al fondo.`); } catch (er) { sbb.disabled = false; } return; }
  const ap = e.target.closest("[data-aparte]"); if (ap) { const d = ap.dataset.aparte.split("|")[1], w = fondoSemana(d); if (!store || !(w.monto > 0) || w.hecho) return; ap.disabled = true;
    const met = await askMetodo(`Apartas ${money(w.monto)} al fondo. ¿De cuál plata?`); if (!met) { ap.disabled = false; return; }
    try { await store.save("movs", {id:rid("a"), tipo:"ahorro", monto:w.monto, meta:FONDO, prog:d, metodo:met, bolsillo:C.ult.bolsillo, fecha:today(), concepto:`Fondo semanal (${fondoPct()}% de ${money(w.ing)})`, creado:Date.now()}); toast(`${money(w.monto)} al fondo.`); } catch (er) { ap.disabled = false; } return; }
  const fo = e.target.closest("[data-fondo]"); if (fo) { if (fo.dataset.fondo === "abonar") { openAhorro(null, FONDO); $("a-title").textContent = "Abonar al fondo"; }
    else { $("fr-h").textContent = `Tienes ${money(fondoSaldo())} en el fondo.`; $("fr-monto").value = ""; $("fr-razon").value = ""; $("fr-err").textContent = ""; openSheet("sh-fret", "fr-monto"); } return; }
  const hce = e.target.closest("[data-ahcedit]"); if (hce) { openAhCat(ahcById(hce.dataset.ahcedit)); return; }
  const pk = e.target.closest("[data-pendedit]"); if (pk) { openPend(S.pendientes.find(p => p.id === pk.dataset.pendedit)); return; }
  const px = e.target.closest("[data-penddel]"); if (px) { const p = S.pendientes.find(q => q.id === px.dataset.penddel); if (p && store && await ask(`¿Borrar “${p.titulo}”?`)) { try { await store.del("pendientes", p.id); } catch (er) {} } return; }
  const dub = e.target.closest("[data-deuda]"); if (dub) { const d = S.deudas.find(x => x.id === dub.dataset.deuda); if (d) openDeuda(d); return; }
  const dpg = e.target.closest("[data-pague]"); if (dpg) { const d = S.deudas.find(x => x.id === dpg.dataset.pague); if (!d) return;
    if (!await ask(`¿Ya pagaste ${money(N(d.monto))} de "${deudaTxt(d)}"? Queda como gasto de hoy.`, "Sí, la pagué", "Cancelar")) return; dpg.disabled = true; await pagarDeuda(d); return; }
  const dnp = e.target.closest("[data-despague]"); if (dnp) { const d = S.deudas.find(x => x.id === dnp.dataset.despague); if (!d || !store) return;
    try { if (d.pagoId && S.movs.some(m => m.id === d.pagoId)) await store.del("movs", d.pagoId); const o = Object.assign({}, d); delete o.pagoId; delete o.pagadaEl; o.pagada = false; await store.save("deudas", o); toast("Volvió a pendientes y se quitó el gasto."); } catch (er) { toast("No se pudo guardar."); } return; }
  const ddl = e.target.closest("[data-deudadel]"); if (ddl) { const d = S.deudas.find(x => x.id === ddl.dataset.deudadel); if (!d || !store) return;
    if (!await ask(`¿Borrar "${deudaTxt(d)}" de la lista? El gasto que registraste al pagarla se queda.`)) return; try { await store.del("deudas", d.id); toast("Borrada."); } catch (er) { toast("No se pudo borrar."); } return; }
  const pg = e.target.closest("[data-pagar]"); if (pg) { const [id, m] = pg.dataset.pagar.split("|"); pg.disabled = true; await pagarFijo(id, m, true); return; }
  if (e.target.closest("#no-gaste")) { const t0 = today(), s = new Set(C.sinGasto || []); if (s.has(t0)) s.delete(t0); else s.add(t0);
    C.sinGasto = [...s].sort().slice(-400); saveConfig(); toast(s.has(t0) ? "Anotado: hoy no gastaste." : "Quitado."); return; }
  if (e.target.id === "go-pres") { showView("pres"); return; }
  if (e.target.closest("#g-unf")) { gCat = ""; verGI.g = "cat"; renderGastos(); return; }
  if (e.target.closest("#i-unf")) { iFu = ""; verGI.i = "cat"; renderIngresos(); return; }
  const fu = e.target.closest("[data-ifu]"); if (fu) { iFu = iFu === fu.dataset.ifu ? "" : fu.dataset.ifu; if (iFu) verGI.i = "mov"; renderIngresos(); $("i-ver").scrollIntoView({block:"nearest"}); return; }
  const gc = e.target.closest("[data-gcat]"); if (gc) { gCat = gCat === gc.dataset.gcat ? "" : gc.dataset.gcat; if (gCat) verGI.g = "mov"; renderGastos(); $("g-ver").scrollIntoView({block:"nearest"}); return; }
  const fj = e.target.closest("[data-fijo]"); if (fj) { openFijo(S.fijos.find(f => f.id === fj.dataset.fijo)); return; }
  const cb = e.target.closest("[data-cobro]"); if (cb) { openCobro(S.cobros.find(c => c.id === cb.dataset.cobro)); return; }
  const mp = e.target.closest("[data-mepago]"); if (mp) { const c = S.cobros.find(x => x.id === mp.dataset.mepago); if (c) openMePago(c); return; }
  const hc = e.target.closest("[data-ahcat]"); if (hc) { openAhorro(null, null, hc.dataset.ahcat); $("a-title").textContent = "Ahorrar en " + ahcName(hc.dataset.ahcat); return; }
  const am = e.target.closest("[data-ahmeta]"); if (am) { openAhorro(null, am.dataset.ahmeta); return; }
  const em = e.target.closest("[data-editmeta]"); if (em) { openMeta(metaById(em.dataset.editmeta)); return; }
  const ra = e.target.closest("[data-reabrir]"); if (ra) { const m = S.metas.find(x => x.id === ra.dataset.reabrir); if (m && store) { const {cerrada, cerradaEl, motivo, ...rest} = m; await store.save("metas", rest); } return; }
  const ec = e.target.closest("[data-editcomp]"); if (ec) { openCompra(S.antojos.find(a => a.id === ec.dataset.editcomp)); return; }
  const ah = e.target.closest("[data-ahorrar]"); if (ah) { const a = S.antojos.find(x => x.id === ah.dataset.ahorrar); if (!a || !store) return;
    const id = rid("h"); C.ahCats = C.ahCats.concat({id, nombre:a.nombre, color:secColor(a.seccion), objetivo:N(a.precio), fecha:a.fechaDeseada || "", antojo:a.id}); saveConfig();
    try { await store.save("antojos", Object.assign({}, a, {ahCat:id})); } catch (er) {}
    toast(`Listo: “${a.nombre}” ya está en Ahorro → ¿Para qué ahorras?`); openAhorro(null, null, id); $("a-title").textContent = "Ahorrar para " + a.nombre; return; }
  const cp = e.target.closest("[data-compre]"); if (cp) { const a = S.antojos.find(x => x.id === cp.dataset.compre); if (a) openCompre(Object.assign({}, a)); return; }
  const nq = e.target.closest("[data-noquiero]"); if (nq) { const a = S.antojos.find(x => x.id === nq.dataset.noquiero); if (!a || !store) return;
    if (!await ask(`¿Ya no quieres “${a.nombre}”? Sale de la lista y suma ${money(N(a.precio))} a lo que te ahorraste.`)) return;
    try { await store.save("antojos", Object.assign({}, a, {estado:"archivado", fechaArchivo:today()}));
      toast(`Te ahorraste ${money(N(a.precio))}.`); } catch (er) {} return; }
  const dm = e.target.closest("[data-delmeta]"); if (dm) { await borrarMeta(S.metas.find(x => x.id === dm.dataset.delmeta)); return; }
  const dc = e.target.closest("[data-delcomp]"); if (dc) { const a = S.antojos.find(x => x.id === dc.dataset.delcomp); if (!a || !store) return;
    if (!await ask(`¿Borrar “${a.nombre}” de tus ideas de compra?${a.estado === "comprado" ? " El gasto que registraste se queda; si también quieres quitarlo, usa “Deshacer compra”." : ""}`)) return;
    try { await store.del("antojos", a.id); toast("Borrada."); } catch (er) {} return; }
  const dh = e.target.closest("[data-deshacer]"); if (dh) { const a = S.antojos.find(x => x.id === dh.dataset.deshacer); if (!a || !store) return;
    if (!await ask(`¿Deshacer la compra de “${a.nombre}”? Se borra el gasto (y el retiro de ahorro, si lo hubo) y vuelve a tu lista de ideas.`)) return;
    try { for (const x of S.movs.filter(x => x.antojo === a.id)) await store.del("movs", x.id);
      if (a.ahCat && ahcById(a.ahCat) && ahcById(a.ahCat).cerrada) { C.ahCats = C.ahCats.map(x => { if (x.id !== a.ahCat) return x; const {cerrada, cerradaEl, ...r} = x; return r; }); saveConfig(); }
      const {precioReal, fechaCompra, conAhorro, gasto, ...rest} = a; await store.save("antojos", Object.assign(rest, {estado:"pendiente"})); toast("Compra deshecha."); } catch (er) { toast("No se pudo deshacer todo."); } return; }
  const rs = e.target.closest("[data-restaurar]"); if (rs) { const a = S.antojos.find(x => x.id === rs.dataset.restaurar); if (a && store) { const {fechaArchivo, ...rest} = a; await store.save("antojos", Object.assign(rest, {estado:"pendiente"})); } return; }
});
// ventana corta: un toque cambia de época y se puede deshacer
$("epoca-btn").addEventListener("click", () => {
  document.querySelectorAll("#ep-opts [data-ep]").forEach(b => { const m = b.dataset.ep, on = m === C.modo, p = C.cats.reduce((s, c) => s + N((C.pres[m] || {})[c.id]), 0);
    b.setAttribute("aria-pressed", String(on)); b.querySelector(".pr").textContent = p ? money(p) : "Sin presupuesto"; b.querySelector(".act").textContent = on ? "Época actual" : ""; });
  openSheet("sh-epoca"); });
$("ep-opts").addEventListener("click", e => { const b = e.target.closest("[data-ep]"); if (!b || !store) return; closeSheet("sh-epoca"); setModo(b.dataset.ep); });
$("sec-open").addEventListener("click", () => openSheet("sh-secs"));
$("ah-open").addEventListener("click", () => openSheet("sh-ahaj"));
$("ahcat-new").addEventListener("click", () => openAhCat(null));
$("topes-open").addEventListener("click", abrirTopes);
$("pres-bars").addEventListener("click", e => { const b = e.target.closest("[data-ptope]"); if (!b) return; abrirTopes();
  setTimeout(() => { const i = [...document.querySelectorAll("#cat-ed .tp-r")].find(r => r.dataset.cat === b.dataset.ptope); const f = i && i.querySelector("[data-k=monto]"); if (f) { f.scrollIntoView({block:"center"}); f.focus(); } }, 250); });
$("fd-dia").addEventListener("click", e => { const b = e.target.closest("[data-dia]"); if (!b) return; const d = +b.dataset.dia; if (d === fondoDia()) return;
  C.fondo = Object.assign({}, C.fondo, {dia:d}); saveConfig(); toast("Tu semana ahora cierra el " + DIAS_FULL[d] + "."); });
function fdPctPaint(v) { $("fd-pct-o").textContent = v + "%"; $("fd-pct").style.setProperty("--p", ((v - 1) / 49 * 100) + "%"); }
$("fd-pct").addEventListener("input", e => fdPctPaint(+e.target.value));
$("fd-pct").addEventListener("change", e => { const v = +e.target.value; if (v === fondoPct()) return; C.pctAhorro = v; e.target.blur(); saveConfig(); toast(`Desde ahora apartas el ${v}% de cada ingreso nuevo.`); });
$("fr-save").addEventListener("click", async () => { const m = N($("fr-monto").value), r = $("fr-razon").value.trim();
  if (!(m > 0)) { $("fr-err").textContent = "Escribe cuánto vas a sacar."; return; } if (!r) { $("fr-err").textContent = "Escribe por qué lo sacas."; return; } if (!ready("fr-err")) return;
  try { await store.save("movs", {id:rid("r"), tipo:"retiro", monto:m, meta:FONDO, ahCat:"", bolsillo:"Personal", fecha:today(), concepto:r, creado:Date.now()}); closeSheet("sh-fret"); toast(`Sacaste ${money(m)} del fondo.`); } catch (e) { $("fr-err").textContent = "No se pudo guardar."; } });
// categoría de ahorro
let HC = null;
function openAhCat(c) { HC = c || null; $("hc-title").textContent = c ? "Editar: " + c.nombre : "Nueva categoría de ahorro";
  $("hc-nom").value = c ? c.nombre : ""; $("hc-col").value = c ? c.color : PALETA[C.ahCats.length % PALETA.length]; $("hc-obj").value = c ? mVal(c.objetivo) : ""; $("hc-fecha").value = c ? c.fecha || "" : "";
  $("hc-comp").checked = !!(c && c.con); $("hc-con").value = c ? c.con || "" : ""; hcUI(); $("hc-del").classList.toggle("hide", !c); $("hc-err").textContent = ""; openSheet("sh-ahcat", c ? null : "hc-nom"); }
function hcUI() { const on = $("hc-comp").checked, ap = HC ? HC.aportes || [] : []; $("hc-con-w").classList.toggle("hide", !on); $("hc-ap-w").classList.toggle("hide", !on || !ap.length);
  $("hc-ap").innerHTML = ap.map(a => `<div class="todo"><span><span class="t">${esc(a.quien)} · ${money(N(a.monto))}</span><span class="m" style="display:block">${a.fecha ? esc(fDL(a.fecha)) : ""}</span></span><button class="btn small danger" type="button" data-apdel="${esc(a.id)}">Borrar</button></div>`).join(""); }
$("hc-comp").addEventListener("change", hcUI);
$("hc-ap").addEventListener("click", async e => { const b = e.target.closest("[data-apdel]"); if (!b || !HC || !await ask("¿Borrar este aporte?")) return;
  HC = Object.assign({}, HC, {aportes:(HC.aportes || []).filter(a => a.id !== b.dataset.apdel)}); C.ahCats = C.ahCats.map(x => x.id === HC.id ? HC : x); saveConfig(); hcUI(); });
$("hc-save").addEventListener("click", () => { const n = $("hc-nom").value.trim(); if (!n) { $("hc-err").textContent = "Escribe para qué es."; return; }
  const comp = $("hc-comp").checked, con = comp ? $("hc-con").value.trim() : ""; if (comp && !con) { $("hc-err").textContent = "Escribe con quién ahorras."; return; }
  const o = Object.assign({}, HC || {id:rid("h")}, {nombre:n, color:$("hc-col").value, objetivo:N($("hc-obj").value), fecha:$("hc-fecha").value, con});
  C.ahCats = HC ? C.ahCats.map(x => x.id === HC.id ? o : x) : C.ahCats.concat(o); saveConfig(); closeSheet("sh-ahcat"); toast(HC ? "Categoría actualizada." : "Categoría creada."); HC = null; });
$("hc-del").addEventListener("click", async () => { if (!HC) return; const id = HC.id, n = S.movs.filter(x => x.ahCat === id).length;
  if (!await ask(n ? `“${HC.nombre}” tiene ${n} movimientos. Quedarán como “Sin categoría”. ¿Borrarla?` : `¿Borrar “${HC.nombre}”?`)) return;
  C.ahCats = C.ahCats.filter(x => x.id !== id); saveConfig(); if (store) { S.movs.filter(x => x.ahCat === id).forEach(x => store.save("movs", Object.assign({}, x, {ahCat:""})).catch(() => {})); S.antojos.filter(a => a.ahCat === id).forEach(a => store.save("antojos", Object.assign({}, a, {ahCat:""})).catch(() => {})); }
  closeSheet("sh-ahcat"); HC = null; });
// pendientes
let PD = null;
$("deuda-add").addEventListener("click", () => openDeuda(null));
$("du-save").addEventListener("click", async () => { const err = $("du-err"), monto = N($("du-monto").value), ref = $("du-ref").value.trim(), quien = $("du-quien").value.trim();
  if (!(monto > 0)) { err.textContent = "Escribe el valor."; $("du-monto").focus(); return; }
  if (!quien) { err.textContent = "Escribe a quién le debes."; $("du-quien").focus(); return; }
  if (!ready("du-err")) return;
  const o = Object.assign({}, DU || {}, {id:DU ? DU.id : rid("d"), monto, quien, ref, fecha:$("du-fecha").value, creado:DU ? DU.creado || Date.now() : Date.now()});
  const b = $("du-save"); b.disabled = true;
  try { await store.save("deudas", o); if (o.pagoId) { const m = S.movs.find(x => x.id === o.pagoId); if (m && (N(m.monto) !== monto || m.concepto !== "Deuda: " + deudaTxt(o))) await store.save("movs", Object.assign({}, m, {monto, concepto:"Deuda: " + deudaTxt(o)})); }
    closeSheet("sh-deuda"); toast(DU ? "Deuda actualizada." : "Deuda guardada."); DU = null; }
  catch (e) { err.textContent = "No se pudo guardar. Inténtalo de nuevo."; } finally { b.disabled = false; } });
$("du-del").addEventListener("click", async () => { if (!DU || !await ask(`¿Borrar "${deudaTxt(DU)}"?`)) return;
  try { await store.del("deudas", DU.id); closeSheet("sh-deuda"); toast("Deuda borrada."); DU = null; } catch (e) { $("du-err").textContent = "No se pudo borrar."; } });
$("cj-save").addEventListener("click", async () => {
  const err = $("cj-err"), raw = $("cj-monto").value.trim(), monto = N(raw), aj = CJT.startsWith("ajuste");
  if (CJT.startsWith("base-")) { const k = CJT.slice(5); if (raw === "") { err.textContent = "Escribe el valor (puede ser $0)."; return; }
    C.base = Object.assign({tr:0, ef:0}, C.base || {}, {[k]:monto}); saveConfig(); closeSheet("sh-caja"); toast(`Base inicial en ${k === "ef" ? "efectivo" : "transferencia"}: ${money(monto)}.`); return; }
  if (aj ? raw === "" : !(monto > 0)) { err.textContent = aj ? "Escribe cuánto tienes de verdad (puede ser $0)." : "Escribe cuánto fue."; $("cj-monto").focus(); return; }
  if (!ready("cj-err")) return;
  const md = aj ? CJT.slice(7) : "", r = cajaSaldos(CJ ? CJ.id : null);
  if (!aj) { const from = CJT === "retirar" ? r.tr.v : r.ef.v; if (monto > Math.round(from) + 0.5) { err.textContent = `Según tus registros solo hay ${money(Math.max(0, Math.round(from)))} en ${CJT === "retirar" ? "transferencia" : "efectivo"}. Si tienes más, primero toca Ajustar.`; return; } }
  const o = Object.assign({}, CJ || {}, {id:CJ ? CJ.id : rid("k"), tipo:aj ? "ajuste" : CJT, fecha:$("cj-fecha").value || today(), nota:$("cj-nota").value.trim(), creado:CJ ? CJ.creado || Date.now() : Date.now()});
  if (aj) { o.medio = md; o.real = monto; o.monto = Math.round(monto - r[md].v); } else { o.monto = monto; delete o.medio; delete o.real; }
  const b = $("cj-save"); b.disabled = true;
  try { await store.save("caja", o); closeSheet("sh-caja");
    toast(aj ? `Listo: ${md === "ef" ? "efectivo" : "transferencia"} en ${money(monto)}.` : CJT === "retirar" ? `Retiraste ${money(monto)} a efectivo.` : `Consignaste ${money(monto)} a transferencia.`); CJ = null; }
  catch (e) { err.textContent = "No se pudo guardar. Inténtalo de nuevo."; } finally { b.disabled = false; }
});
$("cj-del").addEventListener("click", async () => {
  if (CJT.startsWith("base-")) { const k = CJT.slice(5); if (!await ask(`¿Quitar la base inicial de ${k === "ef" ? "efectivo" : "transferencia"}?`)) return;
    C.base = Object.assign({tr:0, ef:0}, C.base || {}, {[k]:0}); saveConfig(); closeSheet("sh-caja"); toast("Base quitada."); return; }
  if (!CJ || !await ask(`¿Borrar este ${(CJ_T[CJ.tipo] || "movimiento").toLowerCase()}?`)) return;
  try { await store.del("caja", CJ.id); closeSheet("sh-caja"); toast("Borrado."); CJ = null; } catch (e) { $("cj-err").textContent = "No se pudo borrar."; } });
function openPend(p) { PD = p || null; $("pd-title").textContent = p ? "Editar pendiente" : "Nuevo pendiente"; $("pd-tit").value = p ? p.titulo : ""; $("pd-desc").value = p ? p.desc || "" : ""; $("pd-del").classList.toggle("hide", !p); $("pd-err").textContent = ""; openSheet("sh-pend", "pd-tit"); }
$("pd-save").addEventListener("click", async () => { const t = $("pd-tit").value.trim(); if (!t) { $("pd-err").textContent = "Escribe qué es."; return; } if (!ready("pd-err")) return;
  try { await store.save("pendientes", Object.assign({}, PD || {}, {id:PD ? PD.id : rid("t"), titulo:t, desc:$("pd-desc").value.trim(), hecho:PD ? !!PD.hecho : false, creado:PD ? PD.creado || Date.now() : Date.now()})); closeSheet("sh-pend"); toast(PD ? "Pendiente actualizado." : "Pendiente agregado."); PD = null; } catch (e) { $("pd-err").textContent = "No se pudo guardar."; } });
$("pd-tit").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("pd-save").click(); } });
$("pd-del").addEventListener("click", async () => { if (!PD || !await ask("¿Borrar este pendiente?")) return; try { await store.del("pendientes", PD.id); closeSheet("sh-pend"); PD = null; } catch (e) {} });
$("pend-list").addEventListener("change", async e => { const id = e.target.dataset.pendok; if (!id || !store) return; const p = S.pendientes.find(q => q.id === id); if (!p) return;
  try { await store.save("pendientes", Object.assign({}, p, {hecho:e.target.checked, hechoEl:e.target.checked ? Date.now() : 0})); if (e.target.checked) toast("¡Hecho! ✓"); } catch (er) {} });
// empezar de cero
$("reset-all").addEventListener("click", async () => {
  if (!store) return; const n = COLS.reduce((a, c) => a + S[c].length, 0);
  if (!await ask(`Se van a borrar ${n} registros: gastos, ingresos, ahorros, ideas de compra, pagos mensuales, cuentas por cobrar, deudas, pendientes, retiros y consignaciones. Tus categorías, topes y ajustes se quedan. ¿Seguir?`)) return;
  if (!await ask("¿Seguro? Esto no se puede deshacer.")) return;
  const b = $("reset-all"); b.disabled = true; toast("Borrando…");
  try { for (const c of COLS) for (const x of S[c].slice()) await store.del(c, x.id);
    C.sinGasto = []; C.periodos = [{desde:today(), modo:C.modo}]; C.modoMes = {[curM()]:C.modo}; C.fondo = Object.assign({}, C.fondo, {ini:0, desde:today()});
    C.ahCats = C.ahCats.filter(x => !x.antojo).map(x => { const {aportes, cerrada, cerradaEl, ...r} = x; return r; }); saveConfig(); toast("Listo: empiezas de cero."); }
  catch (e) { toast("No se pudo borrar todo. Inténtalo de nuevo."); } finally { b.disabled = false; } });
$("ep-open").addEventListener("click", () => { renderEpList(); $("ep-fecha").value = ""; $("ep-err").textContent = ""; setSeg("ep-modo", "vacaciones"); openSheet("sh-epocas"); });
$("ep-modo").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setSeg("ep-modo", b.dataset.v); });
function setPeriodos(ps) { ps = ps.slice().sort((a, b) => a.desde < b.desde ? -1 : 1); const clean = []; ps.forEach(p => { if (clean.length && clean[clean.length - 1].desde === p.desde) clean[clean.length - 1] = p; else clean.push(p); });
  C.periodos = clean; C.modo = modoAt(today()); saveConfig(); renderEpList(); }
$("ep-add").addEventListener("click", () => { const f = $("ep-fecha").value, md = segVal("ep-modo") || "vacaciones"; if (!f) { $("ep-err").textContent = "Elige la fecha en que empezó."; return; } if (f > today()) { $("ep-err").textContent = "La fecha no puede ser futura."; return; }
  $("ep-err").textContent = ""; setPeriodos((C.periodos || []).filter(p => p.desde !== f).concat({desde:f, modo:md})); $("ep-fecha").value = ""; toast("Época agregada."); });
$("ep-list").addEventListener("change", e => { const i = e.target.dataset.epd; if (i == null || !e.target.value || e.target.value > today()) return; const ps = (C.periodos || []).map(p => Object.assign({}, p)); ps[+i].desde = e.target.value; setPeriodos(ps); });
$("ep-list").addEventListener("click", async e => { const b = e.target.closest("[data-epx]"); if (!b || (C.periodos || []).length < 2) return; if (!await ask("¿Quitar este cambio de época?")) return; setPeriodos(C.periodos.filter((_, k) => k !== +b.dataset.epx)); });
function flipCard(card) { const id = card.dataset.flip;
  if (canHover() && card.matches(":hover")) { card.classList.toggle("unflip"); return; }
  const on = !card.classList.contains("flipped"); card.classList.toggle("flipped", on); if (on) flipSet.add(id); else flipSet.delete(id); }
$("cp-acc").addEventListener("click", e => { if (e.target.closest("button,a,input,select,label")) return; const c = e.target.closest("[data-flip]"); if (c) flipCard(c); });
$("cp-acc").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-flip]")) { e.preventDefault(); flipCard(e.target); } });
$("cp-acc").addEventListener("pointerleave", e => { if (e.pointerType !== "mouse" || !e.target.matches || !e.target.matches("[data-flip]")) return; e.target.classList.remove("unflip", "flipped"); flipSet.delete(e.target.dataset.flip); }, true);
$("cp-acc").addEventListener("toggle", e => { const d = e.target.closest && e.target.closest("[data-acc]"); if (!d) return; if (d.open) accOpen.add(d.dataset.acc); else accOpen.delete(d.dataset.acc); }, true);
$("pn-sum").addEventListener("click", () => copyText(buildSummary(), "Resumen copiado. Pégaselo a Claude."));
$("bk-save").addEventListener("click", respaldar);
document.querySelectorAll(".bk-file").forEach(i => i.addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) cargarRespaldo(f); }));
$("pn-csv").addEventListener("click", async () => {
  if (!S.movs.length) { toast("Aún no hay registros para exportar."); return; }
  const data = csv();
  if (await bajar(`finanzas-${today()}.csv`, data, "text/csv")) toast("CSV listo.");
});
["g","i"].forEach(k => $(k + "-mes2").addEventListener("change", e => { $(k + "-mes").value = e.target.value; e.target.blur(); render(); })); // el mismo mes que la grafica
["g-mes","i-mes","pn-mes"].forEach(id => $(id).addEventListener("change", () => { $(id).blur(); render(); }));
$("g-q").addEventListener("input", renderGastos);
$("hor-u").addEventListener("input", e => moneyFmtInput(e.target));
$("hor-u").addEventListener("change", e => { C.hormiga = N(e.target.value) || 15000; e.target.blur(); saveConfig(); });
$("fijo-add").addEventListener("click", () => openFijo(null));
$("fijos-list").addEventListener("click", async e => { const a = e.target.closest("[data-fpague]"), d = e.target.closest("[data-fdes]"); if (!a && !d) return;
  const b = a || d; b.disabled = true; await pagarFijo(b.dataset.fpague || b.dataset.fdes, curM(), !!a); b.disabled = false; });
// editor de categorías
$("cat-ed").addEventListener("input", e => { if (e.target.classList.contains("money")) moneyFmtInput(e.target); });
const catCambia = (id, d) => { C.cats = C.cats.map(c => c.id === id ? Object.assign({}, c, d) : c); };
$("cat-ed").addEventListener("change", e => { const row = e.target.closest("[data-cat]"); if (!row) return; const id = row.dataset.cat, k = e.target.dataset.k, c = catById(id);
  if (k === "monto") { const p = JSON.parse(JSON.stringify(C.pres)), v = N(e.target.value); if (v) p[tpM][id] = v; else delete p[tpM][id]; C.pres = p; tpTotal(); }
  else if (k === "nombre") { const n = e.target.value.trim() || c.nombre; e.target.value = n; catCambia(id, {nombre:n}); row.querySelector(".tp-n span").textContent = n; }
  else if (k === "basico") { catCambia(id, {basico:e.target.checked}); e.target.blur(); }
  tpQuieto = k !== "basico"; try { saveConfig(); } finally { tpQuieto = false; } });
$("cat-ed").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input")) e.target.blur(); });
$("cat-ed").addEventListener("click", async e => { const o = e.target.closest("[data-k=abrir],[data-k=color]");
  if (o) { const id = o.closest("[data-cat]").dataset.cat; if (o.dataset.k === "abrir") { tpAb = tpAb === id ? "" : id; renderCatEd(); } else { catCambia(id, {color:o.dataset.v}); saveConfig(); } return; }
  const b = e.target.closest("[data-k=del]"); if (!b) return; const id = b.closest("[data-cat]").dataset.cat; const c = catById(id);
  const n = S.movs.filter(x => x.cat === id).length;
  if (!await ask(n ? `“${c.nombre}” tiene ${n} gastos. Se quita la categoría y esos gastos pasan a Otros. ¿Seguir?` : `¿Quitar “${c.nombre}”?`)) return;
  C.cats = C.cats.filter(x => x.id !== id); const p = JSON.parse(JSON.stringify(C.pres)); delete p.vacaciones[id]; delete p.semestre[id]; C.pres = p; saveConfig();
  if (store) { S.movs.filter(x => x.cat === id).forEach(x => store.save("movs", Object.assign({}, x, {cat:"otros"})).catch(() => {}));
    S.fijos.filter(f => f.cat === id).forEach(f => store.save("fijos", Object.assign({}, f, {cat:"otros"})).catch(() => {})); } });
$("cat-add").addEventListener("click", () => { const id = rid("c"); C.cats = C.cats.concat({id, nombre:"Nueva categoría", color:PALETA[C.cats.length % PALETA.length], basico:false}); tpAb = id; saveConfig();
  const i = document.querySelector("#cat-ed .tp-r.ab [data-k=nombre]"); if (i) { i.scrollIntoView({block:"center"}); i.focus(); i.select(); } });
$("tp-modo").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; tpM = b.dataset.v; renderCatEd(); });
$("tp-copiar").addEventListener("click", async () => { const otra = tpM === "semestre" ? "vacaciones" : "semestre"; if (!await ask(`¿Copiar los topes de ${MODOL[otra]} a ${MODOL[tpM]}? Se reemplazan los que tengas en ${MODOL[tpM]}.`)) return;
  C.pres = Object.assign({}, C.pres, {[tpM]:Object.assign({}, C.pres[otra])}); saveConfig(); toast("Copiado. Ahora ajusta " + MODOL[tpM] + "."); });
// editor de secciones
$("sec-ed").addEventListener("change", e => { const row = e.target.closest("[data-sec]"); if (!row) return; const id = row.dataset.sec, k = e.target.dataset.k;
  C.secciones = C.secciones.map(s => s.id !== id ? s : Object.assign({}, s, {[k]:k === "nombre" ? (e.target.value.trim() || s.nombre) : e.target.value})); if (k !== "color") e.target.blur(); saveConfig(); });
$("sec-ed").addEventListener("click", async e => { const b = e.target.closest("[data-k=del]"); if (!b) return; const id = b.closest("[data-sec]").dataset.sec; const s = secById(id);
  if (C.secciones.length <= 1) return; const n = S.antojos.filter(a => a.seccion === id).length;
  const dest = C.secciones.find(x => x.id === "otros" && x.id !== id) || C.secciones.find(x => x.id !== id);
  if (!await ask(n ? `“${s.nombre}” tiene ${n} compras. Pasan a ${dest.nombre}. ¿Seguir?` : `¿Quitar “${s.nombre}”?`)) return;
  C.secciones = C.secciones.filter(x => x.id !== id); saveConfig();
  if (store) S.antojos.filter(a => a.seccion === id).forEach(a => store.save("antojos", Object.assign({}, a, {seccion:dest.id})).catch(() => {})); });
$("sec-add").addEventListener("click", () => { C.secciones = C.secciones.concat({id:rid("s"), nombre:"Nueva sección", color:PALETA[C.secciones.length % PALETA.length]}); saveConfig(); });

// ---------- Claude analiza tus gastos ----------
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

render();
initStore();
loadRecharts();
})();
