package clientes.direcciones;

public class Validaciones {

    private static final String TEXTO =
        "[\\p{L}\\p{M}0-9 .,'#()/\\-]+";

    private static final String NUMERO =
        "(?i)(S/N|[0-9]+[A-Z0-9 /\\-]*)";

    public static String validar(DireccionCliente direccion) {

        if (direccion == null)
            return "Los datos de la direccion son obligatorios";

        if (direccion.direccionId() <= 0)
            return "El ID de direccion debe ser positivo";

        if (direccion.clienteId() <= 0)
            return "El ID del cliente debe ser positivo";

        if (!textoValido(direccion.alias(), 40))
            return "El alias es obligatorio y debe ser valido";

        if (!textoValido(direccion.calle(), 150))
            return "La calle es obligatoria y debe ser valida";

        if (direccion.numero() == null ||
            direccion.numero().length() > 20 ||
            !direccion.numero().matches(NUMERO))
            return "El numero exterior debe ser valido";

        if (!textoValido(direccion.colonia(), 100))
            return "La colonia es obligatoria y debe ser valida";

        if (!textoValido(direccion.ciudad(), 80))
            return "La ciudad es obligatoria y debe ser valida";

        if (!textoValido(direccion.estadoGeo(), 80))
            return "El estado es obligatorio y debe ser valido";

        if (direccion.cp() == null ||
            !direccion.cp().matches("[0-9]{5}"))
            return "El codigo postal debe contener exactamente 5 digitos";

        if (direccion.esPrincipal() == null ||
            (direccion.esPrincipal() != 0 && direccion.esPrincipal() != 1))
            return "La direccion principal debe indicarse con 0 o 1";

        return null;
    }

    private static boolean textoValido(String valor, int maximo) {

        return valor != null
            && !valor.isBlank()
            && valor.length() <= maximo
            && valor.matches(TEXTO)
            && valor.codePoints().anyMatch(Character::isLetter);
    }
}
