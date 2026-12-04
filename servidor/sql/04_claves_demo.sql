-- Claves de demostración (cifradas con bcrypt). Cámbialas antes de usar el sistema con datos reales:
--   npm run bd:clave -- <usuario> <nueva clave>
-- Usuario → clave: admin → vanabby, gerente1 → gerente, cajero1 → pastel, repostero1 → harina, repartidor1 → ruta
-- No toca a super1, marketing1, empleado8 ni empleado9, ni a los que ya tienen clave en texto plano.
UPDATE vanabby.empleado SET clave_hash='$2a$10$5ZwXJG2cN/MKNJVAkWXYV.McdP3yqLaJq1HJ620Y8UGlTSaU8amZi', bloqueado=0, intentos_fallidos=0 WHERE nombre_usuario='admin';
UPDATE vanabby.empleado SET clave_hash='$2a$10$YvGeAxP1/IbHiRcZuggQ.eoMYRAdoLR9qSCdwjRVesTZnUUT4qoSG', bloqueado=0, intentos_fallidos=0 WHERE nombre_usuario='gerente1';
UPDATE vanabby.empleado SET clave_hash='$2a$10$em2QSXmxHVouGLQ1ixVrQuPTI5f7TTuWiEJMsnX7rk5waRqrghCXe', bloqueado=0, intentos_fallidos=0 WHERE nombre_usuario='cajero1';
UPDATE vanabby.empleado SET clave_hash='$2a$10$FKgXzwWx1Q5.ORp.xOuU5OnAYVp6aecAE78P2s2cYsOGByISS3uvu', bloqueado=0, intentos_fallidos=0 WHERE nombre_usuario='repostero1';
UPDATE vanabby.empleado SET clave_hash='$2a$10$zQzCgaMpyduBE5sIZtu67uQaIxIMTzpD7AK/BgMQZ41C.LpcWNQtu', bloqueado=0, intentos_fallidos=0 WHERE nombre_usuario='repartidor1';
