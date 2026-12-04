/* Servidor de Repostería Vanabby: API REST sobre PostgreSQL y servicio de las pantallas (carpeta padre). */
require("dotenv").config();
const path = require("path");
const express = require("express");
const { consulta, pool } = require("./db");
const { requiereSesion } = require("./auth");

const app = express();
app.use(express.json({ limit: "1mb" }));

/* Comprobación de la conexión: GET /api/salud */
app.get("/api/salud", async (_req, res) => {
  try {
    const { rows } = await consulta("SELECT current_database() AS bd, current_schema() AS esquema, version() AS version");
    res.json({ ok: true, ...rows[0] });
  } catch (err) {
    res.status(503).json({ ok: false, error: "No se pudo conectar a PostgreSQL: " + err.message });
  }
});

app.use("/api/auth", require("./rutas/auth"));
app.use("/api/mineria", requiereSesion, require("./rutas/mineria.routes"));
app.use("/api", requiereSesion, require("./rutas/catalogos"), require("./rutas/operacion"));

app.use("/api", (_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));

/* Errores: llaves foráneas, duplicados y datos inválidos se traducen a mensajes claros. */
app.use((err, _req, res, _next) => {
  const columnaId = err.table === "inventario_producto" ? "inv_producto_id" : `${err.table}_id`;
  if (err.code === "23502" && err.table && err.column === columnaId) {
    return res.status(503).json({ error: "Faltan las secuencias de identificadores de la base de datos. Ejecuta servidor/sql/02_secuencias.sql con un usuario administrador de PostgreSQL." });
  }
  const mensajes = {
    "23503": [409, "No se puede completar: el registro está relacionado con otros datos."],
    "23505": [409, "Ya existe un registro con ese valor."],
    "23502": [400, "Falta un dato obligatorio."],
    "23514": [400, "Los datos no cumplen las reglas de validacion."],
    "22001": [400, "Un texto excede la longitud permitida."],
    "22003": [400, "Un valor numerico esta fuera del rango permitido."],
    "22007": [400, "Una fecha tiene un formato no valido."],
    "22P02": [400, "Algún dato tiene un formato no válido."],
  };
  const [estado, mensaje] = mensajes[err.code] || [err.status || 500, err.status ? err.message : "Error interno del servidor."];
  if (estado === 500) console.error(err);
  res.status(estado).json({ error: mensaje });
});

/* Solo se sirven las pantallas: el código del servidor, el .env, los scripts SQL y las pruebas no se descargan. */
app.use((req, res, next) => (/^\/(servidor|pruebas)(\/|$)|\/\.|\.md$/i.test(decodeURIComponent(req.path)) ? res.status(404).end() : next()));
app.use(express.static(path.join(__dirname, "..")));

const PUERTO = Number(process.env.PORT) || 3000;
if (require.main === module) {
  app.listen(PUERTO, () => console.log(`Vanabby en http://localhost:${PUERTO}  (API en /api, prueba /api/salud)`));
  process.on("SIGINT", () => pool.end().then(() => process.exit(0)));
}
module.exports = app;
