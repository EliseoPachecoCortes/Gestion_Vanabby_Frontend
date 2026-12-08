import { registrarJsonCifrado } from '../../core/utils/cifrado';
import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Bitacora, Periodo, PeriodoTab, Tracking, VistaId } from '../../core/models/monitoreo.models';
import { AuthService } from '../../core/auth/auth.service';
import { VanabbyService } from '../../core/vanabby.service';
import { MonitoreoService } from './monitoreo.service';
import { Errores } from '../../core/utils/validaciones';

import {
  validarPeriodo,
  validarFolio,
  validarBusquedaAuditoriaCampos,
  validarOpcion,
} from './validaciones';

const TITULOS: Record<VistaId, string> = {
  'v-hub': 'Centro de Monitoreo Analítico VANABBY',
  'v-pedidos': 'Monitoreo de Pedidos y Envíos',
  'v-almacen': 'Monitoreo de Productos y Almacén',
  'v-clientes': 'Monitoreo de Clientes y Reseñas',
  'v-auditoria': 'Bitácora de Auditoría',
  'v-consumo': 'Analítica de Consumo - Harina de Trigo',
  'v-cliente-detalle': 'Analítica de Cliente - Ana García',
  'v-seguimiento': 'Seguimiento en Tiempo Real',
  'v-inspeccion': 'Inspección de Registro',
};

