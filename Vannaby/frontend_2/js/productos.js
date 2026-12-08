/* ===== Productos =====
   Baja lógica: "Desactivar" NO borra el producto. Lo marca como inactivo (producto.activo = false en PostgreSQL),
   lo oculta del catálogo y conserva su historial; Administrador y Gerente pueden verlo y reactivarlo.
   Catálogo paginado con la misma regla que Clientes: 10, 30 o 100 tarjetas por página. */
(() => {
    "use strict";

    const { $, moneda, normalizar } = Vanabby;
    const P = Vanabby.paginacion;

    const puedeGestionar = ["Administrador", "Gerente"].includes(Vanabby.sesion.actual()?.rol);

    const listaProductos = $("lista-productos");

    const modalDetalle = $("modal-detalle-producto");
    const modalEditar = $("modal-editar-producto");
    const modalEliminar = $("modal-eliminar-producto");

    const COLOR_ESTADO_DEFECTO = "bg-secondary-subtle text-secondary-emphasis";

    const COLORES_ESTADO = {
        "Disponible": "bg-success-subtle text-success-emphasis",
        "Terminado": "bg-success-subtle text-success-emphasis",
        "En horno": "bg-warning-subtle text-warning-emphasis",
        "En proceso": "bg-danger-subtle text-danger-emphasis"
    };

    // La primera tarjeta sirve de plantilla para los productos nuevos.
    const plantillaTarjeta = listaProductos.querySelector(".producto")?.cloneNode(true) ?? null;
    const tarjetas = () => [...listaProductos.querySelectorAll(".producto")];

    // Flujo de producción de un producto y texto que muestra su tarjeta.
    const FLUJO_ESTADOS = ["En proceso", "En horno", "Terminado", "Disponible"];

    const NOTA_ESTADO = {
        "Disponible": "Listo en vitrina",
        "Terminado": "Listo para entrega",
        "En horno": "Producción activa",
        "En proceso": "Producción activa"
    };

    const LISTOS_PARA_ENVIO = ["Disponible", "Terminado"];

    let productoSeleccionado = listaProductos.querySelector(".producto");
    let urlVistaPrevia = null;

    // El modal puede abrirse desde una tarjeta o desde otro botón: se recuerda la última tarjeta.

    function obtenerProducto(evento) {
        const tarjeta = evento.relatedTarget?.closest(".producto");

        if (tarjeta) {
            productoSeleccionado = tarjeta;
        }

        return productoSeleccionado;
    }

    const fotoDe = (tarjeta) => tarjeta.querySelector(".foto-producto").src;

    // Detalle del producto seleccionado

    modalDetalle.addEventListener("show.bs.modal", (evento) => {
        const producto = obtenerProducto(evento);

        if (!producto) return;

        const datos = producto.dataset;
        $("detalle-nombre").dataset.productoId = datos.productoId;

        Vanabby.rellenarTextos({
            "detalle-etiqueta": "nombre",
            "detalle-nombre": "nombre",
            "detalle-estado": "estado",
            "detalle-formato": "formato",
            "detalle-conservacion": "conservacion",
            "detalle-preparacion": "preparacion",
            "detalle-stock": "stock"
        }, datos);

        $("detalle-precio-base").textContent = moneda(datos.precio);
        $("detalle-precio").textContent = moneda(datos.precio);

        const imagen = $("detalle-imagen");
        imagen.src = fotoDe(producto);
        imagen.alt = datos.nombre;

        $("detalle-estado").className =
            `badge ms-1 ${COLORES_ESTADO[datos.estado] ?? COLOR_ESTADO_DEFECTO}`;
    });

    // Resumen de precio de la ventana de edición

    function mostrarResumenPrecio(precio) {
        $("editar-resumen-base").textContent = moneda(precio);
        $("editar-resumen-total").textContent = moneda(precio);
    }

    // Mostrar los datos en el modal de edición

    modalEditar.addEventListener("show.bs.modal", (evento) => {
        const producto = obtenerProducto(evento);

        if (!producto) return;

        const datos = producto.dataset;

        $("editar-etiqueta").textContent = datos.nombre;

        Vanabby.rellenarCampos({
            "editar-nombre": "nombre",
            "editar-estado": "estado",
            "editar-precio": "precio",
            "editar-cantidad": "stock"
        }, datos);
        $("editar-categoria").value = datos.categoriaId || datos.categoria;

        $("editar-foto").value = "";
        $("editar-imagen").src = fotoDe(producto);

        mostrarResumenPrecio(datos.precio);
    });

    // Vista previa del precio durante la edición

    $("editar-precio").addEventListener("input", (evento) => {
        mostrarResumenPrecio(Math.max(0, Number(evento.target.value) || 0));
    });

    // Confirmación visual de eliminación

    modalEliminar.addEventListener("show.bs.modal", (evento) => {
        const producto = obtenerProducto(evento);

        if (producto) {
            $("eliminar-nombre").textContent = producto.dataset.nombre;
        }
    });

    // Controles de cantidad (respetan los atributos min y max del campo)

    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest(".boton-cantidad");

        if (!boton) return;

        const campo = $(boton.dataset.campo);
        const minimo = campo.min === "" ? 0 : Number(campo.min);
        const maximo = campo.max === "" ? Infinity : Number(campo.max);
        const cantidad = Number(campo.value) || 0;

        campo.value = Math.min(maximo, Math.max(minimo, cantidad + Number(boton.dataset.ajuste)));
    });

    // Vista previa de fotografía (URL temporal: más ligera que leer el archivo a base64)

    $("editar-foto").addEventListener("change", (evento) => {
        const archivo = evento.target.files[0];

        if (!archivo || !archivo.type.startsWith("image/")) return;

        if (urlVistaPrevia) URL.revokeObjectURL(urlVistaPrevia);

        urlVistaPrevia = URL.createObjectURL(archivo);
        $("editar-imagen").src = urlVistaPrevia;
    });

    // ===== Pintar y leer tarjetas =====

    function pintarTarjeta(tarjeta, producto) {
        Object.keys(tarjeta.dataset).forEach((clave) => delete tarjeta.dataset[clave]);
        Object.assign(tarjeta.dataset, producto);

        const insignia = tarjeta.querySelector(".card-header .badge");

        insignia.textContent = `● ${producto.estado}`;
        insignia.className = `badge ${COLORES_ESTADO[producto.estado] ?? COLOR_ESTADO_DEFECTO}`;
        tarjeta.querySelector(".card-header small").textContent = NOTA_ESTADO[producto.estado] ?? "";

        tarjeta.querySelector(".nombre-producto").textContent = producto.nombre;
        tarjeta.querySelector(".foto-producto").alt = producto.nombre;
        tarjeta.querySelector(".descripcion-producto").textContent = `${producto.categoria} · ${producto.formato}`;

        const valores = tarjeta.querySelectorAll("dl dd");

        valores[0].innerHTML = `${moneda(producto.precio)} <small>MXN</small>`;
        valores[1].textContent = `${producto.stock} u.`;

        const desactivar = tarjeta.querySelector("[data-bs-target='#modal-eliminar-producto']");

        desactivar?.setAttribute("aria-label", `Desactivar ${producto.nombre.toLowerCase()}`);

        aplicarEstadoActivo(tarjeta);
    }

    const estaActivo = (tarjeta) => tarjeta.dataset.activo === "true";

    function aplicarEstadoActivo(tarjeta) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn btn-outline-primary btn-sm";
        boton.textContent = "Editar producto";
        boton.addEventListener("click", () => {
            productoSeleccionado = tarjeta;
            bootstrap.Modal.getOrCreateInstance(modalEditar).show(boton);
        });
        tarjeta.querySelector(".card-footer").prepend(boton);

        if (!estaActivo(tarjeta) && puedeGestionar) {
            const reactivar = document.createElement("button");
            reactivar.type = "button";
            reactivar.className = "btn btn-outline-success btn-sm";
            reactivar.textContent = "Reactivar producto";

            reactivar.addEventListener("click", () =>
                ejecutarOperacion(async () => {
                    await Vanabby.api.post(
                        `/productos/${tarjeta.dataset.productoId}/reactivar`
                    );
                    await sincronizarConServidor();
                    Vanabby.toast("Producto reactivado correctamente.", "ok");
                })
            );

            tarjeta.querySelector(".card-footer").append(reactivar);

            tarjeta.querySelectorAll("[data-bs-target='#modal-eliminar-producto']")
                .forEach(b => { b.hidden = true; });
        }
        tarjeta.querySelectorAll("[data-accion]").forEach(boton => {
            boton.disabled = true;
        });
    }

    let errorCargaServidor = null;
    let promesaCargaServidor = Promise.resolve();
    let categoriasPorId = new Map();

    function llenarCategorias(selector, categorias, esFiltro = false) {
        const opciones = [];
        if (esFiltro) {
            const todas = document.createElement("option");
            todas.textContent = "Tipo: Todos";
            opciones.push(todas);
        }
        categorias.forEach((categoria) => {
            const opcion = document.createElement("option");
            opcion.value = esFiltro ? categoria.nombreCategoria : String(categoria.categoriaId);
            opcion.textContent = categoria.nombreCategoria;
            opciones.push(opcion);
        });
        selector.replaceChildren(...opciones);
    }

    function datosDeApi(fila) {
        return {
            productoId: String(fila.productoId),
            sku: fila.sku || "",
            nombre: fila.nombre,
            descripcion: fila.descripcion || "",
            precio: Number(fila.precio),
            stock: Number(fila.stockDisponible ?? 0),
            stockMinimo: Number(fila.stockMinimo ?? 0),
            tiempoPreparacionMin: fila.tiempoPreparacionMin ?? 1,
            categoriaId: String(fila.categoriaId),
            categoria: fila.nombreCategoria || "Sin categoria",
            estado: Number(fila.stockDisponible) > 0
                ? "Disponible" : "Sin stock",
            formato: "No registrado",
            conservacion: "No registrada",
            preparacion: `${fila.tiempoPreparacionMin ?? 0} minutos`,
            activo: fila.activo === true
        };
    }

    function crearTarjetaDesdeApi(fila) {
        const tarjeta = plantillaTarjeta.cloneNode(true);
        pintarTarjeta(tarjeta, datosDeApi(fila));

        tarjeta.querySelector(".foto-producto").src = fila.imagen
            ? new URL(fila.imagen, "http://127.0.0.1:8083").href
            : "../img/producto-nuevo.jpg";

        return tarjeta;
    }

    function categoriaSeleccionada(selector) {
        const opcion = selector.selectedOptions[0];
        const nombre = opcion?.textContent?.trim() || "";
        const id = Number(selector.value) || [...categoriasPorId.entries()].find(([, n]) => n === nombre)?.[0];
        return { nombre, id: id ? Number(id) : null };
    }

    async function sincronizarConServidor() {
        const categoriaAnterior = $("filtro-categoria").value;
        const categorias = await Vanabby.api.get("/catalogos/categorias");

        categoriasPorId = new Map(
            categorias.map(c => [
                String(c.categoriaId), c.nombreCategoria
            ])
        );

        llenarCategorias($("registrar-categoria"), categorias);
        llenarCategorias($("editar-categoria"), categorias);
        llenarCategorias($("filtro-categoria"), categorias, true);

        if ([...$("filtro-categoria").options].some(o => o.value === categoriaAnterior))
            $("filtro-categoria").value = categoriaAnterior;

        await aplicarFiltros();
    }

    async function validarProducto({ nombre, precio, stock }, tarjetaActual = null) {
        if (!nombre) return "Escribe el nombre del producto.";
        if (!Number.isFinite(precio) || precio <= 0) return "El precio debe ser mayor que 0.";
        if (!Number.isInteger(stock) || stock < 0) return "La cantidad debe ser un número entero igual o mayor que 0.";

        const productos = await Vanabby.api.get(
            puedeGestionar ? "/productos?inactivos=true" : "/productos"
        );

        const repetido = productos.find(producto =>
            String(producto.productoId) !== tarjetaActual?.dataset.productoId &&
            normalizar(producto.nombre) === normalizar(nombre));

        if (!repetido) return "";

        return repetido.activo
            ? "Ya existe un producto con ese nombre."
            : "Ya existe un producto con ese nombre y está desactivado: reactívalo en «Ver desactivados».";
    }

    function leerFormulario(prefijo) {
        return {
            nombre: $(`${prefijo}-nombre`).value.trim(),
            precio: Number($(`${prefijo}-precio`).value),
            stock: Number($(`${prefijo}-cantidad`).value)
        };
    }

    function datosJava(datos, categoria, anterior = {}) {
        return {
            sku: anterior.sku || `PRD-${Date.now()}`,
            nombre: datos.nombre,
            descripcion: anterior.descripcion || datos.nombre,
            categoriaId: categoria.id,
            precio: datos.precio,
            stockDisponible: datos.stock,
            stockMinimo: Number(anterior.stockMinimo ?? 0),
            tiempoPreparacionMin: Number(anterior.tiempoPreparacionMin ?? 1),
            imagenBase64: null
        };
    }

    async function ejecutarOperacion(operacion) {
        await promesaCargaServidor;

        if (errorCargaServidor) {
            return Vanabby.toast(errorCargaServidor.message, "error");
        }

        try {
            await operacion();
        } catch (error) {
            Vanabby.toast(error.message, "error");
        }
    }

    // REGISTRAR
    $("guardar-producto").addEventListener("click", () =>
        ejecutarOperacion(async () => {
            const datos = leerFormulario("registrar");
            const error = await validarProducto(datos);

            if (error) return Vanabby.toast(error, "error");

            const categoria = categoriaSeleccionada($("registrar-categoria"));

            await Vanabby.api.post(
                "/productos",
                datosJava(datos, categoria)
            );

            Vanabby.cerrarModalBootstrap($("modal-registrar-producto"));
            document.querySelectorAll("#modal-registrar-producto form")
                .forEach(f => f.reset());

            await sincronizarConServidor();
            Vanabby.toast("Producto registrado correctamente.", "ok");
        })
    );

    // ACTUALIZAR
    $("guardar-cambios-producto").addEventListener("click", () =>
        ejecutarOperacion(async () => {
            if (!productoSeleccionado) return;

            const anterior = productoSeleccionado.dataset;
            const datos = leerFormulario("editar");
            const error = await validarProducto(datos, productoSeleccionado);

            if (error) return Vanabby.toast(error, "error");

            const categoria = categoriaSeleccionada($("editar-categoria"));
            const cuerpo = datosJava(datos, categoria, anterior);

            const archivo = $("editar-foto").files[0];

            if (archivo) {
                cuerpo.imagenBase64 = await new Promise((resolve, reject) => {
                    const lector = new FileReader();
                    lector.onload = () => resolve(lector.result);
                    lector.onerror = reject;
                    lector.readAsDataURL(archivo);
                });
            }

            await Vanabby.api.put(
                `/productos/${anterior.productoId}`,
                cuerpo
            );

            Vanabby.cerrarModalBootstrap(modalEditar);
            await sincronizarConServidor();
            Vanabby.toast("Producto actualizado correctamente.", "ok");
        })
    );

    // ELIMINAR
    $("confirmar-eliminar-producto").addEventListener("click", () =>
        ejecutarOperacion(async () => {
            if (!productoSeleccionado) return;

            await Vanabby.api.borrar(
                `/productos/${productoSeleccionado.dataset.productoId}`
            );

            Vanabby.cerrarModalBootstrap(modalEliminar);
            await sincronizarConServidor();
            Vanabby.toast("Producto desactivado correctamente.", "ok");
        })
    );


    // Operaciones de producción todavía no conectadas.
    $("detalle-mandar-envio").disabled = true;
    $("detalle-actualizar-estado").disabled = true;
    $("editar-estado").disabled = true;
    $("registrar-produccion").disabled = true;
    $("registrar-cliente").disabled = true;

    // ===== Búsqueda, filtros y paginación =====

    const buscador = $("buscar-producto");
    const filtroEstado = $("filtro-estado");
    const filtroCategoria = $("filtro-categoria");
    const verInactivos = $("ver-inactivos");
    const selectorPorPagina = $("por-pagina-productos");

    const paginado = { pagina: 1, porPagina: P.INICIAL };

    // Las opciones "… Todos" son la primera de cada lista.
    const esTodos = (filtro) => filtro.selectedIndex === 0;

    /* Solo Administrador y Gerente pueden ver y reactivar los desactivados. */
    $("grupo-inactivos").hidden = !puedeGestionar;
    if (!puedeGestionar)
        $("grupo-inactivos").style.setProperty("display", "none", "important");

    const mostrandoInactivos = () => puedeGestionar && verInactivos.checked;

    /* Filtra el catálogo y muestra únicamente las tarjetas de la página actual. */
    let solicitudPagina = 0;

    async function aplicarFiltros() {
        const solicitud = ++solicitudPagina;

        const parametros = new URLSearchParams({
            pagina: paginado.pagina,
            por_pagina: paginado.porPagina,
            q: normalizar(buscador.value),
            estado: esTodos(filtroEstado) ? "" : filtroEstado.value,
            categoria: esTodos(filtroCategoria) ? "" : filtroCategoria.value,
            inactivos: String(puedeGestionar),
            mostrar_inactivos: String(mostrandoInactivos())
        });

        const pagina = await Vanabby.api.get(`/productos?${parametros}`);

        if (solicitud !== solicitudPagina) return;

        listaProductos.replaceChildren(
            ...pagina.datos.map(crearTarjetaDesdeApi)
        );

        paginado.pagina = pagina.pagina;
        productoSeleccionado = tarjetas()[0] ?? null;

        const desactivados = pagina.desactivados;
        const nota = desactivados && !mostrandoInactivos()
            ? ` · ${desactivados} desactivado${desactivados === 1 ? "" : "s"}` : "";

        $("contador-productos").textContent = pagina.total
            ? `Mostrando ${pagina.desde}–${pagina.hasta} de ${pagina.total} productos${nota}`
            : `Mostrando 0 de 0 productos${nota}`;

        mostrarSinResultados(pagina.total === 0);

        P.pintarPaginador($("paginador-productos"), pagina, numero => {
            paginado.pagina = numero;
            recargarPagina();
        });
    }

    function recargarPagina() {
        aplicarFiltros().catch(error =>
            Vanabby.toast(error.message, "error")
        );
    }

    function filtrarDesdeCero() {
        paginado.pagina = 1;
        recargarPagina();
    }

    function mostrarSinResultados(vacio) {
        let aviso = $("sin-productos");

        if (!aviso) {
            aviso = document.createElement("p");
            aviso.id = "sin-productos";
            aviso.className = "text-center text-secondary py-5 mb-0";
            aviso.textContent = "No se encontraron productos con esos filtros.";
            listaProductos.after(aviso);
        }

        aviso.hidden = !vacio;
    }

    buscador.addEventListener("input", filtrarDesdeCero);
    filtroEstado.addEventListener("change", filtrarDesdeCero);
    filtroCategoria.addEventListener("change", filtrarDesdeCero);
    verInactivos.addEventListener("change", filtrarDesdeCero);

    selectorPorPagina.addEventListener("change", () => {
        paginado.porPagina = P.porPaginaValido(selectorPorPagina.value);
        selectorPorPagina.value = String(paginado.porPagina);
        filtrarDesdeCero();
    });

    // "Limpiar" restablece los controles; el catálogo se vuelve a filtrar cuando el formulario ya se limpió.
    buscador.form?.addEventListener("reset", () => setTimeout(filtrarDesdeCero, 0));

    // Evitar envíos reales de formularios

    Vanabby.bloquearEnvios();

    // Imagen provisional si falta un archivo de la carpeta img

    Vanabby.activarImagenProvisional();

    listaProductos.replaceChildren();

    promesaCargaServidor = sincronizarConServidor().catch((error) => {
        errorCargaServidor = error;
        Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${error.message}`, "error");
    });
})();
