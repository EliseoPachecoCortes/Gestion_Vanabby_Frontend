package compras.proveedores;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;


public class Eliminar {

    public static boolean eliminar(int id) throws SQLException {
        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (PreparedStatement p = c.prepareStatement("""
                    DELETE FROM vanabby.direccion_proveedor
                    WHERE proveedor_id = ?
                    """)) {
                    p.setInt(1, id);
                    p.executeUpdate();
                }

                boolean eliminado;

                try (PreparedStatement p = c.prepareStatement("""
                    DELETE FROM vanabby.proveedor
                    WHERE proveedor_id = ?
                    """)) {
                    p.setInt(1, id);
                    eliminado = p.executeUpdate() > 0;
                }

                c.commit();
                return eliminado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
