# Catálogo de códigos postales

Descargar Oaxaca.txt en formato TXT desde Correos de México.

Después de instalar el esquema PostgreSQL, ejecutar:

    iconv -f ISO-8859-1 -t UTF-8 ~/Descargas/Oaxaca.txt |
        tail -n +3 |
        cut -d '|' -f1,2,4,5,6 |
        sudo -u postgres psql -X -d vannabyDB -v ON_ERROR_STOP=1 -c "COPY vanabby.codigo_postal FROM STDIN DELIMITER '|';"

Otorgar permiso SELECT sobre vanabby.codigo_postal al usuario de conexión de la aplicación.

El catálogo abarca únicamente Oaxaca. Para otros estados se permite la captura manual.
