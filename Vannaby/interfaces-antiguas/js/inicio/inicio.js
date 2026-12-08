
"use strict";

// Inicializar el carrusel de módulos.

function iniciar_carrusel() {
    const grupos_modulos = document.querySelectorAll(".grupo-modulos");
    const boton_anterior = document.getElementById("modulos-anteriores");
    const boton_siguiente = document.getElementById("modulos-siguientes");

    if (!grupos_modulos.length || !boton_anterior || !boton_siguiente) {
        return;
    }

    let grupo_actual = 0;

    // Mostrar el grupo seleccionado.

    function mostrar_grupo(indice) {
        if (indice < 0 || indice >= grupos_modulos.length) {
            return;
        }

        grupo_actual = indice;

        grupos_modulos.forEach((grupo, posicion) => {
            grupo.hidden = posicion !== grupo_actual;
        });

        boton_anterior.disabled = grupo_actual === 0;
        boton_siguiente.disabled = grupo_actual === grupos_modulos.length - 1;
    }

    // Eventos de navegación.

    boton_anterior.addEventListener("click", () => {
        mostrar_grupo(grupo_actual - 1);
    });

    boton_siguiente.addEventListener("click", () => {
        mostrar_grupo(grupo_actual + 1);
    });

    mostrar_grupo(0);
}

document.addEventListener("DOMContentLoaded", iniciar_carrusel);
