# Conexión a la base de datos · Repostería Vanabby

El prototipo ya puede hablar con PostgreSQL a través de un pequeño servidor Node (`servidor/`).
Las pantallas siguen funcionando sin él (datos locales del navegador); con el servidor encendido,
el **login** valida contra la tabla `empleado` y queda lista la API para el resto de módulos.

## 1. Crear la base (una sola vez)

Necesitas PostgreSQL 14 o superior (el dump original es de la 17.5).

```bash
createdb -U postgres vanabbybd
psql -U postgres -c "CREATE USER vanabby WITH PASSWORD 'tu_clave'"
psql -U postgres -c "ALTER DATABASE vanabbybd OWNER TO vanabby"

cd servidor/sql
psql -U postgres -d vanabbybd -f 01_vanabbybd.sql          # tablas y datos
psql -U postgres -d vanabbybd -f 02_secuencias.sql         # autoincremento de los id
psql -U postgres -d vanabbybd -f 03_catalogos_pedido.sql   # estados y prioridades de pedido
psql -U postgres -d vanabbybd -f 04_claves_demo.sql        # claves de demostración (ver sección 3)
psql -U postgres -d vanabbybd -c "GRANT ALL ON SCHEMA vanabby TO vanabby" \
  -c "GRANT ALL ON ALL TABLES IN SCHEMA vanabby TO vanabby" \
  -c "GRANT ALL ON ALL SEQUENCES IN SCHEMA vanabby TO vanabby"
```

`01_vanabbybd.sql` es el contenido de tu `vanabbybd.sql` (que era un dump binario) convertido a SQL plano.
Los scripts 02 y 03 se pueden repetir sin romper nada.

Si la base ya existia antes de instalar la aplicacion, vuelve a ejecutar `02_secuencias.sql` con un usuario administrador de PostgreSQL. Sin ese paso los `INSERT` no pueden generar los identificadores y el servidor indicara que faltan las secuencias.

## 2. Configurar y arrancar

```bash
cd servidor
cp .env.example .env        # pon ahí tu usuario, clave y base
npm install
npm run bd:probar           # lista las tablas y cuántas filas tiene cada una
npm start                   # http://localhost:3000
```

Abre **http://localhost:3000/src/login.html** (no el archivo suelto): el servidor también sirve las pantallas.
Comprobación rápida: http://localhost:3000/api/salud debe responder `"ok": true`.

## 3. Contraseñas

Las claves de `empleado.clave_hash` en tu dump son de relleno (`$2a$10$adminhash`…), así que nadie puede entrar todavía.
El script `04_claves_demo.sql` ya les pone clave cifrada a cinco usuarios: `admin`→vanabby, `gerente1`→gerente, `cajero1`→pastel, `repostero1`→harina, `repartidor1`→ruta. Son claves de demostración: cámbialas antes de usar datos reales. Para cualquier otro usuario (se guarda cifrada con bcrypt):

```bash
npm run bd:clave -- admin vanabby
npm run bd:clave -- cajero1 pastel
```

Las filas con la clave en texto plano (`empleado10`, `Eliseo1`) entran con esa clave y se cifran solas en el primer acceso.
Tras 3 intentos fallidos la cuenta se bloquea (`empleado.bloqueado` + fila en `bloqueo`) y el Administrador la desbloquea.

Roles de la base → módulos de las pantallas: ADMIN→Administrador, GERENTE y SUPERVISOR→Gerente,
CAJERO y MARKETING→Cajero, REPOSTERO→Repostero, REPARTIDOR→Repartidor. Cámbialo en `js/api.js` (`ROL_PANTALLA`) si lo quieres distinto.

## API disponible (todas piden sesión salvo `salud` y `login`)

| Ruta | Qué hace |
|---|---|
| `GET /api/salud` | Comprueba la conexión |
| `POST /api/auth/login` | `{usuario, clave}` → token de sesión |
| `GET/POST /api/clientes`, `PUT/DELETE /api/clientes/:id` | Clientes con su dirección principal |
| `GET /api/categorias`, `GET/POST /api/productos`, `PUT/DELETE /api/productos/:id`, `POST /api/productos/:id/reactivar`, `GET /api/productos/:id/receta` | Productos, stock y receta |
| `GET/POST /api/pedidos`, `PATCH /api/pedidos/:id/estado`, `GET /api/pedidos/estados` | Crea pedido + venta + detalle en una transacción |
| `GET /api/insumos`, `GET/POST /api/insumos/:id/lotes`, `POST /api/insumos/:id/consumo` | Almacén por lotes; el consumo sigue FEFO y no descuenta nada si no alcanza |
| `GET /api/proveedores`, `GET/POST /api/compras` | Compras con detalle |
| `GET /api/usuarios`, `POST /api/usuarios/:id/desbloquear` | Solo Administrador |

Desde cualquier pantalla: `await Vanabby.api.get("/clientes")`, `Vanabby.api.post("/pedidos", {...})`, etc. (`js/api.js`).

## Lo que falta (necesita decisiones tuyas)

- **Conectar cada pantalla** a la API: Clientes, Productos, Pedidos, Almacén y Compras todavía leen datos locales. Los textos de la API ya están listos; falta cambiar el código de cada pantalla.
- **Campos que la pantalla tiene y la base no**: RFC y tipo de persona (física/moral) de Clientes, y la bitácora de auditoría (no hay tabla; hoy vive en el navegador).
- **Tablas de la base sin pantalla**: `anticipo`, `pago_venta`, `agenda`, `envio` (Pagos y Envíos) — la API de ellas aún no está hecha.
- Los datos de `pedido` venían vacíos en el dump, por eso la lista de pedidos empieza sin registros.
