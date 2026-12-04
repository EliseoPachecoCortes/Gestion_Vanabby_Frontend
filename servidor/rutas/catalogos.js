/* Clientes (con paginación), productos (con borrado lógico), categorías y usuarios. */
const router = require("express").Router();
const { consulta, transaccion } = require("../db");
const { requiereRol } = require("../auth");

const ruta = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const limpiar = (v) => (v === undefined || v === "" ? null : v);
const CAMPOS_DOMICILIO_CLIENTE = ["calle", "numero", "colonia", "ciudad", "estado_geo", "cp"];

function hoyLocalISO() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
}

function fechaClienteValida(valor) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia && valor >= hoyLocalISO();
}

function validarCliente(b, domicilioCompleto = false, parcial = false) {
  const nombre = String(b.nombre || "").trim();
  const paterno = String(b.ap_paterno || "").trim();
  const materno = String(b.ap_materno || "").trim();
  const texto = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/u;
  if ((!parcial && (!nombre || !paterno)) ||
      (nombre && !texto.test(nombre)) || (paterno && !texto.test(paterno)) || (materno && !texto.test(materno))) {
    return "Nombre y apellidos solo pueden contener letras y espacios.";
  }
  if (b.telefono !== undefined && !/^\d{10}$/.test(String(b.telefono))) {
    return "El teléfono debe contener exactamente 10 dígitos.";
  }
  if (domicilioCompleto) {
    if ((!parcial || b.telefono !== undefined) && !/^\d{10}$/.test(String(b.telefono || ""))) {
      return "El teléfono debe contener exactamente 10 dígitos.";
    }
    if ((!parcial || b.creado_en !== undefined) && !fechaClienteValida(String(b.creado_en || ""))) {
      return "La fecha de registro debe ser hoy o posterior.";
    }
    if (!/^\d{5}$/.test(String(b.cp || ""))) return "El código postal debe contener exactamente 5 dígitos.";
    const numero = String(b.numero || "");
    if (!/^\d+$/.test(numero) || !Number.isSafeInteger(Number(numero)) || Number(numero) <= 0) {
      return "El número exterior debe ser un entero positivo.";
    }
    if (!String(b.calle || "").trim() || !String(b.colonia || "").trim()) return "Calle y colonia son obligatorias.";
    if (!texto.test(String(b.ciudad || "")) || !texto.test(String(b.estado_geo || ""))) {
      return "Ciudad y estado solo pueden contener letras y espacios.";
    }
  } else if (b.creado_en && !fechaClienteValida(String(b.creado_en))) {
    return "La fecha de registro debe ser hoy o posterior.";
  }
  return "";
}

/* ---------- Clientes ---------- */
const POR_PAGINA_PERMITIDO = [10, 30, 100];
const SELECT_CLIENTES = `
    SELECT c.*, d.direccion_id, d.calle, d.numero, d.colonia, d.ciudad, d.estado_geo, d.cp
    FROM cliente c
    LEFT JOIN LATERAL (SELECT * FROM direccion_cliente WHERE cliente_id = c.cliente_id ORDER BY es_principal DESC NULLS LAST, direccion_id LIMIT 1) d ON true`;

/* El esquema no incluye un catálogo postal: se devuelven únicamente localidades
   de domicilios que ya existen en la base de datos. */
router.get("/catalogos/cp/:cp", ruta(async (req, res) => {
  const cp = String(req.params.cp || "");
  if (!/^\d{5}$/.test(cp)) return res.status(400).json({ error: "El código postal debe contener exactamente 5 dígitos." });

  const { rows } = await consulta(`
    SELECT DISTINCT colonia, ciudad, estado_geo
    FROM (
      SELECT colonia, ciudad, estado_geo, cp FROM direccion_cliente
      UNION ALL
      SELECT colonia, ciudad, estado_geo, cp FROM direccion_proveedor
      UNION ALL
      SELECT colonia, ciudad, estado_geo, cp FROM direccion_empleado
    ) AS domicilios
    WHERE cp = $1 AND (colonia IS NOT NULL OR ciudad IS NOT NULL OR estado_geo IS NOT NULL)
    ORDER BY colonia NULLS LAST, ciudad NULLS LAST, estado_geo NULLS LAST`, [cp]);
  res.json(rows);
}));

/* Sin parámetros devuelve todos los clientes (arreglo), como antes.
   Con ?pagina=1&por_pagina=10|30|100 (y opcional ?q=texto) pagina en la base con LIMIT y OFFSET
   y devuelve { datos, pagina, por_pagina, total, total_paginas, desde, hasta }. */
