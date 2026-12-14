package compras;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.HashSet;


public class Consultar {

    public static List<Compra> consultar() throws SQLException {
        try (Connection c = Conexion.conectar()) {
            return consultar(c, 0);
        }
    }

    static List<Compra> consultar(Connection c, int id)
        throws SQLException {

        List<Compra> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT c.compra_id, c.proveedor_id, p.nombre,
                   c.creado_en, c.fecha_esperada, e.nombre_estado
            FROM vanabby.compra c
            LEFT JOIN vanabby.proveedor p
                ON c.proveedor_id = p.proveedor_id
            LEFT JOIN vanabby.estado_compra e
                ON c.estado_compra_id = e.estado_compra_id
            WHERE (? = 0 OR c.compra_id = ?)
            ORDER BY c.compra_id DESC
            """)) {

            p.setInt(1, id);
            p.setInt(2, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    int compraId = r.getInt("compra_id");
                    List<Detalle> detalles = detalles(c, compraId);

                    BigDecimal total = detalles.stream()
                        .map(Detalle::subtotal)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                    lista.add(new Compra(
                        compraId,
                        r.getInt("proveedor_id"),
                        r.getString("nombre"),
                        r.getObject("creado_en", LocalDateTime.class),
                        r.getString("fecha_esperada"),
                        r.getString("nombre_estado"),
                        total,
                        detalles
                    ));
                }
            }
        }

        return lista;
    }

    static List<Detalle> detalles(Connection c, int id)
        throws SQLException {

        List<Detalle> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT d.ingrediente_id, i.nombre, d.cantidad,
                   d.precio_unitario, d.subtotal
            FROM vanabby.detalle_compra d
            JOIN vanabby.ingrediente i
                ON d.ingrediente_id = i.ingrediente_id
            WHERE d.compra_id = ?
            ORDER BY d.detalle_compra_id
            """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    lista.add(new Detalle(
                        r.getInt("ingrediente_id"),
                        r.getString("nombre"),
                        r.getBigDecimal("cantidad"),
                        r.getBigDecimal("precio_unitario"),
                        r.getBigDecimal("subtotal")
                    ));
                }
            }
        }

        return lista;
    }
}
