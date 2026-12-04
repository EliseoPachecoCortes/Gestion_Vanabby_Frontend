/* Sesiones (JWT) y verificación de contraseñas. */
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

// Sin JWT_SECRETO en .env se genera uno al arrancar (las sesiones se pierden al reiniciar el servidor).
const SECRETO = process.env.JWT_SECRETO || crypto.randomBytes(32).toString("hex");
const MAX_INTENTOS = 3;

const firmar = (emp) => jwt.sign(
  { id: emp.empleado_id, usuario: emp.nombre_usuario, rol: emp.nombre_rol }, SECRETO, { expiresIn: "8h" });

/* Acepta hashes bcrypt reales; las filas antiguas con texto plano se comparan directo
   (y se migran a bcrypt al primer acceso correcto, ver rutas/auth.js). */
function claveValida(clave, guardada) {
  if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(guardada)) return bcrypt.compareSync(clave, guardada);
  if (guardada.startsWith("$2")) return false; // hash de relleno que no es bcrypt válido
  const a = Buffer.from(clave), b = Buffer.from(guardada);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const esTextoPlano = (guardada) => !guardada.startsWith("$2");
const hashear = (clave) => bcrypt.hashSync(clave, 10);

function requiereSesion(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  if (!m) return res.status(401).json({ error: "Inicia sesión para continuar." });
  try { req.sesion = jwt.verify(m[1], SECRETO); next(); }
  catch { res.status(401).json({ error: "La sesión expiró. Vuelve a iniciar sesión." }); }
}

const requiereRol = (...roles) => (req, res, next) =>
  roles.includes(req.sesion.rol) ? next() : res.status(403).json({ error: "No tienes permiso para esta acción." });

module.exports = { MAX_INTENTOS, firmar, claveValida, esTextoPlano, hashear, requiereSesion, requiereRol };
