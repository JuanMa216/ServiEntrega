-- ============================================================================
-- 02_functions_triggers.sql
-- Funciones determinísticas, disparadores (triggers) y procedimientos de apoyo
-- Reglas cubiertas: RN-01, RN-02, RN-04, RN-05, RN-06, RN-07, RN-08, RN-09,
--                   RF-LLR-01.1, RF-LLR-04.1
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Generación determinística de Número de Guía (RF-LLR-01.1)
-- Formato: GUIA-YYYY-000001
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_generar_numero_guia()
RETURNS VARCHAR(30)
LANGUAGE plpgsql
AS $$
DECLARE
    v_seq BIGINT;
BEGIN
    v_seq := nextval('seq_numero_guia');
    RETURN 'GUIA-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYY') || '-' || LPAD(v_seq::TEXT, 6, '0');
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Cálculo determinístico del flete (RN-08)
-- Compara peso real vs peso volumétrico internacional y suma seguro.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_calcular_flete(
    p_peso_kg         NUMERIC,
    p_largo_cm        NUMERIC,
    p_ancho_cm        NUMERIC,
    p_alto_cm         NUMERIC,
    p_valor_declarado NUMERIC
)
RETURNS NUMERIC(14,2)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_tarifa           parametro_tarifa%ROWTYPE;
    v_peso_volumetrico NUMERIC;
    v_peso_facturable  NUMERIC;
    v_costo            NUMERIC(14,2);
BEGIN
    SELECT *
      INTO v_tarifa
      FROM parametro_tarifa
     WHERE vigente = TRUE
     LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe una tarifa vigente configurada en parametro_tarifa (RN-08).';
    END IF;

    v_peso_volumetrico := (p_largo_cm * p_ancho_cm * p_alto_cm) / v_tarifa.divisor_volumetrico;
    v_peso_facturable  := GREATEST(p_peso_kg, v_peso_volumetrico);

    v_costo := ROUND(
        v_tarifa.tarifa_base
        + (v_peso_facturable * v_tarifa.valor_por_kg)
        + (p_valor_declarado * v_tarifa.porcentaje_seguro),
        2
    );

    RETURN v_costo;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Trigger BEFORE INSERT en ENVIO
-- - Valida empleado activo y su sede base = sede de origen (RN-04)
-- - Valida integridad de modalidad DOMICILIO vs SUCURSAL (RN-09)
-- - Genera Numero_Guia automáticamente (RF-LLR-01.1)
-- - Calcula Costo_Total determinísticamente (RN-08)
-- - Fija Evento Cero ("Admitido") y marca temporal FIFO (RN-01, RN-07)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_envio_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_emp        RECORD;
    v_sede_dest  sede%ROWTYPE;
