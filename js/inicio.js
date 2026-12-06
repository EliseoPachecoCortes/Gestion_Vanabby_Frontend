/* ===== Inicio ===== */
(() => {
    "use strict";

    const { $, moneda } = Vanabby;
    const listaDestacados = $("productos-destacados");
    const estadoDestacados = $("estado-productos-destacados");
    const plantillaDestacado = $("plantilla-producto-destacado");
    const modalProducto = $("modal-producto");
    const botonAgregarPedido = $("boton-agregar-pedido");
    const elementoNotificacion = $("notificacion-pedido");
    const productosPorId = new Map();

    function pintarIdentidadSesion() {
        const sesion = Vanabby.sesion.actual();

        if (!sesion) return;

        const nombreCorto = Vanabby.nombreCorto(sesion.nombre) || sesion.nombre;
        const nombre = document.querySelector("[data-sesion-nombre]");
        const rol = document.querySelector("[data-sesion-rol]");
        const saludo = document.querySelector("[data-sesion-saludo]");

        if (nombre) nombre.textContent = nombreCorto;
        if (rol) rol.textContent = sesion.rol;
        if (saludo) saludo.textContent = sesion.nombre;
    }

    pintarIdentidadSesion();

    // Bootstrap puede no cargar (sin red): la página debe seguir funcionando.
    const hayBootstrap = typeof bootstrap !== "undefined";

    const notificacionPedido = hayBootstrap && elementoNotificacion
        ? bootstrap.Toast.getOrCreateInstance(elementoNotificacion, { delay: 3000 })
        : null;

    function mostrarEstadoDestacados(mensaje, esError = false) {
        estadoDestacados.textContent = mensaje;
        estadoDestacados.classList.toggle("text-danger", esError);
        const columna = estadoDestacados.closest(".col-12");

        columna.hidden = false;
        listaDestacados.replaceChildren(columna);
    }

    function rutaImagen(valor) {
        const ruta = String(valor ?? "").trim().replace(/\\/g, "/");

        if (!ruta) return "";
        if (/^(?:https?:\/\/|\/|\.\.\/)/i.test(ruta)) return ruta;
        if (ruta.startsWith("./img/")) return `../img/${ruta.slice(6)}`;
        if (ruta.startsWith("img/")) return `../${ruta}`;
        if (ruta.startsWith("./")) return `../${ruta.slice(2)}`;

        return `../img/${encodeURIComponent(ruta)}`;
    }

    function disponibilidadProducto(producto) {
        if (producto.stock_disponible == null) return "Sin registro de inventario";

        const stock = Number(producto.stock_disponible);

        if (!Number.isFinite(stock)) return "Inventario no disponible";
        return stock > 0 ? `Disponible (${stock} unidades)` : "Agotado";
    }

    function prepararTarjeta(producto, plantilla) {
        const tarjeta = plantilla.content.firstElementChild.cloneNode(true);
        const boton = tarjeta.querySelector(".boton-vista-rapida");
        const imagen = tarjeta.querySelector(".imagen-producto");
        const nombreProducto = tarjeta.querySelector(".nombre-producto");
        const precioProducto = tarjeta.querySelector(".precio-producto");

        if (!boton || !imagen || !nombreProducto || !precioProducto) {
            throw new Error("La plantilla del producto destacado no contiene todos los elementos requeridos.");
        }

        const nombre = String(producto.nombre);
        const srcImagen = rutaImagen(producto.imagen);
        const precio = Number(producto.precio);

        nombreProducto.textContent = nombre;
        precioProducto.textContent =
            Number.isFinite(precio) ? moneda(precio) : "Precio no disponible";
        boton.dataset.productoId = String(producto.producto_id);

        if (srcImagen) {
            imagen.src = srcImagen;
            imagen.alt = nombre;
            imagen.hidden = false;
        }

        return tarjeta;
    }

    function normalizarListaProductos(respuesta) {
        if (Array.isArray(respuesta)) return respuesta;

        for (const propiedad of ["data", "productos", "rows", "datos"]) {
            if (Array.isArray(respuesta?.[propiedad])) return respuesta[propiedad];
        }

        throw new Error("El endpoint de productos devolvió una estructura JSON no reconocida.");
    }

    async function obtenerProductosDestacados() {
        if (!Vanabby.api) {
            throw new Error("El helper de API no está disponible en esta página.");
        }
        if (!Vanabby.api.token()) {
            const error = new Error("Inicia sesión con una cuenta conectada al servidor para ver el catálogo.");
            error.tipo = "sesion";
            throw error;
        }
        return normalizarListaProductos(await Vanabby.api.get("/productos"))
            .filter((producto) => producto && producto.activo !== false && producto.activo !== "false");
    }

    function mensajeErrorCatalogo(error) {
        if (error.tipo === "sesion" || error.estado === 401) {
            return "La sesión del servidor no está disponible. Inicia sesión nuevamente.";
        }
        if (error.estado === 403) {
            return "Tu cuenta no tiene permiso para consultar los productos.";
        }
        if (error.tipo === "red" || error.estado === 0) {
            return "No se pudo conectar con el servidor del catálogo.";
        }

        return error.message || "El servidor no pudo consultar los productos.";
    }

    async function cargarProductosDestacados() {
        let productos;

        try {
            productos = await obtenerProductosDestacados();
        } catch (error) {
            console.error("Falló la petición del catálogo de productos destacados.", error);
            mostrarEstadoDestacados(mensajeErrorCatalogo(error), true);
            return;
        }

        if (productos.length === 0) {
            mostrarEstadoDestacados("No hay productos activos para destacar.");
            return;
        }

        try {
            if (!plantillaDestacado?.content?.firstElementChild) {
                throw new Error("No se encontró la plantilla HTML de productos destacados.");
            }

            const destacados = productos.slice(0, 3);
            const productosRenderizados = new Map();
            const tarjetas = destacados.map((producto) => {
                if (producto.producto_id == null || typeof producto.nombre !== "string") {
                    throw new Error("Un producto del catálogo no contiene producto_id o nombre.");
                }

                productosRenderizados.set(String(producto.producto_id), producto);
                return prepararTarjeta(producto, plantillaDestacado);
            });

            productosPorId.clear();
            productosRenderizados.forEach((producto, id) => productosPorId.set(id, producto));
            listaDestacados.replaceChildren(...tarjetas);
        } catch (error) {
            console.error("No se pudieron renderizar los productos destacados.", error);
            mostrarEstadoDestacados("Los productos llegaron del servidor, pero no se pudieron mostrar. Recarga la página o informa al administrador.", true);
        }
    }

    // Completar el modal con los datos recibidos del catálogo.

    modalProducto?.addEventListener("show.bs.modal", (evento) => {
        const id = evento.relatedTarget?.dataset.productoId;
        const producto = productosPorId.get(String(id));

        if (!producto) return;

        $("detalle-nombre").textContent = producto.nombre;
        $("detalle-categoria").textContent = producto.nombre_categoria || "Sin categoría asignada";
        $("detalle-descripcion").textContent = producto.descripcion || "Sin descripción registrada";
        $("detalle-disponibilidad").textContent = disponibilidadProducto(producto);
        $("detalle-preparacion").textContent = producto.tiempo_preparacion_min == null
            ? "Sin especificar"
            : `${producto.tiempo_preparacion_min} minutos`;
        $("detalle-precio").textContent = Number.isFinite(Number(producto.precio))
            ? moneda(producto.precio)
            : "Precio no disponible";

        const imagen = $("detalle-imagen");
        const srcImagen = rutaImagen(producto.imagen);
        const resumen = imagen.closest(".resumen-producto");

        imagen.hidden = !srcImagen;
        resumen.classList.toggle("sin-imagen", !srcImagen);
        imagen.alt = srcImagen ? producto.nombre : "";
        if (srcImagen) imagen.src = srcImagen;
        else imagen.removeAttribute("src");

        botonAgregarPedido.dataset.productoId = String(producto.producto_id);
    });

    // Mantiene la acción del modal vinculada al producto cargado del servidor.

    function agregarPedido(id) {
        const producto = productosPorId.get(String(id));

        if (!producto) return;

        const mensaje = `${producto.nombre} seleccionado. Completa el pedido desde el módulo Pedidos.`;

        if (notificacionPedido) {
            $("mensaje-pedido").textContent = mensaje;
            notificacionPedido.show();
        } else {
            Vanabby.toast(mensaje, "ok");
        }
    }

    // Botón de agregar pedido desde la ventana de detalles.

    botonAgregarPedido?.addEventListener("click", () => {
        agregarPedido(botonAgregarPedido.dataset.productoId);

        if (hayBootstrap) {
            bootstrap.Modal.getOrCreateInstance(modalProducto).hide();
        }
    });

    // Módulos según el rol de la sesión (cada rol entra solo a los suyos).

    const MODULOS_NUEVOS = [
        { pagina: "produccion", clase: "modulo-produccion", icono: "bi-cake2", texto: "Producción" },
        { pagina: "usuarios", clase: "modulo-usuarios", icono: "bi-shield-lock", texto: "Usuarios" }
    ];
    const MODULOS_POR_GRUPO = 4;

    const paginaDe = (href) => String(href ?? "").split("/").pop().replace(/\.html$/i, "");

    function organizarModulos() {
        const sesion = Vanabby.sesion.actual();
        const interior = document.querySelector("#carrusel-modulos .carousel-inner");

        if (!sesion || !interior) return;

        const tarjetas = [...interior.querySelectorAll(".tarjeta-modulo")];

        MODULOS_NUEVOS.forEach((m) => {
            const enlace = document.createElement("a");

            enlace.href = `./${m.pagina}.html`;
            enlace.className = `tarjeta-modulo ${m.clase}`;
            const icono = document.createElement("i");
            icono.className = `bi ${m.icono}`;
            icono.setAttribute("aria-hidden", "true");

            const texto = document.createElement("span");
            texto.textContent = m.texto;

            enlace.append(icono, texto);
            tarjetas.push(enlace);
        });

        const permitidas = tarjetas.filter((t) => Vanabby.sesion.puedeAcceder(sesion.rol, paginaDe(t.getAttribute("href"))));

        interior.replaceChildren();

        for (let i = 0; i < permitidas.length; i += MODULOS_POR_GRUPO) {
            const pagina = document.createElement("div");
            const grupo = document.createElement("nav");

            pagina.className = `carousel-item${i === 0 ? " active" : ""}`;
            grupo.className = "cuadricula-modulos";
            grupo.setAttribute("aria-label", `Grupo ${i / MODULOS_POR_GRUPO + 1} de módulos`);
            permitidas.slice(i, i + MODULOS_POR_GRUPO).forEach((t) => grupo.appendChild(t));
            pagina.appendChild(grupo);
            interior.appendChild(pagina);
        }

        const sobra = permitidas.length <= MODULOS_POR_GRUPO;

        document.querySelectorAll("#carrusel-modulos .control-carrusel").forEach((c) => { c.hidden = sobra; });
    }

    organizarModulos();

    Vanabby.activarImagenProvisional();
    cargarProductosDestacados();
})();
