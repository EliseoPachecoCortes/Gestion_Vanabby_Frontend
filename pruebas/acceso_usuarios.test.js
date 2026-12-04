const { abrir, ok, resumen, esperar } = require("./h");
(async () => {
  console.log("Login y bloqueo");
  let p = await abrir("login");
  p.escribir("nombre-usuario", "vendedor"); p.escribir("contrasena", "mal1");
  p.w.document.getElementById("formulario-login").dispatchEvent(new p.w.Event("submit", { cancelable: true, bubbles: true }));
  await esperar();
  ok(p.toasts().some((t) => t.includes("1 de 3")), "primer intento fallido avisa 1 de 3", p.toasts().join("|"));
  for (let i = 0; i < 2; i++) { p.escribir("nombre-usuario", "vendedor"); p.escribir("contrasena", "mal" + i); p.w.document.getElementById("formulario-login").dispatchEvent(new p.w.Event("submit", { cancelable: true, bubbles: true })); await esperar(); }
  ok(p.toasts().some((t) => t.includes("bloqueada")), "tercer intento bloquea la cuenta", p.toasts().join("|"));
  let alm = p.crudo();
  const usuarios = JSON.parse(alm["vanabby:usuarios"]);
  ok(usuarios.find((u) => u.usuario === "vendedor").bloqueado === true, "el bloqueo queda guardado");
  const bit = JSON.parse(alm["vanabby:bitacora"]);
  ok(bit.some((b) => b.accion === "Bloqueo de cuenta" && b.sensible), "la bitácora registra el bloqueo como sensible");
  p.escribir("nombre-usuario", "vendedor"); p.escribir("contrasena", "pastel");
  p.w.document.getElementById("formulario-login").dispatchEvent(new p.w.Event("submit", { cancelable: true, bubbles: true }));
  await esperar();
  ok(p.toasts().some((t) => t.includes("bloqueada")) && !p.sesionActual(), "con la clave correcta sigue bloqueada y no hay sesión");

  console.log("Usuarios (Administrador desbloquea)");
  const sesionAdmin = { usuario: "admin", nombre: "Pablo Mata Ramírez", rol: "Administrador" };
  let u = await abrir("usuarios", { sesion: sesionAdmin, almacen: alm });
  ok(u.w.document.querySelectorAll("#tbodyUsuarios tr").length === 5, "lista 5 usuarios");
  ok(u.w.document.body.textContent.includes("Bloqueado"), "muestra la cuenta bloqueada");
  const btn = u.w.document.querySelector('[data-accion="desbloquear"]'); ok(!!btn, "hay botón desbloquear");
  u.clic(btn); await esperar();
  ok(JSON.parse(u.crudo()["vanabby:usuarios"]).find((x) => x.usuario === "vendedor").bloqueado === false, "desbloquear guarda el cambio");
  // crear usuario
  u.clic(u.$("btnNuevoUsuario"));
  u.escribir("uUsuario", "cajero2"); u.escribir("uNombre", "Lucía Torres"); u.escribir("uRol", "Cajero"); u.escribir("uClave", "ab");
  u.$("formUsuario").dispatchEvent(new u.w.Event("submit", { cancelable: true, bubbles: true }));
  ok(u.toasts().some((t) => t.includes("al menos 4")), "rechaza contraseña corta");
  u.escribir("uClave", "dulce1");
  u.$("formUsuario").dispatchEvent(new u.w.Event("submit", { cancelable: true, bubbles: true }));
  const lista = JSON.parse(u.crudo()["vanabby:usuarios"]);
  ok(lista.length === 6 && lista.at(-1).hash.length === 64 && !JSON.stringify(lista).includes("dulce1"), "crea usuario con contraseña cifrada (no en claro)");
  // no desactivar al último admin / a sí mismo
  ok(!u.w.document.querySelector('[data-accion="alternar"][data-id="1"]'), "el admin no puede desactivarse a sí mismo");

  console.log("Acceso por rol");
  let r = await abrir("usuarios", { sesion: { usuario: "vendedor", nombre: "Cajero", rol: "Cajero" } });
  ok(r.w.sessionStorage.getItem("vanabby:aviso"), "un Cajero no entra a Usuarios (aviso y redirección)");
  let i = await abrir("inicio", { sesion: { usuario: "vendedor", nombre: "Cajero de ejemplo", rol: "Cajero" } });
  const mods = [...i.w.document.querySelectorAll(".tarjeta-modulo")].map((a) => a.textContent.trim());
  ok(mods.join(",") === "Productos,Clientes,Pagos,Envíos,Pedidos", "el Cajero ve solo sus módulos", mods.join(","));
  let ia = await abrir("inicio", { sesion: sesionAdmin });
  const modsA = [...ia.w.document.querySelectorAll(".tarjeta-modulo")].map((a) => a.textContent.trim());
  ok(modsA.length === 10 && modsA.includes("Usuarios") && modsA.includes("Producción"), "el Administrador ve los 10 módulos", modsA.join(","));
  ok(ia.w.document.querySelectorAll(".carousel-item").length === 3, "3 grupos de módulos");
  ok(ia.w.document.body.textContent.includes("Hola Pablo Mata Ramírez"), "saludo con el nombre de la sesión");

  console.log("Login: espera la detección del servidor antes de elegir autenticación local");
  let resolverSalud;
  const loginServidor = await abrir("login", {
    antes: (w) => {
      w.fetch = async (url, opciones = {}) => {
        if (url === "/api/salud") {
          return await new Promise((resolve) => { resolverSalud = () => resolve({ ok: true, json: async () => ({ ok: true }) }); });
        }
        if (url === "/api/auth/login" && opciones.method === "POST") {
          return { ok: true, json: async () => ({
            token: "jwt-real",
            usuario: { id: 8, usuario: "empleado-db", nombre: "Empleado DB", rol: "ADMIN" }
          }) };
        }
        throw new Error(`Ruta inesperada: ${url}`);
      };
    }
  });
  loginServidor.escribir("nombre-usuario", "empleado-db");
  loginServidor.escribir("contrasena", "clave-db");
  loginServidor.$("formulario-login").dispatchEvent(new loginServidor.w.Event("submit", { cancelable: true, bubbles: true }));
  resolverSalud();
  await esperar();
  ok(loginServidor.w.sessionStorage.getItem("vanabby:token") === "jwt-real" &&
    JSON.parse(loginServidor.sesionActual()).usuario === "empleado-db",
  "el login espera la salud de API y guarda la sesión JWT del servidor, sin entrar al modo local");
  console.log("Errores de script:", [p, u, r, i, ia].flatMap((x) => x.errores).join(" | ") || "ninguno");
  resumen();
})();
