/* ===== Compras ===== */
(() => {
  "use strict";

  const { $, escapar, moneda: fmt } = Vanabby;

  /* ---------- Datos de ejemplo ---------- */
  const insumos = [
    { id: 1, nombre: "Chispas de Chocolate", icono: "<i class='bi bi-droplet-half'></i>", stock: 15, minimo: 20, precio: 10 },
    { id: 2, nombre: "Harina", icono: "<i class='bi bi-flower1'></i>", stock: 20, minimo: 10, precio: 8 },
    { id: 3, nombre: "Mermelada de Mora", icono: "<i class='bi bi-archive'></i>", stock: 6, minimo: 12, precio: 16 },
    { id: 4, nombre: "Granillo de Colores", icono: "<i class='bi bi-stars'></i>", stock: 8, minimo: 16, precio: 9 },
    { id: 5, nombre: "Cerezas en Almíbar", icono: "<i class='bi bi-apple'></i>", stock: 10, minimo: 15, precio: 25 },
  ];
  const insumoPorId = new Map(insumos.map((i) => [i.id, i]));

  const PROVEEDORES_INICIALES = [
    { id: 1, nombre: "Decoraciones Dulces MX", correo: "hola@decoracionesdulces.mx", telefono: "9511002005", categoria: "Repostería" },
    { id: 2, nombre: "Dulcería La Estrella", correo: "ventas@dulceriaestrella.mx", telefono: "9511002001", categoria: "General" },
    { id: 3, nombre: "Harinas del Valle", correo: "compras@harinasvalle.mx", telefono: "9511002004", categoria: "Harinas" },
    { id: 4, nombre: "Insumos Reposteros Oaxaca", correo: "contacto@insumosreposteros.mx", telefono: "9511002002", categoria: "Insumos" },
    { id: 5, nombre: "Lacteos San Jose", correo: "pedidos@lactoossanjose.mx", telefono: "9511002003", categoria: "Lácteos" },
  ];

  const CAMPOS_DIRECCION = ["colonia", "calle", "cp", "numExt", "municipio", "numInt", "estado"];

  /* ---------- Estado (los datos guardados se validan antes de usarse) ---------- */
  let proveedores = Vanabby.cargar("proveedores", PROVEEDORES_INICIALES, Array.isArray);
  let siguienteIdProv = Math.max(
    Vanabby.cargar("proveedoresSiguiente", 6, Number.isInteger),
    ...proveedores.map((p) => p.id + 1)
  );

  const stockGuardado = Vanabby.cargar("stockInsumos", {}, (v) => v !== null && typeof v === "object");
  insumos.forEach((i) => {
    if (Number.isFinite(stockGuardado[i.id])) i.stock = stockGuardado[i.id];
  });

  let orden = [];            // [{ id, cantidad }]
  let proveedorEditando = null;
  let proveedorEliminar = null;

  function persistir() {
    Vanabby.guardar("proveedores", proveedores);
    Vanabby.guardar("proveedoresSiguiente", siguienteIdProv);
    Vanabby.guardar("stockInsumos", Object.fromEntries(insumos.map((i) => [i.id, i.stock])));
  }

  /* ---------- Referencias ---------- */
  const listaInsumos = $("listaInsumos");
  const listaOrden = $("listaOrden");
  const selProveedor = $("selProveedor");
  const form = $("formProveedor");
  const campo = (nombre) => form.elements[nombre];

  /* Mismo criterio que Almacén: Crítico a la mitad del mínimo o menos, Bajo por debajo del mínimo. */
  const CLASE_ESTADO_STOCK = { "Crítico": "badge-red", "Bajo": "badge-orange", "Disponible": "badge-green" };
  const claseStock = (i) => CLASE_ESTADO_STOCK[Vanabby.estadoInsumo(i.stock, i.minimo)];
  const totalOrden = () => orden.reduce((suma, o) => suma + o.cantidad * insumoPorId.get(o.id).precio, 0);
  const proveedorPorId = (id) => proveedores.find((p) => p.id === id);

  /* ---------- Render: insumos ---------- */
  function renderInsumos() {
    const q = Vanabby.normalizar($("buscarInsumo").value);
    const filtrados = insumos.filter((i) => Vanabby.normalizar(i.nombre).includes(q));
    $("contadorInsumos").textContent = `${filtrados.length} insumos`;
    listaInsumos.innerHTML = filtrados.length
      ? filtrados.map((i) => `
        <article class="insumo">
          <div class="insumo__icono">${i.icono}</div>
          <div>
            <div class="insumo__nombre">${escapar(i.nombre)}</div>
            <div class="insumo__sub">Subtotal ${fmt(i.precio)}</div>
          </div>
          <span class="badge ${claseStock(i)} insumo__stock">Stock: ${i.stock}</span>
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
              <strong>${o.cantidad}</strong>
              <button class="menos" data-menos="${i.id}" aria-label="Una unidad menos">−</button>
            </div>
          </div>
        </div>`;
      }).join("")
      : `<p class="orden-vacio">Aún no agregas insumos a la orden.</p>`;

    const unidades = orden.reduce((s, o) => s + o.cantidad, 0);
    $("contadorOrden").textContent = `${orden.length} insumo${orden.length === 1 ? "" : "s"}`;
    $("totalOrden").textContent = fmt(totalOrden());
    $("resumenUnidades").textContent = `Subtotal por unidad · ${unidades} unidades en esta compra`;
  }

  /* ---------- Render: proveedores ---------- */
  function renderSelectProveedor() {
    const actual = selProveedor.value;
    selProveedor.innerHTML = `<option value="">Selecciona un proveedor</option>` +
      proveedores.map((p) => `<option value="${p.id}">${escapar(p.nombre)}</option>`).join("");
    if (proveedores.some((p) => String(p.id) === actual)) selProveedor.value = actual;
  }

  function renderTablaProveedores() {
    $("tbodyProv").innerHTML = proveedores.map((p) => `
      <tr>
        <td>${escapar(p.nombre)}</td>
        <td>${escapar(p.correo)}</td>
        <td>${escapar(p.telefono)}</td>
        <td>${escapar(p.categoria)}</td>
        <td>
          <button class="btn-icon" data-editar="${p.id}" title="Editar" aria-label="Editar ${escapar(p.nombre)}"><i class='bi bi-pencil' aria-hidden='true'></i></button>
          <button class="btn-icon" data-eliminar="${p.id}" title="Eliminar" aria-label="Eliminar ${escapar(p.nombre)}"><i class='bi bi-trash' aria-hidden='true'></i></button>
        </td>
      </tr>`).join("");
    $("totalProv").textContent = `${proveedores.length} proveedores registrados`;
  }

  /* ---------- Acciones de la orden ---------- */
  function agregar(id) {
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

  function registrarCompra() {
    if (!selProveedor.value) return Vanabby.toast("Selecciona un proveedor.", "error");
    if (!orden.length) return Vanabby.toast("Agrega al menos un insumo a la orden.", "error");

    const total = totalOrden();
    const prov = proveedorPorId(Number(selProveedor.value));
    if (!prov) return Vanabby.toast("El proveedor seleccionado ya no existe.", "error");

    /* La compra incrementa las existencias del almacén */
    orden.forEach((o) => { insumoPorId.get(o.id).stock += o.cantidad; });
    persistir();
    Vanabby.auditar("Registrar compra", { registro: prov.nombre, antes: "—", despues: fmt(total) });
    Vanabby.toast(`Compra registrada con ${prov.nombre} por ${fmt(total)}`, "ok");

    orden = [];
    selProveedor.value = "";
    renderInsumos();
    renderOrden();
  }

  /* ---------- Formulario de proveedor ---------- */
  function llenarListaInsumos() {
    $("listaInsumosProv").innerHTML = insumos.map((i) => `<option value="${escapar(i.nombre)}">`).join("");
  }

  const limpiarErrores = () => form.querySelectorAll("[data-err]").forEach((e) => (e.textContent = ""));

  function abrirFormProveedor(id = null) {
    proveedorEditando = id;
    form.reset();
    limpiarErrores();
    $("tituloProveedor").textContent = id ? "Editar Proveedor" : "Agregar Nuevo Proveedor";
    const p = id ? proveedorPorId(id) : null;
    if (p) {
      campo("nombre").value = p.nombre;
      campo("telefono").value = p.telefono;
      campo("correo").value = p.correo;
      campo("categoria").value = p.categoria;
      campo("insumo").value = p.insumo || "";
      CAMPOS_DIRECCION.forEach((n) => { campo(n).value = p[n] || ""; });
    }
    Vanabby.abrirModal("modalProveedor");
    campo("nombre").focus();
  }

  function validar() {
    const err = {};
    if (!campo("nombre").value.trim()) err.nombre = "El nombre es obligatorio.";
    if (!/^\d{10}$/.test(campo("telefono").value.replace(/\s/g, ""))) err.telefono = "Ingresa 10 dígitos.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campo("correo").value.trim())) err.correo = "Correo no válido.";
    const categorias = [...$("listaCategorias").options].map((o) => o.value);
    if (!campo("categoria").value) err.categoria = "Selecciona una categoría.";
    else if (!categorias.includes(campo("categoria").value)) err.categoria = "Elige una categoría de la lista.";
    form.querySelectorAll("[data-err]").forEach((e) => (e.textContent = err[e.dataset.err] || ""));
    return Object.keys(err).length === 0;
  }

  function datosFormulario() {
    const texto = (nombre) => campo(nombre).value.trim();
    return {
      nombre: texto("nombre"),
      telefono: campo("telefono").value.replace(/\s/g, ""),
      correo: texto("correo"),
      categoria: campo("categoria").value,
      insumo: texto("insumo"),
      ...Object.fromEntries(CAMPOS_DIRECCION.map((c) => [c, texto(c)])),
    };
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validar()) return;
    const datos = datosFormulario();
    const existente = proveedorEditando ? proveedorPorId(proveedorEditando) : null;
    if (existente) {
      Object.assign(existente, datos);
      Vanabby.auditar("Editar proveedor", { registro: datos.nombre, antes: "—", despues: "Datos actualizados" });
      Vanabby.toast("Proveedor actualizado.", "ok");
    } else {
      proveedores.push({ id: siguienteIdProv++, ...datos });
      Vanabby.auditar("Registrar proveedor", { registro: datos.nombre, antes: "—", despues: "Activo" });
      Vanabby.toast("Proveedor registrado.", "ok");
    }
    proveedorEditando = null;
    Vanabby.cerrarModal("modalProveedor");
    persistir();
    renderSelectProveedor();
    renderTablaProveedores();
  });

  /* ---------- Eventos ---------- */
  $("buscarInsumo").addEventListener("input", renderInsumos);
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

  $("btnConfirmarEliminar").addEventListener("click", () => {
    if (proveedorEliminar === null) return;
    Vanabby.auditar("Eliminar proveedor", { registro: proveedorPorId(proveedorEliminar)?.nombre ?? String(proveedorEliminar), antes: "Activo", despues: "Eliminado", sensible: true, titulo: "Eliminación de un proveedor" });
    proveedores = proveedores.filter((p) => p.id !== proveedorEliminar);
    proveedorEliminar = null;
    Vanabby.cerrarModal("modalEliminarProv");
    persistir();
    renderTablaProveedores();
    renderSelectProveedor();
    Vanabby.toast("Proveedor eliminado.");
  });

  /* ---------- Inicio ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    llenarListaInsumos();
    renderInsumos();
    renderSelectProveedor();
    /* Estado inicial igual al mockup: orden con 2 insumos */
    selProveedor.value = "1";
    [4, 4, 4, 4, 3].forEach(agregar);
  });
})();
