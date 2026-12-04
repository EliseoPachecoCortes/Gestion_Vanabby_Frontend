/* Pedidos, promociones, pagos y anticipos, entrega, envíos, corte de caja, almacén (insumos y lotes FEFO),
   proveedores y compras. Las reglas de dinero viven en ../utilidades.js (todo en centavos enteros). */
const router = require("express").Router();
const { consulta, transaccion } = require("../db");
const { requiereRol } = require("../auth");
const U = require("../utilidades");

const ruta = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const limpiar = (v) => (v === undefined || v === "" ? null : v);

/* Quién puede cobrar y quién puede repartir. El repartidor cobra el saldo en la entrega. */
const CAJA = ["ADMIN", "GERENTE", "SUPERVISOR", "CAJERO"];
const REPARTO = [...CAJA, "REPARTIDOR"];
const PROMOCIONES = ["ADMIN", "GERENTE", "SUPERVISOR", "MARKETING"];

const NOMBRE_CLIENTE = `concat_ws(' ', c.nombre, c.ap_paterno, c.ap_materno)`;

/* ---------- Utilidades de base de datos ---------- */
async function idCatalogo(c, tabla, columnaId, nombre) {
  const fila = (await c.query(`SELECT ${columnaId} AS id FROM ${tabla} WHERE upper(nombre_estado) = upper($1) LIMIT 1`, [nombre])).rows[0];
  if (!fila) throw U.falla(500, `Falta el estado "${nombre}" en ${tabla}. Ejecuta los scripts de servidor/sql.`);
  return fila.id;
}

async function promocionesVigentes(c) {
  return (await c.query(
    `SELECT * FROM promocion
     WHERE activa AND (fecha_inicio IS NULL OR fecha_inicio <= current_date) AND (fecha_fin IS NULL OR fecha_fin >= current_date)
     ORDER BY promocion_id`)).rows;
}

/* Normaliza las líneas del pedido: producto activo, cantidad entera de 1 a 1000. */
async function leerLineas(c, items) {
  if (!items.length) throw U.falla(400, "Agrega al menos un producto.");
  const ids = items.map((i) => Number(i.producto_id));
  const prods = (await c.query(`SELECT producto_id, nombre, precio FROM producto WHERE producto_id = ANY($1) AND activo`, [ids])).rows;
  const porId = new Map(prods.map((p) => [p.producto_id, p]));
  return items.map((i) => {
    const p = porId.get(Number(i.producto_id));
    const cantidad = Number(i.cantidad);
    if (!p) throw U.falla(400, "Hay un producto que no existe o ya no está disponible.");
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 1000) throw U.falla(400, `La cantidad de "${p.nombre}" no es válida (de 1 a 1000).`);
    return { producto_id: p.producto_id, cantidad, precio: Number(p.precio) };
  });
}

/* Venta con sus pagos y saldo, en centavos. Con `bloquear` toma el candado de la venta durante la transacción. */
async function cargarVenta(c, { ventaId = null, pedidoId = null }, bloquear = false) {
  const venta = (await c.query(
    `SELECT v.*, ${NOMBRE_CLIENTE} AS cliente
     FROM venta v LEFT JOIN cliente c ON c.cliente_id = v.cliente_id
     WHERE ${ventaId != null ? "v.venta_id = $1" : "v.pedido_id = $1"} ${bloquear ? "FOR UPDATE OF v" : ""}`,
    [ventaId != null ? ventaId : pedidoId])).rows[0];
  if (!venta) throw U.falla(404, "Venta no encontrada.");
  const pagadoC = Number((await c.query(`SELECT COALESCE(SUM(round(monto * 100)), 0) AS c FROM pago_venta WHERE venta_id = $1`, [venta.venta_id])).rows[0].c);
  const totalC = U.aCentavos(venta.total);
  return { venta, totalC, pagadoC, saldoC: Math.max(totalC - pagadoC, 0) };
}

const estadoCuenta = (v) => ({
  venta_id: v.venta.venta_id, pedido_id: v.venta.pedido_id, cliente: v.venta.cliente,
  total: U.deCentavos(v.totalC), pagado: U.deCentavos(v.pagadoC), saldo: U.deCentavos(v.saldoC),
  liquidada: v.saldoC === 0,
});

/* Registra el cobro de `aplicarC` centavos con el método elegido (valida cambio y transferencia). */
async function cobrar(c, venta, aplicarC, b, empleadoId, tipoRegistro = "TOTAL") {
  const metodo = (await c.query(`SELECT * FROM metodo_pago WHERE metodo_pago_id = $1`, [b.metodo_pago_id])).rows[0];
  if (!metodo) throw U.falla(400, "Elige un método de pago.");
  const tipo = U.tipoMetodo(metodo.nombre_metodo);
  const referencia = limpiar(typeof b.referencia === "string" ? b.referencia.trim() : b.referencia);
  if (tipo === "transferencia" && !/^(?:\d{16}|\d{18})$/.test(referencia || "")) {
    throw U.falla(400, "La referencia de transferencia debe contener 16 dígitos (tarjeta) o 18 dígitos (CLABE).");
  }
  const { recibidoC, cambioC } = U.resolverCobro(tipo, aplicarC, b.monto_recibido);
  const pago = (await c.query(
    `INSERT INTO pago_venta (venta_id, metodo_pago_id, monto, recibido, cambio, referencia, pagado_en, registrado_por, tipo)
     VALUES ($1,$2,$3,$4,$5,$6, now(), $7,$8) RETURNING *`,
    [venta.venta_id, metodo.metodo_pago_id, U.deCentavos(aplicarC).toFixed(2), U.deCentavos(recibidoC).toFixed(2),
      cambioC === null ? null : U.deCentavos(cambioC).toFixed(2), referencia, empleadoId, tipoRegistro])).rows[0];
  return { pago, metodo: metodo.nombre_metodo, tipo, cambio: cambioC === null ? null : U.deCentavos(cambioC) };
}

