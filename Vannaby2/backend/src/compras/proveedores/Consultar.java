package compras.proveedores;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;


public class Consultar {

    public static List<Proveedor> consultar() throws SQLException {
        try (Connection c = Conexion.conectar()) {
            return consultar(c, 0);
        }
    }

    static List<Proveedor> consultar(Connection c, int id)
        throws SQLException {

        List<Proveedor> lista = new ArrayList<>();

        String sql = """
            SELECT p.*, d.calle, d.numero, d.colonia,
                   d.ciudad, d.estado_geo, d.cp
            FROM vanabby.proveedor p
            LEFT JOIN LATERAL (
                SELECT *
                FROM vanabby.direccion_proveedor
                WHERE proveedor_id = p.proveedor_id
                ORDER BY es_principal DESC NULLS LAST, direccion_id
                LIMIT 1
            ) d ON TRUE
            WHERE (? = 0 OR p.proveedor_id = ?)
            ORDER BY p.proveedor_id
            """;

        try (PreparedStatement p = c.prepareStatement(sql)) {
            p.setInt(1, id);
            p.setInt(2, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    lista.add(new Proveedor(
                        r.getInt("proveedor_id"),
                        r.getString("nombre"),
                        r.getString("contacto_nombre"),
                        r.getString("telefono"),
                        r.getString("correo"),
                        r.getString("notas"),
                        r.getString("calle"),
                        r.getString("numero"),
                        r.getString("colonia"),
                        r.getString("ciudad"),
                        r.getString("estado_geo"),
                        r.getString("cp")
                    ));
                }
            }
        }

        return lista;
    }
}
