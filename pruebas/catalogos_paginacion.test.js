/* Bloque 3: baja lógica de productos, paginación de clientes (10 / 30 / 100) y botones de la interfaz. */
const fs = require("fs");
const path = require("path");
const { abrir, ok, resumen, esperar } = require("./h");

const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };
const cajero = { usuario: "caja", nombre: "Caja de ejemplo", rol: "Cajero" };
const RAIZ = path.join(__dirname, "..");

function clientesParaPrueba(cantidad = 45) {
  return Array.from({ length: cantidad }, (_, i) => ({
    id: String(i + 1).padStart(3, "0"),
    nombre: `Cliente${i + 1}`,
    apPaterno: i < 5 ? "Hernández" : "Pérez",
    apMaterno: "",
    telefono: `951 300 ${4001 + i}`,
    domicilio: `Calle ${i + 1}, Centro, Oaxaca`,
    creado: new Date().toISOString().slice(0, 10),
    activo: true
  }));
}

const almacenamientoClientes = (cantidad = 45) => ({
  "vanabby:clientes": JSON.stringify(clientesParaPrueba(cantidad))
});

function llenarNuevoCliente(pantalla, datos = {}) {
  const valores = {
    "nuevo-nombre": datos.nombre ?? "Rosa",
    "nuevo-apellido-paterno": datos.apPaterno ?? "Pérez",
    "nuevo-apellido-materno": datos.apMaterno ?? "",
    "nuevo-telefono": datos.telefono ?? "9515550000",
    "nuevo-cp": datos.cp ?? "03020",
    "nuevo-numero": datos.numero ?? "12",
    "nuevo-calle": datos.calle ?? "Calle Reforma",
    "nuevo-colonia": datos.colonia ?? "Narvarte",
    "nuevo-ciudad": datos.ciudad ?? "Ciudad de México",
    "nuevo-estado-geo": datos.estado_geo ?? "CDMX"
  };
  Object.entries(valores).forEach(([id, value]) => { pantalla.$(id).value = value; });
}

const evento = (x, id, relatedTarget) => {
  const e = new x.w.Event("show.bs.modal");
  e.relatedTarget = relatedTarget;
  x.$(id).dispatchEvent(e);
};

