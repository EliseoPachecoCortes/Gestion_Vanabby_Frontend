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
import static compras.Fechas.fecha;

public class Registrar {

    public static Compra registrar(Orden orden) throws SQLException {

        if (orden == null || orden.proveedorId() <= 0
            || orden.detalles() == null || orden.detalles().isEmpty()) {
            throw new IllegalArgumentException("Orden incompleta");
        }

        HashSet<Integer> ingredientes = new HashSet<>();

        for (Detalle d : orden.detalles()) {
            if (d == null || d.ingredienteId() <= 0
                || d.cantidad() == null
                || d.cantidad().signum() <= 0
                || d.precioUnitario() == null
                || d.precioUnitario().signum() < 0
                || !ingredientes.add(d.ingredienteId())) {
                throw new IllegalArgumentException(
                    "Detalle de compra incorrecto"
                );
            }
        }

        try (Connection c = Conexion.conectar()) {
            c.setAutoCommit(false);

            try {
                int id;

                try (PreparedStatement p = c.prepareStatement("""
                    INSERT INTO vanabby.compra (
                        compra_id, proveedor_id, creado_en,
                        fecha_esperada, estado_compra_id
                    ) VALUES (
                        (SELECT COALESCE(MAX(compra_id), 0) + 1
                         FROM vanabby.compra),
                        ?, LOCALTIMESTAMP, ?, 1
                    )
                    RETURNING compra_id
                    """)) {

                    p.setInt(1, orden.proveedorId());
                    p.setDate(2, fecha(orden.fechaEsperada()));

                    try (ResultSet r = p.executeQuery()) {
                        r.next();
                        id = r.getInt(1);
                    }
                }

                for (Detalle d : orden.detalles()) {
                    registrarDetalle(c, id, d);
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

    private static void registrarDetalle(
        Connection c, int id, Detalle d
    ) throws SQLException {

        try (PreparedStatement p = c.prepareStatement("""
            INSERT INTO vanabby.detalle_compra (
                detalle_compra_id, compra_id, ingrediente_id,
                cantidad, precio_unitario, subtotal
            ) VALUES (
                (SELECT COALESCE(MAX(detalle_compra_id), 0) + 1
                 FROM vanabby.detalle_compra),
                ?, ?, ?, ?, ?
            )
            """)) {

            BigDecimal cantidad = d.cantidad()
                .setScale(4, RoundingMode.HALF_UP);

            BigDecimal precio = d.precioUnitario()
                .setScale(6, RoundingMode.HALF_UP);

            p.setInt(1, id);
            p.setInt(2, d.ingredienteId());
            p.setBigDecimal(3, cantidad);
            p.setBigDecimal(4, precio);
            p.setBigDecimal(5, cantidad.multiply(precio)
                .setScale(2, RoundingMode.HALF_UP));

            p.executeUpdate();
        }
    }
}
