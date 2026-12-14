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


public class Fechas {

    static Date fecha(String valor) {
        return valor == null || valor.isBlank()
            ? null : Date.valueOf(valor);
    }
}