/* Cobra todo el saldo y deja la venta y sus anticipos liquidados. */
async function liquidar(c, v, b, empleadoId) {
  if (v.saldoC <= 0) throw U.falla(409, "Este pedido no tiene saldo pendiente.");
  const tipoRegistro = v.pagadoC > 0 ? "LIQUIDACION" : "TOTAL";
  const r = await cobrar(c, v.venta, v.saldoC, b, empleadoId, tipoRegistro);
  await c.query(`UPDATE venta SET estado_venta_id=$2, metodo_pago_id=$3 WHERE venta_id=$1`,
    [v.venta.venta_id, await idCatalogo(c, "estado_venta", "estado_venta_id", "PAGADO"), r.pago.metodo_pago_id]);
  await c.query(`UPDATE anticipo SET monto_restante=0, estado_anticipo_id=$2 WHERE venta_id=$1 AND estado_anticipo_id IS DISTINCT FROM $3`,
    [v.venta.venta_id, await idCatalogo(c, "estado_anticipo", "estado_anticipo_id", "LIQUIDADO"), await idCatalogo(c, "estado_anticipo", "estado_anticipo_id", "CANCELADO")]);
  return { ...r, cobrado: U.deCentavos(v.saldoC) };
}

/* Entrega el pedido. Si queda saldo, EXIGE el pago completo del saldo (efectivo o transferencia);
   si el pago es insuficiente la transacción se revierte y el pedido NO se marca como entregado. */
async function entregarPedido(c, pedidoId, pago, empleadoId) {
  const pedido = (await c.query(`SELECT p.*, e.nombre_estado FROM pedido p JOIN estado_pedido e USING (estado_pedido_id) WHERE p.pedido_id=$1 FOR UPDATE OF p`, [pedidoId])).rows[0];
  if (!pedido) throw U.falla(404, "Pedido no encontrado.");
  if (/entregado/i.test(pedido.nombre_estado)) throw U.falla(409, "Este pedido ya fue entregado.");
  if (/cancelado/i.test(pedido.nombre_estado)) throw U.falla(409, "Un pedido cancelado no se puede entregar.");

  const v = await cargarVenta(c, { pedidoId }, true);
  let cobro = null;
  if (v.saldoC > 0) {
    if (!pago) throw U.falla(409, `Falta liquidar ${U.monedaC(v.saldoC)}: registra el pago del saldo antes de entregar.`, { saldo: U.deCentavos(v.saldoC), requiere_pago: true });
    cobro = await liquidar(c, v, pago, empleadoId);
  }
  await c.query(`UPDATE pedido SET estado_pedido_id=$2 WHERE pedido_id=$1`, [pedidoId, await idCatalogo(c, "estado_pedido", "estado_pedido_id", "Entregado")]);
  await c.query(`UPDATE venta SET estado_venta_id=$2 WHERE venta_id=$1`, [v.venta.venta_id, await idCatalogo(c, "estado_venta", "estado_venta_id", "ENTREGADO")]);
  await c.query(`UPDATE envio SET estado_envio='Entregado', fecha_entrega_real=now() WHERE pedido_id=$1 AND estado_envio <> 'Cancelado'`, [pedidoId]);
  const final = await cargarVenta(c, { pedidoId });
  return { entregado: true, cobro, ...estadoCuenta(final), cambio: cobro ? cobro.cambio : null, metodo: cobro ? cobro.metodo : null };
}

/* ---------- Promociones ---------- */
router.get("/promociones", ruta(async (req, res) => {
  const todas = req.query.todas === "1" && PROMOCIONES.includes(req.sesion.rol);
  const { rows } = todas
    ? await consulta(`SELECT * FROM promocion ORDER BY activa DESC, promocion_id DESC`)
    : { rows: await promocionesVigentes({ query: consulta }) };
  res.json(rows);
}));

router.post("/promociones", requiereRol(...PROMOCIONES), ruta(async (req, res) => {
  const b = req.body || {};
  if (!b.nombre || !String(b.nombre).trim()) return res.status(400).json({ error: "La promoción necesita un nombre." });
  if (!["PORCENTAJE", "MONTO"].includes(b.tipo)) return res.status(400).json({ error: "El tipo debe ser PORCENTAJE o MONTO." });
  const valor = U.deCentavos(U.leerMonto(b.valor, { campo: "El valor de la promoción", max: b.tipo === "PORCENTAJE" ? 100 : U.MAX_MONTO }));
  const { rows } = await consulta(
    `INSERT INTO promocion (nombre, descripcion, tipo, valor, producto_id, cantidad_minima, monto_minimo, fecha_inicio, fecha_fin, activa)
     VALUES ($1,$2,$3,$4,$5,COALESCE($6,1),COALESCE($7,0),$8,$9,true) RETURNING *`,
    [String(b.nombre).trim(), limpiar(b.descripcion), b.tipo, valor, limpiar(b.producto_id), limpiar(b.cantidad_minima), limpiar(b.monto_minimo),
      limpiar(b.fecha_inicio), limpiar(b.fecha_fin)]);
  res.status(201).json(rows[0]);
}));

