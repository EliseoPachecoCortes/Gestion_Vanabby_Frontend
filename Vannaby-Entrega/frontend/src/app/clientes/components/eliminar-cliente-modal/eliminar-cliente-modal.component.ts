import { registrarJsonCifrado } from '../../../core/utils/cifrado';
import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { finalize } from 'rxjs';
import { validarIdentificador } from '../../../core/utils/validaciones';
import { Cliente, nombreCliente, texto } from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes.service';

@Component({
  selector: 'app-eliminar-cliente-modal',
  templateUrl: './eliminar-cliente-modal.component.html',
})
export class EliminarClienteModalComponent {
  private readonly clientesService = inject(ClientesService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  readonly eliminado = output<void>();
  readonly cliente = signal<Cliente | null>(null);
  readonly mensaje = signal('');
  readonly eliminando = signal(false);
  readonly jsonGenerado = signal('');

  abrir(cliente: Cliente): void {
    this.cliente.set(cliente);
    this.mensaje.set('');
    this.jsonGenerado.set('');

    const elemento = this.dialogo().nativeElement;
    if (!elemento.open) {
      elemento.showModal();
    }
  }

  cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  confirmar(): void {
    const cliente = this.cliente();
    if (!cliente || this.eliminando()) {
      return;
    }

    if (!validarIdentificador(cliente.cliente_id)) {
      this.jsonGenerado.set('');
      this.mensaje.set('El identificador del cliente no es válido.');
      return;
    }

    this.jsonGenerado.set(JSON.stringify({
      cliente_id: cliente.cliente_id
    }, null, 2));

    void registrarJsonCifrado('[Clientes - Eliminación] JSON generado:', this.jsonGenerado());

    this.eliminando.set(true);
    this.mensaje.set('');
    this.clientesService.eliminar(cliente.cliente_id).pipe(
      finalize(() => this.eliminando.set(false)),
    ).subscribe({
      next: () => {
        this.cerrar();
        this.cliente.set(null);
        this.eliminado.emit();
      },
      error: (error: Error) => this.mensaje.set(error.message),
    });
  }

  nombre(cliente: Cliente): string {
    return nombreCliente(cliente);
  }

  valor(valor: unknown): string {
    return texto(valor);
  }
}
