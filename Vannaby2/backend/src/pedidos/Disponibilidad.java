package pedidos;

import database.Conexion;
import java.sql.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

public class Disponibilidad {

    public record Solicitud(
        int pedidoId,
        String fechaEntregaProgramada,
        List<Detalle> detalles
    ) {}

    public record Resultado(
        boolean disponible,
        String fechaDisponible,
        long minutosCola,
        long minutosPedido,
        String mensaje
    ) {}

    private record Producto(
        String nombre, long stock, long comprometido,
        int rendimiento, int tiempo, boolean activo
    ) {}

    public static Resultado consultar(Solicitud solicitud)
        throws SQLException {

        try (Connection c = Conexion.conectar()) {
            return calcular(c, solicitud);
        }
    }

    public static void exigir(Connection c, int id, DatosPedido datos)
        throws SQLException {

        // Serializa el registro y la actualización de pedidos.
        try (Statement s = c.createStatement()) {
            s.execute("""
                LOCK TABLE vanabby.pedido
                IN SHARE ROW EXCLUSIVE MODE
                """);
        }

        Resultado resultado = calcular(c, new Solicitud(
            id, datos.fechaEntregaProgramada(), datos.detalles()
        ));

        if (!resultado.disponible())
            throw new IllegalStateException(resultado.mensaje());
    }

    private static long minutos(Producto p, long faltantes) {
        return faltantes <= 0 ? 0 :
            Math.multiplyExact(
                1 + (faltantes - 1) / p.rendimiento(), p.tiempo()
            );
    }

    private static LocalDateTime inicioLaboral(LocalDateTime fecha) {
        LocalTime hora = fecha.toLocalTime();

        if (hora.isBefore(LocalTime.of(10, 0)))
            return fecha.toLocalDate().atTime(10, 0);

        if (!hora.isBefore(LocalTime.of(15, 0))
            && hora.isBefore(LocalTime.of(16, 0)))
            return fecha.toLocalDate().atTime(16, 0);

        if (!hora.isBefore(LocalTime.of(21, 0)))
            return fecha.toLocalDate().plusDays(1).atTime(10, 0);

        return fecha;
    }

    private static LocalDateTime sumarTrabajo(
        LocalDateTime fecha, long minutos
    ) {
        fecha = inicioLaboral(fecha);

        while (minutos > 0) {
            if (fecha.toLocalTime().equals(LocalTime.of(10, 0))
                && minutos > 600) {
                long dias = (minutos - 1) / 600;
                fecha = fecha.plusDays(dias);
                minutos -= dias * 600;
            }

            LocalDateTime fin = fecha.toLocalDate().atTime(
                fecha.getHour() < 15 ? 15 : 21, 0
            );

            long disponibles = Duration.between(fecha, fin).toMinutes();

            if (minutos <= disponibles)
                return fecha.plusMinutes(minutos);

            minutos -= disponibles;
            fecha = inicioLaboral(fin);
        }

        return fecha;
    }

