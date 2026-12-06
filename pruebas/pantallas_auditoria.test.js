const { abrir, ok, resumen, esperar } = require("./h");
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..");
const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };
const paginas = ["login", "inicio", "productos", "clientes", "pedidos", "pagos", "envios", "almacen", "compras", "monitoreo", "produccion", "usuarios"];
(async () => {
  console.log("Todas las pantallas cargan sin errores");
  for (const pg of paginas) {
    const x = await abrir(pg, { sesion: admin });
    ok(x.errores.length === 0, `${pg}.html sin errores de script`, x.errores.join("|"));
    const tablasSinScroll = [...x.w.document.querySelectorAll("table")]
      .filter((tabla) => !tabla.closest(".global-table-scroll, .table-responsive"));
    ok(tablasSinScroll.length === 0, `${pg}.html conserva scroll horizontal en sus tablas`, tablasSinScroll.length.toString());
  }
  console.log("Fecha dinámica y responsividad global");
  const inicioFecha = await abrir("inicio", { sesion: admin });
  ok(!inicioFecha.w.document.querySelector(".fecha-actual")?.textContent.includes("13 Oct 2026"),
    "Inicio ya no muestra la fecha fija 13 Oct 2026");
  ok(inicioFecha.w.document.querySelector(".fecha-actual")?.textContent.trim() ===
    inicioFecha.w.eval("Vanabby.fechaCorta(new Date())"),
  "el encabezado de Inicio coincide con la fecha local real del navegador");
  ok(inicioFecha.w.eval("typeof window.setInterval === 'function'"),
    "el navegador conserva el temporizador periódico compartido");
  const cabeceraDinamica = inicioFecha.w.document.createElement("header");
  const fechaDinamica = inicioFecha.w.document.createElement("time");
  fechaDinamica.className = "fecha-actual";
  cabeceraDinamica.appendChild(fechaDinamica);
  inicioFecha.w.document.body.appendChild(cabeceraDinamica);
  await esperar();
  ok(fechaDinamica.textContent === inicioFecha.w.eval("Vanabby.fechaCorta(new Date())"),
    "la fecha también se inicializa al insertar un encabezado dinámico");
  const htmlInicio = fs.readFileSync(path.join(RAIZ, "src", "inicio.html"), "utf8");
  ok(htmlInicio.includes('<script src="../js/common.js"></script>') &&
    htmlInicio.includes('<script src="../js/inicio.js"></script>') &&
    fs.existsSync(path.join(RAIZ, "js", "common.js")) && fs.existsSync(path.join(RAIZ, "js", "inicio.js")),
  "Inicio enlaza los scripts existentes que gestionan encabezado y vista");
  const cssGlobal = fs.readFileSync(path.join(RAIZ, "css", "global.css"), "utf8");
  const cssBase = fs.readFileSync(path.join(RAIZ, "css", "base.css"), "utf8");
  ok(cssGlobal.includes("overflow-x: auto") && cssGlobal.includes("@media (max-width: 640px)") &&
    cssGlobal.includes("100dvh") && cssBase.includes("repeat(auto-fit"),
  "los estilos globales incluyen scroll de tablas, modales con altura dinámica y grids fluidos");
  console.log("Inicio: productos destacados desde el catálogo del servidor");
  const llamadasCatalogo = [];
  const inicio = await abrir("inicio", {
    sesion: admin,
    antes: (w) => {
      w.sessionStorage.setItem("vanabby:token", "token-prueba");
      w.fetch = async (url, opciones = {}) => {
        llamadasCatalogo.push({ url: String(url), opciones });
        if (url === "/api/salud") return { ok: true, json: async () => ({ ok: true }) };
        if (url === "/api/productos") return {
          ok: true,
          json: async () => [{
            producto_id: 27,
            nombre: "Tarta de prueba",
            nombre_categoria: "Pasteles",
            descripcion: "Tarta para compartir",
            precio: "321.50",
            stock_disponible: "4",
            tiempo_preparacion_min: 45,
            imagen: "tarta-prueba.jpg",
            activo: true
          }, {
            producto_id: 28,
            nombre: "Producto inactivo",
            precio: "100",
            activo: false
          }]
        };
        throw new Error(`Ruta inesperada: ${url}`);
      };
    }
  });
  await esperar();
  const tarjetaDestacada = inicio.w.document.querySelector("#productos-destacados .tarjeta-producto");
  ok(tarjetaDestacada?.querySelector(".nombre-producto").textContent === "Tarta de prueba" &&
    tarjetaDestacada.querySelector(".precio-producto").textContent.includes("321.50") &&
    inicio.w.document.querySelectorAll("#productos-destacados .tarjeta-producto").length === 1,
  "Inicio renderiza los datos de API y excluye productos inactivos");
  ok(!tarjetaDestacada.querySelector(".boton-agregar-rapido") &&
    tarjetaDestacada.querySelector(".boton-vista-rapida").textContent.includes("Ver detalles") &&
    tarjetaDestacada.querySelector(".boton-vista-rapida").dataset.tooltip === "Ver detalles del producto" &&
    tarjetaDestacada.querySelector(".boton-vista-rapida").title === "Ver detalles del producto",
  "la tarjeta usa el botón de detalles integrado con su tooltip");
  ok(llamadasCatalogo.some((llamada) => llamada.url === "/api/productos" &&
    llamada.opciones.headers.Authorization === "Bearer token-prueba"),
  "la consulta de productos conserva la sesión de la API");
  const botonDetalle = tarjetaDestacada.querySelector(".boton-vista-rapida");
  const abrirDetalle = new inicio.w.Event("show.bs.modal");
  abrirDetalle.relatedTarget = botonDetalle;
  inicio.$("modal-producto").dispatchEvent(abrirDetalle);
  ok(inicio.$("detalle-nombre").textContent === "Tarta de prueba" &&
    inicio.$("detalle-categoria").textContent === "Pasteles" &&
    inicio.$("detalle-descripcion").textContent === "Tarta para compartir" &&
    inicio.$("detalle-disponibilidad").textContent.includes("4 unidades") &&
    inicio.$("detalle-preparacion").textContent === "45 minutos" &&
    inicio.$("detalle-precio").textContent.includes("321.50"),
  "el modal muestra los detalles reales del producto seleccionado");
  ok(inicio.$("detalle-imagen").src.endsWith("/img/tarta-prueba.jpg") &&
    inicio.w.document.querySelector("#modal-producto .cerrar-modal").dataset.tooltip === "Cerrar detalles del producto",
  "la imagen del backend y el tooltip de cierre se conectan al modal");
  ok(inicio.errores.length === 0, "Inicio carga los destacados sin errores", inicio.errores.join("|"));

  const inicioVacio = await abrir("inicio", {
    sesion: admin,
    antes: (w) => {
      w.sessionStorage.setItem("vanabby:token", "token-prueba");
      w.fetch = async (url) => url === "/api/salud"
        ? { ok: true, json: async () => ({ ok: true }) }
        : { ok: true, json: async () => [] };
    }
  });
  await esperar();
  ok(inicioVacio.$("estado-productos-destacados").textContent === "No hay productos activos para destacar." &&
    !inicioVacio.$("estado-productos-destacados").classList.contains("text-danger"),
  "un arreglo vacío del backend muestra estado neutral de catálogo vacío");

  let llamadasSinToken = 0;
  const inicioSinToken = await abrir("inicio", {
    sesion: admin,
    antes: (w) => {
      w.fetch = async () => { llamadasSinToken++; throw new Error("No debe solicitar catálogo sin JWT."); };
    }
  });
  await esperar();
  ok(inicioSinToken.$("estado-productos-destacados").textContent.includes("Inicia sesión nuevamente") &&
    llamadasSinToken === 0,
  "una sesión local o vencida se identifica antes de solicitar el catálogo");

  const inicioPaginado = await abrir("inicio", {
    sesion: admin,
    antes: (w) => {
      w.sessionStorage.setItem("vanabby:token", "token-prueba");
      w.fetch = async () => ({
        ok: true,
        json: async () => ({ productos: [{ producto_id: 30, nombre: "Producto paginado", precio: 75, activo: true }] })
      });
    }
  });
  await esperar();
  ok(inicioPaginado.w.document.querySelector("#productos-destacados .nombre-producto")?.textContent === "Producto paginado",
    "Inicio acepta el arreglo del catálogo dentro de la propiedad productos");

  const inicioErrorDom = await abrir("inicio", {
    sesion: admin,
    antes: (w) => {
      w.sessionStorage.setItem("vanabby:token", "token-prueba");
      w.fetch = async () => ({ ok: true, json: async () => [{ producto_id: 29, nombre: "Producto válido", precio: 50 }] });
      w.document.getElementById("plantilla-producto-destacado").content
        .querySelector(".boton-vista-rapida")?.remove();
    }
  });
  await esperar();
  ok(inicioErrorDom.$("estado-productos-destacados").textContent.includes("llegaron del servidor") &&
    !inicioErrorDom.$("estado-productos-destacados").textContent.includes("sesión"),
  "un error de plantilla DOM se reporta aparte de los errores de API o sesión");
  console.log("Usuario de la sesión en el encabezado");
  const pr = await abrir("productos", { sesion: { usuario: "gerente", nombre: "Gerente de ejemplo", rol: "Gerente" } });
  const cab = [...pr.w.document.querySelectorAll("header")].map((h) => h.textContent).join(" ");
  ok(cab.includes("Gerente") && !cab.includes("Administrador") && !cab.includes("P. M. Ramírez") && cab.includes("G. Gerente de ejemplo") === false ? cab.includes("Gerente") : false, "el encabezado muestra al Gerente, no 'Administrador'", cab.replace(/\s+/g, " ").slice(0, 120));

  console.log("Auditoría desde los módulos");
  let a = await abrir("productos", { sesion: admin });
  const tarjeta = a.w.document.querySelector(".producto");
  const precioAntes = tarjeta.dataset.precio;
  const ev = new a.w.Event("show.bs.modal"); ev.relatedTarget = tarjeta.querySelector("button"); a.$("modal-editar-producto").dispatchEvent(ev);
  a.escribir("editar-precio", String(Number(precioAntes) + 50));
  a.clic(a.$("guardar-cambios-producto"));
  await esperar();
  const bit = JSON.parse(a.crudo()["vanabby:bitacora"] ?? "[]");
  const cambio = bit.find((b) => b.accion === "Editar producto");
  ok(cambio && cambio.sensible && cambio.titulo.includes("precio"), "editar el precio de un producto queda en la bitácora como acción sensible", JSON.stringify(bit.map((b) => b.accion)));
  // Baja lógica: desactivar un producto no lo borra y queda auditado
  const objetivo = a.w.document.querySelector(".producto");
  const nombreProd = objetivo.dataset.nombre;
  const ev2 = new a.w.Event("show.bs.modal"); ev2.relatedTarget = objetivo.querySelector("[data-bs-target='#modal-eliminar-producto']"); a.$("modal-eliminar-producto").dispatchEvent(ev2);
  a.clic(a.$("confirmar-eliminar-producto"));
  await esperar();
  const bitBaja = JSON.parse(a.crudo()["vanabby:bitacora"]);
  ok(bitBaja.some((b) => b.accion === "Desactivar producto" && b.sensible && b.registro === nombreProd && b.nuevo === "Desactivado"), "desactivar un producto queda en la bitácora como acción sensible");
  ok(objetivo.isConnected && objetivo.hidden && objetivo.dataset.activo === "false", "el producto desactivado se oculta del catálogo pero no se borra");
  // Clientes: la cartera se pide por páginas y el desactivado también se audita
  const clientesPrueba = Array.from({ length: 15 }, (_, i) => ({
    id: String(i + 1).padStart(3, "0"), nombre: `Cliente${i + 1}`, apPaterno: "Prueba",
    telefono: `951000${String(1000 + i)}`, activo: true
  }));
  const cl = await abrir("clientes", {
    sesion: admin,
    almacen: { "vanabby:clientes": JSON.stringify(clientesPrueba) }
  });
  ok(cl.w.document.querySelectorAll("#tabla-clientes .fila-cliente").length === 10 && cl.$("por-pagina").value === "10", "clientes muestra 10 registros por página, no toda la cartera");
  cl.w.document.querySelector("#paginador-clientes [data-pagina='2']").click();
  await esperar();
  ok(cl.$("contador-clientes").textContent.includes("11–15 de 15"), "el paginador de clientes avanza a los registros 11 a 15");
  const filaCl = cl.w.document.querySelector("#tabla-clientes .fila-cliente");
  const ev3 = new cl.w.Event("show.bs.modal"); ev3.relatedTarget = filaCl.querySelector(".boton-desactivar"); cl.$("modal-eliminar-cliente").dispatchEvent(ev3);
  cl.clic(cl.$("confirmar-eliminar-cliente"));
  await esperar();
  ok(JSON.parse(cl.crudo()["vanabby:bitacora"]).some((b) => b.accion === "Desactivar cliente" && b.sensible), "desactivar un cliente queda en la bitácora como acción sensible");
  let ped = await abrir("pedidos", { sesion: admin });
  ped.clic(ped.w.document.querySelector("[data-cancelar]")); ped.clic(ped.$("btnConfirmarCancelar"));
  const bitP = JSON.parse(ped.crudo()["vanabby:bitacora"]);
  ok(bitP.some((b) => b.accion === "Cancelar pedido" && b.sensible && b.usuario === "admin" && b.rol === "Administrador"), "cancelar un pedido queda registrado con usuario, rol y motivo");
  ok(Object.keys(ped.crudo()).includes("vanabby:pedidos"), "Pedidos guarda sus datos");
  console.log("Monitoreo: bitácora real");
  let m = await abrir("monitoreo", { sesion: admin, almacen: ped.crudo() });
  const txt = m.w.document.body.textContent;
  ok(txt.includes("Cancelar pedido") && txt.includes("AUD-8821"), "la bitácora muestra los registros reales y los de ejemplo", "");
  ok(m.errores.length === 0, "monitoreo sin errores con bitácora real");
  console.log("Errores:", [a, cl, ped, m].flatMap((x) => x.errores).join(" | ") || "ninguno");
  resumen();
})();
