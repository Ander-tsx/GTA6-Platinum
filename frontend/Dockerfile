# Sitio estático: nginx sirve los archivos tal cual
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

WORKDIR /usr/share/nginx/html
COPY index.html trophy.html login.html admin.html sw.js manifest.webmanifest ./
COPY css ./css
COPY js ./js
COPY assets ./assets

EXPOSE 80
