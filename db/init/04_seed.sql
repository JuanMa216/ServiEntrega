-- ============================================================================
-- 04_seed.sql
-- Datos iniciales de prueba para desarrollo y demostración
-- ============================================================================

-- 1. Sedes físicas
INSERT INTO sede (nombre_comercial, direccion, ciudad, departamento, telefono_contacto, horario_atencion, activa)
VALUES
    ('Sede Central Bogotá',      'Av. El Dorado # 68C-61',   'Bogotá D.C.',  'Cundinamarca',    '6015550101', 'Lun-Sáb 07:00-19:00', TRUE),
    ('Centro Logístico Medellín','Cra. 43A # 14-27',         'Medellín',     'Antioquia',       '6045550202', 'Lun-Sáb 07:30-18:30', TRUE),
    ('Sucursal Norte Cali',      'Av. 6N # 28-40',           'Cali',         'Valle del Cauca', '6025550303', 'Lun-Vie 08:00-18:00', TRUE),
    ('Agencia Barranquilla Sur', 'Calle 30 # 45-12',         'Barranquilla', 'Atlántico',       '6055550404', 'Cerrada temporalmente', FALSE);

-- 2. Parámetro de tarifa vigente (RN-08)
-- Fórmula: 8500 + (GREATEST(peso_kg, (l*a*h)/5000) * 2800) + (valor_declarado * 0.015)
INSERT INTO parametro_tarifa (nombre_tarifa, tarifa_base, valor_por_kg, divisor_volumetrico, porcentaje_seguro, vigente)
VALUES ('Tarifa Nacional Estándar 2026', 8500.00, 2800.00, 5000.00, 0.0150, TRUE);

-- 3. Personas (Catálogo unificado - RN-02)
INSERT INTO persona (dni_nit, nombres, apellidos, telefono, correo, direccion_residencia)
VALUES
    ('1000000001', 'Laura',      'Mendoza Ríos',     '3101110001', 'admin@servientrega.local',     'Calle 100 # 15-20, Bogotá'),
    ('1000000002', 'Carlos',     'Gómez Herrera',    '3101110002', 'carlos.gomez@servientrega.local','Cra. 50 # 22-10, Bogotá'),
    ('1000000003', 'Mariana',    'Salazar Vélez',    '3101110003', 'mariana.salazar@servientrega.local','Calle 10 # 35-18, Medellín'),
    ('1000000004', 'Andrés',     'Paredes Quintero', '3101110004', 'andres.paredes@servientrega.local','Av. Pasoancho # 52-14, Cali'),
    ('1000000005', 'Sofía',      'Castro López',     '3101110005', 'sofia.castro@servientrega.local','Cra. 7 # 40-12, Bogotá'),
    ('2000000001', 'Mateo',      'Vargas Peña',      '3202220001', 'mateo.vargas@correo.com',      'Cra. 15 # 82-30, Bogotá'),
    ('2000000002', 'Valentina',  'Torres Ruiz',      '3202220002', 'valentina.torres@correo.com',  'Calle 33 # 74-15, Medellín'),
    ('900123456-1','Comercializadora Andina S.A.S.', 'Logística', '6028889900', 'despachos@andina.com.co', 'Zona Franca Bodega 4, Cali');

-- 4. Especialización Empleados (RN-04)
INSERT INTO empleado (dni_nit, cargo_operativo, id_sede, estado_laboral)
VALUES
    ('1000000001', 'Administrador Nacional', 1, 'ACTIVO'),
    ('1000000002', 'Operario de Admisión',   1, 'ACTIVO'),
    ('1000000003', 'Coordinador de Tránsito',2, 'ACTIVO'),
    ('1000000004', 'Auxiliar de Entrega',    3, 'ACTIVO'),
    ('1000000005', 'Operario de Bodega',     1, 'VACACIONES');

-- 5. Especialización Clientes (incluye un empleado que también es cliente para probar solapamiento)
INSERT INTO cliente (dni_nit)
VALUES
    ('2000000001'),
    ('2000000002'),
    ('900123456-1'),
    ('1000000002');

-- 6. Cuentas de usuario para autenticación NestJS (clave de ejemplo: "ClaveDemo2026*")
INSERT INTO cuenta_usuario (dni_nit, password_hash, rol, activo)
VALUES
    ('1000000001', crypt('ClaveDemo2026*', gen_salt('bf')), 'ADMINISTRADOR', TRUE),
    ('1000000002', crypt('ClaveDemo2026*', gen_salt('bf')), 'EMPLEADO',      TRUE),
    ('1000000003', crypt('ClaveDemo2026*', gen_salt('bf')), 'EMPLEADO',      TRUE),
    ('1000000004', crypt('ClaveDemo2026*', gen_salt('bf')), 'EMPLEADO',      TRUE),
    ('2000000001', crypt('ClaveDemo2026*', gen_salt('bf')), 'CLIENTE',       TRUE),
    ('2000000002', crypt('ClaveDemo2026*', gen_salt('bf')), 'CLIENTE',       TRUE),
    ('900123456-1',crypt('ClaveDemo2026*', gen_salt('bf')), 'CLIENTE',       TRUE);

-- 7. Envíos iniciales (los triggers generan numero_guia, costo_total y Evento Cero)
-- Envío 1: DOMICILIO, queda en estado 'Admitido'
INSERT INTO envio (
    dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
    modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
    peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado, observacion_estado
)
VALUES (
    '2000000001', '2000000002', '1000000002', 1,
    'DOMICILIO', NULL, 'Calle 33 # 74-15 Apto 402', 'Medellín',
    2.500, 30.00, 20.00, 15.00, 150000.00, 'Caja sellada con documentos y accesorios'
);

-- Envío 2: SUCURSAL (dirección auto-completada desde sede 3), avanza a 'En tránsito'
INSERT INTO envio (
    dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
    modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
    peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado, observacion_estado
)
VALUES (
    '2000000001', '900123456-1', '1000000002', 1,
    'SUCURSAL', 3, '', '',
    4.000, 50.00, 40.00, 30.00, 500000.00, 'Repuestos electrónicos frágiles'
);

SELECT sp_actualizar_estado_envio(
    'GUIA-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYY') || '-000002',
    'En tránsito',
    '1000000003',
    'Recibido en centro de tránsito Medellín rumbo a Cali'
);

-- Envío 3: DOMICILIO desde Medellín a Cali, ciclo completo hasta 'Entregado'
INSERT INTO envio (
    dni_remitente, dni_destinatario, id_empleado_admision, id_sede_origen,
    modalidad_entrega, id_sede_destino, direccion_destino, ciudad_destino,
    peso_kg, largo_cm, ancho_cm, alto_cm, valor_declarado
)
VALUES (
    '2000000002', '900123456-1', '1000000003', 2,
    'DOMICILIO', NULL, 'Zona Franca Bodega 4', 'Cali',
    8.200, 40.00, 30.00, 20.00, 1200000.00
);

SELECT sp_actualizar_estado_envio(
    'GUIA-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYY') || '-000003',
    'En tránsito',
    '1000000003',
    'Despachado en ruta terrestre nocturna'
);

SELECT sp_actualizar_estado_envio(
    'GUIA-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYY') || '-000003',
    'En reparto',
    '1000000004',
    'Asignado a vehículo repartidor en Cali'
);

SELECT sp_actualizar_estado_envio(
    'GUIA-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYY') || '-000003',
    'Entregado',
    '1000000004',
    'Entregado a recepción con firma de recibido'
);
