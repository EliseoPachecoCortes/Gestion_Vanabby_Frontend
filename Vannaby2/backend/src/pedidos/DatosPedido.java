package pedidos;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.List;

public record DatosPedido(
    int clienteId,
    int prioridadId,
    String fechaEntregaProgramada,
    List<Detalle> detalles,
    Envio envio,
    String extras,
    PagoInicial pagoInicial
) {
    public record PagoInicial(
        int metodoPagoId,
        java.math.BigDecimal monto,
        int empleadoId
    ) {}

    public DatosPedido(int clienteId, int prioridadId,
        String fechaEntregaProgramada, List<Detalle> detalles,
        Envio envio, String extras) {
        this(clienteId, prioridadId, fechaEntregaProgramada,
            detalles, envio, extras, null);
    }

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

        LocalDateTime entrega;
        try {
            entrega = LocalDateTime.parse(fechaEntregaProgramada);
        } catch (DateTimeParseException error) {
            throw new IllegalArgumentException("Fecha u hora incorrecta");
        }

        if (entrega.toLocalDate().isBefore(LocalDate.now()))
            throw new IllegalArgumentException(
                "La fecha de entrega no puede ser anterior a hoy");

        LocalTime hora = entrega.toLocalTime();

        boolean primerTurno =
            !hora.isBefore(LocalTime.of(10, 0)) &&
            !hora.isAfter(LocalTime.of(15, 0));

        boolean segundoTurno =
            !hora.isBefore(LocalTime.of(16, 0)) &&
            !hora.isAfter(LocalTime.of(21, 0));

        if (!primerTurno && !segundoTurno)
            throw new IllegalArgumentException(
                "Horario de atención: 10:00 a 15:00 y 16:00 a 21:00");

        if (extras != null && extras.length() > 300)
            throw new IllegalArgumentException("Los extras no pueden superar 300 caracteres");

        for (Detalle d : detalles) {
            if (d == null || d.productoId() <= 0 || d.cantidad() <= 0)
                throw new IllegalArgumentException("Detalle incorrecto");
        }
    }
}