BEGIN
    -- Impedir que una persona se envíe un paquete a sí misma
    IF TRIM(NEW.dni_remitente) = TRIM(NEW.dni_destinatario) THEN
        RAISE EXCEPTION 'El remitente y el destinatario deben tener un DNI/NIT distinto.';
    END IF;

    -- Validar empleado de admisión y sede origen (RN-04)
    SELECT e.dni_nit, e.id_sede, e.estado_laboral, s.activa AS sede_activa
      INTO v_emp
      FROM empleado e
      JOIN sede s ON s.id_sede = e.id_sede
     WHERE e.dni_nit = NEW.id_empleado_admision;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El empleado de admisión (%) no existe.', NEW.id_empleado_admision;
    END IF;

    IF v_emp.estado_laboral <> 'ACTIVO' THEN
        RAISE EXCEPTION 'El empleado (%) no está ACTIVO (estado actual: %).',
            NEW.id_empleado_admision, v_emp.estado_laboral;
    END IF;

    IF NOT v_emp.sede_activa THEN
        RAISE EXCEPTION 'La sede base (%) del empleado no se encuentra activa (RN-04).', v_emp.id_sede;
    END IF;

    IF v_emp.id_sede <> NEW.id_sede_origen THEN
        RAISE EXCEPTION 'El empleado (%) pertenece a la sede %, no a la sede de origen % (RN-04).',
            NEW.id_empleado_admision, v_emp.id_sede, NEW.id_sede_origen;
    END IF;

    -- Validar integridad de modalidad de entrega (RN-09)
    IF NEW.modalidad_entrega = 'SUCURSAL' THEN
        IF NEW.id_sede_destino IS NULL THEN
            RAISE EXCEPTION 'Para modalidad SUCURSAL es obligatorio indicar id_sede_destino (RN-09).';
        END IF;

        SELECT *
          INTO v_sede_dest
          FROM sede
         WHERE id_sede = NEW.id_sede_destino;

        IF NOT FOUND OR NOT v_sede_dest.activa THEN
            RAISE EXCEPTION 'La sede de destino (%) no existe o no está activa (RN-09).', NEW.id_sede_destino;
        END IF;

        -- Si no se especifica dirección/ciudad, se toma automáticamente de la sucursal destino
        IF NEW.direccion_destino IS NULL OR LENGTH(TRIM(NEW.direccion_destino)) = 0 THEN
            NEW.direccion_destino := v_sede_dest.direccion;
        END IF;

        IF NEW.ciudad_destino IS NULL OR LENGTH(TRIM(NEW.ciudad_destino)) = 0 THEN
            NEW.ciudad_destino := v_sede_dest.ciudad;
        END IF;
    ELSIF NEW.modalidad_entrega = 'DOMICILIO' THEN
        IF NEW.id_sede_destino IS NOT NULL THEN
            RAISE EXCEPTION 'Para modalidad DOMICILIO el campo id_sede_destino debe ser NULL (RN-09).';
        END IF;

        IF NEW.direccion_destino IS NULL OR LENGTH(TRIM(NEW.direccion_destino)) = 0 THEN
            RAISE EXCEPTION 'Para modalidad DOMICILIO es obligatoria direccion_destino (RN-09).';
        END IF;

        IF NEW.ciudad_destino IS NULL OR LENGTH(TRIM(NEW.ciudad_destino)) = 0 THEN
            RAISE EXCEPTION 'Para modalidad DOMICILIO es obligatoria ciudad_destino (RN-09).';
        END IF;
    END IF;

    -- Generar clave primaria única de guía
    NEW.numero_guia := fn_generar_numero_guia();

    -- Cálculo determinístico de tarifa
    NEW.costo_total := fn_calcular_flete(
        NEW.peso_kg,
        NEW.largo_cm,
        NEW.ancho_cm,
        NEW.alto_cm,
        NEW.valor_declarado
    );

    -- Evento Cero automático en Envio (reemplaza inserción inicial en Historial)
    NEW.estado_actual             := 'Admitido';
    NEW.fecha_admision            := CURRENT_TIMESTAMP;
    NEW.fecha_actualizacion       := NEW.fecha_admision;
    NEW.id_sede_actual            := NEW.id_sede_origen;
    NEW.id_empleado_actualizacion := NEW.id_empleado_admision;

    IF NEW.observacion_estado IS NULL OR LENGTH(TRIM(NEW.observacion_estado)) = 0 THEN
        NEW.observacion_estado := 'Encomienda admitida en sede de origen.';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_envio_before_insert
    BEFORE INSERT ON envio
    FOR EACH ROW
    EXECUTE FUNCTION fn_envio_before_insert();

-- ----------------------------------------------------------------------------
-- 4. Trigger BEFORE UPDATE en ENVIO
-- - Protege inmutabilidad de datos de admisión (RN-05)
-- - Bloquea modificaciones sobre envíos ya entregados (RN-06)
-- - Valida transición secuencial estricta:
--     Admitido -> En tránsito -> En reparto -> Entregado
--   (Permite registrar novedad en observacion_estado en el mismo estado activo)
-- - Vincula sede actual al empleado operador y actualiza timestamp FIFO
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_envio_before_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_emp RECORD;
    v_transicion_valida BOOLEAN := FALSE;
