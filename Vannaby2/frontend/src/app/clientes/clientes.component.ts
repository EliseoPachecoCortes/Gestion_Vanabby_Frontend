import { inject as injectAuth } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ClienteFormModalComponent } from './components/cliente-form-modal/cliente-form-modal.component';
import { EliminarClienteModalComponent } from './components/eliminar-cliente-modal/eliminar-cliente-modal.component';
import {
  Cliente,
  descripcionDireccion,
  direccionCliente,
  nombreCliente,
  texto,
} from './models/cliente.model';
import { ClientesService } from './services/clientes.service';

@Component({
  selector: 'app-clientes',
  imports: [ClienteFormModalComponent, EliminarClienteModalComponent],
  templateUrl: './clientes.component.html',
  styleUrl: './clientes.component.css',
  host: { class: 'pagina-sistema' },
})
export class ClientesComponent implements OnInit {
  // K.I.S.S: Keep on simple stupid
  readonly auth = injectAuth(AuthService);

  private readonly clientesService = inject(ClientesService);
  private readonly formularioModal = viewChild.required(ClienteFormModalComponent);
  private readonly eliminarModal = viewChild.required(EliminarClienteModalComponent);
  private readonly clientesPorPagina = 10;

  readonly clientes = signal<Cliente[]>([]);
  readonly busqueda = signal('');
  readonly paginaActual = signal(1);
  readonly cargando = signal(true);
  readonly errorConsulta = signal('');

  readonly fechaActual = new Date();
  readonly fechaIso = this.formatearFechaIso(this.fechaActual);
  readonly fechaTexto = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(this.fechaActual);

  readonly totalConTelefono = computed(() =>
    this.clientes().filter((cliente) => this.normalizar(cliente.telefono) !== '').length,
  );
  readonly totalConCorreo = computed(() =>
    this.clientes().filter((cliente) => this.normalizar(cliente.correo) !== '').length,
  );
  readonly clientesFiltrados = computed(() => {
    const busqueda = this.normalizar(this.busqueda());
    return this.clientes().filter((cliente) => {
      const contenido = this.normalizar([
        nombreCliente(cliente),
        cliente.telefono,
        cliente.correo,
        descripcionDireccion(direccionCliente(cliente)),
      ].join(' '));
      return contenido.includes(busqueda);
    });
  });
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.clientesFiltrados().length / this.clientesPorPagina)),
  );
  readonly clientesVisibles = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.clientesPorPagina;
    return this.clientesFiltrados().slice(inicio, inicio + this.clientesPorPagina);
  });
  readonly estadoTexto = computed(() => {
    if (this.errorConsulta()) {
      return `No se pudo consultar el backend: ${this.errorConsulta()}`;
    }
    if (this.cargando()) {
      return 'Consultando clientes...';
    }
    return this.clientes().length === 0
      ? 'No hay clientes registrados.'
      : 'No se encontraron clientes con esa búsqueda.';
  });

  ngOnInit(): void {
    this.cargarClientes();
  }

  cargarClientes(): void {
    this.cargando.set(true);
    this.errorConsulta.set('');
    this.clientesService.listar().subscribe({
      next: (clientes) => {
        this.clientes.set(clientes);
        this.ajustarPagina();
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.clientes.set([]);
        this.errorConsulta.set(error.message);
        this.cargando.set(false);
      },
    });
  }

  actualizarBusqueda(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    this.paginaActual.set(1);
  }

  paginaAnterior(): void {
    this.paginaActual.update((pagina) => Math.max(1, pagina - 1));
  }

  paginaSiguiente(): void {
    this.paginaActual.update((pagina) => Math.min(this.totalPaginas(), pagina + 1));
  }

  abrirRegistro(): void {
    this.formularioModal().abrirRegistro();
  }

  abrirEdicion(cliente: Cliente): void {
    this.formularioModal().abrirEdicion(cliente);
  }

  abrirEliminacion(cliente: Cliente): void {
    this.eliminarModal().abrir(cliente);
  }

  operacionCompletada(): void {
    this.paginaActual.set(1);
    this.cargarClientes();
  }

  nombre(cliente: Cliente): string {
    return nombreCliente(cliente);
  }

  direccion(cliente: Cliente): string {
    return descripcionDireccion(direccionCliente(cliente));
  }

  valor(valor: unknown): string {
    return texto(valor);
  }

  private normalizar(valor: unknown): string {
    return String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private ajustarPagina(): void {
    this.paginaActual.update((pagina) => Math.min(pagina, this.totalPaginas()));
  }

  private formatearFechaIso(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }
}
