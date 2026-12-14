/* ===== Producción: comandas, registro de unidades y consumo de insumos =====
   Muestra los pedidos por producir, deja ver la receta y, al registrar unidades, descuenta los
   ingredientes del inventario con FEFO. Todo queda en el historial y en la bitácora. */
(() => {
  "use strict";

  const { $, escapar } = Vanabby;

  const ESTADOS_POR_PRODUCIR = ["Pendiente", "En preparación"];
  const CLASE_PRIORIDAD = { Urgente: "badge-red", Normal: "badge-orange", "No urgente": "badge-green" };
  const numero = (n) => String(Math.round(Number(n) * 10000) / 10000);

  let productos = [];
  let listaPedidos = [];

  const nombreDe = (pid) => productos.find((p) => p.id === pid)?.nombre ?? `Producto ${pid}`;
  const recetaDe = (nombre) => productos.find((p) => p.nombre === nombre && p.recetaId);

  const pedidos = () => listaPedidos;
  let listaHistorial = [];
  const historial = () => listaHistorial;

  let productoActual = null;

  const P = Vanabby.paginacion;
  const paginasProduccion = {
    comandas: { pagina: 1, porPagina: P.INICIAL },
    productos: { pagina: 1, porPagina: P.INICIAL },
    historial: { pagina: 1, porPagina: P.INICIAL }
  };

  let fechaPaginaComandas = null;

  function paginarProduccion(lista, clave, pintar) {
    const estado = paginasProduccion[clave];
    const respuesta = P.paginarLista(lista, estado);
    estado.pagina = respuesta.pagina;

    $("contador-pagina-" + clave).textContent =
      `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} registros`;

    P.pintarPaginador($("paginador-" + clave), respuesta, numero => {
      estado.pagina = numero;
      pintar();
    });

    return respuesta.datos;
  }

  const renderizadores = {
    comandas: pintarComandas,
    productos: () => pintarProductos(comandas()),
    historial: pintarHistorial
  };

  Object.keys(paginasProduccion).forEach(clave => {
    $("por-pagina-" + clave).addEventListener("change", e => {
      paginasProduccion[clave].porPagina = P.porPaginaValido(e.target.value);
      paginasProduccion[clave].pagina = 1;
      renderizadores[clave]();
    });
  });

  /* ---------- Comandas ---------- */

  function comandas() {
    const fecha = $("fechaComandas").value;
    return pedidos()
      .filter((p) => ESTADOS_POR_PRODUCIR.includes(p.estado) && (!fecha || p.fecha === fecha))
      .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  }

  function pintarComandas() {
    const lista = comandas();
    const fecha = $("fechaComandas").value;
    if (fecha !== fechaPaginaComandas) {
      paginasProduccion.comandas.pagina = 1;
      fechaPaginaComandas = fecha;
    }
    const visibles = paginarProduccion(lista, "comandas", pintarComandas);
    $("tbodyComandas").innerHTML = visibles.map((p) => `
      <tr>
        <td><strong>${escapar(p.id)}</strong></td>
        <td>${escapar(Vanabby.fechaCortaISO(p.fecha))}<span class="muted small" style="display:block">${escapar(p.hora)}</span></td>
        <td>${escapar(p.modalidad)}</td>
        <td><span class="badge ${CLASE_PRIORIDAD[p.prioridad] ?? "badge-lilac"}">${escapar(p.prioridad)}</span></td>
        <td><ul class="prod-lista">${p.items.map((i) => `<li>${i.cant} × ${escapar(nombreDe(i.pid))}</li>`).join("")}</ul></td>
        <td>${escapar(p.estado)}</td>
      </tr>`).join("") || `<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">No hay pedidos por producir para esta fecha.</td></tr>`;
    $("contadorComandas").textContent = lista.length;
    $("pieComandas").textContent = $("fechaComandas").value ? `Entregas del ${Vanabby.fechaLegibleISO($("fechaComandas").value)}` : "Todos los pedidos pendientes";
    pintarProductos(lista);
  }

  /* ---------- Producir ---------- */

  const producidasHoy = (nombre) => historial()
    .filter((h) => h.fecha === Vanabby.fechaISO() && h.producto === nombre)
    .reduce((suma, h) => suma + h.unidades, 0);

  function pintarProductos(listaComandas) {
    const porProducir = new Map();
    listaComandas.forEach((p) => p.items.forEach((i) => porProducir.set(i.pid, (porProducir.get(i.pid) ?? 0) + i.cant)));
    const visibles = paginarProduccion(productos, "productos", () => pintarProductos(comandas()));
    $("tbodyProductos").innerHTML = visibles.map((p) => {
      const receta = recetaDe(p.nombre);
      return `
        <tr>
          <td><strong>${escapar(p.nombre)}</strong></td>
          <td>${porProducir.get(p.id) ?? 0} uds</td>
          <td>${producidasHoy(p.nombre)} uds</td>
          <td>${receta ? `Receta #${receta.recetaId} · ${receta.rendimiento} uds por tanda` : "Sin receta"}</td>
          <td class="acciones">
            <button class="btn btn-green" data-accion="producir" data-producto="${escapar(p.nombre)}" ${receta ? "" : "disabled"}>Registrar producción</button>
            <button class="btn btn-salmon" data-accion="receta" data-producto="${escapar(p.nombre)}" ${receta ? "" : "disabled"}>Ver receta</button>
          </td>
        </tr>`;
    }).join("");
  }

  function pintarConsumo() {
    const unidades = Number($("pUnidades").value);
    const filas = Number.isInteger(unidades) && unidades >= 1 ? recetaDe(productoActual).ingredientes.map((i) => ({
      insumo: i.nombre,
      unidad: i.unidad,
      cantidad: i.cantidad * unidades / recetaDe(productoActual).rendimiento,
      vigente: i.vigente
    })) : [];
    const faltan = filas.filter((r) => r.vigente < r.cantidad);
    $("tbodyConsumo").innerHTML = filas.map((r) => {
      const vigente = r.vigente;
      const alcanza = vigente >= r.cantidad;
      return `<tr><td>${escapar(r.insumo)}</td><td>${numero(r.cantidad)} ${escapar(r.unidad)}</td><td>${numero(vigente)} ${escapar(r.unidad)}</td>
        <td class="${alcanza ? "ok-texto" : "falta-texto"}">${alcanza ? "Alcanza" : "No alcanza"}</td></tr>`;
    }).join("") || `<tr><td colspan="4" class="muted">Escribe un número entero de unidades.</td></tr>`;
    $("formProducir").querySelector('[type="submit"]').disabled =
      filas.length === 0 || faltan.length > 0;

    $("avisoConsumo").textContent = faltan.length
      ? `Falta existencia vigente de: ${faltan.map((f) => f.insumo).join(", ")}. Registra una entrada de lote en Almacén.`
      : "";
  }

  function abrirProducir(nombre) {
    productoActual = nombre;
    $("tituloProducir").textContent = `Registrar producción: ${nombre}`;
    $("pUnidades").value = 1;
    pintarConsumo();
    Vanabby.abrirModal("modalProducir");
  }

  $("pUnidades").addEventListener("input", pintarConsumo);

  $("formProducir").addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const unidades = Number($("pUnidades").value);
    const producto = recetaDe(productoActual);

    if (!Number.isInteger(unidades) || unidades < 1)
      return Vanabby.toast("Escribe una cantidad válida.", "error");

    if (!producto)
      return Vanabby.toast("El producto no tiene receta.", "error");

    const boton = $("formProducir").querySelector('[type="submit"]');
    if (boton.disabled) return;

    boton.disabled = true;

    const sesion = Vanabby.sesion.actual();
    const empleadoId = Number(sesion?.empleadoId ?? sesion?.empleado_id);

    try {
      await Vanabby.api.post("/produccion", {
        productoId: producto.productoId,
        unidades,
        empleadoId: Number.isInteger(empleadoId) && empleadoId > 0
          ? empleadoId : null
      });

      Vanabby.cerrarModal("modalProducir");

      Vanabby.toast(
        `Producción registrada: ${unidades} × ${producto.nombre}.`,
        "ok"
      );

      await cargarProduccion();

    } catch (error) {
      Vanabby.toast(error.message, "error");
      pintarConsumo();
    }
  });

  /* ---------- Receta (solo consulta) ---------- */

  function verReceta(nombre) {
    const r = recetaDe(nombre);
    if (!r) return;
    $("tituloReceta").textContent = `Receta: ${nombre} (#${r.recetaId})`;
    $("cuerpoReceta").innerHTML = `
      <div class="receta-bloque">
        <p class="muted small">Rinde ${r.rendimiento} ${r.rendimiento === 1 ? "unidad" : "unidades"} por tanda · ${r.tiempoMin} min estimados</p>
        <h4>Ingredientes por tanda</h4>
        <ul>${r.ingredientes.map((i) => `<li>${numero(i.cantidad)} ${escapar(i.unidad)} de ${escapar(i.nombre)}</li>`).join("")}</ul>
        <h4>Pasos</h4>
        <ol>${r.pasos.map((p) => `<li>${escapar(p)}</li>`).join("")}</ol>
      </div>`;
    Vanabby.abrirModal("modalReceta");
  }

  $("tbodyProductos").addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton || boton.disabled) return;
    if (boton.dataset.accion === "producir") abrirProducir(boton.dataset.producto);
    if (boton.dataset.accion === "receta") verReceta(boton.dataset.producto);
  });

  /* ---------- Historial y reporte ---------- */

  function pintarHistorial() {
    const lista = paginarProduccion(historial(), "historial", pintarHistorial);
    $("tbodyHistorial").innerHTML = lista.map((h) => `
      <tr>
        <td>${escapar(Vanabby.fechaCortaISO(h.fecha))}<span class="muted small" style="display:block">${escapar(h.hora)}</span></td>
        <td>${escapar(h.producto)}</td><td>${h.unidades}</td><td>${escapar(h.usuario)}</td>
        <td>${h.consumo.map((c) => `<span class="prod-lote">${escapar(c.insumo)}: ${numero(c.cantidad)} ${escapar(c.unidad)} · lote ${escapar(c.lote)}</span>`).join("")}</td>
      </tr>`).join("") || `<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Aún no se ha registrado producción.</td></tr>`;
  }

  $("btnExportarProduccion").addEventListener("click", () => {
    const lista = historial();
    if (!lista.length) return Vanabby.toast("Aún no hay producción registrada para exportar.");
    const filas = [["Fecha", "Hora", "Producto", "Unidades", "Responsable", "Receta ID", "Insumo", "Lote", "Cantidad consumida", "Unidad"]];
    lista.forEach((h) => h.consumo.forEach((c) => filas.push([h.fecha, h.hora, h.producto, h.unidades, h.usuario, h.recetaId, c.insumo, c.lote, numero(c.cantidad), c.unidad])));
    Vanabby.descargarTexto("produccion_y_consumo_vanabby.csv", Vanabby.aCSV(filas), "text/csv");
    Vanabby.auditar("Exportar reporte de producción", { modulo: "Producción", registro: `${lista.length} registros` });
    Vanabby.toast("Reporte de producción y consumo exportado (CSV).", "ok");
  });

  $("fechaComandas").addEventListener("change", pintarComandas);
  $("btnTodasFechas").addEventListener("click", () => { $("fechaComandas").value = ""; pintarComandas(); });

  Vanabby.bloquearEnvios($("formProducir"));
  async function cargarProduccion() {
    try {
      const [catalogo, comandasBD, historialBD] = await Promise.all([
        Vanabby.api.get("/produccion"),
        Vanabby.api.get("/operaciones/pedidos"),
        Vanabby.api.get("/produccion/historial")
      ]);

      listaHistorial = historialBD;

      productos = catalogo.map((p) => ({
        ...p,
        id: p.productoId
      }));

      listaPedidos = comandasBD
        .filter((p) => [1, 3].includes(p.estadoPedidoId))
        .map((p) => ({
          id: "#PB-" + String(p.pedidoId).padStart(4, "0"),
          fecha: (p.fechaEntregaProgramada ?? "").slice(0, 10),
          hora: (p.fechaEntregaProgramada ?? "").slice(11, 16),
          modalidad: p.envio ? "Envío registrado" : "Sin envío",
          prioridad: p.nombrePrioridad,
          estado: p.estadoPedidoId === 3 ? "En preparación" : "Pendiente",
          items: p.detalles.map((d) => ({
            pid: d.productoId,
            cant: d.cantidad
          }))
        }));

      pintarComandas();
      pintarHistorial();

    } catch (error) {
      Vanabby.toast(error.message, "error");
    }
  }

  $("formProducir").querySelector('[type="submit"]').disabled = true;

  cargarProduccion();
})();