BEGIN
    -- Impedir alteración de atributos históricos/contractuales de admisión
    IF NEW.numero_guia IS DISTINCT FROM OLD.numero_guia
       OR NEW.dni_remitente IS DISTINCT FROM OLD.dni_remitente
       OR NEW.dni_destinatario IS DISTINCT FROM OLD.dni_destinatario
       OR NEW.id_empleado_admision IS DISTINCT FROM OLD.id_empleado_admision
       OR NEW.id_sede_origen IS DISTINCT FROM OLD.id_sede_origen
       OR NEW.modalidad_entrega IS DISTINCT FROM OLD.modalidad_entrega
       OR NEW.id_sede_destino IS DISTINCT FROM OLD.id_sede_destino
       OR NEW.direccion_destino IS DISTINCT FROM OLD.direccion_destino
       OR NEW.ciudad_destino IS DISTINCT FROM OLD.ciudad_destino
       OR NEW.peso_kg IS DISTINCT FROM OLD.peso_kg
       OR NEW.largo_cm IS DISTINCT FROM OLD.largo_cm
       OR NEW.ancho_cm IS DISTINCT FROM OLD.ancho_cm
       OR NEW.alto_cm IS DISTINCT FROM OLD.alto_cm
       OR NEW.valor_declarado IS DISTINCT FROM OLD.valor_declarado
       OR NEW.costo_total IS DISTINCT FROM OLD.costo_total
       OR NEW.fecha_admision IS DISTINCT FROM OLD.fecha_admision THEN
        RAISE EXCEPTION 'Los datos de admisión y flete de la guía (%) son inmutables (RN-05).',
            OLD.numero_guia;
    END IF;

    -- Impedir cambios en paquetes ya entregados (RN-06)
    IF OLD.estado_actual = 'Entregado' THEN
        RAISE EXCEPTION 'La guía (%) ya fue marcada como Entregado y no admite modificaciones (RN-06).',
            OLD.numero_guia;
    END IF;

    -- Validar transición secuencial (RN-06 / RF-LLR-04.1)
    IF OLD.estado_actual = 'Admitido' AND NEW.estado_actual = 'En tránsito' THEN
        v_transicion_valida := TRUE;
    ELSIF OLD.estado_actual = 'En tránsito' AND NEW.estado_actual = 'En reparto' THEN
        v_transicion_valida := TRUE;
    ELSIF OLD.estado_actual = 'En reparto' AND NEW.estado_actual = 'Entregado' THEN
        v_transicion_valida := TRUE;
    ELSIF NEW.estado_actual = OLD.estado_actual
          AND NEW.observacion_estado IS DISTINCT FROM OLD.observacion_estado
          AND LENGTH(TRIM(COALESCE(NEW.observacion_estado, ''))) > 0 THEN
        -- Registro de novedad operativa sin retroceder ni saltar estado (RN-05)
        v_transicion_valida := TRUE;
    END IF;

    IF NOT v_transicion_valida THEN
        RAISE EXCEPTION 'Transición de estado inválida para guía (%): "%" -> "%". Ciclo obligatorio: Admitido -> En tránsito -> En reparto -> Entregado (RN-06).',
            OLD.numero_guia, OLD.estado_actual, NEW.estado_actual;
    END IF;

    -- Validar empleado operador y asociar automáticamente su sede activa (RN-04)
    SELECT e.dni_nit, e.id_sede, e.estado_laboral, s.activa AS sede_activa
      INTO v_emp
      FROM empleado e
      JOIN sede s ON s.id_sede = e.id_sede
     WHERE e.dni_nit = NEW.id_empleado_actualizacion;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El empleado operador (%) no existe.', NEW.id_empleado_actualizacion;
    END IF;

    IF v_emp.estado_laboral <> 'ACTIVO' THEN
        RAISE EXCEPTION 'El empleado operador (%) no está ACTIVO (estado: %).',
            NEW.id_empleado_actualizacion, v_emp.estado_laboral;
    END IF;

    IF NOT v_emp.sede_activa THEN
        RAISE EXCEPTION 'La sede (%) del empleado operador no está activa (RN-04).', v_emp.id_sede;
    END IF;

    NEW.id_sede_actual      := v_emp.id_sede;
    NEW.fecha_actualizacion := CURRENT_TIMESTAMP;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_envio_before_update
    BEFORE UPDATE ON envio
    FOR EACH ROW
    EXECUTE FUNCTION fn_envio_before_update();

