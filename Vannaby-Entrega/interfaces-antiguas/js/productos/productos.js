
(() => {
    "use strict";

    // Rutas de integración con el backend.
    const api = {
        productos: "/api/productos",
        categorias: "/api/categorias"
    };

    const archivos_modales = [
        "registrar-producto.html",
        "detalle-producto.html",
        "editar-producto.html",
        "eliminar-producto.html"
    ];

    const estados_produccion = [
        "En proceso",
        "En horno",
        "Terminado",
        "Disponible"
    ];

    const productos_por_pagina = 9;
    const formato_moneda = new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN"
    });

    const obtener = (id) => document.getElementById(id);

    let productos = [];
    let categorias = [];
    let pagina_actual = 1;
    let producto_seleccionado_id = null;
    let url_vista_previa = null;

    function normalizar(valor) {
        return String(valor ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function mostrar_texto(valor) {
        return valor === null || valor === undefined || valor === ""
            ? "No especificado"
            : String(valor);
    }

    function mostrar_moneda(valor) {
        return valor !== null &&
            valor !== undefined &&
            valor !== "" &&
            Number.isFinite(Number(valor))
            ? formato_moneda.format(Number(valor))
            : "Sin precio";
    }

    function informar_catalogo(mensaje) {
        const aviso = obtener("estado-productos");
        aviso.textContent = mensaje;
        aviso.hidden = false;
    }

    function mostrar_error_formulario(formulario, mensaje) {
        let aviso = formulario.querySelector(".mensaje-operacion");

        if (!aviso) {
            aviso = document.createElement("p");
            aviso.className = "mensaje-operacion";
            aviso.setAttribute("role", "alert");

            formulario.querySelector(".contenido-modal").append(aviso);
        }

        aviso.textContent = mensaje;
        aviso.hidden = false;
    }

    function limpiar_error_formulario(formulario) {
        const aviso = formulario.querySelector(".mensaje-operacion");

        if (aviso) {
            aviso.textContent = "";
            aviso.hidden = true;
        }
    }

    // Comunicación con el backend.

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

    // Carga de archivos HTML independientes.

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
                throw new Error(`No se encontró el modal en ${archivo}.`);
            }

            contenedor.append(modal);
        }
    }

    // Categorías y estados disponibles.

    function agregar_opciones(select, elementos, texto_inicial) {
        select.replaceChildren(new Option(texto_inicial, ""));

        for (const elemento of elementos) {
            const valor = typeof elemento === "string"
                ? elemento
                : elemento.id;

            const nombre = typeof elemento === "string"
                ? elemento
                : elemento.nombre;

            select.add(new Option(nombre, String(valor)));
        }
    }

    function preparar_estados() {
        agregar_opciones(
            obtener("filtro-estado"),
            estados_produccion,
            "Todos los estados"
        );

        agregar_opciones(
            obtener("editar-estado"),
            estados_produccion,
            "Selecciona un estado"
        );
    }

    async function cargar_categorias() {
        const datos = await solicitar_api(api.categorias);

        if (!Array.isArray(datos)) {
            throw new Error("El servidor devolvió categorías inválidas.");
        }

        categorias = datos;

        agregar_opciones(
            obtener("filtro-categoria"),
            categorias,
            "Todas las categorías"
        );

        agregar_opciones(
            obtener("registrar-categoria"),
            categorias,
            "Selecciona una categoría"
        );

        agregar_opciones(
            obtener("editar-categoria"),
            categorias,
            "Selecciona una categoría"
        );
    }

    function obtener_categoria_id(producto) {
        return String(
            producto.categoria_id ??
            producto.categoria?.id ??
            producto.categoria ??
            ""
        );
    }

    function obtener_categoria_nombre(producto) {
        if (producto.categoria_nombre) {
            return producto.categoria_nombre;
        }

        if (producto.categoria?.nombre) {
            return producto.categoria.nombre;
        }

        const id = obtener_categoria_id(producto);
        const categoria = categorias.find((item) =>
            String(item.id ?? item) === id
        );

        return categoria?.nombre ?? (
            typeof categoria === "string" ? categoria : "Sin categoría"
        );
    }

    function buscar_producto_seleccionado() {
        return productos.find((producto) =>
            String(producto.id) === String(producto_seleccionado_id)
        );
    }

    // Plantilla única del catálogo.

    function crear_tarjeta(producto) {
        const plantilla = obtener("plantilla-producto");
        const fragmento = plantilla.content.cloneNode(true);
        const tarjeta = fragmento.querySelector(".producto");

        tarjeta.dataset.id = String(producto.id);

        const estado = producto.estado ?? "";
        const etiqueta = tarjeta.querySelector(".estado-producto");

        etiqueta.textContent = mostrar_texto(estado);

        const clases_estado = {
            "Disponible": "estado-disponible",
            "Terminado": "estado-terminado",
            "En horno": "estado-horno",
            "En proceso": "estado-proceso"
        };

        if (clases_estado[estado]) {
            etiqueta.classList.add(clases_estado[estado]);
        }

        tarjeta.querySelector(".nota-producto").textContent =
            producto.nota_estado ?? "";

        tarjeta.querySelector(".nombre-producto").textContent =
            mostrar_texto(producto.nombre);

        tarjeta.querySelector(".descripcion-producto").textContent =
            producto.descripcion ?? obtener_categoria_nombre(producto);

        tarjeta.querySelector(".precio-producto").textContent =
            mostrar_moneda(producto.precio);

        tarjeta.querySelector(".stock-producto").textContent =
            producto.stock === null || producto.stock === undefined
                ? "Sin registrar"
                : `${producto.stock} u.`;

        const imagen = tarjeta.querySelector(".foto-producto");

        if (producto.imagen_url) {
            imagen.src = producto.imagen_url;
            imagen.alt = producto.nombre ?? "Producto";
        } else {
            imagen.style.display = "none";
        }

        return fragmento;
    }

    // Filtros y paginación.

    function filtrar_productos() {
        const busqueda = normalizar(obtener("buscar-producto").value);
        const estado = obtener("filtro-estado").value;
        const categoria = obtener("filtro-categoria").value;

        return productos.filter((producto) => {
            return normalizar(producto.nombre).includes(busqueda) &&
                (!estado || producto.estado === estado) &&
                (!categoria || obtener_categoria_id(producto) === categoria);
        });
    }

    function renderizar_productos() {
        const encontrados = filtrar_productos();
        const total_paginas = Math.max(
            1,
            Math.ceil(encontrados.length / productos_por_pagina)
        );

        pagina_actual = Math.min(pagina_actual, total_paginas);

        const inicio = (pagina_actual - 1) * productos_por_pagina;
        const visibles = encontrados.slice(
            inicio,
            inicio + productos_por_pagina
        );

        const lista = obtener("lista-productos");
        lista.replaceChildren();

        for (const producto of visibles) {
            lista.append(crear_tarjeta(producto));
        }

        const aviso = obtener("estado-productos");

        aviso.hidden = encontrados.length > 0;
        aviso.textContent = productos.length === 0
            ? "No hay productos registrados."
            : "No se encontraron productos con esos filtros.";

        obtener("contador-productos").textContent =
            `Mostrando ${visibles.length} de ${encontrados.length} productos`;

        obtener("pagina-actual").textContent = String(pagina_actual);

        obtener("pagina-anterior").disabled = pagina_actual <= 1;
        obtener("pagina-siguiente").disabled =
            pagina_actual >= total_paginas;
    }

    async function cargar_productos() {
        const datos = await solicitar_api(api.productos);

        if (!Array.isArray(datos)) {
            throw new Error("El servidor devolvió un catálogo inválido.");
        }

        productos = datos;
        renderizar_productos();
    }

    // Información del producto seleccionado.

    function asignar_texto(id, valor) {
        obtener(id).textContent = mostrar_texto(valor);
    }

    function mostrar_imagen(elemento, producto) {
        if (producto.imagen_url) {
            elemento.src = producto.imagen_url;
            elemento.alt = producto.nombre ?? "Producto";
            elemento.style.removeProperty("display");
        } else {
            elemento.removeAttribute("src");
            elemento.style.display = "none";
        }
    }

    function preparar_detalle(producto) {
        asignar_texto("detalle-nombre", producto.nombre);
        asignar_texto("detalle-categoria", obtener_categoria_nombre(producto));
        asignar_texto("detalle-estado", producto.estado);
        asignar_texto("detalle-formato", producto.formato);
        asignar_texto("detalle-conservacion", producto.conservacion);
        asignar_texto("detalle-caducidad", producto.caducidad);
        asignar_texto("detalle-preparacion", producto.preparacion);
        asignar_texto("detalle-stock", producto.stock);

        asignar_texto(
            "detalle-precio-base",
            mostrar_moneda(producto.precio_base ?? producto.precio)
        );

        asignar_texto(
            "detalle-precio",
            mostrar_moneda(producto.precio)
        );

        mostrar_imagen(obtener("detalle-imagen"), producto);

        const lista = obtener("detalle-ingredientes");
        lista.replaceChildren();

        if (Array.isArray(producto.ingredientes)) {
            for (const ingrediente of producto.ingredientes) {
                const elemento = document.createElement("li");

                elemento.textContent = typeof ingrediente === "string"
                    ? ingrediente
                    : [
                        ingrediente.nombre,
                        ingrediente.cantidad,
                        ingrediente.unidad
                    ].filter((valor) => valor !== undefined &&
                        valor !== null).join(" ");

                lista.append(elemento);
            }
        }

        asignar_texto(
            "detalle-alergenos",
            Array.isArray(producto.alergenos)
                ? producto.alergenos.join(", ")
                : producto.alergenos
        );
    }

    function preparar_edicion(producto) {
        const formulario = obtener("formulario-editar-producto");
        formulario.reset();
        limpiar_error_formulario(formulario);

        obtener("editar-id").value = producto.id;
        obtener("editar-nombre").value = producto.nombre ?? "";
        obtener("editar-categoria").value = obtener_categoria_id(producto);
        obtener("editar-estado").value = producto.estado ?? "";
        obtener("editar-precio").value = producto.precio ?? "";
        obtener("editar-cantidad").value = producto.stock ?? "";

        obtener("editar-produccion").checked =
            producto.requiere_produccion === true;

        mostrar_imagen(obtener("editar-imagen"), producto);
    }

    function preparar_eliminacion(producto) {
        asignar_texto("eliminar-nombre", producto.nombre);

        const mensaje = obtener("mensaje-eliminacion");
        mensaje.hidden = true;
        mensaje.textContent = "";
    }

    // Apertura y cierre de ventanas modales.

    function abrir_modal(nombre) {
        const modal = obtener(nombre);

        if (!modal) {
            informar_catalogo(`No se encontró la ventana ${nombre}.`);
            return;
        }

        const producto = buscar_producto_seleccionado();

        if (nombre !== "registrar-producto" && !producto) {
            informar_catalogo("Selecciona un producto válido.");
            return;
        }

        if (nombre === "registrar-producto") {
            const formulario = obtener("formulario-registrar-producto");
            formulario.reset();
            limpiar_error_formulario(formulario);
        }

        if (nombre === "detalle-producto") {
            preparar_detalle(producto);
        }

        if (nombre === "editar-producto") {
            preparar_edicion(producto);
        }

        if (nombre === "eliminar-producto") {
            preparar_eliminacion(producto);
        }

        const modal_abierto = document.querySelector("dialog[open]");

        if (modal_abierto) {
            modal_abierto.close();
        }

        modal.showModal();
    }

    // Acciones de botones.

    document.addEventListener("click", (evento) => {
        const cerrar = evento.target.closest("[data-cerrar-modal]");

        if (cerrar) {
            obtener(cerrar.dataset.cerrarModal)?.close();
            return;
        }

        const boton = evento.target.closest("button");

        if (!boton) return;

        const tarjeta = boton.closest(".producto");

        if (tarjeta) {
            producto_seleccionado_id = tarjeta.dataset.id;
        }

        if (boton.dataset.modal) {
            abrir_modal(boton.dataset.modal);
            return;
        }

        const accion = boton.dataset.accion;

        if (!accion) return;

        if (accion === "detalle") {
            abrir_modal("detalle-producto");
        }

        if (accion === "eliminar") {
            abrir_modal("eliminar-producto");
        }

        if (accion === "estado") {
            abrir_modal("editar-producto");
        }

        if (accion === "envio") {
            informar_catalogo(
                "El envío requiere su integración con el módulo de pedidos y envíos."
            );
        }
    });

    // Registro y actualización: únicamente mediante el servidor.

    document.addEventListener("submit", async (evento) => {
        const formulario = evento.target;

        if (![
            "formulario-registrar-producto",
            "formulario-editar-producto"
        ].includes(formulario.id)) {
            return;
        }

        evento.preventDefault();
        limpiar_error_formulario(formulario);

        const es_edicion = formulario.id === "formulario-editar-producto";
        const identificador = obtener("editar-id")?.value;

        const ruta = es_edicion
            ? `${api.productos}/${encodeURIComponent(identificador)}`
            : api.productos;

        const boton = formulario.querySelector('[type="submit"]');
        boton.disabled = true;

        try {
            await solicitar_api(ruta, {
                method: es_edicion ? "PUT" : "POST",
                body: new FormData(formulario)
            });

            formulario.closest("dialog").close();

            pagina_actual = 1;
            await cargar_productos();
        } catch (error) {
            mostrar_error_formulario(formulario, error.message);
        } finally {
            boton.disabled = false;
        }
    });

    // Eliminación: esperar confirmación del backend.

    document.addEventListener("click", async (evento) => {
        if (evento.target.closest("#confirmar-eliminar-producto") === null) {
            return;
        }

        const producto = buscar_producto_seleccionado();
        if (!producto) return;

        const boton = obtener("confirmar-eliminar-producto");
        const mensaje = obtener("mensaje-eliminacion");

        boton.disabled = true;

        try {
            await solicitar_api(
                `${api.productos}/${encodeURIComponent(producto.id)}`,
                { method: "DELETE" }
            );

            obtener("eliminar-producto").close();
            producto_seleccionado_id = null;

            await cargar_productos();
        } catch (error) {
            mensaje.textContent = error.message;
            mensaje.hidden = false;
        } finally {
            boton.disabled = false;
        }
    });

    // Vista previa de fotografías.

    document.addEventListener("change", (evento) => {
        if (evento.target.id !== "editar-foto") return;

        const archivo = evento.target.files[0];
        if (!archivo) return;

        const tipos_permitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!tipos_permitidos.includes(archivo.type)) {
            mostrar_error_formulario(
                obtener("formulario-editar-producto"),
                "Selecciona una imagen JPG, PNG o WebP."
            );
            evento.target.value = "";
            return;
        }

        if (archivo.size > 5 * 1024 * 1024) {
            mostrar_error_formulario(
                obtener("formulario-editar-producto"),
                "La imagen no debe superar los 5 MB."
            );
            evento.target.value = "";
            return;
        }

        if (url_vista_previa) {
            URL.revokeObjectURL(url_vista_previa);
        }

        url_vista_previa = URL.createObjectURL(archivo);

        const imagen = obtener("editar-imagen");
        imagen.src = url_vista_previa;
        imagen.style.removeProperty("display");
    });

    document.addEventListener("close", (evento) => {
        if (evento.target.id !== "editar-producto") return;

        if (url_vista_previa) {
            URL.revokeObjectURL(url_vista_previa);
            url_vista_previa = null;
        }
    }, true);

    // Controles de búsqueda y paginación.

    obtener("buscar-producto").addEventListener("input", () => {
        pagina_actual = 1;
        renderizar_productos();
    });

    obtener("filtro-estado").addEventListener("change", () => {
        pagina_actual = 1;
        renderizar_productos();
    });

    obtener("filtro-categoria").addEventListener("change", () => {
        pagina_actual = 1;
        renderizar_productos();
    });

    obtener("formulario-filtros").addEventListener("reset", () => {
        queueMicrotask(() => {
            pagina_actual = 1;
            renderizar_productos();
        });
    });

    obtener("pagina-anterior").addEventListener("click", () => {
        if (pagina_actual <= 1) return;

        pagina_actual--;
        renderizar_productos();
    });

    obtener("pagina-siguiente").addEventListener("click", () => {
        const total = Math.ceil(
            filtrar_productos().length / productos_por_pagina
        );

        if (pagina_actual >= total) return;

        pagina_actual++;
        renderizar_productos();
    });

    // Inicialización.

    async function iniciar() {

        try {
            await cargar_modales();
            preparar_estados();
        } catch (error) {
            informar_catalogo(error.message);
            return;
        }

        try {
            await cargar_categorias();
            await cargar_productos();
        } catch (error) {
            informar_catalogo(
                `No se pudo consultar el backend: ${error.message}`
            );
        }
    }

    iniciar();
})();
