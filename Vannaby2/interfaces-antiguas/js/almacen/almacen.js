
document.addEventListener("DOMContentLoaded", async () => {
    const obtener = (id) => document.getElementById(id);
    let insumo_seleccionado = null;

    // Cargar vistas y modal.
    try {
        for (const vista of ["listado", "detalle", "formulario"]) {
            const respuesta = await fetch(`./vistas/${vista}.html`);

            if (!respuesta.ok) {
                throw new Error(`No se pudo cargar ${vista}.html`);
            }

            obtener("contenedor-vistas").insertAdjacentHTML(
                "beforeend",
                await respuesta.text()
            );
        }

        const respuesta = await fetch("./modales/eliminar-insumo.html");

        if (!respuesta.ok) {
            throw new Error("No se pudo cargar eliminar-insumo.html");
        }

        obtener("contenedor-modales").innerHTML = await respuesta.text();
    } catch (error) {
        console.error(error);
        return;
    }

    // Cambiar entre vistas.
    function mostrar_vista(nombre) {
        document.querySelectorAll(".vista-almacen").forEach((vista) => {
            vista.hidden = vista.id !== `vista-${nombre}`;
        });
    }

    // Mostrar información del insumo seleccionado.
    function mostrar_detalle() {
        if (!insumo_seleccionado) return;

        const datos = insumo_seleccionado.dataset;

        const campos = {
            "detalle-nombre": datos.nombre,
            "detalle-nombre-campo": datos.nombre,
            "detalle-categoria": datos.categoria,
            "detalle-existencia": `${datos.existencia} ${datos.unidad}`,
            "detalle-minimo": `${datos.minimo} ${datos.unidad}`,
            "detalle-caducidad": datos.caducidad || "—",
            "detalle-estado": datos.estado
        };

        for (const [id, valor] of Object.entries(campos)) {
            obtener(id).textContent = valor || "—";
        }

        const estado = obtener("detalle-estado");
        estado.className = "etiqueta-estado";

        const estilos = {
            Disponible: "estado-disponible",
            Bajo: "estado-bajo",
            "Crítico": "estado-critico"
        };

        if (estilos[datos.estado]) {
            estado.classList.add(estilos[datos.estado]);
        }
    }

    // Preparar el formulario para agregar o editar.
    function preparar_formulario(editar) {
        obtener("formulario-insumo").reset();

        obtener("titulo-formulario").textContent =
            editar ? "Editar insumo" : "Agregar insumo";

        obtener("descripcion-formulario").textContent = editar
            ? "Modificar la información del insumo."
            : "Registrar un nuevo insumo en el almacén.";

        obtener("etiqueta-cantidad").textContent =
            editar ? "Cantidad disponible" : "Cantidad inicial";

        obtener("guardar-insumo").textContent =
            editar ? "Guardar cambios" : "Guardar insumo";

        if (!editar || !insumo_seleccionado) return;

        const datos = insumo_seleccionado.dataset;

        const campos = {
            "insumo-nombre": datos.nombre,
            "insumo-categoria": datos.categoria,
            "insumo-cantidad": datos.existencia,
            "insumo-unidad": datos.unidad,
            "insumo-minimo": datos.minimo,
            "insumo-caducidad": datos.caducidad
        };

        for (const [id, valor] of Object.entries(campos)) {
            obtener(id).value = valor || "";
        }
    }

    // Botones de navegación y modal.
    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("button");
        if (!boton) return;

        const fila = boton.closest(".fila-insumo");

        if (fila) {
            insumo_seleccionado = fila;
        }

        const destino = boton.dataset.vista;

        if (destino === "listado") {
            mostrar_vista("listado");
        }

        if (destino === "agregar" || destino === "editar") {
            if (destino === "editar" && !insumo_seleccionado) return;

            preparar_formulario(destino === "editar");
            mostrar_vista("formulario");
        }

        if (destino === "detalle" && insumo_seleccionado) {
            mostrar_detalle();
            mostrar_vista("detalle");
        }

        if (boton.dataset.modal) {
            obtener("eliminar-nombre").textContent =
                insumo_seleccionado?.dataset.nombre || "—";

            obtener(boton.dataset.modal)?.showModal();
        }

        if (boton.dataset.cerrarModal) {
            obtener(boton.dataset.cerrarModal)?.close();
        }

        if (boton.id === "confirmar-eliminar-insumo") {
            obtener("eliminar-insumo").close();
        }
    });

    // Búsqueda visual.
    obtener("formulario-busqueda").addEventListener("submit", (evento) => {
        evento.preventDefault();
    });

    obtener("buscar-insumo").addEventListener("input", (evento) => {
        const texto = evento.target.value.trim().toLowerCase();
        const filas = document.querySelectorAll("#tabla-insumos .fila-insumo");
        let visibles = 0;

        filas.forEach((fila) => {
            const coincide = fila.textContent.toLowerCase().includes(texto);
            fila.hidden = !coincide;

            if (coincide) visibles++;
        });

        obtener("contador-insumos").textContent = `${visibles} insumos`;
        obtener("sin-resultados").hidden = visibles > 0;
    });

    // Sin operaciones de almacenamiento por ahora.
    obtener("formulario-insumo").addEventListener("submit", (evento) => {
        evento.preventDefault();
    });
});