-- ----------------------------------------------------------------------------
-- 5. Trigger BEFORE DELETE en ENVIO
-- Prohíbe la eliminación física de guías para garantizar auditoría (RN-05).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_envio_prevent_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Operación DELETE prohibida sobre envio (%). La trazabilidad es inmutable (RN-05).',
        OLD.numero_guia;
END;
$$;

CREATE TRIGGER trg_envio_prevent_delete
    BEFORE DELETE ON envio
    FOR EACH ROW
    EXECUTE FUNCTION fn_envio_prevent_delete();

-- ----------------------------------------------------------------------------
-- 6. Funciones de apoyo para el Backend (NestJS) y operación en psql
-- ----------------------------------------------------------------------------

-- Registra una persona (si no existe) y su especialización como cliente (RN-02)
CREATE OR REPLACE FUNCTION sp_registrar_cliente(
    p_dni_nit              VARCHAR,
    p_nombres              VARCHAR,
    p_apellidos            VARCHAR,
    p_telefono             VARCHAR,
    p_correo               VARCHAR,
    p_direccion_residencia VARCHAR
)
RETURNS VARCHAR
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO persona (dni_nit, nombres, apellidos, telefono, correo, direccion_residencia)
    VALUES (p_dni_nit, p_nombres, p_apellidos, p_telefono, p_correo, p_direccion_residencia)
    ON CONFLICT (dni_nit) DO NOTHING;

    INSERT INTO cliente (dni_nit)
    VALUES (p_dni_nit)
    ON CONFLICT (dni_nit) DO NOTHING;

    RETURN p_dni_nit;
END;
$$;

