package usuarios;

public record Usuario(
    int id,
    String usuario,
    String nombre,
    String nombres,
    String apPaterno,
    String apMaterno,
    int rolId,
    String rol,
    boolean activo,
    boolean bloqueado,
    int intentos,
    String motivo
) {}
