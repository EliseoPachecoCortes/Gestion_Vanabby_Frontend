package almacen;

import database.Conexion;
import java.sql.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;


public class Existencias {

    static void guardarExistencia(
        Connection c, int id, Ingrediente datos
    ) throws SQLException {

        Date caducidad = datos.proximaCaducidad() == null
            || datos.proximaCaducidad().isBlank()
            ? null : Date.valueOf(datos.proximaCaducidad());

        String sql = """
            UPDATE vanabby.lote_inventario
            SET cantidad = ?, unidad_medida_id = ?, fecha_caducidad = ?
            WHERE ingrediente_id = ?
            """;

        int modificados;

        try (PreparedStatement p = c.prepareStatement(sql)) {
            p.setBigDecimal(1, cero(datos.existencia()));
            p.setInt(2, datos.unidadMedidaId());
            p.setDate(3, caducidad);
            p.setInt(4, id);
            modificados = p.executeUpdate();
        }

        if (modificados > 1) {
            throw new IllegalStateException(
                "El ingrediente contiene varios lotes"
            );
        }

        if (modificados == 0) {
            try (PreparedStatement p = c.prepareStatement("""
                INSERT INTO vanabby.lote_inventario (
                    lote_id, ingrediente_id, numero_lote,
                    cantidad, unidad_medida_id,
                    fecha_caducidad, creado_en
                ) VALUES (
                    (SELECT COALESCE(MAX(lote_id), 0) + 1
                     FROM vanabby.lote_inventario),
                    ?, ?, ?, ?, ?, LOCALTIMESTAMP
                )
                """)) {

                p.setInt(1, id);
                p.setString(2, "ALM-" + id);
                p.setBigDecimal(3, cero(datos.existencia()));
                p.setInt(4, datos.unidadMedidaId());
                p.setDate(5, caducidad);
                p.executeUpdate();
            }
        }
    }

    static BigDecimal cero(BigDecimal valor) {
        return valor == null ? BigDecimal.ZERO : valor;
    }
}
