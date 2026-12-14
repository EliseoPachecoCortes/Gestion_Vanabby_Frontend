package compras.proveedores;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

import static compras.proveedores.Consultar.consultar;

public class Guardar {

    public static Proveedor guardar(int id, Proveedor datos)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                boolean nuevo = id == 0;

                String sql = nuevo ? """
                    INSERT INTO vanabby.proveedor (
                        nombre, contacto_nombre, telefono,
                        correo, notas, proveedor_id
                    ) VALUES (?, ?, ?, ?, ?,
                        (SELECT COALESCE(MAX(proveedor_id), 0) + 1
                         FROM vanabby.proveedor))
                    RETURNING proveedor_id
                    """ : """
                    UPDATE vanabby.proveedor
                    SET nombre = ?, contacto_nombre = ?,
                        telefono = ?, correo = ?, notas = ?
                    WHERE proveedor_id = ?
                    RETURNING proveedor_id
                    """;

                try (PreparedStatement p = c.prepareStatement(sql)) {
                    p.setString(1, datos.nombre());
                    p.setString(2, datos.contactoNombre());
                    p.setString(3, datos.telefono());
                    p.setString(4, datos.correo());
                    p.setString(5, datos.notas());

                    if (!nuevo) p.setInt(6, id);

                    try (ResultSet r = p.executeQuery()) {
                        if (!r.next()) {
                            c.rollback();
                            return null;
                        }
                        id = r.getInt(1);
                    }
                }

                guardarDireccion(c, id, datos);

                Proveedor resultado = consultar(c, id).getFirst();
                c.commit();

                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    private static void guardarDireccion(
        Connection c, int id, Proveedor d
    ) throws SQLException {

        int actualizados;

        try (PreparedStatement p = c.prepareStatement("""
            UPDATE vanabby.direccion_proveedor
            SET calle = ?, numero = ?, colonia = ?,
                ciudad = ?, estado_geo = ?, cp = ?
            WHERE direccion_id = (
                SELECT direccion_id
                FROM vanabby.direccion_proveedor
                WHERE proveedor_id = ?
                ORDER BY es_principal DESC NULLS LAST, direccion_id
                LIMIT 1
            )
            """)) {

            datosDireccion(p, d);
            p.setInt(7, id);
            actualizados = p.executeUpdate();
        }

        if (actualizados == 0) {
            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.direccion_proveedor (
                    calle, numero, colonia, ciudad, estado_geo, cp,
                    proveedor_id, direccion_id, alias, es_principal
                ) VALUES (?, ?, ?, ?, ?, ?, ?,
                    (SELECT COALESCE(MAX(direccion_id), 0) + 1
                     FROM vanabby.direccion_proveedor),
                    'Principal', 1)
                """)) {

                datosDireccion(p, d);
                p.setInt(7, id);
                p.executeUpdate();
            }
        }
    }

    private static void datosDireccion(PreparedStatement p, Proveedor d)
        throws SQLException {

        p.setString(1, d.calle());
        p.setString(2, d.numero());
        p.setString(3, d.colonia());
        p.setString(4, d.ciudad());
        p.setString(5, d.estadoGeo());
        p.setString(6, d.cp());
    }
}
