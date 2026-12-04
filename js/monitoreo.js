/* ===== Monitoreo ===== */
(() => {
  "use strict";

  const { $, escapar } = Vanabby;
  const cada = (lista, plantilla) => lista.map(plantilla).join("");

  /* =====================================================
     DATOS DE EJEMPLO (sustituir por llamadas a la API)
     ===================================================== */
  const kpisPedidosPorPeriodo = {
    hoy:    { pend: 5,  prep: 6,  ruta: 3,  inc: 1,  efi: 98.5, entreg: 13,  cancel: 0,  retraso: 1,  prom: "~32 min" },
    semana: { pend: 12, prep: 18, ruta: 9,  inc: 3,  efi: 96.8, entreg: 87,  cancel: 2,  retraso: 5,  prom: "~35 min" },
    mes:    { pend: 31, prep: 40, ruta: 22, inc: 9,  efi: 95.4, entreg: 342, cancel: 11, retraso: 19, prom: "~38 min" },
  };

  const tracking = [
    { folio: "#PD-1052", cliente: "Ana García", hora: "14:45", estado: "En camino", conductor: "E. Torres" },
    { folio: "#PD-1054", cliente: "Luis Mendoza", hora: "15:00", estado: "Listo", conductor: "R. Pérez" },
    { folio: "#PD-1056", cliente: "Sofía Martínez", hora: "15:30", estado: "En cocina", conductor: "E. Torres" },
    { folio: "#PD-1058", cliente: "Diego Flores", hora: "16:00", estado: "En cocina", conductor: "R. Pérez" },
    { folio: "#PD-1060", cliente: "Valeria Cruz", hora: "16:30", estado: "Pendiente", conductor: "Sin asignar" },
  ];
  const claseEstado = { "En camino": "badge-lilac", "Listo": "badge-green", "En cocina": "badge-orange", "Pendiente": "badge-orange" };

  const ranking = [
    { nombre: "Red Velvet", icono: "<i class='bi bi-cake2'></i>", cat: "Pasteles", ventas: 42, stock: 70 },
    { nombre: "Chocolate intenso", icono: "<i class='bi bi-cake'></i>", cat: "Pasteles", ventas: 32, stock: 50 },
    { nombre: "Cupcake de vainilla", icono: "<i class='bi bi-cup-hot'></i>", cat: "Individual", ventas: 26, stock: 35 },
    { nombre: "Tarta de limón", icono: "<i class='bi bi-pie-chart'></i>", cat: "Tartas", ventas: 0, stock: 0 },
  ];
  const materiaCritica = [["Harina", 15], ["Mantequilla", 10], ["Huevos", 8]];
  const porCaducar = [["Crema para batir", "15 Oct 2026", "2 días"], ["Fresa fresca", "16 Oct 2026", "3 días"]];

  const resenas = [
    { ini: "AG", nombre: "Ana García", tiempo: "Hace 20 min", texto: "El Red Velvet tiene un sabor increíble… ¡Mi favorito!" },
    { ini: "LM", nombre: "Luis Mendoza", tiempo: "Hace 1 hora", texto: "Llegó puntual y en perfecto estado. Excelente atención." },
    { ini: "SM", nombre: "Sofía Martínez", tiempo: "Hace 2 horas", texto: "El pastel personalizado quedó hermoso y delicioso." },
  ];

  const ventasPorPeriodo = {
    hoy:    { etiquetas: ["8h", "10h", "12h", "14h", "16h", "18h", "20h"], valores: [3200, 6800, 9400, 11200, 8700, 5300, 3900], total: 48500 },
    semana: { etiquetas: ["7 Oct", "8 Oct", "9 Oct", "10 Oct", "11 Oct", "12 Oct", "13 Oct"], valores: [32000, 35800, 40100, 49500, 51200, 44800, 48500], total: 298900 },
    mes:    { etiquetas: ["Sem 1", "Sem 2", "Sem 3", "Sem 4"], valores: [262000, 281500, 290300, 298900], total: 1132700 },
  };

  /* Intensidad 0-4 por día (Lun-Dom) y franja horaria (8h..22h) */
  const demanda = [
    [0, 1, 1, 2, 2, 1, 1, 0], [0, 1, 2, 2, 2, 1, 1, 0], [0, 1, 2, 3, 2, 2, 1, 0],
    [1, 2, 3, 4, 4, 3, 2, 1], [1, 2, 3, 4, 4, 4, 3, 1], [1, 2, 2, 3, 3, 2, 2, 1], [0, 1, 1, 2, 2, 1, 1, 0],
  ];
  const dias = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const horas = ["08 h", "10 h", "12 h", "14 h", "16 h", "18 h", "20 h", "22 h"];
  const coloresCalor = ["#f1edfb", "#ddd2f8", "#c1aef2", "#9b7cea", "#7c3aed"];

  /* Registros de ejemplo del mockup; debajo de ellos aparecen los reales que guardan los módulos. */
  const BITACORA_EJEMPLO = [
    { id: "AUD-8821", fecha: "13 Oct 2026", hora: "14:30", usuario: "P. M. Ramírez", rol: "Admin", modulo: "Productos", accion: "Editar precio", sensible: true,
      registro: "#PRD-001 Red Velvet", anterior: "$480.00 MXN", nuevo: "$520.00 MXN", ip: "192.168.1.45", dispositivo: "Chrome / Windows 11", titulo: "Modificación de Precio en Catálogo" },
    { id: "AUD-8820", fecha: "13 Oct 2026", hora: "14:15", usuario: "J. Hernández", rol: "Gerente", modulo: "Pagos", accion: "Cancelar pago", sensible: true,
      registro: "#PD-1045 Pedido", anterior: "Pagado", nuevo: "Cancelado", ip: "192.168.1.50", dispositivo: "Safari · iPad", titulo: "Cancelación de Pago" },
    { id: "AUD-8819", fecha: "13 Oct 2026", hora: "13:50", usuario: "C. Gómez", rol: "Repostero", modulo: "Pedidos", accion: "Cambio de estado", sensible: false,
      registro: "#PD-1052", anterior: "En preparación", nuevo: "Listo", ip: "192.168.1.52", dispositivo: "Chrome · Android", titulo: "Cambio de estado de pedido" },
    { id: "AUD-8818", fecha: "13 Oct 2026", hora: "12:10", usuario: "A. Ruiz", rol: "Marketing", modulo: "Productos", accion: "Crear cupón", sensible: false,
      registro: "Promoción Cupcakes", anterior: "—", nuevo: "Descuento 15%", ip: "192.168.1.60", dispositivo: "Chrome · Mac", titulo: "Creación de cupón" },
    { id: "AUD-8817", fecha: "13 Oct 2026", hora: "11:45", usuario: "E. Torres", rol: "Repartidor", modulo: "Envíos", accion: "Entrega confirmada", sensible: false,
      registro: "#ENV-018", anterior: "En camino", nuevo: "Entregado", ip: "192.168.1.75", dispositivo: "App · Android", titulo: "Entrega confirmada" },
  ];

  const bitacora = [...Vanabby.bitacora(), ...BITACORA_EJEMPLO];

  const historialCliente = [
    ["#PD-1052", "13 Oct 2026", "Red Velvet", "$1,500", "En camino"],
    ["#PD-1038", "06 Oct 2026", "Cupcakes × 12", "$720", "Entregado"],
    ["#PD-1012", "22 Sep 2026", "Red Velvet", "$1,500", "Entregado"],
    ["#PD-0981", "08 Sep 2026", "Pastel vainilla", "$1,250", "Entregado"],
  ];

  const proveedoresTiempo = [["Molinos del Sur", "2–3 días", 75, "#16a34a"], ["Harinera Central", "4–6 días", 50, "#f59e0b"], ["Trigos del Norte", "7–10 días", 28, "#dc2626"]];

  /* =====================================================
     NAVEGACIÓN ENTRE VISTAS (hash)
     ===================================================== */
  const vistas = [...document.querySelectorAll(".view")];

  function mostrarVista(id) {
    const destino = document.getElementById(id) ? id : "v-hub";
    vistas.forEach((v) => (v.hidden = v.id !== destino));
    $("tituloVista").textContent = $(destino).dataset.title;
    window.scrollTo({ top: 0 });
  }

  function ir(id) {
    if (location.hash === "#" + id) mostrarVista(id);
    else location.hash = id;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) ir(b.dataset.go);
  });
  window.addEventListener("hashchange", () => mostrarVista(location.hash.slice(1)));

  /* =====================================================
     2. PEDIDOS Y ENVÍOS
     ===================================================== */
  function renderKpisPedidos(periodo) {
    const k = kpisPedidosPorPeriodo[periodo] || kpisPedidosPorPeriodo.mes;
    $("pedOperacion").textContent = periodo === "hoy" ? "Operación de hoy · 13 Oct 2026" : periodo === "semana" ? "Últimos 7 días" : "Últimos 30 días";
    $("kpisPedidos").innerHTML = `
      <div class="card kpi"><div><small class="muted">Pendientes</small><div class="big">${k.pend}</div><small class="muted">Pedidos por confirmar</small></div><span class="ico"><i class='bi bi-clock' aria-hidden='true'></i></span></div>
      <div class="card kpi"><div><small class="muted">En preparación</small><div class="big">${k.prep}</div><small class="muted">Pedidos en cocina</small></div><span class="ico"><i class='bi bi-egg-fried' aria-hidden='true'></i></span></div>
      <div class="card kpi"><div><small class="muted">En camino</small><div class="big">${k.ruta}</div><small class="muted">Envíos en ruta</small></div><span class="ico"><i class='bi bi-truck' aria-hidden='true'></i></span></div>
      <div class="card kpi alert"><div><small class="red">Incidencias</small><div class="big red">${k.inc}</div><small class="red">Retraso por atender</small></div><span class="ico"><i class='bi bi-exclamation-triangle' aria-hidden='true'></i></span></div>`;
    $("efValor").textContent = k.efi + "%";
    $("efBar").style.width = k.efi + "%";
    $("efRing").style.setProperty("--p", k.efi);
    const stats = document.querySelectorAll("#v-pedidos .mini-stats b");
    [k.entreg, k.cancel, k.retraso, k.prom].forEach((v, i) => (stats[i].textContent = v));
  }

  function renderTracking() {
    const f = $("filtroTracking").value;
    const lista = tracking.filter((t) => !f || t.estado === f);
    $("tbodyTracking").innerHTML = lista.map((t) => `
      <tr>
        <td class="link">${escapar(t.folio)}</td><td>${escapar(t.cliente)}</td><td><b>${escapar(t.hora)}</b></td>
        <td><span class="badge ${claseEstado[t.estado] ?? ""}">• ${escapar(t.estado)}</span></td>
        <td class="${t.conductor === "Sin asignar" ? "muted" : ""}">${escapar(t.conductor)}</td>
        <td class="acc-cell">
          <button class="btn-icon" data-seguir="${escapar(t.folio)}" title="Ver seguimiento" aria-label="Ver seguimiento de ${escapar(t.folio)}"><i class='bi bi-eye' aria-hidden='true'></i></button>
          <div class="kebab"><button class="btn-icon" data-kebab="${escapar(t.folio)}" title="Más acciones" aria-label="Más acciones de ${escapar(t.folio)}" aria-haspopup="true"><i class='bi bi-three-dots-vertical' aria-hidden='true'></i></button>
            <div class="kebab-menu" data-menu="${escapar(t.folio)}" hidden>
              <button data-accion="seguir" data-folio="${escapar(t.folio)}">Ver seguimiento</button>
              <button data-accion="contactar" data-folio="${escapar(t.folio)}">Contactar al cliente</button>
              <button data-accion="reasignar" data-folio="${escapar(t.folio)}">Reasignar repartidor</button>
              <button data-accion="incidencia" data-folio="${escapar(t.folio)}">Reportar incidencia</button>
            </div></div>
        </td>
      </tr>`).join("");
    $("pieTracking").textContent = `Mostrando ${lista.length} de 14 pedidos activos`;
  }

  $("filtroTracking").addEventListener("change", renderTracking);
  function cerrarMenus() { document.querySelectorAll(".kebab-menu").forEach((m) => (m.hidden = true)); }
  document.addEventListener("click", (e) => { if (!e.target.closest(".kebab")) cerrarMenus(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenus(); });

  function abrirSeguimiento(folio) {
    const t = tracking.find((x) => x.folio === folio);
    document.getElementById("v-seguimiento").dataset.title = `Seguimiento en Tiempo Real ${t.folio}`;
    ir("v-seguimiento");
  }

  $("tbodyTracking").addEventListener("click", (e) => {
    const k = e.target.closest("[data-kebab]");
    if (k) {
      const menu = k.closest(".kebab").querySelector(".kebab-menu");
      const abierto = !menu.hidden;
      cerrarMenus();
      menu.hidden = abierto;
      return;
    }
    const a = e.target.closest("[data-accion]");
    if (a) {
      cerrarMenus();
      const t = tracking.find((x) => x.folio === a.dataset.folio);
      if (a.dataset.accion === "seguir") abrirSeguimiento(t.folio);
      if (a.dataset.accion === "contactar") Vanabby.toast(`Contactando a ${t.cliente}…`);
      if (a.dataset.accion === "reasignar") Vanabby.toast(`Reasignación de repartidor para ${t.folio} solicitada.`, "ok");
      if (a.dataset.accion === "incidencia") Vanabby.toast(`Incidencia registrada para ${t.folio}.`, "error");
      return;
    }
    const b = e.target.closest("[data-seguir]");
    if (b) abrirSeguimiento(b.dataset.seguir);
  });

  /* Estado de la sección Productos y Almacén (se declara aquí porque las pestañas de periodo lo usan) */
  let modoRanking = "mas";
  let periodoAlm = "hoy";

  /* Pestañas de periodo (compartido por varios módulos) */
  document.querySelectorAll("[data-periodo-group]").forEach((grupo) => {
    grupo.addEventListener("click", (e) => {
      const b = e.target.closest("[data-periodo]");
      if (!b) return;
      grupo.querySelectorAll("button").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      // "Personalizado" usa de momento los datos del mes hasta conectar un selector de fechas
      const p = b.dataset.periodo === "custom" ? "mes" : b.dataset.periodo;
      if (grupo.dataset.periodoGroup === "pedidos") renderKpisPedidos(p);
      if (grupo.dataset.periodoGroup === "clientes") renderVentas(p);
      if (grupo.dataset.periodoGroup === "almacen") { periodoAlm = p; renderRanking(); }
    });
  });

  /* =====================================================
     3. PRODUCTOS Y ALMACÉN
     ===================================================== */
  const factorAlm = { hoy: 1, semana: 6.5, mes: 27 };
  const etiquetaAlm = { hoy: "hoy", semana: "esta semana", mes: "este mes" };

  function renderRanking() {
    const cat = $("filtroCat").value;
    const fa = factorAlm[periodoAlm];
    let lista = ranking.filter((r) => !cat || r.cat === cat).map((r) => ({ ...r, ventas: Math.round(r.ventas * fa) }));
    $("topUds").textContent = `${Math.round(42 * fa)} uds. ${etiquetaAlm[periodoAlm]}`;
    lista = [...lista].sort((a, b) => (modoRanking === "mas" ? b.ventas - a.ventas : a.ventas - b.ventas));
    $("tbodyRanking").innerHTML = lista.map((r) => `
      <tr>
        <td><div class="prod-cell"><span class="thumb">${r.icono}</span>${escapar(r.nombre)}</div></td>
        <td class="muted">${escapar(r.cat)}</td>
        <td><b>${r.ventas} uds.</b></td>
        <td>${r.stock === 0 ? `<span class="badge badge-red">• Agotado</span>` :
          `<div class="stock-bar"><div class="bar"><i style="width:${r.stock}%"></i></div><small>${r.stock}%</small></div>`}</td>
        <td><button class="link" data-analitica="${escapar(r.nombre)}">Ver Analítica →</button></td>
      </tr>`).join("");
  }

  $("filtroCat").addEventListener("change", renderRanking);
  $("tabsRanking").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rank]");
    if (!b) return;
    modoRanking = b.dataset.rank;
    $("tabsRanking").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    renderRanking();
  });
  $("tbodyRanking").addEventListener("click", (e) => {
    if (e.target.closest("[data-analitica]")) ir("v-consumo");
  });

  function renderAlmacenLateral() {
    $("materiaCritica").innerHTML = materiaCritica.map(([n, p]) => `
      <div class="mp-row"><div class="row-between"><span>${escapar(n)}</span><b class="red">${p}%</b></div><div class="bar"><i style="width:${p}%"></i></div></div>`).join("");
    $("porCaducar").innerHTML = porCaducar.map(([n, f, d]) => `
      <div class="cad-row"><div><b>${escapar(n)}</b><br><small class="muted">${escapar(f)}</small></div><span class="badge badge-orange">• ${escapar(d)}</span></div>`).join("");
  }

  /* =====================================================
     4. CLIENTES Y RESEÑAS
     ===================================================== */
  function renderResenas() {
    $("listaResenas").innerHTML = resenas.map((r) => `
      <div class="resena"><div class="avatar-sm">${escapar(r.ini)}</div>
        <div><b>${escapar(r.nombre)}</b> <span class="stars">★★★★★</span> <small class="muted">${escapar(r.tiempo)}</small><br><span class="small">${escapar(r.texto)}</span></div></div>`).join("");
  }

  function renderVentas(periodo = "semana") {
    const d = ventasPorPeriodo[periodo];
    const max = Math.max(...d.valores);
    const ultimo = d.valores.length - 1;
    $("ventasTotal").textContent = `${periodo === "hoy" ? "Hoy" : periodo === "semana" ? "Últimos 7 días" : "Último mes"} · ${Vanabby.moneda(d.total, 0)} MXN`;
    $("chartVentas").innerHTML = d.valores.map((v, i) => `
      <div class="col ${i === ultimo ? "hoy" : ""}" title="${escapar(d.etiquetas[i])}: ${Vanabby.moneda(v)}">
        <span>${(v / 1000).toFixed(1)}k</span><i style="height:${(v / max) * 100}%"></i><span>${escapar(d.etiquetas[i])}</span></div>`).join("");
    $("ventasHoy").textContent = `Hoy: ${Vanabby.moneda(ventasPorPeriodo.hoy.total, 0)} MXN`;
  }

  function renderHeatmap() {
    let html = `<div class="heat"><span></span>${horas.map((h) => `<span style="text-align:center">${h}</span>`).join("")}`;
    demanda.forEach((fila, i) => {
      html += `<span>${dias[i]}</span>` + fila.map((n, j) => `<div class="c" style="background:${coloresCalor[n]}" title="${dias[i]} ${horas[j]}: nivel ${n}/4"></div>`).join("");
    });
    html += `</div><div class="heat-leyenda">Menor ${coloresCalor.map((c) => `<i style="background:${c}"></i>`).join("")} Mayor</div>`;
    $("heatmap").innerHTML = html;
  }

  /* =====================================================
     5. AUDITORÍA
     ===================================================== */
  let soloSensibles = false;

  function llenarFiltrosAud() {
    [...new Set(bitacora.map((b) => b.rol))].forEach((r) => $("audRol").insertAdjacentHTML("beforeend", `<option>${escapar(r)}</option>`));
    [...new Set(bitacora.map((b) => b.modulo))].forEach((m) => $("audModulo").insertAdjacentHTML("beforeend", `<option>${escapar(m)}</option>`));
  }

  function filtrarBitacora() {
    const q = Vanabby.normalizar($("audBuscar").value);
    const coincide = (b) => [b.usuario, b.accion, b.registro].some((campo) => Vanabby.normalizar(campo).includes(q));
    return bitacora.filter((b) =>
      (!q || coincide(b)) &&
      (!$("audRol").value || b.rol === $("audRol").value) &&
      (!$("audModulo").value || b.modulo === $("audModulo").value) &&
      (!soloSensibles || b.sensible));
  }

  function renderBitacora() {
    const lista = filtrarBitacora();
    $("contSensibles").innerHTML = `<i class='bi bi-exclamation-triangle' aria-hidden='true'></i> ${bitacora.filter((b) => b.sensible).length} acciones sensibles hoy`;
    $("audResumen").textContent = `${Vanabby.fechaCorta()} · Últimos movimientos · ${lista.length} registros`;
    $("tbodyAud").innerHTML = lista.map((b) => `
      <tr class="${b.sensible ? "sensible" : ""}">
        <td>${escapar(b.fecha)}<br><small class="muted">${escapar(b.hora)} · #${escapar(b.id)}</small></td>
        <td>${escapar(b.usuario)}</td><td>${escapar(b.rol)}</td><td>${escapar(b.modulo)}</td>
        <td><span class="acc">${escapar(b.accion)}${b.sensible ? " ▲" : ""}</span></td>
        <td class="link">${escapar(b.registro)}</td>
        <td>${escapar(b.anterior)} → <b>${escapar(b.nuevo)}</b></td>
        <td>${escapar(b.ip)}</td><td>${escapar(b.dispositivo)}</td>
        <td><button class="btn-icon" data-inspeccionar="${escapar(b.id)}" title="Inspeccionar" aria-label="Inspeccionar registro ${escapar(b.id)}"><i class='bi bi-eye' aria-hidden='true'></i></button></td>
      </tr>`).join("") || `<tr><td colspan="10" class="muted" style="text-align:center;padding:24px">Sin resultados.</td></tr>`;
  }

  ["audBuscar", "audRol", "audModulo"].forEach((id) => $(id).addEventListener("input", renderBitacora));
  $("audSensibles").addEventListener("click", (e) => {
    soloSensibles = !soloSensibles;
    e.currentTarget.classList.toggle("activo", soloSensibles);
    renderBitacora();
  });

  $("tbodyAud").addEventListener("click", (e) => {
    const b = e.target.closest("[data-inspeccionar]");
    if (b) abrirInspeccion(bitacora.find((x) => x.id === b.dataset.inspeccionar));
  });

  function abrirInspeccion(r) {
    $("v-inspeccion").dataset.title = `Inspección de Registro #${r.id}`;
    $("inspAlerta").hidden = !r.sensible;
    $("inspAlerta").innerHTML = `<b><i class='bi bi-shield-check' aria-hidden='true'></i> Acción Sensible Registrada: ${escapar(r.titulo)}</b>`;
    $("inspTitulo").textContent = `${r.accion} · ${r.registro.replace(/^#\S+\s?/, "") || r.registro}`;
    $("inspSub").textContent = `Registro afectado: ${r.registro.split(" ")[0]} · Módulo: ${r.modulo}`;
    const dato = (t, v) => `<div class="dato"><small>${t}</small><b>${escapar(v)}</b></div>`;
    $("inspDatos").innerHTML = dato("Usuario", `${r.usuario} - ${r.rol}`) + dato("Fecha y hora", `${r.fecha}, ${r.hora}`) + dato("IP", r.ip) + dato("Dispositivo", r.dispositivo);
    $("inspValores").innerHTML = `<div class="valor ant"><small>Valor Anterior</small><b>${escapar(r.anterior)}</b></div><div class="valor nue"><small>Valor Nuevo</small><b>${escapar(r.nuevo)}</b></div>`;
    ir("v-inspeccion");
  }

  $("btnReportePDF").addEventListener("click", () => window.print());

  $("btnExportarBitacora").addEventListener("click", () => {
    const filas = [["ID", "Fecha", "Hora", "Usuario", "Rol", "Módulo", "Acción", "Registro", "Anterior", "Nuevo", "IP", "Dispositivo"],
      ...filtrarBitacora().map((b) => [b.id, b.fecha, b.hora, b.usuario, b.rol, b.modulo, b.accion, b.registro, b.anterior, b.nuevo, b.ip, b.dispositivo])];
    /* Un valor que empiece con = + - @ se interpretaría como fórmula en Excel: se antepone un apóstrofo. */
    const celda = (c) => {
      const texto = String(c);
      return `"${(/^[=+\-@\t\r]/.test(texto) ? "'" + texto : texto).replace(/"/g, '""')}"`;
    };
    const csv = filas.map((f) => f.map(celda).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "bitacora_vanabby.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    Vanabby.toast("Bitácora exportada (CSV).", "ok");
  });

  /* =====================================================
     6. DETALLE: CONSUMO (gráfica SVG sin librerías)
     ===================================================== */
  function renderConsumo() {
    const W = 520, H = 220, mx = 40, my = 16, maxY = 60;
    const n = 30;
    const sx = (i) => mx + (i / (n - 1)) * (W - mx - 10);
    const sy = (v) => H - 28 - (v / maxY) * (H - 28 - my);
    const datos = Array.from({ length: n }, (_, i) => 14 + Math.sin(i * 1.7) * 1.4 + Math.cos(i * 0.9) * 0.9);
    const puntos = datos.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
    const ejes = [0, 15, 30, 45, 60].map((v) => `<line x1="${mx}" x2="${W - 10}" y1="${sy(v)}" y2="${sy(v)}" stroke="#eceaf3"/><text x="${mx - 6}" y="${sy(v) + 3}" font-size="9" text-anchor="end" fill="#888">${v} kg</text>`).join("");
    const fechas = ["14 Sep", "20 Sep", "27 Sep", "4 Oct", "11 Oct", "13 Oct"];
    const etiquetas = fechas.map((f, i) => `<text x="${sx(Math.round((i / 5) * (n - 1)))}" y="${H - 10}" font-size="9" text-anchor="middle" fill="#888">${f}</text>`).join("");
    $("chartConsumo").innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Consumo histórico de harina">
        ${ejes}
        <line x1="${mx}" x2="${W - 10}" y1="${sy(50)}" y2="${sy(50)}" stroke="#dc2626" stroke-dasharray="5 4"/>
        <text x="${W - 12}" y="${sy(50) - 5}" font-size="9" text-anchor="end" fill="#dc2626">Umbral de reorden: 50 kg</text>
        <polyline points="${puntos}" fill="none" stroke="#7c5cf0" stroke-width="2"/>
        ${etiquetas}
      </svg>`;
    $("autonomia").textContent = (15 / 12).toFixed(1) + " días";
    $("proveedoresTiempo").innerHTML = proveedoresTiempo.map(([n, t, p, c]) => `
      <div class="prov-row"><div class="row-between"><b>${escapar(n)}</b><b style="color:${escapar(c)}">${escapar(t)}</b></div><div class="bar"><i style="width:${p}%;background:${escapar(c)}"></i></div></div>`).join("");
  }

  /* =====================================================
     7. DETALLE: CLIENTE
     ===================================================== */
  function renderCliente() {
    $("tbodyHistorial").innerHTML = historialCliente.map(([f, d, i, m, s]) => `
      <tr><td class="link">${escapar(f)}</td><td>${escapar(d)}</td><td>${escapar(i)}</td><td><b>${escapar(m)}</b></td>
      <td><span class="badge ${s === "Entregado" ? "badge-green" : "badge-lilac"}">• ${escapar(s)}</span></td></tr>`).join("");
    const pts = [3.7, 4.2, 4.8, 5, 5, 5];
    const W = 220, H = 110;
    const sx = (i) => 22 + (i / 5) * (W - 32);
    const sy = (v) => H - 20 - ((v - 3) / 2) * (H - 36);
    $("chartRating").innerHTML = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}">
      ${[3, 4, 5].map((v) => `<line x1="22" x2="${W - 8}" y1="${sy(v)}" y2="${sy(v)}" stroke="#eceaf3"/><text x="16" y="${sy(v) + 3}" font-size="8" text-anchor="end" fill="#888">${v}</text>`).join("")}
      <polyline fill="none" stroke="#7c5cf0" stroke-width="2" points="${pts.map((v, i) => `${sx(i)},${sy(v)}`).join(" ")}"/>
      ${["Feb", "Abr", "Jun", "Ago", "Oct"].map((m, i) => `<text x="${sx(i + (i === 4 ? 1 : 0))}" y="${H - 4}" font-size="8" text-anchor="middle" fill="#888">${m}</text>`).join("")}</svg>`;
  }

  /* =====================================================
     8. DETALLE: SEGUIMIENTO
     ===================================================== */
  function renderTimeline() {
    const pasos = [["Recibido", "10:00", "hecho", "Recibido → Cocina: 1 h 30 min"], ["En Cocina", "11:30", "hecho", "Cocina → Ruta: 2 h 30 min"], ["En Ruta", "14:00", "actual", ""], ["Entrega Estimada", "14:45", "", ""]];
    $("timeline").innerHTML = pasos.map(([n, h, c, t]) => `<div class="t-step ${c}"><i>${c === "hecho" ? "✓" : ""}</i><b>${escapar(n)}</b><br>${escapar(h)}${t ? `<small class="t-tiempo">${escapar(t)}</small>` : ""}</div>`).join("");
  }

  /* Pequeña animación del repartidor sobre la ruta.
     Usa requestAnimationFrame: el navegador la pausa en pestañas ocultas,
     y además se omite el trabajo mientras la vista de seguimiento no se ve. */
  function animarCamion() {
    const ruta = [[35, 150], [35, 110], [105, 110], [105, 70], [235, 70], [235, 25]];
    const camion = $("camion"), velo = $("velocidad"), icono = $("camionIco"), vista = $("v-seguimiento");
    const INTERVALO_MS = 120;
    let segmento = 2, avance = 0, ultimo = 0;

    function paso(ahora) {
      requestAnimationFrame(paso);
      if (vista.hidden || ahora - ultimo < INTERVALO_MS) return;
      ultimo = ahora;

      avance += 0.04;
      if (avance >= 1) {
        avance = 0;
        segmento = segmento >= ruta.length - 2 ? 1 : segmento + 1;
      }
      const [x1, y1] = ruta[segmento], [x2, y2] = ruta[segmento + 1];
      const x = x1 + (x2 - x1) * avance, y = y1 + (y2 - y1) * avance;
      camion.setAttribute("cx", x);
      camion.setAttribute("cy", y);
      if (icono) icono.setAttribute("transform", `translate(${x - 6} ${y - 3})`);
      velo.textContent = 28 + Math.round(Math.sin(Date.now() / 1500) * 4 + 4) + " km/h";
    }
    requestAnimationFrame(paso);
  }

  /* =====================================================
     INICIO
     ===================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    renderKpisPedidos("hoy");
    renderTracking();
    renderRanking();
    renderAlmacenLateral();
    renderResenas();
    renderVentas("semana");
    renderHeatmap();
    llenarFiltrosAud();
    renderBitacora();
    renderConsumo();
    renderCliente();
    renderTimeline();
    animarCamion();
    mostrarVista(location.hash.slice(1) || "v-hub");
  });
})();
