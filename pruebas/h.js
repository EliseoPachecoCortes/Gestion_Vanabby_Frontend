const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..");
const esperar = (ms = 25) => new Promise((r) => setTimeout(r, ms));

/* Abre una pantalla como lo haría el navegador. `almacen` = contenido previo de localStorage;
   `sesion` = sesión previa (sessionStorage); `antes(w)` = preparación opcional antes de cargar los scripts. Los scripts locales se ejecutan en orden. */
async function abrir(pagina, { sesion = null, almacen = {}, antes = null } = {}) {
  const archivoHtml = path.join(RAIZ, "src", pagina + ".html");
  let html = fs.readFileSync(archivoHtml, "utf8");
  const scripts = [];
  html = html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g, (m, src) => {
    if (!/^https?:/.test(src)) scripts.push(src);
    return "";
  });
  html = html.replace(/<link[^>]*href="https?:[^"]*"[^>]*>/g, "");
  const errores = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => { if (!/Not implemented: navigation/.test(e.message)) errores.push(e.message); });
  const dom = new JSDOM(html, { url: `http://localhost/src/${pagina}.html`, runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  for (const [k, v] of Object.entries(almacen)) w.localStorage.setItem(k, v);
  if (sesion) w.sessionStorage.setItem("vanabby:sesion", JSON.stringify(sesion));
  if (antes) antes(w);          // p. ej. simular el servidor con w.fetch antes de que carguen los scripts
  w.confirm = () => true;
  w.scrollTo = () => {};
  w.print = () => { w.__imprimio = (w.__imprimio || 0) + 1; };
  w.URL.createObjectURL = (b) => { w.__blob = b; return "blob:x"; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { w.__descarga = this.download; };
  w.addEventListener("error", (e) => errores.push(String(e.message)));
  for (const src of scripts) {
    const s = w.document.createElement("script");
    s.textContent = fs.readFileSync(path.resolve(path.dirname(archivoHtml), src), "utf8");
    w.document.body.appendChild(s);
  }
  await esperar(30);
  const $ = (id) => w.document.getElementById(id);
  const clic = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  const escribir = (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); el.dispatchEvent(new w.Event("change", { bubbles: true })); };
  const toasts = () => [...w.document.querySelectorAll("#toasts > *")].map((t) => t.textContent);
  const guardado = () => Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => w.localStorage.key(i)).map((k) => [k.replace("vanabby:", ""), w.localStorage.getItem(k)]));
  const crudo = () => Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => w.localStorage.key(i)).map((k) => [k, w.localStorage.getItem(k)]));
  return { w, dom, $, clic, escribir, toasts, errores, guardado, crudo, sesionActual: () => w.sessionStorage.getItem("vanabby:sesion") };
}

let fallos = 0, pruebas = 0;
function ok(cond, nombre, detalle = "") {
  pruebas++;
  if (cond) console.log("  ✓", nombre);
  else { fallos++; console.log("  ✗", nombre, detalle); }
}
const resumen = () => { console.log(`\n${pruebas - fallos}/${pruebas} pruebas correctas`); process.exit(fallos ? 1 : 0); };

module.exports = { abrir, ok, resumen, esperar };