router.patch("/promociones/:id", requiereRol(...PROMOCIONES), ruta(async (req, res) => {
  const { rows } = await consulta(`UPDATE promocion SET activa = $2 WHERE promocion_id = $1 RETURNING *`, [req.params.id, Boolean(req.body?.activa)]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: "Promoción no encontrada." });
}));

/* ---------- Pedidos ---------- */
router.get("/pedidos", ruta(async (_req, res) => {
  const { rows } = await consulta(`
    SELECT p.pedido_id, p.fecha_pedido, p.fecha_entrega_programada, p.cliente_id,
           ${NOMBRE_CLIENTE} AS cliente, e.nombre_estado AS estado, pr.nombre_prioridad AS prioridad,
           v.venta_id, v.subtotal, v.descuento, v.total,
           COALESCE(pg.pagado, 0) AS pagado, GREATEST(v.total - COALESCE(pg.pagado, 0), 0) AS saldo
    FROM pedido p JOIN cliente c USING (cliente_id) JOIN estado_pedido e USING (estado_pedido_id) JOIN prioridad pr USING (prioridad_id)
    LEFT JOIN venta v ON v.pedido_id = p.pedido_id
    LEFT JOIN LATERAL (SELECT SUM(monto) AS pagado FROM pago_venta WHERE venta_id = v.venta_id) pg ON true
    ORDER BY p.fecha_pedido DESC, p.pedido_id DESC`);
  res.json(rows);
}));

router.get("/pedidos/estados", ruta(async (_req, res) => res.json({
  estados: (await consulta(`SELECT * FROM estado_pedido ORDER BY 1`)).rows,
  prioridades: (await consulta(`SELECT * FROM prioridad ORDER BY 1`)).rows,
})));

/* Calcula totales con las promociones vigentes sin guardar nada (lo usan Pedidos y Pagos para mostrar el total). */
router.post("/pedidos/cotizar", ruta(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const cliente = { query: consulta };
  const lineas = await leerLineas(cliente, items);
  res.json(U.calcularTotales(lineas, await promocionesVigentes(cliente)));
}));

