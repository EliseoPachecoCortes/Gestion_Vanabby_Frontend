/* ===== Conexión con el servidor (PostgreSQL) =====
   Se carga después de common.js. Si las pantallas se abren desde el servidor (npm start en /servidor),
   Vanabby.api queda disponible y las pantallas pueden leer y guardar en la base de datos.
   Si se abren como archivo o con otro servidor, disponible() devuelve false y todo sigue
   funcionando con los datos locales del navegador. */
(() => {
  "use strict";

  const BASE = "http://127.0.0.1:8083/api";
  const CLAVE_TOKEN = "vanabby:token";

  /* Roles de la base de datos → roles que usan las pantallas para decidir los módulos. */
  const ROL_PANTALLA = {
    ADMIN: "Administrador",
    GERENTE: "Gerente",
    REPOSTERO: "Repostero",
    CAJERO: "Cajero",
    SUPERVISOR: "Supervisor",
    MARKETING: "Marketing",
    REPARTIDOR: "Repartidor",
  };

  const token = () => { try { return sessionStorage.getItem(CLAVE_TOKEN); } catch { return null; } };
  const guardarToken = (t) => { try { sessionStorage.setItem(CLAVE_TOKEN, t); } catch { /* sin almacenamiento */ } };

  let cacheDisponible = null;
  async function disponible() {
    if (cacheDisponible !== null) return cacheDisponible;
    if (typeof fetch !== "function" || !/^https?:$/.test(location.protocol)) return (cacheDisponible = false);
    try {
      const r = await fetch(`${BASE}/salud`, { headers: { Accept: "application/json" } });
      const datos = r.ok ? await r.json() : null;
      cacheDisponible = Boolean(datos && datos.ok);
    } catch { cacheDisponible = false; }
    return cacheDisponible;
  }

  /* Error con el mensaje del servidor, listo para mostrarse en un aviso. */
  class ErrorApi extends Error {
    constructor(mensaje, estado, datos) { super(mensaje); this.estado = estado; this.datos = datos; }
  }

  async function pedir(metodo, ruta, cuerpo) {
    const cabeceras = { Accept: "application/json" };
    if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json";
    if (token() && !ruta.endsWith("/login")) cabeceras.Authorization = `Bearer ${token()}`;
    let r;
    try {
      r = await fetch(BASE + ruta, { method: metodo, headers: cabeceras, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    } catch {
      throw new ErrorApi("No se pudo conectar con el servidor.", 0);
    }
    if (r.status === 204) return null;
    const datos = await r.json().catch(() => ({}));
    if (r.status === 401 && token() && !ruta.endsWith("/login")) {
      Vanabby.sesion.cerrar();
      location.replace("login.html");
    }
    if (!r.ok) throw new ErrorApi(datos.error || datos.mensaje || `Error ${r.status}`, r.status, datos);
    return datos;
  }

  async function login(usuario, clave) {
    const r = await pedir("POST", "/empleados/login", { nombreUsuario: usuario, claveHash: clave });
    guardarToken(r.token);
    return { ...r.usuario, rol: ROL_PANTALLA[r.usuario.rol] ?? r.usuario.rol, rolBD: r.usuario.rol };
  }

  Vanabby.api = {
    disponible, login, token, ErrorApi,
    get: (ruta) => pedir("GET", ruta),
    post: (ruta, cuerpo = {}) => pedir("POST", ruta, cuerpo),
    put: (ruta, cuerpo = {}) => pedir("PUT", ruta, cuerpo),
    patch: (ruta, cuerpo = {}) => pedir("PATCH", ruta, cuerpo),
    borrar: (ruta) => pedir("DELETE", ruta),
  };
})();
