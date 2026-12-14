/* ===== Compras ===== */
(() => {
  "use strict";

  const { $, escapar, moneda: fmt } = Vanabby;

  /* ---------- Insumos de PostgreSQL ---------- */
  let insumos = [];
  const insumoPorId = new Map();

  async function cargarInsumos() {
    const unidades = await Vanabby.api.get("/catalogos/unidades-medida");
    const datos = await Vanabby.api.get("/produccion/ingredientes");

    insumos = datos.map(i => ({
      id: i.ingredienteId,
      nombre: i.nombre,
      icono: '<i class="bi bi-box-seam"></i>',
      unidad: unidades.find(u => u.unidadMedidaId === i.unidadMedidaId)?.simbolo || "",
      stock: Number(i.existencia ?? 0),
      minimo: Number(i.stockMinimo ?? 0),
      precio: i.costoPorUnidad == null ? null : Number(i.costoPorUnidad)
    }));

    insumoPorId.clear();
    insumos.forEach(i => insumoPorId.set(i.id, i));
    renderInsumos();
  }

  const CAMPOS_DIRECCION = ["colonia", "calle", "cp", "numExt", "municipio", "estado"];
  const RUTA_PROVEEDORES = "/directorio/proveedores";

  let proveedores = [];

  let orden = [];            // [{ id, cantidad }]
  let proveedorEditando = null;
  let proveedorEliminar = null;

  /* ---------- Referencias ---------- */
  const listaInsumos = $("listaInsumos");
  const listaOrden = $("listaOrden");
  const selProveedor = $("selProveedor");
  const form = $("formProveedor");
  const campo = (nombre) => form.elements[nombre];

  function limpiarColoniasProveedor() {
    campo("colonia").replaceChildren(new Option("Selecciona una colonia", ""));
  }

  campo("cp").addEventListener("input", limpiarColoniasProveedor);

  /* Mismo criterio que Almacén: Crítico a la mitad del mínimo o menos, Bajo por debajo del mínimo. */
  const CLASE_ESTADO_STOCK = { "Crítico": "badge-red", "Bajo": "badge-orange", "Disponible": "badge-green" };
  const claseStock = (i) => CLASE_ESTADO_STOCK[Vanabby.estadoInsumo(i.stock, i.minimo)];
  const totalOrden = () => orden.reduce((suma, o) => suma + o.cantidad * insumoPorId.get(o.id).precio, 0);
  const proveedorPorId = (id) => proveedores.find((p) => p.id === id);

  /* ---------- Render: insumos ---------- */
  const P = Vanabby.paginacion;
  const paginaInsumos = { pagina: 1, porPagina: P.INICIAL };
  const paginaProveedores = { pagina: 1, porPagina: P.INICIAL };

  function renderInsumos() {
    const q = Vanabby.normalizar($("buscarInsumo").value);
    const filtrados = insumos.filter((i) => Vanabby.normalizar(i.nombre).includes(q));
    const respuesta = P.paginarLista(filtrados, paginaInsumos);
    paginaInsumos.pagina = respuesta.pagina;
    P.pintarPaginador($("paginador-insumos"), respuesta, numero => {
      paginaInsumos.pagina = numero;
      renderInsumos();
    });
    $("contadorInsumos").textContent = `${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} insumos`;
    listaInsumos.innerHTML = respuesta.datos.length
      ? respuesta.datos.map((i) => `
        <article class="insumo">
          <div class="insumo__icono">${i.icono}</div>
          <div>
            <div class="insumo__nombre">${escapar(i.nombre)}</div>
            <div class="insumo__sub">${i.precio === null ? "Sin costo registrado" : `Precio: ${fmt(i.precio)} / ${escapar(i.unidad)}`}</div>
          </div>
          <span class="badge ${claseStock(i)} insumo__stock">Stock: ${i.stock} ${escapar(i.unidad)}</span>
          <button class="btn-add" data-add="${i.id}" title="Agregar a la orden" aria-label="Agregar ${escapar(i.nombre)} a la orden" style="grid-column:3;grid-row:2;justify-self:end">+</button>
        </article>`).join("")
      : `<p class="muted small">No se encontraron insumos.</p>`;
  }

  /* ---------- Render: orden ---------- */
  function renderOrden() {
    listaOrden.innerHTML = orden.length
      ? orden.map((o) => {
        const i = insumoPorId.get(o.id);
        return `
        <div class="orden-item">
          <div class="orden-item__top">
            <div class="insumo__icono">${i.icono}</div>
            <div><div class="insumo__nombre">${escapar(i.nombre)}</div><div class="insumo__sub">Subtotal ${fmt(i.precio * o.cantidad)}</div></div>
            <button class="btn-icon" data-quitar="${i.id}" title="Quitar" aria-label="Quitar ${escapar(i.nombre)}"><i class='bi bi-trash' aria-hidden='true'></i></button>
          </div>
          <div class="orden-item__qty">
            <span>Cantidad</span>
            <div class="qty">
              <button class="mas" data-mas="${i.id}" aria-label="Una unidad más">+</button>
              <strong>${o.cantidad} ${escapar(i.unidad)}</strong>
              <button class="menos" data-menos="${i.id}" aria-label="Una unidad menos">−</button>
            </div>
          </div>
        </div>`;
      }).join("")
      : `<p class="orden-vacio">Aún no agregas insumos a la orden.</p>`;

    $("contadorOrden").textContent = `${orden.length} insumo${orden.length === 1 ? "" : "s"}`;
    $("totalOrden").textContent = fmt(totalOrden());
    $("resumenUnidades").textContent = `Total de ${orden.length} insumos diferentes`;
  }

  async function cargarProveedores() {
    const datos = await Vanabby.api.get(RUTA_PROVEEDORES);

    proveedores = datos.map(p => ({
      ...p,
      id: p.proveedorId,
      telefono: p.telefono ?? "",
      correo: p.correo ?? "",
      numExt: p.numero,
      municipio: p.ciudad,
      estado: p.estadoGeo
    }));

    renderSelectProveedor();
    renderTablaProveedores();
  }

  /* ---------- Render: proveedores ---------- */
  function renderSelectProveedor() {
    const actual = selProveedor.value;
    selProveedor.innerHTML = `<option value="">Selecciona un proveedor</option>` +
      proveedores.map((p) => `<option value="${p.id}">${escapar(p.nombre)}</option>`).join("");
    if (proveedores.some((p) => String(p.id) === actual)) selProveedor.value = actual;
  }

  function renderTablaProveedores() {
    const respuesta = P.paginarLista(proveedores, paginaProveedores);
    paginaProveedores.pagina = respuesta.pagina;
    P.pintarPaginador($("paginador-proveedores"), respuesta, numero => {
      paginaProveedores.pagina = numero;
      renderTablaProveedores();
    });
    $("tbodyProv").innerHTML = respuesta.datos.map((p) => `
      <tr>
        <td>${escapar(p.nombre)}</td>
        <td>${escapar(p.correo)}</td>
        <td>${escapar(p.telefono)}</td>
        <td>${escapar(p.contactoNombre || "—")}</td>
        <td>
          <button class="btn-icon" data-editar="${p.id}" title="Editar" aria-label="Editar ${escapar(p.nombre)}"><i class='bi bi-pencil' aria-hidden='true'></i></button>
          <button class="btn-icon" data-eliminar="${p.id}" title="Eliminar" aria-label="Eliminar ${escapar(p.nombre)}"><i class='bi bi-trash' aria-hidden='true'></i></button>
        </td>
      </tr>`).join("");
    $("totalProv").textContent = `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} proveedores`;
  }

  /* ---------- Acciones de la orden ---------- */
  function agregar(id) {
    const insumo = insumoPorId.get(id);
    if (!insumo || insumo.precio === null) {
      return Vanabby.toast("El insumo no tiene un costo registrado.", "error");
    }
    const o = orden.find((x) => x.id === id);
    if (o) o.cantidad++;
    else orden.push({ id, cantidad: 1 });
    renderOrden();
  }

  function cambiarCantidad(id, delta) {
    const o = orden.find((x) => x.id === id);
    if (!o) return;
    o.cantidad += delta;
    if (o.cantidad <= 0) orden = orden.filter((x) => x.id !== id);
    renderOrden();
  }

  function quitar(id) {
    orden = orden.filter((o) => o.id !== id);
    renderOrden();
  }

  async function registrarCompra() {
    const proveedorId = Number(selProveedor.value);

    if (!proveedorId || !proveedorPorId(proveedorId)) {
      return Vanabby.toast("Selecciona un proveedor.", "error");
    }

    if (!orden.length) {
      return Vanabby.toast("Agrega al menos un insumo a la orden.", "error");
    }

    const boton = $("btnRegistrarCompra");
    boton.disabled = true;

    try {
      const compra = await Vanabby.api.post("/operaciones/compras", {
        proveedorId,
        fechaEsperada: null,
        detalles: orden.map(o => ({
          ingredienteId: o.id,
          cantidad: o.cantidad,
          precioUnitario: insumoPorId.get(o.id).precio
        }))
      });

      orden = [];
      selProveedor.value = "";
      renderOrden();

      Vanabby.toast(
        `Compra #${compra.compraId} registrada correctamente.`,
        "ok"
      );

    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  }

  /* ---------- Formulario de proveedor ---------- */
  const limpiarErrores = () => form.querySelectorAll("[data-err]").forEach((e) => (e.textContent = ""));

  function abrirFormProveedor(id = null) {
    proveedorEditando = id;
    form.reset();
    limpiarColoniasProveedor();
    limpiarErrores();
    $("tituloProveedor").textContent = id ? "Editar Proveedor" : "Agregar Nuevo Proveedor";
    const p = id ? proveedorPorId(id) : null;
    if (p) {
      campo("nombre").value = p.nombre;
      campo("telefono").value = p.telefono;
      campo("correo").value = p.correo;
      campo("contactoNombre").value = p.contactoNombre || "";
      campo("notas").value = p.notas || "";
      CAMPOS_DIRECCION.forEach((n) => { campo(n).value = p[n] || ""; });
      campo("cp").dispatchEvent(new Event("input", { bubbles: true }));
      if (p.colonia) {
        campo("colonia").add(new Option(p.colonia, p.colonia));
        campo("colonia").value = p.colonia;
      }
    }
    Vanabby.abrirModal("modalProveedor");
    campo("nombre").focus();
  }

  function validar() {
    const err = {};
    if (!campo("nombre").value.trim()) err.nombre = "El nombre es obligatorio.";
    if (!/^\d{10}$/.test(campo("telefono").value.replace(/\s/g, ""))) err.telefono = "Ingresa 10 dígitos.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campo("correo").value.trim())) err.correo = "Correo no válido.";
    form.querySelectorAll("[data-err]").forEach((e) => (e.textContent = err[e.dataset.err] || ""));
    return Object.keys(err).length === 0;
  }

  function datosFormulario() {
    const texto = nombre => campo(nombre).value.trim();

    return {
      nombre: texto("nombre"),
      telefono: campo("telefono").value.replace(/\s/g, ""),
      correo: texto("correo"),
      contactoNombre: texto("contactoNombre"),
      notas: texto("notas"),
      calle: texto("calle"),
      numero: texto("numExt"),
      colonia: texto("colonia"),
      ciudad: texto("municipio"),
      estadoGeo: texto("estado"),
      cp: texto("cp")
    };
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!validar()) return;

    const boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;

    try {
      const datos = datosFormulario();

      if (proveedorEditando) {
        await Vanabby.api.put(`${RUTA_PROVEEDORES}/${proveedorEditando}`, datos);
      } else {
        await Vanabby.api.post(RUTA_PROVEEDORES, datos);
      }

      proveedorEditando = null;
      Vanabby.cerrarModal("modalProveedor");
      await cargarProveedores();
      Vanabby.toast("Proveedor guardado correctamente.", "ok");

    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- Eventos ---------- */
  $("buscarInsumo").addEventListener("input", () => {
    paginaInsumos.pagina = 1;
    renderInsumos();
  });

  $("por-pagina-insumos").addEventListener("change", e => {
    paginaInsumos.porPagina = P.porPaginaValido(e.target.value);
    paginaInsumos.pagina = 1;
    renderInsumos();
  });

  $("por-pagina-proveedores").addEventListener("change", e => {
    paginaProveedores.porPagina = P.porPaginaValido(e.target.value);
    paginaProveedores.pagina = 1;
    renderTablaProveedores();
  });
  $("btnRegistrarCompra").addEventListener("click", registrarCompra);
  $("btnNuevoProveedor").addEventListener("click", () => abrirFormProveedor());
  $("btnVerProveedores").addEventListener("click", () => {
    renderTablaProveedores();
    Vanabby.abrirModal("modalListaProv");
  });

  listaInsumos.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (b) agregar(Number(b.dataset.add));
  });

  listaOrden.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.mas) cambiarCantidad(Number(t.dataset.mas), 1);
    if (t.dataset.menos) cambiarCantidad(Number(t.dataset.menos), -1);
    if (t.dataset.quitar) quitar(Number(t.dataset.quitar));
  });

  $("tbodyProv").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.editar) {
      Vanabby.cerrarModal("modalListaProv");
      abrirFormProveedor(Number(t.dataset.editar));
    }
    if (t.dataset.eliminar) {
      const prov = proveedorPorId(Number(t.dataset.eliminar));
      if (!prov) return;
      proveedorEliminar = prov.id;
      $("nombreEliminar").textContent = prov.nombre;
      Vanabby.abrirModal("modalEliminarProv");
    }
  });

  $("btnConfirmarEliminar").addEventListener("click", async () => {
    if (proveedorEliminar === null) return;

    try {
      await Vanabby.api.borrar(`${RUTA_PROVEEDORES}/${proveedorEliminar}`);
      proveedorEliminar = null;
      Vanabby.cerrarModal("modalEliminarProv");
      await cargarProveedores();
      Vanabby.toast("Proveedor eliminado.", "ok");
    } catch (error) {
      Vanabby.toast(error.message, "error");
    }
  });

  /* ---------- Consulta y recepción de compras ---------- */
  const RUTA_COMPRAS = "/operaciones/compras";
  const paginaCompras = { pagina: 1, porPagina: P.INICIAL };

  let comprasRegistradas = [];
  let compraRecibiendo = null;

  async function cargarCompras() {
    comprasRegistradas = await Vanabby.api.get(RUTA_COMPRAS);
    renderCompras();
  }

  function renderCompras() {
    const respuesta = P.paginarLista(comprasRegistradas, paginaCompras);
    paginaCompras.pagina = respuesta.pagina;

    $("tbodyCompras").innerHTML = respuesta.datos.map(c => `
      <tr>
        <td>#${c.compraId}</td>
        <td>${escapar(c.nombreProveedor || "")}</td>
        <td>${c.detalles.map(d => {
          const unidad = insumoPorId.get(d.ingredienteId)?.unidad || "";
          return `${escapar(d.nombreIngrediente)}: ${d.cantidad} ${escapar(unidad)}`;
        }).join("<br>")}</td>
        <td>${fmt(c.total)}</td>
        <td>${escapar(c.nombreEstado)}</td>
        <td>${c.nombreEstado === "Pendiente" ? `
          <button type="button" class="btn btn-green" data-recibir-compra="${c.compraId}">Recibir</button>
          <button type="button" class="btn btn-salmon" data-cancelar-compra="${c.compraId}">Cancelar</button>
        ` : "—"}</td>
      </tr>
    `).join("");

    $("totalCompras").textContent =
      `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} compras`;

    P.pintarPaginador($("paginador-compras"), respuesta, numero => {
      paginaCompras.pagina = numero;
      renderCompras();
    });
  }

  function abrirRecepcion(id) {
    const compra = comprasRegistradas.find(c => c.compraId === id);
    if (!compra || compra.nombreEstado !== "Pendiente") return;

    compraRecibiendo = id;
    $("tituloRecepcion").textContent = `Recibir compra #${id}`;

    const ahora = new Date();
    const hoy = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);

    $("lotesRecepcion").innerHTML = compra.detalles.map(d => `
      <section class="card" data-ingrediente="${d.ingredienteId}">
        <h3>${escapar(d.nombreIngrediente)} — ${d.cantidad} ${escapar(insumoPorId.get(d.ingredienteId)?.unidad || "")}</h3>
        <div class="form-grid">
          <div class="field">
            <label for="lote-${d.ingredienteId}">Número de lote *</label>
            <input id="lote-${d.ingredienteId}" data-numero-lote required>
          </div>
          <div class="field">
            <label for="caducidad-${d.ingredienteId}">Fecha de caducidad</label>
            <input id="caducidad-${d.ingredienteId}" data-caducidad type="date" min="${hoy}">
          </div>
        </div>
      </section>
    `).join("");

    Vanabby.cerrarModal("modalListaCompras");
    Vanabby.abrirModal("modalRecibirCompra");
  }

  $("btnVerCompras").addEventListener("click", async () => {
    try {
      await cargarCompras();
      Vanabby.abrirModal("modalListaCompras");
    } catch (error) {
      Vanabby.toast(error.message, "error");
    }
  });

  $("por-pagina-compras").addEventListener("change", e => {
    paginaCompras.porPagina = P.porPaginaValido(e.target.value);
    paginaCompras.pagina = 1;
    renderCompras();
  });

  $("tbodyCompras").addEventListener("click", async e => {
    const recibir = e.target.closest("[data-recibir-compra]");
    const cancelar = e.target.closest("[data-cancelar-compra]");

    if (recibir) {
      abrirRecepcion(Number(recibir.dataset.recibirCompra));
    }

    if (cancelar) {
      const id = Number(cancelar.dataset.cancelarCompra);

      if (!window.confirm(`¿Cancelar la compra #${id}?`)) return;

      cancelar.disabled = true;

      try {
        await Vanabby.api.patch(`${RUTA_COMPRAS}/${id}`, {
          estado: "Cancelada"
        });
        Vanabby.toast("Compra cancelada.", "ok");
        await cargarCompras();
      } catch (error) {
        Vanabby.toast(error.message, "error");
      } finally {
        cancelar.disabled = false;
      }
    }
  });

  $("formRecibirCompra").addEventListener("submit", async e => {
    e.preventDefault();
    if (compraRecibiendo === null || !e.currentTarget.reportValidity()) return;

    const boton = e.currentTarget.querySelector('button[type="submit"]');

    const lotes = [...$("lotesRecepcion").querySelectorAll("[data-ingrediente]")]
      .map(fila => ({
        ingredienteId: Number(fila.dataset.ingrediente),
        numeroLote: fila.querySelector("[data-numero-lote]").value.trim(),
        fechaCaducidad: fila.querySelector("[data-caducidad]").value || null
      }));

    if (lotes.some(l => !l.numeroLote)) {
      return Vanabby.toast("Introduce todos los números de lote.", "error");
    }

    boton.disabled = true;

    try {
      await Vanabby.api.post(`${RUTA_COMPRAS}/${compraRecibiendo}/recibir`, { lotes });

      compraRecibiendo = null;
      Vanabby.cerrarModal("modalRecibirCompra");
      Vanabby.toast("Mercancía recibida correctamente.", "ok");

      await cargarInsumos();
      await cargarCompras();

      Vanabby.abrirModal("modalListaCompras");
    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- Inicio ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    renderInsumos();
    renderOrden();

    $("btnRegistrarCompra").disabled = true;

    try {
      await cargarProveedores();
      await cargarInsumos();
      $("btnRegistrarCompra").disabled = false;
    } catch (error) {
      Vanabby.toast(error.message, "error");
    }
  });
})();
