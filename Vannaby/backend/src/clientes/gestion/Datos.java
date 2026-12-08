package clientes.gestion;

import java.util.stream.Stream;

public record Datos(
    String nombre,
    String ap_paterno,
    String ap_materno,
    String telefono,
    String correo,
    String direccion_id,
    String alias,
    String calle,
    String numero,
    String colonia,
    String ciudad,
    String estado_geo,
    String cp,
    String es_principal
) {
    public void comprobar() {
        if (nombre == null || nombre.isBlank())
            throw new IllegalArgumentException("Nombre requerido");
    }

    public boolean tieneDireccion() {
        return Stream.of(direccion_id, alias, calle, numero,
                colonia, ciudad, estado_geo, cp)
            .anyMatch(v -> v != null && !v.isBlank());
    }

    public Short principal() {
        if (es_principal == null || es_principal.isBlank())
            return null;

        return Short.valueOf(es_principal);
    }

    public static String texto(String valor) {
        return valor == null || valor.isBlank()
            ? null : valor.trim();
    }
}