    private static Resultado calcular(Connection c, Solicitud s)
        throws SQLException {

        if (s == null || s.detalles() == null || s.detalles().isEmpty())
            throw new IllegalArgumentException("Agrega productos");

        LocalDateTime entrega = LocalDateTime.parse(
            s.fechaEntregaProgramada()
        );

        Map<Integer, Producto> catalogo = new HashMap<>();

        try (PreparedStatement p = c.prepareStatement("""
            WITH compromisos AS (
                SELECT d.producto_id, SUM(d.cantidad) AS cantidad
                FROM vanabby.pedido pe
                JOIN vanabby.venta v ON v.pedido_id = pe.pedido_id
                JOIN vanabby.detalle_venta d ON d.venta_id = v.venta_id
                WHERE pe.estado_pedido_id BETWEEN 1 AND 5
                  AND pe.pedido_id <> ?
                GROUP BY d.producto_id
            )
            SELECT p.producto_id, p.nombre, p.activo,
                   COALESCE(i.stock_disponible, 0) AS stock,
                   COALESCE(co.cantidad, 0) AS comprometido,
                   r.rendimiento, r.tiempo_estimado_min
            FROM vanabby.producto p
            LEFT JOIN vanabby.inventario_producto i
                ON i.producto_id = p.producto_id
            LEFT JOIN compromisos co
                ON co.producto_id = p.producto_id
            LEFT JOIN LATERAL (
                SELECT rendimiento, tiempo_estimado_min
                FROM vanabby.receta
                WHERE producto_id = p.producto_id
                ORDER BY receta_id DESC LIMIT 1
            ) r ON TRUE
            """)) {

            p.setInt(1, s.pedidoId());

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    catalogo.put(r.getInt("producto_id"), new Producto(
                        r.getString("nombre"),
                        r.getLong("stock"),
                        r.getLong("comprometido"),
                        r.getInt("rendimiento"),
                        r.getInt("tiempo_estimado_min"),
                        r.getBoolean("activo")
                    ));
                }
            }
        }

        long minutosCola = 0;
        String colaSinReceta = null;

        for (Producto p : catalogo.values()) {
            long faltantes = Math.max(0, p.comprometido() - p.stock());

            if (faltantes == 0) continue;

            if (p.rendimiento() <= 0 || p.tiempo() <= 0) {
                colaSinReceta = p.nombre();
                continue;
            }

            minutosCola += minutos(p, faltantes);
        }

        Map<Integer, Long> solicitados = new HashMap<>();

        for (Detalle d : s.detalles()) {
            if (d == null || d.cantidad() <= 0)
                throw new IllegalArgumentException("Cantidad incorrecta");

            solicitados.merge(
                d.productoId(), (long) d.cantidad(), Long::sum
            );
        }

        long minutosPedido = 0;

        for (var item : solicitados.entrySet()) {
            Producto p = catalogo.get(item.getKey());

            if (p == null || !p.activo())
                throw new IllegalStateException("Producto no disponible");

            long libres = Math.max(0, p.stock() - p.comprometido());
            long faltantes = Math.max(0, item.getValue() - libres);

            if (faltantes == 0) continue;

            if (p.rendimiento() <= 0 || p.tiempo() <= 0)
                return new Resultado(false, null, minutosCola, 0,
                    p.nombre() + ": existencias insuficientes y sin receta válida.");

            minutosPedido += minutos(p, faltantes);
        }

        if (minutosPedido > 0 && colaSinReceta != null)
            return new Resultado(false, null, minutosCola, minutosPedido,
                "No se puede estimar la cola: falta una receta válida para "
                + colaSinReceta);

        if (minutosPedido > 0) {
            try (Statement p = c.createStatement();
                 ResultSet r = p.executeQuery("""
                    SELECT COUNT(*)
                    FROM vanabby.empleado e
                    JOIN vanabby.rol r ON r.rol_id = e.rol_id
                    WHERE e.activo AND r.nombre_rol = 'REPOSTERO'
                    """)) {

                r.next();

                if (r.getInt(1) == 0)
                    return new Resultado(false, null, minutosCola,
                        minutosPedido, "No hay reposteros activos.");
            }
        }

        LocalDateTime ahora = LocalDateTime.now()
            .plusMinutes(1).withSecond(0).withNano(0);

        LocalDateTime disponible = sumarTrabajo(
            ahora,
            minutosPedido == 0 ? 0 : minutosCola + minutosPedido
        );

        boolean viable = !entrega.isBefore(disponible);

        String fecha = disponible.format(
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
        );

        return new Resultado(
            viable, disponible.toString(), minutosCola, minutosPedido,
            viable
                ? "Disponible para la fecha solicitada."
                : "Sin disponibilidad. Primera entrega estimada: " + fecha
        );
    }
}
