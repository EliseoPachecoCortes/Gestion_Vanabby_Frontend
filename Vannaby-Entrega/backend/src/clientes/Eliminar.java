package clientes;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public class Eliminar {

    public static boolean eliminar(int clienteId) throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            return eliminar(conexion, clienteId);
        }
    }

    public static boolean eliminar(Connection conexion, int clienteId) throws SQLException {

        String sql = "DELETE FROM cliente WHERE cliente_id = ?";

        try (
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, clienteId);

            return sentencia.executeUpdate() == 1;
        }
    }
}
