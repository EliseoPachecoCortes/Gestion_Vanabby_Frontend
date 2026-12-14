import { Component, computed, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FechaCortaPipe, MonedaPipe } from '../../../core/fecha-actual.pipe';
import { ClientePedido, Pedido, ProductoPedido } from '../../../core/models/pedidos.models';
import { VanabbyService } from '../../../core/vanabby.service';
import { VbModalComponent } from '../../../shared/ui/vb-modal.component';

@Component({
  selector: 'app-comprobante-modal',
  imports: [FechaCortaPipe, MonedaPipe, VbModalComponent],
  templateUrl: './comprobante-modal.component.html',
})
export class ComprobanteModalComponent {
  private v = inject(VanabbyService);
  private sanitizer = inject(DomSanitizer);

  pedido = input.required<Pedido>();
  cliente = input<ClientePedido | undefined>(undefined);
  productos = input.required<ProductoPedido[]>();
  cerrar = output<void>();

  qrHtml = computed<SafeHtml>(() => this.sanitizer.bypassSecurityTrustHtml(this.v.qr(this.pedido().folio)));
  direccion = computed(() => {
    const c = this.cliente();
    return c ? `${c.calle} ${c.numExt}, Col. ${c.colonia}, ${c.municipio}` : '—';
  });

  producto(id: number) { return this.productos().find((p) => p.id === id); }
  imprimir() { window.print(); }
}
