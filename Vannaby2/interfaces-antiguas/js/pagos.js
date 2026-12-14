/* ===== Pagos ===== */
(() => {
    "use strict";

    const { $, normalizar, moneda } = Vanabby;

    const formularioPago = $("formulario-pago");
    const requiereFactura = $("requiere-factura");
    const camposFactura = $("campos-factura");

    const buscarPago = $("buscar-pago");
    const filtroPagos = $("filtro-pagos");
    const tablaPagos = $("tabla-pagos");
    const filasPagos = () => [...tablaPagos.querySelectorAll(".fila-pago")];
    // La primera fila sirve de plantilla para los pagos nuevos (conserva sus botones).
    const plantillaFila = tablaPagos.querySelector(".fila-pago")?.cloneNode(true) ?? null;
    let pagoSeleccionado = null;

    const conteoReal = $("conteo-real");
    const diferenciaCaja = $("diferencia-caja");
    const diferenciaFinal = $("diferencia-final");

    // Efectivo que el sistema espera encontrar en caja (dato de ejemplo).
    const EFECTIVO_ESPERADO = 16100;

    const NOMBRES_METODO = {
        tarjeta: "Tarjeta",
        efectivo: "Efectivo",
        transferencia: "Transferencia"
    };

    const SIN_RFC = "No especificado";

    const metodoSeleccionado = () =>
        document.querySelector('input[name="metodo-pago"]:checked');

    // Fecha del turno (la fecha de la barra superior la pinta common.js)

    const fechaTurno = new Intl.DateTimeFormat("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(new Date());

    document.querySelectorAll(".fecha-turno").forEach((elemento) => {
        elemento.textContent = fechaTurno;
    });

    // Navegación entre pantallas

    document.addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-ir]");

        if (!boton) return;

        // Para cerrar caja primero se debe capturar el conteo de efectivo.
        const cierraCaja = boton.id === "cerrar-caja";

        if (cierraCaja && conteoReal.value.trim() === "") {
            return Vanabby.toast("Captura el conteo real de efectivo antes de cerrar la caja.", "error");
        }

        Vanabby.cambiarVista("vista-pagos", boton.dataset.ir);

        if (cierraCaja) anunciarCierreDeCaja();
    });

    // Búsqueda y filtros del historial

    function filtrarPagos() {
        const filas = filasPagos();
        const busqueda = normalizar(buscarPago.value);
        const estado = filtroPagos.value;

        const visibles = Vanabby.filtrarFilas(filas, (fila) => {
            const coincideEstado = estado === "todos" || fila.dataset.estado === estado;

            return coincideEstado && normalizar(fila.textContent).includes(busqueda);
        });

        $("contador-pagos").textContent = `Mostrando ${visibles} transacciones`;
        $("sin-pagos").hidden = visibles !== 0;
    }

    buscarPago.addEventListener("input", filtrarPagos);
    filtroPagos.addEventListener("change", filtrarPagos);

    // Mostrar campos según el método seleccionado

    function actualizarMetodoPago() {
        const seleccionado = metodoSeleccionado()?.value;

        document.querySelectorAll("[data-campos-metodo]").forEach((grupo) => {
            grupo.classList.toggle("d-none", grupo.dataset.camposMetodo !== seleccionado);
        });
    }

    document.querySelectorAll('input[name="metodo-pago"]').forEach((opcion) => {
        opcion.addEventListener("change", actualizarMetodoPago);
    });

    // Mostrar u ocultar datos fiscales

    function actualizarFactura() {
        camposFactura.classList.toggle("d-none", !requiereFactura.checked);
    }

    requiereFactura.addEventListener("change", actualizarFactura);

    // ===== Datos del pago =====

    const MESES = Vanabby.meses.map((mes) => mes.toLowerCase());
    const RFC_VALIDO = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i;

    // El total sale del resumen de la compra (ej. "Total a pagar: $4,200.00 MXN").
    const resumenTotal = document.querySelector("#vista-nuevo h3")?.textContent ?? "";
    const TOTAL_A_PAGAR = Number((resumenTotal.match(/\$\s*([\d,]+(?:\.\d+)?)/)?.[1] ?? "0").replace(/,/g, ""));
    const CLIENTE_PEDIDO = document.querySelector('#vista-nuevo [aria-label="Cliente del pedido"] strong')?.textContent.trim() ?? "Cliente";
    const PEDIDO_TEXTO = document.querySelector("#vista-nuevo .badge")?.textContent.trim() ?? "";

    const valor = (id) => $(id).value.trim();

    // Devuelve el mensaje del primer problema, o "" si todo está bien.
    function validarPago(metodo) {
        if (metodo === "tarjeta") {
            if (valor("numero-tarjeta").replace(/\D/g, "").length !== 16) return "El número de tarjeta debe tener 16 dígitos.";
            if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(valor("vencimiento"))) return "El vencimiento debe tener el formato MM/AA.";
            if (!/^\d{3,4}$/.test(valor("codigo-seguridad"))) return "El código de seguridad debe tener 3 o 4 dígitos.";
            if (!valor("titular")) return "Escribe el nombre del titular de la tarjeta.";
        } else if (metodo === "efectivo") {
            const recibido = Number(valor("efectivo-recibido"));

            if (!recibido) return "Indica el efectivo recibido.";
            if (recibido < TOTAL_A_PAGAR) return `El efectivo recibido no cubre el total (${moneda(TOTAL_A_PAGAR)}).`;
        } else if (metodo === "transferencia") {
            if (!valor("referencia-transferencia")) return "Escribe la referencia de la transferencia.";
        } else {
            return "Selecciona un método de pago.";
        }

        if (requiereFactura.checked) {
            if (!RFC_VALIDO.test(valor("pago-rfc")) || ![12, 13].includes(valor("pago-rfc").length)) return "El RFC para la factura no es válido.";
            if (!valor("pago-razon-social")) return "Escribe la razón social para la factura.";
        }

        return "";
    }

    function textoFechaHora(fecha = new Date()) {
        const hora = `${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;

        return `${String(fecha.getDate()).padStart(2, "0")} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}, ${hora}`;
    }

    function siguienteFolio() {
        const mayor = Math.max(0, ...filasPagos().map((fila) => Number(fila.children[0].textContent.replace(/\D/g, "")) || 0));

        return `#PB-${String(mayor + 1).padStart(4, "0")}`;
    }

    // Agrega el pago al historial (arriba, por ser el más reciente).

    function registrarPago(metodoNombre, pagado) {
        if (!plantillaFila) return null;

        const fila = plantillaFila.cloneNode(true);
        const celdas = fila.children;
        const etiqueta = celdas[5].querySelector(".badge");

        fila.dataset.cliente = CLIENTE_PEDIDO;
        fila.dataset.estado = pagado ? "pagado" : "pendiente";

        celdas[0].textContent = siguienteFolio();
        celdas[1].textContent = CLIENTE_PEDIDO;
        celdas[2].textContent = textoFechaHora();
        celdas[3].textContent = metodoNombre;
        celdas[4].textContent = `${moneda(TOTAL_A_PAGAR)} MXN`;

        etiqueta.textContent = pagado ? "● Pagado" : "● Pendiente";
        etiqueta.className = `badge ${pagado ? "estado-pagado" : "estado-pendiente"}`;

        tablaPagos.prepend(fila);
        pagoSeleccionado = fila;

        return fila;
    }

    // Confirmación del pago

    formularioPago.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const metodoClave = metodoSeleccionado()?.value;
        const error = validarPago(metodoClave);

        if (error) return Vanabby.toast(error, "error");

        const metodo = NOMBRES_METODO[metodoClave];
        const rfc = valor("pago-rfc") || SIN_RFC;

        // Una transferencia queda pendiente hasta confirmar el depósito.
        const fila = registrarPago(metodo, metodoClave !== "transferencia");

        $("metodo-confirmado").textContent = metodo;

        document.querySelectorAll(".metodo-ticket").forEach((elemento) => {
            elemento.textContent = metodo;
        });

        $("rfc-confirmado").textContent = rfc;
        $("rfc-modal").textContent = rfc;

        filtrarPagos();
        Vanabby.cambiarVista("vista-pagos", "exito");

        if (metodoClave === "efectivo") {
            const cambio = Number(valor("efectivo-recibido")) - TOTAL_A_PAGAR;

            Vanabby.toast(`Pago registrado ${fila?.children[0].textContent ?? ""}. Cambio: ${moneda(cambio)}.`, "ok");
        } else if (metodoClave === "transferencia") {
            Vanabby.toast("Transferencia registrada: queda pendiente de confirmar el depósito.", "ok");
        } else {
            Vanabby.toast(`Pago con tarjeta registrado ${fila?.children[0].textContent ?? ""}.`, "ok");
        }

        formularioPago.reset();
        actualizarMetodoPago();
        actualizarFactura();
    });

    // ===== Ticket: muestra los datos de la fila elegida =====

    document.addEventListener("click", (evento) => {
        const fila = evento.target.closest(".fila-pago");

        if (fila && evento.target.closest("button")) pagoSeleccionado = fila;
    });

    const dineroDeFila = (fila) => Number(fila.children[4].textContent.replace(/[^\d.]/g, "")) || 0;

    $("modal-ticket").addEventListener("show.bs.modal", (evento) => {
        const fila = evento.relatedTarget?.closest(".fila-pago") ?? pagoSeleccionado;

        if (!fila) return;

        const total = dineroDeFila(fila);
        const subtotal = Math.round((total / 1.16) * 100) / 100;
        const iva = Math.round((total - subtotal) * 100) / 100;

        const ticket = document.querySelector("#modal-ticket .ticket");
        const [lineas, totales] = ticket.querySelectorAll("dl");
        const importes = totales.querySelectorAll("dd");

        ticket.querySelector("header p:last-child").textContent = fila.children[0].textContent;

        lineas.innerHTML = `<div><dt>Pedido de ${Vanabby.escapar(fila.children[1].textContent)}</dt><dd>${moneda(subtotal)}</dd></div>`;

        importes[0].textContent = moneda(subtotal);
        importes[1].textContent = moneda(iva);
        importes[2].textContent = `${moneda(total)} MXN`;
        importes[3].textContent = fila.children[3].textContent;
    });

    $("imprimir-ticket").addEventListener("click", () => {
        Vanabby.toast("Enviando el ticket a la impresora…");
        window.print();
    });

    $("imprimir-ticket-z").addEventListener("click", () => {
        Vanabby.toast("Enviando el ticket Z a la impresora…");
        window.print();
    });

    // ===== Factura: XML descargable y PDF por impresión =====

    $("descargar-factura-xml").addEventListener("click", () => {
        const fila = pagoSeleccionado ?? filasPagos()[0];

        if (!fila) return Vanabby.toast("No hay pagos para facturar.", "error");

        const folio = fila.children[0].textContent.trim();
        const total = dineroDeFila(fila).toFixed(2);
        const e = Vanabby.escapar;

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Documento ilustrativo: no es un CFDI timbrado ante el SAT -->
<Comprobante Folio="${e(folio.replace("#", ""))}" Fecha="${e(Vanabby.fechaISO())}" Moneda="MXN" Total="${total}" FormaPago="${e(fila.children[3].textContent)}">
  <Emisor Nombre="Repostería Vanabby"/>
  <Receptor Nombre="${e(fila.children[1].textContent)}" Rfc="${e($("rfc-modal").textContent.trim())}"/>
  <Conceptos>
    <Concepto Descripcion="Pedido ${e(folio)}" Importe="${total}"/>
  </Conceptos>
</Comprobante>
`;

        Vanabby.descargarTexto(`factura-${folio.replace("#", "")}.xml`, xml, "application/xml");
        Vanabby.toast(`Factura ${folio} descargada (XML).`, "ok");
    });

    $("descargar-factura-pdf").addEventListener("click", () => {
        Vanabby.toast('Elige "Guardar como PDF" en la ventana de impresión.');
        window.print();
    });

    // ===== Exportar el historial =====

    // "20 oct 2026, 14:30" → Date (o null si no se puede leer)
    function fechaDeTexto(texto) {
        const [, dia, mes, anio] = texto.match(/(\d{1,2})\s+([a-záéíóú]{3})\w*\s+(\d{4})/i) ?? [];
        const indice = MESES.indexOf((mes ?? "").toLowerCase());

        return indice < 0 ? null : new Date(Number(anio), indice, Number(dia));
    }

    $("confirmar-exportar").addEventListener("click", () => {
        const desde = Vanabby.fechaDesdeISO($("exportar-desde").value);
        const hasta = Vanabby.fechaDesdeISO($("exportar-hasta").value);

        if (!desde || !hasta) return Vanabby.toast("Indica el periodo del reporte.", "error");
        if (desde > hasta) return Vanabby.toast('La fecha "Desde" no puede ser posterior a "Hasta".', "error");

        // Columnas según los datos marcados: [etiqueta, índice de celda]
        const [cliente, historial, , monto, fecha, indicadores, metodo] =
            [...document.querySelectorAll("#modal-exportar fieldset:last-of-type input[type=checkbox]")].map((c) => c.checked);

        const columnas = [["Folio", 0]];

        if (cliente) columnas.push(["Cliente", 1]);
        if (fecha) columnas.push(["Fecha y hora", 2]);
        if (metodo) columnas.push(["Método de pago", 3]);
        if (monto) columnas.push(["Monto", 4]);
        if (historial) columnas.push(["Estado", 5]);

        const filas = filasPagos().filter((fila) => {
            const dia = fechaDeTexto(fila.children[2].textContent);

            return dia && dia >= desde && dia <= hasta;
        });

        if (!filas.length) return Vanabby.toast("No hay pagos en ese periodo.", "error");

        const datos = filas.map((fila) => columnas.map(([, i]) => fila.children[i].textContent.replace(/●/g, "").trim()));

        if (indicadores) {
            const pagado = filas.filter((f) => f.dataset.estado === "pagado").reduce((suma, f) => suma + dineroDeFila(f), 0);
            const total = filas.reduce((suma, f) => suma + dineroDeFila(f), 0);

            datos.push([], ["Total de transacciones", filas.length], ["Monto total", moneda(total)], ["Monto pagado", moneda(pagado)]);
        }

        const formato = document.querySelector('input[name="formato-exportacion"]:checked')?.value ?? "csv";
        const nombre = `pagos-${Vanabby.fechaISO(desde)}_${Vanabby.fechaISO(hasta)}`;
        const encabezado = columnas.map(([etiqueta]) => etiqueta);

        if (formato === "pdf") {
            Vanabby.toast('Elige "Guardar como PDF" en la ventana de impresión.');
            window.print();
        } else if (formato === "xlsx") {
            // Tabla HTML con extensión .xls: Excel la abre sin librerías externas.
            const celda = (t, tag = "td") => `<${tag}>${Vanabby.escapar(t)}</${tag}>`;
            const html = `<table><tr>${encabezado.map((t) => celda(t, "th")).join("")}</tr>${datos.map((f) => `<tr>${f.map((t) => celda(t)).join("")}</tr>`).join("")}</table>`;

            Vanabby.descargarTexto(`${nombre}.xls`, html, "application/vnd.ms-excel");
        } else {
            Vanabby.descargarTexto(`${nombre}.csv`, Vanabby.aCSV([encabezado, ...datos]), "text/csv");
        }

        Vanabby.cerrarModalBootstrap($("modal-exportar"));
        Vanabby.toast(`Reporte exportado: ${filas.length} transacciones.`, "ok");
    });

    // ===== Cierre de caja =====

    function anunciarCierreDeCaja() {
        const diferencia = Math.round(((Number(conteoReal.value) || 0) - EFECTIVO_ESPERADO) * 100) / 100;

        Vanabby.toast(
            diferencia === 0
                ? "Caja cerrada sin diferencias."
                : `Caja cerrada con una diferencia de ${moneda(diferencia)}.`,
            diferencia === 0 ? "ok" : "error"
        );
    }

    // Diferencia del corte de caja

    function actualizarDiferencia() {
        const cantidad = Number(conteoReal.value) || 0;

        // Se redondea a centavos para evitar residuos de punto flotante.
        const diferencia = Math.round((cantidad - EFECTIVO_ESPERADO) * 100) / 100;

        const texto = `${moneda(diferencia)} MXN`;
        const clase = `badge ${diferencia === 0 ? "estado-pagado" : "estado-cancelado"}`;

        diferenciaCaja.textContent = `● Diferencia: ${texto}`;
        diferenciaFinal.textContent = texto;

        diferenciaCaja.className = clase;
        diferenciaFinal.className = clase;
    }

    conteoReal.addEventListener("input", actualizarDiferencia);

    // Evitar envíos reales de formularios (el de pago se maneja arriba)

    Vanabby.bloquearEnvios(formularioPago);

    // Inicialización

    actualizarMetodoPago();
    actualizarFactura();
    actualizarDiferencia();
    filtrarPagos();
})();