router.get("/clientes", ruta(async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  const paginado = req.query.pagina !== undefined || req.query.por_pagina !== undefined;

  const params = [];
  let filtro = "";
  if (q) {
    params.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    filtro = ` WHERE concat_ws(' ', c.nombre, c.ap_paterno, c.ap_materno, c.telefono, c.correo) ILIKE $1`;
  }

  if (!paginado) {
    const { rows } = await consulta(`${SELECT_CLIENTES}${filtro} ORDER BY c.cliente_id`, params);
    return res.json(rows);
  }

  const porPagina = req.query.por_pagina === undefined ? POR_PAGINA_PERMITIDO[0] : Number(req.query.por_pagina);
  if (!POR_PAGINA_PERMITIDO.includes(porPagina)) return res.status(400).json({ error: "Elige ver 10, 30 o 100 registros por página." });
  let pagina = req.query.pagina === undefined ? 1 : Number(req.query.pagina);
  if (!Number.isInteger(pagina) || pagina < 1) return res.status(400).json({ error: "La página debe ser un número entero desde 1." });

  const total = Number((await consulta(`SELECT count(*) AS n FROM cliente c${filtro}`, params)).rows[0].n);
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  if (pagina > totalPaginas) pagina = totalPaginas; // p. ej. se borró el último registro de la última página

  const desplazamiento = (pagina - 1) * porPagina;
  const { rows } = await consulta(
    `${SELECT_CLIENTES}${filtro} ORDER BY c.cliente_id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, porPagina, desplazamiento]);
  res.json({
    datos: rows, pagina, por_pagina: porPagina, total, total_paginas: totalPaginas,
    desde: rows.length ? desplazamiento + 1 : 0, hasta: desplazamiento + rows.length,
  });
}));

router.post("/clientes", ruta(async (req, res) => {
  const b = req.body || {};
  const error = validarCliente(b, true);
  if (error) return res.status(400).json({ error });
  const nuevo = await transaccion(async (c) => {
    const { rows } = await c.query(
      `INSERT INTO cliente (nombre, ap_paterno, ap_materno, telefono, correo, creado_en)
       VALUES ($1,$2,$3,$4,$5,$6::date::timestamp) RETURNING *`,
      [String(b.nombre).trim(), limpiar(b.ap_paterno), limpiar(b.ap_materno), b.telefono, limpiar(b.correo), b.creado_en]);
    await c.query(
      `INSERT INTO direccion_cliente (cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal) VALUES ($1,'Principal',$2,$3,$4,$5,$6,$7,1)`,
      [rows[0].cliente_id, String(b.calle).trim(), String(b.numero).trim(), String(b.colonia).trim(), String(b.ciudad).trim(), String(b.estado_geo).trim(), b.cp]);
    return (await c.query(`${SELECT_CLIENTES} WHERE c.cliente_id=$1`, [rows[0].cliente_id])).rows[0];
  });
  res.status(201).json(nuevo);
}));

router.put("/clientes/:id", ruta(async (req, res) => {
  const b = req.body || {};
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "El identificador del cliente no es válido." });
  const tieneDomicilio = CAMPOS_DOMICILIO_CLIENTE.some((campo) => Object.prototype.hasOwnProperty.call(b, campo));
  const error = validarCliente(b, tieneDomicilio, true);
  if (error) return res.status(400).json({ error });
  const actualizado = await transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE cliente SET nombre=COALESCE($2,nombre), ap_paterno=$3, ap_materno=$4, telefono=$5, correo=$6,
       creado_en=COALESCE($7::date::timestamp,creado_en) WHERE cliente_id=$1 RETURNING cliente_id`,
      [id, limpiar(b.nombre), limpiar(b.ap_paterno), limpiar(b.ap_materno), limpiar(b.telefono), limpiar(b.correo), limpiar(b.creado_en)]);
    if (!rows[0]) return null;
    if (tieneDomicilio) {
      const direccion = await c.query(
        `SELECT direccion_id FROM direccion_cliente WHERE cliente_id=$1 ORDER BY es_principal DESC NULLS LAST, direccion_id LIMIT 1`, [id]);
      const valores = CAMPOS_DOMICILIO_CLIENTE.map((campo) => limpiar(b[campo]));
      if (direccion.rows[0]) {
        await c.query(
          `UPDATE direccion_cliente SET calle=$2, numero=$3, colonia=$4, ciudad=$5, estado_geo=$6, cp=$7, es_principal=1
           WHERE direccion_id=$1`,
          [direccion.rows[0].direccion_id, ...valores]);
      } else {
        await c.query(
          `INSERT INTO direccion_cliente (cliente_id, alias, calle, numero, colonia, ciudad, estado_geo, cp, es_principal)
           VALUES ($1,'Principal',$2,$3,$4,$5,$6,$7,1)`,
          [id, ...valores]);
      }
    }
    return (await c.query(`${SELECT_CLIENTES} WHERE c.cliente_id=$1`, [id])).rows[0];
  });
  actualizado ? res.json(actualizado) : res.status(404).json({ error: "Cliente no encontrado." });
}));

