const router = require("express").Router();
const { consulta, transaccion } = require("../db");
const A = require("../auth");

const ruta = (fn) => (req, res, next) => fn(req, res, next).catch(next);

/* POST /api/auth/login  { usuario, clave } */
router.post("/login", ruta(async (req, res) => {
  const { usuario, clave } = req.body || {};
  if (!usuario || !clave) return res.status(400).json({ error: "Escribe usuario y contraseña." });

  const { rows } = await consulta(
    `SELECT e.*, r.nombre_rol FROM empleado e LEFT JOIN rol r USING (rol_id) WHERE lower(e.nombre_usuario) = lower($1)`, [usuario]);
  const emp = rows[0];
  if (!emp) return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
  if (emp.bloqueado) return res.status(423).json({ error: "Cuenta bloqueada. Pide al Administrador que la desbloquee.", bloqueada: true });

  if (!A.claveValida(clave, emp.clave_hash)) {
    const intentos = (emp.intentos_fallidos || 0) + 1;
    const bloquear = intentos >= A.MAX_INTENTOS;
    await transaccion(async (c) => {
      await c.query(`UPDATE empleado SET intentos_fallidos=$2, ultimo_intento=now(), bloqueado=$3 WHERE empleado_id=$1`,
        [emp.empleado_id, intentos, bloquear ? 1 : 0]);
      if (bloquear) await c.query(
        `INSERT INTO bloqueo (empleado_id, fecha_bloqueo, intentos_acumulados, motivo) VALUES ($1, now(), $2, 'Intentos fallidos de acceso')`,
        [emp.empleado_id, intentos]);
    });
    return res.status(bloquear ? 423 : 401).json({
      error: bloquear ? "Cuenta bloqueada tras 3 intentos fallidos." : `Usuario o contraseña incorrectos. Intento ${intentos} de ${A.MAX_INTENTOS}.`,
      bloqueada: bloquear, intentos,
    });
  }

  // Acceso correcto: limpia intentos y migra claves en texto plano a bcrypt.
  await consulta(`UPDATE empleado SET intentos_fallidos=0, ultimo_intento=now(), clave_hash=CASE WHEN $2 THEN $3 ELSE clave_hash END WHERE empleado_id=$1`,
    [emp.empleado_id, A.esTextoPlano(emp.clave_hash), A.esTextoPlano(emp.clave_hash) ? A.hashear(clave) : null]);

  res.json({
    token: A.firmar(emp),
    usuario: { id: emp.empleado_id, usuario: emp.nombre_usuario, nombre: [emp.nombre, emp.ap_paterno].filter(Boolean).join(" ") || emp.nombre_usuario, rol: emp.nombre_rol },
  });
}));

module.exports = router;
