require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { consulta, pool } = require("../db");
(async () => {
  try {
    const { rows: [i] } = await consulta("SELECT current_database() bd, current_user usuario, current_schema() esquema");
    console.log(`Conectado a "${i.bd}" como ${i.usuario} (esquema ${i.esquema})`);
    const { rows } = await consulta(`SELECT relname AS tabla, n_live_tup::int AS filas FROM pg_stat_user_tables WHERE schemaname='vanabby' ORDER BY 1`);
    for (const t of rows) {
      const { rows: [c] } = await consulta(`SELECT count(*)::int n FROM vanabby.${t.tabla}`);
      console.log(`  ${t.tabla.padEnd(22)} ${c.n}`);
    }
  } catch (e) { console.error("Falló la conexión:", e.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
