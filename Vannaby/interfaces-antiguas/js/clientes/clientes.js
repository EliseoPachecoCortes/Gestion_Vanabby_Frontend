
(() => {
    "use strict";

    const obtener = (id) => document.getElementById(id);

    // Rutas provisionales para integrar el backend.
    const api = {
        clientes: "/api/clientes"
    };

    const archivos_modales = [
        "registrar-cliente.html",
        "editar-cliente.html",
        "eliminar-cliente.html"
    ];

    const clientes_por_pagina = 10;
    const limite_pdf = 5 * 1024 * 1024;

    let clientes = [];
    let pagina_actual = 1;
    let filtro_actual = "todos";
    let cliente_seleccionado_id = null;

    function normalizar(valor) {
        return String(valor ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function texto(valor, alternativa = "No registrado") {
        return valor === null || valor === undefined || valor === ""
            ? alternativa
            : String(valor);
    }

    function nombre_cliente(cliente) {
        if (cliente.tipo === "pm") {
            return texto(cliente.razon_social ?? cliente.nombre);
        }

        const nombre = [
            cliente.nombre,
            cliente.apellido_paterno,
            cliente.apellido_materno
        ].filter(Boolean).join(" ");

        return nombre || texto(cliente.nombre_completo);
    }

    function nombre_archivo(cliente) {
        return texto(cliente.archivo_nombre, "Sin comprobante PDF");
    }

    function cliente_seleccionado() {
        return clientes.find((cliente) =>
            String(cliente.id) === String(cliente_seleccionado_id)
        );
    }

    function mostrar_mensaje(id, mensaje) {
        const elemento = obtener(id);
        elemento.textContent = mensaje;
        elemento.hidden = !mensaje;
    }

    // Comunicación con Java.

    async function solicitar_api(ruta, opciones = {}) {
        const respuesta = await fetch(ruta, {
            credentials: "same-origin",
            ...opciones
        });

        const tipo = respuesta.headers.get("content-type") ?? "";

        const datos = tipo.includes("application/json")
            ? await respuesta.json()
            : null;

        if (!respuesta.ok) {
            throw new Error(
                datos?.mensaje ??
                `El servidor respondió con el código ${respuesta.status}.`
            );
        }

        return datos;
    }

    // Modales independientes.

    async function cargar_modales() {
        const contenedor = obtener("contenedor-modales");

        for (const archivo of archivos_modales) {
            const ruta = new URL(`modales/${archivo}`, document.baseURI);
            const respuesta = await fetch(ruta);

            if (!respuesta.ok) {
                throw new Error(`No se pudo cargar ${archivo}.`);
            }

            const contenido = await respuesta.text();
            const documento = new DOMParser().parseFromString(
                contenido,
                "text/html"
            );

            const modal = documento.querySelector("dialog");

            if (!modal) {
                throw new Error(`El archivo ${archivo} no contiene un modal.`);
            }

            contenedor.append(modal);
        }
    }

    function alternar_tipo_persona(prefijo, tipo) {
        const fisica = obtener(`${prefijo}-campos-pf`);
        const moral = obtener(`${prefijo}-campos-pm`);

        fisica.hidden = tipo !== "pf";
        fisica.disabled = tipo !== "pf";

        moral.hidden = tipo !== "pm";
        moral.disabled = tipo !== "pm";
    }

    function preparar_registro() {
        const formulario = obtener("formulario-registrar-cliente");

        formulario.reset();
        alternar_tipo_persona("registrar", "pf");

        obtener("registrar-nombre-archivo").textContent =
            "Ningún archivo seleccionado";

        mostrar_mensaje("mensaje-registrar-cliente", "");
    }

    function preparar_edicion(cliente) {
        const formulario = obtener("formulario-editar-cliente");

        formulario.reset();

        alternar_tipo_persona("editar", cliente.tipo);

        obtener("editar-id").value = cliente.id;
        obtener("editar-tipo").value = cliente.tipo;

        obtener("editar-identificador").textContent = cliente.id;

        obtener("editar-tipo-descripcion").textContent =
            cliente.tipo === "pm" ? "Persona moral" : "Persona física";

        const fecha = obtener("editar-fecha-registro");
        fecha.textContent = texto(cliente.fecha_registro);
        fecha.dateTime = cliente.fecha_registro ?? "";

        obtener("editar-nombre").value = cliente.nombre ?? "";
        obtener("editar-apellido-paterno").value =
            cliente.apellido_paterno ?? "";
        obtener("editar-apellido-materno").value =
            cliente.apellido_materno ?? "";
        obtener("editar-nombre-comercial").value =
            cliente.nombre_comercial ?? "";

        obtener("editar-razon-social").value =
            cliente.razon_social ?? "";

        obtener("editar-rfc").value = cliente.rfc ?? "";

        obtener("editar-telefono").value =
            String(cliente.telefono ?? "").replace(/\D/g, "");

        obtener("editar-domicilio").textContent =
            texto(cliente.domicilio);

        obtener("editar-archivo-actual").textContent =
            nombre_archivo(cliente);

        obtener("editar-nombre-archivo").textContent =
            "Ningún archivo seleccionado";

        const enlace = obtener("editar-enlace-pdf");
        enlace.hidden = true;
        enlace.removeAttribute("href");

        if (cliente.archivo_url) {
            const url = new URL(cliente.archivo_url, document.baseURI);

            if (url.origin === window.location.origin) {
                enlace.href = url.href;
                enlace.hidden = false;
            }
        }

        mostrar_mensaje("mensaje-editar-cliente", "");
    }

    function preparar_eliminacion(cliente) {
        obtener("eliminar-nombre").textContent = nombre_cliente(cliente);
        obtener("eliminar-id").textContent = cliente.id;
        obtener("eliminar-tipo").textContent =
            cliente.tipo === "pm" ? "Persona moral" : "Persona física";
        obtener("eliminar-rfc").textContent = texto(cliente.rfc);
        obtener("eliminar-telefono").textContent = texto(cliente.telefono);
        obtener("eliminar-archivo").textContent = nombre_archivo(cliente);

        mostrar_mensaje("mensaje-eliminar-cliente", "");
    }

    function abrir_modal(nombre) {
        const modal = obtener(nombre);

        if (!modal) {
            mostrar_mensaje(
                "estado-clientes",
                `No se encontró la ventana ${nombre}.`
            );
            return;
        }

        if (nombre === "registrar-cliente") {
            preparar_registro();
        } else {
            const cliente = cliente_seleccionado();

            if (!cliente) return;

            if (nombre === "editar-cliente") {
                preparar_edicion(cliente);
            }

            if (nombre === "eliminar-cliente") {
                preparar_eliminacion(cliente);
            }
        }

        const abierto = document.querySelector("dialog[open]");

        if (abierto) {
            abierto.close();
        }

        modal.showModal();
    }

    // Tabla y filtros.

    function clientes_activos() {
        return clientes.filter((cliente) => cliente.activo !== false);
    }

    function actualizar_indicadores() {
        const activos = clientes_activos();

        const fisicas = activos.filter((cliente) =>
            cliente.tipo === "pf"
        ).length;

        const morales = activos.filter((cliente) =>
            cliente.tipo === "pm"
        ).length;

        obtener("total-clientes").textContent = activos.length;
        obtener("total-personas-fisicas").textContent = fisicas;
        obtener("total-personas-morales").textContent = morales;

        obtener("conteo-todos").textContent = activos.length;
        obtener("conteo-fisicas").textContent = fisicas;
        obtener("conteo-morales").textContent = morales;
    }

    function filtrar_clientes() {
        const busqueda = normalizar(obtener("buscar-cliente").value);

        return clientes_activos().filter((cliente) => {
            const coincide_tipo = filtro_actual === "todos" ||
                cliente.tipo === filtro_actual;

            const contenido = normalizar([
                nombre_cliente(cliente),
                cliente.rfc,
                cliente.telefono,
                cliente.domicilio
            ].join(" "));

            return coincide_tipo && contenido.includes(busqueda);
        });
    }

    function crear_fila(cliente) {
        const plantilla = obtener("plantilla-cliente");
        const fragmento = plantilla.content.cloneNode(true);
        const fila = fragmento.querySelector(".fila-cliente");

        fila.dataset.id = String(cliente.id);

        fila.querySelector(".celda-id").textContent = cliente.id;

        const etiqueta = fila.querySelector(".etiqueta-tipo");

        etiqueta.textContent =
            cliente.tipo === "pm" ? "Persona moral" : "Persona física";

        etiqueta.classList.add(
            cliente.tipo === "pm" ? "etiqueta-moral" : "etiqueta-fisica"
        );

        fila.querySelector(".celda-nombre").textContent =
            nombre_cliente(cliente);

        fila.querySelector(".celda-rfc").textContent =
            texto(cliente.rfc);

        fila.querySelector(".celda-telefono").textContent =
            texto(cliente.telefono);

        fila.querySelector(".domicilio-cliente").textContent =
            texto(cliente.domicilio);

        fila.querySelector(".archivo-cliente").textContent =
            nombre_archivo(cliente);

        const nombre = nombre_cliente(cliente);

        fila.querySelector(".boton-editar").setAttribute(
            "aria-label",
            `Editar ${nombre}`
        );

        fila.querySelector(".boton-eliminar").setAttribute(
            "aria-label",
            `Desactivar ${nombre}`
        );

        return fragmento;
    }

    function renderizar_clientes() {
        actualizar_indicadores();

        const encontrados = filtrar_clientes();
        const total_paginas = Math.max(
            1,
            Math.ceil(encontrados.length / clientes_por_pagina)
        );

        pagina_actual = Math.min(pagina_actual, total_paginas);

        const inicio = (pagina_actual - 1) * clientes_por_pagina;
        const visibles = encontrados.slice(
            inicio,
            inicio + clientes_por_pagina
        );

        const tabla = obtener("tabla-clientes");
        tabla.replaceChildren();

        for (const cliente of visibles) {
            tabla.append(crear_fila(cliente));
        }

        obtener("contador-clientes").textContent =
            `Mostrando ${visibles.length} de ${encontrados.length} clientes`;

        const estado = obtener("estado-clientes");

        estado.hidden = encontrados.length > 0;
        estado.textContent = clientes_activos().length === 0
            ? "No hay clientes registrados."
            : "No se encontraron clientes con esos filtros.";

        obtener("pagina-actual").textContent = pagina_actual;

        obtener("pagina-anterior").disabled = pagina_actual <= 1;
        obtener("pagina-siguiente").disabled =
            pagina_actual >= total_paginas;
    }

    async function cargar_clientes() {
        const datos = await solicitar_api(api.clientes);

        if (!Array.isArray(datos)) {
            throw new Error("El servidor devolvió datos de clientes inválidos.");
        }

        clientes = datos;
        renderizar_clientes();
    }

    // Archivos PDF.

    function actualizar_archivo(entrada, destino) {
        const archivo = entrada.files[0];

        obtener(destino).textContent =
            archivo?.name ?? "Ningún archivo seleccionado";
    }

    function validar_pdf(formulario) {
        const archivo = formulario.querySelector(
            'input[type="file"]'
        ).files[0];

        if (!archivo) return;

        if (
            archivo.type !== "application/pdf" ||
            !archivo.name.toLowerCase().endsWith(".pdf")
        ) {
            throw new Error("El comprobante debe ser un archivo PDF.");
        }

        if (archivo.size > limite_pdf) {
            throw new Error("El PDF no debe superar los 5 MB.");
        }
    }

    function validar_rfc(formulario) {
        const tipo = formulario.id === "formulario-registrar-cliente"
            ? formulario.querySelector('input[name="tipo"]:checked').value
            : obtener("editar-tipo").value;

        const campo = formulario.querySelector('input[name="rfc"]');
        campo.value = campo.value.trim().toUpperCase();

        const largo = tipo === "pm" ? 12 : 13;

        if (campo.value.length !== largo) {
            campo.setCustomValidity(
                `El RFC debe tener ${largo} caracteres.`
            );

            campo.reportValidity();
            return false;
        }

        campo.setCustomValidity("");
        return true;
    }

    // Registro y edición.

    async function guardar_cliente(formulario) {
        const es_edicion =
            formulario.id === "formulario-editar-cliente";

        const mensaje_id = es_edicion
            ? "mensaje-editar-cliente"
            : "mensaje-registrar-cliente";

        mostrar_mensaje(mensaje_id, "");

        if (!validar_rfc(formulario)) return;

        const boton = formulario.querySelector('[type="submit"]');

        try {
            validar_pdf(formulario);

            const ruta = es_edicion
                ? `${api.clientes}/${encodeURIComponent(obtener("editar-id").value)}`
                : api.clientes;

            boton.disabled = true;

            await solicitar_api(ruta, {
                method: es_edicion ? "PUT" : "POST",
                body: new FormData(formulario)
            });

            formulario.closest("dialog").close();

            pagina_actual = 1;
            await cargar_clientes();
        } catch (error) {
            mostrar_mensaje(mensaje_id, error.message);
        } finally {
            boton.disabled = false;
        }
    }

    // Desactivación.

    async function desactivar_cliente() {
        const cliente = cliente_seleccionado();

        if (!cliente) return;

        const boton = obtener("confirmar-eliminar-cliente");
        boton.disabled = true;

        try {
            await solicitar_api(
                `${api.clientes}/${encodeURIComponent(cliente.id)}/desactivar`,
                { method: "PATCH" }
            );

            obtener("eliminar-cliente").close();
            cliente_seleccionado_id = null;

            await cargar_clientes();
        } catch (error) {
            mostrar_mensaje("mensaje-eliminar-cliente", error.message);
        } finally {
            boton.disabled = false;
        }
    }

    // Eventos.

    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("button");

        if (!boton) return;

        if (boton.dataset.cerrarModal) {
            obtener(boton.dataset.cerrarModal)?.close();
            return;
        }

        if (boton.dataset.modal) {
            abrir_modal(boton.dataset.modal);
            return;
        }

        const fila = boton.closest(".fila-cliente");

        if (fila && boton.dataset.accion) {
            cliente_seleccionado_id = fila.dataset.id;

            if (boton.dataset.accion === "editar") {
                abrir_modal("editar-cliente");
            }

            if (boton.dataset.accion === "eliminar") {
                abrir_modal("eliminar-cliente");
            }
        }

        if (boton.id === "confirmar-eliminar-cliente") {
            desactivar_cliente();
        }
    });

    document.addEventListener("change", (evento) => {
        const entrada = evento.target;

        if (entrada.name === "tipo" && entrada.checked) {
            alternar_tipo_persona("registrar", entrada.value);
        }

        if (entrada.id === "registrar-pdf") {
            actualizar_archivo(entrada, "registrar-nombre-archivo");
        }

        if (entrada.id === "editar-pdf") {
            actualizar_archivo(entrada, "editar-nombre-archivo");
        }

        if (entrada.name === "rfc") {
            entrada.setCustomValidity("");
        }
    });

    document.addEventListener("submit", (evento) => {
        if (![
            "formulario-registrar-cliente",
            "formulario-editar-cliente"
        ].includes(evento.target.id)) {
            return;
        }

        evento.preventDefault();
        guardar_cliente(evento.target);
    });

    obtener("buscar-cliente").addEventListener("input", () => {
        pagina_actual = 1;
        renderizar_clientes();
    });

    document.querySelectorAll(".boton-filtro").forEach((boton) => {
        boton.addEventListener("click", () => {
            filtro_actual = boton.dataset.filtro;
            pagina_actual = 1;

            document.querySelectorAll(".boton-filtro").forEach((opcion) => {
                const activo = opcion === boton;

                opcion.classList.toggle("activo", activo);
                opcion.setAttribute("aria-pressed", String(activo));
            });

            renderizar_clientes();
        });
    });

    obtener("pagina-anterior").addEventListener("click", () => {
        if (pagina_actual <= 1) return;

        pagina_actual--;
        renderizar_clientes();
    });

    obtener("pagina-siguiente").addEventListener("click", () => {
        const total = Math.ceil(
            filtrar_clientes().length / clientes_por_pagina
        );

        if (pagina_actual >= total) return;

        pagina_actual++;
        renderizar_clientes();
    });

    // Inicialización.

    async function iniciar() {
        try {
            await cargar_modales();
        } catch (error) {
            mostrar_mensaje("estado-clientes", error.message);
            return;
        }

        try {
            await cargar_clientes();
        } catch (error) {
            mostrar_mensaje(
                "estado-clientes",
                `No se pudo consultar el backend: ${error.message}`
            );
        }
    }

    iniciar();
})();
