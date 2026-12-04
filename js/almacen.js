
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

    document.addEventListener("click", (evento) => {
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
        if (boton.id === "guardar-insumo" && !guardarInsumo()) return;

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
        const lista = Inventario.listar();

        tablaInsumos.replaceChildren(...lista.map((insumo) => {
            const fila = plantillaFila.cloneNode(true);

            pintarFila(fila, insumo);
            return fila;
        }));

        $("indicador-total").textContent = lista.length;
        $("indicador-bajo").textContent = lista.filter((i) => i.estado !== "Disponible").length;
        $("indicador-caducar").textContent = Inventario.porCaducar().length;

        filtrarInsumos();
    }

    // Búsqueda por nombre o categoría

    function filtrarInsumos() {
        const filas = filasInsumos();
        const busqueda = normalizar(buscarInsumo.value);

        const visibles = Vanabby.filtrarFilas(
            filas,
            (fila) => normalizar(`${fila.dataset.nombre} ${fila.dataset.categoria}`).includes(busqueda)
        );

        contadorInsumos.textContent = `Mostrando ${visibles} de ${filas.length} insumos`;
        $("sin-resultados").hidden = visibles !== 0;
    }

    buscarInsumo.addEventListener("input", filtrarInsumos);

    // Detalle del insumo seleccionado (con sus lotes en orden FEFO)

    function cargarDetalle() {
        const insumo = seleccionado ? Inventario.obtener(seleccionado) : null;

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
        const lotes = Inventario.lotesDe(insumo.nombre);

        $("sin-lotes").hidden = lotes.length > 0;
        $("tabla-lotes").innerHTML = lotes.map((lote, i) => {
            const vencido = Inventario.caducado(lote);

            return `
                <tr>
                    <td>${escapar(lote.numero)}</td>
                    <td>${numero(lote.cantidad)} ${escapar(insumo.unidad)}</td>
                    <td>${escapar(fechaLegible(lote.caducidad))}${vencido ? ' <span class="badge estado-critico">Caducado</span>' : ""}</td>
                    <td>${vencido ? "No usar" : `${i + 1 - lotes.slice(0, i).filter((l) => Inventario.caducado(l)).length}.º`}</td>
                </tr>`;
        }).join("");
    }

    // Entrada de un lote nuevo

    $("agregar-lote").addEventListener("click", () => {
        if (!seleccionado) return;

        const antes = Inventario.obtener(seleccionado);
        const resultado = Inventario.registrarEntrada(seleccionado, {
            numero: $("lote-numero").value,
            cantidad: $("lote-cantidad").value,
            caducidad: $("lote-caducidad").value
        });

        if (!resultado.ok) return Vanabby.toast(resultado.error, "error");

        const despues = Inventario.obtener(seleccionado);

        Vanabby.auditar("Entrada de lote", {
            modulo: "Almacén",
            registro: `${seleccionado} · lote ${$("lote-numero").value.trim()}`,
            antes: `${numero(antes.existencia)} ${antes.unidad}`,
            despues: `${numero(despues.existencia)} ${despues.unidad}`
        });

        ["lote-numero", "lote-cantidad", "lote-caducidad"].forEach((id) => { $(id).value = ""; });
        Vanabby.toast(`Lote registrado: ${seleccionado} ahora tiene ${numero(despues.existencia)} ${despues.unidad}.`, "ok");
        pintarTabla();
        cargarDetalle();
    });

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

        const insumo = editar && seleccionado ? Inventario.obtener(seleccionado) : null;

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

        const existente = Inventario.buscar(datos.nombre);
        const esElMismo = modoFormulario === "editar" && existente && normalizar(existente.nombre) === normalizar(seleccionado);

        if (existente && !esElMismo) return "Ya existe un insumo con ese nombre.";

        const cambioCantidad = modoFormulario === "editar" && Number(datos.existencia) !== existenciaOriginal;

        if (cambioCantidad && !datos.motivo) return "Escribe el motivo del ajuste de existencia.";

        return "";
    }

    function guardarInsumo() {
        const datos = leerFormulario();
        const error = validarInsumo(datos);

        if (error) {
            Vanabby.toast(error, "error");
            return false;
        }

        const existencia = Number(datos.existencia);
        const minimo = Number(datos.minimo);

        if (modoFormulario === "editar" && seleccionado) {
            const antes = Inventario.obtener(seleccionado);

            Inventario.cambiarInsumo(seleccionado, { nombre: datos.nombre, categoria: datos.categoria, unidad: datos.unidad, minimo });

            if (existencia !== antes.existencia) {
                Inventario.ajustar(datos.nombre, existencia);
                Vanabby.auditar("Ajuste de existencia", {
                    modulo: "Almacén",
                    registro: datos.nombre,
                    antes: `${numero(antes.existencia)} ${antes.unidad}`,
                    despues: `${numero(existencia)} ${datos.unidad} · Motivo: ${datos.motivo}`,
                    sensible: true,
                    titulo: "Ajuste manual de existencia"
                });
            }

            if (minimo !== antes.minimo) {
                Vanabby.auditar("Cambio de stock mínimo", {
                    modulo: "Almacén", registro: datos.nombre, antes: numero(antes.minimo), despues: numero(minimo)
                });
            }

            seleccionado = datos.nombre;
            Vanabby.toast(`Insumo "${datos.nombre}" actualizado.`, "ok");
        } else {
            Inventario.crearInsumo({ ...datos, existencia, minimo });
            seleccionado = datos.nombre;
            Vanabby.auditar("Agregar insumo", {
                modulo: "Almacén", registro: datos.nombre, antes: "—", despues: `${numero(existencia)} ${datos.unidad}`
            });
            Vanabby.toast(`Insumo "${datos.nombre}" agregado al almacén.`, "ok");
        }

        const actual = Inventario.obtener(datos.nombre);

        if (actual.estado !== "Disponible") {
            Vanabby.toast(`Atención: "${datos.nombre}" está en estado ${actual.estado}.`);
        }

        buscarInsumo.value = "";
        pintarTabla();
        cargarDetalle();
        return true;
    }

    // Eliminación confirmada

    $("confirmar-eliminar-insumo").addEventListener("click", () => {
        if (!seleccionado) return;

        const nombre = seleccionado;
        const antes = Inventario.obtener(nombre);

        Inventario.eliminarInsumo(nombre);
        Vanabby.auditar("Eliminar insumo", {
            modulo: "Almacén", registro: nombre,
            antes: antes ? `${numero(antes.existencia)} ${antes.unidad}` : "—", despues: "Eliminado", sensible: true,
            titulo: "Eliminación de un insumo"
        });

        seleccionado = Inventario.listar()[0]?.nombre ?? null;

        pintarTabla();
        cargarDetalle();
        Vanabby.toast(`Insumo "${nombre}" eliminado.`, "ok");
    });

    // Sugerencia de compra (insumos con stock bajo o crítico)

    function pintarSugerencia() {
        const lista = Inventario.sugerenciaCompra();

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
        const lista = Inventario.sugerenciaCompra();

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

    // Estado inicial

    pintarTabla();
    seleccionado = Inventario.listar()[0]?.nombre ?? null;
    cargarDetalle();
})();
