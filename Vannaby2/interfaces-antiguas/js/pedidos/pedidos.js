
"use strict";

document.addEventListener("DOMContentLoaded", iniciar_pedidos);

async function iniciar_pedidos() {

    const obtener = (id) => document.getElementById(id);

    const contenedor_modales = obtener("contenedor-modales");
    const boton_registrar = obtener("boton-registrar-pedido");

    const archivos_modales = [
        "registrar-pedido",
        "cancelar-pedido",
        "comprobante-pedido"
    ];

    boton_registrar.disabled = true;

    // Cargar los modales independientes.
    try {

        const contenidos = await Promise.all(
            archivos_modales.map(async (archivo) => {

                const respuesta = await fetch(
                    `./modales/${archivo}.html`
                );

                if (!respuesta.ok) {
                    throw new Error(`No se pudo cargar ${archivo}.html`);
                }

                return respuesta.text();
            })
        );

        contenedor_modales.innerHTML = contenidos.join("\n");

    } catch (error) {

        console.error("Error al cargar los modales:", error);

        const mensaje = document.createElement("p");
        mensaje.setAttribute("role", "alert");
        mensaje.textContent =
            "No se pudieron cargar los formularios de pedidos.";

        document.querySelector("main").prepend(mensaje);
        return;
    }

    boton_registrar.disabled = false;

    // Preparar controles que requieren datos del backend.
    const seleccionar_cliente = obtener("seleccionar-cliente");
    const seleccionar_producto = obtener("seleccionar-producto");

    if (seleccionar_cliente.options.length <= 1) {
        seleccionar_cliente.disabled = true;
        obtener("buscar-cliente").disabled = true;
    }

    if (seleccionar_producto.options.length <= 1) {
        seleccionar_producto.disabled = true;
        obtener("agregar-producto").disabled = true;
    }

    // Estas operaciones requieren integración con Java.
    obtener("guardar-pedido").disabled = true;
    obtener("confirmar-cancelacion-pedido").disabled = true;

    // Abrir y cerrar los modales.
    document.addEventListener("click", (evento) => {

        const boton = evento.target.closest("button");
        if (!boton) return;

        if (boton.id === "boton-registrar-pedido") {
            obtener("registrar-pedido").showModal();
            return;
        }

        if (boton.dataset.modal) {
            const modal = obtener(boton.dataset.modal);

            if (modal && !modal.open) {
                modal.showModal();
            }
        }

        if (boton.dataset.cerrarModal) {
            obtener(boton.dataset.cerrarModal)?.close();
        }

    });

    // Cerrar al hacer clic fuera del contenido.
    contenedor_modales.querySelectorAll("dialog").forEach((modal) => {

        modal.addEventListener("click", (evento) => {

            if (evento.target !== modal) return;

            const limites = modal.getBoundingClientRect();

            const fuera =
                evento.clientX < limites.left ||
                evento.clientX > limites.right ||
                evento.clientY < limites.top ||
                evento.clientY > limites.bottom;

            if (fuera) {
                modal.close();
            }

        });

    });

    // Evitar operaciones de guardado sin backend.
    const formulario = obtener("formulario-pedido");

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
    });

    // Restablecer el formulario al cerrar.
    obtener("registrar-pedido").addEventListener("close", () => {

        formulario.reset();

        obtener("pedido-id").value = "";
        obtener("titulo-formulario-pedido").textContent =
            "Registrar pedido";

        obtener("lista-productos-pedido").replaceChildren();

        obtener("mensaje-productos-vacios").hidden = false;

        obtener("pedido-subtotal").textContent = "—";
        obtener("pedido-envio").textContent = "—";
        obtener("pedido-total").textContent = "—";

    });

    // Restablecer la información de cancelación.
    obtener("cancelar-pedido").addEventListener("close", () => {

        obtener("comentario-cancelacion").value = "";

        const primer_motivo = document.querySelector(
            'input[name="motivo-cancelacion"]'
        );

        if (primer_motivo) {
            primer_motivo.checked = true;
        }

    });

    // Filtrar las filas cuando existan pedidos.
    const filtro_estado = obtener("filtro-estado");
    const cuerpo_tabla = obtener("cuerpo-tabla-pedidos");

    function filtrar_pedidos() {

        const estado = filtro_estado.value;

        const filas = cuerpo_tabla.querySelectorAll(
            "tr[data-estado]"
        );

        let visibles = 0;

        filas.forEach((fila) => {

            const coincide =
                !estado || fila.dataset.estado === estado;

            fila.hidden = !coincide;

            if (coincide) {
                visibles++;
            }

        });

        obtener("contador-pedidos").textContent = filas.length;

        obtener("informacion-pedidos").textContent =
            `Mostrando ${visibles} de ${filas.length} pedidos`;

    }

    filtro_estado.addEventListener("change", filtrar_pedidos);

    // Imprimir un comprobante cuando contenga datos reales.
    obtener("imprimir-comprobante").addEventListener("click", () => {
        window.print();
    });

}