function fechaBitacoraISO(valor: string): string {
  const iso = valor.match(/^[0-9]{4}-[0-9]{2}-[0-9]{2}/)?.[0];
  if (iso) return iso;
  const mexicana = valor.match(/^([0-9]{1,2})[/-]([0-9]{1,2})[/-]([0-9]{4})$/);
  if (mexicana) {
    const [, dia, mes, anio] = mexicana;
    return `${anio}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
  }
  const fecha = new Date(valor);
  return Number.isFinite(fecha.getTime()) ? fecha.toISOString().slice(0, 10) : '';
}

/**
 * Estado de interfaz del tablero (vista activa, filtros, periodos) y datos derivados.
 * Se provee a nivel de MonitoreoPage: la página y las 9 vistas comparten la misma instancia.
 */
@Injectable()
export class MonitoreoStore implements OnDestroy {
  private v = inject(VanabbyService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private api = inject(MonitoreoService);
  private auth = inject(AuthService);

  readonly claseEstado: Record<string, string> = { 'En camino': 'badge-lilac', 'Listo': 'badge-green', 'En cocina': 'badge-orange', 'Pendiente': 'badge-orange' };

  readonly dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  readonly horas = ['08 h', '10 h', '12 h', '14 h', '16 h', '18 h', '20 h', '22 h'];
  readonly coloresCalor = ['#f1edfb', '#ddd2f8', '#c1aef2', '#9b7cea', '#7c3aed'];


  // Datos (señales del servicio) expuestos a las vistas
  readonly materiaCritica = this.api.materiaCritica;
  readonly porCaducar = this.api.porCaducar;
  readonly resenas = this.api.resenas;
  readonly demanda = this.api.demanda;
  readonly historialCliente = this.api.historialCliente;
  readonly proveedoresTiempo = this.api.proveedoresTiempo;
  readonly pasos = this.api.pasos;

  // =====================================================
  // NAVEGACIÓN ENTRE VISTAS (fragmento de la URL)
  // =====================================================
  vista = signal<VistaId>('v-hub');
  private tituloSeguimiento = signal(TITULOS['v-seguimiento']);
  tituloVista = computed(() => {
    const v = this.vista();
    if (v === 'v-seguimiento') return this.tituloSeguimiento();
    if (v === 'v-inspeccion') { const r = this.inspeccion(); return r ? `Inspección de Registro #${r.id}` : TITULOS[v]; }
    return TITULOS[v];
  });

  private fragSub?: { unsubscribe(): void };

  ir(id: VistaId) {
    if ((id === 'v-auditoria' || id === 'v-inspeccion') && !this.auth.tiene('AUDITORIAS_CONSULTAR')) {
      this.v.toast('Tu rol no tiene permiso para consultar la bitácora de auditoría.', 'error');
      return;
    }
    this.mostrarVista(id);
    this.router.navigate([], { fragment: id, replaceUrl: false });
  }
  private mostrarVista(id: string | null) {
    if ((id === 'v-auditoria' || id === 'v-inspeccion') &&
        !this.autorizarAuditoria()) {
      this.vista.set('v-hub');
      return;
    }

    this.vista.set(
      id && Object.prototype.hasOwnProperty.call(TITULOS, id)
        ? (id as VistaId)
        : 'v-hub'
    );
    window.scrollTo({ top: 0 });
  }

  // =====================================================
  // 2. PEDIDOS Y ENVÍOS
  // =====================================================
  periodoPedidos = signal<PeriodoTab>('hoy');
  private periodoPedidosEf = computed<Periodo>(() => this.efectivo(this.periodoPedidos()));
  kpi = computed(() => this.api.kpis()[this.periodoPedidosEf()]);
  pedOperacion = computed(() => {
    const p = this.periodoPedidosEf();
   return p === 'hoy' ? `Operación de hoy · ${new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}` : p === 'semana' ? 'Últimos 7 días' : 'Últimos 30 días';
  });

  filtroTracking = signal('');
  /** Total sin filtrar (para el pie de tabla: "Mostrando X de Y pedidos activos"). */
  readonly totalTracking = computed(() => this.api.tracking().length);
  trackingLista = computed(() => this.api.tracking().filter((t) => !this.filtroTracking() || t.estado === this.filtroTracking()));
  menuAbierto = signal<string | null>(null);

  filtrarTracking(estado: string) {
    if (!validarOpcion(estado, Object.keys(this.claseEstado))) {
      this.v.toast('El estado seleccionado no es válido.', 'error');
      return;
    }

    if (this.filtroTracking() === estado) return;
    this.filtroTracking.set(estado);
    this.v.toast(estado
      ? `Filtro de seguimiento aplicado: ${this.trackingLista().length} pedido(s) con estado «${estado}».`
      : `Filtro de seguimiento aplicado: se muestran los ${this.trackingLista().length} pedidos.`, 'consultar');
  }

  /** "Personalizado" usa de momento los datos del mes hasta conectar un selector de fechas */
  private efectivo(p: PeriodoTab): Periodo { return p === 'custom' ? 'mes' : p; }

  toggleMenu(folio: string) { this.menuAbierto.update((m) => (m === folio ? null : folio)); }

  abrirSeguimiento(folio: string) {
  const t = validarFolio(folio) ? this.api.tracking().find((x) => x.folio === folio) : undefined;
  if (!t) {
    this.v.toast('El pedido seleccionado no existe.', 'error');
    return;
  }

  void registrarJsonCifrado('[MONITOREO - Seguimiento] JSON:', { folio });
  this.tituloSeguimiento.set(`Seguimiento en Tiempo Real ${t.folio}`);
  this.v.toast(`Seguimiento del pedido ${t.folio} consultado.`, 'consultar');
  this.ir('v-seguimiento');
}
  accion(a: 'seguir' | 'contactar' | 'reasignar' | 'incidencia', t: Tracking) {
    if (!['seguir', 'contactar', 'reasignar', 'incidencia'].includes(a) ||
        !validarFolio(t.folio) ||
        !this.api.tracking().some(x => x.folio === t.folio)) {
      this.v.toast('La acción o el pedido no son válidos.', 'error');
      return;
    }

    this.menuAbierto.set(null);
    if (a !== 'seguir') {
      void registrarJsonCifrado('[MONITOREO - Accion] JSON:', {
        accion: a,
        folio: t.folio,
      });
    }
    if (a === 'seguir') this.abrirSeguimiento(t.folio);
    if (a === 'contactar') this.v.toast(`Solicitud de contacto con ${t.cliente} realizada.`, 'crear');
    if (a === 'reasignar') this.v.toast(`Reasignación de repartidor para ${t.folio} solicitada correctamente.`, 'actualizar');
    if (a === 'incidencia') this.v.toast(`Incidencia de ${t.folio} registrada correctamente.`, 'crear');
  }

  onDocClick(e: Event) {
    if (!(e.target as HTMLElement).closest('.kebab')) this.menuAbierto.set(null);
  }

  // =====================================================
  // 3. PRODUCTOS Y ALMACÉN
  // =====================================================
  modoRanking = signal<'mas' | 'menos'>('mas');
  periodoAlm = signal<PeriodoTab>('hoy');
  filtroCat = signal('');
  modoRankingCambio(modo: 'mas' | 'menos') {
    if (!['mas', 'menos'].includes(modo)) {
      this.v.toast('El tipo de ranking no es válido.', 'error');
      return;
    }

    if (this.modoRanking() === modo) return;
    this.modoRanking.set(modo);
    this.v.toast(`Ranking actualizado: se muestran los productos ${modo === 'mas' ? 'más' : 'menos'} vendidos.`, 'consultar');
  }
  filtrarCategoria(categoria: string) {
    if (!validarOpcion(categoria, ['Pasteles', 'Individual', 'Tartas'])) {
      this.v.toast('La categoría seleccionada no es válida.', 'error');
      return;
    }

    if (this.filtroCat() === categoria) return;
    this.filtroCat.set(categoria);
    const detalle = categoria ? ` de «${categoria}»` : ' de todas las categorías';
    this.v.toast(`Filtro de almacén aplicado${detalle}: ${this.rankingLista().length} producto(s).`, 'consultar');
  }
  private readonly etiquetaAlm: Record<Periodo, string> = { hoy: 'hoy', semana: 'esta semana', mes: 'este mes' };

  topUds = computed(() => {
    const p = this.efectivo(this.periodoAlm());
    const top = Math.max(0, ...this.api.ranking()[p].map((r) => r.ventas));
    return `${top} uds. ${this.etiquetaAlm[p]}`;
  });
  rankingLista = computed(() => {
    const cat = this.filtroCat();
    const lista = this.api.ranking()[this.efectivo(this.periodoAlm())].filter((r) => !cat || r.cat === cat).map((r) => ({ ...r }));
    const mas = this.modoRanking() === 'mas';
    return lista.sort((a, b) => (mas ? b.ventas - a.ventas : a.ventas - b.ventas));
  });

  /** Producto más vendido del período activo (para la tarjeta "Top Producto"). */
  readonly topProducto = computed(() => this.rankingLista()[0]?.nombre ?? '—');
  /** Primer insumo en materia crítica (para la tarjeta "Insumo Crítico"). */
  readonly insumoCriticoNombre = computed(() => this.api.materiaCritica()[0]?.[0] ?? '—');
  readonly insumoCriticoTexto = computed(() => {
    const m = this.api.materiaCritica()[0];
    return m ? `${m[1]}% restante` : 'Sin datos aún';
  });
  /** Primer insumo por caducar (para la tarjeta "Proyección de Caducidad"). */
  readonly proximoCaducarNombre = computed(() => this.api.porCaducar()[0]?.[0] ?? '—');
  readonly proximoCaducarTexto = computed(() => {
    const c = this.api.porCaducar()[0];
    return c ? `caduca en ${c[2]}` : 'Sin datos aún';
  });

  // =====================================================
  // 4. CLIENTES Y RESEÑAS
  // =====================================================
  periodoClientes = signal<PeriodoTab>('hoy');
  private ventasPeriodo = computed<Periodo>(() => this.efectivo(this.periodoClientes()));
  ventas = computed(() => {
    // Al cargar la vista el original dibuja "semana" y solo cambia al pulsar una pestaña.
    const d = this.api.ventas()[this.ventasSel()];
    const max = Math.max(1, ...d.valores);
    return {
      d,
      cols: d.valores.map((val, i) => ({ valor: val, etiqueta: d.etiquetas[i], k: (val / 1000).toFixed(1) + 'k', alto: (val / max) * 100, hoy: i === d.valores.length - 1 })),
    };
  });
  /** Periodo de ventas mostrado (inicia en "semana" como el original) */
  ventasSel = signal<Periodo>('semana');
  ventasTotal = computed(() => {
    const p = this.ventasSel();
    return `${p === 'hoy' ? 'Hoy' : p === 'semana' ? 'Últimos 7 días' : 'Último mes'} · ${this.mon(this.ventas().d.total)} MXN`;
  });
  ventasHoy = computed(() => `Hoy: ${this.mon(this.api.ventas().hoy.total)} MXN`);

  setPeriodo(grupo: 'pedidos' | 'clientes' | 'almacen', p: PeriodoTab) {
    if (!validarPeriodo(grupo, p)) {
      this.v.toast('El periodo seleccionado no es válido.', 'error');
      return;
    }

    const actual = grupo === 'pedidos' ? this.periodoPedidos() : grupo === 'clientes' ? this.periodoClientes() : this.periodoAlm();
    if (actual === p) return;
    if (grupo === 'pedidos') this.periodoPedidos.set(p);
    if (grupo === 'clientes') { this.periodoClientes.set(p); this.ventasSel.set(this.efectivo(p)); }
    if (grupo === 'almacen') this.periodoAlm.set(p);

    void registrarJsonCifrado('[MONITOREO - Periodo] JSON:', {
      modulo: grupo,
      periodo: p,
      periodoEfectivo: this.efectivo(p),
    });
    const periodo = p === 'hoy' ? 'hoy' : p === 'semana' ? 'los últimos 7 días' : p === 'mes' ? 'los últimos 30 días' : 'el periodo personalizado';
    const modulo = grupo === 'almacen' ? 'almacén' : grupo;
    this.v.toast(`Consulta de ${modulo} actualizada para ${periodo}.`, 'consultar');
  }

  mon(n: number) { return this.v.moneda(n).replace('.00', ''); }
  moneda(n: number) { return this.v.moneda(n); }

  // =====================================================
  // 5. AUDITORÍA
  // =====================================================
  private autorizarAuditoria(): boolean {
    if (!this.auth.tiene('AUDITORIAS_CONSULTAR')) {
      this.v.toast('No tienes permiso para consultar auditorias.', 'error');
      return false;
    }

    return true;
  }

  private validarFiltrosAuditoria(exigirCriterio: boolean): boolean {
    if (!this.autorizarAuditoria()) return false;

    const errores = validarBusquedaAuditoriaCampos(
      this.audBuscar(),
      this.audFecha(),
      this.audRol(),
      this.audModulo(),
      this.roles(),
      this.modulos(),
      this.soloSensibles(),
      exigirCriterio
    );
    this.erroresAuditoria.set(errores);
    return Object.keys(errores).length === 0;
  }

  audBuscar = signal('');
  audFecha = signal('');
  audRol = signal('');
  audModulo = signal('');
  soloSensibles = signal(false);
  erroresAuditoria = signal<Errores>({});

  private revisarFiltrosAuditoria(): void {
    if (!Object.keys(this.erroresAuditoria()).length) return;
    this.erroresAuditoria.set(validarBusquedaAuditoriaCampos(
      this.audBuscar(), this.audFecha(), this.audRol(), this.audModulo(),
      this.roles(), this.modulos(), this.soloSensibles(), true
    ));
  }

  actualizarBusquedaAuditoria(valor: string): void {
    this.audBuscar.set(valor);
    this.revisarFiltrosAuditoria();
  }

  actualizarFechaAuditoria(valor: string): void {
    this.audFecha.set(valor);
    this.revisarFiltrosAuditoria();
  }
  filtrarAuditoriaRol(rol: string) {
    if (!this.autorizarAuditoria()) return;

    if (!validarOpcion(rol, this.roles())) {
      this.v.toast('El rol seleccionado no es válido.', 'error');
      return;
    }

    if (this.audRol() === rol) return;
    this.audRol.set(rol);
    this.revisarFiltrosAuditoria();
    this.v.toast(`Filtro de auditoría por rol aplicado: ${this.bitacoraFiltrada().length} registro(s).`, 'consultar');
  }
  filtrarAuditoriaModulo(modulo: string) {
    if (!this.autorizarAuditoria()) return;

    if (!validarOpcion(modulo, this.modulos())) {
      this.v.toast('El modulo seleccionado no es válido.', 'error');
      return;
    }

    if (this.audModulo() === modulo) return;
    this.audModulo.set(modulo);
    this.revisarFiltrosAuditoria();
    this.v.toast(`Filtro de auditoría por módulo aplicado: ${this.bitacoraFiltrada().length} registro(s).`, 'consultar');
  }
  alternarSensibles() {
    if (!this.autorizarAuditoria()) return;

    this.soloSensibles.update((actual) => !actual);
    this.revisarFiltrosAuditoria();
    this.v.toast(this.soloSensibles()
      ? `Filtro de acciones sensibles aplicado: ${this.bitacoraFiltrada().length} registro(s).`
      : `Filtro de acciones sensibles retirado: ${this.bitacoraFiltrada().length} registro(s).`, 'consultar');
  }
  consultarAuditoria() {
    if (!this.validarFiltrosAuditoria(true)) return;

    const termino = this.audBuscar().trim();

    void registrarJsonCifrado('[MONITOREO - Consulta auditoria] JSON:', {
      buscar: termino,
      fecha: this.audFecha(),
      rol: this.audRol(),
      modulo: this.audModulo(),
      soloSensibles: this.soloSensibles(),
    });
    const detalle = termino ? ` para «${termino}»` : '';
    this.v.toast(`Consulta de auditoría completada${detalle}: ${this.bitacoraFiltrada().length} registro(s).`, 'consultar');
  }
  readonly roles = computed(() => [...new Set(this.api.bitacora().map((b) => b.rol))]);
  readonly modulos = computed(() => [...new Set(this.api.bitacora().map((b) => b.modulo))]);
  readonly sensiblesTotal = computed(() => this.api.bitacora().filter((b) => b.sensible).length);
  readonly resumenAuditoria = computed(() => `${this.audFecha() || 'Sin filtro de fecha'} · ${this.bitacoraFiltrada().length} registro(s)`);

  bitacoraFiltrada = computed(() => {
    const q = this.audBuscar().trim().toLowerCase();
    return this.api.bitacora().filter((b) =>
      (!q || b.usuario.toLowerCase().includes(q) || b.accion.toLowerCase().includes(q) || b.registro.toLowerCase().includes(q)) &&
      (!this.audFecha() || fechaBitacoraISO(b.fecha) === this.audFecha()) &&
      (!this.audRol() || b.rol === this.audRol()) &&
      (!this.audModulo() || b.modulo === this.audModulo()) &&
      (!this.soloSensibles() || b.sensible));
  });

  inspeccion = signal<Bitacora | null>(null);
  inspTitulo = computed(() => {
    const r = this.inspeccion();
    return r ? `${r.accion} · ${r.registro.replace(/^#\S+\s?/, '') || r.registro}` : '';
  });
  inspSub = computed(() => {
    const r = this.inspeccion();
    return r ? `Registro afectado: ${r.registro.split(' ')[0]} · Módulo: ${r.modulo}` : '';
  });

  abrirInspeccion(r: Bitacora) {
    if (!this.autorizarAuditoria()) return;

    if (!this.api.bitacora().some(b => b.id === r.id)) {
      this.v.toast('El registro de auditoria no existe.', 'error');
      return;
    }

    if (!this.auth.tiene('AUDITORIAS_CONSULTAR')) {
      this.ir('v-inspeccion');
      return;
    }
    void registrarJsonCifrado('[MONITOREO - Inspeccion] JSON:', {
      id: r.id,
    });
    this.inspeccion.set(r);
    this.ir('v-inspeccion');
    this.v.toast(`Registro de auditoría #${r.id} consultado.`, 'consultar');
  }
  imprimir() {
    if (!this.autorizarAuditoria()) return;

    const registro = this.inspeccion();

    if (!registro ||
        !this.api.bitacora().some(b => b.id === registro.id)) {
      this.v.toast('No hay un registro válido para imprimir.', 'error');
      return;
    }

    void registrarJsonCifrado('[MONITOREO - Reporte] JSON:', {
      id: this.inspeccion()?.id ?? null,
      formato: 'pdf',
    });
    this.v.toast('Reporte de auditoría listo para imprimir.', 'consultar');
    window.print();
  }

  exportarBitacora() {
    if (!this.validarFiltrosAuditoria(false)) return;

  const filas = [
    ['ID', 'Fecha', 'Hora', 'Usuario', 'Rol', 'Módulo', 'Acción', 'Registro', 'Anterior', 'Nuevo', 'IP', 'Dispositivo'],
    ...this.bitacoraFiltrada().map((b) => [b.id, b.fecha, b.hora, b.usuario, b.rol, b.modulo, b.accion, b.registro, b.anterior, b.nuevo, b.ip, b.dispositivo]),
  ];
  void registrarJsonCifrado('[MONITOREO] JSON:', { accion: 'exportar-bitacora', filtros: { buscar: this.audBuscar(), fecha: this.audFecha(), rol: this.audRol(), modulo: this.audModulo(), soloSensibles: this.soloSensibles() }, totalFilas: filas.length - 1 });
  const csv = filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'bitacora_vanabby.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  this.v.toast('Bitácora exportada (CSV).', 'consultar');
}

  // =====================================================
  // 6. CONSUMO (gráfica SVG con bindings)
  // =====================================================
  readonly cW = 520; readonly cH = 220;
  private readonly cmx = 40; private readonly cmy = 16; private readonly cMaxY = 60; private readonly cn = 30;
  private cx(i: number) { return this.cmx + (i / (this.cn - 1)) * (this.cW - this.cmx - 10); }
  cy(v: number) { return this.cH - 28 - (v / this.cMaxY) * (this.cH - 28 - this.cmy); }
  readonly cEjes = [0, 15, 30, 45, 60];
  readonly cX2 = this.cW - 10;
  readonly cPuntos = Array.from({ length: this.cn }, (_, i) => 14 + Math.sin(i * 1.7) * 1.4 + Math.cos(i * 0.9) * 0.9)
    .map((val, i) => `${this.cx(i).toFixed(1)},${this.cy(val).toFixed(1)}`).join(' ');
  readonly cFechas = ['14 Sep', '20 Sep', '27 Sep', '4 Oct', '11 Oct', '13 Oct']
    .map((f, i) => ({ f, x: this.cx(Math.round((i / 5) * (this.cn - 1))) }));
  readonly autonomia = (15 / 12).toFixed(1) + ' días';

  // =====================================================
  // 7. CLIENTE: gráfica de calificación
  // =====================================================
  readonly rW = 220; readonly rH = 110;
  private rx(i: number) { return 22 + (i / 5) * (this.rW - 32); }
  ry(val: number) { return this.rH - 20 - ((val - 3) / 2) * (this.rH - 36); }
  readonly rEjes = [3, 4, 5];
  readonly rPuntos = [3.7, 4.2, 4.8, 5, 5, 5].map((val, i) => `${this.rx(i)},${this.ry(val)}`).join(' ');
  readonly rMeses = ['Feb', 'Abr', 'Jun', 'Ago', 'Oct'].map((m, i) => ({ m, x: this.rx(i + (i === 4 ? 1 : 0)) }));


 constructor() {
  this.fragSub = this.route.fragment.subscribe((f) => this.mostrarVista(f));
  this.api.cargar();
}
ngOnDestroy() {
  this.fragSub?.unsubscribe();
}
}