/* Crea el pedido y su venta con las líneas de producto y las promociones vigentes, en una transacción. */
router.post("/pedidos", ruta(async (req, res) => {
  const b = req.body || {};
  const items = Array.isArray(b.items) ? b.items : [];
  if (!b.cliente_id) return res.status(400).json({ error: "Elige un cliente." });

  const creado = await transaccion(async (c) => {
    const lineas = await leerLineas(c, items);
    const calc = U.calcularTotales(lineas, await promocionesVigentes(c));
    if (calc.total > U.MAX_MONTO * 10) throw U.falla(400, "El total del pedido está fuera de rango.");

    const ped = (await c.query(
      `INSERT INTO pedido (cliente_id, empleado_id, estado_pedido_id, prioridad_id, fecha_pedido, fecha_entrega_programada)
       VALUES ($1,$2,COALESCE($3,(SELECT MIN(estado_pedido_id) FROM estado_pedido)),COALESCE($4,(SELECT MIN(prioridad_id) FROM prioridad)), now(), $5) RETURNING *`,
      [b.cliente_id, req.sesion.id, limpiar(b.estado_pedido_id), limpiar(b.prioridad_id), limpiar(b.fecha_entrega_programada)])).rows[0];

    const venta = (await c.query(
      `INSERT INTO venta (empleado_id, cliente_id, pedido_id, fecha_venta, fecha_entrega_programada, subtotal, descuento, promocion_id, total, estado_venta_id)
       VALUES ($1,$2,$3, now(), $4, $5, $6, $7, $8, (SELECT MIN(estado_venta_id) FROM estado_venta)) RETURNING venta_id`,
      [req.sesion.id, b.cliente_id, ped.pedido_id, limpiar(b.fecha_entrega_programada), calc.subtotal.toFixed(2), calc.descuento.toFixed(2),
        calc.promocion_pedido_id, calc.total.toFixed(2)])).rows[0];
    for (const l of calc.lineas) {
      await c.query(
        `INSERT INTO detalle_venta (venta_id, producto_id, cantidad, precio_unitario, descuento, promocion_id, subtotal) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [venta.venta_id, l.producto_id, l.cantidad, l.precio_unitario.toFixed(2), l.descuento.toFixed(2), l.promocion_id, l.total_linea.toFixed(2)]);
    }
    return { ...ped, venta_id: venta.venta_id, ...calc };
  });
  res.status(201).json(creado);
}));

/* Cambiar el estado a "Entregado" pasa por las mismas reglas que /entregar: sin saldo pendiente. */
router.patch("/pedidos/:id/estado", ruta(async (req, res) => {
  const estadoId = Number(req.body?.estado_pedido_id);
  const estado = (await consulta(`SELECT * FROM estado_pedido WHERE estado_pedido_id = $1`, [estadoId])).rows[0];
  if (!estado) return res.status(400).json({ error: "Elige un estado de pedido válido." });
  if (/entregado/i.test(estado.nombre_estado)) {
    const r = await transaccion((c) => entregarPedido(c, req.params.id, req.body?.pago, req.sesion.id));
    return res.json(r);
  }
  const { rows } = await consulta(`UPDATE pedido SET estado_pedido_id=$2 WHERE pedido_id=$1 RETURNING *`, [req.params.id, estadoId]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: "Pedido no encontrado." });
}));

/* Entrega con pago contra entrega: { pago: { metodo_pago_id, monto_recibido, referencia } }.
   Cobra solo el SALDO (total - anticipos/pagos previos). Transferencia incompleta → 422 y no se entrega. */
router.post("/pedidos/:id/entregar", requiereRol(...REPARTO), ruta(async (req, res) => {
  res.json(await transaccion((c) => entregarPedido(c, req.params.id, req.body?.pago, req.sesion.id)));
}));

/* ---------- Pagos, anticipos y nota de revisión (ticket) ---------- */
router.get("/ventas/:id/estado-cuenta", ruta(async (req, res) => {
  const v = await cargarVenta({ query: consulta }, { ventaId: req.params.id });
  const pagos = (await consulta(
    `SELECT p.pago_venta_id, m.nombre_metodo AS metodo, p.monto, p.recibido AS monto_recibido, p.cambio, p.referencia, p.pagado_en
     FROM pago_venta p LEFT JOIN metodo_pago m USING (metodo_pago_id) WHERE p.venta_id = $1 ORDER BY p.pagado_en, p.pago_venta_id`, [req.params.id])).rows;
  const rango = U.rangoAnticipo(v.totalC);
  res.json({ ...estadoCuenta(v), anticipo_minimo: U.deCentavos(rango.minC), anticipo_maximo: U.deCentavos(rango.maxC), pagos });
}));

router.get("/metodos-pago", ruta(async (_req, res) => {
  const { rows } = await consulta(`SELECT * FROM metodo_pago ORDER BY metodo_pago_id`);
  res.json(rows.map((m) => ({ ...m, tipo: U.tipoMetodo(m.nombre_metodo), da_cambio: U.tipoMetodo(m.nombre_metodo) === "efectivo" })));
}));

/* Anticipo: entre 30% y 90% del total, sin negativos ni montos fuera de rango. Una sola vez por venta. */
router.post("/ventas/:id/anticipo", requiereRol(...CAJA), ruta(async (req, res) => {
  const b = req.body || {};
  const salida = await transaccion(async (c) => {
    const v = await cargarVenta(c, { ventaId: req.params.id }, true);
    if (v.saldoC <= 0) throw U.falla(409, "Este pedido ya está liquidado.");
    if (v.pagadoC > 0) throw U.falla(409, "Este pedido ya tiene pagos registrados: liquida el saldo restante.");
    const previo = (await c.query(
      `SELECT 1 FROM anticipo WHERE venta_id = $1 AND estado_anticipo_id IS DISTINCT FROM $2`, [v.venta.venta_id, await idCatalogo(c, "estado_anticipo", "estado_anticipo_id", "CANCELADO")])).rows[0];
    if (previo) throw U.falla(409, "Este pedido ya tiene un anticipo.");

    const montoC = U.leerMonto(b.monto, { campo: "El anticipo" });
    U.validarAnticipo(montoC, v.totalC);
    const r = await cobrar(c, v.venta, montoC, b, req.sesion.id, "ANTICIPO");
    await c.query(
      `INSERT INTO anticipo (venta_id, cliente_id, monto_anticipo, monto_restante, fecha_registro, fecha_limite, estado_anticipo_id, metodo_pago_id)
       VALUES ($1,$2,$3,$4, now(), $5, $6, $7)`,
      [v.venta.venta_id, v.venta.cliente_id, U.deCentavos(montoC).toFixed(2), U.deCentavos(v.totalC - montoC).toFixed(2), v.venta.fecha_entrega_programada,
        await idCatalogo(c, "estado_anticipo", "estado_anticipo_id", "PARCIAL"), r.pago.metodo_pago_id]);
    return { ...estadoCuenta(await cargarVenta(c, { ventaId: req.params.id })), anticipo: U.deCentavos(montoC), cambio: r.cambio, metodo: r.metodo };
  });
  res.status(201).json(salida);
}));

/* Pago del saldo: si no hubo anticipo es el total; si lo hubo, solo lo que falta. */
router.post("/ventas/:id/pago", requiereRol(...REPARTO), ruta(async (req, res) => {
  const salida = await transaccion(async (c) => {
    const v = await cargarVenta(c, { ventaId: req.params.id }, true);
    const r = await liquidar(c, v, req.body || {}, req.sesion.id);
    return { ...estadoCuenta(await cargarVenta(c, { ventaId: req.params.id })), cobrado: r.cobrado, cambio: r.cambio, metodo: r.metodo };
  });
  res.json(salida);
}));

/* Nota de revisión: documento informativo que solo lleva el nombre del cliente. */
async function armarNota(ventaId) {
  const c = { query: consulta };
  const v = await cargarVenta(c, { ventaId });
  const lineas = (await consulta(
    `SELECT p.nombre AS producto, d.cantidad, d.precio_unitario, d.descuento, d.subtotal AS importe
     FROM detalle_venta d JOIN producto p USING (producto_id) WHERE d.venta_id = $1 ORDER BY d.detalle_venta_id`, [ventaId])).rows;
  const pagos = (await consulta(
    `SELECT m.nombre_metodo AS metodo, p.monto, p.recibido AS monto_recibido, p.cambio, p.pagado_en
     FROM pago_venta p LEFT JOIN metodo_pago m USING (metodo_pago_id) WHERE p.venta_id = $1 ORDER BY p.pagado_en, p.pago_venta_id`, [ventaId])).rows;
  const anticipo = (await consulta(`SELECT COALESCE(SUM(monto_anticipo),0) AS m FROM anticipo WHERE venta_id=$1`, [ventaId])).rows[0].m;
  const ultimo = pagos[pagos.length - 1];
  return {
    titulo: "Nota de revisión", folio: "NR-" + String(ventaId).padStart(4, "0"), fecha: v.venta.fecha_venta, cliente: v.venta.cliente,
    lineas, subtotal: Number(v.venta.subtotal ?? U.deCentavos(v.totalC + U.aCentavos(v.venta.descuento))), descuento: Number(v.venta.descuento), total: U.deCentavos(v.totalC),
    anticipo: Number(anticipo), pagado: U.deCentavos(v.pagadoC), saldo: U.deCentavos(v.saldoC), pagos,
    cambio: ultimo && ultimo.cambio !== null ? Number(ultimo.cambio) : null,
    leyenda: "Nota de revisión. Documento informativo.",
  };
}

function notaATexto(n) {
  const f = (d) => new Date(d).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
  const l = [
    "REPOSTERÍA VANABBY", `${n.titulo} ${n.folio}`, f(n.fecha), `Cliente: ${n.cliente}`, "-".repeat(36),
    ...n.lineas.map((x) => `${x.cantidad} x ${x.producto}  ${U.moneda(x.importe)}` + (Number(x.descuento) > 0 ? `  (desc. ${U.moneda(x.descuento)})` : "")),
    "-".repeat(36), `Subtotal: ${U.moneda(n.subtotal)}`,
  ];
  if (n.descuento > 0) l.push(`Descuento: -${U.moneda(n.descuento)}`);
  l.push(`Total: ${U.moneda(n.total)}`);
  if (n.anticipo > 0) l.push(`Anticipo pagado: ${U.moneda(n.anticipo)}`);
  l.push(`Pagado: ${U.moneda(n.pagado)}`, `Saldo pendiente: ${U.moneda(n.saldo)}`);
  n.pagos.forEach((p) => l.push(`  ${p.metodo}: ${U.moneda(p.monto)}`));
  if (n.cambio !== null) l.push(`Cambio: ${U.moneda(n.cambio)}`);
  l.push("", n.leyenda, "¡Gracias por su compra!");
  return l.join("\n") + "\n";
}

/* GET /ventas/:id/ticket            → JSON de la nota de revisión
   GET /ventas/:id/ticket?formato=txt → descarga "Descargar ticket" */
router.get("/ventas/:id/ticket", ruta(async (req, res) => {
  const nota = await armarNota(req.params.id);
  if (req.query.formato === "txt") {
    res.set({ "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="ticket-${nota.folio}.txt"` });
    return res.send(notaATexto(nota));
  }
  res.json(nota);
}));

/* ---------- Envíos y repartidores ---------- */
router.get("/repartidores", ruta(async (_req, res) => {
  const { rows } = await consulta(`
    SELECT e.empleado_id, e.nombre_usuario, concat_ws(' ', e.nombre, e.ap_paterno, e.ap_materno) AS nombre,
           (SELECT count(*) FROM envio x WHERE x.empleado_id = e.empleado_id AND x.estado_envio IN ('Pendiente','En camino')) AS envios_activos
    FROM empleado e JOIN rol r USING (rol_id)
    WHERE r.nombre_rol = 'REPARTIDOR' AND COALESCE(e.bloqueado, 0) = 0 ORDER BY e.nombre, e.ap_paterno`);
  res.json(rows);
}));

const SELECT_ENVIO = `
  SELECT x.envio_id, x.pedido_id, x.estado_envio, x.costo_envio, x.fecha_salida, x.fecha_entrega_real, x.notas, x.referencia,
         x.latitud, x.longitud, x.empleado_id AS repartidor_id, concat_ws(' ', r.nombre, r.ap_paterno) AS repartidor,
         concat_ws(' ', c.nombre, c.ap_paterno, c.ap_materno) AS cliente, c.telefono,
         d.direccion_id, concat_ws(', ', NULLIF(concat_ws(' ', d.calle, d.numero), ''), d.colonia, d.ciudad) AS direccion,
         p.fecha_entrega_programada
  FROM envio x JOIN pedido p USING (pedido_id) JOIN cliente c ON c.cliente_id = p.cliente_id
  JOIN direccion_cliente d ON d.direccion_id = x.direccion_id LEFT JOIN empleado r ON r.empleado_id = x.empleado_id`;

router.get("/envios", ruta(async (req, res) => {
  const { rows } = await consulta(`${SELECT_ENVIO} ${req.query.repartidor_id ? "WHERE x.empleado_id = $1" : ""} ORDER BY x.envio_id DESC`,
    req.query.repartidor_id ? [req.query.repartidor_id] : []);
  res.json(rows);
}));

router.get("/envios/:id", ruta(async (req, res) => {
  const { rows } = await consulta(`${SELECT_ENVIO} WHERE x.envio_id = $1`, [req.params.id]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: "Envío no encontrado." });
}));

