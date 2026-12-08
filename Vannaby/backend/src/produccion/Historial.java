package produccion;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

public class Historial {

    public record Uso(
        String insumo,
        String lote,
        BigDecimal cantidad,
        String unidad
    ) {}

    public record Registro(
        int id,
        int productoId,
        String producto,
        int recetaId,
        int unidades,
        String fecha,
        String hora,
        String usuario,
        List<Uso> consumo
    ) {}

    public static List<Registro> listar() throws SQLException {

        List<Registro> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT pr.*, p.nombre
                 FROM vanabby.produccion pr
                 JOIN vanabby.producto p
                     ON p.producto_id = pr.producto_id
                 ORDER BY pr.fecha_produccion DESC,
                          pr.produccion_id DESC
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                int id = r.getInt("produccion_id");
                Integer empleado = r.getObject("empleado_id", Integer.class);
                LocalDateTime fecha = r.getObject(
                    "fecha_produccion", LocalDateTime.class
                );

                lista.add(new Registro(
                    id,
                    r.getInt("producto_id"),
                    r.getString("nombre"),
                    r.getInt("receta_id"),
                    r.getInt("unidades"),
                    fecha.toLocalDate().toString(),
                    fecha.format(DateTimeFormatter.ofPattern("HH:mm")),
                    empleado == null ? "—" : "Empleado #" + empleado,
                    consumo(c, id)
                ));
            }
        }

        return lista;
    }

    private static List<Uso> consumo(Connection c, int id)
        throws SQLException {

        List<Uso> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT i.nombre, l.numero_lote,
                   d.cantidad_consumida, u.simbolo
            FROM vanabby.detalle_produccion d
            JOIN vanabby.ingrediente i
                ON i.ingrediente_id = d.ingrediente_id
            JOIN vanabby.lote_inventario l
                ON l.lote_id = d.lote_id
            JOIN vanabby.unidad_medida u
                ON u.unidad_medida_id = d.unidad_medida_id
            WHERE d.produccion_id = ?
            ORDER BY d.detalle_produccion_id
            """)) {

            p.setInt(1, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    lista.add(new Uso(
                        r.getString("nombre"),
                        r.getString("numero_lote"),
                        r.getBigDecimal("cantidad_consumida"),
                        r.getString("simbolo")
                    ));
                }
            }
        }

        return lista;
    }
}
