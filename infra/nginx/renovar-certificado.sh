#!/bin/sh
# Renueva los certificados de Let's Encrypt (webroot) y recarga el proxy. Lo corre cron.
cd "$HOME/environment"
docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" -v "$PWD/certbot/www:/var/www/certbot" \
  certbot/certbot renew --webroot -w /var/www/certbot --quiet \
  && docker exec proxy nginx -s reload
