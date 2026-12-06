package clientes;

import database.Conexion;
import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Directorio {

    public record Fila(
        int clienteId, String nombre,
        String apPaterno, String apMaterno,
        String telefono, String correo,
        LocalDateTime creadoEn,
        Integer direccionId, String calle,
        String numero, String colonia,
        String ciudad, String estadoGeo, String cp
    ) {}

    public static List<Fila> consultar() throws SQLException {

        List<Fila> lista = new ArrayList<>();

        try (Connection c = Conexion.conectar();
             PreparedStatement p = c.prepareStatement("""
                 SELECT cl.*, d.direccion_id, d.calle, d.numero,
                        d.colonia, d.ciudad, d.estado_geo, d.cp
                 FROM vanabby.cliente cl
                 LEFT JOIN LATERAL (
                     SELECT * FROM vanabby.direccion_cliente
                     WHERE cliente_id = cl.cliente_id
                     ORDER BY es_principal DESC NULLS LAST, direccion_id
                     LIMIT 1
                 ) d ON TRUE
                 ORDER BY cl.cliente_id
                 """);
             ResultSet r = p.executeQuery()) {

            while (r.next()) {
                lista.add(new Fila(
                    r.getInt("cliente_id"),
                    r.getString("nombre"),
                    r.getString("ap_paterno"),
                    r.getString("ap_materno"),
                    r.getString("telefono"),
                    r.getString("correo"),
                    r.getObject("creado_en", LocalDateTime.class),
                    r.getObject("direccion_id", Integer.class),
                    r.getString("calle"),
                    r.getString("numero"),
                    r.getString("colonia"),
                    r.getString("ciudad"),
                    r.getString("estado_geo"),
                    r.getString("cp")
                ));
            }
        }

        return lista;
    }
}
