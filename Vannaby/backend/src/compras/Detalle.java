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

public record Detalle(
    int ingredienteId,
    String nombreIngrediente,
    BigDecimal cantidad,
    BigDecimal precioUnitario,
    BigDecimal subtotal
) {}
