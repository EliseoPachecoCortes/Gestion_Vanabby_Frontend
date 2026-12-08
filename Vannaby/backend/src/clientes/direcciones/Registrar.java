package clientes.direcciones;

import database.Conexion;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;

public class Registrar {

    public static boolean registrar(DireccionCliente direccion)
        throws SQLException {
        try (Connection conexion = Conexion.conectar()) {
            return registrar(conexion, direccion);
        }
    }

    public static boolean registrar(Connection conexion, DireccionCliente direccion)
        throws SQLException {

        String sql = """
            INSERT INTO direccion_cliente (
                direccion_id,
                cliente_id,
                alias,
                calle,
                numero,
                colonia,
                ciudad,
                estado_geo,
                cp,
                es_principal
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;

        try (
            PreparedStatement sentencia = conexion.prepareStatement(sql)
        ) {
            sentencia.setInt(1, direccion.direccionId());
            sentencia.setInt(2, direccion.clienteId());
            sentencia.setString(3, direccion.alias());
            sentencia.setString(4, direccion.calle());
            sentencia.setString(5, direccion.numero());
            sentencia.setString(6, direccion.colonia());
            sentencia.setString(7, direccion.ciudad());
            sentencia.setString(8, direccion.estadoGeo());
            sentencia.setString(9, direccion.cp());
            sentencia.setObject(10, direccion.esPrincipal(), Types.SMALLINT);

            return Principal.ejecutar(conexion, sentencia, direccion);
        }
    }
}
