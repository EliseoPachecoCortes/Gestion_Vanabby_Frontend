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

import static compras.Consultar.consultar;
import static compras.Consultar.detalles;
import static compras.CambiarEstado.cambiarEstado;
import static compras.Fechas.fecha;

public class Recibir {

    public static Compra recibir(int id, Recepcion recepcion)
        throws SQLException {

        if (recepcion == null || recepcion.lotes() == null) {
            throw new IllegalArgumentException("Lotes requeridos");
        }

        HashMap<Integer, Lote> lotes = new HashMap<>();

        for (Lote l : recepcion.lotes()) {
            if (l == null || l.ingredienteId() <= 0
                || l.numeroLote() == null || l.numeroLote().isBlank()
                || lotes.putIfAbsent(l.ingredienteId(), l) != null) {

                throw new IllegalArgumentException("Lote incorrecto");
            }
        }

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                if (!cambiarEstado(c, id, 3)) {
                    c.rollback();
                    return null;
                }

                List<Detalle> detalles = detalles(c, id);
                HashSet<Integer> esperados = new HashSet<>();

                for (Detalle d : detalles) {
                    esperados.add(d.ingredienteId());
                }

                if (detalles.isEmpty()
                    || !esperados.equals(lotes.keySet())) {

                    throw new IllegalArgumentException(
                        "Los lotes no corresponden a la compra"
                    );
                }

                for (Detalle d : detalles) {
                    registrarLote(c, d, lotes.get(d.ingredienteId()));
                }

                Compra resultado = consultar(c, id).getFirst();

                c.commit();
                return resultado;

            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            }
        }
    }

    private static void registrarLote(
        Connection c, Detalle d, Lote lote
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            INSERT INTO vanabby.lote_inventario (
                lote_id, ingrediente_id, numero_lote,
                cantidad, unidad_medida_id,
                fecha_caducidad, creado_en
            )
            SELECT
                (SELECT COALESCE(MAX(lote_id), 0) + 1
                 FROM vanabby.lote_inventario),
                ingrediente_id, ?, ?, unidad_medida_id,
                ?, LOCALTIMESTAMP
            FROM vanabby.ingrediente
            WHERE ingrediente_id = ?
            """)) {

            p.setString(1, lote.numeroLote());
            p.setBigDecimal(2, d.cantidad());
            p.setDate(3, fecha(lote.fechaCaducidad()));
            p.setInt(4, d.ingredienteId());

            if (p.executeUpdate() != 1) {
                throw new IllegalArgumentException(
                    "Ingrediente no encontrado"
                );
            }
        }
    }
}
