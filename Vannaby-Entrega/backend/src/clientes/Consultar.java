package clientes;

import database.Conexion;
import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class Consultar {

    public static List<Cliente> listar() throws SQLException {

        String sql = "SELECT * FROM cliente ORDER BY cliente_id";

        List<Cliente> clientes = new ArrayList<>();

        try (
            Connection conexion = Conexion.conectar();
            PreparedStatement sentencia = conexion.prepareStatement(sql);
            ResultSet resultado = sentencia.executeQuery()
        ) {
            while (resultado.next()) {
                clientes.add(convertir(resultado));
            }
        }

        return clientes;
    }

    public static Optional<Cliente> buscarPorId(int id)
        throws SQLException {

        String sql = "SELECT * FROM cliente WHERE cliente_id = ?";

        try (
            Connection conexion = Conexion.conectar();
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, id);

            try (ResultSet resultado = sentencia.executeQuery()) {
                if (resultado.next()) {
                    return Optional.of(convertir(resultado));
                }

                return Optional.empty();
            }
        }
    }

    private static Cliente convertir(ResultSet resultado)
        throws SQLException {

        return new Cliente(
            resultado.getInt("cliente_id"),
            resultado.getString("nombre"),
            resultado.getString("ap_paterno"),
            resultado.getString("ap_materno"),
            resultado.getString("telefono"),
            resultado.getString("correo"),
            resultado.getObject("creado_en", LocalDateTime.class)
        );
    }
}
