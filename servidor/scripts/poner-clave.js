/* Uso: npm run bd:clave -- <usuario> <nuevaClave>   (guarda la clave cifrada con bcrypt) */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { consulta, pool } = require("../db");
const { hashear } = require("../auth");
(async () => {
  const [usuario, clave] = process.argv.slice(2);
  if (!usuario || !clave || clave.length < 4) { console.error("Uso: npm run bd:clave -- <usuario> <clave de 4+ caracteres>"); process.exit(1); }
  const r = await consulta(`UPDATE empleado SET clave_hash=$2, bloqueado=0, intentos_fallidos=0 WHERE lower(nombre_usuario)=lower($1)`, [usuario, hashear(clave)]);
  console.log(r.rowCount ? `Clave actualizada para ${usuario}.` : `No existe el usuario ${usuario}.`);
  await pool.end();
})();
