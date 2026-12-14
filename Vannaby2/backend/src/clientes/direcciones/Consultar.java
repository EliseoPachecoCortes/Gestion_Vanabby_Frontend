package clientes.direcciones;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public static List<DireccionCliente> listarPorCliente(int clienteId)
        throws SQLException {

        String sql = """
            SELECT *
            FROM direccion_cliente
            WHERE cliente_id = ?
            ORDER BY direccion_id
            """;

        List<DireccionCliente> direcciones = new ArrayList<>();

        try (
            Connection conexion = Conexion.conectar();
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, clienteId);

            try (ResultSet resultado = sentencia.executeQuery()) {

                while (resultado.next()) {

                    short principal = resultado.getShort("es_principal");
                    Short esPrincipal = resultado.wasNull()
                        ? null : principal;

                    direcciones.add(new DireccionCliente(
                        resultado.getInt("direccion_id"),
                        resultado.getInt("cliente_id"),
                        resultado.getString("alias"),
                        resultado.getString("calle"),
                        resultado.getString("numero"),
                        resultado.getString("colonia"),
                        resultado.getString("ciudad"),
                        resultado.getString("estado_geo"),
                        resultado.getString("cp"),
                        esPrincipal
                    ));
                }
            }
        }

        return direcciones;
    }
}
