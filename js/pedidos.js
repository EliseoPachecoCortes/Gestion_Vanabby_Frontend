/* ===== Pedidos ===== */
(() => {
  "use strict";

  const { $, escapar, moneda: fmt } = Vanabby;
  const D = Vanabby.dinero;

  /* ---------- Datos de ejemplo ---------- */
  const clientes = [
    { id: 1, nombre: "María García", telefono: "951 123 4567", colonia: "Centro", calle: "Av. Juárez", ext: "100", int: "", municipio: "Oaxaca de Juárez", estado: "Oaxaca", cp: "68000" },
    { id: 2, nombre: "Juan Pérez", telefono: "951 300 4002", colonia: "Reforma", calle: "Calle Reforma", ext: "101", int: "2", municipio: "Oaxaca de Juárez", estado: "Oaxaca", cp: "68050" },
    { id: 3, nombre: "Carlos Ruiz", telefono: "951 300 4003", colonia: "Cinco Señores", calle: "Av. Universidad", ext: "220", int: "B", municipio: "Oaxaca de Juárez", estado: "Oaxaca", cp: "68120" },
    { id: 4, nombre: "Sofía Hernández", telefono: "951 300 4005", colonia: "La Merced", calle: "Calle Murguía", ext: "77", int: "", municipio: "Oaxaca de Juárez", estado: "Oaxaca", cp: "68000" },
  ];
  const CLIENTE_VACIO = { nombre: "", telefono: "", colonia: "", calle: "", ext: "", int: "", municipio: "", estado: "", cp: "" };

  const productos = [
    { id: 1, nombre: "Pastel de Chocolate", precio: 350 },
    { id: 2, nombre: "Galletas de Vainilla", precio: 90 },
    { id: 3, nombre: "Red Velvet", precio: 480 },
    { id: 4, nombre: "Chocolate Cupcake", precio: 550 },
    { id: 5, nombre: "Fruit Tarte", precio: 600 },
    { id: 6, nombre: "Cupcake de fresa", precio: 508 },
    { id: 7, nombre: "Cupcake de limón y merengue", precio: 505 },
  ];

  const COSTO_ENVIO = 40;
  const A_DOMICILIO = "A domicilio";
  const ESTADOS = ["Pendiente", "En preparación", "En reparto", "Entregado", "Cancelado"];
  const PRIORIDADES = ["Urgente", "Normal", "No urgente"];
  const CLASES_ESTADO = { "Entregado": "est-entregado", "En reparto": "est-reparto", "En preparación": "est-preparacion", "Pendiente": "est-pendiente", "Cancelado": "est-cancelado" };

  const PEDIDOS_INICIALES = DatosDemo.pedidos;

  /* ---------- Estado (los datos guardados se validan antes de usarse) ---------- */
  let pedidos = Vanabby.cargar("pedidos", PEDIDOS_INICIALES, Array.isArray);
  let siguiente = Vanabby.cargar("pedidosSiguiente", 28, Number.isInteger);
  let borrador = [];           // productos del pedido en edición [{ pid, cant }]
  let pedidoCancelando = null;
  let pedidoEditando = null;   // id del pedido en edición (null = registro nuevo)

  const persistir = () => {
    Vanabby.guardar("pedidos", pedidos);
    Vanabby.guardar("pedidosSiguiente", siguiente);
  };

  /* ---------- Utilidades ---------- */
  const cliente = (id) => clientes.find((c) => c.id === id);
  const nombreCliente = (id) => cliente(id)?.nombre ?? "Cliente no encontrado";
  const producto = (id) => productos.find((p) => p.id === id);
  const pedidoPorId = (id) => pedidos.find((p) => p.id === id);
  const slug = (t) => Vanabby.normalizar(t).replace(/\s+/g, "-");

  /* Un producto que ya no está en el catálogo cuenta como $0 en vez de romper la pantalla. */
  const precioDe = (pid) => producto(pid)?.precio ?? 0;
  const nombreDe = (pid) => producto(pid)?.nombre ?? "Producto no disponible";

  /* Ofertas y promociones: cada línea y el pedido toman la mejor promoción vigente (ver js/dinero.js). */
  const cotizar = (items) => D.calcularTotales(items.map((i) => ({ producto_id: i.pid, cantidad: i.cant, precio: precioDe(i.pid) })));
  const subtotal = (items) => cotizar(items).subtotal;
  const envio = (modalidad) => (modalidad === A_DOMICILIO ? COSTO_ENVIO : 0);
  /* El descuento se guarda con el pedido: cambiar una promoción después no altera pedidos ya registrados. */
  const descuentoDe = (p) => Number(p.descuento) || 0;
  const totalC = (p) => D.aCentavos(subtotal(p.items)) - D.aCentavos(descuentoDe(p)) + D.aCentavos(envio(p.modalidad));
  const total = (p) => D.deCentavos(totalC(p));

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

  function renderTabla() {
    const filtro = $("filtroEstado").value;
    const lista = pedidos.filter((p) => !filtro || p.estado === filtro);
    $("contadorPedidos").textContent = pedidos.length;
    $("pieTabla").textContent = `Mostrando ${lista.length} de ${pedidos.length} pedidos`;

    $("tbodyPedidos").innerHTML = lista.map((p) => {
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
          <button class="btn-icon" data-editar="${id}" title="Editar pedido" aria-label="Editar pedido ${id}" ${bloqueo}><i class='bi bi-pencil' aria-hidden='true'></i></button>
          <button class="btn-icon" data-cancelar="${id}" title="Cancelar pedido" aria-label="Cancelar pedido ${id}" ${bloqueo}><i class='bi bi-trash' aria-hidden='true'></i></button>
          <button class="btn-icon" data-ver="${id}" title="Ver comprobante" aria-label="Ver comprobante de ${id}"><i class='bi bi-eye' aria-hidden='true'></i></button>
        </td>
      </tr>`;
    }).join("") || `<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">Sin pedidos para este filtro.</td></tr>`;
  }

  $("tbodyPedidos").addEventListener("change", (e) => {
    const t = e.target;
    const p = pedidoPorId(t.dataset.estado ?? t.dataset.prioridad);
    if (!p) return;
    if (t.dataset.estado) {
      /* No se entrega el pedido mientras quede saldo: primero se cobra (pago contra entrega). */
      if (t.value === "Entregado" && p.estado !== "Entregado" && saldoC(p) > 0) {
        renderTabla();           // la lista vuelve al estado anterior hasta que se cobre el saldo
        abrirEntrega(p);
        return;
      }
      const antes = p.estado;
      p.estado = t.value;
      Vanabby.auditar("Cambio de estado del pedido", { registro: p.id, antes, despues: p.estado });
      Vanabby.toast(`${p.id}: estado → ${p.estado}`, "ok");
    } else {
      const antes = p.prioridad;
      p.prioridad = t.value;
      Vanabby.auditar("Cambio de prioridad del pedido", { registro: p.id, antes, despues: p.prioridad });
    }
    persistir();
    renderTabla();
  });

  $("tbodyPedidos").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.editar) abrirRegistro(b.dataset.editar);
    if (b.dataset.cancelar) abrirCancelar(b.dataset.cancelar);
    if (b.dataset.ver) abrirComprobante(b.dataset.ver);
  });

  $("filtroEstado").addEventListener("change", renderTabla);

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

  $("btnConfirmarCancelar").addEventListener("click", () => {
    if (!pedidoCancelando) return;
    const p = pedidoCancelando;
    const estadoAnterior = p.estado;
    p.estado = "Cancelado";
    p.motivoCancelacion = document.querySelector('input[name="motivo"]:checked').value;
    p.comentario = $("comentarioCancel").value.trim();
    pedidoCancelando = null;
    persistir();
    Vanabby.cerrarModal("modalCancelar");
    Vanabby.auditar("Cancelar pedido", {
      registro: p.id, antes: estadoAnterior, despues: `Cancelado · ${p.motivoCancelacion}`, sensible: true, titulo: "Cancelación de un pedido"
    });
    Vanabby.toast(`Pedido ${p.id} cancelado.`);
    renderTabla();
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
      subtotal: calc.subtotal, descuento: descuentoDe(p), envio: envio(p.modalidad), total: total(p), anticipo: anticipoDe(p),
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

  $("btnConfirmarEntrega").addEventListener("click", () => {
    const p = pedidoEntregando;
    if (!p) return;
    const tipo = tipoEntrega();
    if (tipo === "transferencia" && !val("entReferencia")) return Vanabby.toast("Escribe la referencia de la transferencia.", "error");

    const cobro = cobroEntrega();
    if (cobro.error) {   // efectivo insuficiente o transferencia incompleta: NO se entrega
      $("entAviso").hidden = false;
      $("entAviso").textContent = cobro.error;
      return Vanabby.toast(cobro.error, "error");
    }

    const saldo = D.deCentavos(saldoC(p));
    const metodo = $("selMetodoEntrega").value;
    p.pagos = [...pagosDe(p), {
      tipo: "Liquidación", monto: saldo, metodo, fecha: Vanabby.fechaISO(), cambio: cobro.cambioC ? D.deCentavos(cobro.cambioC) : 0,
      referencia: tipo === "transferencia" ? val("entReferencia") : undefined,
    }];
    const antes = p.estado;
    p.estado = "Entregado";
    pedidoEntregando = null;
    persistir();
    Vanabby.cerrarModal("modalEntrega");
    Vanabby.auditar("Entrega con pago del saldo", { registro: p.id, antes: `${antes} · saldo ${fmt(saldo)}`, despues: `Entregado · liquidado con ${metodo}` });
    Vanabby.toast(`Pedido ${p.id} entregado. Saldo cobrado: ${fmt(saldo)}${cobro.cambioC ? ` · cambio ${fmt(D.deCentavos(cobro.cambioC))}` : ""}.`, "ok");
    renderTabla();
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

  function renderBorrador() {
    $("listaItems").innerHTML = borrador.map((i, idx) => `
      <li><span class="n">${idx + 1}</span><span class="desc">${escapar(nombreDe(i.pid))} × ${i.cant}</span>
        <strong>${fmt(precioDe(i.pid) * i.cant)}</strong>
        <button type="button" class="quitar" data-quitar="${idx}" title="Quitar" aria-label="Quitar ${escapar(nombreDe(i.pid))}"><i class='bi bi-x-lg' aria-hidden='true'></i></button></li>`).join("");
    const costoEnvio = envio($("selModalidad").value);
    const calc = cotizar(borrador);
    const promos = D.promocionesAplicadas(calc);
    $("valSubtotal").textContent = fmt(calc.subtotal);
    $("lineaDescuento").hidden = calc.descuentoC === 0;
    $("lblDescuento").textContent = promos.length ? `Descuento (${promos.join(", ")}):` : "Descuento:";
    $("valDescuento").textContent = "-" + fmt(calc.descuento);
    $("lblEnvio").textContent = "Envío (Oaxaca, Oaxaca):";
    $("valEnvio").textContent = fmt(costoEnvio);
    $("valTotal").textContent = fmt(D.deCentavos(calc.totalC + D.aCentavos(costoEnvio)));
    $("textoPromos").textContent = promos.length ? `Promociones aplicadas: ${promos.join(", ")}.` : "Se aplican las ofertas y promociones vigentes.";
    actualizarAyudaAnticipo();
  }

  /* ---------- Anticipo del pedido (30% a 90%, sin negativos ni montos fuera de rango) ---------- */
  const totalBorradorC = () => cotizar(borrador).totalC + D.aCentavos(envio($("selModalidad").value));

  function errorAnticipo() {
    if (!val("inpAnticipo") || $("inpAnticipo").disabled) return "";
    const m = D.leerMonto(val("inpAnticipo"), { campo: "El anticipo" });
    return m.error || D.validarAnticipo(m.centavos, totalBorradorC());
  }

  function actualizarAyudaAnticipo() {
    const t = totalBorradorC();
    if (t <= 0) { $("ayudaAnticipo").textContent = "Agrega productos para calcular el rango del anticipo."; return; }
    const { minC, maxC } = D.rangoAnticipo(t);
    const m = D.leerMonto(val("inpAnticipo"), { campo: "El anticipo" });
    $("ayudaAnticipo").textContent = val("inpAnticipo") && !errorAnticipo()
      ? `Saldo pendiente: ${fmt(D.deCentavos(t - m.centavos))}.`
      : `Rango permitido: de ${fmt(D.deCentavos(minC))} a ${fmt(D.deCentavos(maxC))}.`;
  }
  $("inpAnticipo").addEventListener("input", actualizarAyudaAnticipo);

  function abrirRegistro(id = null) {
    form.reset();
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
    if (edit) {
      $("selCliente").value = edit.clienteId;
      mostrarCliente();
      $("selModalidad").value = edit.modalidad;
      $("inpFecha").value = edit.fecha;
      $("inpHora").value = edit.hora;
      $("selPrioridad").value = edit.prioridad;
      borrador = edit.items.map((i) => ({ ...i }));
    }
    /* El anticipo solo se captura al registrar; en un pedido con pagos se muestra y no se modifica. */
    const yaPagado = edit && pagosDe(edit).length > 0;
    $("inpAnticipo").disabled = Boolean(yaPagado);
    $("selMetodoAnticipo").disabled = Boolean(yaPagado);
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
    if (!$("inpHora").value) err.hora = "Indica la hora.";
    if (!borrador.length) err.items = "Agrega al menos un producto.";
    const eAnt = errorAnticipo();
    if (eAnt) err.anticipo = eAnt;
    /* Al editar, el nuevo total no puede quedar por debajo de lo ya pagado. */
    const previo = pedidoEditando ? pedidoPorId(pedidoEditando) : null;
    if (previo && borrador.length && pagadoC(previo) > totalBorradorC()) {
      err.items = `El total no puede quedar por debajo de lo ya pagado (${fmt(D.deCentavos(pagadoC(previo)))}).`;
    }
    form.querySelectorAll("[data-err]").forEach((el) => (el.textContent = err[el.dataset.err] || ""));
    return Object.keys(err).length === 0;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validar()) return;

    const datos = {
      clienteId: Number($("selCliente").value),
      fecha: $("inpFecha").value,
      hora: $("inpHora").value,
      modalidad: $("selModalidad").value,
      prioridad: $("selPrioridad").value,
      items: borrador.map((i) => ({ ...i })),
    };
    const calc = cotizar(borrador);
    datos.descuento = calc.descuento;                 // se congela con el pedido
    datos.promos = D.promocionesAplicadas(calc);

    const existente = pedidoEditando ? pedidoPorId(pedidoEditando) : null;
    let pedido;
    if (existente) {
      pedido = Object.assign(existente, datos);
      Vanabby.auditar("Editar pedido", { registro: pedido.id, antes: "—", despues: fmt(total(pedido)) });
      Vanabby.toast(`Pedido ${pedido.id} actualizado (${fmt(total(pedido))})`, "ok");
    } else {
      pedido = { id: `PED-${siguiente++}`, estado: "Pendiente", ...datos };
      if (val("inpAnticipo")) {
        const monto = D.deCentavos(D.leerMonto(val("inpAnticipo")).centavos);
        pedido.pagos = [{ tipo: "Anticipo", monto, metodo: $("selMetodoAnticipo").value, fecha: Vanabby.fechaISO(), cambio: 0 }];
      }
      pedidos.push(pedido);
      Vanabby.auditar("Registrar pedido", { registro: pedido.id, antes: "—", despues: fmt(total(pedido)) });
      Vanabby.toast(`Pedido ${pedido.id} registrado por ${fmt(total(pedido))}`, "ok");
    }
    pedidoEditando = null;
    persistir();
    Vanabby.cerrarModal("modalRegistrar");
    renderTabla();
  });

  document.addEventListener("DOMContentLoaded", renderTabla);
})();