async function exigirRepartidor(c, empleadoId) {
  if (!empleadoId) throw U.falla(400, "Elige al repartidor responsable del envío.");
  const r = (await c.query(
    `SELECT e.empleado_id, e.bloqueado FROM empleado e JOIN rol r USING (rol_id) WHERE e.empleado_id = $1 AND r.nombre_rol = 'REPARTIDOR'`, [empleadoId])).rows[0];
  if (!r) throw U.falla(400, "El empleado elegido no es repartidor.");
  if (r.bloqueado) throw U.falla(409, "El repartidor elegido está bloqueado.");
}

/* Registra el envío: repartidor + ubicación en el mapa (latitud/longitud). Usa una dirección guardada del cliente
   (direccion_id) o crea una nueva con los datos del cuerpo. */
router.post("/envios", requiereRol(...REPARTO), ruta(async (req, res) => {
  const b = req.body || {};
  if (!b.pedido_id) return res.status(400).json({ error: "Elige el pedido a enviar." });
  const envio = await transaccion(async (c) => {
    const pedido = (await c.query(`SELECT * FROM pedido WHERE pedido_id = $1`, [b.pedido_id])).rows[0];
    if (!pedido) throw U.falla(404, "Pedido no encontrado.");
    await exigirRepartidor(c, b.empleado_id);
    const coords = U.leerCoordenadas(b.latitud, b.longitud);
    const costoC = b.costo_envio === undefined || b.costo_envio === "" || b.costo_envio === null ? null : U.leerMonto(b.costo_envio, { campo: "El costo de envío", permitirCero: true, max: 100000 });

    let direccionId = limpiar(b.direccion_id);
    if (direccionId) {
      const d = (await c.query(`SELECT 1 FROM direccion_cliente WHERE direccion_id=$1 AND cliente_id=$2`, [direccionId, pedido.cliente_id])).rows[0];
      if (!d) throw U.falla(400, "La dirección no pertenece al cliente del pedido.");
      if (coords.latitud !== null) await c.query(`UPDATE direccion_cliente SET latitud=$2, longitud=$3 WHERE direccion_id=$1`, [direccionId, coords.latitud, coords.longitud]);
    } else {
      if (!b.calle && !b.colonia && coords.latitud === null) throw U.falla(400, "Indica la dirección de entrega o márcala en el mapa.");
      direccionId = (await c.query(
        `INSERT INTO direccion_cliente (cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal, latitud, longitud)
         VALUES ($1,'Entrega',$2,$3,$4,$5,$6,$7,0,$8,$9) RETURNING direccion_id`,
        [pedido.cliente_id, limpiar(b.calle) ?? "Ubicación en el mapa", limpiar(b.numero), limpiar(b.colonia), limpiar(b.ciudad), limpiar(b.estado_geo), limpiar(b.cp),
          coords.latitud, coords.longitud])).rows[0].direccion_id;
    }
    return (await c.query(
      `INSERT INTO envio (pedido_id, direccion_id, empleado_id, costo_envio, latitud, longitud, referencia, notas, estado_envio)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Pendiente') RETURNING envio_id`,
      [pedido.pedido_id, direccionId, b.empleado_id, costoC === null ? null : U.deCentavos(costoC).toFixed(2), coords.latitud, coords.longitud,
        limpiar(b.referencia), limpiar(b.notas)])).rows[0];
  });
  res.status(201).json((await consulta(`${SELECT_ENVIO} WHERE x.envio_id = $1`, [envio.envio_id])).rows[0]);
}));

