package pedidos;

import database.Conexion;
import java.sql.*;

public class CambiarEstado {

    public static Pedido cambiar(int id, int estado)
        throws SQLException {

        if (estado <= 0 || estado == 7)
            throw new IllegalArgumentException("Estado incorrecto");

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 UPDATE vanabby.pedido
                 SET estado_pedido_id = ?
                 WHERE pedido_id = ? AND estado_pedido_id <> 7
                 """)) {

            p.setInt(1, estado);
            p.setInt(2, id);

            if (p.executeUpdate() == 0)
                throw new IllegalStateException(
                    "El pedido no puede cambiar de estado"
                );

            return Consultar.uno(c, id);
        }
    }
}
