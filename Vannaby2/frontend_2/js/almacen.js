
(() => {
    "use strict";

    const { $, normalizar, escapar } = Vanabby;

    const tablaInsumos = $("tabla-insumos");
    const filasInsumos = () => [...tablaInsumos.querySelectorAll("tr[data-nombre]")];
    // La primera fila sirve de plantilla para pintar los insumos (conserva sus botones).
    const plantillaFila = tablaInsumos.querySelector("tr[data-nombre]")?.cloneNode(true) ?? null;

    const buscarInsumo = $("buscar-insumo");
    const formularioInsumo = $("formulario-insumo");
    const modalEliminar = $("modal-eliminar-insumo");
    const contadorInsumos = $("contador-insumos");
    const P = Vanabby.paginacion;
    const selectorPorPagina = $("por-pagina-insumos");
    let paginaActual = 1;
    let porPagina = P.INICIAL;

    const ruta = "/produccion/ingredientes";
    let insumos = [];
    let unidades = [];
    let listo = false;
    let ocupado = false;

    const obtener = nombre => insumos.find(i =>
        normalizar(i.nombre) === normalizar(nombre));

    async function cargarInsumos() {
        listo = false;
        const datos = await Vanabby.api.get(ruta);

        insumos = datos.map(i => ({
            id: i.ingredienteId,
            nombre: i.nombre,
            categoria: i.categoria || "Otros",
            unidad: unidades.find(u => u.unidadMedidaId === i.unidadMedidaId)?.simbolo || "",
            costoPorUnidad: i.costoPorUnidad,
            existencia: Number(i.existencia ?? 0),
            minimo: Number(i.stockMinimo ?? 0),
            caducidad: i.proximaCaducidad || "",
            estado: Vanabby.estadoInsumo(i.existencia, i.stockMinimo)
        }));

        const selector = $("insumo-categoria");

        for (const nombre of new Set(insumos.map(i => i.categoria))) {
            if (![...selector.options].some(o => o.value === nombre)) {
                selector.add(new Option(nombre, nombre));
            }
        }

        listo = true;
        pintarTabla();
    }

    function sugerencias() {
        return insumos.filter(i => i.existencia < i.minimo)
            .map(i => ({ ...i, sugerida: i.minimo - i.existencia }));
    }

    let seleccionado = null;       // nombre del insumo en detalle, edición o eliminación
    let modoFormulario = "agregar";
    let existenciaOriginal = 0;

    const ESTILOS_ESTADO = {
        Disponible: "estado-disponible",
        Bajo: "estado-bajo",
        Crítico: "estado-critico"
    };

    // Texto del formulario compartido según el modo.
    const TEXTOS_FORMULARIO = {
        agregar: {
            "titulo-formulario": "Agregar insumo",
            "descripcion-formulario": "Registrar un nuevo insumo en el almacén.",
            "titulo-datos": "Información del insumo",
            "etiqueta-cantidad": "Cantidad inicial",
            "guardar-insumo": "Guardar insumo"
        },
        editar: {
            "titulo-formulario": "Editar insumo",
            "descripcion-formulario": "Modificar la información del insumo.",
            "titulo-datos": "Actualizar información",
            "etiqueta-cantidad": "Cantidad disponible",
            "guardar-insumo": "Guardar cambios"
        }
    };

    const numero = (n) => String(Math.round(Number(n) * 10000) / 10000);

    // Navegación entre pantallas (agregar y editar comparten el formulario)

    function mostrarVista(nombre) {
        const destino = nombre === "agregar" || nombre === "editar" ? "formulario" : nombre;

        Vanabby.cambiarVista("vista-almacen", destino, { suave: false });
    }

    document.addEventListener("click", async (evento) => {
        const boton = evento.target.closest("[data-vista]");

        if (!boton) return;

        const destino = boton.dataset.vista;
        const fila = boton.closest("#tabla-insumos tr[data-nombre]");

        if (fila) {
            seleccionado = fila.dataset.nombre;
        }

        if (destino === "detalle") {
            cargarDetalle();
        }

        if (destino === "agregar" || destino === "editar") {
            prepararFormulario(destino);
        }

        if (destino === "sugerencia") {
            pintarSugerencia();
        }

        // "Guardar insumo" valida y guarda antes de volver al listado.
        if (boton.id === "guardar-insumo" && !await guardarInsumo()) return;

        mostrarVista(destino);
    });

    // Tabla de insumos

    function pintarFila(fila, insumo) {
        Object.assign(fila.dataset, {
            nombre: insumo.nombre,
            categoria: insumo.categoria,
            existencia: numero(insumo.existencia),
            unidad: insumo.unidad,
            minimo: numero(insumo.minimo),
            caducidad: insumo.caducidad,
            estado: insumo.estado
        });

        const celdas = fila.children;

        celdas[0].textContent = insumo.nombre;
        celdas[1].textContent = insumo.categoria;
        celdas[2].textContent = numero(insumo.existencia);
        celdas[3].textContent = insumo.unidad;

        const etiqueta = celdas[4].querySelector(".badge");

        etiqueta.textContent = insumo.estado;
        etiqueta.className = `badge ${ESTILOS_ESTADO[insumo.estado] ?? ""}`.trim();

        fila.querySelectorAll("button[aria-label]").forEach((boton) => {
            const accion = boton.getAttribute("aria-label").split(" ")[0];

            boton.setAttribute("aria-label", `${accion} ${insumo.nombre.toLowerCase()}`);
        });
    }

    function pintarTabla() {
        const lista = insumos;

        tablaInsumos.replaceChildren(...lista.map((insumo) => {
            const fila = plantillaFila.cloneNode(true);

            pintarFila(fila, insumo);
            return fila;
        }));

        $("indicador-total").textContent = lista.length;
        $("indicador-bajo").textContent = lista.filter((i) => i.estado !== "Disponible").length;
        $("indicador-caducar").textContent = lista.filter(i => {
            const limite = new Date();
            limite.setDate(limite.getDate() + 30);
            return i.caducidad && i.caducidad >= Vanabby.fechaISO()
                && i.caducidad <= Vanabby.fechaISO(limite);
        }).length;

        filtrarInsumos();
    }

    // Búsqueda por nombre o categoría

    function filtrarInsumos() {
        const filas = filasInsumos();
        const busqueda = normalizar(buscarInsumo.value);

        const coincidencias = filas.filter(fila =>
            normalizar(`${fila.dataset.nombre} ${fila.dataset.categoria}`).includes(busqueda)
        );

        const respuesta = P.paginarLista(coincidencias, { pagina: paginaActual, porPagina });
        paginaActual = respuesta.pagina;

        Vanabby.filtrarFilas(filas, fila => respuesta.datos.includes(fila));

        contadorInsumos.textContent = respuesta.total
            ? `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} insumos`
            : "Mostrando 0 de 0 insumos";

        $("sin-resultados").hidden = respuesta.total !== 0;

        P.pintarPaginador($("paginador-insumos"), respuesta, numero => {
            paginaActual = numero;
            filtrarInsumos();
        });
    }

    buscarInsumo.addEventListener("input", () => {
        paginaActual = 1;
        filtrarInsumos();
    });

    selectorPorPagina.addEventListener("change", () => {
        porPagina = P.porPaginaValido(selectorPorPagina.value);
        paginaActual = 1;
        filtrarInsumos();
    });

    // Detalle del insumo seleccionado (con sus lotes en orden FEFO)

    function cargarDetalle() {
        const insumo = seleccionado ? obtener(seleccionado) : null;

        if (!insumo) return;

        Vanabby.rellenarTextos({
            "detalle-nombre": "nombre",
            "detalle-nombre-campo": "nombre",
            "detalle-categoria": "categoria"
        }, insumo);

        $("detalle-existencia").textContent = `${numero(insumo.existencia)} ${insumo.unidad}`;
        $("detalle-minimo").textContent = `${numero(insumo.minimo)} ${insumo.unidad}`;
        $("detalle-caducidad").textContent = fechaLegible(insumo.caducidad);

        const etiqueta = $("detalle-estado");

        etiqueta.textContent = insumo.estado ?? "—";
        etiqueta.className = `badge ${ESTILOS_ESTADO[insumo.estado] ?? ""}`.trim();

        pintarLotes(insumo);
    }

    const fechaLegible = (iso) => Vanabby.fechaLegibleISO(iso, "Sin fecha");

    function pintarLotes(insumo) {
        $("tabla-lotes").replaceChildren();
        $("sin-lotes").hidden = false;
        $("sin-lotes").textContent = "Consulta de lotes pendiente de integración.";
    }

    $("agregar-lote").disabled = true;

    // Formulario compartido para agregar y editar

    function actualizarCampoMotivo() {
        const cambio = modoFormulario === "editar" && Number($("insumo-cantidad").value) !== existenciaOriginal;

        $("campo-motivo").hidden = !cambio;
    }

    $("insumo-cantidad").addEventListener("input", actualizarCampoMotivo);

    function prepararFormulario(modo) {
        const editar = modo === "editar";

        modoFormulario = modo;

        formularioInsumo.reset();

        for (const [id, texto] of Object.entries(TEXTOS_FORMULARIO[editar ? "editar" : "agregar"])) {
            $(id).textContent = texto;
        }

        // La caducidad se administra por lote: solo se captura al crear el insumo.
        $("insumo-caducidad").disabled = editar;
        $("insumo-motivo").value = "";

        const insumo = editar && seleccionado ? obtener(seleccionado) : null;

        existenciaOriginal = insumo?.existencia ?? 0;

        if (insumo) {
            Vanabby.rellenarCampos({
                "insumo-nombre": "nombre",
                "insumo-categoria": "categoria",
                "insumo-unidad": "unidad",
                "insumo-caducidad": "caducidad"
            }, insumo);
            $("insumo-cantidad").value = numero(insumo.existencia);
            $("insumo-minimo").value = numero(insumo.minimo);
        }

        actualizarCampoMotivo();
    }

    // Nombre del insumo en la confirmación de eliminación

    modalEliminar.addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest("tr[data-nombre]");

        if (fila) {
            seleccionado = fila.dataset.nombre;
        }

        if (seleccionado) {
            $("eliminar-nombre").textContent = seleccionado;
        }
    });

    // Validación y guardado (alta o edición)

    function leerFormulario() {
        return {
            nombre: $("insumo-nombre").value.trim(),
            categoria: $("insumo-categoria").value,
            existencia: $("insumo-cantidad").value.trim(),
            unidad: $("insumo-unidad").value,
            minimo: $("insumo-minimo").value.trim(),
            caducidad: $("insumo-caducidad").value,
            motivo: $("insumo-motivo").value.trim()
        };
    }

    function validarInsumo(datos) {
        if (!datos.nombre) return "Escribe el nombre del insumo.";
        if (!datos.categoria) return "Selecciona una categoría.";
        if (datos.existencia === "" || Number(datos.existencia) < 0) return "La cantidad debe ser un número igual o mayor que 0.";
        if (!datos.unidad) return "Selecciona la unidad de medida.";
        if (datos.minimo === "" || Number(datos.minimo) < 0) return "El mínimo debe ser un número igual o mayor que 0.";

        const existente = obtener(datos.nombre);
        const esElMismo = modoFormulario === "editar" && existente && normalizar(existente.nombre) === normalizar(seleccionado);

        if (existente && !esElMismo) return "Ya existe un insumo con ese nombre.";

        const cambioCantidad = modoFormulario === "editar" && Number(datos.existencia) !== existenciaOriginal;

        if (cambioCantidad && !datos.motivo) return "Escribe el motivo del ajuste de existencia.";

        return "";
    }

    async function guardarInsumo() {
        if (!listo || ocupado) return false;

        const datos = leerFormulario();
        const error = validarInsumo(datos);

        if (error) {
            Vanabby.toast(error, "error");
            return false;
        }

        const editar = modoFormulario === "editar";
        const anterior = editar ? obtener(seleccionado) : null;

        if (editar && !anterior) return false;

        const unidad = unidades.find(u => u.simbolo === datos.unidad);

        if (!unidad) {
            Vanabby.toast("Selecciona una unidad válida.", "error");
            return false;
        }

        const cuerpo = {
            nombre: datos.nombre,
            categoria: datos.categoria,
            unidadMedidaId: unidad.unidadMedidaId,
            costoPorUnidad: anterior?.costoPorUnidad ?? 0,
            stockMinimo: Number(datos.minimo),
            existencia: Number(datos.existencia),
            proximaCaducidad: editar
                ? anterior.caducidad || null
                : datos.caducidad || null
        };

        ocupado = true;

        try {
            if (editar) {
                await Vanabby.api.put(`${ruta}/${anterior.id}`, cuerpo);
            } else {
                await Vanabby.api.post(ruta, cuerpo);
            }

            seleccionado = datos.nombre;
            buscarInsumo.value = "";

            await cargarInsumos();
            cargarDetalle();

            Vanabby.toast(`Insumo "${datos.nombre}" guardado.`, "ok");

            return true;

        } catch (error) {
            Vanabby.toast(error.message, "error");
            return false;

        } finally {
            ocupado = false;
        }
    }

    $("confirmar-eliminar-insumo").addEventListener("click", async () => {
        const insumo = obtener(seleccionado);

        if (!listo || ocupado || !insumo) return;

        ocupado = true;

        try {
            await Vanabby.api.borrar(`${ruta}/${insumo.id}`);

            Vanabby.cerrarModalBootstrap(modalEliminar);

            await cargarInsumos();

            seleccionado = insumos[0]?.nombre ?? null;
            cargarDetalle();

            Vanabby.toast(`Insumo "${insumo.nombre}" eliminado.`, "ok");

        } catch (error) {
            Vanabby.toast(error.message, "error");

        } finally {
            ocupado = false;
        }
    });

    // Sugerencia de compra (insumos con stock bajo o crítico)

    function pintarSugerencia() {
        const lista = sugerencias();

        $("sin-sugerencias").hidden = lista.length > 0;
        $("tabla-sugerencia").innerHTML = lista.map((i) => `
            <tr>
                <th scope="row">${escapar(i.nombre)}</th>
                <td>${numero(i.existencia)} ${escapar(i.unidad)}</td>
                <td>${numero(i.minimo)} ${escapar(i.unidad)}</td>
                <td><span class="badge ${ESTILOS_ESTADO[i.estado] ?? ""}">${escapar(i.estado)}</span></td>
                <td><strong>${numero(i.sugerida)} ${escapar(i.unidad)}</strong></td>
            </tr>`).join("");
    }

    $("exportar-sugerencia").addEventListener("click", () => {
        const lista = sugerencias();

        if (!lista.length) return Vanabby.toast("No hay insumos por debajo de su mínimo.");

        const filas = [
            ["Insumo", "Existencia", "Unidad", "Mínimo", "Estado", "Cantidad sugerida"],
            ...lista.map((i) => [i.nombre, numero(i.existencia), i.unidad, numero(i.minimo), i.estado, numero(i.sugerida)])
        ];

        Vanabby.descargarTexto("sugerencia_compra_vanabby.csv", Vanabby.aCSV(filas), "text/csv");
        Vanabby.toast("Sugerencia de compra exportada (CSV).", "ok");
    });

    // Los formularios no envían información

    Vanabby.bloquearEnvios();

    async function iniciar() {
        tablaInsumos.replaceChildren();

        try {
            unidades = await Vanabby.api.get("/catalogos/unidades-medida");

            const selector = $("insumo-unidad");

            selector.replaceChildren(new Option("Selecciona...", ""));

            unidades.forEach(u => selector.add(
                new Option(u.descripcion + " (" + u.simbolo + ")", u.simbolo)
            ));

            await cargarInsumos();

            seleccionado = insumos[0]?.nombre ?? null;
            cargarDetalle();

        } catch (error) {
            Vanabby.toast(error.message, "error");
        }
    }

    iniciar();

})();