/* Reasigna repartidor, mueve el punto del mapa o edita costo, referencia y notas. */
router.patch("/envios/:id", requiereRol(...REPARTO), ruta(async (req, res) => {
  const b = req.body || {};
  await transaccion(async (c) => {
    const actual = (await c.query(`SELECT * FROM envio WHERE envio_id = $1 FOR UPDATE`, [req.params.id])).rows[0];
    if (!actual) throw U.falla(404, "Envío no encontrado.");
    if (actual.estado_envio === "Entregado") throw U.falla(409, "Un envío entregado ya no se puede modificar.");
    if (b.empleado_id !== undefined) await exigirRepartidor(c, b.empleado_id);
    const coords = "latitud" in b || "longitud" in b ? U.leerCoordenadas(b.latitud, b.longitud) : { latitud: actual.latitud, longitud: actual.longitud };
    const costo = "costo_envio" in b ? (b.costo_envio === "" || b.costo_envio === null ? null : U.deCentavos(U.leerMonto(b.costo_envio, { campo: "El costo de envío", permitirCero: true, max: 100000 })).toFixed(2)) : actual.costo_envio;
    await c.query(
      `UPDATE envio SET empleado_id=$2, latitud=$3, longitud=$4, costo_envio=$5, referencia=$6, notas=$7 WHERE envio_id=$1`,
      [req.params.id, b.empleado_id ?? actual.empleado_id, coords.latitud, coords.longitud, costo, "referencia" in b ? limpiar(b.referencia) : actual.referencia, "notas" in b ? limpiar(b.notas) : actual.notas]);
  });
  res.json((await consulta(`${SELECT_ENVIO} WHERE x.envio_id = $1`, [req.params.id])).rows[0]);
}));

/* Pendiente → En camino → Entregado (o Cancelado). "Entregado" pasa por las reglas de pago del pedido. */
router.patch("/envios/:id/estado", requiereRol(...REPARTO), ruta(async (req, res) => {
  const estado = req.body?.estado_envio;
  if (!["Pendiente", "En camino", "Entregado", "Cancelado"].includes(estado)) return res.status(400).json({ error: "Estado de envío no válido." });
  const resultado = await transaccion(async (c) => {
    const envio = (await c.query(`SELECT * FROM envio WHERE envio_id = $1 FOR UPDATE`, [req.params.id])).rows[0];
    if (!envio) throw U.falla(404, "Envío no encontrado.");
    if (envio.estado_envio === "Entregado") throw U.falla(409, "Este envío ya fue entregado.");
    if (estado === "Entregado") return entregarPedido(c, envio.pedido_id, req.body?.pago, req.sesion.id);
    await c.query(`UPDATE envio SET estado_envio=$2::varchar, fecha_salida=CASE WHEN $2::varchar = 'En camino' THEN COALESCE(fecha_salida, now()) ELSE fecha_salida END WHERE envio_id=$1`, [req.params.id, estado]);
    return { envio_id: envio.envio_id, estado_envio: estado };
  });
  res.json(resultado);
}));

