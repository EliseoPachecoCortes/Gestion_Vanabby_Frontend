package produccion;

import java.sql.*;
import java.math.BigDecimal;
import java.math.RoundingMode;

public class Consumo {

    public static void descontar(
        Connection c, int produccionId, int recetaId,
        int unidades, int rendimiento
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT i.ingrediente_id, i.nombre,
                   i.unidad_medida_id, ri.cantidad
            FROM vanabby.receta_ingrediente ri
            JOIN vanabby.ingrediente i
                ON i.ingrediente_id = ri.ingrediente_id
            WHERE ri.receta_id = ?
            ORDER BY i.ingrediente_id
            """)) {

            p.setInt(1, recetaId);

            try (ResultSet r = p.executeQuery()) {
                if (!r.next())
                    throw new IllegalStateException("La receta no tiene ingredientes");

                do {
                    BigDecimal cantidad = r.getBigDecimal("cantidad");

                    if (cantidad == null || cantidad.signum() <= 0)
                        throw new IllegalStateException("Cantidad incorrecta en la receta");

                    BigDecimal necesaria = cantidad
                        .multiply(BigDecimal.valueOf(unidades))
                        .divide(BigDecimal.valueOf(rendimiento),
                            4, RoundingMode.CEILING);

                    consumirLotes(
                        c, produccionId,
                        r.getInt("ingrediente_id"),
                        r.getString("nombre"),
                        r.getInt("unidad_medida_id"),
                        necesaria
                    );

                } while (r.next());
            }
        }
    }

    private static void consumirLotes(
        Connection c, int produccionId, int ingredienteId,
        String nombre, int unidadId, BigDecimal restante
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            SELECT lote_id, cantidad
            FROM vanabby.lote_inventario
            WHERE ingrediente_id = ?
              AND unidad_medida_id = ?
              AND cantidad > 0
              AND (fecha_caducidad IS NULL
                   OR fecha_caducidad >= CURRENT_DATE)
            ORDER BY fecha_caducidad ASC NULLS LAST, lote_id
            FOR UPDATE
            """)) {

            p.setInt(1, ingredienteId);
            p.setInt(2, unidadId);

            try (ResultSet r = p.executeQuery()) {
                while (restante.signum() > 0 && r.next()) {
                    int loteId = r.getInt("lote_id");
                    BigDecimal disponible = r.getBigDecimal("cantidad");
                    BigDecimal consumo = disponible.min(restante);

                    try (PreparedStatement actualizar = c.prepareStatement("""
                        UPDATE vanabby.lote_inventario
                        SET cantidad = cantidad - ?
                        WHERE lote_id = ?
                        """)) {

                        actualizar.setBigDecimal(1, consumo);
                        actualizar.setInt(2, loteId);
                        actualizar.executeUpdate();
                    }

                    try (PreparedStatement detalle = c.prepareStatement("""
                        INSERT INTO vanabby.detalle_produccion (
                            produccion_id, ingrediente_id, lote_id,
                            unidad_medida_id, cantidad_consumida
                        ) VALUES (?, ?, ?, ?, ?)
                        """)) {

                        detalle.setInt(1, produccionId);
                        detalle.setInt(2, ingredienteId);
                        detalle.setInt(3, loteId);
                        detalle.setInt(4, unidadId);
                        detalle.setBigDecimal(5, consumo);
                        detalle.executeUpdate();
                    }

                    restante = restante.subtract(consumo);
                }
            }
        }

        if (restante.signum() > 0)
            throw new IllegalStateException(
                "Existencia insuficiente de " + nombre
            );
    }
}
