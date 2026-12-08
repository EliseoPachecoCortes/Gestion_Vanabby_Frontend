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

public record Compra(
    int compraId,
    int proveedorId,
    String nombreProveedor,
    LocalDateTime creadoEn,
    String fechaEsperada,
    String nombreEstado,
    BigDecimal total,
    List<Detalle> detalles
) {}
