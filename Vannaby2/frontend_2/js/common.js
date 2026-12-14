/* ===== VANABBY · Utilidades compartidas =====
   Se carga en TODAS las pantallas (antes del script propio de cada página).
   Reúne lo que antes estaba copiado en cada archivo: formato de fechas y
   moneda, escape de HTML, normalización de texto, cambio de vistas,
   filtrado de tablas, almacenamiento local, modales y avisos. */
const Vanabby = (() => {
  "use strict";

  const PREFIJO_ALMACEN = "vanabby:";
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const ENTIDADES_HTML = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const SELECTOR_FOCO = "[autofocus], input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])";

  const formatoFechaMx = new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" });
  const formatosMoneda = new Map();
  const focoAnterior = new WeakMap();

  /* ---------- DOM y texto ---------- */

  const $ = (id) => document.getElementById(id);

  /* Escapa texto antes de insertarlo con innerHTML (evita inyección de HTML). */
  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ENTIDADES_HTML[c]);
  }

  /* Minúsculas, sin acentos y sin espacios sobrantes: para búsquedas. */
  function normalizar(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  /* Asigna textContent a varios elementos: { idElemento: "campoDelDataset" }. */
  function rellenarTextos(mapa, datos, vacio = "—") {
    for (const [id, campo] of Object.entries(mapa)) {
      const el = $(id);
      if (el) el.textContent = datos[campo] ?? vacio;
    }
  }

  /* Igual que rellenarTextos, pero para campos de formulario (value). */
  function rellenarCampos(mapa, datos) {
    for (const [id, campo] of Object.entries(mapa)) {
      const el = $(id);
      if (el) el.value = datos[campo] ?? "";
    }
  }

  /* Muestra una sola vista: las demás (clase) se ocultan con d-none. */
  function cambiarVista(clase, nombre, { suave = true } = {}) {
    document.querySelectorAll(`.${clase}`).forEach((vista) => {
      vista.classList.toggle("d-none", vista.id !== `vista-${nombre}`);
    });
    window.scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
  }

  /* Oculta/muestra filas según un predicado y devuelve cuántas quedaron visibles. */
  function filtrarFilas(filas, predicado) {
    let visibles = 0;
    filas.forEach((fila) => {
      const coincide = Boolean(predicado(fila));
      fila.hidden = !coincide;
      if (coincide) visibles++;
    });
    return visibles;
  }

  /* Los formularios son demostraciones visuales: no deben recargar la página. */
  function bloquearEnvios(excluir = null) {
    document.querySelectorAll("form").forEach((formulario) => {
      if (formulario === excluir) return;
      formulario.addEventListener("submit", (evento) => evento.preventDefault());
    });
  }

  /* ---------- Fechas ---------- */

  const dosDigitos = (n) => String(n).padStart(2, "0");

  /* Fecha LOCAL en formato AAAA-MM-DD (toISOString() usa UTC y adelanta el día por la tarde). */
  function fechaISO(fecha = new Date()) {
    return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
  }

  /* Convierte AAAA-MM-DD en Date local (o null si no es válida). */
  function fechaDesdeISO(iso) {
    const [anio, mes, dia] = String(iso ?? "").split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }

  /* DD Mmm AAAA, usando la fecha local del navegador. */
  function fechaCorta(fecha = new Date()) {
    const mes = MESES[fecha.getMonth()] ?? "";
    const mesMayuscula = mes ? `${mes.charAt(0).toUpperCase()}${mes.slice(1).toLowerCase()}` : "";
    return `${dosDigitos(fecha.getDate())} ${mesMayuscula} ${fecha.getFullYear()}`;
  }

  function fechaCortaISO(iso, vacio = "—") {
    const fecha = fechaDesdeISO(iso);
    return fecha ? fechaCorta(fecha) : vacio;
  }

  /* "13 oct 2026" */
  function fechaLegibleISO(iso, vacio = "No registrada") {
    const fecha = fechaDesdeISO(iso);
    return fecha ? formatoFechaMx.format(fecha) : vacio;
  }

  /* ---------- Moneda ---------- */

  function moneda(cantidad, decimales = 2) {
    if (!formatosMoneda.has(decimales)) {
      formatosMoneda.set(decimales, new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales,
      }));
    }
    const valor = Number(cantidad);
    /* Number.isFinite evita "NaN"; "!== 0" evita el "-$0.00" que produce -0. */
    return formatosMoneda.get(decimales).format(Number.isFinite(valor) && valor !== 0 ? valor : 0);
  }

  /* ---------- Almacenamiento local ---------- */

  function guardar(clave, valor) {
    try {
      localStorage.setItem(PREFIJO_ALMACEN + clave, JSON.stringify(valor));
      return true;
    } catch {
      return false; // sin almacenamiento disponible (modo privado, cuota llena)
    }
  }

  /* esValido descarta datos dañados o con otra forma (p. ej. exige un arreglo). */
  function cargar(clave, porDefecto, esValido = () => true) {
    try {
      const crudo = localStorage.getItem(PREFIJO_ALMACEN + clave);
      if (crudo === null) return porDefecto;
      const valor = JSON.parse(crudo);
      return esValido(valor) ? valor : porDefecto;
    } catch {
      return porDefecto;
    }
  }

  /* ---------- Modales propios (los de Bootstrap usan su API) ---------- */

  function abrirModal(id) {
    const modal = $(id);
    if (!modal) return;
    focoAnterior.set(modal, document.activeElement);
    modal.hidden = false;
    modal.querySelector(SELECTOR_FOCO)?.focus();
  }

  function cerrarElemento(modal) {
    if (modal.hidden) return;
    modal.hidden = true;
    const previo = focoAnterior.get(modal);
    if (previo && previo.isConnected) previo.focus();
    focoAnterior.delete(modal);
  }

  function cerrarModal(id) {
    const modal = $(id);
    if (modal) cerrarElemento(modal);
  }

  /* ---------- Avisos ---------- */

  /* Las pantallas con Bootstrap no tienen los estilos .toast propios (en Bootstrap
     .toast está oculto por defecto), así que ahí el aviso lleva estilos en línea. */
  const usaBootstrap = () => Boolean(document.querySelector('link[href*="bootstrap"], script[src*="bootstrap"]'));
  const verde = ["#cfeedd", "#1b7a4b", "#b7e5cb"];
  const ESTILOS_AVISO = {
    ok: verde, crear: verde,
    actualizar: ["#dbe8fd", "#1f5fbf", "#c3d8f9"],
    estado: ["#fde9c4", "#a05a00", "#f6dba0"],
    eliminar: ["#fcd9d9", "#c0262d", "#f5bcbc"],
    error: ["#c0262d", "#ffffff", "transparent"],
    "": ["#ffffff", "#1f1b2e", "#e7e5ee"],
  };

  function toast(mensaje, tipo = "") {
    let contenedor = $("toasts");
    if (!contenedor) {
      contenedor = document.createElement("div");
      contenedor.id = "toasts";
      contenedor.setAttribute("role", "status");
      contenedor.setAttribute("aria-live", "polite");
      if (usaBootstrap()) {
        contenedor.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2000;display:flex;flex-direction:column;gap:8px;max-width:360px";
      }
      document.body.appendChild(contenedor);
    }
    const aviso = document.createElement("div");
    aviso.textContent = mensaje;
    if (usaBootstrap()) {
      const [fondo, texto, borde] = ESTILOS_AVISO[tipo] ?? ESTILOS_AVISO[""];
      aviso.style.cssText = `display:flex;align-items:center;gap:10px;min-width:220px;padding:11px 16px 11px 14px;border-radius:10px;font-size:13px;font-weight:600;border:1px solid ${borde};box-shadow:0 6px 18px rgba(0,0,0,.14);background:${fondo};color:${texto}`;
      const punto = document.createElement("span");
      punto.style.cssText = `width:8px;height:8px;min-width:8px;border-radius:50%;background:${texto}`;
      aviso.prepend(punto);
    } else {
      aviso.className = `toast ${tipo}`.trim();
    }
    contenedor.appendChild(aviso);
    setTimeout(() => aviso.remove(), 3500);
  }

  /* Descarga un archivo de texto generado en el navegador (CSV, XML, etc.). */
  function descargarTexto(nombre, contenido, tipo = "text/plain") {
    const url = URL.createObjectURL(new Blob(["\ufeff", contenido], { type: `${tipo};charset=utf-8` }));
    const enlace = Object.assign(document.createElement("a"), { href: url, download: nombre });
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* Convierte filas (arreglo de arreglos) en CSV; neutraliza fórmulas de Excel. */
  function aCSV(filas) {
    const celda = (c) => {
      const texto = String(c ?? "");
      return `"${(/^[=+\-@\t\r]/.test(texto) ? "'" + texto : texto).replace(/"/g, '""')}"`;
    };
    return filas.map((f) => f.map(celda).join(",")).join("\n");
  }

  /* Cierra un modal de Bootstrap (si Bootstrap cargó). */
  function cerrarModalBootstrap(elemento) {
    if (typeof bootstrap !== "undefined" && elemento) bootstrap.Modal.getInstance(elemento)?.hide();
  }

  /* ---------- Imagen provisional cuando falta un archivo de /img ---------- */

  function activarImagenProvisional() {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 250">
        <rect width="600" height="250" fill="#f0edf6"/>
        <text x="300" y="115" text-anchor="middle" font-family="Arial" font-size="22" fill="#673ab7">Repostería Vanabby</text>
        <text x="300" y="150" text-anchor="middle" font-family="Arial" font-size="16" fill="#777">Imagen pendiente</text>
      </svg>`;
    const ruta = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    const sustituir = (imagen) => {
      if (imagen.dataset.provisional === "true") return; // evita un bucle si el reemplazo fallara
      imagen.dataset.provisional = "true";
      imagen.src = ruta;
    };

    /* Fallos futuros (el evento "error" no burbujea: se escucha en captura)… */
    document.addEventListener("error", (evento) => {
      if (evento.target instanceof HTMLImageElement) sustituir(evento.target);
    }, true);

    /* …y fallos que ocurrieron antes de que se registrara el escuchador. */
    document.querySelectorAll("img[src]").forEach((imagen) => {
      if (imagen.complete && imagen.naturalWidth === 0) sustituir(imagen);
    });
  }

  /* ---------- QR ilustrativo (no funcional), generado con una semilla ---------- */

  function qr(semilla = "VANABBY", tam = 21) {
    let estado = 0;
    for (const c of semilla) estado = (estado * 31 + c.charCodeAt(0)) >>> 0;
    const aleatorio = () => ((estado = (estado * 1664525 + 1013904223) >>> 0) / 4294967296);

    const px = 4;
    const limite = tam - 7;
    let rectas = "";

    for (let y = 0; y < tam; y++) {
      for (let x = 0; x < tam; x++) {
        const esquina = (x < 7 && y < 7) || (x >= limite && y < 7) || (x < 7 && y >= limite);
        let encendido;
        if (esquina) {
          /* Posición dentro del cuadro localizador de 7×7. */
          const bx = x >= limite ? x - limite : x;
          const by = y >= limite ? y - limite : y;
          encendido = bx === 0 || bx === 6 || by === 0 || by === 6 || (bx >= 2 && bx <= 4 && by >= 2 && by <= 4);
        } else {
          encendido = aleatorio() > 0.5;
        }
        if (encendido) rectas += `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}"/>`;
      }
    }
    const lado = tam * px;
    return `<svg viewBox="0 0 ${lado} ${lado}" width="96" height="96" fill="#111" shape-rendering="crispEdges" role="img" aria-label="Código QR ilustrativo">${rectas}</svg>`;
  }

  /* ---------- Paginación ----------
     Misma regla que el servidor (GET /api/clientes?pagina=&por_pagina=&q=, que usa LIMIT/OFFSET en PostgreSQL):
     solo 10, 30 o 100 registros por página, página mínima 1 y página máxima = la última que exista. */

  const POR_PAGINA_OPCIONES = [10, 30, 100];
  const POR_PAGINA_INICIAL = 10;

  const porPaginaValido = (n) => (POR_PAGINA_OPCIONES.includes(Number(n)) ? Number(n) : POR_PAGINA_INICIAL);

  /* Arma la respuesta { datos, total, pagina, por_pagina, paginas, desde, hasta } con la misma forma que el servidor. */
  function armarPagina(datos, total, { pagina = 1, porPagina = POR_PAGINA_INICIAL } = {}) {
    const tam = porPaginaValido(porPagina);
    const paginas = Math.max(1, Math.ceil(total / tam));
    const actual = Math.min(Math.max(1, Math.floor(Number(pagina)) || 1), paginas);
    return {
      datos, total, pagina: actual, por_pagina: tam, paginas,
      desde: total ? (actual - 1) * tam + 1 : 0,
      hasta: Math.min(actual * tam, total),
    };
  }

  /* Corta una lista ya filtrada en la página pedida (equivale a LIMIT/OFFSET). */
  function paginarLista(lista, opciones = {}) {
    const meta = armarPagina([], lista.length, opciones);
    return { ...meta, datos: lista.slice(meta.desde ? meta.desde - 1 : 0, meta.hasta) };
  }

  /* Números del paginador con huecos (null = "…"): [1, null, 4, 5, 6, null, 20]. */
  function numerosDePagina(actual, paginas, vecinos = 1) {
    const numeros = [];
    for (let n = 1; n <= paginas; n++) {
      if (n === 1 || n === paginas || Math.abs(n - actual) <= vecinos) numeros.push(n);
      else if (numeros[numeros.length - 1] !== null) numeros.push(null);
    }
    return numeros;
  }

  /* Dibuja el paginador de Bootstrap dentro de <nav>. alCambiar(n) se llama al elegir otra página. */
  function pintarPaginador(nav, { pagina, paginas }, alCambiar) {
    if (!nav) return;
    const boton = (n, texto, { activo = false, inactivo = false, etiqueta = "" } = {}) => `
      <li class="page-item${activo ? " active" : ""}${inactivo ? " disabled" : ""}"${activo ? ' aria-current="page"' : ""}>
        <button type="button" class="page-link" data-pagina="${n}"${inactivo || activo ? " disabled" : ""}${etiqueta ? ` aria-label="${etiqueta}"` : ""}>${texto}</button>
      </li>`;
    const hueco = '<li class="page-item disabled"><span class="page-link" aria-hidden="true">…</span></li>';

    nav.innerHTML = `<ul class="pagination pagination-sm mb-0">
      ${boton(pagina - 1, '<i class="bi bi-chevron-left" aria-hidden="true"></i> Anterior', { inactivo: pagina <= 1, etiqueta: "Página anterior" })}
      ${numerosDePagina(pagina, paginas).map((n) => (n === null ? hueco : boton(n, n, { activo: n === pagina, etiqueta: `Página ${n}` }))).join("")}
      ${boton(pagina + 1, 'Siguiente <i class="bi bi-chevron-right" aria-hidden="true"></i>', { inactivo: pagina >= paginas, etiqueta: "Página siguiente" })}
    </ul>`;

    if (!nav.dataset.paginadorActivo) {
      nav.dataset.paginadorActivo = "1";
      nav.addEventListener("click", (evento) => {
        const destino = evento.target.closest("button[data-pagina]");
        if (destino && !destino.disabled) nav._alCambiar?.(Number(destino.dataset.pagina));
      });
    }
    nav._alCambiar = alCambiar;
  }

  /* ---------- Seguridad: usuarios, roles, sesión y bitácora ---------- */

  /* Módulos (páginas) a los que entra cada rol. "inicio" siempre está permitido. */
  const MODULOS_POR_ROL = {
    "Administrador": ["productos", "clientes", "pagos", "envios", "almacen", "compras", "monitoreo", "pedidos", "produccion", "usuarios"],
    "Gerente": [],
    "Repostero": ["almacen", "compras"],
    "Cajero": ["clientes", "pedidos", "pagos"],
    "Supervisor": [],
    "Marketing": [],
    "Repartidor": ["envios"],
  };
  const MAX_INTENTOS = 3;
  const CLAVE_SESION = "vanabby:sesion";
  const CLAVE_USUARIO_PLANO = "vanabby:usuario";

  /* Usuarios de demostración (la clave se guarda cifrada con SHA-256 y sal por usuario). */
  const USUARIOS_DEMO = [
    { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador", clave: "vanabby" },
    { usuario: "gerente", nombre: "Gerente de ejemplo", rol: "Gerente", clave: "gerente" },
    { usuario: "vendedor", nombre: "Cajero de ejemplo", rol: "Cajero", clave: "pastel" },
    { usuario: "almacen", nombre: "Repostero de ejemplo", rol: "Repostero", clave: "harina" },
    { usuario: "repartidor", nombre: "Repartidor de ejemplo", rol: "Repartidor", clave: "ruta" },
  ];

  /* SHA-256 síncrono (las constantes se derivan de los primeros primos, como define el estándar). */
  function sha256(texto) {
    const primos = [];
    for (let n = 2; primos.length < 64; n++) if (primos.every((p) => n % p)) primos.push(n);
    const fraccion = (x) => ((x % 1) * 4294967296) >>> 0;
    const K = primos.map((p) => fraccion(Math.cbrt(p)));
    let H = primos.slice(0, 8).map((p) => fraccion(Math.sqrt(p)));
    const bytes = [...new TextEncoder().encode(texto)];
    const bits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bits >>> (i * 8)) & 255);
    const rotar = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) {
        w[i] = ((bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotar(w[i - 15], 7) ^ rotar(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotar(w[i - 2], 17) ^ rotar(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotar(e, 6) ^ rotar(e, 11) ^ rotar(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rotar(a, 2) ^ rotar(a, 13) ^ rotar(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) >>> 0);
    }
    return H.map((v) => v.toString(16).padStart(8, "0")).join("");
  }

  const hashClave = (usuario, clave) => sha256(`vanabby:${String(usuario).toLowerCase()}:${clave}`);

  function borrar(clave) {
    try { localStorage.removeItem(PREFIJO_ALMACEN + clave); } catch { /* sin almacenamiento */ }
  }

  function usuariosCargar() {
    let lista = cargar("usuarios", null, (v) => Array.isArray(v) && v.length > 0);
    if (!lista) {
      lista = USUARIOS_DEMO.map((u, i) => ({
        id: i + 1, usuario: u.usuario, nombre: u.nombre, rol: u.rol, hash: hashClave(u.usuario, u.clave),
        activo: true, bloqueado: false, intentos: 0, motivo: "", fechaBloqueo: "",
      }));
      guardar("usuarios", lista);
    }
    return lista;
  }

  const usuariosGuardar = (lista) => guardar("usuarios", lista);
  const usuarioPorNombre = (nombre) => usuariosCargar().find((u) => normalizar(u.usuario) === normalizar(nombre)) ?? null;
  /* Intenta iniciar sesión. Devuelve { ok, usuario } o { ok: false, error, intentos? }. */
  function validarAcceso(nombre, clave) {
    const lista = usuariosCargar();
    const u = lista.find((x) => normalizar(x.usuario) === normalizar(nombre));
    if (!u || !u.activo) return { ok: false, error: "Usuario o contraseña incorrectos." };
    if (u.bloqueado) {
      return { ok: false, bloqueado: true, error: "La cuenta está bloqueada. Pide al administrador que la desbloquee." };
    }
    if (u.hash !== hashClave(u.usuario, clave)) {
      u.intentos = (u.intentos ?? 0) + 1;
      if (u.intentos >= MAX_INTENTOS) {
        u.bloqueado = true;
        u.motivo = `${MAX_INTENTOS} intentos fallidos de acceso`;
        u.fechaBloqueo = new Date().toISOString();
        usuariosGuardar(lista);
        return { ok: false, bloqueado: true, nuevoBloqueo: true, usuario: u, error: `Cuenta bloqueada tras ${MAX_INTENTOS} intentos fallidos. Pide al administrador que la desbloquee.` };
      }
      usuariosGuardar(lista);
      return { ok: false, usuario: u, intentos: u.intentos, error: `Usuario o contraseña incorrectos (${u.intentos} de ${MAX_INTENTOS} intentos).` };
    }
    u.intentos = 0;
    usuariosGuardar(lista);
    return { ok: true, usuario: u };
  }

  /* ----- Sesión (dura mientras la pestaña esté abierta) ----- */

  function sesionActual() {
    try {
      const datos = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
      return datos && datos.usuario ? datos : null;
    } catch {
      return null;
    }
  }

  function iniciarSesion(u) {
    try {
      sessionStorage.setItem(CLAVE_SESION, JSON.stringify({
        empleadoId: u.id ?? u.empleadoId,
        usuario: u.usuario,
        nombre: u.nombre,
        rol: u.rol,
        rolBD: u.rolBD
      }));
      sessionStorage.setItem(CLAVE_USUARIO_PLANO, u.usuario);
    } catch { /* sin almacenamiento: no hay sesión */ }
  }

  function cerrarSesion() {
    try {
      sessionStorage.removeItem(CLAVE_SESION);
      sessionStorage.removeItem(CLAVE_USUARIO_PLANO);
      sessionStorage.removeItem("vanabby:token");
    } catch { /* nada que limpiar */ }
  }

  const paginaActual = () => location.pathname.split("/").pop().replace(/\.html$/i, "") || "inicio";

  function puedeAcceder(rol, pagina) {
    if (pagina === "inicio" || pagina === "login") return true;
    return (MODULOS_POR_ROL[rol] ?? []).includes(pagina);
  }

  /* Cada rol entra solo a sus módulos: sin sesión → login; sin permiso → inicio. */
  function exigirAcceso() {
    const pagina = paginaActual();
    if (pagina === "login") return true;
    const sesion = sesionActual();
    if (!sesion) {
      location.replace("login.html");
      return false;
    }
    if (!puedeAcceder(sesion.rol, pagina)) {
      try { sessionStorage.setItem("vanabby:aviso", `Tu rol (${sesion.rol}) no tiene acceso a ese módulo.`); } catch { /* sin aviso */ }
      location.replace("inicio.html");
      return false;
    }
    return true;
  }

  /* ----- Bitácora de auditoría (acciones críticas del sistema) ----- */

  const MAX_BITACORA = 300;

  function dispositivo() {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const navegador = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Navegador";
    const sistema = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "—";
    return `${navegador} · ${sistema}`;
  }

  const NOMBRES_MODULO = {
    productos: "Productos", clientes: "Clientes", pagos: "Pagos", envios: "Envíos", almacen: "Almacén", compras: "Compras",
    monitoreo: "Monitoreo", pedidos: "Pedidos", produccion: "Producción", usuarios: "Usuarios", login: "Acceso", inicio: "Inicio",
  };

  /* Guarda quién hizo qué, cuándo y qué cambió. "sensible" resalta cambios de precio, bloqueos, cancelaciones, etc. */
  function auditar(accion, { modulo, registro = "—", antes = "—", despues = "—", sensible = false, titulo, usuario } = {}) {
    const sesion = sesionActual();
    const ahora = new Date();
    const numero = cargar("bitacoraSiguiente", 1, Number.isInteger);
    const lista = cargar("bitacora", [], Array.isArray);
    lista.unshift({
      id: `AUD-${String(numero).padStart(4, "0")}`,
      iso: ahora.toISOString(),
      fecha: fechaCorta(ahora),
      hora: `${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}`,
      usuario: usuario ?? sesion?.usuario ?? "anónimo",
      rol: sesion?.rol ?? "—",
      modulo: modulo ?? NOMBRES_MODULO[paginaActual()] ?? paginaActual(),
      accion, registro: String(registro), anterior: String(antes), nuevo: String(despues),
      ip: "N/D (navegador)", dispositivo: dispositivo(), sensible, titulo: titulo ?? accion,
    });
    guardar("bitacora", lista.slice(0, MAX_BITACORA));
    guardar("bitacoraSiguiente", numero + 1);
  }

  const bitacoraCargar = () => cargar("bitacora", [], Array.isArray);

  /* ---------- Reglas compartidas de inventario ---------- */

  /* Disponible si existencia ≥ mínimo; Bajo si es menor; Crítico si llega a la mitad del mínimo o menos. */
  function estadoInsumo(existencia, minimo) {
    const e = Number(existencia);
    const m = Number(minimo);
    if (e <= m * 0.5) return "Crítico";
    if (e < m) return "Bajo";
    return "Disponible";
  }

  /* ---------- Usuario en pantalla ---------- */

  function nombreCorto(nombre) {
    const partes = String(nombre ?? "").trim().split(/\s+/).filter(Boolean);
    if (partes.length < 2) return partes[0] ?? "";
    return `${partes.slice(0, -1).map((p) => `${p[0]}.`).join(" ")} ${partes[partes.length - 1]}`;
  }

  /* Cambia el usuario y el rol que las pantallas traían escritos de ejemplo por los de la sesión. */
  function pintarUsuario() {
    const sesion = sesionActual();
    if (!sesion) return;
    const corto = nombreCorto(sesion.nombre);
    document.querySelectorAll("strong, small, dd").forEach((el) => {
      const texto = el.textContent.trim();
      if (el.children.length === 0 && texto === "P. M. Ramírez") el.textContent = corto;
      else if (el.children.length === 0 && texto === "Administrador") el.textContent = sesion.rol;
    });
    document.querySelectorAll("h1, h2").forEach((titulo) => {
      const recorrido = document.createTreeWalker(titulo, NodeFilter.SHOW_TEXT);
      for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
        nodo.nodeValue = nodo.nodeValue.replace(/Pablo Mata Ram[ií]rez|P\. M\. Ram[ií]rez/g, sesion.nombre);
      }
    });
  }

  /* ---------- Inicio común ---------- */

  function pintarFechaActual() {
    const hoy = new Date();
    const texto = fechaCorta(hoy);
    const iso = fechaISO(hoy);
    const actualizar = (elemento) => {
      if (elemento.dateTime !== iso) elemento.dateTime = iso;
      if (elemento.textContent !== texto) elemento.textContent = texto;
    };

    /* Pantallas con estilos propios (compras, pedidos, monitoreo). */
    const corta = $("fechaActual");
    if (corta) actualizar(corta);

    /* Pantallas con Bootstrap. */
    const legible = $("fecha-actual");
    if (legible) actualizar(legible);

    /* El Inicio usa esta clase en lugar del id usado por las demás vistas. */
    document.querySelectorAll(".fecha-actual").forEach(actualizar);
  }

  function terminarSesion() {
    auditar("Cierre de sesión", { modulo: "Acceso" });
    cerrarSesion();
  }

  function init() {
    pintarFechaActual();
    window.setInterval(pintarFechaActual, 60 * 1000);
    if (typeof MutationObserver !== "undefined" && document.documentElement) {
      const observadorFecha = new MutationObserver((mutaciones) => {
        if (mutaciones.some((mutacion) =>
          [...mutacion.addedNodes].some((nodo) =>
            nodo.nodeType === Node.ELEMENT_NODE &&
            (nodo.matches?.("time.fecha-actual, time#fecha-actual, time#fechaActual") ||
              nodo.querySelector?.("time.fecha-actual, time#fecha-actual, time#fechaActual"))
          ))) {
          pintarFechaActual();
        }
      });
      observadorFecha.observe(document.documentElement, { childList: true, subtree: true });
    }
    pintarUsuario();

    /* El aviso de "sin acceso" se muestra en Inicio, que es a donde se redirige. */
    if (paginaActual() === "inicio") {
      try {
        const aviso = sessionStorage.getItem("vanabby:aviso");
        if (aviso) {
          sessionStorage.removeItem("vanabby:aviso");
          toast(aviso, "error");
        }
      } catch { /* sin aviso */ }
    }

    const salir = $("btnSalir");
    if (salir) {
      salir.addEventListener("click", () => {
        if (confirm("¿Deseas cerrar sesión?")) {
          terminarSesion();
          location.href = "login.html";
        }
      });
    }

    /* Los enlaces de "cerrar sesión" (a login.html) también terminan la sesión. */
    document.addEventListener("click", (e) => {
      const enlace = e.target.closest("a[href$='login.html']");
      if (enlace && paginaActual() !== "login" && sesionActual()) terminarSesion();
    });

    /* Cierre de modales: botón [data-close], clic en el fondo y tecla Esc */
    document.addEventListener("click", (e) => {
      const cerrar = e.target.closest("[data-close]");
      if (cerrar) cerrarModal(cerrar.dataset.close);
      if (e.target.classList.contains("modal-overlay")) cerrarElemento(e.target);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-overlay:not([hidden])").forEach(cerrarElemento);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  return {
    meses: MESES,
    $, escapar, normalizar, rellenarTextos, rellenarCampos,
    cambiarVista, filtrarFilas, bloquearEnvios,
    fechaISO, fechaDesdeISO, fechaCorta, fechaCortaISO, fechaLegibleISO,
    moneda, guardar, cargar,
    paginacion: { OPCIONES: POR_PAGINA_OPCIONES, INICIAL: POR_PAGINA_INICIAL, porPaginaValido, armarPagina, paginarLista, numerosDePagina, pintarPaginador },
    abrirModal, cerrarModal, cerrarModalBootstrap, toast, descargarTexto, aCSV,
    activarImagenProvisional, qr,
    borrar, sha256, MAX_INTENTOS, MODULOS_POR_ROL,
    usuarios: { listar: usuariosCargar, guardar: usuariosGuardar, buscar: usuarioPorNombre, validar: validarAcceso, hashClave },
    sesion: { actual: sesionActual, iniciar: iniciarSesion, cerrar: cerrarSesion, puedeAcceder },
    auditar, bitacora: bitacoraCargar, estadoInsumo, nombreCorto,
  };
})();
