package pedidos;

import database.Conexion;
import pedidos.ventas.ConsultarDetalles;
import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

public class Consultar {

    public static List<Pedido> listar() throws SQLException {
        try (Connection c = Conexion.conectar()) {
            return consultar(c, 0);
        }
    }

    public static Pedido uno(Connection c, int id) throws SQLException {
        var lista = consultar(c, id);

        if (lista.isEmpty())
            throw new NoSuchElementException("Pedido no encontrado");

        return lista.getFirst();
    }

    private static List<Pedido> consultar(Connection c, int id)
        throws SQLException {

        List<Pedido> lista = new ArrayList<>();

        try (PreparedStatement p = c.prepareStatement("""
            SELECT p.*, e.nombre_estado, pr.nombre_prioridad,
                   CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                       cl.ap_materno) AS nombre_cliente,
                   v.venta_id, en.envio_id,
                   en.direccion_id, en.costo_envio
            FROM vanabby.pedido p
            JOIN vanabby.cliente cl ON cl.cliente_id = p.cliente_id
            JOIN vanabby.estado_pedido e
                ON e.estado_pedido_id = p.estado_pedido_id
            JOIN vanabby.prioridad pr
                ON pr.prioridad_id = p.prioridad_id
            LEFT JOIN LATERAL (
                SELECT venta_id FROM vanabby.venta
                WHERE pedido_id = p.pedido_id
                ORDER BY venta_id LIMIT 1
            ) v ON TRUE
            LEFT JOIN LATERAL (
                SELECT envio_id, direccion_id, costo_envio
                FROM vanabby.envio
                WHERE pedido_id = p.pedido_id
                ORDER BY envio_id LIMIT 1
            ) en ON TRUE
            WHERE (? = 0 OR p.pedido_id = ?)
            ORDER BY p.pedido_id DESC
            """)) {

            p.setInt(1, id);
            p.setInt(2, id);

            try (ResultSet r = p.executeQuery()) {
                while (r.next()) {
                    Integer ventaId = r.getObject("venta_id", Integer.class);
                    Integer envioId = r.getObject("envio_id", Integer.class);

                    Envio envio = envioId == null ? null : new Envio(
                        envioId,
                        r.getInt("direccion_id"),
                        r.getBigDecimal("costo_envio")
                    );

                    lista.add(new Pedido(
                        r.getInt("pedido_id"),
                        r.getInt("cliente_id"),
                        r.getString("nombre_cliente"),
                        r.getInt("estado_pedido_id"),
                        r.getString("nombre_estado"),
                        r.getInt("prioridad_id"),
                        r.getString("nombre_prioridad"),
                        r.getObject("fecha_pedido", LocalDateTime.class),
                        r.getObject("fecha_entrega_programada", LocalDateTime.class),
                        ventaId,
                        ConsultarDetalles.consultar(c, ventaId),
                        envio,
                        r.getString("motivo_cancelacion"),
                        r.getString("comentario_cancelacion"),
                        r.getString("extras")
                    ));
                }
            }
        }

        return lista;
    }
}
