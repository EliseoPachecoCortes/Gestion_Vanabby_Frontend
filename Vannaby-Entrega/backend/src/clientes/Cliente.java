package clientes;

import java.time.LocalDateTime;

public record Cliente(
    int clienteId,
    String nombre,
    String apPaterno,
    String apMaterno,
    String telefono,
    String correo,
    LocalDateTime creadoEn
) {}
