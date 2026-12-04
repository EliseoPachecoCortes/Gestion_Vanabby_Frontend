/* ===== Dinero, anticipos, cobro y promociones =====
   Se carga después de common.js en Pagos, Pedidos y Envíos. Es el espejo en el navegador de servidor/utilidades.js:
   las mismas reglas, para que la pantalla y el servidor siempre den el mismo resultado.
   Todo el dinero se calcula en CENTAVOS ENTEROS y se redondea una sola vez (mitad hacia arriba). */
(() => {
  "use strict";

  const MAX_MONTO = 1000000;            // tope de cualquier cobro o anticipo
  const MIN_ANTICIPO = 0.3;             // anticipo de 30% a 90% del total
  const MAX_ANTICIPO = 0.9;
  const FONDOS_SUGERIDOS = [150, 200, 300];

  const aCentavos = (n) => Math.round((Number(n) + Number.EPSILON) * 100);
  const deCentavos = (c) => c / 100;
  const redondear = (n) => deCentavos(aCentavos(n));
  const fmt = (n) => Vanabby.moneda(n);
  const fmtC = (c) => fmt(deCentavos(c));

  /* ---------- Lectura segura de montos ----------
     Devuelve { centavos, error }. Rechaza vacío, texto, negativos, cero (si no se permite) y montos fuera de rango. */
  function leerMonto(valor, { campo = "El monto", permitirCero = false, max = MAX_MONTO } = {}) {
    const texto = String(valor ?? "").trim();
    if (texto === "") return { centavos: 0, error: `${campo} es obligatorio.` };
    if (!/^-?\d+(\.\d+)?$/.test(texto)) return { centavos: 0, error: `${campo} no es un número válido.` };
    const n = Number(texto);
    if (n < 0) return { centavos: 0, error: `${campo} no puede ser negativo.` };
    const c = aCentavos(n);
    if (c === 0 && !permitirCero) return { centavos: 0, error: `${campo} debe ser mayor a cero.` };
    if (c > aCentavos(max)) return { centavos: 0, error: `${campo} está fuera de rango (máximo ${fmt(max)}).` };
    return { centavos: c, error: "" };
  }

  /* ---------- Anticipo ---------- */
  const rangoAnticipo = (totalC) => ({ minC: Math.round(totalC * MIN_ANTICIPO), maxC: Math.round(totalC * MAX_ANTICIPO) });

  /* Devuelve el mensaje del problema o "" si el anticipo es válido para ese total. */
  function validarAnticipo(montoC, totalC) {
    if (totalC <= 0) return "El pedido no tiene un total por cobrar.";
    if (montoC >= totalC) return `El anticipo no puede ser igual o mayor al total del pedido (${fmtC(totalC)}).`;
    const { minC, maxC } = rangoAnticipo(totalC);
    if (montoC < minC || montoC > maxC) return `El anticipo debe estar entre ${fmtC(minC)} y ${fmtC(maxC)} (30% a 90% del total).`;
    return "";
  }

  /* ---------- Cobro: cambio y transferencia ---------- */
  const tipoMetodo = (nombre) => {
    const n = String(nombre || "").toLowerCase();
    return n.includes("efectivo") ? "efectivo" : n.includes("transfer") ? "transferencia" : "electronico";
  };

  /* Calcula lo recibido y el cambio. Efectivo: cambio = recibido - aplicar. Transferencia: NUNCA hay cambio y
     si el monto transferido es menor, el cobro queda incompleto (no se avanza). Tarjeta: se cobra exacto.
     Devuelve { error, incompleto, faltaC, recibidoC, cambioC }. */
  function resolverCobro(tipo, aplicarC, recibidoCrudo) {
    if (tipo === "efectivo") {
      const r = leerMonto(recibidoCrudo, { campo: "El efectivo recibido" });
      if (r.error) return { error: r.error };
      if (r.centavos < aplicarC) {
        const faltaC = aplicarC - r.centavos;
        return { error: `El efectivo no alcanza: faltan ${fmtC(faltaC)} para cubrir ${fmtC(aplicarC)}.`, incompleto: true, faltaC };
      }
      return { error: "", recibidoC: r.centavos, cambioC: r.centavos - aplicarC };
    }
    if (tipo === "transferencia") {
      const r = leerMonto(recibidoCrudo, { campo: "El monto transferido" });
      if (r.error) return { error: r.error };
      if (r.centavos < aplicarC) {
        const faltaC = aplicarC - r.centavos;
        return { error: `Transferencia incompleta: faltan ${fmtC(faltaC)} para cubrir ${fmtC(aplicarC)}. No se puede continuar ni entregar el pedido hasta recibir el total.`, incompleto: true, faltaC };
      }
      if (r.centavos > aplicarC) return { error: `La transferencia excede el saldo por ${fmtC(r.centavos - aplicarC)}. Registra solo ${fmtC(aplicarC)} y gestiona la devolución aparte.` };
      return { error: "", recibidoC: r.centavos, cambioC: null };
    }
    return { error: "", recibidoC: aplicarC, cambioC: null };
  }

  /* ---------- Promociones ----------
     Cada línea toma la MEJOR promoción de su producto (según cantidad mínima); después el pedido toma la MEJOR
     promoción general (según monto mínimo) sobre lo ya descontado. Nunca se descuenta más de lo que cuesta. */
  const PROMOCIONES_DEMO = [
    { promocion_id: 1, nombre: "10% en Chocolate Cupcake (6 o más)", tipo: "PORCENTAJE", valor: 10, producto_id: 4, cantidad_minima: 6, monto_minimo: 0, activa: true },
    { promocion_id: 2, nombre: "10% en Galletas de Vainilla (3 o más)", tipo: "PORCENTAJE", valor: 10, producto_id: 2, cantidad_minima: 3, monto_minimo: 0, activa: true },
    { promocion_id: 3, nombre: "5% en pedidos desde $5,000", tipo: "PORCENTAJE", valor: 5, producto_id: null, cantidad_minima: 1, monto_minimo: 5000, activa: true },
  ];

  function promocionesVigentes() {
    const hoy = Vanabby.fechaISO();
    return Vanabby.cargar("promociones", PROMOCIONES_DEMO, Array.isArray)
      .filter((p) => p.activa && (!p.fecha_inicio || p.fecha_inicio <= hoy) && (!p.fecha_fin || p.fecha_fin >= hoy));
  }

  /* items: [{ producto_id, cantidad, precio }]. Devuelve líneas con su descuento, subtotal, descuento y total. */
  function calcularTotales(items, promos = promocionesVigentes()) {
    const descuentoDe = (p, baseC, unidades) => {
      const d = p.tipo === "PORCENTAJE" ? Math.round((baseC * Number(p.valor)) / 100) : aCentavos(p.valor) * unidades;
      return Math.min(d, baseC);
    };

    const lineas = items.map((i) => {
      const subtotalC = aCentavos(i.precio) * i.cantidad;
      let mejor = null;
      for (const p of promos) {
        if (p.producto_id == null || Number(p.producto_id) !== Number(i.producto_id)) continue;
        if (i.cantidad < (p.cantidad_minima || 1)) continue;
        const d = descuentoDe(p, subtotalC, i.cantidad);
        if (d > 0 && (!mejor || d > mejor.d)) mejor = { d, p };
      }
      return { ...i, subtotalC, descuentoC: mejor ? mejor.d : 0, promocion: mejor ? mejor.p.nombre : null, promocion_id: mejor ? mejor.p.promocion_id : null };
    });

    const subtotalC = lineas.reduce((s, l) => s + l.subtotalC, 0);
    const descLineasC = lineas.reduce((s, l) => s + l.descuentoC, 0);
    const baseC = subtotalC - descLineasC;

    let mejorPedido = null;
    for (const p of promos) {
      if (p.producto_id != null || baseC < aCentavos(p.monto_minimo || 0)) continue;
      const d = descuentoDe(p, baseC, 1);
      if (d > 0 && (!mejorPedido || d > mejorPedido.d)) mejorPedido = { d, p };
    }
    const descPedidoC = mejorPedido ? mejorPedido.d : 0;

    return {
      lineas, subtotalC, descLineasC, descPedidoC, promocionPedido: mejorPedido ? mejorPedido.p.nombre : null,
      descuentoC: descLineasC + descPedidoC, totalC: baseC - descPedidoC,
      subtotal: deCentavos(subtotalC), descuento: deCentavos(descLineasC + descPedidoC), total: deCentavos(baseC - descPedidoC),
    };
  }

  /* Texto de las promociones aplicadas, p. ej. "10% en Chocolate Cupcake (6 o más)". */
  const promocionesAplicadas = (calc) =>
    [...new Set([...calc.lineas.map((l) => l.promocion), calc.promocionPedido].filter(Boolean))];

  /* ---------- Nota de revisión (ticket) ----------
     Documento informativo: lleva únicamente el NOMBRE del cliente (sin otros datos personales). */
  function ticketTexto(n) {
    const linea = "-".repeat(36);
    const l = ["REPOSTERÍA VANABBY", `NOTA DE REVISIÓN ${n.folio}`, n.fecha, `Cliente: ${n.cliente}`, linea, ...(n.lineas || []), linea];
    if (n.subtotal !== undefined) l.push(`Subtotal: ${fmt(n.subtotal)}`);
    if (n.descuento > 0) l.push(`Descuento: -${fmt(n.descuento)}`);
    if (n.envio > 0) l.push(`Envío: ${fmt(n.envio)}`);
    l.push(`Total: ${fmt(n.total)}`);
    if (n.anticipo > 0) l.push(`Anticipo pagado: ${fmt(n.anticipo)}`);
    if (n.pagado !== undefined) l.push(`Pagado: ${fmt(n.pagado)}`, `Saldo pendiente: ${fmt(n.saldo)}`);
    if (n.metodo) l.push(`Método de pago: ${n.metodo}`);
    if (n.cambio !== null && n.cambio !== undefined && n.cambio > 0) l.push(`Cambio: ${fmt(n.cambio)}`);
    l.push("", "Nota de revisión. Documento informativo.", "¡Gracias por su compra!");
    return l.join("\n") + "\n";
  }

  Vanabby.dinero = {
    MAX_MONTO, FONDOS_SUGERIDOS, PROMOCIONES_DEMO,
    aCentavos, deCentavos, redondear, leerMonto, rangoAnticipo, validarAnticipo, tipoMetodo, resolverCobro,
    promocionesVigentes, calcularTotales, promocionesAplicadas, ticketTexto,
  };
})();
