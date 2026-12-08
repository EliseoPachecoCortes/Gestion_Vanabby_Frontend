package usuarios;

public record DatosUsuario(
    String usuario,
    String nombre,
    String apPaterno,
    String apMaterno,
    int rolId,
    String clave
) {
    public void validar(boolean nuevo) {
        if (nombre == null || nombre.isBlank() ||
            rolId < 1 || rolId > 7)
            throw new IllegalArgumentException("Datos incorrectos");

        if (nuevo && (usuario == null ||
            !usuario.matches("[a-zA-Z0-9_.-]{3,20}")))
            throw new IllegalArgumentException("Usuario incorrecto");

        if (nuevo || (clave != null && !clave.isEmpty())) {
            if (clave == null || clave.length() < 4)
                throw new IllegalArgumentException(
                    "La contraseña debe tener al menos 4 caracteres"
                );
        }
    }
}
