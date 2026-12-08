/* ===== Envíos ===== */
(() => {
    "use strict";

    const { $, normalizar, moneda } = Vanabby;
    const D = Vanabby.dinero;

    const tablaEnvios = $("tabla-envios");
    const filasEnvios = () => [...tablaEnvios.querySelectorAll("tr[data-id]")];

    const buscarEnvio = $("buscar-envio");
    const modalEstado = $("modal-estado-envio");
    const formularioEnvio = $("formulario-envio");
    const campoPedido = $("envio-pedido");
    const contadorEnvios = $("contador-envios");

    // Texto inicial del contador (se restaura al borrar la búsqueda).
    let paginaActual = 1;
    const porPagina = 6;

    let envioSeleccionado = filasEnvios()[0] ?? null;
    let modoFormulario = "registrar";
    let pedidosBD = [];
    let clientesBD = [];
    let repartidoresBD = [];
    let pagosBD = [];

    const CLASES_ESTADO = {
        "Pendiente": "estado-pendiente",
        "En camino": "estado-camino",
        "Entregado": "estado-entregado"
    };

    const claseEstado = (estado) => `badge ${CLASES_ESTADO[estado] ?? ""}`.trim();

    // Navegación visual

    const mostrarVista = (nombre) => Vanabby.cambiarVista("vista-envios", nombre);

    document.addEventListener("click", async (evento) => {
        const boton = evento.target.closest("[data-ir]");

        if (!boton) return;

        const fila = boton.closest("tr[data-id]");

        if (fila) {
            envioSeleccionado = fila;
        }

        const destino = boton.dataset.ir;

        if (destino === "detalle") {
            cargarDetalle();
            mostrarVista("detalle");
            montarMapaDetalle();
        } else if (destino === "registrar" || destino === "editar") {
            if (!prepararFormulario(destino)) return;
            mostrarVista("formulario");
            montarMapaFormulario();
        } else if (boton.id === "guardar-formulario") {
            // "Registrar envío" / "Guardar cambios": valida y guarda antes de volver al listado.
            if (await guardarEnvio()) mostrarVista(destino);
        } else {
            mostrarVista(destino);
        }
    });

    // Detalles del envío

    function cargarDetalle() {
        if (!envioSeleccionado) return;

        const envio = envioSeleccionado.dataset;

        Vanabby.rellenarTextos({
            "detalle-cliente": "cliente",
            "detalle-direccion": "direccion",
            "detalle-telefono": "telefono",
            "detalle-repartidor": "repartidor",
            "detalle-hora": "hora",
            "detalle-estado-texto": "estado",
            "detalle-observaciones": "observaciones"
        }, envio);

        $("detalle-repartidor").textContent = envio.repartidor || "Sin asignar";
        $("detalle-saldo").textContent = envio.total === undefined ? "Saldo pendiente de consultar" : saldoDeEnvio(envioSeleccionado) > 0
            ? `Saldo por cobrar: ${moneda(D.deCentavos(saldoDeEnvio(envioSeleccionado)))}`
            : "Liquidado";
        $("detalle-coordenadas").textContent = envio.lat && envio.lng
            ? `Coordenadas: ${envio.lat}, ${envio.lng}`
            : "Sin ubicación marcada en el mapa.";

        $("detalle-pedido").textContent = `Pedido #${envio.id}`;
        $("detalle-id").textContent = `#${envio.id}`;
        $("detalle-fecha").textContent = Vanabby.fechaLegibleISO(envio.fecha);

        const etiqueta = $("detalle-estado");

        etiqueta.textContent = envio.estado ?? "—";
        etiqueta.className = claseEstado(envio.estado);
    }

    // Formulario compartido de registro y edición

    const codigoPedido = id => `PED-${String(id).padStart(4, "0")}`;

    function pedidosDisponibles() {
        return pedidosBD.filter(p =>
            !p.envio && ![6, 7].includes(p.estadoPedidoId)
        );
    }

    function datosDePedido(pedido) {
        const cliente = clientesBD.find(c =>
            c.clienteId === pedido.clienteId
        );

        const fecha = pedido.fechaEntregaProgramada ?? "";

        return {
            id: codigoPedido(pedido.pedidoId),
            pedidoId: pedido.pedidoId,
            direccionId: cliente?.direccionId ?? "",
            cliente: pedido.nombreCliente,
            direccion: cliente ? [
                cliente.calle, cliente.numero, cliente.colonia,
                cliente.ciudad, cliente.estadoGeo, cliente.cp
            ].filter(Boolean).join(", ") : "",
            telefono: cliente?.telefono ?? "",
            cp: cliente?.cp ?? "",
            colonia: cliente?.colonia ?? "",
            ciudad: cliente?.ciudad ?? "",
            estado_geo: cliente?.estadoGeo ?? "",
            fecha: fecha.slice(0, 10),
            hora: fecha.slice(11, 16),
            empleadoId: "",
            observaciones: "",
            costo: 40,
            lat: "",
            lng: ""
        };
    }

    function llenarFormulario(envio) {
        campoPedido.value = envio.id;

        Vanabby.rellenarCampos({
            "envio-cliente": "cliente",
            "envio-direccion": "direccion",
            "envio-cp": "cp",
            "envio-colonia": "colonia",
            "envio-ciudad": "ciudad",
            "envio-estado": "estado_geo",
            "envio-telefono": "telefono",
            "envio-fecha": "fecha",
            "envio-hora": "hora",
            "envio-observaciones": "observaciones",
            "envio-lat": "lat",
            "envio-lng": "lng",
            "envio-costo": "costo"
        }, envio);

        $("envio-repartidor").value = envio.empleadoId ?? "";
    }

    function prepararFormulario(modo) {
        const editar = modo === "editar";
        const disponibles = pedidosDisponibles();

        if (!editar && !disponibles.length) {
            Vanabby.toast(
                "No hay pedidos disponibles sin envío asignado.",
                "error"
            );
            return false;
        }

        if (editar && !envioSeleccionado) return false;

        modoFormulario = modo;
        formularioEnvio.reset();
        mostrarAvisoMapa("");

        campoPedido.replaceChildren();
        campoPedido.disabled = editar;

        if (editar) {
            const e = envioSeleccionado.dataset;
            campoPedido.add(new Option(e.id, e.id));
        } else {
            disponibles.forEach(p => {
                const codigo = codigoPedido(p.pedidoId);
                campoPedido.add(new Option(
                    `${codigo} - ${p.nombreCliente}`, codigo
                ));
            });
        }

        const repartidor = $("envio-repartidor");
        repartidor.replaceChildren(
            new Option("Selecciona al repartidor", "")
        );

        repartidoresBD.forEach(e =>
            repartidor.add(new Option(e.descripcion, e.id))
        );

        $("titulo-formulario").textContent =
            editar ? "Editar envío" : "Registrar envío";

        $("descripcion-formulario").textContent = editar
            ? "Modificar la información de la entrega."
            : "Asignar una entrega a partir de un pedido existente.";

        $("titulo-datos-envio").textContent =
            editar ? "Actualizar información" : "Información del envío";

        $("texto-guardar-formulario").textContent =
            editar ? "Guardar cambios" : "Registrar envío";

        llenarFormulario(editar
            ? envioSeleccionado.dataset
            : datosDePedido(disponibles[0])
        );

        return true;
    }

    campoPedido.addEventListener("change", () => {
        const pedido = pedidosDisponibles().find(
            p => codigoPedido(p.pedidoId) === campoPedido.value
        );

        if (pedido) {
            llenarFormulario(datosDePedido(pedido));
            montarMapaFormulario();
        }
    });

    // Estos datos pertenecen al cliente y al pedido.
    [
        "envio-direccion", "envio-cp", "envio-colonia",
        "envio-ciudad", "envio-estado", "envio-telefono",
        "envio-fecha", "envio-hora"
    ].forEach(id => { $(id).readOnly = true; });

    // ===== Mapa de entrega (Leaflet + OpenStreetMap) =====

    const CENTRO_MAPA = [17.0731, -96.7189]; // Oaxaca de Juárez
    const hayMapa = () => typeof window.L !== "undefined" && typeof window.L.map === "function";
    const mapas = {};
    const URL_TILES_OSM = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
    const URL_TILES_RESPALDO = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";

    function mostrarAvisoMapa(mensaje, tipo = "danger") {
        const aviso = $("aviso-mapa-direccion");

        aviso.textContent = mensaje;
        aviso.className = `d-block mb-2 text-${tipo}`;
        aviso.hidden = !mensaje;
    }

    function crearMapa(id, interactivo) {
        const contenedor = $(id);

        if (!hayMapa()) {
            // Sin conexión no hay mapa: se puede capturar la latitud y la longitud a mano.
            contenedor.classList.add("sin-mapa");
            contenedor.textContent = "El mapa no está disponible sin conexión. Captura la latitud y la longitud manualmente.";

            return null;
        }

        if (!mapas[id]) {
            const mapa = window.L.map(id).setView(CENTRO_MAPA, 13);
            const capaPrincipal = window.L.tileLayer(URL_TILES_OSM, {
                subdomains: "abcd",
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap contributors"
            });
            let respaldoActivado = false;

            capaPrincipal.on("tileerror", () => {
                if (respaldoActivado) return;

                respaldoActivado = true;
                capaPrincipal.remove();
                window.L.tileLayer(URL_TILES_RESPALDO, {
                    maxZoom: 19,
                    attribution: "Tiles &copy; Esri"
                }).addTo(mapa);
            });
            capaPrincipal.addTo(mapa);

            mapas[id] = { mapa, marca: null };

            if (interactivo) mapa.on("click", (evento) => fijarPunto(evento.latlng.lat, evento.latlng.lng));
        }

        // El contenedor estaba oculto al crearse: se recalcula su tamaño al mostrarse.
        setTimeout(() => mapas[id].mapa.invalidateSize(), 150);

        return mapas[id];
    }

    function ponerMarca(id, punto, arrastrable) {
        const m = mapas[id];

        if (!m) return;

        if (!punto) {
            m.marca?.remove();
            m.marca = null;
            m.mapa.setView(CENTRO_MAPA, 13);

            return;
        }

        if (!m.marca) {
            m.marca = window.L.marker([punto.lat, punto.lng], { draggable: arrastrable }).addTo(m.mapa);

            if (arrastrable) {
                m.marca.on("dragend", () => {
                    const { lat, lng } = m.marca.getLatLng();

                    fijarPunto(lat, lng, false);
                });
            }
        } else {
            m.marca.setLatLng([punto.lat, punto.lng]);
        }

        m.mapa.setView([punto.lat, punto.lng], Math.max(m.mapa.getZoom(), 16));
    }

    // Lee latitud y longitud de los campos: { punto } | { vacio: true } | { error }
    function leerPunto(lat, lng) {
        if (!String(lat).trim() && !String(lng).trim()) return { vacio: true };
        if (!String(lat).trim() || !String(lng).trim()) return { error: "Indica la latitud y la longitud, o quita la ubicación." };

        const la = Number(lat);
        const lo = Number(lng);

        if (!Number.isFinite(la) || !Number.isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
            return { error: "La ubicación del mapa no es válida." };
        }

        return { punto: { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(lo * 1e6) / 1e6 } };
    }

    // Marca el punto elegido: actualiza los campos y (si se pide) mueve el marcador.
    function fijarPunto(lat, lng, mover = true) {
        const punto = { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };

        $("envio-lat").value = punto.lat;
        $("envio-lng").value = punto.lng;

        if (mover) ponerMarca("mapa-formulario", punto, true);
    }

    function montarMapaFormulario() {
        if (!crearMapa("mapa-formulario", true)) return;

        const leido = leerPunto($("envio-lat").value, $("envio-lng").value);

        ponerMarca("mapa-formulario", leido.punto ?? null, true);
    }

    function montarMapaDetalle() {
        if (!crearMapa("mapa-detalle", false) || !envioSeleccionado) return;

        const { lat, lng } = envioSeleccionado.dataset;

        ponerMarca("mapa-detalle", leerPunto(lat ?? "", lng ?? "").punto ?? null, false);
    }

    let temporizadorMapa = null;
    window.addEventListener("resize", () => {
        clearTimeout(temporizadorMapa);
        temporizadorMapa = setTimeout(() => {
            Object.values(mapas).forEach((mapa) => {
                mapa.mapa?.invalidateSize();
            });
        }, 150);
    });

    ["envio-lat", "envio-lng"].forEach((id) => $(id).addEventListener("change", () => {
        const leido = leerPunto($("envio-lat").value, $("envio-lng").value);

        if (leido.punto) ponerMarca("mapa-formulario", leido.punto, true);
    }));

    $("quitar-ubicacion").addEventListener("click", () => {
        $("envio-lat").value = "";
        $("envio-lng").value = "";
        ponerMarca("mapa-formulario", null, true);
    });

    // Busca la dirección escrita en OpenStreetMap (Nominatim) y coloca el marcador.
    $("buscar-en-mapa").addEventListener("click", async () => {
        const direccion = $("envio-direccion").value.trim();

        mostrarAvisoMapa("");

        if (!direccion) {
            mostrarAvisoMapa("Escribe la dirección de entrega para buscarla.");
            return;
        }
        if (!hayMapa()) {
            mostrarAvisoMapa("El mapa no está disponible sin conexión.");
            return;
        }

        try {
            const consulta = /oaxaca/i.test(direccion) ? direccion : `${direccion}, Oaxaca`;
            const respuesta = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=mx&q=${encodeURIComponent(consulta)}`, {
                headers: { Accept: "application/json" }
            });

            if (!respuesta.ok) throw new Error(`Nominatim respondió con HTTP ${respuesta.status}.`);

            const resultados = await respuesta.json();
            const encontrado = Array.isArray(resultados) ? resultados[0] : null;

            if (!encontrado || !Number.isFinite(Number(encontrado.lat)) || !Number.isFinite(Number(encontrado.lon))) {
                mostrarAvisoMapa("No se encontró esa dirección. Marca el punto directamente en el mapa.");
                return;
            }

            fijarPunto(Number(encontrado.lat), Number(encontrado.lon));
            mostrarAvisoMapa("Ubicación encontrada.", "success");
        } catch (error) {
            console.error("No se pudo consultar Nominatim para la dirección de entrega.", error);
            mostrarAvisoMapa("No se pudo buscar la dirección. Marca el punto directamente en el mapa.");
        }
    });

    // ===== Cobro del saldo al entregar =====

    const val = (id) => $(id).value.trim();
    const saldoDeEnvio = (fila) =>
        Math.max(D.aCentavos(Number(fila?.dataset.total) || 0) - D.aCentavos(Number(fila?.dataset.pagado) || 0), 0);
    const tipoCobro = () => D.tipoMetodo($("cobro-metodo").value);

    // Solo se cobra cuando se va a marcar "Entregado" y todavía queda saldo.
    const requiereCobro = () =>
        Boolean(envioSeleccionado) && $("nuevo-estado").value === "Entregado"
        && envioSeleccionado.dataset.estado !== "Entregado" && saldoDeEnvio(envioSeleccionado) > 0;

    function cobroEnvio() {
        const tipo = tipoCobro();

        return D.resolverCobro(tipo, saldoDeEnvio(envioSeleccionado), tipo === "efectivo" ? val("cobro-recibido") : val("cobro-transferido"));
    }

    // Efectivo: muestra el cambio. Transferencia: nunca hay cambio; si falta dinero avisa y bloquea la entrega.
    function actualizarCobro() {
        const panel = $("cobro-entrega");
        const pide = requiereCobro();

        panel.classList.toggle("d-none", !pide);

        if (!pide) return;

        const d = envioSeleccionado.dataset;
        const tipo = tipoCobro();
        const r = cobroEnvio();

        $("cobro-total").textContent = moneda(Number(d.total) || 0);
        $("cobro-pagado").textContent = moneda(Number(d.pagado) || 0);
        $("cobro-saldo").textContent = moneda(D.deCentavos(saldoDeEnvio(envioSeleccionado)));
        $("cobro-efectivo").classList.toggle("d-none", tipo !== "efectivo");
        $("cobro-transferencia").classList.toggle("d-none", tipo !== "transferencia");

        const cambio = $("cobro-cambio");
        const aviso = $("cobro-aviso");

        if (tipo === "efectivo") {
            cambio.className = `aviso-cobro mt-2 mb-0 ${r.incompleto ? "aviso-cobro--error" : "aviso-cobro--info"}`;
            cambio.textContent = r.incompleto
                ? `Faltan ${moneda(D.deCentavos(r.faltaC))} para liquidar el saldo.`
                : `Cambio a devolver: ${moneda(D.deCentavos(r.cambioC ?? 0))}`;
            aviso.hidden = true;
        } else if (tipo === "transferencia") {
            aviso.hidden = !(val("cobro-transferido") && r.error);
            aviso.textContent = r.error ?? "";
        } else {
            aviso.hidden = true;
        }
    }

    $("cobro-metodo").addEventListener("change", actualizarCobro);
    $("cobro-recibido").addEventListener("input", actualizarCobro);
    $("cobro-transferido").addEventListener("input", actualizarCobro);
    $("nuevo-estado").addEventListener("change", actualizarCobro);

    // Modal de actualización de estado

    modalEstado.addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest("tr[data-id]");

        if (fila) {
            envioSeleccionado = fila;
        }

        if (!envioSeleccionado) return;

        const envio = envioSeleccionado.dataset;

        $("estado-pedido").textContent = `#${envio.id}`;
        $("estado-cliente").textContent = envio.cliente;

        const etiqueta = $("estado-actual");

        etiqueta.textContent = envio.estado ?? "—";
        etiqueta.className = claseEstado(envio.estado);

        $("nuevo-estado").value = "Entregado";
        $("notas-estado").value = "";
        ["cobro-recibido", "cobro-transferido", "cobro-referencia"].forEach((id) => { $(id).value = ""; });
        actualizarCobro();
    });

    // Búsqueda visual por número de pedido o cliente

    buscarEnvio.addEventListener("input", () => {
        paginaActual = 1;
        filtrarEnvios();
    });

    function filtrarEnvios() {
        const filas = filasEnvios();
        const busqueda = normalizar(buscarEnvio.value);
        const coincidencias = filas.filter(fila =>
            normalizar(`${fila.dataset.id} ${fila.dataset.cliente}`).includes(busqueda)
        );

        const paginas = Math.max(1, Math.ceil(coincidencias.length / porPagina));
        paginaActual = Math.min(paginaActual, paginas);
        const inicio = (paginaActual - 1) * porPagina;
        const visibles = coincidencias.slice(inicio, inicio + porPagina);

        filas.forEach(fila => {
            fila.hidden = !visibles.includes(fila);
        });

        contadorEnvios.textContent = coincidencias.length
            ? `Mostrando ${inicio + 1}–${inicio + visibles.length} de ${coincidencias.length} envíos`
            : "0 envíos";

        $("sin-envios").hidden = coincidencias.length !== 0;

        const nav = document.querySelector('nav[aria-label="Paginación de envíos"] ul');
        nav.replaceChildren();

        function botonPagina(texto, pagina, deshabilitado, activo = false) {
            const li = document.createElement("li");
            li.className = `page-item${deshabilitado ? " disabled" : ""}${activo ? " active" : ""}`;

            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "page-link";
            boton.textContent = texto;
            boton.disabled = deshabilitado;
            boton.addEventListener("click", () => {
                paginaActual = pagina;
                filtrarEnvios();
            });

            li.append(boton);
            nav.append(li);
        }

        botonPagina("‹", paginaActual - 1, paginaActual === 1);

        for (let i = 1; i <= paginas; i++) {
            botonPagina(i, i, false, i === paginaActual);
        }

        botonPagina("›", paginaActual + 1, paginaActual === paginas);
    }

    // Pinta los datos de un envío en su fila de la tabla

    function pintarFila(fila, envio) {
        Object.assign(fila.dataset, envio);

        const celdas = fila.children;

        celdas[1].textContent = envio.cliente;
        celdas[2].textContent = envio.direccion;
        celdas[3].textContent = envio.repartidor || "Sin asignar";
        celdas[4].textContent = Vanabby.fechaLegibleISO(envio.fecha, "—");

        const etiqueta = celdas[5].querySelector(".badge");

        etiqueta.textContent = envio.estado;
        etiqueta.className = claseEstado(envio.estado);
    }

    // Registrar o editar un envío (el pedido ya existe: se le asigna la entrega)

    async function guardarEnvio() {
        const editar = modoFormulario === "editar";

        const pedido = pedidosDisponibles().find(
            p => codigoPedido(p.pedidoId) === campoPedido.value
        );

        const origen = editar
            ? envioSeleccionado?.dataset
            : pedido ? datosDePedido(pedido) : null;

        if (!origen || !Number(origen.direccionId)) {
            Vanabby.toast("El pedido necesita una dirección registrada.", "error");
            return false;
        }

        const empleadoId = Number($("envio-repartidor").value);
        const costoTexto = $("envio-costo").value;
        const costo = Number(costoTexto);

        if (!empleadoId) {
            Vanabby.toast("Selecciona un repartidor.", "error");
            return false;
        }

        if (!costoTexto || !Number.isFinite(costo) || costo < 0) {
            Vanabby.toast("Indica un costo de envío válido.", "error");
            return false;
        }

        if (!origen.fecha || !origen.hora) {
            Vanabby.toast("El pedido necesita una fecha y hora de entrega.", "error");
            return false;
        }

        const ubicacion = leerPunto(
            $("envio-lat").value,
            $("envio-lng").value
        );

        if (ubicacion.error || ubicacion.vacio) {
            Vanabby.toast(
                ubicacion.error || "Marca la ubicación de entrega en el mapa.",
                "error"
            );
            return false;
        }

        const datos = {
            pedido_id: Number(origen.pedidoId),
            direccion_id: Number(origen.direccionId),
            empleado_id: empleadoId,
            costo_envio: costo,
            fecha_salida: origen.fechaSalida || null,
            fecha_entrega_real: origen.fechaEntregaReal || null,
            notas: $("envio-observaciones").value.trim(),
            latitud: ubicacion.punto.lat,
            longitud: ubicacion.punto.lng
        };

        const boton = $("guardar-formulario");
        boton.disabled = true;

        try {
            if (editar) {
                await Vanabby.api.put(`/envios/${origen.envioId}`, datos);
            } else {
                await Vanabby.api.post("/envios", datos);
            }

            await cargarEnviosReales();

            Vanabby.toast(
                editar ? "Envío actualizado." : "Envío registrado.",
                "ok"
            );

            return true;
        } catch (error) {
            Vanabby.toast(error.message, "error");
            return false;
        } finally {
            boton.disabled = false;
        }
    }

    // Guardar el nuevo estado del envío

    $("guardar-estado").addEventListener("click", async () => {
        if (!envioSeleccionado) return;

        const envio = envioSeleccionado.dataset;
        const nuevo = $("nuevo-estado").value;
        const notas = $("notas-estado").value.trim();
        const boton = $("guardar-estado");

        if (nuevo === envio.estado) {
            return Vanabby.toast("El envío ya tiene ese estado.", "error");
        }

        boton.disabled = true;
        let pagoRegistrado = false;

        try {
            if (nuevo === "Entregado") {
                if (!Number(envio.empleadoId)) {
                    throw new Error("Asigna primero un repartidor.");
                }

                const pagos = await Vanabby.api.get("/pagos");
                const venta = pagos.find(p =>
                    p.pedidoId === Number(envio.pedidoId)
                );

                if (!venta || venta.estadoVentaId === 4) {
                    throw new Error("No hay una venta válida asociada al pedido.");
                }

                const saldo = Number(venta.saldo);

                if (D.aCentavos(saldo) !== saldoDeEnvio(envioSeleccionado)) {
                    Vanabby.cerrarModalBootstrap(modalEstado);
                    await cargarEnviosReales();
                    throw new Error("El saldo cambió. Abre nuevamente el envío.");
                }

                if (saldo > 0) {
                    const tipo = tipoCobro();

                    if (tipo === "transferencia" && !val("cobro-referencia")) {
                        throw new Error("Escribe la referencia de la transferencia.");
                    }

                    const cobro = cobroEnvio();

                    if (cobro.error || cobro.incompleto) {
                        throw new Error(cobro.error || "El pago está incompleto.");
                    }

                    const sesion = Vanabby.sesion.actual();
                    const empleadoId = Number(
                        sesion?.empleadoId ?? sesion?.empleado_id
                    );

                    if (!empleadoId) {
                        throw new Error("Inicia sesión con una cuenta real.");
                    }

                    await Vanabby.api.post("/pagos", {
                        ventaId: venta.ventaId,
                        metodoPagoId: {
                            efectivo: 1,
                            tarjeta: 2,
                            transferencia: 3
                        }[tipo],
                        tipo: "liquidar",
                        monto: saldo,
                        empleadoId
                    });

                    pagoRegistrado = true;
                }
            }

            await Vanabby.api.patch(
                `/envios/${envio.envioId}/estado`,
                { estado: nuevo, notas: notas || null }
            );

            Vanabby.cerrarModalBootstrap(modalEstado);
            await cargarEnviosReales();

            Vanabby.toast("Estado del envío actualizado.", "ok");

        } catch (error) {
            if (pagoRegistrado) {
                Vanabby.cerrarModalBootstrap(modalEstado);
                await cargarEnviosReales();

                Vanabby.toast(
                    "Pago registrado, pero no se actualizó el envío: " + error.message,
                    "error"
                );
            } else {
                Vanabby.toast(error.message, "error");
            }
        } finally {
            boton.disabled = false;
        }
    });

    // Evitar el envío convencional de formularios HTML

    Vanabby.bloquearEnvios();

    // Inicialización

    async function cargarEnviosReales() {
        document.querySelector('[data-ir="registrar"]').disabled = true;

        try {
            const [envios, pedidos, clientes, repartidores, pagos] =
                await Promise.all([
                    Vanabby.api.get("/envios"),
                    Vanabby.api.get("/ventas/pedidos"),
                    Vanabby.api.get("/clientes"),
                    Vanabby.api.get("/empleados"),
                    Vanabby.api.get("/pagos")
                ]);

            pedidosBD = pedidos;
            clientesBD = clientes;
            repartidoresBD = repartidores;
            pagosBD = pagos;

            tablaEnvios.replaceChildren();

            for (const e of envios) {
                const fecha = e.fecha_entrega_programada ?? "";
                const pago = pagosBD.find(p => p.pedidoId === e.pedido_id);

                const codigo = `PED-${String(e.pedido_id).padStart(4, "0")}`;

                const fila = document.createElement("tr");
                fila.innerHTML = `
                    <td class="fw-semibold"></td>
                    <td></td><td></td><td></td><td></td>
                    <td><span class="badge"></span></td>
                    <td>
                        <div class="d-flex gap-1">
                            <button type="button" class="btn btn-light btn-sm btn-solo-icono"
                                data-ir="detalle" title="Ver envío">
                                <i class="bi bi-eye"></i>
                            </button>
                            <button type="button" class="btn btn-light btn-sm btn-solo-icono"
                                data-ir="editar" title="Editar envío">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button type="button" class="btn btn-light btn-sm btn-solo-icono"
                                data-bs-toggle="modal"
                                data-bs-target="#modal-estado-envio"
                                title="Actualizar estado">
                                <i class="bi bi-arrow-repeat"></i>
                            </button>
                        </div>
                    </td>`;

                fila.children[0].textContent = `#${codigo}`;

                pintarFila(fila, {
                    id: codigo,
                    envioId: String(e.envio_id),
                    pedidoId: String(e.pedido_id),
                    direccionId: String(e.direccion_id),
                    empleadoId: String(e.empleado_id ?? ""),
                    cliente: e.cliente ?? "",
                    direccion: e.direccion ?? "",
                    telefono: e.telefono ?? "",
                    repartidor: e.empleado ?? "",
                    estado: e.estado ?? "",
                    observaciones: e.notas ?? "",
                    fecha: fecha.slice(0, 10),
                    hora: fecha.slice(11, 16),
                    costo: String(e.costo_envio ?? 0),
                    lat: String(e.latitud ?? ""),
                    lng: String(e.longitud ?? ""),
                    cp: e.cp ?? "",
                    colonia: e.colonia ?? "",
                    ciudad: e.ciudad ?? "",
                    estado_geo: e.estado_geo ?? "",
                    fechaSalida: e.fecha_salida ?? "",
                    fechaEntregaReal: e.fecha_entrega_real ?? "",
                    ...(pago ? {
                        total: String(pago.total),
                        pagado: String(pago.pagado),
                        ventaId: String(pago.ventaId)
                    } : {})
                });

                tablaEnvios.append(fila);
            }

            const estados = {
                "Pendientes": "Pendiente",
                "En camino": "En camino",
                "Entregados": "Entregado"
            };

            document.querySelectorAll("article h2").forEach(h => {
                const estado = estados[h.textContent.trim()];
                const contador = h.closest("article").querySelector("strong");

                if (estado && contador) {
                    contador.textContent = envios.filter(e => e.estado === estado).length;
                }
            });

            envioSeleccionado = filasEnvios()[0] ?? null;
            document.querySelector('[data-ir="registrar"]').disabled = false;
            filtrarEnvios();

        } catch (error) {
            contadorEnvios.textContent = "Error al consultar los envíos";
            Vanabby.toast(error.message, "error");
        }
    }

    cargarEnviosReales();
})();
