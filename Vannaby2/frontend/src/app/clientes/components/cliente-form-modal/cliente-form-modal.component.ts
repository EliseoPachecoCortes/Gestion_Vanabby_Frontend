import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { validarClienteCampos } from '../../validaciones';
import { primerError, validarIdentificador } from '../../../core/utils/validaciones';
import {
  CampoClienteFormulario,
  Cliente,
  ClienteFormulario,
  direccionCliente,
  texto,
} from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes.service';

type FormularioCliente = {
  [Campo in keyof ClienteFormulario]: FormControl<ClienteFormulario[Campo]>;
};

const FORMULARIO_VACIO: ClienteFormulario = {
  nombre: '',
  ap_paterno: '',
  ap_materno: '',
  telefono: '',
  correo: '',
  alias: '',
  calle: '',
  numero: '',
  colonia: '',
  ciudad: '',
  estado_geo: '',
  cp: '',
  es_principal: '',
};

@Component({
  selector: 'app-cliente-form-modal',
  imports: [ReactiveFormsModule],
  templateUrl: './cliente-form-modal.component.html',
})
export class ClienteFormModalComponent {
  private readonly clientesService = inject(ClientesService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  readonly guardado = output<void>();
  readonly clienteEdicion = signal<Cliente | null>(null);
  readonly mensaje = signal('');
  readonly enviando = signal(false);
  readonly jsonGenerado = signal('');

  readonly formulario = new FormGroup<FormularioCliente>({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    ap_paterno: new FormControl('', { nonNullable: true }),
    ap_materno: new FormControl('', { nonNullable: true }),
    telefono: new FormControl('', { nonNullable: true }),
    correo: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    alias: new FormControl('', { nonNullable: true }),
    calle: new FormControl('', { nonNullable: true }),
    numero: new FormControl('', { nonNullable: true }),
    colonia: new FormControl('', { nonNullable: true }),
    ciudad: new FormControl('', { nonNullable: true }),
    estado_geo: new FormControl('', { nonNullable: true }),
    cp: new FormControl('', { nonNullable: true }),
    es_principal: new FormControl<'' | '0' | '1'>('', { nonNullable: true }),
  });

  abrirRegistro(): void {
    this.clienteEdicion.set(null);
    this.limpiar();
    this.abrirDialogo();
  }

  abrirEdicion(cliente: Cliente): void {
    const direccion = direccionCliente(cliente);
    const principal = direccion?.es_principal;

    this.clienteEdicion.set(cliente);
    this.mensaje.set('');
    this.formulario.reset({
      nombre: cliente.nombre ?? '',
      ap_paterno: cliente.ap_paterno ?? '',
      ap_materno: cliente.ap_materno ?? '',
      telefono: cliente.telefono ?? '',
      correo: cliente.correo ?? '',
      alias: direccion?.alias ?? '',
      calle: direccion?.calle ?? '',
      numero: direccion?.numero ?? '',
      colonia: direccion?.colonia ?? '',
      ciudad: direccion?.ciudad ?? '',
      estado_geo: direccion?.estado_geo ?? '',
      cp: direccion?.cp ?? '',
      es_principal: principal === 0 || principal === '0'
        ? '0'
        : principal === 1 || principal === '1'
          ? '1'
          : '',
    });
    this.abrirDialogo();
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  limpiar(): void {
    this.mensaje.set('');
    this.formulario.reset(FORMULARIO_VACIO);
  }

  private generarJson(): void {

    const cliente = this.clienteEdicion();
    const direccion = cliente ? direccionCliente(cliente) : null;

    const datos = {
      ...this.formulario.getRawValue(),
      ...(cliente ? {
        cliente_id: cliente.cliente_id,
        direccion_id: direccion?.direccion_id ?? null,
      } : {}),
    };

    this.jsonGenerado.set(JSON.stringify(datos, null, 2));
    this.mensaje.set('');
  }

  guardar(): void {
    if (this.enviando()) return;

    this.jsonGenerado.set('');

    const error = primerError(validarClienteCampos(this.formulario.getRawValue()));

    if (error || this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensaje.set(error || 'Revisa el formato y longitud de los campos.');
      return;
    }

    const clienteActual = this.clienteEdicion();

    if (clienteActual) {
      const direccionActual = direccionCliente(clienteActual);

      if (!validarIdentificador(clienteActual.cliente_id)) {
        this.mensaje.set('El identificador del cliente no es válido.');
        return;
      }

      if (direccionActual?.direccion_id != null &&
          !validarIdentificador(direccionActual.direccion_id)) {
        this.mensaje.set('El identificador de la direccion no es válido.');
        return;
      }
    }

    this.generarJson();
    void registrarJsonCifrado('[Clientes] JSON generado:', this.jsonGenerado());

    const cliente = this.clienteEdicion();
    const direccion = cliente ? direccionCliente(cliente) : null;
    const datos = new FormData();

    for (const [campo, valor] of Object.entries(this.formulario.getRawValue())) {
      datos.append(campo as CampoClienteFormulario, valor);
    }

    if (cliente) {
      datos.append('cliente_id', String(cliente.cliente_id));
      datos.append('direccion_id', direccion?.direccion_id == null ? '' : String(direccion.direccion_id));
    }

    this.enviando.set(true);
    this.mensaje.set('');
    this.clientesService.guardar(datos, cliente?.cliente_id).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => {
        this.cerrar();
        this.guardado.emit();
      },
      error: (error: Error) => this.mensaje.set(error.message),
    });
  }

  fechaRegistro(): string {
    return texto(this.clienteEdicion()?.creado_en, 'No registrada');
  }

  private abrirDialogo(): void {
    this.jsonGenerado.set('');
    const elemento = this.dialogo().nativeElement;
    if (!elemento.open) {
      elemento.showModal();
    }
  }
}
