// Revisa los pendientes de Finanzas y envia un recordatorio a cada dispositivo que lo activo.
// Este repositorio es publico y sus registros de ejecucion tambien: no imprimir datos, solo si funciono o no.
"use strict";
const fs = require("fs"), path = require("path");
const {initializeApp, cert} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const webpush = require("web-push");

const COLS = ["movs","metas","antojos","fijos","cobros","pendientes","caja","deudas"];
const SITIO = "https://joselopera05.github.io/finanzas/";
class Aviso extends Error {}
// que se envia en cada horario del workflow (UTC; Colombia es 5 horas menos). El texto debe ser igual al de recordatorios.yml
const HORARIOS = {
  "57 12 * * *":"semanal", //  7:57 a. m.
  "57 14 * * *":"pago",    //  9:57 a. m.
  "57 16 * * *":"deuda",   // 11:57 a. m.
  "27 19 * * *":"cobro",   //  2:27 p. m.
  "27 21 * * *":"fondo",   //  4:27 p. m.
  "27 23 * * *":"tope",    //  6:27 p. m.
  "57 0 * * *":"noche"     //  7:57 p. m.
};

function calculos() {
  const m = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8").match(/\/\/<calculos>[^\n]*\n([\s\S]*?)\/\/<\/calculos>/);
  if (!m) throw new Aviso("No encontre los calculos en app.js.");
  return new Function('"use strict";' + m[1] + "\nreturn (datos, config) => { S = datos; C = mergeConfig(config); return {avisos:avisosHoy(), anoto:rachaReg().hoy}; };")();
}
// una notificacion por tipo; la mas urgente se envia de ultima para que quede arriba. El texto va cifrado hasta el dispositivo
const TIPOS = [["tope","PRESUPUESTO","PRESUPUESTO"],["fondo","APARTAR PARA EL FONDO","APARTAR PARA EL FONDO"],["cobro","POR COBRAR","POR COBRAR"],["semanal","PLATA SEMANAL","PLATA SEMANAL"],["deuda","DEUDA POR PAGAR","DEUDAS POR PAGAR"],["pago","PAGO MENSUAL","PAGOS MENSUALES"]];
function mensajes(avisos) {
  return TIPOS.map(([k, uno, varios]) => { const l = avisos.filter(a => a.tipo === k).map(a => a.r.length > 110 ? a.r.slice(0, 109) + "…" : a.r); if (!l.length) return null;
    return {titulo:l.length === 1 ? uno : varios, texto:l.slice(0, 5).concat(l.length > 5 ? [`Y ${l.length - 5} más`] : []).join("\n")}; }).filter(Boolean);
}
const NOCHE = {titulo:"REGISTRA TUS GASTOS", texto:"Hoy no has anotado nada. Si no gastaste, marca “Hoy no gasté”."};
// pendientes inventados para ver como llegan los recordatorios, sin tocar los registros
function ejemplo() { const h = new Date(), p = n => String(n).padStart(2, "0"), hoy = `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`;
  return {...Object.fromEntries(COLS.map(c => [c, []])), movs:[{id:"e4", tipo:"ingreso", fuente:"Plata semanal", monto:100000, fecha:hoy}, {id:"e5", tipo:"gasto", cat:"comida", monto:85000, fecha:hoy}, {id:"e6", tipo:"gasto", cat:"salidas", monto:130000, plata:"otra", fecha:hoy}], fijos:[{id:"e1", nombre:"Claude", monto:62000, dia:h.getDate()}], cobros:[{id:"e2", persona:"Ana", monto:20000, fechaEsperada:hoy}], deudas:[{id:"e3", quien:"Carlos", monto:50000, fecha:hoy}]}; }
