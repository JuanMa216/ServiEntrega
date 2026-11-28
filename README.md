# ServiEntrega — Base de Datos PostgreSQL

Implementación relacional en **PostgreSQL** (normalizada en **3FN**) para el proyecto final de **Bases de Datos I**: *Sistema de Gestión Logística y Trazabilidad de Envíos*.

## Cambios aplicados respecto al planteamiento inicial

Siguiendo la recomendación del profesor de eliminar la entidad débil `Historial`, el seguimiento del estado de cada encomienda se modela directamente con **atributos atómicos en `envio`** (preservando 1FN, 2FN y 3FN) y validando su ciclo de vida mediante triggers:

- `estado_actual` (`Admitido` → `En tránsito` → `En reparto` → `Entregado`)
- `fecha_actualizacion` (marca temporal `TIMESTAMPTZ` del último cambio)
- `id_sede_actual` (sede del empleado que registró el último evento)
- `id_empleado_actualizacion` (empleado responsable de la última actualización)
- `observacion_estado` (detalle del estado o novedad operativa)

## Estructura del proyecto

- [`docker-compose.yml`](docker-compose.yml): Levanta PostgreSQL 16 (`America/Bogota`) y ejecuta automáticamente `db/init/*.sql` al inicializar el volumen.
- [`.env.example`](.env.example): Variables de entorno de ejemplo para PostgreSQL y la cadena `DATABASE_URL` de NestJS.
- [`db/init/01_schema.sql`](db/init/01_schema.sql): Tablas `sede`, `persona`, `cliente`, `empleado`, `cuenta_usuario`, `parametro_tarifa`, `envio`, secuencia `seq_numero_guia` e índices B-Tree.
- [`db/init/02_functions_triggers.sql`](db/init/02_functions_triggers.sql):
  - `fn_generar_numero_guia()` (`GUIA-YYYY-000001`)
  - `fn_calcular_flete()` (mayor entre peso físico real y peso volumétrico con divisor `5000`, más seguro sobre `valor_declarado`)
  - `trg_envio_before_insert`, `trg_envio_before_update` (transición secuencial, inmutabilidad de admisión y bloqueo sobre `Entregado`), `trg_envio_prevent_delete`
  - Funciones de apoyo para NestJS: `sp_registrar_cliente`, `sp_actualizar_estado_envio`, `fn_autenticar_usuario`
- [`db/init/03_roles_views_rls.sql`](db/init/03_roles_views_rls.sql):
  - Vistas con `security_invoker = true`: `v_tracking_envio`, `v_envios_operacion`, `v_auditoria_envios`
  - Roles RBAC (`rol_cliente`, `rol_empleado`, `rol_administrador`, `app_backend`) con `GRANT`/`REVOKE` y políticas **Row-Level Security (RLS)** en `envio` y `persona`.
- [`db/init/04_seed.sql`](db/init/04_seed.sql): Datos semilla (sedes, tarifa vigente, personas, clientes, empleados, cuentas de acceso y envíos en distintos estados). Contraseña de las cuentas demo: `ClaveDemo2026*`.
- [`db/tests/verify_db.sql`](db/tests/verify_db.sql): Suite automatizada de pruebas de triggers, restricciones, RBAC y RLS.

## Puesta en marcha

1. Copia el archivo de variables de entorno si deseas personalizar credenciales:
   ```bash
   cp .env.example .env
   ```
2. Levanta el contenedor de PostgreSQL:
   ```bash
   docker compose up -d
   ```
3. Ejecuta la suite de verificación SQL:
   ```bash
   docker compose exec -T postgres psql -U postgres -d servientrega_db -v ON_ERROR_STOP=1 < db/tests/verify_db.sql
   ```
   *(Para reiniciar desde cero los scripts de `db/init/`, ejecuta `docker compose down -v && docker compose up -d`.)*

## Integración recomendada con NestJS (`pg` / SQL puro)

El usuario técnico `app_backend` tiene permiso `NOINHERIT` y puede asumir el rol correspondiente dentro de cada transacción según el JWT autenticado:

```sql
BEGIN;
SET LOCAL ROLE rol_empleado;
SELECT set_config('app.current_dni',  $1, true);
SELECT set_config('app.current_sede', $2, true);
-- Ejecutar consultas / INSERT / sp_actualizar_estado_envio(...)
COMMIT;
```

Para el endpoint de login (`POST /auth/login`), `app_backend` puede invocar directamente `SELECT * FROM fn_autenticar_usuario($1)` y validar `password_hash` con `bcrypt` en NestJS.
