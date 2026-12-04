/* ===== Producción: comandas, registro de unidades y consumo de insumos =====
   Muestra los pedidos por producir, deja ver la receta y, al registrar unidades, descuenta los
   ingredientes del inventario con FEFO. Todo queda en el historial y en la bitácora. */
(() => {
  "use strict";

  const { $, escapar } = Vanabby;

  const ESTADOS_POR_PRODUCIR = ["Pendiente", "En preparación"];
  const CLASE_PRIORIDAD = { Urgente: "badge-red", Normal: "badge-orange", "No urgente": "badge-green" };
  const MAX_HISTORIAL_VISIBLE = 15;
  const numero = (n) => String(Math.round(Number(n) * 10000) / 10000);

  const nombreDe = (pid) => Recetas.PRODUCTOS.find((p) => p.id === pid)?.nombre ?? `Producto ${pid}`;
  const pedidos = () => Vanabby.cargar("pedidos", DatosDemo.pedidos, Array.isArray);
  const historial = () => Vanabby.cargar("produccion", [], Array.isArray);

  let productoActual = null;

  /* ---------- Comandas ---------- */

  function comandas() {
    const fecha = $("fechaComandas").value;
    return pedidos()
      .filter((p) => ESTADOS_POR_PRODUCIR.includes(p.estado) && (!fecha || p.fecha === fecha))
      .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  }

  function pintarComandas() {
    const lista = comandas();
    $("tbodyComandas").innerHTML = lista.map((p) => `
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
    $("tbodyProductos").innerHTML = Recetas.PRODUCTOS.map((p) => {
      const receta = Recetas.obtener(p.nombre);
      return `
        <tr>
          <td><strong>${escapar(p.nombre)}</strong></td>
          <td>${porProducir.get(p.id) ?? 0} uds</td>
          <td>${producidasHoy(p.nombre)} uds</td>
          <td>${receta ? `Versión ${receta.version} · ${receta.rendimiento} uds por tanda` : "Sin receta"}</td>
          <td class="acciones">
            <button class="btn btn-green" data-accion="producir" data-producto="${escapar(p.nombre)}" ${receta ? "" : "disabled"}>Registrar producción</button>
            <button class="btn btn-salmon" data-accion="receta" data-producto="${escapar(p.nombre)}" ${receta ? "" : "disabled"}>Ver receta</button>
          </td>
        </tr>`;
    }).join("");
  }

  function pintarConsumo() {
    const unidades = Number($("pUnidades").value);
    const filas = Number.isInteger(unidades) && unidades >= 1 ? Recetas.requerimientos(productoActual, unidades) : [];
    const faltan = filas.filter((r) => Inventario.vigente(r.insumo) < r.cantidad);
    $("tbodyConsumo").innerHTML = filas.map((r) => {
      const vigente = Inventario.vigente(r.insumo);
      const alcanza = vigente >= r.cantidad;
      return `<tr><td>${escapar(r.insumo)}</td><td>${numero(r.cantidad)} ${escapar(r.unidad)}</td><td>${numero(vigente)} ${escapar(r.unidad)}</td>
        <td class="${alcanza ? "ok-texto" : "falta-texto"}">${alcanza ? "Alcanza" : "No alcanza"}</td></tr>`;
    }).join("") || `<tr><td colspan="4" class="muted">Escribe un número entero de unidades.</td></tr>`;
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

  $("formProducir").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const unidades = Number($("pUnidades").value);
    if (!Number.isInteger(unidades) || unidades < 1) return Vanabby.toast("Escribe un número entero de unidades (1 o más).", "error");

    const receta = Recetas.obtener(productoActual);
    const resultado = Inventario.consumir(Recetas.requerimientos(productoActual, unidades));
    if (!resultado.ok) {
      const detalle = resultado.faltantes.map((f) => `${f.insumo} (necesita ${numero(f.necesita)} ${f.unidad}, vigente ${numero(f.vigente)})`).join("; ");
      return Vanabby.toast(`No se puede producir: falta existencia vigente de ${detalle}.`, "error");
    }

    const ahora = new Date();
    const sesion = Vanabby.sesion.actual();
    const lista = historial();
    lista.unshift({
      id: Math.max(0, ...lista.map((h) => h.id)) + 1,
      fecha: Vanabby.fechaISO(ahora),
      hora: `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`,
      producto: productoActual, unidades, usuario: sesion?.usuario ?? "—", versionReceta: receta.version,
      consumo: resultado.usos.map((u) => ({ insumo: u.insumo, lote: u.numero, cantidad: u.cantidad, unidad: Inventario.buscar(u.insumo)?.unidad ?? "" })),
    });
    Vanabby.guardar("produccion", lista);

    Vanabby.auditar("Registrar producción", {
      modulo: "Producción", registro: `${productoActual} × ${unidades}`,
      antes: "—", despues: resultado.usos.map((u) => `${u.insumo} ${numero(u.cantidad)} (lote ${u.numero})`).join(", "),
    });
    Vanabby.cerrarModal("modalProducir");
    Vanabby.toast(`Producción registrada: ${unidades} × ${productoActual}. Se descontaron los insumos del inventario.`, "ok");
    pintarComandas();
    pintarHistorial();
  });

  /* ---------- Receta (solo consulta) ---------- */

  function verReceta(nombre) {
    const r = Recetas.obtener(nombre);
    if (!r) return;
    $("tituloReceta").textContent = `Receta: ${nombre} (versión ${r.version})`;
    $("cuerpoReceta").innerHTML = `
      <div class="receta-bloque">
        <p class="muted small">Rinde ${r.rendimiento} ${r.rendimiento === 1 ? "unidad" : "unidades"} por tanda · ${r.tiempoMin} min estimados</p>
        <h4>Ingredientes por tanda</h4>
        <ul>${r.ingredientes.map((i) => `<li>${numero(i.cantidad)} ${escapar(Inventario.buscar(i.insumo)?.unidad ?? "")} de ${escapar(i.insumo)}</li>`).join("")}</ul>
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
    const lista = historial().slice(0, MAX_HISTORIAL_VISIBLE);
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
    const filas = [["Fecha", "Hora", "Producto", "Unidades", "Responsable", "Versión de receta", "Insumo", "Lote", "Cantidad consumida", "Unidad"]];
    lista.forEach((h) => h.consumo.forEach((c) => filas.push([h.fecha, h.hora, h.producto, h.unidades, h.usuario, h.versionReceta, c.insumo, c.lote, numero(c.cantidad), c.unidad])));
    Vanabby.descargarTexto("produccion_y_consumo_vanabby.csv", Vanabby.aCSV(filas), "text/csv");
    Vanabby.auditar("Exportar reporte de producción", { modulo: "Producción", registro: `${lista.length} registros` });
    Vanabby.toast("Reporte de producción y consumo exportado (CSV).", "ok");
  });

  $("fechaComandas").addEventListener("change", pintarComandas);
  $("btnTodasFechas").addEventListener("click", () => { $("fechaComandas").value = ""; pintarComandas(); });

  Vanabby.bloquearEnvios($("formProducir"));
  pintarComandas();
  pintarHistorial();
})();
