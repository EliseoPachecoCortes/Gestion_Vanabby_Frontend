/* ===== Clientes =====
   Cartera paginada de verdad: la pantalla nunca carga todos los clientes, pide solo la página que se ve.
   - Con el servidor (npm start en /servidor): GET /api/clientes?pagina=&por_pagina=&q= → LIMIT/OFFSET en PostgreSQL.
   - Sin servidor (archivo suelto): los mismos parámetros y la misma respuesta, calculados sobre los datos del navegador.
   Registros por página: 10, 30 o 100. */
(() => {
    "use strict";

    const { $, normalizar } = Vanabby;
    const P = Vanabby.paginacion;

    const SIN_DOMICILIO = "Domicilio sin registrar";
    const CLAVE_LOCAL = "clientes";
    const ULTIMA_PAGINA = 1e9;                // el servidor y armarPagina() ajustan al número real de páginas

    const tablaClientes = $("tabla-clientes");
    const plantillaFila = $("plantilla-fila-cliente");
    const buscarCliente = $("buscar-cliente");
    const selectorPorPagina = $("por-pagina");

    const modalEditar = $("modal-editar-cliente");
    const modalEliminar = $("modal-eliminar-cliente");
    const modalNuevo = $("modal-nuevo-cliente");

    const fechaHoy = Vanabby.fechaISO();
    $("nuevo-fecha").value = fechaHoy;

    // ===== Utilidades del modelo de cliente =====

    const numeroId = (n) => String(n).padStart(3, "0");
    const soloDigitos = (texto) => String(texto ?? "").replace(/\D/g, "");
    const unirNombre = (c) => [c.nombre, c.apPaterno, c.apMaterno].filter(Boolean).join(" ");

    const formatearTelefono = (texto) => {
        const d = soloDigitos(texto);

        return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(texto ?? "").trim();
    };

    function nuevoCliente(datos) {
        const cliente = {
            id: datos.id, nombre: datos.nombre ?? "", apPaterno: datos.apPaterno ?? "", apMaterno: datos.apMaterno ?? "",
            telefono: datos.telefono ?? "", correo: datos.correo ?? "",
            domicilio: datos.domicilio || [[datos.calle, datos.numero].filter(Boolean).join(" "), datos.colonia, datos.ciudad].filter(Boolean).join(", ") || SIN_DOMICILIO,
            calle: datos.calle ?? "", numero: datos.numero ?? "", colonia: datos.colonia ?? "",
            ciudad: datos.ciudad ?? "", estado_geo: datos.estado_geo ?? "", cp: datos.cp ?? "",
            creado: datos.creado ?? fechaHoy, activo: datos.activo !== false
        };

        cliente.nombreCompleto = unirNombre(cliente);

        return cliente;
    }

    // ===== Fuente local: misma interfaz y misma respuesta que el servidor =====


    function crearFuenteApi() {
        const api = Vanabby.api;
        const ruta = "/clientes/gestion";

        function deApi(r) {
            const direcciones = r.direcciones ?? [];
            const d = direcciones.find(x => Number(x.es_principal) === 1)
                ?? direcciones[0] ?? {};

            return {
                ...nuevoCliente({
                    ...r,
                    ...d,
                    id: numeroId(r.cliente_id),
                    apPaterno: r.ap_paterno,
                    apMaterno: r.ap_materno,
                    creado: String(r.creado_en ?? "").slice(0, 10)
                }),
                direccion_id: d.direccion_id,
                alias: d.alias,
                es_principal: d.es_principal
            };
        }

        function aApi(c, anterior = {}) {
            return {
                nombre: c.nombre,
                ap_paterno: c.apPaterno || null,
                ap_materno: c.apMaterno || null,
                telefono: c.telefono || null,
                correo: c.correo || null,
                direccion_id: anterior.direccion_id
                    ? String(anterior.direccion_id) : null,
                alias: anterior.alias ?? null,
                calle: c.calle || null,
                numero: c.numero || null,
                colonia: c.colonia || null,
                ciudad: c.ciudad || null,
                estado_geo: c.estado_geo || null,
                cp: c.cp || null,
                es_principal: anterior.es_principal != null
                    ? String(anterior.es_principal) : null
            };
        }

        return {
            nombre: "servidor",

            async listar({ pagina, porPagina, q }) {
                const buscado = normalizar(q);
                const registros = await api.get(ruta);
                const lista = registros.map(deApi).filter(c =>
                    normalizar([
                        c.nombreCompleto,
                        c.telefono,
                        soloDigitos(c.telefono),
                        c.correo,
                        c.domicilio
                    ].join(" ")).includes(buscado)
                );

                return P.paginarLista(lista, { pagina, porPagina });
            },

            async crear(datos) {
                const r = await api.post(ruta, aApi(datos));
                return nuevoCliente({
                    ...datos,
                    id: numeroId(r.id)
                });
            },

            async actualizar(id, datos) {
                const anterior = clientePorId(id) ?? {};
                const cambios = { ...anterior, ...datos };

                await api.put(
                    `${ruta}/${Number(id)}`,
                    aApi(cambios, anterior)
                );

                return nuevoCliente({ ...cambios, id });
            },

            async desactivar(id) {
                await api.borrar(`${ruta}/${Number(id)}`);
            }
        };
    }

    // ===== Estado de la pantalla =====

    let fuente = null;                       // se elige al arrancar: servidor o datos del navegador
    let usaServidor = false;

    const estado = { pagina: 1, porPagina: P.INICIAL, q: "" };
    let ultimaRespuesta = null;
    let totalCartera = 0;
    let numeroPeticion = 0;
    let clienteSeleccionado = null;
    let ocupado = false;

    const clientePorId = (id) => ultimaRespuesta?.datos.find((c) => c.id === id) ?? null;

    // ===== Pintar la tabla, los indicadores y el paginador =====

    function pintarFila(fila, cliente) {
        fila.dataset.id = cliente.id;
        fila.dataset.nombre = cliente.nombreCompleto;
        fila.dataset.telefono = cliente.telefono;
        fila.dataset.domicilio = cliente.domicilio;

        fila.querySelector(".col-id").textContent = cliente.id;
        fila.querySelector(".col-nombre").textContent = cliente.nombreCompleto;
        fila.querySelector(".col-telefono").textContent = formatearTelefono(cliente.telefono);
        fila.querySelector(".col-domicilio").textContent = cliente.domicilio;

        fila.querySelector(".boton-editar").setAttribute("aria-label", `Editar ${cliente.nombreCompleto}`);
        fila.querySelector(".boton-desactivar").setAttribute("aria-label", `Desactivar ${cliente.nombreCompleto}`);
    }

    function pintarTabla(respuesta) {
        const filas = document.createDocumentFragment();

        respuesta.datos.forEach((cliente) => {
            const fila = plantillaFila.content.firstElementChild.cloneNode(true);

            pintarFila(fila, cliente);
            filas.appendChild(fila);
        });

        tablaClientes.replaceChildren(filas);
        $("sin-clientes").hidden = respuesta.total > 0;
    }

    function pintarResumen(respuesta) {
        $("contador-clientes").textContent = respuesta.total
            ? `Mostrando ${respuesta.desde}–${respuesta.hasta} de ${respuesta.total} clientes`
            : "Mostrando 0 de 0 clientes";

        if (!estado.q) totalCartera = respuesta.total;

        $("indicador-total").textContent = totalCartera;
        $("indicador-pagina").textContent = respuesta.pagina;
        $("indicador-paginas-texto").textContent = `de ${respuesta.paginas} ${respuesta.paginas === 1 ? "página" : "páginas"}`;
        $("indicador-por-pagina").textContent = respuesta.por_pagina;
    }

    function avisarError(error) {
        Vanabby.toast(error?.message || "No se pudo completar la operación.", "error");
    }

    /* Pide SOLO la página actual. Si llegan dos respuestas, gana la de la última petición. */
    async function cargarPagina() {
        const mia = ++numeroPeticion;
        let respuesta;

        try {
            respuesta = await fuente.listar({ ...estado });
        } catch (error) {
            if (mia !== numeroPeticion) return;

            return avisarError(error);
        }

        if (mia !== numeroPeticion) return;

        estado.pagina = respuesta.pagina;         // el servidor corrige páginas que ya no existen
        ultimaRespuesta = respuesta;

        pintarTabla(respuesta);
        pintarResumen(respuesta);
        P.pintarPaginador($("paginador-clientes"), respuesta, (n) => {
            estado.pagina = n;
            cargarPagina();
        });
    }

    // ===== Búsqueda y registros por página =====

    let temporizador = null;

    buscarCliente.addEventListener("input", () => {
        clearTimeout(temporizador);

        temporizador = setTimeout(() => {
            estado.q = buscarCliente.value.trim();
            estado.pagina = 1;
            cargarPagina();
        }, usaServidor ? 250 : 0);
    });

    selectorPorPagina.addEventListener("change", () => {
        estado.porPagina = P.porPaginaValido(selectorPorPagina.value);
        selectorPorPagina.value = String(estado.porPagina);
        estado.pagina = 1;
        cargarPagina();
    });

    // ===== Modales de edición y desactivación =====

    modalEditar.addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest(".fila-cliente");
        const cliente = fila ? clientePorId(fila.dataset.id) : null;

        if (!cliente) return;

        clienteSeleccionado = cliente;

        Vanabby.rellenarCampos({
            "editar-nombre": "nombre",
            "editar-apellido-paterno": "apPaterno",
            "editar-apellido-materno": "apMaterno",
            "editar-telefono": "telefono"
        }, cliente);
        $("editar-telefono").value = soloDigitos(cliente.telefono);

        Vanabby.rellenarTextos({ "editar-domicilio": "domicilio" }, cliente);

        $("editar-fecha").value = cliente.creado;
    });

    modalEliminar.addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest(".fila-cliente");
        const cliente = fila ? clientePorId(fila.dataset.id) : null;

        if (!cliente) return;

        clienteSeleccionado = cliente;

        Vanabby.rellenarTextos({
            "eliminar-nombre": "nombreCompleto",
            "eliminar-cliente": "nombreCompleto",
            "eliminar-id": "id",
            "eliminar-telefono": "telefono"
        }, cliente);
    });

    $("formulario-nuevo-cliente").addEventListener("reset", () => {
        setTimeout(() => {
            $("nuevo-fecha").value = Vanabby.fechaISO();
        }, 0);
    });

    // ===== Validación =====

    function validarDatos(datos, domicilioCompleto = false) {
        const { nombre, apPaterno, apMaterno, telefono, cp, numero, calle, colonia, ciudad, estado_geo, creado } = datos;
        if (!nombre) return "Escribe el nombre.";
        if (!apPaterno) return "Escribe el apellido paterno.";
        const textoValido = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/u;
        if (!textoValido.test(nombre) || !textoValido.test(apPaterno) || (apMaterno && !textoValido.test(apMaterno))) {
            return "Nombre y apellidos solo pueden contener letras y espacios.";
        }
        if (domicilioCompleto && !/^\d{10}$/.test(telefono)) return "El teléfono debe tener 10 dígitos.";
        if (!domicilioCompleto && !/^\d{10}$/.test(soloDigitos(telefono))) return "El teléfono debe tener 10 dígitos.";
        if (domicilioCompleto) {
            if (!creado) return "Selecciona la fecha de registro.";
            if (creado < Vanabby.fechaISO()) return "La fecha de registro no puede ser anterior a hoy.";
            if (!/^\d{5}$/.test(cp)) return "El código postal debe tener 5 dígitos.";
            if (!/^\d+$/.test(numero) || !Number.isSafeInteger(Number(numero)) || Number(numero) <= 0) {
                return "El número exterior debe ser un entero positivo.";
            }
            if (!calle || !colonia) return "Escribe la calle y la colonia.";
            if (!ciudad || !textoValido.test(ciudad)) return "Escribe una ciudad usando solo letras y espacios.";
            if (!estado_geo || !textoValido.test(estado_geo)) return "Escribe un estado usando solo letras y espacios.";
        }

        return "";
    }

    /* Evita dobles clics mientras el servidor responde. */
    async function conBloqueo(accion) {
        if (ocupado) return;

        ocupado = true;

        try {
            await accion();
        } catch (error) {
            avisarError(error);
        } finally {
            ocupado = false;
        }
    }

    // ===== Registrar cliente =====

    function leerNuevoCliente() {
        const valor = (id) => $(id).value.trim();

        return {
            nombre: valor("nuevo-nombre"),
            apPaterno: valor("nuevo-apellido-paterno"),
            apMaterno: valor("nuevo-apellido-materno"),
            telefono: valor("nuevo-telefono"),
            calle: valor("nuevo-calle"),
            numero: valor("nuevo-numero"),
            colonia: valor("nuevo-colonia"),
            ciudad: valor("nuevo-ciudad"),
            estado_geo: valor("nuevo-estado-geo"),
            cp: valor("nuevo-cp"),
            creado: valor("nuevo-fecha")
        };
    }

    async function guardarNuevoCliente(evento) {
        evento?.preventDefault();
        const datos = leerNuevoCliente();
        $("formulario-nuevo-cliente").querySelectorAll("input,select,textarea").forEach((control) => {
            control.dispatchEvent(new Event("blur"));
        });
        const error = validarDatos(datos, true);

        if (error) {
            Vanabby.toast(error, "error");
            return;
        }

        await conBloqueo(async () => {
        const creado = await fuente.crear(datos);

        $("formulario-nuevo-cliente").reset();
        Vanabby.cerrarModalBootstrap(modalNuevo);
        Vanabby.auditar("Registrar cliente", { registro: creado.nombreCompleto, antes: "—", despues: "Activo" });
        Vanabby.toast(`Cliente "${creado.nombreCompleto}" registrado.`, "ok");

        // Se muestra donde quedó: sin búsqueda y en la última página.
        buscarCliente.value = "";
        estado.q = "";
        estado.pagina = ULTIMA_PAGINA;

        await cargarPagina();
        });
    }

    $("guardar-cliente").addEventListener("click", guardarNuevoCliente);
    $("formulario-nuevo-cliente").addEventListener("submit", guardarNuevoCliente);

    // ===== Guardar cambios =====

    $("guardar-cambios-cliente").addEventListener("click", () => conBloqueo(async () => {
        if (!clienteSeleccionado) return;

        const valor = (id) => $(id).value.trim();
        const datos = {
            nombre: valor("editar-nombre"),
            apPaterno: valor("editar-apellido-paterno"),
            apMaterno: valor("editar-apellido-materno"),
            telefono: valor("editar-telefono"),
            correo: clienteSeleccionado.correo,
            creado: clienteSeleccionado.creado
        };

        const error = validarDatos(datos);

        if (error) return Vanabby.toast(error, "error");

        const cambios = {
            ...datos,
        };

        const fechaEditada = $("editar-fecha").value &&
            $("editar-fecha").value !== clienteSeleccionado.creado;
        if (fechaEditada) cambios.creado = $("editar-fecha").value;

        const actualizado = await fuente.actualizar(clienteSeleccionado.id, cambios, Boolean(fechaEditada));

        Vanabby.cerrarModalBootstrap(modalEditar);
        Vanabby.auditar("Editar cliente", { registro: actualizado.nombreCompleto, antes: "—", despues: "Datos actualizados" });
        Vanabby.toast(`Datos de "${actualizado.nombreCompleto}" actualizados.`, "ok");

        await cargarPagina();
    }));

    // ===== Desactivar cliente =====

    $("confirmar-eliminar-cliente").addEventListener("click", () => conBloqueo(async () => {
        if (!clienteSeleccionado) return;

        const { id, nombreCompleto } = clienteSeleccionado;

        await fuente.desactivar(id);

        clienteSeleccionado = null;

        Vanabby.auditar("Desactivar cliente", { registro: nombreCompleto, antes: "Activo", despues: "Desactivado", sensible: true, titulo: "Desactivación de un cliente" });
        Vanabby.toast(`Cliente "${nombreCompleto}" desactivado.`, "ok");

        await cargarPagina();
    }));

    // ===== Arranque =====


    async function iniciar() {
        fuente = crearFuenteApi();
        usaServidor = true;
        $("nuevo-fecha").readOnly = true;
        $("editar-fecha").readOnly = true;
        await cargarPagina();
    }

    Vanabby.bloquearEnvios();

    iniciar();

})();
