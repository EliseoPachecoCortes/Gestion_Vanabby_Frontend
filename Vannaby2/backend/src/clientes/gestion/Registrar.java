package clientes.gestion;

import database.Conexion;
import java.sql.*;

public class Registrar {

    public static int registrar(Datos d) throws SQLException {

        d.comprobar();

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                int id;

                try (PreparedStatement p = c.prepareStatement("""
                    SELECT COALESCE(MAX(cliente_id), 0) + 1
                    FROM vanabby.cliente
                    """);
                    ResultSet r = p.executeQuery()) {

                    r.next();
                    id = r.getInt(1);
                }

                boolean registrado = clientes.Registrar.registrar(
                    c, id, d.nombre().trim(),
                    Datos.texto(d.ap_paterno()),
                    Datos.texto(d.ap_materno()),
                    Datos.texto(d.telefono()),
                    Datos.texto(d.correo())
                );

                if (!registrado)
                    throw new SQLException("No se pudo registrar");

                GuardarDireccion.guardar(c, id, d);

                c.commit();
                return id;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
