-- ============================================================================
-- 03_roles_views_rls.sql
-- Vistas de negocio, Roles RBAC (GRANT/REVOKE) y Seguridad a Nivel de Fila (RLS)
-- Reglas cubiertas: RN-01, RN-03, RNF-HLR-02, RNF-LLR-02.1
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Función auxiliar para registrar último acceso desde NestJS (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION sp_registrar_ultimo_acceso(p_dni_nit VARCHAR)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE cuenta_usuario
       SET ultimo_acceso = CURRENT_TIMESTAMP
     WHERE dni_nit = p_dni_nit;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Vistas de negocio con security_invoker = true (respetan RLS del invocador)
-- ----------------------------------------------------------------------------

-- Vista de tracking para clientes y consultas rápidas (RF-HLR-03)
CREATE OR REPLACE VIEW v_tracking_envio
WITH (security_invoker = true) AS
SELECT
    e.numero_guia,
    e.estado_actual,
    e.fecha_admision,
    e.fecha_actualizacion,
    e.modalidad_entrega,
    e.direccion_destino,
    e.ciudad_destino,
    e.observacion_estado,
    e.dni_remitente,
    (pr.nombres || ' ' || pr.apellidos) AS remitente_nombre,
    e.dni_destinatario,
    (pd.nombres || ' ' || pd.apellidos) AS destinatario_nombre,
    e.id_sede_origen,
    so.nombre_comercial AS sede_origen_nombre,
    so.ciudad           AS sede_origen_ciudad,
    e.id_sede_actual,
    sa.nombre_comercial AS sede_actual_nombre,
    sa.ciudad           AS sede_actual_ciudad,
    e.id_sede_destino,
    sd.nombre_comercial AS sede_destino_nombre
FROM envio e
JOIN persona pr ON pr.dni_nit = e.dni_remitente
JOIN persona pd ON pd.dni_nit = e.dni_destinatario
JOIN sede so    ON so.id_sede = e.id_sede_origen
JOIN sede sa    ON sa.id_sede = e.id_sede_actual
LEFT JOIN sede sd ON sd.id_sede = e.id_sede_destino;

-- Vista operativa para empleados (admisiones y tránsito por sede)
CREATE OR REPLACE VIEW v_envios_operacion
WITH (security_invoker = true) AS
SELECT
    e.numero_guia,
    e.estado_actual,
    e.fecha_admision,
    e.fecha_actualizacion,
    e.modalidad_entrega,
    e.id_sede_origen,
    so.nombre_comercial AS sede_origen_nombre,
    e.id_sede_actual,
    sa.nombre_comercial AS sede_actual_nombre,
    e.id_sede_destino,
    sd.nombre_comercial AS sede_destino_nombre,
    e.direccion_destino,
    e.ciudad_destino,
    e.dni_remitente,
    (pr.nombres || ' ' || pr.apellidos) AS remitente_nombre,
    e.dni_destinatario,
    (pd.nombres || ' ' || pd.apellidos) AS destinatario_nombre,
    e.peso_kg,
    e.largo_cm,
    e.ancho_cm,
    e.alto_cm,
    e.valor_declarado,
    e.costo_total,
    e.id_empleado_admision,
    e.id_empleado_actualizacion,
    e.observacion_estado
FROM envio e
JOIN persona pr ON pr.dni_nit = e.dni_remitente
JOIN persona pd ON pd.dni_nit = e.dni_destinatario
JOIN sede so    ON so.id_sede = e.id_sede_origen
JOIN sede sa    ON sa.id_sede = e.id_sede_actual
LEFT JOIN sede sd ON sd.id_sede = e.id_sede_destino
ORDER BY e.fecha_admision ASC; -- Orden FIFO (RN-01)

-- Vista de auditoría global para administradores
CREATE OR REPLACE VIEW v_auditoria_envios
WITH (security_invoker = true) AS
SELECT
    e.numero_guia,
    e.estado_actual,
    e.fecha_admision,
    e.fecha_actualizacion,
    e.modalidad_entrega,
    e.costo_total,
    e.valor_declarado,
    so.nombre_comercial AS sede_origen,
    sa.nombre_comercial AS sede_actual,
    sd.nombre_comercial AS sede_destino,
    e.id_empleado_admision,
    (pea.nombres || ' ' || pea.apellidos) AS empleado_admision_nombre,
    e.id_empleado_actualizacion,
    (peu.nombres || ' ' || peu.apellidos) AS empleado_actualizacion_nombre,
    e.observacion_estado
FROM envio e
JOIN sede so     ON so.id_sede = e.id_sede_origen
JOIN sede sa     ON sa.id_sede = e.id_sede_actual
LEFT JOIN sede sd ON sd.id_sede = e.id_sede_destino
JOIN persona pea ON pea.dni_nit = e.id_empleado_admision
JOIN persona peu ON peu.dni_nit = e.id_empleado_actualizacion
ORDER BY e.fecha_admision ASC;

-- ----------------------------------------------------------------------------
-- 3. Creación idempotente de Roles RBAC (RN-03, RNF-LLR-02.1)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_cliente') THEN
        CREATE ROLE rol_cliente NOLOGIN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_empleado') THEN
        CREATE ROLE rol_empleado NOLOGIN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_administrador') THEN
        CREATE ROLE rol_administrador NOLOGIN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_backend') THEN
        CREATE ROLE app_backend LOGIN PASSWORD 'app_backend_dev_2026' NOINHERIT;
    END IF;
END
$$;

-- El usuario técnico app_backend puede asumir cualquiera de los 3 roles en transacción
GRANT rol_cliente, rol_empleado, rol_administrador TO app_backend;

-- ----------------------------------------------------------------------------
-- 4. Revocación por defecto y asignación granular GRANT / REVOKE
-- ----------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;

REVOKE ALL ON FUNCTION fn_generar_numero_guia() FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_calcular_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_cotizar_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE ALL ON FUNCTION sp_registrar_cliente(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION sp_autoregistro_cliente(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION sp_actualizar_estado_envio(VARCHAR, VARCHAR, VARCHAR, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_autenticar_usuario(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION sp_registrar_ultimo_acceso(VARCHAR) FROM PUBLIC;

GRANT USAGE ON SCHEMA public TO rol_cliente, rol_empleado, rol_administrador, app_backend;

-- Permisos app_backend (solo autenticación inicial, autoregistro y cambio de rol con SET LOCAL ROLE)
GRANT EXECUTE ON FUNCTION fn_autenticar_usuario(TEXT) TO app_backend, rol_administrador;
GRANT EXECUTE ON FUNCTION sp_registrar_ultimo_acceso(VARCHAR) TO app_backend, rol_administrador;
GRANT EXECUTE ON FUNCTION sp_autoregistro_cliente(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, TEXT) TO app_backend, rol_administrador;

-- Permisos rol_cliente: solo consulta parametrizada de sus guías y cotización de fletes
GRANT SELECT ON sede, persona, cliente, envio, v_tracking_envio TO rol_cliente;
GRANT EXECUTE ON FUNCTION fn_cotizar_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO rol_cliente;

-- Permisos rol_empleado: inserción/lectura de clientes, admisiones y tránsito
GRANT SELECT ON sede, persona, cliente, empleado, parametro_tarifa, envio, v_tracking_envio, v_envios_operacion TO rol_empleado;
GRANT INSERT, UPDATE ON persona TO rol_empleado;
GRANT INSERT ON cliente TO rol_empleado;
GRANT INSERT, UPDATE ON envio TO rol_empleado;
GRANT USAGE, SELECT ON SEQUENCE seq_numero_guia TO rol_empleado;
GRANT EXECUTE ON FUNCTION fn_generar_numero_guia() TO rol_empleado;
GRANT EXECUTE ON FUNCTION fn_calcular_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO rol_empleado;
GRANT EXECUTE ON FUNCTION fn_cotizar_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO rol_empleado;
GRANT EXECUTE ON FUNCTION sp_registrar_cliente(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO rol_empleado;
GRANT EXECUTE ON FUNCTION sp_actualizar_estado_envio(VARCHAR, VARCHAR, VARCHAR, TEXT) TO rol_empleado;

-- Permisos rol_administrador: gestión global, auditoría y parametrización
GRANT ALL PRIVILEGES ON sede, persona, cliente, empleado, cuenta_usuario, parametro_tarifa, envio TO rol_administrador;
GRANT SELECT ON v_tracking_envio, v_envios_operacion, v_auditoria_envios TO rol_administrador;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO rol_administrador;
GRANT EXECUTE ON FUNCTION fn_generar_numero_guia() TO rol_administrador;
GRANT EXECUTE ON FUNCTION fn_calcular_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO rol_administrador;
GRANT EXECUTE ON FUNCTION fn_cotizar_flete(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC) TO rol_administrador;
GRANT EXECUTE ON FUNCTION sp_registrar_cliente(VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO rol_administrador;
GRANT EXECUTE ON FUNCTION sp_actualizar_estado_envio(VARCHAR, VARCHAR, VARCHAR, TEXT) TO rol_administrador;

-- ----------------------------------------------------------------------------
-- 5. Políticas de Seguridad a Nivel de Fila (Row-Level Security - RLS)
-- Usa variables de sesión de NestJS:
--   SET LOCAL app.current_dni  = '<dni_usuario>';
--   SET LOCAL app.current_sede = '<id_sede_empleado>';
-- ----------------------------------------------------------------------------
ALTER TABLE envio ENABLE ROW LEVEL SECURITY;
ALTER TABLE persona ENABLE ROW LEVEL SECURITY;

-- Políticas sobre ENVIO
CREATE POLICY pol_envio_admin_all ON envio
    FOR ALL
    TO rol_administrador
    USING (true)
    WITH CHECK (true);

CREATE POLICY pol_envio_cliente_select ON envio
    FOR SELECT
    TO rol_cliente
    USING (
        dni_remitente = current_setting('app.current_dni', true)
        OR dni_destinatario = current_setting('app.current_dni', true)
    );

CREATE POLICY pol_envio_empleado_select ON envio
    FOR SELECT
    TO rol_empleado
    USING (
        id_sede_origen = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR id_sede_actual = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR id_sede_destino = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR estado_actual = 'En tránsito'
    );

CREATE POLICY pol_envio_empleado_insert ON envio
    FOR INSERT
    TO rol_empleado
    WITH CHECK (
        id_sede_origen = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
    );

CREATE POLICY pol_envio_empleado_update ON envio
    FOR UPDATE
    TO rol_empleado
    USING (
        id_sede_origen = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR id_sede_actual = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR id_sede_destino = NULLIF(current_setting('app.current_sede', true), '')::INTEGER
        OR estado_actual = 'En tránsito'
    )
    WITH CHECK (true);

-- Políticas sobre PERSONA
CREATE POLICY pol_persona_admin_all ON persona
    FOR ALL
    TO rol_administrador
    USING (true)
    WITH CHECK (true);

CREATE POLICY pol_persona_empleado_all ON persona
    FOR ALL
    TO rol_empleado
    USING (true)
    WITH CHECK (true);

CREATE POLICY pol_persona_cliente_select ON persona
    FOR SELECT
    TO rol_cliente
    USING (
        dni_nit = current_setting('app.current_dni', true)
        OR EXISTS (
            SELECT 1
              FROM envio e
             WHERE (e.dni_remitente = persona.dni_nit OR e.dni_destinatario = persona.dni_nit)
               AND (
                   e.dni_remitente = current_setting('app.current_dni', true)
                   OR e.dni_destinatario = current_setting('app.current_dni', true)
               )
        )
    );