router.delete("/clientes/:id", requiereRol("ADMIN", "GERENTE"), ruta(async (req, res) => {
  await transaccion(async (c) => {
    await c.query(`DELETE FROM direccion_cliente WHERE cliente_id=$1`, [req.params.id]);
    const r = await c.query(`DELETE FROM cliente WHERE cliente_id=$1`, [req.params.id]);
    if (!r.rowCount) { const e = new Error("Cliente no encontrado."); e.status = 404; throw e; }
  });
  res.status(204).end();
}));

/* ---------- Productos y categorías ---------- */
router.get("/categorias", ruta(async (_req, res) => res.json((await consulta(`SELECT * FROM categoria ORDER BY nombre_categoria`)).rows)));

/* El catálogo solo muestra productos activos. Administrador y Gerente pueden pedir también los
   eliminados (borrado lógico) con ?incluir_inactivos=1. */
router.get("/productos", ruta(async (req, res) => {
  const verTodos = req.query.incluir_inactivos === "1" && ["ADMIN", "GERENTE"].includes(req.sesion.rol);
  const { rows } = await consulta(`
    SELECT p.*, c.nombre_categoria, i.stock_disponible, i.stock_minimo
    FROM vanabby.producto p
    LEFT JOIN vanabby.categoria c USING (categoria_id)
    LEFT JOIN vanabby.inventario_producto i USING (producto_id)
    ${verTodos ? "" : "WHERE p.activo"}
    ORDER BY p.producto_id`);
  res.json(rows);
}));

router.get("/productos/:id/receta", ruta(async (req, res) => {
  const receta = (await consulta(`SELECT * FROM receta WHERE producto_id=$1 ORDER BY receta_id LIMIT 1`, [req.params.id])).rows[0];
  if (!receta) return res.json({ receta: null, ingredientes: [], pasos: [] });
  const ingredientes = (await consulta(
    `SELECT ri.ingrediente_id, g.nombre, ri.cantidad, u.simbolo FROM receta_ingrediente ri
     JOIN ingrediente g USING (ingrediente_id) JOIN unidad_medida u USING (unidad_medida_id) WHERE ri.receta_id=$1 ORDER BY g.nombre`, [receta.receta_id])).rows;
  const pasos = (await consulta(`SELECT numero_paso, descripcion FROM paso_receta WHERE receta_id=$1 ORDER BY numero_paso`, [receta.receta_id])).rows;
  res.json({ receta, ingredientes, pasos });
}));

async function productoConInventario(c, productoId) {
  const { rows } = await c.query(`
    SELECT p.*, c.nombre_categoria, i.stock_disponible, i.stock_minimo
    FROM producto p
    LEFT JOIN categoria c USING (categoria_id)
    LEFT JOIN inventario_producto i USING (producto_id)
    WHERE p.producto_id=$1`, [productoId]);
  return rows[0] || null;
}

async function guardarStock(c, productoId, stock) {
  if (stock === undefined) return;
  const actualizado = await c.query(
    `UPDATE inventario_producto SET stock_disponible=$2, actualizado_en=now() WHERE producto_id=$1`,
    [productoId, stock]);
  if (!actualizado.rowCount) await c.query(
    `INSERT INTO inventario_producto (producto_id, stock_disponible, stock_minimo, actualizado_en)
     VALUES ($1,$2,0,now())`, [productoId, stock]);
}

