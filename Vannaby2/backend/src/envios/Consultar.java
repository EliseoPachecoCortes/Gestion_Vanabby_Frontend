package envios;

import database.Conexion;
import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public static List<Envio> listar() throws SQLException {

        List<Envio> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT en.*, cl.telefono,
                     pe.fecha_entrega_programada, pe.cliente_id,
                     d.cp, d.colonia, d.ciudad, d.estado_geo,
                     CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                         cl.ap_materno) AS cliente,
                     CONCAT_WS(', ', d.calle, d.numero, d.colonia,
                         d.ciudad, d.estado_geo, d.cp) AS direccion,
                     CONCAT_WS(' ', em.nombre, em.ap_paterno,
                         em.ap_materno) AS empleado,
                     CASE
                         WHEN en.fecha_entrega_real IS NOT NULL
                             THEN 'Entregado'
                         WHEN en.fecha_salida IS NOT NULL
                             THEN 'En camino'
                         ELSE 'Pendiente'
                     END AS estado
                 FROM vanabby.envio en
                 JOIN vanabby.pedido pe
                     ON pe.pedido_id = en.pedido_id
                 JOIN vanabby.cliente cl
                     ON cl.cliente_id = pe.cliente_id
                 JOIN vanabby.direccion_cliente d
                     ON d.direccion_id = en.direccion_id
                 LEFT JOIN vanabby.empleado em
                     ON em.empleado_id = en.empleado_id
                 WHERE pe.estado_pedido_id <> 7
                 ORDER BY en.envio_id DESC
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Envio(
                    r.getInt("envio_id"),
                    r.getInt("pedido_id"),
                    r.getInt("direccion_id"),
                    r.getObject("empleado_id", Integer.class),
                    r.getBigDecimal("costo_envio"),
                    r.getObject("fecha_salida", LocalDateTime.class),
                    r.getObject("fecha_entrega_real", LocalDateTime.class),
                    r.getString("notas"),
                    r.getString("cliente"),
                    r.getString("telefono"),
                    r.getString("direccion"),
                    r.getString("empleado"),
                    r.getString("estado"),
                    r.getBigDecimal("latitud"),
                    r.getBigDecimal("longitud"),
                    r.getObject("fecha_entrega_programada", LocalDateTime.class),
                    r.getInt("cliente_id"),
                    r.getString("cp"),
                    r.getString("colonia"),
                    r.getString("ciudad"),
                    r.getString("estado_geo")
                ));
            }
        }

        return lista;
    }
}
