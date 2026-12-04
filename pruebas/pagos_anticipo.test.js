const { abrir, ok, resumen } = require("./h");
const admin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };

/* El pedido de ejemplo: Pastel de zanahoria ($3,000) + 6 Cupcakes ($200 c/u = $1,200) = $4,200.
   La promoción "10% en Chocolate Cupcake (6 o más)" descuenta $120, así que el total a pagar es $4,080.00. */
(async () => {
  console.log("Pagos: promociones, anticipo, saldo, cambio, transferencia, ticket y corte de caja");
  const p = await abrir("pagos", { sesion: admin });
  const doc = p.w.document;
  const enviar = () => p.$("formulario-pago").dispatchEvent(new p.w.Event("submit", { cancelable: true, bubbles: true }));
  const llenarTarjeta = () => { p.clic(p.$("metodo-tarjeta")); p.escribir("numero-tarjeta", "1234567789000056"); p.escribir("vencimiento", "05/28"); p.escribir("codigo-seguridad", "357"); p.escribir("titular", "Ana García"); };
  const filas = () => doc.querySelectorAll("#tabla-pagos .fila-pago");
  const primera = () => doc.querySelector("#tabla-pagos .fila-pago");
  const abrirModal = (id, origen) => { const ev = new p.w.Event("show.bs.modal"); ev.relatedTarget = origen; p.$(id).dispatchEvent(ev); };
  const toast = (texto) => p.toasts().some((t) => t.includes(texto));

  // ---- Validación inline y límites de transferencia
  p.clic(p.$("metodo-transferencia"));
  const referencia = p.$("referencia-transferencia");
  const montoTransferido = p.$("monto-transferido");
  ok(referencia.required && referencia.maxLength === 18 && referencia.inputMode === "numeric", "la referencia es obligatoria, numérica y admite hasta 18 dígitos");
  ok(p.$("error-referencia-transferencia").textContent === "La referencia de transferencia es obligatoria." &&
     p.$("error-monto-transferido").textContent === "El monto transferido es obligatorio.", "al abrir transferencia se muestran ambos errores debajo de sus campos");
  const pagosAntesDeValidar = filas().length;
  enviar();
  ok(filas().length === pagosAntesDeValidar && toast("La referencia de transferencia es obligatoria."), "el submit detiene el pago si falla la validación de transferencia");
  p.escribir("referencia-transferencia", "123456789012345");
  ok(p.$("error-referencia-transferencia").textContent.includes("Actual: 15"), "la referencia de 15 dígitos muestra la longitud actual");
  p.escribir("referencia-transferencia", "1234567890123456");
  ok(!p.$("error-referencia-transferencia").textContent && !referencia.classList.contains("input-invalid"), "una referencia de 16 dígitos limpia el error inmediatamente");
  p.escribir("referencia-transferencia", "12345678901234567");
  ok(p.$("error-referencia-transferencia").textContent.includes("Actual: 17"), "la referencia de 17 dígitos es inválida");
  p.escribir("referencia-transferencia", "123456789012345678");
  ok(!p.$("error-referencia-transferencia").textContent, "una referencia CLABE de 18 dígitos es válida");
  const excedeReferencia = new p.w.KeyboardEvent("keydown", { key: "9", bubbles: true, cancelable: true });
  referencia.dispatchEvent(excedeReferencia);
  ok(excedeReferencia.defaultPrevented && p.$("error-referencia-transferencia").textContent === "Límite máximo alcanzado: 18 dígitos.", "la referencia bloquea la tecla que excede 18 dígitos");
  referencia.value = "";
  const pegarReferencia = new p.w.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(pegarReferencia, "clipboardData", { value: { getData: () => "1234567890123456789" } });
  referencia.dispatchEvent(pegarReferencia);
  ok(referencia.value.length === 18 && p.$("error-referencia-transferencia").textContent === "Límite máximo alcanzado: 18 dígitos.", "pegar una referencia extensa la recorta a 18 y muestra el límite");
  p.escribir("referencia-transferencia", "1234567890123456");
  p.escribir("monto-transferido", "0");
  ok(p.$("error-monto-transferido").textContent === "El monto debe ser mayor a $0.00.", "el monto cero se marca como inválido");
  p.escribir("monto-transferido", "123456.78");
  ok(p.$("error-monto-transferido").textContent === "Máximo 5 cifras enteras (hasta $99,999.99).", "el monto no admite más de cinco cifras enteras");
  p.escribir("monto-transferido", "0.01");
  ok(!p.$("error-monto-transferido").textContent, "el límite inferior válido es $0.01");
  p.escribir("monto-transferido", "99999.99");
  ok(!p.$("error-monto-transferido").textContent, "el monto máximo de $99,999.99 es válido");
  const excedeMonto = new p.w.KeyboardEvent("keydown", { key: "9", bubbles: true, cancelable: true });
  montoTransferido.value = "12345.99";
  montoTransferido.dispatchEvent(excedeMonto);
  ok(excedeMonto.defaultPrevented && p.$("error-monto-transferido").textContent === "Máximo 5 cifras enteras (hasta $99,999.99).", "el monto bloquea una cifra decimal adicional");
  p.escribir("monto-transferido", "4200.00");
  ok(!p.$("error-monto-transferido").textContent && !montoTransferido.classList.contains("input-invalid") &&
     !p.$("grupo-monto-transferido").classList.contains("input-invalid"), "un monto válido limpia el mensaje y los bordes inválidos");
  const pegarMontoInvalido = new p.w.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(pegarMontoInvalido, "clipboardData", { value: { getData: () => "- 4a" } });
  montoTransferido.dispatchEvent(pegarMontoInvalido);
  ok(pegarMontoInvalido.defaultPrevented && montoTransferido.value === "4200.00", "pegar letras, signos o espacios en el monto se bloquea");
  p.clic(p.$("metodo-tarjeta"));

  // ---- Sin facturación fiscal
  const html = doc.body.innerHTML;
  ok(!/factura|rfc|cfdi|raz[oó]n social/i.test(doc.body.textContent) && !doc.getElementById("pago-rfc") && !doc.getElementById("uso-cfdi") && !doc.getElementById("modal-factura") && !doc.getElementById("requiere-factura"),
    "no queda ningún campo, etiqueta ni descarga de factura, RFC, razón social o CFDI");
  ok(!!p.$("descargar-ticket") && p.$("descargar-ticket").textContent.includes("Descargar Ticket"), "el botón es 'Descargar Ticket'");

  // ---- Ofertas y promociones en el total
  ok(p.$("total-pagar").textContent.includes("$4,080.00") && p.$("desglose-resumen").textContent.includes("-$120.00") && p.$("promos-aplicadas").textContent.includes("10% en Chocolate Cupcake"),
    "el resumen aplica la promoción: subtotal $4,200, descuento $120, total $4,080", p.$("total-pagar").textContent + p.$("desglose-resumen").textContent);

  // ---- Anticipo: rango y validaciones
  llenarTarjeta();
  p.clic(p.$("tipo-anticipo"));
  ok(!p.$("campo-anticipo").classList.contains("d-none") && p.$("ayuda-anticipo").textContent.includes("$1,224.00") && p.$("ayuda-anticipo").textContent.includes("$3,672.00"), "al elegir anticipo aparece el rango 30%–90% ($1,224 a $3,672)", p.$("ayuda-anticipo").textContent);
  p.escribir("monto-anticipo", "1000"); enviar();
  ok(toast("entre $1,224.00 y $3,672.00"), "rechaza un anticipo menor al 30%", p.toasts().join("|"));
  p.escribir("monto-anticipo", "4000"); enviar();
  ok(p.toasts().filter((t) => t.includes("entre $1,224.00")).length === 2, "rechaza un anticipo mayor al 90%");
  p.escribir("monto-anticipo", "-500"); enviar();
  ok(toast("no puede ser negativo"), "rechaza un anticipo negativo", p.toasts().join("|"));
  p.escribir("monto-anticipo", "99999999"); enviar();
  ok(toast("fuera de rango"), "rechaza un anticipo desmesurado", p.toasts().join("|"));
  p.escribir("monto-anticipo", "4080"); enviar();
  ok(toast("igual o mayor al total"), "rechaza un anticipo igual al total");
  p.escribir("monto-anticipo", "abc"); enviar();
  ok(toast("Indica el monto") || toast("no es un número"), "rechaza un anticipo que no es número");
  p.escribir("monto-anticipo", ""); enviar();
  ok(toast("Indica el monto"), "exige el monto del anticipo");
  ok(filas().length === 5, "ninguno de los intentos inválidos registró un pago", String(filas().length));
  p.escribir("monto-anticipo", "2000");
  ok(p.$("ayuda-anticipo").textContent.includes("$2,080.00"), "muestra el saldo pendiente al escribir el monto ($2,080.00)", p.$("ayuda-anticipo").textContent);
  enviar();
  const fila = primera();
  ok(filas().length === 6 && fila.children[4].textContent === "$2,000.00 MXN", "registra el anticipo por $2,000.00", fila.children[4].textContent);
  ok(fila.dataset.estado === "anticipo" && fila.dataset.saldo === "2080" && fila.dataset.total === "4080" && fila.children[5].textContent.includes("Anticipo") && fila.children[5].textContent.includes("$2,080.00"), "estado Anticipo con saldo de $2,080.00 (toma en cuenta la promoción)");
  ok(p.$("monto-recibo").textContent === "$2,000.00 MXN" && !p.$("saldo-recibo").hidden && p.$("saldo-recibo").textContent.includes("$2,080.00"), "la confirmación muestra el monto cobrado y el saldo");
  ok(p.$("cliente-confirmado").textContent === "Ana García" && /^#PB-\d{4}$/.test(p.$("folio-confirmado").textContent), "la nota de revisión solo muestra el nombre del cliente y el folio");
  ok(!!fila.querySelector("[data-liquidar]"), "la fila tiene botón para liquidar saldo");

  // ---- Ticket / nota de revisión
  abrirModal("modal-ticket", fila.querySelector("button"));
  const ticket = doc.querySelector("#modal-ticket .ticket").textContent.replace(/\s+/g, " ");
  ok(ticket.includes("NOTA DE REVISIÓN") && ticket.includes("Ana García") && ticket.includes("Anticipo pagado") && ticket.includes("$2,000.00") && ticket.includes("Saldo pendiente") && ticket.includes("$2,080.00") && ticket.includes("$4,080.00") && ticket.includes("Descuento"), "el ticket es una Nota de revisión con total, descuento, anticipo y saldo", ticket.slice(0, 300));
  ok(!/IVA/.test(ticket), "el ticket ya no desglosa IVA");
  p.clic(p.$("descargar-ticket-modal"));
  ok(p.w.__descarga && /^ticket-PB-\d{4}\.txt$/.test(p.w.__descarga), "'Descargar ticket' genera el archivo del ticket", String(p.w.__descarga));
  const texto = await new Promise((r) => { const fr = new p.w.FileReader(); fr.onload = () => r(fr.result); fr.readAsText(p.w.__blob); });
  ok(texto.includes("NOTA DE REVISIÓN") && texto.includes("Cliente: Ana García") && texto.includes("Saldo pendiente: $2,080.00") && !/rfc|factura|cfdi/i.test(texto), "el archivo del ticket lleva el nombre del cliente y no datos fiscales", texto.slice(0, 200));

  // ---- Filtro
  p.escribir("filtro-pagos", "anticipo");
  const visibles = [...filas()].filter((f) => !f.hidden && f.style.display !== "none" && !f.classList.contains("d-none"));
  ok(visibles.length === 1, "el filtro 'Anticipo' deja solo esa fila", String(visibles.length));
  p.escribir("filtro-pagos", "todos");

  // ---- Liquidar el saldo: solo lo que falta, con cambio en efectivo
  abrirModal("modal-liquidar", fila.querySelector("[data-liquidar]"));
  ok(p.$("texto-liquidar").textContent.includes("$2,080.00"), "el modal de liquidación pide solo el saldo ($2,080.00), no el total");
  p.escribir("metodo-liquidar", "Efectivo"); p.clic(p.$("confirmar-liquidar"));
  ok(fila.dataset.estado === "anticipo" && toast("Indica") || toast("obligatorio"), "efectivo sin monto recibido no liquida", p.toasts().join("|"));
  p.escribir("liquidar-recibido", "2000");
  ok(p.$("liquidar-cambio").textContent.includes("Faltan") && p.$("liquidar-cambio").textContent.includes("$80.00"), "efectivo insuficiente: avisa que faltan $80.00");
  p.clic(p.$("confirmar-liquidar"));
  ok(fila.dataset.saldo === "2080" && fila.dataset.estado === "anticipo", "con efectivo insuficiente la venta NO se liquida");
  p.escribir("liquidar-recibido", "2100");
  ok(p.$("liquidar-valor-cambio").textContent === "$20.00", "el cambio calculado es $20.00", p.$("liquidar-cambio").textContent);
  p.clic(p.$("confirmar-liquidar"));
  ok(fila.dataset.estado === "pagado" && fila.dataset.saldo === "0" && fila.children[4].textContent === "$4,080.00 MXN" && !fila.querySelector("[data-liquidar]") && fila.children[3].textContent === "Tarjeta + Efectivo" && fila.dataset.cambio === "20",
    "al liquidar queda pagada ($4,080.00), sin saldo y con cambio $20.00", fila.children[3].textContent + " " + fila.children[4].textContent + " " + fila.dataset.estado);
  abrirModal("modal-ticket", fila.querySelector("button"));
  const t2 = doc.querySelector("#modal-ticket .ticket").textContent.replace(/\s+/g, " ");
  ok(t2.includes("Liquidación") && t2.includes("Cambio entregado") && t2.includes("$20.00"), "el ticket de una venta liquidada muestra la liquidación y el cambio");
  p.clic(p.$("confirmar-liquidar")); ok(toast("no tiene saldo"), "no se puede liquidar dos veces");
  const bit = JSON.parse(p.crudo()["vanabby:bitacora"]);
  ok(bit.some((b) => b.accion === "Registrar anticipo") && bit.some((b) => b.accion === "Liquidar saldo"), "la bitácora registra el anticipo y la liquidación");

  // ---- Liquidar por transferencia incompleta
  p.clic(p.$("tipo-anticipo")); p.escribir("monto-anticipo", "1500"); p.clic(p.$("metodo-efectivo")); p.escribir("efectivo-recibido", "1500"); enviar();
  const f3 = primera();
  ok(f3.dataset.saldo === "2580" && f3.dataset.estado === "anticipo", "segundo anticipo de $1,500 (efectivo exacto, sin cambio): saldo $2,580");
  abrirModal("modal-liquidar", f3.querySelector("[data-liquidar]"));
  p.escribir("metodo-liquidar", "Transferencia");
  ok(!p.$("liquidar-transferencia").classList.contains("d-none") && p.$("liquidar-efectivo").classList.contains("d-none"), "con transferencia se oculta el cálculo de cambio");
  p.escribir("liquidar-referencia", "1234567890123456"); p.escribir("liquidar-transferido", "2000");
  ok(!p.$("error-liquidar-referencia").textContent && !p.$("error-liquidar-transferido").textContent, "una referencia y monto válidos no muestran errores de formato");
  p.clic(p.$("confirmar-liquidar"));
  ok(f3.dataset.saldo === "2580" && f3.dataset.estado === "anticipo" && toast("faltan $580.00"), "transferencia incompleta: se bloquea y avisa que faltan $580.00");
  p.escribir("liquidar-transferido", "2580"); p.clic(p.$("confirmar-liquidar"));
  ok(f3.dataset.saldo === "0" && f3.dataset.estado === "pagado" && !f3.dataset.cambio, "transferencia completa: se liquida y no hay cambio");

  // ---- Pago total en efectivo con cambio
  p.clic(p.$("tipo-total")); p.clic(p.$("metodo-efectivo")); p.escribir("efectivo-recibido", "100");
  ok(p.$("cambio-efectivo").textContent.includes("Faltan") && p.$("cambio-efectivo").textContent.includes("$3,980.00"), "efectivo insuficiente: avisa cuánto falta");
  enviar(); ok(toast("El efectivo no alcanza"), "efectivo insuficiente sigue validándose");
  p.escribir("efectivo-recibido", "-5"); enviar();
  ok(toast("no puede ser negativo"), "el efectivo recibido no acepta negativos");
  p.escribir("efectivo-recibido", "4100");
  ok(p.$("valor-cambio").textContent === "$20.00", "efectivo: muestra la devolución del cambio ($20.00)", p.$("cambio-efectivo").textContent);
  enviar();
  const f4 = primera();
  ok(f4.dataset.estado === "pagado" && f4.dataset.saldo === "0" && !f4.dataset.anticipo && !f4.querySelector("[data-saldo]") && f4.dataset.cambio === "20", "un pago total no genera saldo y guarda el cambio");
  ok(p.$("saldo-recibo").textContent.includes("Cambio devuelto: $20.00"), "la confirmación indica el cambio devuelto");

  // ---- Pago total por transferencia
  p.clic(p.$("metodo-transferencia"));
  ok(!p.$("cambio-efectivo").offsetParent || p.$("cambio-efectivo").closest("[data-campos-metodo]").classList.contains("d-none"), "con transferencia no se muestra el cálculo de cambio");
  p.escribir("referencia-transferencia", "123456789012345678"); p.escribir("monto-transferido", "4000");
  ok(!p.$("error-referencia-transferencia").textContent && !p.$("error-monto-transferido").textContent, "referencia y monto válidos limpian sus errores inline");
  const antes = filas().length;
  enviar();
  ok(filas().length === antes && toast("Transferencia incompleta"), "transferencia incompleta: bloquea el avance y no registra el pago");
  p.escribir("monto-transferido", "4080"); enviar();
  const f5 = primera();
  ok(filas().length === antes + 1 && f5.dataset.estado === "pagado" && f5.children[3].textContent === "Transferencia" && !f5.dataset.cambio, "transferencia completa: se registra sin cambio");

  // ---- Pago contra entrega
  p.clic(p.$("tipo-entrega"));
  ok(p.$("campo-anticipo").classList.contains("d-none"), "contra entrega no pide anticipo");
  enviar();
  const f6 = primera();
  ok(f6.dataset.estado === "pendiente" && f6.dataset.saldo === "4080" && f6.children[3].textContent === "Contra entrega" && !!f6.querySelector("[data-liquidar]"), "pago contra entrega: queda pendiente con el saldo completo para cobrar al entregar");
  abrirModal("modal-liquidar", f6.querySelector("[data-liquidar]"));
  p.escribir("metodo-liquidar", "Efectivo"); p.escribir("liquidar-recibido", "4100"); p.clic(p.$("confirmar-liquidar"));
  ok(f6.dataset.estado === "pagado" && f6.children[3].textContent === "Efectivo" && f6.dataset.cambio === "20", "al entregar se cobra el total y se devuelve el cambio");

  // ---- Corte de caja: fondo para el día siguiente
  ok(p.$("fondo-150").value === "150" && p.$("fondo-200").value === "200" && p.$("fondo-300").value === "300", "el corte ofrece las opciones rápidas $150, $200 y $300");
  p.clic(p.$("cerrar-caja"));
  ok(toast("Elige con cuánto queda la caja") && !doc.getElementById("vista-cerrada").classList.contains("d-none") === false, "no se cierra la caja sin elegir el fondo del día siguiente", p.toasts().join("|"));
  p.clic(p.$("fondo-200"));
  ok(p.$("estado-fondo").textContent.includes("sin verificar"), "el fondo sin contar queda sin verificar");
  p.clic(p.$("cerrar-caja"));
  ok(toast("Cuenta físicamente el fondo"), "exige contar el fondo antes de cerrar");
  p.escribir("fondo-contado", "150");
  ok(p.$("estado-fondo").textContent.includes("No coincide"), "un fondo contado distinto no coincide");
  p.clic(p.$("cerrar-caja"));
  ok(toast("no coincide con el fondo elegido"), "bloquea el cierre si el fondo contado no coincide");
  p.escribir("fondo-contado", "200");
  ok(p.$("estado-fondo").textContent.includes("verificado") && p.$("retiro-caja").textContent.includes("$15,900.00"), "con el fondo contado correcto queda verificado y calcula el retiro ($16,100 - $200)", p.$("retiro-caja").textContent);
  p.escribir("conteo-real", "-10");
  p.clic(p.$("cerrar-caja"));
  ok(toast("no puede ser negativo"), "el conteo real no acepta negativos");
  p.escribir("conteo-real", "150"); p.clic(p.$("cerrar-caja"));
  ok(toast("no puede ser mayor al efectivo contado"), "el fondo no puede ser mayor al efectivo contado");
  p.escribir("conteo-real", "16100"); p.clic(p.$("cerrar-caja"));
  ok(!doc.getElementById("vista-cerrada").classList.contains("d-none") && p.$("fondo-final").textContent === "$200.00 MXN" && p.$("retiro-final").textContent === "$15,900.00 MXN", "con todo correcto se cierra la caja y muestra el fondo para mañana", p.$("fondo-final").textContent);
  ok(JSON.parse(p.crudo()["vanabby:fondoCaja"]).monto === 200, "el fondo de $200 queda guardado para el día siguiente");
  ok(!/IVA de referencia/.test(doc.body.textContent), "el corte ya no muestra el IVA de referencia");

  console.log("Errores de script:", p.errores.join(" | ") || "ninguno");
  ok(p.errores.length === 0, "sin errores de script");
  resumen();
})();
