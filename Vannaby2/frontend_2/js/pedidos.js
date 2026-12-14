/* ===== Pedidos ===== */
(() => {
  "use strict";

  const { $, escapar, moneda: fmt } = Vanabby;
  const D = Vanabby.dinero;

  let clientes = [];
  let productos = [];
  let pedidos = [];
  let prioridadesBD = [];

  const CLIENTE_VACIO = {
    nombre: "", telefono: "", colonia: "", calle: "",
    ext: "", int: "", municipio: "", estado: "", cp: ""
  };

  const API = "/operaciones/pedidos";
  const COSTO_ENVIO = 40;
  const A_DOMICILIO = "A domicilio";

  const ESTADOS_ID = {
    "Pendiente": 1,
    "Confirmado": 2,
    "En preparación": 3,
    "Listo": 4,
    "En reparto": 5,
    "Entregado": 6,
    "Cancelado": 7
  };

  const ESTADOS = Object.keys(ESTADOS_ID);
  let PRIORIDADES = [];

  const CLASES_ESTADO = {
    "Entregado": "est-entregado",
    "En reparto": "est-reparto",
    "En preparación": "est-preparacion",
    "Pendiente": "est-pendiente",
    "Cancelado": "est-cancelado"
  };

  let borrador = [];
  let pedidoCancelando = null;
  let pedidoEditando = null;
  let guardando = false;

  function modalidadRecoger() {
    return [...$("selModalidad").options]
      .find(o => o.value && o.value !== A_DOMICILIO)?.value
      ?? "Recoger en tienda";
  }

  function adaptarPedido(p, ventas) {
    const venta = ventas.find(v => v.ventaId === p.ventaId);
    const fecha = p.fechaEntregaProgramada ?? "";

    return {
      id: "PB-" + String(p.pedidoId).padStart(4, "0"),
      pedidoId: p.pedidoId,
      ventaId: p.ventaId,
      ventaEstado: venta?.estadoVentaId,
      clienteId: p.clienteId,
      estado: ESTADOS.find(e => ESTADOS_ID[e] === p.estadoPedidoId),
      prioridad: p.nombrePrioridad,
      fecha: fecha.slice(0, 10),
      extras: p.extras ?? "",
      hora: fecha.slice(11, 16),
      modalidad: p.envio ? A_DOMICILIO : modalidadRecoger(),
      direccionId: p.envio?.direccionId,
      costoEnvio: Number(p.envio?.costoEnvio ?? 0),
      items: p.detalles.map(d => ({
        pid: d.productoId,
        cant: d.cantidad,
        precio: Number(d.precioUnitario)
      })),
      descuento: 0,
      totalReal: venta?.total,
      pagos: Number(venta?.pagado ?? 0) > 0 ? [{
        tipo: venta.estadoVentaId === 2 ? "Anticipo" : "Pago registrado",
        monto: Number(venta.pagado),
        metodo: venta.metodo
      }] : [],
      motivoCancelacion: p.motivoCancelacion,
      comentario: p.comentarioCancelacion
    };
  }

  const adaptarCliente = c => ({
        id: c.clienteId,
        nombre: [c.nombre, c.apPaterno, c.apMaterno]
          .filter(Boolean).join(" "),
        telefono: c.telefono ?? "",
        direccionId: c.direccionId,
        colonia: c.colonia ?? "",
        calle: c.calle ?? "",
        ext: c.numero ?? "",
        int: "",
        municipio: c.ciudad ?? "",
        estado: c.estadoGeo ?? "",
        cp: c.cp ?? ""
  });

  async function cargarPedidos() {
    $("btnRegistrarPedido").disabled = true;

    try {
      const [cs, ps, peds, ventas, prioridades] =
        await Promise.all([
          Vanabby.api.get("/clientes"),
          Vanabby.api.get("/productos"),
          Vanabby.api.get("/ventas/pedidos"),
          Vanabby.api.get("/pagos"),
          Vanabby.api.get("/catalogos/prioridades")
        ]);

      clientes = cs.map(adaptarCliente);

      productos = ps.map(p => ({
        id: p.productoId,
        nombre: p.nombre,
        precio: Number(p.precio)
      }));

      prioridadesBD = prioridades;
      PRIORIDADES = prioridades.map(p => p.nombrePrioridad);

      pedidos = peds.map(p => adaptarPedido(p, ventas));

      const filtro = $("filtroEstado");
      const anterior = filtro.value;

      filtro.replaceChildren(
        new Option("Todos los estados", ""),
        ...ESTADOS.map(e => new Option(e, e))
      );

      filtro.value = ESTADOS.includes(anterior) ? anterior : "";

      renderTabla();
      renderColaPedidos();
      $("btnRegistrarPedido").disabled = false;

    } catch (error) {
      console.error("Pedidos:", error);
      Vanabby.toast(error.message, "error");
    }
  }

  /* ---------- Utilidades ---------- */
  const cliente = (id) => clientes.find((c) => c.id === id);
  const nombreCliente = (id) => cliente(id)?.nombre ?? "Cliente no encontrado";
  const producto = (id) => productos.find((p) => p.id === id);
  const pedidoPorId = (id) => pedidos.find((p) => p.id === id);
  const slug = (t) => Vanabby.normalizar(t).replace(/\s+/g, "-");

  /* Un producto que ya no está en el catálogo cuenta como $0 en vez de romper la pantalla. */
  const precioDe = (pid) => producto(pid)?.precio ?? 0;
  const nombreDe = (pid) => producto(pid)?.nombre ?? "Producto no disponible";

  const cotizar = items => {
    const lineas = items.map(i => ({
      producto_id: i.pid,
      cantidad: i.cant,
      subtotalC: D.aCentavos(i.precio ?? precioDe(i.pid)) * i.cant
    }));

    const totalC = lineas.reduce((s, i) => s + i.subtotalC, 0);

    return {
      lineas,
      subtotal: D.deCentavos(totalC),
      descuento: 0,
      descuentoC: 0,
      totalC
    };
  };

  const subtotal = items => cotizar(items).subtotal;
  const envio = modalidad => modalidad === A_DOMICILIO ? COSTO_ENVIO : 0;
  const descuentoDe = p => 0;

  const totalC = p => p.totalReal != null
    ? D.aCentavos(p.totalReal)
    : cotizar(p.items).totalC + D.aCentavos(p.costoEnvio ?? 0);

  const total = p => D.deCentavos(totalC(p));

  /* Pagos del pedido: anticipo y liquidación. Los pedidos de ejemplo no traen pagos (saldo = total). */
  const pagosDe = (p) => (Array.isArray(p.pagos) ? p.pagos : []);
  const pagadoC = (p) => pagosDe(p).reduce((s, x) => s + D.aCentavos(x.monto), 0);
  const saldoC = (p) => Math.max(totalC(p) - pagadoC(p), 0);
  const anticipoDe = (p) => pagosDe(p).filter((x) => x.tipo === "Anticipo").reduce((s, x) => s + Number(x.monto), 0);

  const claseEstado = (e) => CLASES_ESTADO[e] ?? "";
  const clasePrioridad = (p) => "pri-" + slug(p);
  const opciones = (lista, actual) =>
    lista.map((x) => `<option ${x === actual ? "selected" : ""}>${escapar(x)}</option>`).join("");

  /* ---------- Tabla ---------- */
  function saldoTexto(p) {
    if (!pagosDe(p).length || p.estado === "Cancelado") return "";
    return saldoC(p) > 0
      ? `<small class="saldo-chip">Saldo ${fmt(D.deCentavos(saldoC(p)))}</small>`
      : `<small class="saldo-chip liquidado">Liquidado</small>`;
  }

  const paginacionPedidos = Vanabby.paginacion;
  const paginadoPedidos = { pagina: 1, porPagina: paginacionPedidos.INICIAL };


  /* ---------- Pedidos en cola ---------- */

  function renderColaPedidos() {
    const estadosCola = ["Pendiente", "Confirmado", "En preparación"];

    const cola = pedidos
      .filter(p => estadosCola.includes(p.estado))
      .sort((a, b) => {
        const fechaA = a.fecha ? `${a.fecha}T${a.hora}` : "9999";
        const fechaB = b.fecha ? `${b.fecha}T${b.hora}` : "9999";

        return fechaA.localeCompare(fechaB)
          || a.pedidoId - b.pedidoId;
      });

    $("contadorColaPedidos").textContent = cola.length;

    $("tbodyColaPedidos").innerHTML = cola.map(p => {
      const fechaEntrega = p.fecha
        ? new Date(`${p.fecha}T${p.hora}`)
        : null;

      const retrasado = fechaEntrega && fechaEntrega < new Date();

      const productosPedido = p.items.map(i =>
        `<li>${escapar(nombreDe(i.pid))} × ${i.cant}</li>`
      ).join("");

      return `
        <tr>
          <td><strong class="ped-id">${escapar(p.id)}</strong></td>
          <td>${escapar(nombreCliente(p.clienteId))}</td>
          <td><ul>${productosPedido}</ul></td>
          <td>
            ${p.fecha ? Vanabby.fechaCortaISO(p.fecha) : "Sin fecha"}
            ${escapar(p.hora)}
          </td>
          <td>${escapar(p.estado)}</td>
          <td class="${retrasado ? "cola-retrasado" : "cola-programado"}">
            ${!fechaEntrega ? "Sin programar" :
              retrasado ? "Retrasado" : "Programado"}
          </td>
        </tr>`;
    }).join("") || `
      <tr>
        <td colspan="6" class="muted">
          No hay pedidos pendientes de elaboración.
        </td>
      </tr>`;
  }

  function renderTabla() {
    const filtro = $("filtroEstado").value;
    const lista = pedidos.filter((p) => !filtro || p.estado === filtro);
    const respuesta = paginacionPedidos.paginarLista(lista, paginadoPedidos);
    paginadoPedidos.pagina = respuesta.pagina;
    $("contadorPedidos").textContent = pedidos.length;
    $("pieTabla").textContent = respuesta.total
      ? `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} pedidos`
      : "Mostrando 0 de 0 pedidos";

    paginacionPedidos.pintarPaginador($("paginador-pedidos"), respuesta, numero => {
      paginadoPedidos.pagina = numero;
      renderTabla();
    });

    $("tbodyPedidos").innerHTML = respuesta.datos.map((p) => {
      const cancelado = p.estado === "Cancelado";
      const bloqueo = cancelado ? "disabled" : "";
      const id = escapar(p.id);
      /* "Cancelado" solo aparece como opción en pedidos ya cancelados: se cancela con el botón. */
      const estados = ESTADOS.filter((e) => e !== "Cancelado" || cancelado);
      return `
      <tr>
        <td><span class="ped-id">${id}</span><span class="ped-cliente">${escapar(nombreCliente(p.clienteId))}</span></td>
        <td class="fecha-mod">${Vanabby.fechaCortaISO(p.fecha)}<small>${escapar(p.modalidad)}</small></td>
        <td><strong>${fmt(total(p))}</strong>${saldoTexto(p)}</td>
        <td>
          <select class="pill-select ${claseEstado(p.estado)}" data-estado="${id}" aria-label="Estado de ${id}" ${bloqueo}>${opciones(estados, p.estado)}</select>
        </td>
        <td>
          <select class="pill-select ${clasePrioridad(p.prioridad)}" data-prioridad="${id}" aria-label="Prioridad de ${id}" ${bloqueo}>${opciones(PRIORIDADES, p.prioridad)}</select>
        </td>
        <td class="acciones">
          <button class="btn-icon" data-editar="${id}" title="Editar pedido" aria-label="Editar pedido ${id}" ${cancelado || p.ventaEstado !== 1 || p.estado === "Entregado" ? "disabled" : ""}><i class='bi bi-pencil' aria-hidden='true'></i></button>
          <button class="btn-icon" data-cancelar="${id}" title="Cancelar pedido" aria-label="Cancelar pedido ${id}" ${bloqueo}><i class='bi bi-trash' aria-hidden='true'></i></button>
          <button class="btn-icon" data-ver="${id}" title="Ver comprobante" aria-label="Ver comprobante de ${id}"><i class='bi bi-eye' aria-hidden='true'></i></button>
        </td>
      </tr>`;
    }).join("") || `<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">Sin pedidos para este filtro.</td></tr>`;
  }

  $("tbodyPedidos").addEventListener("change", async e => {
    const t = e.target;
    const p = pedidoPorId(t.dataset.estado ?? t.dataset.prioridad);

    if (!p) return;

    if (t.dataset.estado &&
        t.value === "Entregado" &&
        p.estado !== "Entregado" &&
        saldoC(p) > 0) {
      renderTabla();
      abrirEntrega(p);
      return;
    }

    t.disabled = true;

    try {
      if (t.dataset.estado) {
        await Vanabby.api.patch(
          `${API}/${p.pedidoId}/estado`,
          { estadoPedidoId: ESTADOS_ID[t.value] }
        );
      } else {
        const prioridad = prioridadesBD.find(
          x => x.nombrePrioridad === t.value
        );

        await Vanabby.api.patch(
          `${API}/${p.pedidoId}/prioridad`,
          { prioridadId: prioridad.prioridadId }
        );
      }

      Vanabby.toast("Pedido actualizado.", "ok");
      await cargarPedidos();

    } catch (error) {
      Vanabby.toast(error.message, "error");
      renderTabla();
    }
  });

  $("tbodyPedidos").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.editar) abrirRegistro(b.dataset.editar);
    if (b.dataset.cancelar) abrirCancelar(b.dataset.cancelar);
    if (b.dataset.ver) abrirComprobante(b.dataset.ver);
  });

  $("filtroEstado").addEventListener("change", () => {
    paginadoPedidos.pagina = 1;
    renderTabla();
  });

  $("por-pagina-pedidos").addEventListener("change", e => {
    paginadoPedidos.porPagina = paginacionPedidos.porPaginaValido(e.target.value);
    paginadoPedidos.pagina = 1;
    renderTabla();
  });

  /* ---------- Cancelar ---------- */
  function abrirCancelar(id) {
    pedidoCancelando = pedidoPorId(id);
    if (!pedidoCancelando) return;
    $("tituloCancelar").textContent = `¿Deseas cancelar el pedido #${id}?`;
    $("textoCancelar").textContent = `Esta acción no se puede deshacer. Se notificará al cliente ${nombreCliente(pedidoCancelando.clienteId)}.`;
    $("comentarioCancel").value = "";
    document.querySelector('input[name="motivo"]').checked = true;
    Vanabby.abrirModal("modalCancelar");
  }

  $("btnConfirmarCancelar").addEventListener("click", async () => {
    const p = pedidoCancelando;
    if (!p) return;

    const boton = $("btnConfirmarCancelar");
    boton.disabled = true;

    try {
      await Vanabby.api.post(`${API}/${p.pedidoId}/cancelar`, {
        motivo: document.querySelector('input[name="motivo"]:checked').value,
        comentario: $("comentarioCancel").value.trim()
      });

      pedidoCancelando = null;
      Vanabby.cerrarModal("modalCancelar");
      Vanabby.toast(`Pedido ${p.id} cancelado.`, "ok");

      await cargarPedidos();

    } catch (error) {
      Vanabby.toast(error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- Nota de revisión ----------
     Documento informativo: solo lleva el NOMBRE del cliente (sin teléfono, dirección ni otros datos personales). */
  let notaActual = null;

  function datosNota(p) {
    const calc = cotizar(p.items);
    const ultimo = pagosDe(p).filter((x) => x.metodo).slice(-1)[0];
    return {
      folio: p.id, fecha: `${Vanabby.fechaCortaISO(p.fecha)}, ${p.hora} h`, cliente: nombreCliente(p.clienteId),
      lineas: calc.lineas.map((l) => ({ texto: `${l.cantidad} × ${nombreDe(l.producto_id)}`, importe: D.deCentavos(l.subtotalC) })),
      subtotal: calc.subtotal, descuento: descuentoDe(p), envio: p.costoEnvio ?? 0, total: total(p), anticipo: anticipoDe(p),
      pagado: D.deCentavos(pagadoC(p)), saldo: D.deCentavos(saldoC(p)), metodo: ultimo?.metodo ?? "",
      cambio: pagosDe(p).reduce((s, x) => s + (Number(x.cambio) || 0), 0), modalidad: p.modalidad, tienePagos: pagosDe(p).length > 0,
    };
  }

  function abrirComprobante(id) {
    const p = pedidoPorId(id);
    if (!p) return;
    const n = datosNota(p);
    notaActual = n;
    const lineas = n.lineas.map((l) => `<div class="fila"><span>${escapar(l.texto)}</span><span>${fmt(l.importe)}</span></div>`).join("");
    const fila = (t, v, extra = "") => `<div class="fila ${extra}"><span>${t}</span><span>${v}</span></div>`;

    $("tituloComprobante").textContent = `Nota de revisión · Pedido #${p.id}`;
    $("cuerpoComprobante").innerHTML = `
      <h2>VANABBY</h2>
      <div class="sub">Repostería</div>
      <div class="sub">Nota de revisión · Pedido #${escapar(p.id)} · ${escapar(n.fecha)}</div>
      <hr>
      <div><strong>Cliente:</strong> ${escapar(n.cliente)}</div>
      <div><strong>Modalidad:</strong> ${escapar(p.modalidad)}</div>
      <hr>
      <div class="fila muted small"><span>CANT. / DESCRIPCIÓN</span><span>IMPORTE</span></div>
      ${lineas}
      <hr>
      ${fila("Subtotal:", fmt(n.subtotal))}
      ${n.descuento > 0 ? fila("Descuento (promociones):", "-" + fmt(n.descuento)) : ""}
      ${fila("Envío (Oaxaca, Oaxaca):", fmt(n.envio))}
      ${fila("TOTAL MXN:", fmt(n.total), "total")}
      ${n.anticipo > 0 ? fila("Anticipo pagado:", fmt(n.anticipo)) : ""}
      ${n.tienePagos ? fila("Pagado:", fmt(n.pagado)) + fila("Saldo pendiente:", fmt(n.saldo)) : ""}
      ${n.cambio > 0 ? fila("Cambio entregado:", fmt(n.cambio)) : ""}
      <div class="qr">${Vanabby.qr(p.id)}<small>QR ilustrativo · No funcional</small></div>`;
    Vanabby.abrirModal("modalComprobante");
  }

  /* Descargar ticket: la misma nota de revisión en un archivo de texto. */
  $("btnDescargarTicket").addEventListener("click", () => {
    if (!notaActual) return;
    const n = notaActual;
    Vanabby.descargarTexto(`ticket-${n.folio}.txt`, D.ticketTexto({
      folio: n.folio, fecha: n.fecha, cliente: n.cliente, lineas: n.lineas.map((l) => `${l.texto}  ${fmt(l.importe)}`),
      subtotal: n.subtotal, descuento: n.descuento, envio: n.envio, total: n.total, anticipo: n.anticipo,
      pagado: n.tienePagos ? n.pagado : undefined, saldo: n.saldo, metodo: n.metodo, cambio: n.cambio,
    }), "text/plain");
    Vanabby.toast(`Ticket ${n.folio} descargado.`, "ok");
  });

  /* ---------- Pago contra entrega: se cobra solo el SALDO (total - anticipo) y luego se entrega ---------- */
  let pedidoEntregando = null;
  const val = (id) => $(id).value.trim();
  const tipoEntrega = () => D.tipoMetodo($("selMetodoEntrega").value);

  function cobroEntrega() {
    const tipo = tipoEntrega();
    return D.resolverCobro(tipo, saldoC(pedidoEntregando), tipo === "efectivo" ? val("entRecibido") : val("entTransferido"));
  }

  /* Efectivo: muestra el cambio. Transferencia: nunca hay cambio; si falta dinero avisa y no deja entregar. */
  function actualizarEntrega() {
    const tipo = tipoEntrega();
    $("entEfectivo").hidden = tipo !== "efectivo";
    $("entTransferencia").hidden = tipo !== "transferencia";
    const r = pedidoEntregando ? cobroEntrega() : {};
    const aviso = $("entAviso");
    if (tipo === "efectivo") {
      const c = $("entCambio");
      c.className = "aviso " + (r.incompleto ? "aviso--error" : "aviso--info");
      c.textContent = r.incompleto ? `Faltan ${fmt(D.deCentavos(r.faltaC))} para liquidar el saldo.` : `Cambio a devolver: ${fmt(D.deCentavos(r.cambioC ?? 0))}`;
      aviso.hidden = true;
    } else if (tipo === "transferencia") {
      aviso.hidden = !(val("entTransferido") && r.error);
      aviso.textContent = r.error ?? "";
    } else {
      aviso.hidden = true;
    }
  }

  function abrirEntrega(p) {
    pedidoEntregando = p;
    $("tituloEntrega").textContent = `Entregar pedido #${p.id}`;
    $("textoEntrega").textContent = `Cliente: ${nombreCliente(p.clienteId)}. Registra el pago del saldo para poder entregarlo.`;
    $("entTotal").textContent = fmt(total(p));
    $("entPagado").textContent = fmt(D.deCentavos(pagadoC(p)));
    $("entSaldo").textContent = fmt(D.deCentavos(saldoC(p)));
    $("selMetodoEntrega").value = "Efectivo";
    ["entRecibido", "entTransferido", "entReferencia"].forEach((id) => { $(id).value = ""; });
    actualizarEntrega();
    Vanabby.abrirModal("modalEntrega");
  }

  ["selMetodoEntrega", "entRecibido", "entTransferido"].forEach((id) => $(id).addEventListener(id === "selMetodoEntrega" ? "change" : "input", actualizarEntrega));

  $("btnConfirmarEntrega").addEventListener("click", async () => {
    const p = pedidoEntregando;
    if (!p) return;

    const tipo = tipoEntrega();

    if (tipo === "transferencia" && !val("entReferencia"))
      return Vanabby.toast("Escribe la referencia.", "error");

    const cobro = cobroEntrega();

    if (cobro.error)
      return Vanabby.toast(cobro.error, "error");

    const empleadoId = Vanabby.sesion.actual()?.empleadoId;

    if (!empleadoId || !p.ventaId)
      return Vanabby.toast("No hay empleado o venta identificada.", "error");

    const boton = $("btnConfirmarEntrega");
    boton.disabled = true;

    let cobrado = false;

    try {
      await Vanabby.api.post("/pagos", {
        ventaId: p.ventaId,
        metodoPagoId: { efectivo: 1, electronico: 2, transferencia: 3 }[tipo],
        tipo: "liquidar",
        monto: D.deCentavos(saldoC(p)),
        empleadoId
      });

      cobrado = true;

      await Vanabby.api.patch(`${API}/${p.pedidoId}/estado`, {
        estadoPedidoId: 6
      });

      Vanabby.toast("Pago registrado y pedido entregado.", "ok");

    } catch (error) {
      Vanabby.toast(
        cobrado
          ? "Pago registrado, pero no se pudo cambiar el estado: " + error.message
          : error.message,
        "error"
      );
    } finally {
      pedidoEntregando = null;
      Vanabby.cerrarModal("modalEntrega");
      boton.disabled = false;
      await cargarPedidos();
    }
  });

  $("btnImprimir").addEventListener("click", () => window.print());

  /* ---------- Registrar / editar pedido ---------- */
  const form = $("formPedido");
  const limpiarErrores = () => form.querySelectorAll("[data-err]").forEach((e) => (e.textContent = ""));

  function llenarClientes(filtro = "") {
    const q = Vanabby.normalizar(filtro);
    const actual = $("selCliente").value;
    $("selCliente").innerHTML = `<option value="">Seleccione al cliente</option>` +
      clientes.filter((c) => Vanabby.normalizar(c.nombre).includes(q))
        .map((c) => `<option value="${c.id}">${escapar(c.nombre)}</option>`).join("");
    $("selCliente").value = actual;
  }

  function mostrarCliente() {
    const c = cliente(Number($("selCliente").value)) ?? CLIENTE_VACIO;
    Vanabby.rellenarCampos({
      cNombre: "nombre", cTelefono: "telefono", cColonia: "colonia", cCalle: "calle", cExt: "ext",
      cInt: "int", cMunicipio: "municipio", cEstado: "estado", cCP: "cp",
    }, c);
  }


  /* ---------- Registro rápido de clientes ---------- */

  const modalClienteRapido = $("modalClienteRapido");
  const formClienteRapido = $("formClienteRapido");
  const botonClienteRapido = $("btnClienteRapido");
  const guardarClienteRapido = $("guardarClienteRapido");
  const avisoClienteRapido = $("avisoClienteRapido");

  let registrandoCliente = false;
  let clienteRegistradoId = null;

  const puedeRegistrarCliente = Vanabby.sesion.puedeAcceder(
    Vanabby.sesion.actual()?.rol, "clientes"
  );

  botonClienteRapido.hidden = !puedeRegistrarCliente;

  function cerrarClienteRapido() {
    if (!registrandoCliente) modalClienteRapido.close();
  }

  botonClienteRapido.addEventListener("click", () => {
    if (guardando || !puedeRegistrarCliente) return;

    if (clienteRegistradoId === null) {
      formClienteRapido.reset();
      $("rapido-colonias").replaceChildren();
      $("camposClienteRapido").disabled = false;
      avisoClienteRapido.textContent = "";
      guardarClienteRapido.textContent = "Guardar cliente";
    }

    modalClienteRapido.showModal();
  });

  $("cerrarClienteRapido").addEventListener("click", cerrarClienteRapido);
  $("cancelarClienteRapido").addEventListener("click", cerrarClienteRapido);

  // Evita que Esc llegue al cierre general de modales de common.js.
  modalClienteRapido.addEventListener("keydown", e => {
    if (e.key === "Escape") e.stopPropagation();
  });

  modalClienteRapido.addEventListener("cancel", e => {
    e.preventDefault();
    cerrarClienteRapido();
  });

  formClienteRapido.addEventListener("submit", async e => {
    e.preventDefault();

    if (registrandoCliente || !puedeRegistrarCliente) return;

    let datos;

    if (clienteRegistradoId === null) {
      formClienteRapido.querySelectorAll("input").forEach(input => {
        input.value = input.value.trim();
      });

      if (!formClienteRapido.reportValidity()) return;

      datos = Object.fromEntries(new FormData(formClienteRapido));

      const textoValido = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/u;

      for (const campo of [
        "nombre", "ap_paterno", "ap_materno", "ciudad", "estado_geo"
      ]) {
        if (datos[campo] && !textoValido.test(datos[campo])) {
          avisoClienteRapido.textContent =
            "Nombre, apellidos, ciudad y estado solo admiten letras y espacios.";
          return;
        }
      }

      if (!Number.isSafeInteger(Number(datos.numero)) ||
          Number(datos.numero) <= 0) {
        avisoClienteRapido.textContent =
          "El número exterior debe ser un entero positivo.";
        return;
      }

      datos.ap_materno = datos.ap_materno || null;
    }

    registrandoCliente = true;
    guardarClienteRapido.disabled = true;
    avisoClienteRapido.textContent = "";

    try {
      if (clienteRegistradoId === null) {
        const respuesta = await Vanabby.api.post("/clientes/gestion", datos);
        clienteRegistradoId = Number(respuesta.id);

        $("camposClienteRapido").disabled = true;

        Vanabby.auditar("Registrar cliente", {
          registro: [datos.nombre, datos.ap_paterno, datos.ap_materno]
            .filter(Boolean).join(" "),
          antes: "—",
          despues: "Activo"
        });
      }

      const registros = await Vanabby.api.get("/clientes");
      clientes = registros.map(adaptarCliente);

      const nuevo = cliente(clienteRegistradoId);

      if (!nuevo) {
        throw new Error("El cliente registrado aún no aparece en la cartera.");
      }

      $("buscarCliente").value = "";
      llenarClientes();
      $("selCliente").value = String(nuevo.id);
      mostrarCliente();

      form.querySelector('[data-err="cliente"]').textContent = "";

      clienteRegistradoId = null;
      modalClienteRapido.close();

      $("selCliente").focus();
      Vanabby.toast(`Cliente "${nuevo.nombre}" registrado y seleccionado.`, "ok");

    } catch (error) {
      if (clienteRegistradoId !== null) {
        guardarClienteRapido.textContent = "Actualizar selector";
        avisoClienteRapido.textContent =
          "El cliente fue guardado. Falta actualizar la cartera: " + error.message;
      } else {
        avisoClienteRapido.textContent = error.message;
      }
    } finally {
      registrandoCliente = false;
      guardarClienteRapido.disabled = false;
    }
  });


  let versionDisponibilidad = 0;

  function limpiarDisponibilidad() {
    versionDisponibilidad++;
    $("resultadoDisponibilidad").hidden = true;
  }

  ["inpFecha", "inpHora"].forEach(id =>
    $(id).addEventListener("input", limpiarDisponibilidad)
  );

  $("btnDisponibilidad").addEventListener("click", async () => {
    if (!borrador.length || !$("inpFecha").value || !$("inpHora").value)
      return Vanabby.toast("Agrega productos, fecha y hora de entrega.", "error");

    const boton = $("btnDisponibilidad");
    const aviso = $("resultadoDisponibilidad");
    const version = ++versionDisponibilidad;

    boton.disabled = true;
    aviso.hidden = false;
    aviso.className = "aviso";
    aviso.textContent = "Consultando disponibilidad...";

    try {
      const r = await Vanabby.api.post(API + "/disponibilidad", {
        pedidoId: pedidoEditando
          ? pedidoPorId(pedidoEditando)?.pedidoId ?? 0 : 0,
        fechaEntregaProgramada:
          $("inpFecha").value + "T" + $("inpHora").value,
        detalles: borrador.map(i => ({
          productoId: i.pid,
          cantidad: i.cant,
          precioUnitario: precioDe(i.pid)
        }))
      });

      if (version !== versionDisponibilidad) return;

      aviso.className = "aviso " +
        (r.disponible ? "aviso--info" : "aviso--error");

      aviso.textContent = r.mensaje
        + " | Cola: " + r.minutosCola + " min."
        + " | Elaboración adicional: " + r.minutosPedido + " min.";

    } catch (error) {
      if (version !== versionDisponibilidad) return;
      aviso.className = "aviso aviso--error";
      aviso.textContent = error.message;
    } finally {
      boton.disabled = false;
    }
  });

  function renderBorrador() {
    limpiarDisponibilidad();
    $("listaItems").innerHTML = borrador.map((i, idx) => `
      <li><span class="n">${idx + 1}</span><span class="desc">${escapar(nombreDe(i.pid))} × ${i.cant}</span>
        <strong>${fmt(precioDe(i.pid) * i.cant)}</strong>
        <button type="button" class="quitar" data-quitar="${idx}" title="Quitar" aria-label="Quitar ${escapar(nombreDe(i.pid))}"><i class='bi bi-x-lg' aria-hidden='true'></i></button></li>`).join("");
    const costoEnvio = envio($("selModalidad").value);
    const calc = cotizar(borrador);
    const promos = [];
    $("valSubtotal").textContent = fmt(calc.subtotal);
    $("lineaDescuento").hidden = calc.descuentoC === 0;
    $("lblDescuento").textContent = promos.length ? `Descuento (${promos.join(", ")}):` : "Descuento:";
    $("valDescuento").textContent = "-" + fmt(calc.descuento);
    $("lblEnvio").textContent = "Envío (Oaxaca, Oaxaca):";
    $("valEnvio").textContent = fmt(costoEnvio);
    $("valTotal").textContent = fmt(D.deCentavos(calc.totalC + D.aCentavos(costoEnvio)));
    $("textoPromos").textContent = promos.length ? `Promociones aplicadas: ${promos.join(", ")}.` : "Precios registrados en PostgreSQL.";
    actualizarAyudaAnticipo();
  }

  /* ---------- Anticipo del pedido (30% a 90%, sin negativos ni montos fuera de rango) ---------- */
  const totalBorradorC = () => cotizar(borrador).totalC + D.aCentavos(envio($("selModalidad").value));

  const esUrgente = () => $("selPrioridad").value === "Urgente";

  function errorAnticipo() {
    if (esUrgente()) {
      if (pedidoEditando)
        return "Liquida el pedido desde Pagos antes de cambiarlo a Urgente.";

      const m = D.leerMonto(val("inpAnticipo"), {
        campo: "El pago total",
        max: 99999.99
      });

      return m.error || (m.centavos !== totalBorradorC()
        ? "Los pedidos urgentes requieren el 100% del total."
        : "");
    }

    if (!val("inpAnticipo") || $("inpAnticipo").disabled) return "";
    const m = D.leerMonto(val("inpAnticipo"), { campo: "El anticipo" });
    return m.error || D.validarAnticipo(m.centavos, totalBorradorC());
  }

  function actualizarAyudaAnticipo() {
    const t = totalBorradorC();
    const urgente = esUrgente();

    $("tituloPagoPedido").textContent =
      urgente ? "Pago total" : "Anticipo";

    $("reglaPagoPedido").textContent =
      urgente ? "Obligatorio · 100% del total" : "Opcional · de 30% a 90% del total";

    form.querySelector('label[for="inpAnticipo"]').textContent =
      urgente ? "Monto total recibido (MXN) *" : "Monto del anticipo (MXN)";

    $("inpAnticipo").required = urgente && !pedidoEditando;

    if (urgente) {
      $("ayudaAnticipo").textContent =
        "Pago requerido: " + fmt(D.deCentavos(t));
      return;
    }

    if (t <= 0) { $("ayudaAnticipo").textContent = "Agrega productos para calcular el rango del anticipo."; return; }
    const { minC, maxC } = D.rangoAnticipo(t);
    const m = D.leerMonto(val("inpAnticipo"), { campo: "El anticipo" });
    $("ayudaAnticipo").textContent = val("inpAnticipo") && !errorAnticipo()
      ? `Saldo pendiente: ${fmt(D.deCentavos(t - m.centavos))}.`
      : `Rango permitido: de ${fmt(D.deCentavos(minC))} a ${fmt(D.deCentavos(maxC))}.`;
  }
  $("inpAnticipo").addEventListener("input", actualizarAyudaAnticipo);
  $("selPrioridad").addEventListener("change", actualizarAyudaAnticipo);

  function abrirRegistro(id = null) {
    form.reset();

    $("selPrioridad").replaceChildren(
      ...PRIORIDADES.map(p => new Option(p, p))
    );

    $("selPrioridad").value = "Normal";
    borrador = [];
    pedidoEditando = typeof id === "string" ? id : null;
    const edit = pedidoEditando ? pedidoPorId(pedidoEditando) : null;
    if (pedidoEditando && !edit) pedidoEditando = null;

    $("tituloRegistro").textContent = edit ? `Editar Pedido #${edit.id}` : "Registrar Pedido";
    $("selProducto").innerHTML = productos.map((p) => `<option value="${p.id}">${escapar(p.nombre)} — ${fmt(p.precio)}</option>`).join("");
    llenarClientes();
    mostrarCliente();
    limpiarErrores();
    /* Fecha local: toISOString() usa UTC y por la tarde-noche en México adelantaría el día. */
    $("inpFecha").min = edit ? "" : Vanabby.fechaISO();
    $("inpExtras").value = edit?.extras ?? "";
    if (edit) {
      $("selCliente").value = edit.clienteId;
      mostrarCliente();
      $("selModalidad").value = edit.modalidad;
      $("inpFecha").value = edit.fecha;
      $("inpHora").value = edit.hora;
      $("selPrioridad").value = edit.prioridad;
      borrador = edit.items.map(i => ({ pid: i.pid, cant: i.cant }));
    }
    /* El anticipo solo se captura al registrar; en un pedido con pagos se muestra y no se modifica. */
    const yaPagado = edit && pagosDe(edit).length > 0;
    $("inpAnticipo").disabled = Boolean(edit);
    $("selMetodoAnticipo").disabled = Boolean(edit);
    if (yaPagado) {
      $("inpAnticipo").value = anticipoDe(edit) || "";
      $("selMetodoAnticipo").value = pagosDe(edit)[0].metodo ?? "Efectivo";
    }
    renderBorrador();
    Vanabby.abrirModal("modalRegistrar");
  }

  $("btnRegistrarPedido").addEventListener("click", () => abrirRegistro());
  $("buscarCliente").addEventListener("input", (e) => llenarClientes(e.target.value));
  $("selCliente").addEventListener("change", mostrarCliente);
  $("selModalidad").addEventListener("change", renderBorrador);

  $("btnAgregarProducto").addEventListener("click", () => {
    const pid = Number($("selProducto").value);
    const cant = Math.max(1, parseInt($("inpCantidad").value, 10) || 1);
    const existente = borrador.find((i) => i.pid === pid);
    if (existente) existente.cant += cant;
    else borrador.push({ pid, cant });
    $("inpCantidad").value = 1;
    form.querySelector('[data-err="items"]').textContent = "";
    renderBorrador();
  });

  $("listaItems").addEventListener("click", (e) => {
    const b = e.target.closest("[data-quitar]");
    if (!b) return;
    borrador.splice(Number(b.dataset.quitar), 1);
    renderBorrador();
  });

  function validar() {
    const err = {};
    if (!$("selCliente").value) err.cliente = "Selecciona un cliente.";
    if (!$("selModalidad").value) err.modalidad = "Elige la modalidad.";
    if (!$("inpFecha").value) err.fecha = "Indica la fecha.";
    else if ($("inpFecha").value < Vanabby.fechaISO()) err.fecha = "La fecha de entrega no puede ser anterior a hoy.";
    else if ($("inpFecha").value < Vanabby.fechaISO()) err.fecha = "La fecha de entrega no puede ser anterior a hoy.";
    const hora = $("inpHora").value;
    if (!hora) err.hora = "Indica la hora.";
    else if (!((hora >= "10:00" && hora <= "15:00") ||
               (hora >= "16:00" && hora <= "21:00")))
      err.hora = "Horario de atención: 10:00 a 15:00 y 16:00 a 21:00.";
    if (!borrador.length) err.items = "Agrega al menos un producto.";
    const eAnt = errorAnticipo();
    if (eAnt) err.anticipo = eAnt;
    /* Al editar, el nuevo total no puede quedar por debajo de lo ya pagado. */
    const previo = pedidoEditando ? pedidoPorId(pedidoEditando) : null;
    if (previo && borrador.length && pagadoC(previo) > totalBorradorC()) {
      err.items = `El total no puede quedar por debajo de lo ya pagado (${fmt(D.deCentavos(pagadoC(previo)))}).`;
    }
    form.querySelectorAll("[data-err]").forEach((el) => {
      const campo = el.dataset.err;
      const avisoEnCaptura =
        (campo === "fecha" && $("inpFecha").value) ||
        (campo === "hora" && $("inpHora").value);

      el.textContent = avisoEnCaptura ? "" : (err[campo] || "");
    });
    return Object.keys(err).length === 0;
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();

    if (guardando || !validar()) return;

    const existente = pedidoEditando
      ? pedidoPorId(pedidoEditando) : null;

    const c = cliente(Number($("selCliente").value));
    const domicilio = $("selModalidad").value === A_DOMICILIO;

    if (!c)
      return Vanabby.toast("Selecciona un cliente válido.", "error");

    const direccionId = existente?.clienteId === c.id
      ? existente.direccionId ?? c.direccionId
      : c.direccionId;

    if (domicilio && !direccionId)
      return Vanabby.toast("El cliente no tiene dirección registrada.", "error");

    const prioridad = prioridadesBD.find(
      p => p.nombrePrioridad === $("selPrioridad").value
    );

    const datos = {
      clienteId: c.id,
      extras: $("inpExtras").value.trim(),
      prioridadId: prioridad?.prioridadId,
      fechaEntregaProgramada:
        $("inpFecha").value + "T" + $("inpHora").value,
      detalles: borrador.map(i => ({
        productoId: i.pid,
        cantidad: i.cant,
        precioUnitario: precioDe(i.pid)
      })),
      envio: domicilio ? { direccionId } : null
    };

    const anticipo = !existente && val("inpAnticipo")
      ? D.deCentavos(D.leerMonto(val("inpAnticipo")).centavos)
      : 0;

    const metodoPagoId = {
      Efectivo: 1,
      Tarjeta: 2,
      Transferencia: 3
    }[$("selMetodoAnticipo").value];
    const empleadoId = Vanabby.sesion.actual()?.empleadoId;

    if (anticipo > 0 && !empleadoId)
      return Vanabby.toast("No se identificó al empleado.", "error");

    if (!existente && esUrgente()) {
      datos.pagoInicial = {
        metodoPagoId,
        monto: anticipo,
        empleadoId
      };
    }

    guardando = true;
    let resultado;

    try {
      resultado = existente
        ? await Vanabby.api.put(`${API}/${existente.pedidoId}`, datos)
        : await Vanabby.api.post(API, datos);

    } catch (error) {
      Vanabby.toast(error.message, "error");
      guardando = false;
      return;
    }

    pedidoEditando = null;
    Vanabby.cerrarModal("modalRegistrar");

    try {
      if (anticipo > 0 && !datos.pagoInicial) {
        await Vanabby.api.post("/pagos", {
          ventaId: resultado.ventaId,
          metodoPagoId,
          tipo: "anticipo",
          monto: anticipo,
          empleadoId
        });
      }

      Vanabby.toast(
        existente ? "Pedido actualizado." : "Pedido registrado en PostgreSQL.",
        "ok"
      );

    } catch (error) {
      Vanabby.toast(
        "Pedido registrado, pero el anticipo no se guardó. Regístralo desde Pagos: "
          + error.message,
        "error"
      );
    } finally {
      guardando = false;
      await cargarPedidos();
    }
  });

  cargarPedidos().then(() => {
    const url = new URL(location.href);
    const id = url.searchParams.get("productoId");

    if (id === null || $("btnRegistrarPedido").disabled) return;

    url.searchParams.delete("productoId");
    history.replaceState(history.state, "", url);

    const seleccionado = producto(Number(id));

    if (!seleccionado) {
      return Vanabby.toast("El producto no está disponible.", "error");
    }

    abrirRegistro();

    $("selProducto").value = String(seleccionado.id);
    $("inpCantidad").value = "1";
    $("btnAgregarProducto").click();
  });
})();
