const { abrir, ok, resumen, esperar } = require("./h");
const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };

(async () => {
  console.log("Pedidos y Envíos: promociones, anticipo, pago contra entrega, repartidor y mapa");

  /* ===== PEDIDOS ===== */
  const p = await abrir("pedidos", { sesion: admin });
  const doc = p.w.document;
  const toast = (t) => p.toasts().some((x) => x.includes(t));
  const enviar = () => p.$("formPedido").dispatchEvent(new p.w.Event("submit", { cancelable: true, bubbles: true }));
  const cambiarEstado = (id, estado) => { const s = doc.querySelector(`select[data-estado="${id}"]`); s.value = estado; s.dispatchEvent(new p.w.Event("change", { bubbles: true })); };

  p.clic(p.$("btnRegistrarPedido"));
  p.escribir("selCliente", "1"); p.escribir("selModalidad", "A domicilio"); p.escribir("inpFecha", "2099-01-10"); p.escribir("inpHora", "12:00");
  p.escribir("selProducto", "4"); p.escribir("inpCantidad", "6"); p.clic(p.$("btnAgregarProducto"));
  ok(p.$("valSubtotal").textContent === "$3,300.00" && !p.$("lineaDescuento").hidden && p.$("valDescuento").textContent === "-$330.00" && p.$("valTotal").textContent === "$3,010.00",
    "el pedido aplica la promoción (6 cupcakes: -10%) y suma el envío: total $3,010.00", [p.$("valSubtotal").textContent, p.$("valDescuento").textContent, p.$("valTotal").textContent].join(" "));
  ok(p.$("textoPromos").textContent.includes("10% en Chocolate Cupcake"), "indica qué promoción se aplicó");
  ok(p.$("ayudaAnticipo").textContent.includes("$903.00") && p.$("ayudaAnticipo").textContent.includes("$2,709.00"), "muestra el rango del anticipo (30%–90% de $3,010)", p.$("ayudaAnticipo").textContent);

  p.escribir("inpAnticipo", "-100"); enviar();
  ok(doc.querySelector('[data-err="anticipo"]').textContent.includes("negativo"), "anticipo negativo rechazado", doc.querySelector('[data-err="anticipo"]').textContent);
  p.escribir("inpAnticipo", "50000"); enviar();
  ok(doc.querySelector('[data-err="anticipo"]').textContent.includes("entre $903.00 y $2,709.00") || doc.querySelector('[data-err="anticipo"]').textContent.includes("mayor"), "anticipo mayor al total rechazado", doc.querySelector('[data-err="anticipo"]').textContent);
  p.escribir("inpAnticipo", "99999999"); enviar();
  ok(doc.querySelector('[data-err="anticipo"]').textContent.includes("fuera de rango"), "anticipo desmesurado rechazado");
  ok(!doc.getElementById("tbodyPedidos").textContent.includes("PED-28"), "con anticipo inválido no se guarda el pedido");
  p.escribir("selMetodoAnticipo", "Efectivo"); p.escribir("inpAnticipo", "1000"); enviar();
  const fila = [...doc.querySelectorAll("#tbodyPedidos tr")].find((tr) => tr.textContent.includes("PED-28"));
  ok(!!fila && fila.textContent.includes("$3,010.00") && fila.textContent.includes("Saldo $2,010.00"), "el pedido se guarda con total $3,010.00 y saldo $2,010.00 tras el anticipo", fila && fila.textContent.replace(/\s+/g, " "));
  const guardado = JSON.parse(p.guardado().pedidos).find((x) => x.id === "PED-28");
  ok(guardado.descuento === 330 && guardado.pagos[0].monto === 1000 && guardado.pagos[0].tipo === "Anticipo", "el descuento y el anticipo quedan guardados con el pedido");

  // Nota de revisión (sin datos personales extra) y Descargar ticket
  p.clic(doc.querySelector('[data-ver="PED-28"]'));
  const nota = p.$("cuerpoComprobante").textContent.replace(/\s+/g, " ");
  ok(p.$("tituloComprobante").textContent.includes("Nota de revisión") && nota.includes("María García") && nota.includes("Anticipo pagado") && nota.includes("Saldo pendiente") && nota.includes("$2,010.00"), "el comprobante es una Nota de revisión con anticipo y saldo", nota.slice(0, 260));
  ok(!/Tel[eé]fono|Direcci[oó]n|951|Juárez|IVA|RFC|factura/i.test(nota), "la nota no pide ni muestra teléfono, dirección, IVA ni datos fiscales", nota);
  p.clic(p.$("btnDescargarTicket"));
  ok(/^ticket-PED-28\.txt$/.test(p.w.__descarga || ""), "'Descargar ticket' descarga el ticket del pedido", String(p.w.__descarga));
  p.w.document.getElementById("modalComprobante").hidden = true;

  // No se puede entregar sin liquidar el saldo
  cambiarEstado("PED-28", "Entregado");
  ok(!p.$("modalEntrega").hidden && p.$("entSaldo").textContent === "$2,010.00" && p.$("entPagado").textContent === "$1,000.00", "al marcar Entregado se pide cobrar solo el saldo ($2,010.00)", p.$("entSaldo").textContent);
  ok(JSON.parse(p.guardado().pedidos).find((x) => x.id === "PED-28").estado === "Pendiente", "el pedido sigue sin entregar hasta cobrar");
  p.escribir("selMetodoEntrega", "Transferencia");
  ok(p.$("entEfectivo").hidden && !p.$("entTransferencia").hidden, "con transferencia se oculta el cambio");
  p.escribir("entReferencia", "TR-9"); p.escribir("entTransferido", "1500");
  ok(!p.$("entAviso").hidden && p.$("entAviso").textContent.includes("Transferencia incompleta") && p.$("entAviso").textContent.includes("$510.00"), "transferencia incompleta: avisa que faltan $510.00", p.$("entAviso").textContent);
  p.clic(p.$("btnConfirmarEntrega"));
  ok(JSON.parse(p.guardado().pedidos).find((x) => x.id === "PED-28").estado === "Pendiente" && !p.$("modalEntrega").hidden, "transferencia incompleta: NO se entrega el pedido");
  p.escribir("selMetodoEntrega", "Efectivo"); p.escribir("entRecibido", "2000");
  ok(p.$("entCambio").textContent.includes("Faltan $10.00"), "efectivo insuficiente: faltan $10.00");
  p.clic(p.$("btnConfirmarEntrega"));
  ok(JSON.parse(p.guardado().pedidos).find((x) => x.id === "PED-28").estado === "Pendiente", "efectivo insuficiente: NO se entrega");
  p.escribir("entRecibido", "2100");
  ok(p.$("entCambio").textContent.includes("Cambio a devolver: $90.00"), "efectivo: cambio a devolver $90.00", p.$("entCambio").textContent);
  p.clic(p.$("btnConfirmarEntrega"));
  const ent = JSON.parse(p.guardado().pedidos).find((x) => x.id === "PED-28");
  ok(ent.estado === "Entregado" && ent.pagos.length === 2 && ent.pagos[1].monto === 2010 && ent.pagos[1].cambio === 90 && p.$("modalEntrega").hidden, "con el saldo cobrado el pedido se entrega ($2,010.00, cambio $90.00)");
  ok(doc.getElementById("tbodyPedidos").textContent.includes("Liquidado"), "la tabla muestra el pedido como liquidado");
  const bit = JSON.parse(p.crudo()["vanabby:bitacora"]);
  ok(bit.some((b) => b.accion === "Entrega con pago del saldo"), "la bitácora registra la entrega con pago");
  ok(p.errores.length === 0, "Pedidos sin errores de script", p.errores.join("|"));

  /* ===== ENVÍOS ===== */
  const e = await abrir("envios", { sesion: admin });
  const d2 = e.w.document;
  const t2 = (t) => e.toasts().some((x) => x.includes(t));
  e.clic(d2.querySelector('[data-ir="registrar"]'));
  ok(e.$("envio-repartidor").value === "" && e.$("envio-repartidor").options[0].textContent.includes("Selecciona"), "al registrar, el repartidor se elige a propósito");
  ok(e.$("mapa-formulario").classList.contains("sin-mapa") && /sin conexión/.test(e.$("mapa-formulario").textContent), "sin conexión el mapa avisa y se puede capturar latitud y longitud a mano");
  e.escribir("envio-pedido", "PED-1046"); e.escribir("envio-repartidor", ""); e.escribir("envio-direccion", "Calle Hidalgo 10"); e.escribir("envio-fecha", "2099-01-10"); e.escribir("envio-hora", "11:00");
  e.clic(e.$("guardar-formulario"));
  ok(t2("Elige al repartidor"), "exige elegir al repartidor", e.toasts().join("|"));
  e.escribir("envio-repartidor", "José Ramírez"); e.escribir("envio-lat", ""); e.escribir("envio-lng", "");
  e.clic(e.$("guardar-formulario"));
  ok(t2("Marca en el mapa la ubicación"), "exige marcar la ubicación de entrega", e.toasts().join("|"));
  e.escribir("envio-lat", "95"); e.escribir("envio-lng", "-96.7");
  e.clic(e.$("guardar-formulario"));
  ok(t2("no es válida"), "rechaza coordenadas fuera de rango");
  e.escribir("envio-lat", "17.0712"); e.escribir("envio-lng", "-96.7201");
  e.clic(e.$("guardar-formulario"));
  const f = d2.querySelector('tr[data-id="PED-1046"]');
  ok(f.dataset.repartidor === "José Ramírez" && f.dataset.lat === "17.0712" && f.dataset.lng === "-96.7201" && f.children[3].textContent === "José Ramírez", "se guarda el envío con repartidor y ubicación del mapa");
  ok(e.$("texto-guardar-formulario").textContent.length > 0 && !d2.getElementById("vista-listado").classList.contains("d-none"), "vuelve al listado tras guardar");
  e.clic(f.querySelector('[data-ir="detalle"]'));
  ok(e.$("detalle-coordenadas").textContent.includes("17.0712") && e.$("detalle-repartidor").textContent === "José Ramírez" && e.$("detalle-saldo").textContent.includes("$650.00"), "el detalle muestra repartidor, coordenadas y saldo por cobrar", e.$("detalle-saldo").textContent);

  // Entregar: cobrar el saldo del pedido (total - anticipo)
  const abrirEstado = (fila) => { const ev = new e.w.Event("show.bs.modal"); ev.relatedTarget = fila.querySelector("[data-bs-target='#modal-estado-envio']"); e.$("modal-estado-envio").dispatchEvent(ev); };
  const g = d2.querySelector('tr[data-id="PED-1048"]');   // total $850, pagado $400 → saldo $450
  abrirEstado(g);
  ok(!e.$("cobro-entrega").classList.contains("d-none") && e.$("cobro-saldo").textContent === "$450.00" && e.$("cobro-pagado").textContent === "$400.00", "al entregar se cobra solo el saldo ($450.00)", e.$("cobro-saldo").textContent);
  e.escribir("cobro-metodo", "Transferencia"); e.escribir("cobro-referencia", "TR-5"); e.escribir("cobro-transferido", "300");
  ok(!e.$("cobro-aviso").hidden && e.$("cobro-aviso").textContent.includes("faltan $150.00") && e.$("cobro-efectivo").classList.contains("d-none"), "transferencia incompleta: aviso, sin cálculo de cambio");
  e.clic(e.$("guardar-estado"));
  ok(g.dataset.estado === "Pendiente" && t2("Transferencia incompleta"), "transferencia incompleta: no se marca como entregado");
  e.escribir("cobro-metodo", "Efectivo"); e.escribir("cobro-recibido", "500");
  ok(e.$("cobro-cambio").textContent.includes("Cambio a devolver: $50.00"), "efectivo: devolución de cambio $50.00");
  e.clic(e.$("guardar-estado"));
  ok(g.dataset.estado === "Entregado" && g.dataset.pagado === "850", "con el saldo cobrado el envío queda Entregado y liquidado");
  const h = d2.querySelector('tr[data-id="PED-1047"]');   // ya liquidado: no pide cobro
  abrirEstado(h);
  ok(e.$("cobro-entrega").classList.contains("d-none"), "un pedido ya liquidado no pide cobro al entregar");
  ok(e.errores.length === 0, "Envíos sin errores de script", e.errores.join("|"));
  /* ===== Mapa con Leaflet (simulado) ===== */
  const m = await abrir("envios", { sesion: admin });
  const llamadas = { marcas: [], vistas: [], clic: null, capas: [], invalidaciones: 0 };
  m.w.L = {
    map: () => ({ setView(c, z) { llamadas.vistas.push(c); return this; }, on(t, fn) { if (t === "click") llamadas.clic = fn; }, invalidateSize() { llamadas.invalidaciones++; }, getZoom: () => 13 }),
    tileLayer: (url, opciones) => {
      const capa = {
        url, opciones, eventos: {},
        on(tipo, fn) { capa.eventos[tipo] = fn; return capa; },
        addTo() { llamadas.capas.push(capa); return capa; },
        remove() { capa.removida = true; }
      };
      return capa;
    },
    marker: (ll, o) => { const mk = { ll, draggable: o.draggable, addTo() { llamadas.marcas.push(mk); return mk; }, on() {}, setLatLng(x) { mk.ll = x; }, getLatLng: () => ({ lat: mk.ll[0], lng: mk.ll[1] }), remove() {} }; return mk; },
  };
  m.clic(m.w.document.querySelector('[data-ir="registrar"]'));
  ok(!m.$("mapa-formulario").classList.contains("sin-mapa") &&
    llamadas.capas[0].url === "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" &&
    llamadas.capas[0].opciones.subdomains === "abcd" && llamadas.capas[0].opciones.maxZoom === 19,
  "con Leaflet se carga Carto Voyager con sus opciones");
  ok(JSON.stringify(llamadas.vistas[0]) === JSON.stringify([17.0731, -96.7189]), "el mapa se centra en Oaxaca");
  llamadas.capas[0].eventos.tileerror();
  ok(llamadas.capas[0].removida &&
    llamadas.capas[1].url === "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  "si falla Carto se activa el mapa de respaldo de Esri");
  await esperar(160);
  ok(llamadas.invalidaciones > 0, "al mostrar el formulario se recalcula el tamaño del mapa");
  m.w.dispatchEvent(new m.w.Event("resize"));
  await esperar(160);
  ok(llamadas.invalidaciones > 1, "al redimensionar la pantalla Leaflet recalcula el tamaño del mapa");
  llamadas.clic({ latlng: { lat: 17.0601234567, lng: -96.7299999 } });
  ok(m.$("envio-lat").value === "17.060123" && m.$("envio-lng").value === "-96.73" && llamadas.marcas.length === 1 && llamadas.marcas[0].draggable === true, "un clic en el mapa llena latitud/longitud y coloca un marcador arrastrable");
  m.clic(m.$("quitar-ubicacion"));
  ok(m.$("envio-lat").value === "" && m.$("envio-lng").value === "", "'Quitar ubicación' limpia el punto");
  m.w.fetch = async () => ({ ok: true, json: async () => [] });
  m.escribir("envio-direccion", "Calle inexistente");
  m.clic(m.$("buscar-en-mapa"));
  await esperar();
  ok(!m.$("aviso-mapa-direccion").hidden && /No se encontró esa dirección/.test(m.$("aviso-mapa-direccion").textContent),
    "una búsqueda sin resultados muestra el aviso debajo de los controles");
  m.clic(m.w.document.querySelector('tr[data-id="PED-1048"] [data-ir="detalle"]'));
  ok(!m.$("mapa-detalle").classList.contains("sin-mapa") && llamadas.marcas.length >= 2, "el detalle muestra la ubicación guardada en un mapa");
  ok(m.errores.length === 0, "mapa sin errores de script", m.errores.join("|"));
  resumen();
})();
