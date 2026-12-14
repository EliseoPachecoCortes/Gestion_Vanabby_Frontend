package clientes.direcciones;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

public class Eliminar {

    public static boolean eliminar(int direccionId, int clienteId)
        throws SQLException {

        String sql = """
            DELETE FROM direccion_cliente
            WHERE direccion_id = ?
              AND cliente_id = ?
            """;

        try (
            Connection conexion = Conexion.conectar();
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, direccionId);
            sentencia.setInt(2, clienteId);

            return sentencia.executeUpdate() == 1;
        }
    }
}