/* ---------- Corte de caja ---------- */
async function resumenCaja(c, fecha) {
  const cobrado = (await c.query(
    `SELECT COALESCE(SUM(round(p.monto * 100)), 0) AS c FROM pago_venta p JOIN metodo_pago m USING (metodo_pago_id)
     WHERE m.nombre_metodo ILIKE 'efectivo%' AND p.pagado_en::date = $1::date`, [fecha])).rows[0].c;
  const previo = (await c.query(`SELECT fondo_siguiente_dia FROM corte_caja WHERE fecha < $1::date ORDER BY fecha DESC LIMIT 1`, [fecha])).rows[0];
  const cerrado = (await c.query(`SELECT * FROM corte_caja WHERE fecha = $1::date`, [fecha])).rows[0] || null;
  const inicialC = previo ? U.aCentavos(previo.fondo_siguiente_dia) : 0;
  return {
    fecha, fondo_inicial: U.deCentavos(inicialC), efectivo_cobrado: U.deCentavos(Number(cobrado)),
    efectivo_esperado: U.deCentavos(inicialC + Number(cobrado)), fondos_sugeridos: U.FONDOS_SUGERIDOS, corte: cerrado,
  };
}

const fechaCaja = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : new Date().toLocaleDateString("en-CA"));

/* Efectivo que se espera encontrar en caja: fondo con el que abrió + cobros en efectivo del día. */
router.get("/caja/resumen", requiereRol(...CAJA), ruta(async (req, res) => res.json(await resumenCaja({ query: consulta }, fechaCaja(req.query.fecha)))));

/* Fondo con el que abre hoy (el que dejó el último corte). */
router.get("/caja/fondo", requiereRol(...CAJA), ruta(async (_req, res) => {
  const r = (await consulta(`SELECT fecha, fondo_siguiente_dia FROM corte_caja ORDER BY fecha DESC LIMIT 1`)).rows[0];
  res.json({ fondo: r ? Number(r.fondo_siguiente_dia) : 0, desde: r ? r.fecha : null, fondos_sugeridos: U.FONDOS_SUGERIDOS });
}));

/* Cierra la caja del día. Body: { efectivo_contado, fondo_siguiente_dia, fondo_contado, notas }
   - fondo_siguiente_dia: lo que se queda para mañana (las opciones rápidas son $150, $200 y $300, pero acepta otro monto).
   - fondo_contado: lo que se recontó físicamente para ese fondo; si no coincide, el cierre se bloquea. */
router.post("/caja/corte", requiereRol(...CAJA), ruta(async (req, res) => {
  const b = req.body || {};
  const fecha = fechaCaja(b.fecha);
  const salida = await transaccion(async (c) => {
    await c.query(`SELECT pg_advisory_xact_lock(7001)`);
    const r = await resumenCaja(c, fecha);
    if (r.corte) throw U.falla(409, "La caja de este día ya está cerrada.");
    const contadoC = U.leerMonto(b.efectivo_contado, { campo: "El efectivo contado", permitirCero: true, max: 10000000 });
    const fondoC = U.leerMonto(b.fondo_siguiente_dia, { campo: "El fondo del día siguiente", permitirCero: true, max: 100000 });
    const fondoContadoC = U.leerMonto(b.fondo_contado, { campo: "El fondo contado", permitirCero: true, max: 100000 });
    if (fondoC > contadoC) throw U.falla(422, `El fondo (${U.monedaC(fondoC)}) no puede ser mayor al efectivo contado (${U.monedaC(contadoC)}).`);
    if (fondoContadoC !== fondoC) {
      throw U.falla(422, `El fondo contado (${U.monedaC(fondoContadoC)}) no coincide con el fondo declarado (${U.monedaC(fondoC)}). Vuelve a contarlo.`,
        { fondo_declarado: U.deCentavos(fondoC), fondo_contado: U.deCentavos(fondoContadoC) });
    }
    const esperadoC = U.aCentavos(r.efectivo_esperado);
    const fila = (await c.query(
      `INSERT INTO corte_caja (fecha, empleado_id, fondo_inicial, efectivo_cobrado, efectivo_esperado, efectivo_contado, diferencia,
                               fondo_siguiente_dia, fondo_contado, fondo_verificado, retiro, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,$10,$11) RETURNING *`,
      [fecha, req.sesion.id, r.fondo_inicial.toFixed(2), r.efectivo_cobrado.toFixed(2), r.efectivo_esperado.toFixed(2), U.deCentavos(contadoC).toFixed(2),
        U.deCentavos(contadoC - esperadoC).toFixed(2), U.deCentavos(fondoC).toFixed(2), U.deCentavos(fondoContadoC).toFixed(2), U.deCentavos(contadoC - fondoC).toFixed(2),
        limpiar(b.notas)])).rows[0];
    return fila;
  });
  res.status(201).json(salida);
}));

