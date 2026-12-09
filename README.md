# Commit 1 de prueba del pipeline

# GTA VI Platinum

Guía y tracker del platino de GTA VI. Lista los 55 trofeos con su guía, propone una ruta en tres etapas para conseguirlos en una sola partida y permite a cada jugador marcar su progreso. Cada trofeo tiene un hilo donde los usuarios registrados comparten consejos con imágenes y votan los más útiles.

- Producción: https://integradora-devops.duckdns.org/platinum/
- Test: https://integradora-devops.duckdns.org/platinum-test/

## Funcionalidad

| Rol | Puede |
|---|---|
| Visitante | Ver trofeos, guías, ruta recomendada y comentarios |
| Jugador (`PLAYER`) | Todo lo anterior, marcar trofeos obtenidos, comentar con imagen, votar comentarios, editar su perfil y contraseña |
| SuperAdmin (`SUPERADMIN`) | Todo lo anterior, CRUD de trofeos, categorías y etapas de la ruta, moderación de comentarios y gestión de usuarios (rol y activo/inactivo) |

- Autenticación con JWT (HS256), contraseñas con BCrypt.
- Validación de entrada en el backend (Bean Validation) con errores por campo.
- Imágenes validadas por firma binaria (PNG, JPG, GIF, WebP) y tamaño máximo de 4 MB.
- PWA: instalable, con service worker y aviso sin conexión.

## Stack

- **Backend:** Spring Boot 4.2 (Java 21), Spring Security con OAuth2 Resource Server, Spring Data JPA, MySQL 8.
- **Frontend:** HTML, CSS y JavaScript sin framework, servido por Nginx.
- **Infraestructura:** Docker, Docker Compose, Jenkins, Nginx como proxy inverso, Let's Encrypt (certbot) y DuckDNS sobre una instancia EC2 compartida.

## Estructura

```
backend/        API Spring Boot y su Dockerfile
frontend/       Sitio estático, Dockerfile y config de Nginx
infra/nginx/    Rutas del proxy (platinum.conf), bloque HTTPS y script de renovación
infra/local/    MySQL y proxy para desarrollo local
docker-compose.yml
Jenkinsfile
.env.example
```

## Arquitectura en la EC2

```
Internet ──► proxy (Nginx, 80/443) ──┬─► platinum-front-{test,prod}  (red proxy-net)
                                     └─► platinum-api-{test,prod}    (red proxy-net)
                                                │
                                                ▼
                                          mysql (red db-net)
```

- Solo el proxy publica puertos (80 y 443). Los contenedores de la app usan `expose` y se alcanzan por nombre dentro de `proxy-net`.
- La API habla con MySQL por `db-net`. Cada ambiente tiene su propia base (`platinum_test`, `platinum_prod`).
- Las imágenes de los comentarios viven en un volumen de Docker por ambiente.

## Ramas y despliegue

```
main ──► develop ──PR──► test ──PR──► prod
```

1. El trabajo se hace en `develop`.
2. Un PR de `develop` a `test` dispara el job `platinum-test` por webhook de GitHub.
3. Un PR de `test` a `prod` dispara el job `platinum-prod`.

`test` y `prod` están protegidas: solo aceptan cambios por PR.

El `Jenkinsfile` detecta la rama, toma el `.env` del ambiente desde las credenciales de Jenkins (`platinum-env-test` o `platinum-env-prod`, tipo Secret file) y ejecuta:

1. **Construir imágenes:** `docker compose build --pull`
2. **Levantar servicios:** `docker compose up -d --remove-orphans`
3. **Verificar:** consulta `/actuator/health` de la API desde la red interna hasta que responda `UP`
4. **Limpiar:** `docker image prune -f`

## Variables de entorno

Ver `.env.example`. Los valores reales no están en el repositorio; viven en Jenkins como Secret file.

| Variable | Uso |
|---|---|
| `APP_ENV` | `test` o `prod`; nombra contenedores e imágenes |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexión a MySQL |
| `JWT_SECRET`, `JWT_EXPIRATION` | Firma y vigencia del token |
| `CORS_ALLOWED_ORIGINS` | Orígenes permitidos |
| `SUPERADMIN_USERNAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | SuperAdmin que se crea al primer arranque |

## Desarrollo local

```bash
docker network create proxy-net
docker network create db-net
docker compose -f infra/local/docker-compose.yml up -d
APP_ENV=test docker compose -p platinum-test --env-file local.env up -d --build
```

La app queda en http://localhost:8088/platinum-test/. `local.env` sigue el formato de `.env.example` y no se sube al repositorio.

## HTTPS

- El certificado se emite con certbot en modo webroot para `integradora-devops.duckdns.org`.
- El bloque 443 está en `infra/nginx/https.conf.template`. Cualquier acceso por HTTP redirige al dominio con HTTPS.
- `infra/nginx/renovar-certificado.sh` renueva el certificado y recarga el proxy. Corre por cron cada lunes.
