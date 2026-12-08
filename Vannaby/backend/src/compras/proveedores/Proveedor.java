package compras.proveedores;

import database.Conexion;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public record Proveedor(
    int proveedorId,
    String nombre,
    String contactoNombre,
    String telefono,
    String correo,
    String notas,
    String calle,
    String numero,
    String colonia,
    String ciudad,
    String estadoGeo,
    String cp
) {}
