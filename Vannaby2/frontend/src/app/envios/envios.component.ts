import { inject as injectAuth } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';
import { registrarJsonCifrado } from '../core/utils/cifrado';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EstadoEnvioModalComponent } from './components/estado-envio-modal/estado-envio-modal.component';
import {
  Envio,
  OpcionRelacionada,
  fechaFormulario,
  monedaEnvio,
  textoEnvio,
} from './models/envio.model';

import { validarEnvioCampos } from './validaciones';
import { Errores } from '../core/utils/validaciones';
import { forkJoin, finalize } from 'rxjs';
import { EnviosService } from './services/envios.service';

type VistaEnvios = 'listado' | 'detalle' | 'formulario';

interface FormularioEnvio {
  envio_id: FormControl<string>;
  pedido_id: FormControl<string>;
  direccion_id: FormControl<string>;
  empleado_id: FormControl<string>;
  costo_envio: FormControl<string | number>;
  fecha_salida: FormControl<string>;
  fecha_entrega_real: FormControl<string>;
  notas: FormControl<string>;
}

@Component({
  selector: 'app-envios',
  imports: [ReactiveFormsModule, EstadoEnvioModalComponent],
  templateUrl: './envios.component.html',
  styleUrl: './envios.component.css',
  host: { class: 'pagina-sistema pagina-envios' },
})
export class EnviosComponent implements OnInit {
  // K.I.S.S: Keep on simple stupid
  readonly auth = injectAuth(AuthService);

  private readonly estadoModal = viewChild.required(EstadoEnvioModalComponent);
  private readonly enviosService = inject(EnviosService);

  // La interfaz original no contiene una consulta HTTP para poblar estos catálogos.
  readonly envios = signal<Envio[]>([]);
  readonly pedidos = signal<OpcionRelacionada[]>([]);
  readonly direcciones = signal<OpcionRelacionada[]>([]);
  readonly empleados = signal<OpcionRelacionada[]>([]);

  readonly vista = signal<VistaEnvios>('listado');
  readonly envioSeleccionado = signal<Envio | null>(null);
  readonly editando = signal(false);
  readonly jsonGenerado = signal('');
  readonly mensaje = signal('');
  readonly busqueda = signal('');
  readonly errores = signal<Errores>({});
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  readonly fechaActual = new Date();
  readonly fechaIso = this.formatearFechaIso(this.fechaActual);
  readonly fechaTexto = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(this.fechaActual);

