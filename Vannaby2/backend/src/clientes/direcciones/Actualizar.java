package clientes.direcciones;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;

public class Actualizar {

    public static boolean actualizar(DireccionCliente direccion)
        throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            return actualizar(conexion, direccion);
        }
    }

    public static boolean actualizar(Connection conexion, DireccionCliente direccion)
        throws SQLException {

        String sql = """
            UPDATE direccion_cliente
            SET alias = ?,
                calle = ?,
                numero = ?,
                colonia = ?,
                ciudad = ?,
                estado_geo = ?,
                cp = ?,
                es_principal = ?
            WHERE direccion_id = ?
              AND cliente_id = ?
            """;

        try (
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setString(1, direccion.alias());
            sentencia.setString(2, direccion.calle());
            sentencia.setString(3, direccion.numero());
            sentencia.setString(4, direccion.colonia());
            sentencia.setString(5, direccion.ciudad());
            sentencia.setString(6, direccion.estadoGeo());
            sentencia.setString(7, direccion.cp());
            sentencia.setObject(8, direccion.esPrincipal(), Types.SMALLINT);
            sentencia.setInt(9, direccion.direccionId());
            sentencia.setInt(10, direccion.clienteId());

            return Principal.ejecutar(conexion, sentencia, direccion);
        }
    }
}
