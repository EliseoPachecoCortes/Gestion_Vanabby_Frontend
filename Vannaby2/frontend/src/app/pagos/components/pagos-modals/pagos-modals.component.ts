import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, HostListener, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { validarExportacionCampos, validarTicketCampos } from '../../validaciones';
import { primerError } from '../../../core/utils/validaciones';

export type TipoModalPago = 'exportar' | 'factura' | 'ticket' | 'reporte';

interface FormularioExportacion {
  fecha_desde: FormControl<string>;
  fecha_hasta: FormControl<string>;
  formato_exportacion: FormControl<'pdf' | 'xlsx' | 'csv'>;
  cliente: FormControl<boolean>;
  estado_venta: FormControl<boolean>;
  pedido: FormControl<boolean>;
  monto: FormControl<boolean>;
  fecha: FormControl<boolean>;
  indicadores: FormControl<boolean>;
  metodo_pago: FormControl<boolean>;
}

@Component({
  selector: 'app-pagos-modals',
  imports: [ReactiveFormsModule],
  templateUrl: './pagos-modals.component.html',
  styleUrl: './pagos-modals.component.css',
})
export class PagosModalsComponent {
  readonly modalActivo = signal<TipoModalPago | null>(null);
  readonly mensajeExportacion = signal('');
  readonly mensajeTicket = signal('');
  readonly jsonGenerado = signal('');
  private datosModal: object = {};
  readonly papel = signal<'58' | '80'>('58');

  readonly formularioExportacion = new FormGroup<FormularioExportacion>({
    fecha_desde: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    fecha_hasta: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    formato_exportacion: new FormControl<'pdf' | 'xlsx' | 'csv'>('xlsx', { nonNullable: true }),
    cliente: new FormControl(true, { nonNullable: true }),
    estado_venta: new FormControl(false, { nonNullable: true }),
    pedido: new FormControl(true, { nonNullable: true }),
    monto: new FormControl(true, { nonNullable: true }),
    fecha: new FormControl(true, { nonNullable: true }),
    indicadores: new FormControl(false, { nonNullable: true }),
    metodo_pago: new FormControl(true, { nonNullable: true }),
  });

  abrir(nombre: TipoModalPago, datos: object = {}): void {
    this.datosModal = datos;
    this.jsonGenerado.set('');
    this.modalActivo.set(nombre);
    this.mensajeTicket.set('');

    if (nombre === 'exportar') this.mensajeExportacion.set('');
    if (nombre === 'factura') this.generarJson(datos, 'Factura');
    if (nombre === 'reporte') this.generarReporte();
  }

  cerrar(): void {
    this.modalActivo.set(null);
  }

  exportar(): void {
    this.jsonGenerado.set('');

    const error = primerError(validarExportacionCampos(
      this.formularioExportacion.getRawValue()
    ));

    if (error || this.formularioExportacion.invalid) {
      this.formularioExportacion.markAllAsTouched();
      this.mensajeExportacion.set(error || 'Revisa los datos del reporte.');
      return;
    }
    this.generarJson(this.formularioExportacion.getRawValue(), 'Exportacion');
    this.mensajeExportacion.set('La generación del reporte está pendiente de implementación.');
  }

  generarJson(datos: object, operacion: string): void {
    this.jsonGenerado.set(JSON.stringify(datos, null, 2));
    void registrarJsonCifrado('[Pagos - ' + operacion + '] JSON generado:', this.jsonGenerado());
  }

  generarReporte(): void {
    this.generarJson(this.datosModal, 'Reporte Z');
  }

  generarTicket(impresora: string, copias: string | number, ajustarAncho: boolean): void {
    this.jsonGenerado.set('');

    const error = primerError(validarTicketCampos(impresora, copias, this.papel()));

    if (error) {
      this.mensajeTicket.set(error);
      return;
    }

    this.mensajeTicket.set('');

    this.generarJson({
      ...this.datosModal,
      impresora: impresora,
      copias: Number(copias),
      papel: Number(this.papel()),
      ajustar_ancho: ajustarAncho,
    }, 'Ticket');
  }

  actualizarPapel(evento: Event): void {
    this.papel.set((evento.target as HTMLSelectElement).value as '58' | '80');
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    this.cerrar();
  }
}
