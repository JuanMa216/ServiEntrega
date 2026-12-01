-- ============================================================================
-- verify_db.sql
-- Suite de verificación automatizada para reglas de negocio, triggers,
-- normalización, cálculo determinístico, RBAC y RLS en PostgreSQL.
-- Ejecutar con: psql -v ON_ERROR_STOP=1 -f db/tests/verify_db.sql
-- ============================================================================

\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    v_guia_test      VARCHAR;
    v_costo_calc     NUMERIC(14,2);
    v_costo_esperado NUMERIC(14,2);
    v_dir_destino    VARCHAR;
    v_count          INTEGER;
BEGIN
    RAISE NOTICE '1) Probando creación determinística de guía y cálculo por peso volumétrico (RF-LLR-01.1, RN-08)...';
    -- Peso real: 1.0 kg; Peso volumétrico: (50*40*30)/5000 = 12.0 kg -> cobra 12.0 kg
    -- Costo esperado: 8500 + (12 * 2800) + (100000 * 0.015) = 8500 + 33600 + 1500 = 43600.00
    INSERT INTO envio (
        dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
        modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
        peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
    ) VALUES (
        '2000000001', '2000000002', '1000000002', 1,
        'SUCURSAL', 2, '', '',
        1.000, 50.00, 40.00, 30.00, 100000.00
    )
    RETURNING numero_guia, costo_total, direccion_destino
      INTO v_guia_test, v_costo_calc, v_dir_destino;

    v_costo_esperado := 43600.00;
    IF v_costo_calc <> v_costo_esperado THEN
        RAISE EXCEPTION 'Fallo cálculo de flete: esperado %, obtenido %', v_costo_esperado, v_costo_calc;
    END IF;

    IF v_dir_destino <> 'Cra. 43A # 14-27' THEN
        RAISE EXCEPTION 'Fallo autocompletado de dirección SUCURSAL: %', v_dir_destino;
    END IF;

    RAISE NOTICE '   OK -> Guía %, costo_total=%, dir=%', v_guia_test, v_costo_calc, v_dir_destino;

    RAISE NOTICE '2) Probando rechazo de duplicado DNI_NIT en Persona (RN-02, RF-LLR-03.1)...';
    BEGIN
        INSERT INTO persona (dni_nit, nombres, apellidos, telefono, correo, direccion_residencia)
        VALUES ('2000000001', 'Duplicado', 'Test', '3000000000', 'dup@test.com', 'Dir');
        RAISE EXCEPTION 'Debió fallar inserción duplicada de DNI_NIT';
    EXCEPTION WHEN unique_violation THEN
        RAISE NOTICE '   OK -> Duplicado rechazado correctamente por PK.';
    END;

    RAISE NOTICE '3) Probando bloqueo de empleado de otra sede o inactivo en admisión (RN-04)...';
    BEGIN
        -- Empleado 1000000003 pertenece a sede 2, intenta admitir en sede 1
        INSERT INTO envio (
            dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
            modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
            peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
        ) VALUES (
            '2000000001', '2000000002', '1000000003', 1,
            'DOMICILIO', NULL, 'Calle 1 # 2-3', 'Medellín',
            1.0, 10.0, 10.0, 10.0, 0
        );
        RAISE EXCEPTION 'Debió fallar empleado de sede distinta a sede_origen';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE '   OK -> Empleado de otra sede bloqueado (RN-04).';
    END;

    BEGIN
        -- Empleado 1000000005 está en VACACIONES
        INSERT INTO envio (
            dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
            modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
            peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
        ) VALUES (
            '2000000001', '2000000002', '1000000005', 1,
            'DOMICILIO', NULL, 'Calle 1 # 2-3', 'Medellín',
            1.0, 10.0, 10.0, 10.0, 0
        );
        RAISE EXCEPTION 'Debió fallar empleado no ACTIVO';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE '   OK -> Empleado en VACACIONES bloqueado.';
    END;

    RAISE NOTICE '4) Probando integridad de modalidad DOMICILIO vs SUCURSAL (RN-09)...';
    BEGIN
        INSERT INTO envio (
            dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
            modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
            peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
        ) VALUES (
            '2000000001', '2000000002', '1000000002', 1,
            'DOMICILIO', 2, 'Calle 1 # 2-3', 'Medellín',
            1.0, 10.0, 10.0, 10.0, 0
        );
        RAISE EXCEPTION 'Debió fallar DOMICILIO con id_sede_destino NOT NULL';
    EXCEPTION WHEN check_violation OR raise_exception THEN
        RAISE NOTICE '   OK -> DOMICILIO con sede_destino rechazado (RN-09).';
    END;

    RAISE NOTICE '5) Probando transición secuencial y bloqueo de saltos/retrocesos (RN-06)...';
    BEGIN
        -- Intentar saltar de 'Admitido' directo a 'En reparto'
        UPDATE envio
           SET estado_actual = 'En reparto',
               id_empleado_actualizacion = '1000000003'
         WHERE numero_guia = v_guia_test;
        RAISE EXCEPTION 'Debió fallar salto de Admitido -> En reparto';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE '   OK -> Salto de estado bloqueado.';
    END;

    -- Registrar novedad en el mismo estado (RN-05)
    PERFORM sp_actualizar_estado_envio(v_guia_test, 'Admitido', '1000000002', 'Corrección de etiqueta de código de barras');

    -- Ciclo válido completo
    PERFORM sp_actualizar_estado_envio(v_guia_test, 'En tránsito', '1000000003', 'En tránsito hacia Medellín');
    PERFORM sp_actualizar_estado_envio(v_guia_test, 'En reparto',  '1000000003', 'En vehículo de entrega');
    PERFORM sp_actualizar_estado_envio(v_guia_test, 'Entregado',   '1000000003', 'Reclamado en sucursal');

    BEGIN
        -- Intentar modificar paquete ya entregado
        UPDATE envio
           SET estado_actual = 'En tránsito',
               id_empleado_actualizacion = '1000000003'
         WHERE numero_guia = v_guia_test;
        RAISE EXCEPTION 'Debió fallar modificación sobre envío Entregado';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE '   OK -> Envío Entregado bloqueado contra modificaciones (RN-06).';
    END;

    RAISE NOTICE '6) Probando inmutabilidad contra DELETE (RN-05)...';
    BEGIN
        DELETE FROM envio WHERE numero_guia = v_guia_test;
        RAISE EXCEPTION 'Debió fallar DELETE sobre envio';
    EXCEPTION WHEN raise_exception THEN
        RAISE NOTICE '   OK -> DELETE sobre envio bloqueado.';
    END;

    RAISE NOTICE '7) Probando función de autenticación para NestJS...';
    SELECT COUNT(*) INTO v_count
      FROM fn_autenticar_usuario('mateo.vargas@correo.com')
     WHERE password_hash = crypt('ClaveDemo2026*', password_hash);
    IF v_count <> 1 THEN
        RAISE EXCEPTION 'Fallo verificación de contraseña con fn_autenticar_usuario';
    END IF;
    RAISE NOTICE '   OK -> Autenticación por correo verificada.';