const TOPES_EJ = {comida:100000, salidas:100000}, CONFIG_EJ = {pres:{vacaciones:TOPES_EJ, semestre:TOPES_EJ}};
function conectar() {
  if (process.env.FIRESTORE_EMULATOR_HOST) return initializeApp({projectId:"demo-fin"});
  if (!process.env.FIREBASE_LLAVE) throw new Aviso("Falta el secreto FIREBASE_LLAVE en GitHub.");
  let k; try { k = JSON.parse(process.env.FIREBASE_LLAVE); } catch (e) {}
  if (!k || !k.private_key || !k.client_email) throw new Aviso("El secreto FIREBASE_LLAVE no es el archivo completo. Copia todo su contenido, desde { hasta }.");
  return initializeApp({credential:cert(k)});
}
// la clave para firmar avisos se crea una sola vez y queda en Firebase, donde las reglas no dejan leerla desde la pagina
async function firma(db) {
  const ref = db.collection("robot").doc("firma"), s = await ref.get();
  if (s.exists) return s.data();
  const k = webpush.generateVAPIDKeys(); await ref.create(k); return k;
}
// presupuesto: avisa una vez al llegar al 80% y otra al pasarse. Si baja (subiste el tope) o cambia el mes, vuelve a contar
async function topesNuevos(u, avisos) {
  const ref = u.collection("robot").doc("topes"), h = new Date(), mes = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}`;
  const g = (await ref.get()).data(), antes = g && g.mes === mes ? g.niveles : {}, nivel = a => a.c === "bad" ? 2 : 1;
  const topes = avisos.filter(a => a.tipo === "tope"), niveles = Object.fromEntries(topes.map(a => [a.id, nivel(a)]));
  return {nuevos:topes.filter(a => nivel(a) > (antes[a.id] || 0)), guardar:() => ref.set({mes, niveles})};
}
async function main() {
  const manual = process.env.GITHUB_EVENT_NAME === "workflow_dispatch";
  const turno = manual ? "" : HORARIOS[process.env.HORARIO];
  if (!manual && !turno) throw new Aviso("Este horario no esta en la lista HORARIOS.");
  const noche = turno === "noche", ej = manual && process.env.EJEMPLO || "no", esEjemplo = ej !== "no";
  if (noche && new Date().getHours() < 12) { console.log("El aviso de la noche llego despues de medianoche: se omite."); return; }
  const db = getFirestore(conectar()), k = await firma(db), revisar = calculos();
  const usuarios = await db.collection("usuarios").listDocuments();
  if (!usuarios.length) throw new Aviso("Todavia no hay registros. Guarda algo en la pagina y vuelve a ejecutarme.");
  let dispositivos = 0, enviados = 0, fallos = 0, caducados = 0;
  for (const u of usuarios) {
    await u.collection("robot").doc("estado").set({clave:k.publicKey, ultima:Date.now()});
    const disp = (await u.collection("dispositivos").get()).docs; dispositivos += disp.length;
    if (!disp.length) continue;
    let datos = {};
    if (esEjemplo) datos = ejemplo();
    else await Promise.all(COLS.map(async c => { datos[c] = (await u.collection(c).get()).docs.map(d => ({...d.data(), id:d.id})); }));
    const hoy = revisar(datos, esEjemplo ? CONFIG_EJ : (await u.get()).data()), topes = turno === "tope" ? await topesNuevos(u, hoy.avisos) : null;
    const msgs = noche ? (hoy.anoto ? [] : [NOCHE]) : mensajes(topes ? topes.nuevos : hoy.avisos.filter(a => (!turno || a.tipo === turno) && (ej !== "presupuesto" || a.tipo === "tope")));
    if (ej === "todos") msgs.unshift(NOCHE);
    if (!msgs.length && manual) msgs.push({titulo:"RECORDATORIO DE PRUEBA", texto:"Todo funciona. No tienes nada pendiente."});
    if (!msgs.length) { if (topes) await topes.guardar(); continue; }
    const antesDe = enviados;
    for (const d of disp) {
      try { const sub = JSON.parse(d.data().sub); for (const m of msgs) await webpush.sendNotification(sub, JSON.stringify(m), {vapidDetails:{subject:SITIO, ...k}, TTL:10800, urgency:"high", timeout:20000}); enviados++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { await d.ref.delete(); caducados++; } else { fallos++; console.log("Un envio fallo. Codigo:", e.statusCode || "sin respuesta"); } }
    }
    if (topes && enviados > antesDe) await topes.guardar();
  }
  if (!dispositivos) console.log("Robot listo. Ahora activa los recordatorios en cada dispositivo, desde la campana.");
  else console.log(`Revision terminada. Dispositivos: ${dispositivos}. Aceptados: ${enviados}. Caducados: ${caducados}. Fallidos: ${fallos}.`);
  if (fallos && !enviados) throw new Aviso("No se pudo enviar a ningun dispositivo.");
}
if (require.main === module) main().then(() => process.exit(0), e => { console.error(e instanceof Aviso ? e.message : "Error al conectar con Firebase. Codigo: " + (e && e.code || "desconocido")); process.exit(1); });
module.exports = {HORARIOS, calculos, mensajes, ejemplo};
