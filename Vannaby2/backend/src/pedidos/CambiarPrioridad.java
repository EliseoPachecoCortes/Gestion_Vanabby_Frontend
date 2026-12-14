package pedidos;

import database.Conexion;
import java.sql.*;

public class CambiarPrioridad {

    public static Pedido cambiar(int id, int prioridad)
        throws SQLException {

        if (prioridad <= 0)
            throw new IllegalArgumentException("Prioridad incorrecta");

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 UPDATE vanabby.pedido
                 SET prioridad_id = ?
                 WHERE pedido_id = ? AND estado_pedido_id <> 7
                 """)) {

            p.setInt(1, prioridad);
            p.setInt(2, id);

            if (p.executeUpdate() == 0)
                throw new IllegalStateException(
                    "El pedido no puede cambiar de prioridad"
                );

            return Consultar.uno(c, id);
        }
    }
}
