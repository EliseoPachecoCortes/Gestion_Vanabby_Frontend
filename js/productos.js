/* ===== Productos =====
   Baja lógica: "Desactivar" NO borra el producto. Lo marca como inactivo (producto.activo = false en PostgreSQL),
   lo oculta del catálogo y conserva su historial; Administrador y Gerente pueden verlo y reactivarlo.
   Catálogo paginado con la misma regla que Clientes: 10, 30 o 100 tarjetas por página. */
(() => {
    "use strict";

    const { $, moneda, normalizar } = Vanabby;
    const P = Vanabby.paginacion;

    const CLAVE_INACTIVOS = "productosInactivos";
    const ROLES_GESTION = ["Administrador", "Gerente"];          // mismos roles que exige el servidor (ADMIN, GERENTE)
    const puedeGestionar = ROLES_GESTION.includes(Vanabby.sesion.actual()?.rol);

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

    // ===== Baja lógica: activo / desactivado =====

    const estaActivo = (tarjeta) => tarjeta.dataset.activo !== "false";

    /* Muestra u oculta lo que corresponde a una tarjeta activa o desactivada. */
    function aplicarEstadoActivo(tarjeta) {
        const activo = estaActivo(tarjeta);
        const pie = tarjeta.querySelector(".card-footer");

        let reactivar = pie.querySelector("[data-accion='reactivar']");

        if (!reactivar) {
            reactivar = document.createElement("button");
            reactivar.type = "button";
            reactivar.className = "btn btn-outline-success btn-sm flex-fill";
            reactivar.dataset.accion = "reactivar";
            reactivar.innerHTML = '<i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i> Reactivar';
            pie.appendChild(reactivar);
        }

        tarjeta.classList.toggle("producto-inactivo", !activo);
        reactivar.hidden = activo || !puedeGestionar;
        reactivar.setAttribute("aria-label", `Reactivar ${tarjeta.dataset.nombre.toLowerCase()}`);

        pie.querySelectorAll(":scope > button").forEach((boton) => {
            if (boton === reactivar) return;

            const esBaja = boton.matches("[data-bs-target='#modal-eliminar-producto']");

            boton.hidden = !activo || (esBaja && !puedeGestionar);
        });

        if (!activo) {
            const insignia = tarjeta.querySelector(".card-header .badge");

            insignia.textContent = "● Desactivado";
            insignia.className = "badge bg-secondary-subtle text-secondary-emphasis";
            tarjeta.querySelector(".card-header small").textContent = "Fuera del catálogo";
        }
    }

    // Productos dados de baja que se recuerdan entre visitas (por nombre, que es único).
    const nombresInactivos = () => new Set(Vanabby.cargar(CLAVE_INACTIVOS, [], Array.isArray));

    function guardarInactivos() {
        Vanabby.guardar(CLAVE_INACTIVOS,
            tarjetas().filter((t) => !estaActivo(t)).map((t) => normalizar(t.dataset.nombre)));
    }

    function marcarActivo(tarjeta, activo) {
        tarjeta.dataset.activo = String(activo);
        pintarTarjeta(tarjeta, { ...tarjeta.dataset });
    }

    // Servidor (PostgreSQL): si hay conexión y sesión, la baja y la reactivación también se guardan allá.
    let servidor = false;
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
            opcion.value = esFiltro ? categoria.nombre_categoria : String(categoria.categoria_id);
            opcion.textContent = categoria.nombre_categoria;
            opciones.push(opcion);
        });
        selector.replaceChildren(...opciones);
    }

    function datosDeApi(fila) {
        const categoriaId = fila.categoria_id == null ? "" : String(fila.categoria_id);
        return {
            productoId: String(fila.producto_id), sku: fila.sku || "", nombre: fila.nombre,
            descripcion: fila.descripcion || "", precio: Number(fila.precio) || 0,
            stock: Number(fila.stock_disponible) || 0, categoriaId,
            categoria: fila.nombre_categoria || categoriasPorId.get(categoriaId) || "Sin categoria",
            estado: "Disponible", formato: "Venta general (vitrina)",
            conservacion: "Por definir", preparacion: "Por definir", activo: fila.activo !== false
        };
    }

    function crearTarjetaDesdeApi(fila) {
        const tarjeta = plantillaTarjeta.cloneNode(true);
        const datos = datosDeApi(fila);
        pintarTarjeta(tarjeta, datos);
        tarjeta.querySelector(".foto-producto").src = fila.imagen || "./img/producto-nuevo.jpg";
        return tarjeta;
    }

    function categoriaSeleccionada(selector) {
        const opcion = selector.selectedOptions[0];
        const nombre = opcion?.textContent?.trim() || "";
        const id = Number(selector.value) || [...categoriasPorId.entries()].find(([, n]) => n === nombre)?.[0];
        return { nombre, id: id ? Number(id) : null };
    }

    async function guardarBajaEnServidor(tarjeta, activo) {
        const id = tarjeta.dataset.productoId;

        if (!servidor || !id) return;

        if (activo) await Vanabby.api.post(`/productos/${encodeURIComponent(id)}/reactivar`);
        else await Vanabby.api.borrar(`/productos/${encodeURIComponent(id)}`);
    }

    /* Cruza las tarjetas con la tabla producto por nombre y adopta su bandera activo. */
    async function sincronizarConServidor() {
        if (!Vanabby.api || !await Vanabby.api.disponible() || !Vanabby.api.token()) return;

        try {
            const lista = await Vanabby.api.get(`/productos${puedeGestionar ? "?incluir_inactivos=1" : ""}`);
            let categorias = [];
            try { categorias = await Vanabby.api.get("/categorias"); } catch { /* La lista de productos puede seguir mostrandose. */ }
            categoriasPorId = new Map(categorias.map((c) => [String(c.categoria_id), c.nombre_categoria]));
            if (categorias.length) {
                llenarCategorias($("registrar-categoria"), categorias);
                llenarCategorias($("editar-categoria"), categorias);
                llenarCategorias($("filtro-categoria"), categorias, true);
            }
            servidor = true;

            listaProductos.replaceChildren();
            lista.forEach((fila) => listaProductos.appendChild(crearTarjetaDesdeApi(fila)));
            productoSeleccionado = tarjetas()[0] ?? null;
            aplicarFiltros();
        } catch (error) {
            errorCargaServidor = error;
            throw error;
        }
    }

    function validarProducto({ nombre, precio, stock }, tarjetaActual = null) {
        if (!nombre) return "Escribe el nombre del producto.";
        if (!Number.isFinite(precio) || precio <= 0) return "El precio debe ser mayor que 0.";
        if (!Number.isInteger(stock) || stock < 0) return "La cantidad debe ser un número entero igual o mayor que 0.";

        const repetido = tarjetas().find((tarjeta) =>
            tarjeta !== tarjetaActual && normalizar(tarjeta.dataset.nombre) === normalizar(nombre));

        if (!repetido) return "";

        return estaActivo(repetido)
            ? "Ya existe un producto con ese nombre."
            : "Ya existe un producto con ese nombre y está desactivado: reactívalo en «Ver desactivados».";
    }

    // ===== Registrar producto =====

    $("guardar-producto").addEventListener("click", async () => {
        await promesaCargaServidor;
        if (errorCargaServidor) return Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${errorCargaServidor.message}`, "error");
        const datos = {
            nombre: $("registrar-nombre").value.trim(),
            precio: Number($("registrar-precio").value),
            stock: Number($("registrar-cantidad").value)
        };

        const error = validarProducto(datos);

        if (error) return Vanabby.toast(error, "error");
        if (!plantillaTarjeta) return;

        const categoria = categoriaSeleccionada($("registrar-categoria"));
        if (servidor) {
            try {
                const guardado = await Vanabby.api.post("/productos", {
                    nombre: datos.nombre, precio: datos.precio, stock_disponible: datos.stock,
                    categoria_id: categoria.id
                });
                const delServidor = datosDeApi(guardado);
                delServidor.estado = $("registrar-produccion").checked ? "En proceso" : "Disponible";
                delServidor.formato = $("registrar-cliente").value;
                const tarjetaApi = plantillaTarjeta.cloneNode(true);
                pintarTarjeta(tarjetaApi, delServidor);
                tarjetaApi.querySelector(".foto-producto").src = guardado.imagen || "./img/producto-nuevo.jpg";
                listaProductos.appendChild(tarjetaApi);
                productoSeleccionado = tarjetaApi;
                document.querySelectorAll("#modal-registrar-producto form").forEach((f) => f.reset());
                aplicarFiltros();
                Vanabby.cerrarModalBootstrap($("modal-registrar-producto"));
                Vanabby.toast(`Producto "${datos.nombre}" registrado.`, "ok");
                Vanabby.auditar("Registrar producto", { registro: datos.nombre, antes: "—", despues: moneda(datos.precio) });
                return;
            } catch (errorApi) {
                return Vanabby.toast(errorApi.message || "No se pudo guardar el producto en la base de datos.", "error");
            }
        }

        const tarjeta = plantillaTarjeta.cloneNode(true);

        pintarTarjeta(tarjeta, {
            ...datos,
            categoria: categoria.nombre,
            estado: $("registrar-produccion").checked ? "En proceso" : "Disponible",
            formato: $("registrar-cliente").value,
            conservacion: "Por definir",
            preparacion: "Por definir"
        });

        // Sin fotografía todavía: se muestra la imagen provisional.
        tarjeta.querySelector(".foto-producto").src = "./img/producto-nuevo.jpg";

        listaProductos.appendChild(tarjeta);
        productoSeleccionado = tarjeta;

        document.querySelectorAll("#modal-registrar-producto form").forEach((f) => f.reset());
        $("registrar-nombre").value = "";

        aplicarFiltros();
        Vanabby.cerrarModalBootstrap($("modal-registrar-producto"));
        Vanabby.toast(`Producto "${datos.nombre}" registrado.`, "ok");
        Vanabby.auditar("Registrar producto", { registro: datos.nombre, antes: "—", despues: moneda(datos.precio) });
    });

    // ===== Guardar cambios de un producto =====

    $("guardar-cambios-producto").addEventListener("click", async () => {
        await promesaCargaServidor;
        if (errorCargaServidor) return Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${errorCargaServidor.message}`, "error");
        if (!productoSeleccionado) return;

        const datos = {
            nombre: $("editar-nombre").value.trim(),
            precio: Number($("editar-precio").value),
            stock: Number($("editar-cantidad").value)
        };

        const error = validarProducto(datos, productoSeleccionado);

        if (error) return Vanabby.toast(error, "error");

        const antes = { ...productoSeleccionado.dataset };
        const categoria = categoriaSeleccionada($("editar-categoria"));
        let datosTarjeta = {
            ...productoSeleccionado.dataset,
            ...datos,
            categoria: categoria.nombre,
            categoriaId: categoria.id || "",
            estado: $("editar-estado").value
        };

        if (servidor) {
            try {
                const guardado = await Vanabby.api.put(`/productos/${encodeURIComponent(productoSeleccionado.dataset.productoId)}`, {
                    nombre: datos.nombre, precio: datos.precio, stock_disponible: datos.stock,
                    categoria_id: categoria.id, descripcion: productoSeleccionado.dataset.descripcion || null
                });
                datosTarjeta = { ...datosTarjeta, ...datosDeApi(guardado), estado: $("editar-estado").value };
            } catch (errorApi) {
                return Vanabby.toast(errorApi.message || "No se pudieron guardar los cambios en la base de datos.", "error");
            }
        }

        pintarTarjeta(productoSeleccionado, datosTarjeta);

        aplicarFiltros();
        Vanabby.cerrarModalBootstrap(modalEditar);
        Vanabby.toast(`Producto "${datos.nombre}" actualizado.`, "ok");

        const cambioPrecio = Number(antes.precio) !== Number(datos.precio);

        Vanabby.auditar("Editar producto", {
            registro: antes.nombre,
            antes: moneda(antes.precio),
            despues: moneda(datos.precio),
            sensible: cambioPrecio,
            titulo: cambioPrecio ? "Cambio de precio en el catálogo" : "Edición de producto"
        });
    });

    // ===== Desactivar producto (baja lógica) =====

    $("confirmar-eliminar-producto").addEventListener("click", async () => {
        if (!productoSeleccionado) return;
        await promesaCargaServidor;
        if (errorCargaServidor) return Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${errorCargaServidor.message}`, "error");

        if (!puedeGestionar) return Vanabby.toast("Solo el Administrador o el Gerente pueden desactivar productos.", "error");

        const tarjeta = productoSeleccionado;
        const nombre = tarjeta.dataset.nombre;

        try {
            await guardarBajaEnServidor(tarjeta, false);
        } catch (error) {
            return Vanabby.toast(error.message || "No se pudo desactivar el producto.", "error");
        }

        marcarActivo(tarjeta, false);
        guardarInactivos();

        productoSeleccionado = tarjetas().find(estaActivo) ?? null;

        aplicarFiltros();
        Vanabby.toast(`Producto "${nombre}" desactivado. Sigue guardado y se puede reactivar.`, "ok");
        Vanabby.auditar("Desactivar producto", { registro: nombre, antes: "Activo", despues: "Desactivado", sensible: true, titulo: "Desactivación de un producto del catálogo" });
    });

    async function reactivarProducto(tarjeta) {
        await promesaCargaServidor;
        if (errorCargaServidor) return Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${errorCargaServidor.message}`, "error");
        if (!puedeGestionar) return Vanabby.toast("Solo el Administrador o el Gerente pueden reactivar productos.", "error");

        try {
            await guardarBajaEnServidor(tarjeta, true);
        } catch (error) {
            return Vanabby.toast(error.message || "No se pudo reactivar el producto.", "error");
        }

        marcarActivo(tarjeta, true);
        guardarInactivos();
        aplicarFiltros();
        Vanabby.toast(`Producto "${tarjeta.dataset.nombre}" reactivado: vuelve al catálogo.`, "ok");
        Vanabby.auditar("Reactivar producto", { registro: tarjeta.dataset.nombre, antes: "Desactivado", despues: "Activo", sensible: true, titulo: "Reactivación de un producto del catálogo" });
    }

    // ===== Estados de producción y envío =====

    function cambiarEstado(tarjeta, estado) {
        const anterior = tarjeta.dataset.estado;

        Vanabby.auditar("Cambio de estado de producción", { registro: tarjeta.dataset.nombre, antes: anterior, despues: estado });
        pintarTarjeta(tarjeta, { ...tarjeta.dataset, estado });
        aplicarFiltros();
        Vanabby.toast(`"${tarjeta.dataset.nombre}" ahora está: ${estado}.`, "ok");
    }

    function avanzarEstado(tarjeta) {
        const posicion = FLUJO_ESTADOS.indexOf(tarjeta.dataset.estado);

        if (posicion === FLUJO_ESTADOS.length - 1) {
            return Vanabby.toast(`"${tarjeta.dataset.nombre}" ya está disponible en vitrina.`);
        }

        cambiarEstado(tarjeta, FLUJO_ESTADOS[posicion + 1]);
    }

    function mandarAEnvio(tarjeta) {
        const { nombre, estado } = tarjeta.dataset;

        if (!LISTOS_PARA_ENVIO.includes(estado)) {
            return Vanabby.toast(`"${nombre}" aún no está listo para envío (estado: ${estado}).`, "error");
        }

        Vanabby.toast(`"${nombre}" enviado al módulo de Envíos.`, "ok");
    }

    function ejecutarAccion(accion, tarjeta) {
        if (!tarjeta) return;

        if (accion === "reactivar") return reactivarProducto(tarjeta);

        if (!estaActivo(tarjeta)) {
            return Vanabby.toast(`"${tarjeta.dataset.nombre}" está desactivado: reactívalo antes de usarlo.`, "error");
        }

        if (accion === "listo") {
            return tarjeta.dataset.estado === "Disponible"
                ? Vanabby.toast(`"${tarjeta.dataset.nombre}" ya está disponible en vitrina.`)
                : cambiarEstado(tarjeta, "Disponible");
        }

        if (accion === "horno") return cambiarEstado(tarjeta, "En horno");
        if (accion === "estado") return avanzarEstado(tarjeta);
        if (accion === "envio") return mandarAEnvio(tarjeta);
    }

    listaProductos.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-accion]");

        if (boton) ejecutarAccion(boton.dataset.accion, boton.closest(".producto"));
    });

    $("detalle-mandar-envio").addEventListener("click", () => ejecutarAccion("envio", productoSeleccionado));

    $("detalle-actualizar-estado").addEventListener("click", () => ejecutarAccion("estado", productoSeleccionado));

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

    const mostrandoInactivos = () => puedeGestionar && verInactivos.checked;

    /* Filtra el catálogo y muestra únicamente las tarjetas de la página actual. */
    function aplicarFiltros() {
        const todas = tarjetas();
        const busqueda = normalizar(buscador.value);
        const catalogo = todas.filter((tarjeta) => estaActivo(tarjeta) || mostrandoInactivos());

        const coincidencias = catalogo.filter((tarjeta) => {
            const { nombre, estado, categoria } = tarjeta.dataset;

            return normalizar(nombre).includes(busqueda) &&
                (esTodos(filtroEstado) || estado === filtroEstado.value) &&
                (esTodos(filtroCategoria) || categoria === filtroCategoria.value);
        });

        const pagina = P.paginarLista(coincidencias, paginado);
        const enPagina = new Set(pagina.datos);

        paginado.pagina = pagina.pagina;
        todas.forEach((tarjeta) => { tarjeta.hidden = !enPagina.has(tarjeta); });

        const desactivados = todas.filter((tarjeta) => !estaActivo(tarjeta)).length;
        const nota = desactivados && !mostrandoInactivos()
            ? ` · ${desactivados} desactivado${desactivados === 1 ? "" : "s"}` : "";

        $("contador-productos").textContent = pagina.total
            ? `Mostrando ${pagina.desde}–${pagina.hasta} de ${pagina.total} productos${nota}`
            : `Mostrando 0 de 0 productos${nota}`;

        mostrarSinResultados(pagina.total === 0);

        P.pintarPaginador($("paginador-productos"), pagina, (numero) => {
            paginado.pagina = numero;
            aplicarFiltros();
        });
    }

    /* Un filtro nuevo siempre empieza en la primera página. */
    function filtrarDesdeCero() {
        paginado.pagina = 1;
        aplicarFiltros();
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

    // Estado inicial: productos desactivados antes (se recuerdan) y primera página del catálogo.

    const inactivosGuardados = nombresInactivos();

    tarjetas().forEach((tarjeta) => {
        tarjeta.dataset.activo = String(!inactivosGuardados.has(normalizar(tarjeta.dataset.nombre)));
        aplicarEstadoActivo(tarjeta);
    });

    aplicarFiltros();
    promesaCargaServidor = sincronizarConServidor().catch((error) => {
        Vanabby.toast(`No se pudo cargar el catalogo del servidor: ${error.message}`, "error");
    });
})();
