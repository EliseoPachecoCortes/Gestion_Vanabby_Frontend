package clientes.direcciones;

import java.sql.*;

public class Principal {

    public static boolean ejecutar(
        Connection c,
        PreparedStatement sentencia,
        DireccionCliente d
    ) throws SQLException {

        if (!c.getAutoCommit())
            return guardar(c, sentencia, d);

        c.setAutoCommit(false);

        try {
            boolean resultado = guardar(c, sentencia, d);
            c.commit();
            return resultado;
        } catch (SQLException | RuntimeException e) {
            c.rollback();
            throw e;
        }
    }

    private static boolean guardar(
        Connection c,
        PreparedStatement sentencia,
        DireccionCliente d
    ) throws SQLException {

        boolean guardada = sentencia.executeUpdate() == 1;

        if (guardada && d.esPrincipal() != null
            && d.esPrincipal() == 1) {

            try (PreparedStatement p = c.prepareStatement("""
                UPDATE vanabby.direccion_cliente
                SET es_principal = 0
                WHERE cliente_id = ?
                  AND direccion_id <> ?
                  AND es_principal = 1
                """)) {

                p.setInt(1, d.clienteId());
                p.setInt(2, d.direccionId());
                p.executeUpdate();
            }
        }

        return guardada;
    }
}