END
$$;

-- 8) Prueba de RBAC y RLS simulando sesión de NestJS con app_backend -> rol_cliente
SET LOCAL ROLE rol_cliente;
SET LOCAL app.current_dni = '2000000001';

DO $$
DECLARE
    v_total_visible INTEGER;
    v_ajenos        INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_total_visible FROM v_tracking_envio;
    SELECT COUNT(*) INTO v_ajenos
      FROM v_tracking_envio
     WHERE dni_remitente <> '2000000001' AND dni_destinatario <> '2000000001';

    IF v_total_visible < 2 OR v_ajenos > 0 THEN
        RAISE EXCEPTION 'Fallo RLS rol_cliente: visibles=%, ajenos=%', v_total_visible, v_ajenos;
    END IF;
    RAISE NOTICE '8) OK -> RLS rol_cliente muestra % guías propias y 0 ajenas.', v_total_visible;
END
$$;

-- Verificar que rol_cliente puede cotizar fletes mediante fn_cotizar_flete
DO $$
DECLARE
    v_cot RECORD;
BEGIN
    SELECT * INTO v_cot
      FROM fn_cotizar_flete(1.000, 50.00, 40.00, 30.00, 100000.00);

    IF v_cot.peso_real_kg <> 1.000
       OR v_cot.peso_volumetrico_kg <> 12.000
       OR v_cot.peso_facturable_kg <> 12.000
       OR v_cot.costo_total <> 43600.00 THEN
        RAISE EXCEPTION 'Fallo fn_cotizar_flete bajo rol_cliente: %', v_cot;
    END IF;

    BEGIN
        PERFORM * FROM fn_cotizar_flete(0, 10, 10, 10, 0);
        RAISE EXCEPTION 'fn_cotizar_flete debió rechazar peso_kg <= 0';
    EXCEPTION WHEN raise_exception THEN
        NULL;
    END;

    BEGIN
        PERFORM * FROM fn_cotizar_flete(1, 10, 10, 10, -100);
        RAISE EXCEPTION 'fn_cotizar_flete debió rechazar valor_declarado < 0';
    EXCEPTION WHEN raise_exception THEN
        NULL;
    END;

    RAISE NOTICE '8b) OK -> fn_cotizar_flete ejecutada bajo rol_cliente (tarifa: %, costo: %).',
        v_cot.nombre_tarifa, v_cot.costo_total;
