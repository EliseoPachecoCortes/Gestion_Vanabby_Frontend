package clientes;

public class Validaciones {

    private static final String NOMBRE =
        "[\\p{L}\\p{M}]+(?:[ '\\-][\\p{L}\\p{M}]+)*";

    private static final String CORREO =
        "^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9\\-]+(?:\\.[A-Za-z0-9\\-]+)+$";

    public static String validar(Cliente cliente) {

        if (cliente == null)
            return "Los datos del cliente son obligatorios";

        if (cliente.clienteId() <= 0)
            return "El ID del cliente debe ser un entero positivo";

        if (!nombreValido(cliente.nombre(), 80))
            return "El nombre es obligatorio y debe contener hasta 80 letras";

        if (!nombreValido(cliente.apPaterno(), 60))
            return "El apellido paterno es obligatorio y debe contener hasta 60 letras";

        if (!nombreValido(cliente.apMaterno(), 60))
            return "El apellido materno es obligatorio y debe contener hasta 60 letras";

        if (cliente.telefono() == null ||
            !cliente.telefono().matches("[0-9]{10}"))
            return "El telefono debe contener exactamente 10 digitos";

        if (cliente.correo() == null ||
            cliente.correo().length() > 120 ||
            !cliente.correo().matches(CORREO))
            return "El correo electronico es obligatorio y debe ser valido";

        return null;
    }

    private static boolean nombreValido(String valor, int maximo) {

        return valor != null
            && !valor.isBlank()
            && valor.length() <= maximo
            && valor.matches(NOMBRE);
    }
}
