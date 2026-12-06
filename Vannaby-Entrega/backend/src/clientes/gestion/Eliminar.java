package clientes.gestion;

import database.Conexion;
import java.sql.*;

public class Eliminar {

    public static boolean eliminar(int id) throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (PreparedStatement p = c.prepareStatement("""
                    DELETE FROM vanabby.direccion_cliente
                    WHERE cliente_id = ?
                    """)) {

                    p.setInt(1, id);
                    p.executeUpdate();
                }

                boolean eliminado = clientes.Eliminar.eliminar(c, id);

                c.commit();
                return eliminado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