  readonly enviosFiltrados = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    return this.envios().filter((envio) => [
      envio.envio_id,
      envio.pedido_id,
      envio.cliente,
      envio.direccion,
      envio.empleado,
    ].join(' ').toLowerCase().includes(busqueda));
  });
  readonly totalConSalida = computed(() => this.envios().filter((envio) => Boolean(envio.fecha_salida)).length);
  readonly totalConEntrega = computed(() => this.envios().filter((envio) => Boolean(envio.fecha_entrega_real)).length);

  readonly formulario = new FormGroup<FormularioEnvio>({
    envio_id: new FormControl('', { nonNullable: true }),
    pedido_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    direccion_id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    empleado_id: new FormControl('', { nonNullable: true }),
    costo_envio: new FormControl<string | number>('', { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
    fecha_salida: new FormControl('', { nonNullable: true }),
    fecha_entrega_real: new FormControl('', { nonNullable: true }),
    notas: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    forkJoin({
      envios: this.enviosService.listar(),
      pedidos: this.enviosService.listarPedidos(),
      direcciones: this.enviosService.listarDirecciones(),
      empleados: this.enviosService.listarEmpleados(),
    }).pipe(finalize(() => this.cargando.set(false))).subscribe({
      next: ({ envios, pedidos, direcciones, empleados }) => {
        this.envios.set(envios);
        this.pedidos.set(pedidos);
        this.direcciones.set(direcciones);
        this.empleados.set(empleados);
      },
      error: (error: Error) => this.mensaje.set(error.message),
    });
  }

  actualizarBusqueda(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }

  mostrarListado(): void {
    this.vista.set('listado');
  }

  registrar(): void {
    this.mensaje.set('');
    this.errores.set({});
    this.jsonGenerado.set('');
    this.envioSeleccionado.set(null);
    this.editando.set(false);
    this.formulario.reset({
      envio_id: '',
      pedido_id: '',
      direccion_id: '',
      empleado_id: '',
      costo_envio: '',
      fecha_salida: '',
      fecha_entrega_real: '',
      notas: '',
    });
    this.vista.set('formulario');
  }

  verDetalle(envio: Envio): void {
    this.envioSeleccionado.set(envio);
    this.jsonGenerado.set(JSON.stringify(envio, null, 2));
    void registrarJsonCifrado('[Envios - Detalle] JSON generado:', this.jsonGenerado());
    this.vista.set('detalle');
  }

  editar(envio: Envio): void {
    this.mensaje.set('');
    this.errores.set({});
    this.jsonGenerado.set('');
    this.envioSeleccionado.set(envio);
    this.editando.set(true);
    this.formulario.reset({
      envio_id: String(envio.envio_id),
      pedido_id: envio.pedido_id == null ? '' : String(envio.pedido_id),
      direccion_id: envio.direccion_id == null ? '' : String(envio.direccion_id),
      empleado_id: envio.empleado_id == null ? '' : String(envio.empleado_id),
      costo_envio: envio.costo_envio ?? '',
      fecha_salida: fechaFormulario(envio.fecha_salida),
      fecha_entrega_real: fechaFormulario(envio.fecha_entrega_real),
      notas: envio.notas ?? '',
    });
    this.vista.set('formulario');
  }

  editarSeleccionado(): void {
    const envio = this.envioSeleccionado();
    if (envio) this.editar(envio);
  }

  generarJson(): void {
    const datos = this.formulario.getRawValue();
    this.jsonGenerado.set(JSON.stringify(datos, null, 2));
  }

  guardarEnvio(): void {
    if (this.guardando()) return;
    this.jsonGenerado.set('');
    const errores = this.validarCampos();
    this.errores.set(errores);

    if (Object.keys(errores).length || this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensaje.set('Completa o corrige los campos señalados para continuar.');
      return;
    }

    this.errores.set({});
    this.mensaje.set('');
    this.generarJson();
    void registrarJsonCifrado('[Envíos] JSON generado:', this.jsonGenerado());
    const datos = this.formulario.getRawValue();
    const actual = this.envioSeleccionado();
    const peticion = this.editando() && actual
      ? this.enviosService.actualizar(actual.envio_id, datos)
      : this.enviosService.crear(datos);

    this.guardando.set(true);
    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => {
        this.mostrarListado();
        this.cargarDatos();
      },
      error: (error: Error) => this.mensaje.set(error.message),
    });
  }

  revisarErrores(): void {
    if (!Object.keys(this.errores()).length) return;
    this.errores.set(this.validarCampos());
    if (!Object.keys(this.errores()).length) this.mensaje.set('');
  }

  abrirEstado(envio: Envio): void {
    this.estadoModal().abrir(envio);
  }

  texto(valor: unknown, alternativa = 'No registrado'): string {
    return textoEnvio(valor, alternativa);
  }

  moneda(valor: unknown): string {
    return monedaEnvio(valor);
  }

  direccionEnvio(envio: Envio): string {
    return textoEnvio(envio.direccion || envio.direccion_id);
  }

  empleadoEnvio(envio: Envio): string {
    return textoEnvio(envio.empleado || envio.empleado_id);
  }

  opcionPedidoActual(): OpcionRelacionada | null {
    const envio = this.envioSeleccionado();
    if (!this.editando() || envio?.pedido_id == null) return null;
    return { id: envio.pedido_id, descripcion: `Pedido #${envio.pedido_id}` };
  }

  opcionDireccionActual(): OpcionRelacionada | null {
    const envio = this.envioSeleccionado();
    if (!this.editando() || envio?.direccion_id == null) return null;
    return { id: envio.direccion_id, descripcion: envio.direccion || `Dirección #${envio.direccion_id}` };
  }

  opcionEmpleadoActual(): OpcionRelacionada | null {
    const envio = this.envioSeleccionado();
    if (!this.editando() || envio?.empleado_id == null) return null;
    return { id: envio.empleado_id, descripcion: envio.empleado || `Empleado #${envio.empleado_id}` };
  }

  private formatearFechaIso(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private validarCampos(): Errores {
    const datos = this.formulario.getRawValue();
    const errores = validarEnvioCampos(datos, this.editando());

    const validarRelacion = (
      campo: 'pedido_id' | 'direccion_id' | 'empleado_id',
      opciones: OpcionRelacionada[],
      actual: OpcionRelacionada | null,
      mensaje: string
    ): void => {
      const valor = datos[campo];
      if (errores[campo] || valor === '') return;
      const disponibles = actual ? [...opciones, actual] : opciones;
      if (!disponibles.some((opcion) => String(opcion.id) === valor)) errores[campo] = mensaje;
    };

    validarRelacion('pedido_id', this.pedidos(), this.opcionPedidoActual(), 'El pedido seleccionado no existe.');
    validarRelacion('direccion_id', this.direcciones(), this.opcionDireccionActual(), 'La dirección seleccionada no existe.');
    validarRelacion('empleado_id', this.empleados(), this.opcionEmpleadoActual(), 'El empleado seleccionado no existe.');
    return errores;
  }
}
