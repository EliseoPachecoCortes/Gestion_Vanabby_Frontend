
document.addEventListener("DOMContentLoaded", async () => {
    const contenedor_modales = document.getElementById("contenedor-modales");

    const archivos_modales = [
        "registrar-proveedor",
        "lista-proveedores",
        "eliminar-proveedor"
    ];

    // Cargar los modales desde sus archivos HTML.
    for (const archivo of archivos_modales) {
        try {
            const respuesta = await fetch(`./modales/${archivo}.html`);

            if (!respuesta.ok) {
                throw new Error(`No se pudo cargar ${archivo}.html`);
            }

            contenedor_modales.insertAdjacentHTML(
                "beforeend",
                await respuesta.text()
            );
        } catch (error) {
            console.error(error);
        }
    }

    // Abrir y cerrar modales.
    document.addEventListener("click", (evento) => {
        const boton_abrir = evento.target.closest("[data-modal]");
        const boton_cerrar = evento.target.closest("[data-cerrar-modal]");

        if (boton_abrir) {
            const modal = document.getElementById(boton_abrir.dataset.modal);
            modal?.showModal();
        }

        if (boton_cerrar) {
            const modal = document.getElementById(
                boton_cerrar.dataset.cerrarModal
            );

            modal?.close();
        }

        // Cerrar al hacer clic fuera del contenido.
        if (evento.target.matches("dialog.modal-compra")) {
            evento.target.close();
        }
    });

    // Preparar formulario de proveedores.
    const formulario_proveedor = document.getElementById("formulario-proveedor");

    formulario_proveedor?.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const mensaje = document.getElementById("mensaje-proveedor");

        mensaje.textContent = "El guardado estará disponible al integrar Java.";
        mensaje.hidden = false;
    });

    // Limpiar formulario al cerrar su modal.
    const modal_proveedor = document.getElementById("registrar-proveedor");

    modal_proveedor?.addEventListener("close", () => {
        formulario_proveedor.reset();

        document.getElementById("proveedor-id").value = "";
        document.getElementById("titulo-proveedor").textContent =
            "Registrar proveedor";

        document.getElementById("mensaje-proveedor").hidden = true;
    });

    // Filtrar visualmente los insumos mostrados.
    const buscar_insumo = document.getElementById("buscar-insumo");

    buscar_insumo?.addEventListener("input", () => {
        const busqueda = buscar_insumo.value.trim().toLowerCase();

        document.querySelectorAll("#lista-insumos .elemento-insumo")
            .forEach((insumo) => {
                insumo.hidden = !insumo.textContent
                    .toLowerCase()
                    .includes(busqueda);
            });
    });
});
