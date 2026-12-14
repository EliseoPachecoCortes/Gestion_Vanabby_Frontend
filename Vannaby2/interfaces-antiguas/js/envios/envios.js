
document.addEventListener("DOMContentLoaded", async () => {
    const obtener = (id) => document.getElementById(id);
    let envio_seleccionado = null;

// Cargar las tres vistas.
const contenedor_vistas = obtener("contenedor-vistas");

for (const vista of ["listado", "detalle", "formulario"]) {
    const respuesta = await fetch(`./vistas/${vista}.html`);

    if (!respuesta.ok) {
        console.error(`No se pudo cargar la vista: ${vista}`);
        return;
    }

    contenedor_vistas.insertAdjacentHTML(
        "beforeend",
        await respuesta.text()
    );
}

    // Cargar el modal.
    try {
        const respuesta = await fetch("./modales/actualizar-estado.html");

        if (!respuesta.ok) {
            throw new Error("No se pudo cargar el modal.");
        }

        obtener("contenedor-modales").innerHTML = await respuesta.text();
    } catch (error) {
        console.error(error);
    }

    // Cambiar entre listado, detalles y formulario.
    function mostrar_vista(nombre) {
        document.querySelectorAll(".vista-envios").forEach((vista) => {
            vista.hidden = vista.id !== `vista-${nombre}`;
        });
    }

    // Mostrar los datos del envío seleccionado.
    function mostrar_detalle() {
        if (!envio_seleccionado) return;

        const datos = envio_seleccionado.dataset;

        const campos = {
            "detalle-id": datos.id,
            "detalle-cliente": datos.cliente,
            "detalle-direccion": datos.direccion,
            "detalle-telefono": datos.telefono,
            "detalle-repartidor": datos.repartidor,
            "detalle-fecha": datos.fecha,
            "detalle-hora": datos.hora,
            "detalle-estado-texto": datos.estado,
            "detalle-observaciones": datos.observaciones
        };

        for (const [id, valor] of Object.entries(campos)) {
            obtener(id).textContent = valor || "—";
        }

        obtener("detalle-pedido").textContent = `Pedido #${datos.id}`;
        obtener("detalle-estado").textContent = datos.estado || "—";
    }

    // Preparar el formulario sin guardar datos.
    function preparar_formulario(editar = false) {
        const formulario = obtener("formulario-envio");
        formulario.reset();

        obtener("titulo-formulario").textContent =
            editar ? "Editar envío" : "Registrar envío";

        obtener("guardar-formulario").textContent =
            editar ? "Guardar cambios" : "Registrar envío";

        obtener("envio-pedido").disabled = editar;

        if (editar && envio_seleccionado) {
            const datos = envio_seleccionado.dataset;

            const campos = {
                "envio-pedido": datos.id,
                "envio-cliente": datos.cliente,
                "envio-direccion": datos.direccion,
                "envio-telefono": datos.telefono,
                "envio-fecha": datos.fecha,
                "envio-hora": datos.hora,
                "envio-repartidor": datos.repartidor,
                "envio-observaciones": datos.observaciones
            };

            for (const [id, valor] of Object.entries(campos)) {
                obtener(id).value = valor || "";
            }
        }
    }

    // Navegación y apertura de modales.
    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("button");
        if (!boton) return;

        const fila = boton.closest(".fila-envio");

        if (fila) {
            envio_seleccionado = fila;
        }

        const destino = boton.dataset.ir;

        if (destino === "listado") {
            mostrar_vista("listado");
        }

        if (destino === "registrar" || destino === "editar") {
            preparar_formulario(destino === "editar");
            mostrar_vista("formulario");
        }

        if (destino === "detalle") {
            mostrar_detalle();
            mostrar_vista("detalle");
        }

        if (boton.dataset.modal) {
            const modal = obtener(boton.dataset.modal);

            if (modal) {
                const datos = envio_seleccionado?.dataset;

                obtener("estado-pedido").textContent = datos?.id || "—";
                obtener("estado-cliente").textContent = datos?.cliente || "—";
                obtener("estado-actual").textContent = datos?.estado || "—";

                obtener("formulario-estado").reset();
                obtener("mensaje-estado").hidden = true;

                modal.showModal();
            }
        }

        if (boton.dataset.cerrarModal) {
            obtener(boton.dataset.cerrarModal)?.close();
        }
    });

    // Buscar en las filas visibles.
    obtener("buscar-envio").addEventListener("input", (evento) => {
        const texto = evento.target.value.trim().toLowerCase();
        const filas = document.querySelectorAll("#tabla-envios .fila-envio");
        let visibles = 0;

        filas.forEach((fila) => {
            const coincide = fila.textContent.toLowerCase().includes(texto);
            fila.hidden = !coincide;

            if (coincide) visibles++;
        });

        obtener("contador-envios").textContent = `${visibles} envíos`;
        obtener("sin-envios").hidden = visibles > 0;
    });

    // Evitar envíos reales hasta integrar Java.
    obtener("formulario-envio").addEventListener("submit", (evento) => {
        evento.preventDefault();
    });

    obtener("formulario-estado")?.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const mensaje = obtener("mensaje-estado");
        mensaje.textContent = "La actualización estará disponible al integrar Java.";
        mensaje.hidden = false;
    });
});
