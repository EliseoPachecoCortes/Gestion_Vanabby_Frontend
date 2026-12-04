/* Conexión a PostgreSQL. Un solo Pool compartido; toda consulta usa el esquema vanabby. */
require("dotenv").config();
const { Pool } = require("pg");

const esquema = process.env.PGSCHEMA || "vanabby";

const pool = new Pool({
  host: process.env.PGHOST || "localhost",
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE || "vanabbybd",
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
  options: `-c search_path=${esquema},public`,
});

pool.on("error", (err) => console.error("Error inesperado en la conexión a PostgreSQL:", err.message));

const consulta = (texto, params) => pool.query(texto, params);

/* Ejecuta varias consultas como una sola transacción. */
async function transaccion(fn) {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const resultado = await fn(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (err) {
    await cliente.query("ROLLBACK");
    throw err;
  } finally {
    cliente.release();
  }
}

module.exports = { pool, consulta, transaccion, esquema };