END
$$;

-- Verificar que rol_cliente NO puede insertar en envio
DO $$
BEGIN
    INSERT INTO envio (
        dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
        modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
        peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
    ) VALUES (
        '2000000001', '2000000002', '1000000002', 1,
        'DOMICILIO', NULL, 'Dir', 'Bogotá', 1, 10, 10, 10, 0
    );
    RAISE EXCEPTION 'rol_cliente no debería poder insertar en envio';
EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE '9) OK -> rol_cliente bloqueado para INSERT en envio (RBAC).';
END
$$;

-- 10) Prueba RBAC + RLS para rol_empleado (Sede 1)
RESET ROLE;
SET LOCAL ROLE rol_empleado;
SET LOCAL app.current_dni = '1000000002';
SET LOCAL app.current_sede = '1';

DO $$
DECLARE
    v_guia_emp VARCHAR;
    v_ops_cnt  INTEGER;
BEGIN
    PERFORM sp_registrar_cliente(
        '3000000001', 'Camila', 'Rojas Díaz', '3159990001',
        'camila.rojas@correo.com', 'Calle 45 # 12-30, Bogotá'
    );

    INSERT INTO envio (
        dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
        modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
        peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
    ) VALUES (
        '3000000001', '2000000002', '1000000002', 1,
        'DOMICILIO', NULL, 'Calle 33 # 74-15', 'Medellín',
        3.0, 20.0, 20.0, 10.0, 50000.00
    )
    RETURNING numero_guia INTO v_guia_emp;

    SELECT COUNT(*) INTO v_ops_cnt FROM v_envios_operacion;
    IF v_ops_cnt < 1 THEN
        RAISE EXCEPTION 'rol_empleado debería ver envíos operativos en v_envios_operacion';
    END IF;

    -- Confirmar que rol_empleado NO puede alterar tarifas (solo Admin)
    BEGIN
        UPDATE parametro_tarifa SET tarifa_base = 1.00 WHERE vigente = TRUE;
        RAISE EXCEPTION 'rol_empleado no debería poder modificar parametro_tarifa';
    EXCEPTION WHEN insufficient_privilege THEN
        RAISE NOTICE '10) OK -> rol_empleado registró cliente, creó guía % y fue bloqueado en tarifas.', v_guia_emp;
    END;