router.post("/productos", ruta(async (req, res) => {
  const b = req.body || {};
  const nombre = String(b.nombre || "").trim();
  const precio = Number(b.precio);
  const stock = b.stock_disponible === undefined ? 0 : Number(b.stock_disponible);
  if (!nombre || b.precio == null) return res.status(400).json({ error: "Nombre y precio son obligatorios." });
  if (!Number.isFinite(precio) || precio < 0) return res.status(400).json({ error: "El precio no es valido." });
  if (!Number.isInteger(stock) || stock < 0) return res.status(400).json({ error: "El stock debe ser un entero mayor o igual que 0." });
  if (!(Number(b.precio) >= 0)) return res.status(400).json({ error: "El precio no es válido." });
  const sku = b.sku || "VN-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const creado = await transaccion(async (c) => {
    const { rows } = await c.query(
      `INSERT INTO producto (sku, nombre, descripcion, imagen, categoria_id, precio, tiempo_preparacion_min, creado_en)
       VALUES ($1,$2,$3,$4,$5,$6,$7,now()) RETURNING producto_id`,
      [sku, nombre, limpiar(b.descripcion), limpiar(b.imagen), limpiar(b.categoria_id), precio, limpiar(b.tiempo_preparacion_min)]);
    await guardarStock(c, rows[0].producto_id, stock);
    return productoConInventario(c, rows[0].producto_id);
  });
  res.status(201).json(creado);
}));

router.put("/productos/:id", ruta(async (req, res) => {
  const b = req.body || {};
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "El identificador del producto no es valido." });
  if (b.precio !== undefined && (!Number.isFinite(Number(b.precio)) || Number(b.precio) < 0)) {
    return res.status(400).json({ error: "El precio no es valido." });
  }
  if (b.stock_disponible !== undefined && (!Number.isInteger(Number(b.stock_disponible)) || Number(b.stock_disponible) < 0)) {
    return res.status(400).json({ error: "El stock debe ser un entero mayor o igual que 0." });
  }
  const actualizado = await transaccion(async (c) => {
    const { rows } = await c.query(
      `UPDATE producto SET nombre=COALESCE($2,nombre), descripcion=$3, categoria_id=$4,
       precio=COALESCE($5,precio), tiempo_preparacion_min=$6
       WHERE producto_id=$1 AND activo RETURNING producto_id`,
      [id, limpiar(b.nombre), limpiar(b.descripcion), limpiar(b.categoria_id), limpiar(b.precio), limpiar(b.tiempo_preparacion_min)]);
    if (!rows[0]) return null;
    await guardarStock(c, id, b.stock_disponible === undefined ? undefined : Number(b.stock_disponible));
    return productoConInventario(c, id);
  });
  actualizado ? res.json(actualizado) : res.status(404).json({ error: "Producto no encontrado." });
}));

/* Borrado lógico: el producto sale del catálogo activo pero se conserva en la base (activo = false),
   así los pedidos, ventas y recetas que lo usan no pierden su historial. */
router.delete("/productos/:id", requiereRol("ADMIN", "GERENTE"), ruta(async (req, res) => {
  const r = await consulta(`UPDATE producto SET activo=false, eliminado_en=now() WHERE producto_id=$1 AND activo`, [req.params.id]);
  r.rowCount ? res.status(204).end() : res.status(404).json({ error: "Producto no encontrado." });
}));

router.post("/productos/:id/reactivar", requiereRol("ADMIN", "GERENTE"), ruta(async (req, res) => {
  const { rows } = await consulta(
    `UPDATE producto SET activo=true, eliminado_en=NULL WHERE producto_id=$1 RETURNING *`, [req.params.id]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: "Producto no encontrado." });
}));

/* ---------- Usuarios (solo Administrador) ---------- */
router.get("/usuarios", requiereRol("ADMIN"), ruta(async (_req, res) => {
  const { rows } = await consulta(`
    SELECT e.empleado_id, e.nombre_usuario, e.nombre, e.ap_paterno, e.ap_materno, r.nombre_rol, e.bloqueado, e.intentos_fallidos, e.ultimo_intento
    FROM empleado e LEFT JOIN rol r USING (rol_id) ORDER BY e.empleado_id`);
  res.json(rows);
}));

router.post("/usuarios/:id/desbloquear", requiereRol("ADMIN"), ruta(async (req, res) => {
  await transaccion(async (c) => {
    const r = await c.query(`UPDATE empleado SET bloqueado=0, intentos_fallidos=0 WHERE empleado_id=$1`, [req.params.id]);
    if (!r.rowCount) { const e = new Error("Usuario no encontrado."); e.status = 404; throw e; }
    await c.query(`UPDATE bloqueo SET desbloqueado_por_empleado_id=$2, fecha_desbloqueo=now() WHERE empleado_id=$1 AND fecha_desbloqueo IS NULL`,
      [req.params.id, req.sesion.id]);
  });
  res.json({ ok: true });
}));

module.exports = router;
