
"use strict";

const formulario_login = document.getElementById("formulario-login");
const recuperar_contrasena = document.getElementById("recuperar-contrasena");

function iniciar_sesion(evento) {
    evento.preventDefault();

    alert("El inicio de sesión todavía no está disponible.");
}

function solicitar_recuperacion() {
    alert("La recuperación de contraseña todavía no está disponible.");
}

formulario_login.addEventListener("submit", iniciar_sesion);
recuperar_contrasena.addEventListener("click", solicitar_recuperacion);
