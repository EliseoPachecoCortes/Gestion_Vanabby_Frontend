FROM docker.io/library/nginx:alpine

COPY css/ /usr/share/nginx/html/css/
COPY img/ /usr/share/nginx/html/img/
COPY js/ /usr/share/nginx/html/js/
COPY src/*.html /usr/share/nginx/html/src/

EXPOSE 80
