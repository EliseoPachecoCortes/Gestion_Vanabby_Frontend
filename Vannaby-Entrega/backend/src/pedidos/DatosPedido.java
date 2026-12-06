package pedidos;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;

public record DatosPedido(
    int clienteId,
    int prioridadId,
    String fechaEntregaProgramada,
    List<Detalle> detalles,
    Envio envio
) {
    public Timestamp fecha() {
        return Timestamp.valueOf(
            LocalDateTime.parse(fechaEntregaProgramada)
        );
    }

    public void comprobar() {
        if (clienteId <= 0 || prioridadId <= 0
            || fechaEntregaProgramada == null
            || detalles == null || detalles.isEmpty()) {
            throw new IllegalArgumentException("Pedido incompleto");
        }

        for (Detalle d : detalles) {
            if (d == null || d.productoId() <= 0 || d.cantidad() <= 0)
                throw new IllegalArgumentException("Detalle incorrecto");
        }
    }
}
