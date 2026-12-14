package pedidos;

import database.Conexion;
import java.sql.*;

public class Cancelar {

    public static Pedido cancelar(
        int id, String motivo, String comentario
    ) throws SQLException {

        if (motivo == null || motivo.isBlank())
            throw new IllegalArgumentException("Motivo requerido");

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.pedido
                    SET estado_pedido_id = 7,
                        motivo_cancelacion = ?,
                        comentario_cancelacion = ?
                    WHERE pedido_id = ? AND estado_pedido_id NOT IN (6, 7)
                    """)) {

                    p.setString(1, motivo);
                    p.setString(2, comentario);
                    p.setInt(3, id);

                    if (p.executeUpdate() == 0)
                        throw new IllegalStateException(
                            "El pedido no puede cancelarse"
                        );
                }

                try (PreparedStatement p = c.prepareStatement("""
                    SELECT venta_id, estado_venta_id
                    FROM vanabby.venta
                    WHERE pedido_id = ?
                    FOR UPDATE
                    """)) {

                    p.setInt(1, id);

                    try (ResultSet r = p.executeQuery()) {
                        while (r.next()) {
                            int estado = r.getInt("estado_venta_id");

                            if (estado != 1 && estado != 4)
                                throw new IllegalStateException(
                                    "La venta tiene pagos o no esta pendiente"
                                );
                        }
                    }
                }

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.venta
                    SET estado_venta_id = 4
                    WHERE pedido_id = ? AND estado_venta_id = 1
                    """)) {

                    p.setInt(1, id);
                    p.executeUpdate();
                }

                Pedido resultado = Consultar.uno(c, id);
                c.commit();

                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }
}