-- Avanza el estado de un envío o registra novedad operativa
CREATE OR REPLACE FUNCTION sp_actualizar_estado_envio(
    p_numero_guia VARCHAR,
    p_nuevo_estado VARCHAR,
    p_id_empleado  VARCHAR,
    p_observacion  TEXT DEFAULT NULL
)
RETURNS TABLE (
    numero_guia               VARCHAR,
    estado_actual             VARCHAR,
    fecha_actualizacion       TIMESTAMPTZ,
    id_sede_actual            INTEGER,
    id_empleado_actualizacion VARCHAR,
    observacion_estado        TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    UPDATE envio e
       SET estado_actual             = p_nuevo_estado,
           id_empleado_actualizacion = p_id_empleado,
           observacion_estado        = COALESCE(NULLIF(TRIM(p_observacion), ''), e.observacion_estado)
     WHERE e.numero_guia = p_numero_guia
    RETURNING
        e.numero_guia,
        e.estado_actual,
        e.fecha_actualizacion,
        e.id_sede_actual,
        e.id_empleado_actualizacion,
        e.observacion_estado;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe ningún envío con número de guía %.', p_numero_guia;
    END IF;
END;
$$;

-- Consulta segura de credenciales para login en NestJS (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION fn_autenticar_usuario(p_identificador TEXT)
RETURNS TABLE (
    dni_nit       VARCHAR,
    correo        VARCHAR,
    nombres       VARCHAR,
    apellidos     VARCHAR,
    rol           VARCHAR,
    password_hash TEXT,
    activo        BOOLEAN,
    id_sede       INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.dni_nit,
        p.correo,
        p.nombres,
        p.apellidos,
        cu.rol,
        cu.password_hash,
        cu.activo,
        emp.id_sede
    FROM cuenta_usuario cu
    JOIN persona p ON p.dni_nit = cu.dni_nit
    LEFT JOIN empleado emp ON emp.dni_nit = cu.dni_nit
    WHERE cu.dni_nit = p_identificador
       OR LOWER(p.correo) = LOWER(p_identificador);
END;
$$;

-- Cotización de flete con desglose de peso real, volumétrico y facturable (RN-08)
CREATE OR REPLACE FUNCTION fn_cotizar_flete(
    p_peso_kg         NUMERIC,
    p_largo_cm        NUMERIC,
    p_ancho_cm        NUMERIC,
    p_alto_cm         NUMERIC,
    p_valor_declarado NUMERIC
)
RETURNS TABLE (
    peso_real_kg        NUMERIC(10,3),
    peso_volumetrico_kg NUMERIC(10,3),
    peso_facturable_kg  NUMERIC(10,3),
    costo_total         NUMERIC(14,2),
    nombre_tarifa       VARCHAR
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tarifa           parametro_tarifa%ROWTYPE;
    v_peso_volumetrico NUMERIC;
    v_peso_facturable  NUMERIC;
    v_costo            NUMERIC(14,2);
BEGIN
    IF p_peso_kg IS NULL OR p_peso_kg <= 0
       OR p_largo_cm IS NULL OR p_largo_cm <= 0
       OR p_ancho_cm IS NULL OR p_ancho_cm <= 0
       OR p_alto_cm IS NULL OR p_alto_cm <= 0 THEN
        RAISE EXCEPTION 'El peso y las dimensiones (largo, ancho, alto) deben ser mayores que cero.';
    END IF;

    IF p_valor_declarado IS NULL OR p_valor_declarado < 0 THEN
        RAISE EXCEPTION 'El valor declarado no puede ser negativo.';
    END IF;

    SELECT *
      INTO v_tarifa
      FROM parametro_tarifa
     WHERE vigente = TRUE
     LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No existe una tarifa vigente configurada en parametro_tarifa (RN-08).';
    END IF;

    v_peso_volumetrico := (p_largo_cm * p_ancho_cm * p_alto_cm) / v_tarifa.divisor_volumetrico;
    v_peso_facturable  := GREATEST(p_peso_kg, v_peso_volumetrico);

    v_costo := ROUND(
        v_tarifa.tarifa_base
        + (v_peso_facturable * v_tarifa.valor_por_kg)
        + (p_valor_declarado * v_tarifa.porcentaje_seguro),
        2
    );

    RETURN QUERY
    SELECT
        ROUND(p_peso_kg, 3)::NUMERIC(10,3),
        ROUND(v_peso_volumetrico, 3)::NUMERIC(10,3),
        ROUND(v_peso_facturable, 3)::NUMERIC(10,3),
        v_costo,
        v_tarifa.nombre_tarifa;
END;
$$;

-- Autoregistro web de clientes (persona + cliente + cuenta_usuario con rol CLIENTE)
CREATE OR REPLACE FUNCTION sp_autoregistro_cliente(
    p_dni_nit              VARCHAR,
    p_nombres              VARCHAR,
    p_apellidos            VARCHAR,
    p_telefono             VARCHAR,
    p_correo               VARCHAR,
    p_direccion_residencia VARCHAR,
    p_password_hash        TEXT
)
RETURNS VARCHAR
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF p_dni_nit IS NULL OR LENGTH(TRIM(p_dni_nit)) = 0 THEN
        RAISE EXCEPTION 'El DNI/NIT es obligatorio.';
    END IF;

    IF p_password_hash IS NULL OR LENGTH(TRIM(p_password_hash)) = 0 THEN
        RAISE EXCEPTION 'El hash de contraseña es obligatorio.';
    END IF;

    IF EXISTS (SELECT 1 FROM cuenta_usuario WHERE dni_nit = p_dni_nit) THEN
        RAISE EXCEPTION 'Ya existe una cuenta de usuario registrada para el DNI/NIT %.', p_dni_nit
            USING ERRCODE = '23505';
    END IF;

    INSERT INTO persona (dni_nit, nombres, apellidos, telefono, correo, direccion_residencia)
    VALUES (p_dni_nit, p_nombres, p_apellidos, p_telefono, p_correo, p_direccion_residencia)
    ON CONFLICT (dni_nit) DO NOTHING;

    INSERT INTO cliente (dni_nit)
    VALUES (p_dni_nit)
    ON CONFLICT (dni_nit) DO NOTHING;

    INSERT INTO cuenta_usuario (dni_nit, password_hash, rol, activo)
    VALUES (p_dni_nit, p_password_hash, 'CLIENTE', TRUE);

    RETURN p_dni_nit;
END;
$$;
