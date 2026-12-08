(() => {
    "use strict";

    const { $, escapar, moneda, api } = Vanabby;

    const esc = v => escapar(String(v ?? "—"));
    const dinero = v => v == null ? "—" : moneda(Number(v));
    const porcentaje = v => v == null ? "—" : `${(Number(v) * 100).toFixed(2)}%`;

    const formatoCantidad = new Intl.NumberFormat("es-MX", {
        maximumFractionDigits: 2
    });

    const cantidad = v => {
        if (v == null) return "—";
        const n = Number(v);
        if (n > 0 && n < 0.01) return "<0.01";
        return formatoCantidad.format(n);
    };

    const dias = [
        "", "Lunes", "Martes", "Miércoles",
        "Jueves", "Viernes", "Sábado", "Domingo"
    ];

    function tabla(titulo, columnas, filas, aviso = "Sin registros.") {
        return `
            <div class="card">
                <h3>${esc(titulo)}</h3>
                <div class="analitica-tabla">
                    <table class="table">
                        <thead>
                            <tr>${columnas.map(c => `<th>${esc(c)}</th>`).join("")}</tr>
                        </thead>
                        <tbody>
                            ${filas.length
                                ? filas.map(f => `<tr>${f.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")
                                : `<tr><td colspan="${columnas.length}">${esc(aviso)}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>`;
    }


    function indicadores(datos) {
        return `<div class="analitica-indicadores">
            ${datos.map(([titulo, valor, detalle]) => `
                <article class="card analitica-kpi">
                    <span class="muted">${esc(titulo)}</span>
                    <strong>${esc(valor)}</strong>
                    <small class="muted">${esc(detalle)}</small>
                </article>
            `).join("")}
        </div>`;
    }

    function barras(titulo, filas, maximo) {
        const max = Math.max(1, maximo);

        return `<article class="card">
            <h3>${esc(titulo)}</h3>
            <div class="analitica-barras">
                ${filas.length ? filas.map(f => `
                    <div class="analitica-barra">
                        <div class="analitica-barra-etiqueta">
                            <span>${esc(f.etiqueta)}</span>
                            <strong>${esc(f.texto)}</strong>
                        </div>
                        <progress max="${max}" value="${f.valor}"
                                  aria-label="${esc(f.etiqueta)}"></progress>
                        <small class="muted">${esc(f.detalle)}</small>
                    </div>
                `).join("") : "<p>Sin datos suficientes.</p>"}
            </div>
        </article>`;
    }

    async function cargar() {
        const secciones = [
            "proyeccion", "temporalidad", "asociacion",
            "rfm", "insumos", "anomalias"
        ];

        secciones.forEach(id => {
            $("analitica-" + id).textContent = "Consultando información...";
        });

        try {
            const [asociacion, rfm, insumos, anomalias, ventas] =
                await Promise.all([
                    api.get("/mineria/asociacion"),
                    api.get("/mineria/rfm"),
                    api.get("/mineria/pronostico-insumos"),
                    api.get("/mineria/anomalias"),
                    api.get("/mineria/proyeccion-ventas")
                ]);


            const v = ventas.proyeccion[0] ?? {};

            $("analitica-proyeccion").innerHTML = indicadores([
                ["Ingresos históricos", dinero(v.ventas_totales),
                 `${v.ventas_registradas ?? 0} ventas registradas`],
                ["Proyección a 7 días", dinero(v.proyeccion_7_dias),
                 "Estimación de ingresos"],
                ["Proyección a 15 días", dinero(v.proyeccion_15_dias),
                 "Estimación de ingresos"]
            ]) + `<p class="muted">
                Pronóstico basado en ${esc(v.dias_observados ?? 0)}
                días observados. Su precisión depende del historial disponible.
            </p>`;

            $("analitica-temporalidad").innerHTML = barras(
                "Comportamiento semanal",
                ventas.temporalidad.map(v => ({
                    etiqueta: dias[v.dia_semana],
                    valor: Number(v.promedio_diario),
                    texto: dinero(v.promedio_diario),
                    detalle: `${v.ventas} ventas · ${v.dias_observados} días observados`
                })),
                Math.max(1, ...ventas.temporalidad.map(v =>
                    Number(v.promedio_diario)))
            );

            $("analitica-asociacion").innerHTML = tabla(
                "Asociación de productos",
                ["Producto A", "Producto B", "Ventas conjuntas", "Soporte",
                 "Confianza A → B", "Confianza B → A", "Lift"],
                asociacion.map(a => [
                    a.producto_a, a.producto_b, a.ventas_juntas,
                    porcentaje(a.soporte), porcentaje(a.confianza_a_b),
                    porcentaje(a.confianza_b_a), a.lift_a_b
                ]),
                "Todavía no hay ventas conjuntas de productos distintos."
            );


            $("analitica-rfm").innerHTML = barras(
                "Segmentación de clientes — RFM",
                rfm.resumen.map(r => ({
                    etiqueta: r.segmento,
                    valor: Number(r.clientes),
                    texto: `${r.clientes} clientes`,
                    detalle: ""
                })),
                rfm.clientes.length
            ) + tabla(
                "Comportamiento de los clientes",
                ["Cliente", "Última compra", "Recencia (días)",
                 "Frecuencia", "Gasto acumulado", "Segmento"],
                rfm.clientes.map(c => [
                    c.cliente, c.ultima_compra, c.recencia_dias,
                    c.frecuencia, dinero(c.valor_monetario), c.segmento
                ])
            );

            $("analitica-insumos").innerHTML = tabla(
                "Pronóstico de insumos",
                ["Ingrediente", "Unidad", "Existencia", "Demanda 7 días",
                 "Compra sugerida", "Demanda 15 días", "Compra sugerida"],
                insumos.map(i => [
                    i.ingrediente, i.unidad_medida, cantidad(i.stock_disponible),
                    cantidad(i.pronostico_7_dias), cantidad(i.compra_sugerida_7_dias),
                    cantidad(i.pronostico_15_dias), cantidad(i.compra_sugerida_15_dias)
                ])
            );

            $("analitica-anomalias").innerHTML = tabla(
                "Alertas de inventario",
                ["Ingrediente", "Lote", "Cantidad", "Unidad", "Caducidad", "Alerta"],
                anomalias.inventario.map(i => [
                    i.ingrediente, i.numero_lote, cantidad(i.cantidad),
                    i.unidad_medida, i.fecha_caducidad, i.alerta
                ]),
                "No se detectaron lotes caducados o próximos a caducar."
            ) + tabla(
                "Anomalías en ventas",
                ["Fecha", "Venta real", "Promedio esperado", "Desviación (%)"],
                anomalias.ventas.map(v => [
                    v.fecha, dinero(v.monto_real),
                    dinero(v.promedio_esperado), v.desviacion_porcentual
                ]),
                "No se detectaron caídas anormales según el criterio aplicado."
            );

        } catch (error) {
            secciones.forEach(id => {
                $("analitica-" + id).textContent = "";
            });

            $("analitica-proyeccion").textContent = error.message;
        }
    }

    function activar() {
        if (location.hash === "#v-analitica") cargar();
    }

    window.addEventListener("hashchange", activar);
    activar();
})();
