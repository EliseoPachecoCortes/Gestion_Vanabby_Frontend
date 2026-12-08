package pedidos;

import java.time.LocalDateTime;
import java.util.List;

public record Pedido(
    int pedidoId,
    int clienteId,
    String nombreCliente,
    int estadoPedidoId,
    String estadoPedido,
    int prioridadId,
    String nombrePrioridad,
    LocalDateTime fechaPedido,
    LocalDateTime fechaEntregaProgramada,
    Integer ventaId,
    List<Detalle> detalles,
    Envio envio,
    String motivoCancelacion,
    String comentarioCancelacion,
    String extras
) {}