END
$$;

-- 11) Prueba RBAC para rol_administrador
RESET ROLE;
SET LOCAL ROLE rol_administrador;

DO $$
DECLARE
    v_aud_cnt INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_aud_cnt FROM v_auditoria_envios;
    IF v_aud_cnt < 3 THEN
        RAISE EXCEPTION 'rol_administrador debería ver todas las guías en v_auditoria_envios';
    END IF;
    RAISE NOTICE '11) OK -> rol_administrador consulta auditoría global (% registros).', v_aud_cnt;
END
$$;

-- 12) Pruebas con app_backend sin rol asumido: autoregistro y bloqueo de tracking/envio
RESET ROLE;
SET LOCAL ROLE app_backend;

DO $$
DECLARE
    v_dni_reg VARCHAR;
    v_auth    RECORD;
    v_sqlstate TEXT;
BEGIN
    v_dni_reg := sp_autoregistro_cliente(
        '4000000001',
        'Lucía',
        'Fernández Mora',
        '3181234567',
        'lucia.fernandez@correo.com',
        'Cra. 10 # 20-30, Bogotá',
        '$2b$10$hashDePruebaAutoregistro2026'
    );

    IF v_dni_reg <> '4000000001' THEN
        RAISE EXCEPTION 'Fallo retorno de sp_autoregistro_cliente: %', v_dni_reg;
    END IF;

    SELECT * INTO v_auth FROM fn_autenticar_usuario('lucia.fernandez@correo.com');
    IF NOT FOUND OR v_auth.rol <> 'CLIENTE' OR v_auth.activo IS NOT TRUE THEN
        RAISE EXCEPTION 'Fallo verificación de cuenta tras sp_autoregistro_cliente';
    END IF;

    -- Verificar rechazo por duplicado con ERRCODE = 23505
    BEGIN
        PERFORM sp_autoregistro_cliente(
            '4000000001',
            'Lucía',
            'Fernández Mora',
            '3181234567',
            'lucia.fernandez@correo.com',
            'Cra. 10 # 20-30, Bogotá',
            '$2b$10$otroHash'
        );
        RAISE EXCEPTION 'sp_autoregistro_cliente debió rechazar cuenta_usuario duplicada (23505)';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE;
        IF v_sqlstate <> '23505' THEN
            RAISE EXCEPTION 'Se esperaba SQLSTATE 23505 y se obtuvo %', v_sqlstate;
        END IF;
    END;

    -- Confirmar que app_backend sin rol no puede consultar v_tracking_envio ni envio
    BEGIN
        PERFORM 1 FROM v_tracking_envio LIMIT 1;
        RAISE EXCEPTION 'app_backend sin rol no debería poder consultar v_tracking_envio';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM 1 FROM envio LIMIT 1;
        RAISE EXCEPTION 'app_backend sin rol no debería poder consultar envio';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    RAISE NOTICE '12) OK -> sp_autoregistro_cliente (éxito + duplicado 23505) y bloqueo de v_tracking_envio/envio para app_backend sin rol.';
END
$$;

-- 13) Prueba: impedir auto-envío (dni_remitente = dni_destinatario)
RESET ROLE;
DO $$
BEGIN
    INSERT INTO envio (
        dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
        modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
        peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
    ) VALUES (
        '2000000001', '2000000001', '1000000002', 1,
        'DOMICILIO', NULL, 'Calle 1 # 2-3', 'Bogotá',
        1.0, 10.0, 10.0, 10.0, 0
    );
    RAISE EXCEPTION 'Debió fallar envío con mismo DNI para remitente y destinatario';
EXCEPTION WHEN raise_exception OR check_violation THEN
    RAISE NOTICE '13) OK -> Bloqueo de auto-envío (remitente = destinatario) verificado.';
END
$$;

ROLLBACK; -- Mantiene la BD limpia tras la suite de pruebas