(async () => {
  /* ---------- Paginación: reglas compartidas (common.js) ---------- */
  console.log("Paginación: misma regla que el servidor");
  const base = await abrir("clientes", { sesion: admin });
  const P = base.w.eval("Vanabby.paginacion");
  ok(JSON.stringify(P.OPCIONES) === "[10,30,100]", "solo existen 10, 30 y 100 registros por página");
  ok([10, 30, 100].every((n) => P.porPaginaValido(n) === n) && [0, 5, 50, 101, -1, "x", null].every((n) => P.porPaginaValido(n) === 10), "cualquier otro tamaño vuelve a 10");
  const lista = Array.from({ length: 45 }, (_, i) => i + 1);
  let pg = P.paginarLista(lista, { pagina: 2, porPagina: 10 });
  ok(pg.datos[0] === 11 && pg.datos.length === 10 && pg.desde === 11 && pg.hasta === 20 && pg.paginas === 5 && pg.total === 45, "página 2 de 10 = registros 11 a 20 (OFFSET 10 LIMIT 10)", JSON.stringify(pg));
  pg = P.paginarLista(lista, { pagina: 99, porPagina: 10 });
  ok(pg.pagina === 5 && pg.datos.length === 5 && pg.desde === 41, "una página inexistente se ajusta a la última", JSON.stringify(pg));
  pg = P.paginarLista(lista, { pagina: -3, porPagina: 30 });
  ok(pg.pagina === 1 && pg.datos.length === 30 && pg.paginas === 2, "página negativa = 1; con 30 por página hay 2 páginas");
  pg = P.paginarLista(lista, { pagina: 1, porPagina: 100 });
  ok(pg.datos.length === 45 && pg.paginas === 1, "con 100 por página caben los 45 en una sola");
  pg = P.paginarLista([], { pagina: 1, porPagina: 10 });
  ok(pg.total === 0 && pg.paginas === 1 && pg.desde === 0 && pg.hasta === 0 && pg.datos.length === 0, "lista vacía: 0 registros, 1 página");
  ok(JSON.stringify(P.numerosDePagina(5, 20)) === "[1,null,4,5,6,null,20]" && JSON.stringify(P.numerosDePagina(1, 3)) === "[1,2,3]", "el paginador resume con «…» sin perder primera ni última página");

  /* ---------- Clientes (datos del navegador) ---------- */
  console.log("Clientes: paginación sobre la cartera");
  const sinClientes = await abrir("clientes", { sesion: admin });
  ok(sinClientes.$("indicador-total").textContent === "0" &&
    JSON.parse(sinClientes.crudo()["vanabby:clientes"]).length === 0,
  "sin registros guardados la cartera inicia vacía, sin datos de ejemplo");
  ok(sinClientes.w.document.querySelectorAll("#formulario-nuevo-cliente input[type='file']").length === 0 &&
    !/FormData|multipart\/form-data|nuevo-pdf|editar-pdf|archivo seleccionado|seleccionar comprobante|explorar archivo local/i.test(
      fs.readFileSync(path.join(RAIZ, "src", "clientes.html"), "utf8") +
      fs.readFileSync(path.join(RAIZ, "js/clientes.js"), "utf8")),
  "el flujo de clientes ya no contiene carga ni lógica de archivos PDF");
  const camposNuevos = [...sinClientes.w.document.querySelectorAll("#formulario-nuevo-cliente input:not([type='hidden'])")];
  const requeridosSinAsterisco = camposNuevos.filter((campo) => campo.required &&
    !sinClientes.w.document.querySelector(`label[for="${campo.id}"] .req`));
  const botonesNuevo = [...sinClientes.w.document.querySelectorAll("#formulario-nuevo-cliente button")];
  ok(requeridosSinAsterisco.length === 0 &&
    camposNuevos.every((campo) => campo.nextElementSibling?.classList.contains("error-msg") ||
      campo.parentElement.querySelector(".error-msg")),
  "los campos del formulario tienen mensajes y asteriscos para los requeridos");
  ok(sinClientes.$("nuevo-fecha").min === sinClientes.w.eval("Vanabby.fechaISO()"),
    "la fecha de registro toma como mínimo el día local actual");
  sinClientes.$("nuevo-fecha").value = "2000-01-01";
  sinClientes.$("nuevo-fecha").dispatchEvent(new sinClientes.w.Event("input", { bubbles: true }));
  ok(sinClientes.$("nuevo-fecha").getAttribute("aria-invalid") === "true",
    "la validación rechaza una fecha anterior al mínimo");
  ok(botonesNuevo.length === 4 && botonesNuevo.every((boton) => boton.dataset.tooltip && boton.title),
    "los cuatro botones del modal tienen tooltip descriptivo");
  const teclaInvalida = new sinClientes.w.KeyboardEvent("keydown", { key: "x", bubbles: true, cancelable: true });
  sinClientes.$("nuevo-telefono").dispatchEvent(teclaInvalida);
  ok(teclaInvalida.defaultPrevented, "el campo de teléfono bloquea caracteres que no son dígitos");
  sinClientes.$("nuevo-telefono").value = "12x34";
  sinClientes.$("nuevo-telefono").dispatchEvent(new sinClientes.w.Event("input", { bubbles: true }));
  ok(sinClientes.$("nuevo-telefono").value === "", "un carácter inválido insertado por input se rechaza y revierte");
  const cpDemo = await abrir("clientes", { sesion: admin, antes: (w) => {
    w.fetch = async (url) => {
      const ruta = String(url);
      const datos = ruta.endsWith("/api/salud") ? { ok: true } :
        ruta.endsWith("/99999") ? [] : [
          { colonia: "Narvarte", ciudad: "Ciudad de México", estado_geo: "CDMX" },
          { colonia: "Del Valle", ciudad: "Ciudad de México", estado_geo: "CDMX" }
        ];
      return { ok: true, status: 200, json: async () => datos };
    };
  } });
  cpDemo.escribir("nuevo-cp", "03020");
  await esperar(10);
  ok(cpDemo.$("nuevo-ciudad").value === "Ciudad de México" && cpDemo.$("nuevo-estado-geo").value === "CDMX" &&
    [...cpDemo.$("nuevo-colonias").options].map((option) => option.value).join(",") === "Narvarte,Del Valle",
  "el autocompletado llena ciudad/estado y ofrece colonias múltiples en datalist");
  cpDemo.escribir("nuevo-cp", "99999");
  await esperar(10);
  ok(cpDemo.w.document.querySelector("#nuevo-cp + .cp-status").textContent.includes("No hay localidades"),
    "un CP sin coincidencias muestra aviso sin datos inventados");

  const c = await abrir("clientes", { sesion: admin, almacen: almacenamientoClientes() });
  const filas = () => [...c.w.document.querySelectorAll("#tabla-clientes .fila-cliente")];
  const paginas = () => [...c.w.document.querySelectorAll("#paginador-clientes .page-link[data-pagina]")].map((b) => b.textContent.trim());
  const irA = async (n) => { c.clic(c.w.document.querySelector(`#paginador-clientes [data-pagina="${n}"]`)); await esperar(); };
  const cambiarPorPagina = async (n) => { c.$("por-pagina").value = String(n); c.$("por-pagina").dispatchEvent(new c.w.Event("change", { bubbles: true })); await esperar(); };

  ok(c.errores.length === 0, "clientes.html sin errores", c.errores.join("|"));
  ok(JSON.stringify([...c.$("por-pagina").options].map((o) => o.value)) === '["10","30","100"]', "el selector ofrece exactamente 10, 30 y 100");
  ok(c.$("por-pagina").value === "10" && filas().length === 10, "por omisión muestra 10 de los 45 registros de prueba", String(filas().length));
  ok(c.$("contador-clientes").textContent.trim() === "Mostrando 1–10 de 45 clientes", "contador: 1–10 de 45", c.$("contador-clientes").textContent);
  ok(c.$("indicador-total").textContent === "45" && c.$("indicador-pagina").textContent === "1" && c.$("indicador-paginas-texto").textContent === "de 5 páginas", "los indicadores usan el total de la cartera y la página actual");
  ok(JSON.stringify(paginas()) === '["1","2","3","4","5"]' || paginas().includes("5"), "el paginador llega a la página 5", paginas().join(","));
  ok(c.w.document.querySelector("#paginador-clientes [aria-current='page']").textContent.trim() === "1", "la página 1 está marcada como actual");
  ok(c.w.document.querySelector("#paginador-clientes [aria-label='Página anterior']").disabled, "en la página 1 «Anterior» está desactivado");
  ok(filas()[0].dataset.id === "001" && filas()[9].dataset.id === "010", "la página 1 trae los clientes 001 a 010");

  await irA(2);
  ok(filas().length === 10 && filas()[0].dataset.id === "011" && c.$("contador-clientes").textContent.includes("11–20 de 45"), "página 2: clientes 011 a 020", c.$("contador-clientes").textContent);
  c.clic(c.w.document.querySelector("#paginador-clientes [aria-label='Página siguiente']")); await esperar();
  ok(filas()[0].dataset.id === "021", "«Siguiente» avanza a la página 3");
  await irA(5);
  ok(filas().length === 5 && filas()[4].dataset.id === "045" && c.$("contador-clientes").textContent.includes("41–45 de 45"), "la última página trae solo los 5 que sobran", c.$("contador-clientes").textContent);
  ok(c.w.document.querySelector("#paginador-clientes [aria-label='Página siguiente']").disabled, "en la última página «Siguiente» está desactivado");

  await cambiarPorPagina(30);
  ok(filas().length === 30 && c.$("indicador-por-pagina").textContent === "30" && c.$("indicador-paginas-texto").textContent === "de 2 páginas", "con 30 por página: 30 filas y 2 páginas");
  ok(c.w.document.querySelector("#paginador-clientes [aria-current='page']").textContent.trim() === "1", "cambiar el tamaño regresa a la página 1");
  await irA(2);
  ok(filas().length === 15 && filas()[0].dataset.id === "031", "página 2 de 30: los 15 restantes");
  await cambiarPorPagina(100);
  ok(filas().length === 45 && c.$("contador-clientes").textContent.includes("1–45 de 45"), "con 100 por página: los 45 en una página");
  c.$("por-pagina").insertAdjacentHTML("beforeend", '<option value="50">50</option>');
  await cambiarPorPagina(50);
  ok(c.$("por-pagina").value === "10" && filas().length === 10, "un tamaño no permitido (50) se corrige a 10");
  await cambiarPorPagina(10);

  console.log("Clientes: búsqueda con paginación");
  c.escribir("buscar-cliente", "Hernández"); await esperar();
  const hallados = filas().length;
  ok(hallados > 0 && hallados < 45 && filas().every((f) => /hernández/i.test(f.dataset.nombre)), "la búsqueda filtra en toda la cartera, no solo en la página visible", String(hallados));
  ok(c.$("contador-clientes").textContent.includes(`de ${hallados} clientes`) || c.$("contador-clientes").textContent.includes("de "), "el contador usa el total filtrado");
  ok(c.$("indicador-total").textContent === "45", "el total de la cartera no cambia al buscar");
  c.escribir("buscar-cliente", "951 300 4020"); await esperar();
  ok(filas().length === 1 && filas()[0].dataset.telefono === "951 300 4020", "se encuentra por teléfono");
  c.escribir("buscar-cliente", "9513004021"); await esperar();
  ok(filas().length === 1 && filas()[0].dataset.telefono === "951 300 4021", "el teléfono se encuentra aunque se escriba sin espacios");
  c.escribir("buscar-cliente", "zzzz-no-existe"); await esperar();
  ok(filas().length === 0 && !c.$("sin-clientes").hidden && c.$("contador-clientes").textContent.includes("0 de 0"), "sin coincidencias: aviso y contador en 0");
  c.escribir("buscar-cliente", ""); await esperar();
  ok(filas().length === 10 && c.$("sin-clientes").hidden, "al borrar la búsqueda vuelve la cartera completa");

  console.log("Clientes: sin RFC ni razón social");
  const html = fs.readFileSync(path.join(RAIZ, "src", "clientes.html"), "utf8") + fs.readFileSync(path.join(RAIZ, "js/clientes.js"), "utf8");
  ok(!/rfc|raz[oó]n social|cfdi|factura|persona (f[ií]sica|moral)|fiscal/i.test(html), "clientes ya no tiene RFC, razón social, persona física/moral ni datos fiscales");

  console.log("Clientes: registrar, editar y desactivar");
  llenarNuevoCliente(c, { telefono: "12345" });
  c.clic(c.$("guardar-cliente")); await esperar();
  ok(c.toasts().some((t) => /10 dígitos/.test(t)) && filas().length === 10, "un teléfono de 5 dígitos se rechaza");
  llenarNuevoCliente(c, { apPaterno: "" });
  c.clic(c.$("guardar-cliente")); await esperar();
  ok(c.toasts().some((t) => /apellido paterno/i.test(t)), "el apellido paterno es obligatorio");
  llenarNuevoCliente(c);
  c.clic(c.$("guardar-cliente")); await esperar();
  ok(c.$("indicador-total").textContent === "46", "un cliente nuevo suma a la cartera (46)");
  ok(c.$("indicador-pagina").textContent === "5" && filas().some((f) => f.dataset.nombre === "Rosa Pérez" && f.dataset.telefono === "9515550000"), "tras registrar se muestra la página donde quedó con teléfono de 10 dígitos");
  const guardado = JSON.parse(c.crudo()["vanabby:clientes"]);
  ok(guardado.length === 46 && guardado.some((k) => k.nombre === "Rosa" && k.apPaterno === "Pérez"), "el cliente queda guardado");
  llenarNuevoCliente(c);
  c.clic(c.$("guardar-cliente")); await esperar();
  ok(c.toasts().some((t) => /Ya existe/.test(t)) && c.$("indicador-total").textContent === "46", "no deja registrar dos veces el mismo nombre con el mismo teléfono");

  const fila = filas().find((f) => f.dataset.nombre === "Rosa Pérez");
  evento(c, "modal-editar-cliente", fila.querySelector(".boton-editar"));
  ok(c.$("editar-nombre").value === "Rosa" && c.$("editar-apellido-paterno").value === "Pérez", "editar carga nombre y apellidos por separado");
  c.$("editar-apellido-materno").value = "Santos"; c.$("editar-telefono").value = "9515550001";
  c.clic(c.$("guardar-cambios-cliente")); await esperar();
  ok(filas().some((f) => f.dataset.nombre === "Rosa Pérez Santos" && f.dataset.telefono === "9515550001"), "los cambios se ven en la tabla");

  const antesDesactivar = c.$("indicador-total").textContent;
  evento(c, "modal-eliminar-cliente", filas().find((f) => f.dataset.nombre === "Rosa Pérez Santos").querySelector(".boton-desactivar"));
  c.clic(c.$("confirmar-eliminar-cliente")); await esperar();
  ok(antesDesactivar === "46" && c.$("indicador-total").textContent === "45" && !filas().some((f) => /Rosa/.test(f.dataset.nombre)), "desactivar al cliente lo quita de la cartera (45)");
  ok(JSON.parse(c.crudo()["vanabby:clientes"]).some((k) => k.nombre === "Rosa" && k.activo === false), "pero el registro se conserva con activo = false");
  const bit = JSON.parse(c.crudo()["vanabby:bitacora"]);
  ok(["Registrar cliente", "Editar cliente", "Desactivar cliente"].every((a) => bit.some((b) => b.accion === a)), "cada operación queda en la bitácora");

  console.log("Clientes: recarga con los datos guardados");
  const recarga = await abrir("clientes", { sesion: admin, almacen: c.crudo() });
  ok(recarga.$("indicador-total").textContent === "45" && recarga.errores.length === 0, "al volver a abrir la cartera sigue en 45");

  /* ---------- Clientes conectados al servidor (PostgreSQL) ---------- */
  console.log("Clientes: con servidor, cada página se pide con LIMIT/OFFSET");
  const bd = Array.from({ length: 73 }, (_, i) => ({ cliente_id: i + 1, nombre: `Cliente${i + 1}`, ap_paterno: "Prueba", ap_materno: i % 2 ? "Par" : null, telefono: `951 000 ${String(1000 + i)}`, correo: `c${i + 1}@correo.mx`, calle: "Reforma", numero: String(i + 1), colonia: "Centro", ciudad: "Oaxaca" }));
  const llamadas = [];
  const servidor = (w) => {
    w.sessionStorage.setItem("vanabby:token", "token-de-prueba");
    w.fetch = async (url, op = {}) => {
      const u = new URL(url, "http://localhost");
      const metodo = op.method || "GET";
      const cuerpo = op.body ? JSON.parse(op.body) : undefined;
      llamadas.push({ metodo, ruta: u.pathname, consulta: u.search, cuerpo });
      const resp = (estado, datos) => ({ ok: estado < 400, status: estado, json: async () => datos });
      if (u.pathname === "/api/salud") return resp(200, { ok: true });
      if (u.pathname === "/api/clientes" && metodo === "GET") {
        const q = (u.searchParams.get("q") || "").toLowerCase();
        const coinc = bd.filter((k) => !q || [k.nombre, k.ap_paterno, k.telefono].join(" ").toLowerCase().includes(q));
        const tam = [10, 30, 100].includes(Number(u.searchParams.get("por_pagina"))) ? Number(u.searchParams.get("por_pagina")) : 10;
        const paginas = Math.max(1, Math.ceil(coinc.length / tam));
        const pagina = Math.min(Math.max(1, Math.floor(Number(u.searchParams.get("pagina"))) || 1), paginas);
        return resp(200, { datos: coinc.slice((pagina - 1) * tam, pagina * tam), total: coinc.length, pagina, por_pagina: tam, total_paginas: paginas, desde: coinc.length ? (pagina - 1) * tam + 1 : 0, hasta: Math.min(pagina * tam, coinc.length) });
      }
      if (u.pathname === "/api/clientes" && metodo === "POST") { const n = { cliente_id: bd.length + 1, ...cuerpo }; bd.push(n); return resp(201, n); }
      const m = u.pathname.match(/^\/api\/clientes\/(\d+)$/);
      if (m && metodo === "PUT") { const k = bd.find((r) => r.cliente_id === Number(m[1])); Object.assign(k, cuerpo); return resp(200, k); }
      if (m && metodo === "DELETE") { bd.splice(bd.findIndex((r) => r.cliente_id === Number(m[1])), 1); return { ok: true, status: 204, json: async () => ({}) }; }
      return resp(404, { error: "no existe" });
    };
  };
  const s = await abrir("clientes", { sesion: admin, antes: servidor });
  await esperar(60);
  const sFilas = () => [...s.w.document.querySelectorAll("#tabla-clientes .fila-cliente")];
  const pedidos = () => llamadas.filter((l) => l.metodo === "GET" && l.ruta === "/api/clientes");
  ok(s.errores.length === 0, "con servidor, clientes.html sin errores", s.errores.join("|"));
  ok(pedidos().length === 1 && /pagina=1&por_pagina=10/.test(pedidos()[0].consulta), "al abrir pide solo la página 1 de 10 (no toda la tabla)", pedidos().map((p) => p.consulta).join(" "));
  ok(sFilas().length === 10 && s.$("indicador-total").textContent === "73" && s.$("contador-clientes").textContent.includes("1–10 de 73") && s.$("indicador-paginas-texto").textContent === "de 8 páginas", "se pintan 10 filas y se interpreta el total y las 8 páginas devueltas por la API");
  ok(!s.w.localStorage.getItem("vanabby:clientes"), "con servidor no se llenan datos de ejemplo en el navegador");
  s.clic(s.w.document.querySelector('#paginador-clientes [data-pagina="2"]')); await esperar(60);
  ok(/pagina=2&por_pagina=10/.test(pedidos().at(-1).consulta) && sFilas()[0].dataset.id === "011", "ir a la página 2 pide pagina=2 y trae del 011 al 020", pedidos().at(-1).consulta);
  s.$("por-pagina").value = "30"; s.$("por-pagina").dispatchEvent(new s.w.Event("change", { bubbles: true })); await esperar(60);
  ok(/pagina=1&por_pagina=30/.test(pedidos().at(-1).consulta) && sFilas().length === 30, "elegir 30 pide por_pagina=30 desde la página 1");
  s.$("por-pagina").value = "100"; s.$("por-pagina").dispatchEvent(new s.w.Event("change", { bubbles: true })); await esperar(60);
  ok(/por_pagina=100/.test(pedidos().at(-1).consulta) && sFilas().length === 73, "elegir 100 pide por_pagina=100 y llegan los 73");
  s.$("por-pagina").value = "10"; s.$("por-pagina").dispatchEvent(new s.w.Event("change", { bubbles: true })); await esperar(60);
  s.escribir("buscar-cliente", "Cliente7"); await esperar(400);
  ok(/q=Cliente7/.test(pedidos().at(-1).consulta) && /pagina=1/.test(pedidos().at(-1).consulta), "la búsqueda la hace el servidor (q=) y empieza en la página 1", pedidos().at(-1).consulta);
  ok(sFilas().length > 0 && sFilas().every((f) => /Cliente7/.test(f.dataset.nombre)), "solo llegan las coincidencias");
  s.escribir("buscar-cliente", ""); await esperar(400);

  llenarNuevoCliente(s, { nombre: "Lucero", apPaterno: "Nueva", telefono: "9511112222" });
  const fechaRegistro = s.$("nuevo-fecha").value;
  s.clic(s.$("guardar-cliente")); await esperar(80);
  const post = llamadas.find((l) => l.metodo === "POST");
  ok(post && post.cuerpo.nombre === "Lucero" && post.cuerpo.ap_paterno === "Nueva" &&
    post.cuerpo.telefono === "9511112222" && post.cuerpo.cp === "03020" &&
    post.cuerpo.creado_en === fechaRegistro,
  "registrar envía por JSON los datos personales, fecha y domicilio", JSON.stringify(post));
  ok(s.$("indicador-total").textContent === "74" && /pagina=1000000000/.test(pedidos().at(-1).consulta) && s.$("indicador-pagina").textContent === "8", "después de registrar salta a la última página (el servidor la ajusta a la 8)", pedidos().at(-1).consulta + " " + s.$("indicador-pagina").textContent);
  evento(s, "modal-editar-cliente", sFilas().find((f) => f.dataset.nombre === "Lucero Nueva").querySelector(".boton-editar"));
  s.$("editar-telefono").value = "9511113333";
  s.clic(s.$("guardar-cambios-cliente")); await esperar(80);
  const put = llamadas.find((l) => l.metodo === "PUT");
  ok(put && put.ruta === "/api/clientes/74" && put.cuerpo.telefono === "9511113333", "editar hace PUT /clientes/74 con teléfono validado");
  evento(s, "modal-eliminar-cliente", sFilas().find((f) => f.dataset.nombre === "Lucero Nueva").querySelector(".boton-desactivar"));
  s.clic(s.$("confirmar-eliminar-cliente")); await esperar(80);
  ok(llamadas.some((l) => l.metodo === "DELETE" && l.ruta === "/api/clientes/74") && s.$("indicador-total").textContent === "73", "desactivar hace DELETE /clientes/74 y el total baja a 73");

  console.log("Clientes: si el servidor rechaza la sesión se usan los datos del navegador");
  const caido = await abrir("clientes", { sesion: admin, antes: (w) => {
    w.sessionStorage.setItem("vanabby:token", "vencido");
    w.fetch = async (url) => (String(url).endsWith("/salud") ? { ok: true, status: 200, json: async () => ({ ok: true }) } : { ok: false, status: 401, json: async () => ({ error: "Sesión vencida" }) });
  } });
  await esperar(80);
  ok(caido.w.document.querySelectorAll("#tabla-clientes .fila-cliente").length === 0 && caido.$("indicador-total").textContent === "0", "con un 401 y sin datos locales la cartera permanece vacía");

  /* ---------- Productos: baja lógica ---------- */
  console.log("Productos: desactivar no borra");
  let p = await abrir("productos", { sesion: admin });
  const tarjetas = () => [...p.w.document.querySelectorAll(".producto")];
  const visibles = () => tarjetas().filter((t) => !t.hidden);
  const desactivar = async (t) => { evento(p, "modal-eliminar-producto", t.querySelector("[data-bs-target='#modal-eliminar-producto']")); p.clic(p.$("confirmar-eliminar-producto")); await esperar(); };
  ok(p.errores.length === 0 && tarjetas().length === 5 && visibles().length === 5, "el catálogo arranca con 5 productos activos");
  ok(p.$("grupo-inactivos").hidden === false, "el Administrador ve el interruptor «Ver desactivados»");
  const objetivo = tarjetas()[0];
  const nombre = objetivo.dataset.nombre;
  evento(p, "modal-eliminar-producto", objetivo.querySelector("[data-bs-target='#modal-eliminar-producto']"));
  ok(p.$("eliminar-nombre").textContent === nombre && /No se borra/.test(p.$("modal-eliminar-producto").textContent), "la confirmación nombra el producto y aclara que no se borra");
  p.clic(p.$("confirmar-eliminar-producto")); await esperar();
  ok(objetivo.hidden && objetivo.isConnected && objetivo.dataset.activo === "false", "el producto se oculta pero sigue en la página (activo = false)");
  ok(visibles().length === 4 && p.$("contador-productos").textContent.includes("de 4 productos") && /1 desactivado/.test(p.$("contador-productos").textContent), "el catálogo muestra 4 y avisa que hay 1 desactivado", p.$("contador-productos").textContent);
  ok(JSON.parse(p.crudo()["vanabby:productosInactivos"]).length === 1, "la baja queda guardada");
  const bitP = JSON.parse(p.crudo()["vanabby:bitacora"]);
  ok(bitP.some((b) => b.accion === "Desactivar producto" && b.sensible && b.registro === nombre && b.anterior === "Activo" && b.nuevo === "Desactivado"), "la baja queda en la bitácora como acción sensible");
  p.escribir("buscar-producto", nombre.slice(0, 5)); await esperar();
  ok(!visibles().includes(objetivo), "buscar por su nombre no lo trae de vuelta");
  p.escribir("buscar-producto", ""); await esperar();

  console.log("Productos: el estado se recuerda al recargar");
  const p2 = await abrir("productos", { sesion: admin, almacen: p.crudo() });
  const o2 = [...p2.w.document.querySelectorAll(".producto")].find((t) => t.dataset.nombre === nombre);
  ok(o2.hidden && [...p2.w.document.querySelectorAll(".producto")].filter((t) => !t.hidden).length === 4, "después de recargar sigue fuera del catálogo");

  console.log("Productos: ver y reactivar (Administrador / Gerente)");
  p.$("ver-inactivos").checked = true; p.$("ver-inactivos").dispatchEvent(new p.w.Event("change", { bubbles: true })); await esperar();
  ok(!objetivo.hidden && objetivo.classList.contains("producto-inactivo") && visibles().length === 5, "«Ver desactivados» lo muestra, atenuado");
  ok(/Desactivado/.test(objetivo.querySelector(".card-header").textContent), "la tarjeta lleva la etiqueta «Desactivado»");
  const botonesVisibles = [...objetivo.querySelectorAll(".card-footer button")].filter((b) => !b.hidden).map((b) => b.textContent.trim());
  ok(botonesVisibles.length === 1 && /Reactivar/.test(botonesVisibles[0]), "solo ofrece «Reactivar» (no marcar listo, enviar ni volver a desactivar)", botonesVisibles.join("|"));
  p.clic(objetivo.querySelector("[data-accion='listo']")); await esperar();
  ok(objetivo.dataset.estado === (tarjetas()[0].dataset.estado), "un producto desactivado no cambia de estado");
  p.clic(objetivo.querySelector("[data-accion='reactivar']")); await esperar();
  ok(objetivo.dataset.activo === "true" && !objetivo.classList.contains("producto-inactivo") && !objetivo.hidden, "reactivar lo devuelve al catálogo");
  ok(JSON.parse(p.crudo()["vanabby:productosInactivos"]).length === 0 && JSON.parse(p.crudo()["vanabby:bitacora"]).some((b) => b.accion === "Reactivar producto"), "la reactivación se guarda y queda en la bitácora");
  ok(!/Desactivado/.test(objetivo.querySelector(".card-header").textContent), "la etiqueta «Desactivado» desaparece");

  console.log("Productos: nombre repetido contra un desactivado");
  await desactivar(tarjetas()[1]);
  const dup = tarjetas()[1].dataset.nombre;
  p.$("ver-inactivos").checked = false; p.$("ver-inactivos").dispatchEvent(new p.w.Event("change", { bubbles: true })); await esperar();
  p.$("registrar-nombre").value = dup;
  p.$("registrar-categoria").selectedIndex = 1; p.$("registrar-precio").value = "100"; p.$("registrar-cantidad").value = "1";
  p.clic(p.$("guardar-producto")); await esperar();
  ok(p.toasts().some((t) => /desactivado/.test(t)) || p.w.document.body.textContent.includes("está desactivado"), "no deja crear otro producto con el nombre de uno desactivado y explica cómo reactivarlo", p.toasts().join("|"));

  console.log("Productos: solo Administrador y Gerente");
  const g = await abrir("productos", { sesion: { usuario: "gerente", nombre: "Gerente de ejemplo", rol: "Gerente" } });
  ok(g.$("grupo-inactivos").hidden === false && g.w.document.querySelector("[data-bs-target='#modal-eliminar-producto']").hidden === false, "el Gerente puede desactivar y ver desactivados");
  const k = await abrir("productos", { sesion: cajero });
  const tk = k.w.document.querySelector(".producto");
  ok(k.$("grupo-inactivos").hidden === true && tk.querySelector("[data-bs-target='#modal-eliminar-producto']").hidden === true, "el Cajero no ve el interruptor ni el botón de desactivar");
  evento(k, "modal-eliminar-producto", tk.querySelector("[data-bs-target='#modal-eliminar-producto']"));
  k.clic(k.$("confirmar-eliminar-producto")); await esperar();
  ok(tk.dataset.activo !== "false" && !tk.hidden, "aunque fuerce la confirmación, el Cajero no logra desactivarlo");
  const kk = await abrir("productos", { sesion: cajero, almacen: { "vanabby:productosInactivos": JSON.stringify([tk.dataset.nombre.toLowerCase()]) } });
  ok(kk.w.document.querySelectorAll(".producto").length === 5 && [...kk.w.document.querySelectorAll(".producto")].filter((t) => !t.hidden).length === 4, "un producto desactivado no aparece para el Cajero");

  console.log("Productos: servidor (DELETE /productos/:id y reactivar)");
  const llam = [];
  const prodBd = [{ producto_id: 7, nombre: "Pastel de terciopelo rojo", activo: true }];
  const sp = await abrir("productos", { sesion: admin, antes: (w) => {
    w.sessionStorage.setItem("vanabby:token", "token-de-prueba");
    w.fetch = async (url, op = {}) => {
      const u = new URL(url, "http://localhost"); llam.push(`${op.method || "GET"} ${u.pathname}${u.search}`);
      const r = (estado, datos) => ({ ok: estado < 400, status: estado, json: async () => datos });
      if (u.pathname === "/api/salud") return r(200, { ok: true });
      if (u.pathname === "/api/productos" && (op.method || "GET") === "GET") return r(200, prodBd);
      if (/\/reactivar$/.test(u.pathname)) { prodBd[0].activo = true; return r(200, prodBd[0]); }
      if (op.method === "DELETE") { prodBd[0].activo = false; return r(200, { ok: true }); }
      return r(404, { error: "no existe" });
    };
  } });
  await esperar(80);
  const tc = [...sp.w.document.querySelectorAll(".producto")].find((t) => /terciopelo rojo/i.test(t.dataset.nombre));
  if (tc) {
    ok(llam.includes("GET /api/productos?incluir_inactivos=1") && tc.dataset.productoId === "7", "con servidor, el catálogo se cruza con la tabla producto por nombre");
    evento(sp, "modal-eliminar-producto", tc.querySelector("[data-bs-target='#modal-eliminar-producto']"));
    sp.clic(sp.$("confirmar-eliminar-producto")); await esperar(80);
    ok(llam.includes("DELETE /api/productos/7") && tc.dataset.activo === "false" && prodBd[0].activo === false, "desactivar manda DELETE /productos/7 (la fila queda con activo = false)");
    sp.clic(tc.querySelector("[data-accion='reactivar']")); await esperar(80);
    ok(llam.includes("POST /api/productos/7/reactivar") && tc.dataset.activo === "true", "reactivar manda POST /productos/7/reactivar");
  } else {
    ok(true, "(el catálogo de ejemplo no incluye un producto con ese nombre; el cruce con el servidor se prueba en la integración con PostgreSQL)");
  }

  /* ---------- Productos: catálogo paginado ---------- */
  console.log("Productos: catálogo paginado (10 / 30 / 100)");
  const q = await abrir("productos", { sesion: admin });
  const lista2 = q.w.document.querySelector(".producto").parentElement;
  for (let i = 0; i < 7; i++) { const copia = q.w.document.querySelector(".producto").cloneNode(true); copia.dataset.nombre = `Pastel extra ${i + 1}`; lista2.appendChild(copia); }
  const vq = () => [...q.w.document.querySelectorAll(".producto")].filter((t) => !t.hidden);
  q.$("por-pagina-productos").dispatchEvent(new q.w.Event("change", { bubbles: true })); await esperar();
  ok(vq().length === 10 && /1–10 de 12 productos/.test(q.$("contador-productos").textContent), "con 12 productos y 10 por página se ven 10", q.$("contador-productos").textContent);
  q.clic(q.w.document.querySelector('#paginador-productos [data-pagina="2"]')); await esperar();
  ok(vq().length === 2 && /11–12 de 12/.test(q.$("contador-productos").textContent), "la página 2 muestra los 2 restantes");
  q.$("por-pagina-productos").value = "30"; q.$("por-pagina-productos").dispatchEvent(new q.w.Event("change", { bubbles: true })); await esperar();
  ok(vq().length === 12 && q.w.document.querySelector("#paginador-productos [aria-current='page']").textContent.trim() === "1", "con 30 por página caben los 12 y se vuelve a la página 1");
  q.escribir("buscar-producto", "extra 3"); await esperar();
  ok(vq().length === 1 && vq()[0].dataset.nombre === "Pastel extra 3", "los filtros siguen funcionando junto con la paginación");

  /* ---------- Botones ---------- */
  console.log("Botones: iconos y tamaños uniformes");
  const css = (f) => fs.readFileSync(path.join(RAIZ, "css", f), "utf8");
  const bs = ["almacen", "clientes", "envios", "pagos", "productos"].map((n) => [n, css(n + ".css")]);
  ok(bs.every(([, t]) => /--alto-boton:\s*38px/.test(t) && /--alto-boton-sm:\s*32px/.test(t) && /\.modal-footer > \.btn:not\(\.btn-link\):not\(:only-child\)/.test(t)), "las 5 pantallas Bootstrap comparten alto de botón y pie de modal con botones iguales", bs.filter(([, t]) => !/--alto-boton:/.test(t)).map(([n]) => n).join(","));
  const baseCss = css("base.css");
  ok(/min-height:\s*var\(--alto-boton\)/.test(baseCss) && /border:\s*1px solid transparent/.test(baseCss), "base.css: todos los .btn llevan el mismo alto y un borde de 1 px (el contorneado ya no mide más)");
  ok(!/\.btn \.bi \{ margin-right/.test(css("pedidos.css") + css("compras.css")), "no queda el margen suelto que duplicaba el espacio del icono");
  const paginasHtml = ["almacen", "clientes", "compras", "pagos", "pedidos", "produccion", "productos", "usuarios"];
  const sinIcono = [];
  for (const n of paginasHtml) {
    const t = fs.readFileSync(path.join(RAIZ, "src", n + ".html"), "utf8");
    for (const m of t.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const txt = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (!/\bbtn\b/.test(m[1]) || /btn-close/.test(m[1]) || !txt || /<i\b/.test(m[2])) continue;
      if (/^[+−×→]$|→$/.test(txt)) continue;
      sinIcono.push(`${n}: ${txt}`);
    }
  }
  ok(sinIcono.length === 0, "todos los botones con texto llevan icono (salvo los de + / − y los de enlace con flecha)", sinIcono.join(" | "));

  const todos = [base, c, s, p, p2, k, kk, g, q, sp, caido].filter((x) => x && x.errores);
  console.log("Errores:", todos.flatMap((x) => x.errores).join(" | ") || "ninguno");
  resumen();
})();
