package clientes.gestion;

import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Consultar {

    public record Direccion(
        int direccion_id,
        String alias,
        String calle,
        String numero,
        String colonia,
        String ciudad,
        String estado_geo,
        String cp,
        Short es_principal
    ) {}

    public record Fila(
        int cliente_id,
        String nombre,
        String ap_paterno,
        String ap_materno,
        String telefono,
        String correo,
        LocalDateTime creado_en,
        List<Direccion> direcciones
    ) {}

    public static List<Fila> listar() throws SQLException {

        List<Fila> lista = new ArrayList<>();

        for (var c : clientes.Consultar.listar()) {

            List<Direccion> direcciones = new ArrayList<>();

            for (var d : clientes.direcciones.Consultar
                    .listarPorCliente(c.clienteId())) {

                direcciones.add(new Direccion(
                    d.direccionId(), d.alias(), d.calle(),
                    d.numero(), d.colonia(), d.ciudad(),
                    d.estadoGeo(), d.cp(), d.esPrincipal()
                ));
            }

            lista.add(new Fila(
                c.clienteId(), c.nombre(),
                c.apPaterno(), c.apMaterno(),
                c.telefono(), c.correo(),
                c.creadoEn(), direcciones
            ));
        }

        return lista;
    }
}
