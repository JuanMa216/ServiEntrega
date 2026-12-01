-- ============================================================================
-- 01_schema.sql
-- Sistema de Gestión Logística y Trazabilidad de Envíos (ServiEntrega)
-- Motor: PostgreSQL 16
-- Normalización: Tercera Forma Normal (3FN) con eliminación de entidad débil
-- Historial y manejo atómico del estado de seguimiento directamente en Envio.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tabla SEDE
-- Sucursales, agencias o centros de acopio físicos habilitados.
-- ----------------------------------------------------------------------------
CREATE TABLE sede (
    id_sede           SERIAL PRIMARY KEY,
    nombre_comercial  VARCHAR(120) NOT NULL,
    direccion         VARCHAR(200) NOT NULL,
    ciudad            VARCHAR(80)  NOT NULL,
    departamento      VARCHAR(80)  NOT NULL,
    telefono_contacto VARCHAR(30)  NOT NULL,
    horario_atencion  VARCHAR(120) NOT NULL,
    activa            BOOLEAN      NOT NULL DEFAULT TRUE
);

-- ----------------------------------------------------------------------------
-- 2. Tabla PERSONA (Superclase)
-- Catálogo único de actores físicos o jurídicos (RN-02).
-- ----------------------------------------------------------------------------
CREATE TABLE persona (
    dni_nit              VARCHAR(20)  PRIMARY KEY,
    nombres              VARCHAR(100) NOT NULL,
    apellidos            VARCHAR(100) NOT NULL,
    telefono             VARCHAR(30)  NOT NULL,
    correo               VARCHAR(150) NOT NULL UNIQUE,
    direccion_residencia VARCHAR(200) NOT NULL,
    CONSTRAINT chk_persona_dni_no_vacio CHECK (LENGTH(TRIM(dni_nit)) > 0),
    CONSTRAINT chk_persona_correo_valido CHECK (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- ----------------------------------------------------------------------------
-- 3. Tabla CLIENTE (Subclase de Persona)
-- Especialización de Persona que participa como remitente o destinatario.
-- ----------------------------------------------------------------------------
CREATE TABLE cliente (
    dni_nit        VARCHAR(20) PRIMARY KEY
                   REFERENCES persona(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 4. Tabla EMPLEADO (Subclase de Persona)
-- Especialización de Persona adscrita a una única sede física (RN-04).
-- ----------------------------------------------------------------------------
CREATE TABLE empleado (
    dni_nit         VARCHAR(20) PRIMARY KEY
                    REFERENCES persona(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    cargo_operativo VARCHAR(80) NOT NULL,
    id_sede         INTEGER     NOT NULL
                    REFERENCES sede(id_sede) ON UPDATE CASCADE ON DELETE RESTRICT,
    estado_laboral  VARCHAR(20) NOT NULL DEFAULT 'ACTIVO'
                    CONSTRAINT chk_empleado_estado_laboral
                    CHECK (estado_laboral IN ('ACTIVO', 'INACTIVO', 'VACACIONES', 'SUSPENDIDO'))
);

-- ----------------------------------------------------------------------------
-- 5. Tabla CUENTA_USUARIO (Autenticación para NestJS / RBAC)
-- Vinculada 1:1 con Persona para login de clientes, empleados y admins.
-- ----------------------------------------------------------------------------
CREATE TABLE cuenta_usuario (
    dni_nit        VARCHAR(20) PRIMARY KEY
                   REFERENCES persona(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    password_hash  TEXT        NOT NULL,
    rol            VARCHAR(20) NOT NULL
                   CONSTRAINT chk_cuenta_usuario_rol
                   CHECK (rol IN ('CLIENTE', 'EMPLEADO', 'ADMINISTRADOR')),
    activo         BOOLEAN     NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso  TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 6. Tabla PARAMETRO_TARIFA (Parametrización de fletes - RN-03, RN-08)
-- Gestionada por administradores para cálculo determinístico del flete.
-- ----------------------------------------------------------------------------
CREATE TABLE parametro_tarifa (
    id_tarifa           SERIAL PRIMARY KEY,
    nombre_tarifa       VARCHAR(80)   NOT NULL,
    tarifa_base         NUMERIC(12,2) NOT NULL CHECK (tarifa_base >= 0),
    valor_por_kg        NUMERIC(12,2) NOT NULL CHECK (valor_por_kg > 0),
    divisor_volumetrico NUMERIC(10,2) NOT NULL DEFAULT 5000.00 CHECK (divisor_volumetrico > 0),
    porcentaje_seguro   NUMERIC(6,4)  NOT NULL DEFAULT 0.0150
                        CHECK (porcentaje_seguro >= 0 AND porcentaje_seguro <= 1),
    vigente             BOOLEAN       NOT NULL DEFAULT TRUE,
    fecha_actualizacion TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Solo puede existir una tarifa vigente al mismo tiempo
CREATE UNIQUE INDEX uq_parametro_tarifa_vigente
    ON parametro_tarifa (vigente)
    WHERE vigente = TRUE;

-- ----------------------------------------------------------------------------
-- 7. Secuencia para generación determinística de Número de Guía (RF-LLR-01.1)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE seq_numero_guia
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

-- ----------------------------------------------------------------------------
-- 8. Tabla ENVIO
-- Guía de encomienda, parámetros de cálculo, modalidad y estado de seguimiento.
-- Nota: Reemplaza la entidad débil Historial mediante atributos atómicos de
-- estado actual, última actualización, sede actual, empleado y observación.
-- ----------------------------------------------------------------------------
CREATE TABLE envio (
    numero_guia               VARCHAR(30)   PRIMARY KEY,
    dni_remitente             VARCHAR(20)   NOT NULL
                              REFERENCES cliente(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    dni_destinatario          VARCHAR(20)   NOT NULL
                              REFERENCES cliente(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_empleado_admision      VARCHAR(20)   NOT NULL
                              REFERENCES empleado(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_sede_origen            INTEGER       NOT NULL
                              REFERENCES sede(id_sede) ON UPDATE CASCADE ON DELETE RESTRICT,
    modalidad_entrega         VARCHAR(20)   NOT NULL
                              CONSTRAINT chk_envio_modalidad
                              CHECK (modalidad_entrega IN ('DOMICILIO', 'SUCURSAL')),
    id_sede_destino           INTEGER
                              REFERENCES sede(id_sede) ON UPDATE CASCADE ON DELETE RESTRICT,
    direccion_destino         VARCHAR(200)  NOT NULL,
    ciudad_destino            VARCHAR(80)   NOT NULL,
    peso_kg                   NUMERIC(10,3) NOT NULL CHECK (peso_kg > 0),
    largo_cm                  NUMERIC(10,2) NOT NULL CHECK (largo_cm > 0),
    ancho_cm                  NUMERIC(10,2) NOT NULL CHECK (ancho_cm > 0),
    alto_cm                   NUMERIC(10,2) NOT NULL CHECK (alto_cm > 0),
    valor_declarado           NUMERIC(14,2) NOT NULL CHECK (valor_declarado >= 0),
    costo_total               NUMERIC(14,2) NOT NULL CHECK (costo_total > 0),
    estado_actual             VARCHAR(20)   NOT NULL DEFAULT 'Admitido'
                              CONSTRAINT chk_envio_estado_actual
                              CHECK (estado_actual IN ('Admitido', 'En tránsito', 'En reparto', 'Entregado')),
    fecha_admision            TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion       TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_sede_actual            INTEGER       NOT NULL
                              REFERENCES sede(id_sede) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_empleado_actualizacion VARCHAR(20)   NOT NULL
                              REFERENCES empleado(dni_nit) ON UPDATE CASCADE ON DELETE RESTRICT,
    observacion_estado        TEXT,

    -- Integridad de modalidad (RN-09):
    -- DOMICILIO -> id_sede_destino NULL; SUCURSAL -> id_sede_destino NOT NULL
    CONSTRAINT chk_envio_modalidad_sede CHECK (
        (modalidad_entrega = 'DOMICILIO' AND id_sede_destino IS NULL)
        OR
        (modalidad_entrega = 'SUCURSAL' AND id_sede_destino IS NOT NULL)
    ),
    CONSTRAINT chk_envio_remitente_distinto_destinatario CHECK (dni_remitente <> dni_destinatario),
    CONSTRAINT chk_envio_fechas_coherentes CHECK (fecha_actualizacion >= fecha_admision)
);

-- ----------------------------------------------------------------------------
-- 9. Índices B-Tree para rendimiento y concurrencia (RNF-LLR-01.1)
-- (numero_guia y persona.dni_nit ya cuentan con índices B-Tree por sus PK)
-- ----------------------------------------------------------------------------
CREATE INDEX idx_envio_dni_remitente
    ON envio USING btree (dni_remitente);

CREATE INDEX idx_envio_dni_destinatario
    ON envio USING btree (dni_destinatario);

CREATE INDEX idx_envio_fecha_admision
    ON envio USING btree (fecha_admision);

CREATE INDEX idx_envio_fecha_actualizacion
    ON envio USING btree (fecha_actualizacion);

CREATE INDEX idx_envio_estado_actual
    ON envio USING btree (estado_actual);

CREATE INDEX idx_envio_sede_origen
    ON envio USING btree (id_sede_origen);

CREATE INDEX idx_envio_sede_actual
    ON envio USING btree (id_sede_actual);

CREATE INDEX idx_envio_sede_destino
    ON envio USING btree (id_sede_destino)
    WHERE id_sede_destino IS NOT NULL;

CREATE INDEX idx_empleado_id_sede
    ON empleado USING btree (id_sede);

CREATE INDEX idx_sede_ciudad
    ON sede USING btree (ciudad);
