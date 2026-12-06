package clientes.gestion;

import clientes.direcciones.DireccionCliente;
import java.sql.*;

public class GuardarDireccion {

    public static void guardar(Connection c, int clienteId, Datos d)
        throws SQLException {

        if (!d.tieneDireccion()) return;

        boolean nueva = d.direccion_id() == null
            || d.direccion_id().isBlank();

        int id;

        if (nueva) {
            try (PreparedStatement p = c.prepareStatement("""
                SELECT COALESCE(MAX(direccion_id), 0) + 1
                FROM vanabby.direccion_cliente
                """);
                ResultSet r = p.executeQuery()) {

                r.next();
                id = r.getInt(1);
            }
        } else {
            id = Integer.parseInt(d.direccion_id());

            if (id <= 0)
                throw new IllegalArgumentException("Direccion incorrecta");
        }

        DireccionCliente direccion = new DireccionCliente(
            id, clienteId,
            Datos.texto(d.alias()),
            Datos.texto(d.calle()),
            Datos.texto(d.numero()),
            Datos.texto(d.colonia()),
            Datos.texto(d.ciudad()),
            Datos.texto(d.estado_geo()),
            Datos.texto(d.cp()),
            d.principal()
        );

        boolean guardada = nueva
            ? clientes.direcciones.Registrar.registrar(c, direccion)
            : clientes.direcciones.Actualizar.actualizar(c, direccion);

        if (!guardada)
            throw new IllegalArgumentException(
                "No se pudo guardar la direccion"
            );
    }
}
