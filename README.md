# Raveview

Reseñas de DJ sets (YouTube y SoundCloud): nota del 1 al 10, "estuve allí", seguir a amigos.

- **Stack:** Next.js 15 (App Router, server actions) · Postgres 17 · auth propia (scrypt + sesiones en BD).
- **Diseño:** ver [`DESIGN.md`](./DESIGN.md) (Geist / Geist Mono, un único acento `#C8EB6A`).
- **Esquema BD:** [`db/schema.sql`](./db/schema.sql) (se aplica solo al crear el volumen).

## Producción (servidor)

```bash
docker compose up -d --build        # web en 127.0.0.1:3010 + Postgres (sin puertos publicados)
```

Hacer admin a un usuario (solo los admins añaden sets):

```bash
docker exec raveview-db psql -U raveview -d raveview -c "UPDATE profiles SET is_admin=true WHERE username='USUARIO'"
```

## Desarrollo

Base de datos aparte (`raveview_dev`) en el mismo contenedor y `next dev` en 127.0.0.1:3011:

```bash
# una vez: crear la BD de desarrollo
docker exec raveview-db psql -U raveview -c 'CREATE DATABASE raveview_dev'
docker exec -i raveview-db psql -U raveview -d raveview_dev < db/schema.sql

# .env.development.local → DATABASE_URL=postgres://raveview:…@raveview-db:5432/raveview_dev
docker run -d --name raveview-dev --network raveview_default --user $(id -u):$(id -g) -e HOME=/tmp \
  -v "$PWD:/app" -w /app -p 127.0.0.1:3011:3011 node:22-bookworm-slim node_modules/.bin/next dev -p 3011 -H 0.0.0.0
```
