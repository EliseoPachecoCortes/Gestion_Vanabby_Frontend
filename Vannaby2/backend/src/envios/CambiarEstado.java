package envios;

import database.Conexion;
import java.sql.*;
import java.time.LocalDateTime;

public class CambiarEstado {

    public static void cambiar(int id, String estado, String notas)
        throws SQLException {

        if (estado == null)
            throw new IllegalArgumentException("Estado requerido");

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                pedidos.CambiarEstado.bloquear(c);
                var actual = Relaciones.obtener(c, id);

                Timestamp salida = actual.salida();
                Timestamp entrega = actual.entrega();
                Timestamp ahora = Timestamp.valueOf(LocalDateTime.now());

                switch (estado) {
                    case "Pendiente" -> {
                        salida = null;
                        entrega = null;
                    }
                    case "En camino" -> {
                        comprobarEmpleado(actual.empleado());

                        if (salida == null) salida = ahora;
                        entrega = null;
                    }
                    case "Entregado" -> {
                        comprobarEmpleado(actual.empleado());

                        if (salida == null) salida = ahora;
                        if (entrega == null) entrega = ahora;

                        if (entrega.before(salida))
                            throw new IllegalStateException(
                                "La fecha de entrega es anterior a la salida"
                            );
                    }
                    default -> throw new IllegalArgumentException(
                        "Estado incorrecto"
                    );
                }

                try (PreparedStatement p = c.prepareStatement("""
                    UPDATE vanabby.envio
                    SET fecha_salida = ?, fecha_entrega_real = ?,
                        notas = COALESCE(?, notas)
                    WHERE envio_id = ?
                    """)) {

                    p.setTimestamp(1, salida);
                    p.setTimestamp(2, entrega);
                    p.setString(3, notas);
                    p.setInt(4, id);
                    p.executeUpdate();
                }

                Sincronizar.pedido(c, actual.pedido(), salida, entrega);

                c.commit();

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    private static void comprobarEmpleado(Integer id) {
        if (id == null)
            throw new IllegalStateException(
                "Asigna primero un empleado al envio"
            );
    }
}
