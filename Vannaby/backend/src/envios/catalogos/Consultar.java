package envios.catalogos;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public record Opcion(int id, String descripcion) {}

    public static List<Opcion> listar(String tipo) throws SQLException {

        String sql = switch (tipo) {

            case "pedidos" -> """
                SELECT pe.pedido_id,
                    CONCAT('PED-', pe.pedido_id, ' - ',
                        CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                            cl.ap_materno))
                FROM vanabby.pedido pe
                JOIN vanabby.cliente cl
                    ON cl.cliente_id = pe.cliente_id
                WHERE pe.estado_pedido_id <> 7
                ORDER BY pe.pedido_id DESC
                """;

            case "direcciones" -> """
                SELECT d.direccion_id,
                    CONCAT_WS(' - ',
                        CONCAT_WS(' ', cl.nombre, cl.ap_paterno,
                            cl.ap_materno),
                        CONCAT_WS(', ', d.calle, d.numero,
                            d.colonia, d.ciudad, d.cp))
                FROM vanabby.direccion_cliente d
                JOIN vanabby.cliente cl
                    ON cl.cliente_id = d.cliente_id
                ORDER BY d.direccion_id
                """;

            case "empleados" -> """
                SELECT empleado_id,
                    CONCAT_WS(' ', nombre, ap_paterno, ap_materno)
                FROM vanabby.empleado
                WHERE rol_id = (
                    SELECT rol_id FROM vanabby.rol
                    WHERE nombre_rol = 'REPARTIDOR'
                )
                AND activo = TRUE
                ORDER BY empleado_id
                """;

            default -> throw new IllegalArgumentException(
                "Catalogo incorrecto"
            );
        };

        List<Opcion> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement(sql);
             ResultSet r = p.executeQuery()) {

            while (r.next())
                lista.add(new Opcion(r.getInt(1), r.getString(2)));
        }

        return lista;
    }
}
