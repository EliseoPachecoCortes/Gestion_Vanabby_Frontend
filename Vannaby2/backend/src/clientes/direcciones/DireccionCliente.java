package clientes.direcciones;

public record DireccionCliente(
    int direccionId,
    int clienteId,
    String alias,
    String calle,
    String numero,
    String colonia,
    String ciudad,
    String estadoGeo,
    String cp,
    Short esPrincipal
) {}
