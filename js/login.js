/* ===== Inicio de sesión =====
   Valida contra los usuarios guardados (contraseña cifrada con SHA-256). Tras 3 intentos
   fallidos la cuenta se bloquea y solo el Administrador puede desbloquearla (módulo Usuarios). */
(() => {
    "use strict";

    const { $ } = Vanabby;

    const formulario = $("formulario-login");
    const campoUsuario = $("nombre-usuario");
    const campoContrasena = $("contrasena");

    const LARGO_MINIMO_CONTRASENA = 4;

    /* Con el servidor activo (npm start en /servidor) el acceso se valida en la base de datos;
       si no está disponible se usan las cuentas locales de demostración. */
    const disponibilidadServidor = Vanabby.api
        ? Vanabby.api.disponible().catch(() => false)
        : Promise.resolve(false);

    async function entrarConServidor(usuario, contrasena) {
        try {
            const u = await Vanabby.api.login(usuario, contrasena);
            Vanabby.sesion.iniciar(u);
            Vanabby.auditar("Inicio de sesión", { modulo: "Acceso", registro: u.usuario });
            Vanabby.toast(`Bienvenido, ${u.nombre}.`, "ok");
            setTimeout(() => { location.href = "inicio.html"; }, 600);
        } catch (err) {
            campoContrasena.value = "";
            if (err.datos?.bloqueada) {
                Vanabby.auditar("Bloqueo de cuenta", {
                    modulo: "Acceso", usuario: usuario, registro: usuario,
                    antes: "Activa", despues: "Bloqueada", sensible: true, titulo: "Bloqueo de cuenta por intentos fallidos",
                });
            }
            marcarError(campoContrasena, err.message);
        }
    }

    function marcarError(campo, mensaje) {
        campo.classList.add("is-invalid");
        campo.focus();
        Vanabby.toast(mensaje, "error");
    }

    [campoUsuario, campoContrasena].forEach((campo) => {
        campo.addEventListener("input", () => campo.classList.remove("is-invalid"));
    });

    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const usuario = campoUsuario.value.trim();
        const contrasena = campoContrasena.value;

        if (!usuario) return marcarError(campoUsuario, "Escribe tu nombre de usuario.");

        if (contrasena.length < LARGO_MINIMO_CONTRASENA) {
            return marcarError(campoContrasena, `La contraseña debe tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres.`);
        }

        if (await disponibilidadServidor) return entrarConServidor(usuario, contrasena);

        const resultado = Vanabby.usuarios.validar(usuario, contrasena);

        if (!resultado.ok) {
            campoContrasena.value = "";

            if (resultado.nuevoBloqueo) {
                Vanabby.auditar("Bloqueo de cuenta", {
                    modulo: "Acceso", usuario: resultado.usuario.usuario, registro: resultado.usuario.usuario,
                    antes: "Activa", despues: "Bloqueada", sensible: true, titulo: "Bloqueo de cuenta por intentos fallidos",
                });
            } else if (resultado.usuario) {
                Vanabby.auditar("Intento de acceso fallido", {
                    modulo: "Acceso", usuario: resultado.usuario.usuario, registro: resultado.usuario.usuario,
                    antes: `Intentos: ${resultado.intentos - 1}`, despues: `Intentos: ${resultado.intentos}`,
                });
            }

            return marcarError(campoContrasena, resultado.error);
        }

        Vanabby.sesion.iniciar(resultado.usuario);
        Vanabby.auditar("Inicio de sesión", { modulo: "Acceso", registro: resultado.usuario.usuario });
        Vanabby.toast(`Bienvenido, ${resultado.usuario.nombre}.`, "ok");

        // Pequeña pausa para que se vea el mensaje de bienvenida.
        setTimeout(() => { location.href = "inicio.html"; }, 600);
    });

    $("recuperar-contrasena").addEventListener("click", (evento) => {
        evento.preventDefault();
        Vanabby.toast("Para recuperar tu contraseña contacta al administrador del sistema.");
    });
})();