/* ---------- Almacén ---------- */
router.get("/insumos", ruta(async (_req, res) => {
  const { rows } = await consulta(`
    SELECT g.ingrediente_id, g.nombre, g.costo_por_unidad, u.simbolo AS unidad,
           COALESCE(SUM(l.cantidad) FILTER (WHERE l.fecha_caducidad IS NULL OR l.fecha_caducidad >= current_date), 0) AS existencia_vigente,
           MIN(l.fecha_caducidad) FILTER (WHERE l.fecha_caducidad >= current_date AND l.cantidad > 0) AS proxima_caducidad
    FROM ingrediente g JOIN unidad_medida u USING (unidad_medida_id) LEFT JOIN lote_inventario l USING (ingrediente_id)
    GROUP BY g.ingrediente_id, u.simbolo ORDER BY g.nombre`);
  res.json(rows);
}));

/* Lotes en orden FEFO: primero los que caducan antes. */
router.get("/insumos/:id/lotes", ruta(async (req, res) => {
  const { rows } = await consulta(
    `SELECT * FROM lote_inventario WHERE ingrediente_id=$1 ORDER BY fecha_caducidad NULLS LAST, lote_id`, [req.params.id]);
  res.json(rows);
}));

router.post("/insumos/:id/lotes", ruta(async (req, res) => {
  const b = req.body || {};
  if (!(Number(b.cantidad) > 0)) return res.status(400).json({ error: "La cantidad debe ser mayor a cero." });
  const { rows } = await consulta(
    `INSERT INTO lote_inventario (ingrediente_id, numero_lote, cantidad, unidad_medida_id, fecha_caducidad, creado_en)
     VALUES ($1,$2,$3,(SELECT unidad_medida_id FROM ingrediente WHERE ingrediente_id=$1),$4, now()) RETURNING *`,
    [req.params.id, limpiar(b.numero_lote), b.cantidad, limpiar(b.fecha_caducidad)]);
  res.status(201).json(rows[0]);
}));

/* Descuenta existencia siguiendo FEFO. Si no alcanza con lotes vigentes, no descuenta nada. */
router.post("/insumos/:id/consumo", ruta(async (req, res) => {
  const pedido = Number(req.body?.cantidad);
  if (!(pedido > 0)) return res.status(400).json({ error: "La cantidad debe ser mayor a cero." });
  const usados = await transaccion(async (c) => {
    const lotes = (await c.query(
      `SELECT lote_id, cantidad FROM lote_inventario WHERE ingrediente_id=$1 AND cantidad>0 AND (fecha_caducidad IS NULL OR fecha_caducidad>=current_date)
       ORDER BY fecha_caducidad NULLS LAST, lote_id FOR UPDATE`, [req.params.id])).rows;
    let falta = pedido; const detalle = [];
    for (const l of lotes) {
      if (falta <= 0) break;
      const toma = Math.min(falta, Number(l.cantidad));
      await c.query(`UPDATE lote_inventario SET cantidad = cantidad - $2 WHERE lote_id=$1`, [l.lote_id, toma]);
      detalle.push({ lote_id: l.lote_id, cantidad: toma }); falta -= toma;
    }
    if (falta > 1e-9) { const e = new Error("No hay existencia vigente suficiente."); e.status = 409; throw e; }
    return detalle;
  });
  res.json({ consumido: pedido, lotes: usados });
}));

/* ---------- Proveedores y compras ---------- */
router.get("/proveedores", ruta(async (_req, res) => res.json((await consulta(`SELECT * FROM proveedor ORDER BY nombre`)).rows)));

router.get("/compras", ruta(async (_req, res) => {
  const { rows } = await consulta(`
    SELECT c.compra_id, c.creado_en, c.fecha_esperada, p.nombre AS proveedor, e.nombre_estado AS estado,
           COALESCE(SUM(d.subtotal),0) AS total
    FROM compra c LEFT JOIN proveedor p USING (proveedor_id) LEFT JOIN estado_compra e USING (estado_compra_id) LEFT JOIN detalle_compra d USING (compra_id)
    GROUP BY c.compra_id, p.nombre, e.nombre_estado ORDER BY c.compra_id DESC`);
  res.json(rows);
}));

router.post("/compras", ruta(async (req, res) => {
  const b = req.body || {};
  const items = Array.isArray(b.items) ? b.items : [];
  if (!b.proveedor_id || !items.length) return res.status(400).json({ error: "Elige proveedor y al menos un insumo." });
  const compra = await transaccion(async (c) => {
    const cab = (await c.query(
      `INSERT INTO compra (proveedor_id, creado_en, fecha_esperada, estado_compra_id) VALUES ($1, now(), $2, (SELECT MIN(estado_compra_id) FROM estado_compra)) RETURNING *`,
      [b.proveedor_id, limpiar(b.fecha_esperada)])).rows[0];
    for (const i of items) {
      if (!(i.cantidad > 0) || !(i.precio_unitario >= 0)) { const e = new Error("Cantidad o precio no válidos."); e.status = 400; throw e; }
      await c.query(`INSERT INTO detalle_compra (compra_id, ingrediente_id, cantidad, precio_unitario, subtotal) VALUES ($1,$2,$3,$4,$5)`,
        [cab.compra_id, i.ingrediente_id, i.cantidad, i.precio_unitario, (i.cantidad * i.precio_unitario).toFixed(2)]);
    }
    return cab;
  });
  res.status(201).json(compra);
}));

module.exports = router;
