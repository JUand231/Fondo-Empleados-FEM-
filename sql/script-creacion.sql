-- =====================================================================
--  FEM · Fondo de Empleados — Script de creación de la base de datos
--  Taller SENA ADSO · Centro Industrial de Mantenimiento y Manufactura
--  Regional Boyacá
--
--  Fuente: Taller_FEM_Fondo_Empleados_ADSO.pdf (secciones 5.2 y 6)
--  Motor : MySQL 8 (XAMPP) · Collation: utf8mb4_general_ci
--
--  IMPORTANTE: las tablas cargo, empleado, tipo_prestamo, prestamo y
--  firma se definen TAL CUAL en el diccionario de datos del PDF.
--  Las tablas afiliacion, plan_pago, descuento_nomina, aporte y
--  solicitud_actualizacion son la TAREA 1 del taller.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS fem
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE fem;

-- Limpieza en orden inverso a las dependencias (para poder re-ejecutar
-- el script sin errores de integridad referencial).
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS descuento_nomina;
DROP TABLE IF EXISTS aporte;
DROP TABLE IF EXISTS plan_pago;
DROP TABLE IF EXISTS firma;
DROP TABLE IF EXISTS solicitud_actualizacion;
DROP TABLE IF EXISTS prestamo;
DROP TABLE IF EXISTS afiliacion;
DROP TABLE IF EXISTS tipo_prestamo;
DROP TABLE IF EXISTS empleado;
DROP TABLE IF EXISTS cargo;
SET FOREIGN_KEY_CHECKS = 1;


-- =====================================================================
-- 1. CARGO  (PDF — tabla dada)
-- =====================================================================
CREATE TABLE cargo (
    id_cargo  INT AUTO_INCREMENT PRIMARY KEY,
    nombre    VARCHAR(50)   NOT NULL UNIQUE,
    salario   DECIMAL(12,2) NOT NULL
) ENGINE=InnoDB;


-- =====================================================================
-- 2. EMPLEADO  (PDF — tabla dada)
--     RN-01: documento y celular son ÚNICOS
--     RF-04: 'activo' es el borrado lógico
-- =====================================================================
CREATE TABLE empleado (
    id_empleado     INT AUTO_INCREMENT PRIMARY KEY,
    documento       VARCHAR(15)  NOT NULL UNIQUE,
    nombres         VARCHAR(60)  NOT NULL,
    apellidos       VARCHAR(60)  NOT NULL,
    celular         VARCHAR(15)  NOT NULL UNIQUE,   -- WhatsApp para los OTP
    correo          VARCHAR(80),
    direccion       VARCHAR(120),
    fecha_nacimiento DATE        NOT NULL,
    cargo_id        INT          NOT NULL,
    salario         DECIMAL(12,2) NOT NULL,
    activo          BOOLEAN      DEFAULT TRUE,
    CONSTRAINT fk_emp_cargo FOREIGN KEY (cargo_id) REFERENCES cargo(id_cargo)
) ENGINE=InnoDB;

CREATE INDEX idx_empleado_apellidos ON empleado(apellidos);
CREATE INDEX idx_empleado_activo    ON empleado(activo);


-- =====================================================================
-- 3. TIPO_PRESTAMO  (PDF — tabla dada)  RF-08
-- =====================================================================
CREATE TABLE tipo_prestamo (
    id_tipo    INT AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(30)   NOT NULL UNIQUE,  -- Vehiculo, Libre, Educativo, Libranza
    monto_max  DECIMAL(12,2) NOT NULL,
    plazo_max  INT           NOT NULL,
    tasa       DECIMAL(5,2)  NOT NULL          -- tasa mensual %
) ENGINE=InnoDB;


-- =====================================================================
-- 4. AFILIACION  (TAREA 1)  RF-05, RF-06, RN-02
--     UNIQUE(id_empleado) = un empleado solo puede estar afiliado una vez
-- =====================================================================
CREATE TABLE afiliacion (
    id_afiliacion   INT AUTO_INCREMENT PRIMARY KEY,
    id_empleado     INT           NOT NULL UNIQUE,
    fecha_afiliacion DATE         NOT NULL,
    aporte_mensual  DECIMAL(12,2) NOT NULL,
    saldo_ahorro    DECIMAL(12,2) NOT NULL DEFAULT 0,
    activo          BOOLEAN       DEFAULT TRUE,
    CONSTRAINT fk_afi_emp FOREIGN KEY (id_empleado) REFERENCES empleado(id_empleado)
) ENGINE=InnoDB;


-- =====================================================================
-- 5. PRESTAMO  (PDF — tabla dada)  RF-09 a RF-12, RN-02 a RN-05, RN-08
--     estado: solicitado / aprobado / en_pago / pagado
-- =====================================================================
CREATE TABLE prestamo (
    id_prestamo       INT AUTO_INCREMENT PRIMARY KEY,
    id_empleado       INT NOT NULL,
    id_tipo           INT NOT NULL,
    monto             DECIMAL(12,2) NOT NULL,
    plazo_meses       INT NOT NULL,
    tasa              DECIMAL(5,2)  NOT NULL,
    cuota_mensual     DECIMAL(12,2) NOT NULL,
    descuenta_nomina  BOOLEAN DEFAULT TRUE,       -- libranza (RF-12)
    estado            VARCHAR(15) NOT NULL DEFAULT 'solicitado',
    fecha_solicitud   DATE NOT NULL,
    CONSTRAINT fk_pre_emp  FOREIGN KEY (id_empleado) REFERENCES empleado(id_empleado),
    CONSTRAINT fk_pre_tipo FOREIGN KEY (id_tipo)     REFERENCES tipo_prestamo(id_tipo)
) ENGINE=InnoDB;

CREATE INDEX idx_prestamo_estado   ON prestamo(estado);
CREATE INDEX idx_prestamo_empleado ON prestamo(id_empleado);


-- =====================================================================
-- 6. PLAN_PAGO  (TAREA 1)  RF-11 · RN-03
--     Una fila por mes; se genera con amortización francesa (sistema
--     francés, cuota fija). El último mes fuerza saldo_final = 0.
-- =====================================================================
CREATE TABLE plan_pago (
    id_cuota         INT AUTO_INCREMENT PRIMARY KEY,
    id_prestamo      INT NOT NULL,
    numero           INT NOT NULL,                -- 1..n
    fecha_vencimiento DATE NOT NULL,
    saldo_inicial    DECIMAL(12,2) NOT NULL,
    interes          DECIMAL(12,2) NOT NULL,
    abono            DECIMAL(12,2) NOT NULL,
    cuota            DECIMAL(12,2) NOT NULL,
    saldo_final      DECIMAL(12,2) NOT NULL,
    estado           VARCHAR(10) NOT NULL DEFAULT 'pendiente',  -- pendiente/pagado
    fecha_pago       DATE NULL,
    CONSTRAINT fk_plan_pre FOREIGN KEY (id_prestamo) REFERENCES prestamo(id_prestamo),
    CONSTRAINT uq_plan_cuota UNIQUE (id_prestamo, numero)
) ENGINE=InnoDB;

CREATE INDEX idx_plan_estado ON plan_pago(estado);


-- =====================================================================
-- 7. FIRMA  (PDF — tabla dada + columna 'intentos' para la RN-11)
--     Relación polimórfica: doc_tipo + referencia_id
--       doc_tipo = 'prestamo'            → referencia_id = id_prestamo
--       doc_tipo = 'actualizacion_datos' → referencia_id = id_actualizacion
--     RN-06: código de 6 dígitos, un solo uso, vigencia de 10 minutos
--     RN-08: préstamo APROBADO = firma empleado Y gerente
--     RN-11: 3 intentos fallidos → se reenvía un código nuevo
-- =====================================================================
CREATE TABLE firma (
    id_firma      INT AUTO_INCREMENT PRIMARY KEY,
    doc_tipo      VARCHAR(20) NOT NULL,   -- actualizacion_datos / prestamo
    referencia_id INT NOT NULL,           -- Id del préstamo o de la solicitud de cambio
    firmante      VARCHAR(15) NOT NULL,   -- empleado / gerente
    codigo_otp    VARCHAR(6)  NOT NULL,   -- Código enviado por WhatsApp
    enviado_el    DATETIME    NOT NULL,   -- Fecha y hora de envío (para vencimiento)
    firmado_el    DATETIME    NULL,       -- Fecha y hora de la firma
    estado        VARCHAR(12) NOT NULL,   -- pendiente / firmado / vencido
    intentos      INT         NOT NULL DEFAULT 0,   -- RN-11 (extra sobre el PDF)
    CONSTRAINT uq_firma UNIQUE (doc_tipo, referencia_id, firmante, codigo_otp)
) ENGINE=InnoDB;

CREATE INDEX idx_firma_doc ON firma(doc_tipo, referencia_id);
CREATE INDEX idx_firma_estado ON firma(estado);


-- =====================================================================
-- 8. SOLICITUD_ACTUALIZACION  (TAREA 1 — propuesta)  RF-13 a RF-16 · RN-07
--     Guarda el cambio ANTES de aplicarlo: solo se copia sobre la tabla
--     empleado cuando el empleado firma con el OTP válido.
-- =====================================================================
CREATE TABLE solicitud_actualizacion (
    id_actualizacion INT AUTO_INCREMENT PRIMARY KEY,
    id_empleado      INT NOT NULL,
    datos_nuevos     TEXT NOT NULL,          -- JSON con los campos modificados
    estado           VARCHAR(12) NOT NULL DEFAULT 'pendiente',  -- pendiente/firmada/aplicada/rechazada
    creado_el        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    aplicado_el      DATETIME NULL,
    CONSTRAINT fk_sol_emp FOREIGN KEY (id_empleado) REFERENCES empleado(id_empleado)
) ENGINE=InnoDB;

CREATE INDEX idx_solicitud_estado ON solicitud_actualizacion(estado);


-- =====================================================================
-- 9. APORTE  (TAREA 1 — propuesta)  RF-06
--     Historial de aportes: saldo_ahorro de afiliacion = SUM(aportes).
--     Se separa de descuento_nomina porque afiliar/aportar (sesión 2) y
--     generar nómina (sesión 5) son momentos distintos.
-- =====================================================================
CREATE TABLE aporte (
    id_aporte      INT AUTO_INCREMENT PRIMARY KEY,
    id_afiliacion  INT NOT NULL,
    periodo        VARCHAR(7) NOT NULL,       -- '2026-11'
    monto          DECIMAL(12,2) NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_apor_afi FOREIGN KEY (id_afiliacion) REFERENCES afiliacion(id_afiliacion),
    CONSTRAINT uq_aporte_periodo UNIQUE (id_afiliacion, periodo)
) ENGINE=InnoDB;

CREATE INDEX idx_aporte_periodo ON aporte(periodo);


-- =====================================================================
-- 10. DESCUENTO_NOMINA  (TAREA 1)  RF-21, RF-22 · RN-09
--      'id_prestamo' es OPCIONAL: el descuento del aporte al fondo no
--      apunta a ningún préstamo (como indica el PDF).
-- =====================================================================
CREATE TABLE descuento_nomina (
    id_descuento INT AUTO_INCREMENT PRIMARY KEY,
    periodo      VARCHAR(7) NOT NULL,          -- '2026-11'
    id_empleado  INT NOT NULL,
    tipo         VARCHAR(10) NOT NULL,         -- aporte / cuota
    id_prestamo  INT NULL,                     -- NULL cuando tipo = 'aporte'
    monto        DECIMAL(12,2) NOT NULL,
    generado_el  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_desc_emp  FOREIGN KEY (id_empleado) REFERENCES empleado(id_empleado),
    CONSTRAINT fk_desc_pre  FOREIGN KEY (id_prestamo)  REFERENCES prestamo(id_prestamo)
) ENGINE=InnoDB;

CREATE INDEX idx_descuento_periodo   ON descuento_nomina(periodo);
CREATE INDEX idx_descuento_empleado  ON descuento_nomina(id_empleado);


-- =====================================================================
-- TAREA 2 — DATOS DE PRUEBA
-- =====================================================================

-- --- Tipos de préstamo (los 4 del PDF, tal cual) ---
INSERT INTO tipo_prestamo (nombre, monto_max, plazo_max, tasa) VALUES
  ('Vehiculo',     80000000, 60, 1.2),
  ('Libre',        20000000, 36, 1.8),
  ('Educativo',    15000000, 48, 0.9),
  ('Libranza',     10000000, 24, 1.5);

-- --- Cargos ---
INSERT INTO cargo (nombre, salario) VALUES
  ('Analista de Sistemas',        3800000),
  ('Contador',                    3500000),
  ('Auxiliar Administrativo',     2200000),
  ('Coordinador de Talento Humano',4200000),
  ('Operario de Mantenimiento',   1900000),
  ('Ingeniero Industrial',        4800000);

-- --- 6 empleados de prueba (documento y celular únicos: RN-01) ---
INSERT INTO empleado
  (documento, nombres, apellidos, celular, correo, direccion, fecha_nacimiento, cargo_id, salario, activo)
VALUES
  ('1032456789', 'Juan David',  'Calixto Ángel', '3001234567', 'juandavid@fem.com',  'Calle 12 # 34-56',        '1995-04-18', 1, 3800000, TRUE),
  ('1098765432', 'María Sofia', 'Ramírez Torres', '3019876543', 'sofia@fem.com',      'Carrera 7 # 89-10',       '1992-11-02', 4, 4200000, TRUE),
  ('80123456',   'Carlos Andrés','Gómez Pérez',   '3025551212', 'carlos@fem.com',     'Transversal 5 # 11-20',   '1988-07-25', 2, 3500000, TRUE),
  ('1122334455', 'Laura Marcela','Ospina Ruiz',   '3036667788', 'laura@fem.com',      'Avenida 6 # 22-30',       '1999-01-30', 3, 2200000, TRUE),
  ('1009887766', 'Pedro José',  'Martínez Lara', '3048889900', 'pedro@fem.com',      'Calle 45 # 67-89',        '1985-09-14', 5, 1900000, TRUE),
  ('1055443322', 'Ana Lucía',   'Vargas Soto',   '3052223344', 'ana@fem.com',        'Diagonal 9 # 15-25',      '1993-06-08', 6, 4800000, TRUE);

-- --- Afiliaciones al fondo (RF-05) — 4 de los 6 empleados ---
--     saldo_ahorro = aporte_mensual x 6 meses (2026-06 .. 2026-11)
INSERT INTO afiliacion (id_empleado, fecha_afiliacion, aporte_mensual, saldo_ahorro, activo) VALUES
  (1, '2026-06-01', 200000, 1200000, TRUE),
  (2, '2026-06-01', 250000, 1500000, TRUE),
  (3, '2026-06-01', 150000,  900000, TRUE),
  (6, '2026-06-01', 300000, 1800000, TRUE);


-- ---------------------------------------------------------------------
-- PRESTAMOS DE PRUEBA (RF-09 a RF-12)
--   Prestamo 1: empleado 1, Libre,     36 meses - EN PAGO (5 cuotas pagadas)
--   Prestamo 2: empleado 2, Educativo, 24 meses - APROBADO (las 2 firmas)
--   Prestamo 3: empleado 6, Vehiculo,  48 meses - SOLICITADO (falta gerente)
--   Todos cumplen RN-02 (activos y afiliados) y RN-05 (<= 50% salario).
-- ---------------------------------------------------------------------
INSERT INTO prestamo (id_prestamo, id_empleado, id_tipo, monto, plazo_meses, tasa, cuota_mensual, descuenta_nomina, estado, fecha_solicitud) VALUES
  (1, 1, 2, 10000000.00, 36, 1.80, 379838.32, TRUE, 'en_pago', '2026-06-10'),
  (2, 2, 3, 5000000.00, 24, 0.90, 232575.19, TRUE, 'aprobado', '2026-07-15'),
  (3, 6, 1, 25000000.00, 48, 1.20, 688188.80, TRUE, 'solicitado', '2026-11-05');

-- --- Plan de pagos generado con amortizacion francesa (RN-03 / RF-11) ---
--     cuota = monto * i / (1 - (1+i)^-n);  interes = saldo * i;  abono = cuota - interes
--     La ultima cuota fuerza saldo_final = 0 (absorbe el redondeo).
INSERT INTO plan_pago (id_prestamo, numero, fecha_vencimiento, saldo_inicial, interes, abono, cuota, saldo_final, estado, fecha_pago) VALUES
  (1, 1, '2026-07-10', 10000000.00, 180000.00, 199838.32, 379838.32, 9800161.68, 'pagado', '2026-07-10'),
  (1, 2, '2026-08-10', 9800161.68, 176402.91, 203435.41, 379838.32, 9596726.27, 'pagado', '2026-08-10'),
  (1, 3, '2026-09-10', 9596726.27, 172741.07, 207097.25, 379838.32, 9389629.02, 'pagado', '2026-09-10'),
  (1, 4, '2026-10-10', 9389629.02, 169013.32, 210825.00, 379838.32, 9178804.02, 'pagado', '2026-10-10'),
  (1, 5, '2026-11-10', 9178804.02, 165218.47, 214619.85, 379838.32, 8964184.17, 'pagado', '2026-11-10'),
  (1, 6, '2026-12-10', 8964184.17, 161355.32, 218483.00, 379838.32, 8745701.17, 'pendiente', NULL),
  (1, 7, '2027-01-10', 8745701.17, 157422.62, 222415.70, 379838.32, 8523285.47, 'pendiente', NULL),
  (1, 8, '2027-02-10', 8523285.47, 153419.14, 226419.18, 379838.32, 8296866.29, 'pendiente', NULL),
  (1, 9, '2027-03-10', 8296866.29, 149343.59, 230494.73, 379838.32, 8066371.56, 'pendiente', NULL),
  (1, 10, '2027-04-10', 8066371.56, 145194.69, 234643.63, 379838.32, 7831727.93, 'pendiente', NULL),
  (1, 11, '2027-05-10', 7831727.93, 140971.10, 238867.22, 379838.32, 7592860.71, 'pendiente', NULL),
  (1, 12, '2027-06-10', 7592860.71, 136671.49, 243166.83, 379838.32, 7349693.88, 'pendiente', NULL),
  (1, 13, '2027-07-10', 7349693.88, 132294.49, 247543.83, 379838.32, 7102150.05, 'pendiente', NULL),
  (1, 14, '2027-08-10', 7102150.05, 127838.70, 251999.62, 379838.32, 6850150.43, 'pendiente', NULL),
  (1, 15, '2027-09-10', 6850150.43, 123302.71, 256535.61, 379838.32, 6593614.82, 'pendiente', NULL),
  (1, 16, '2027-10-10', 6593614.82, 118685.07, 261153.25, 379838.32, 6332461.57, 'pendiente', NULL),
  (1, 17, '2027-11-10', 6332461.57, 113984.31, 265854.01, 379838.32, 6066607.56, 'pendiente', NULL),
  (1, 18, '2027-12-10', 6066607.56, 109198.94, 270639.38, 379838.32, 5795968.18, 'pendiente', NULL),
  (1, 19, '2028-01-10', 5795968.18, 104327.43, 275510.89, 379838.32, 5520457.29, 'pendiente', NULL),
  (1, 20, '2028-02-10', 5520457.29, 99368.23, 280470.09, 379838.32, 5239987.20, 'pendiente', NULL),
  (1, 21, '2028-03-10', 5239987.20, 94319.77, 285518.55, 379838.32, 4954468.65, 'pendiente', NULL),
  (1, 22, '2028-04-10', 4954468.65, 89180.44, 290657.88, 379838.32, 4663810.77, 'pendiente', NULL),
  (1, 23, '2028-05-10', 4663810.77, 83948.59, 295889.73, 379838.32, 4367921.04, 'pendiente', NULL),
  (1, 24, '2028-06-10', 4367921.04, 78622.58, 301215.74, 379838.32, 4066705.30, 'pendiente', NULL),
  (1, 25, '2028-07-10', 4066705.30, 73200.70, 306637.62, 379838.32, 3760067.68, 'pendiente', NULL),
  (1, 26, '2028-08-10', 3760067.68, 67681.22, 312157.10, 379838.32, 3447910.58, 'pendiente', NULL),
  (1, 27, '2028-09-10', 3447910.58, 62062.39, 317775.93, 379838.32, 3130134.65, 'pendiente', NULL),
  (1, 28, '2028-10-10', 3130134.65, 56342.42, 323495.90, 379838.32, 2806638.75, 'pendiente', NULL),
  (1, 29, '2028-11-10', 2806638.75, 50519.50, 329318.82, 379838.32, 2477319.93, 'pendiente', NULL),
  (1, 30, '2028-12-10', 2477319.93, 44591.76, 335246.56, 379838.32, 2142073.37, 'pendiente', NULL),
  (1, 31, '2029-01-10', 2142073.37, 38557.32, 341281.00, 379838.32, 1800792.37, 'pendiente', NULL),
  (1, 32, '2029-02-10', 1800792.37, 32414.26, 347424.06, 379838.32, 1453368.31, 'pendiente', NULL),
  (1, 33, '2029-03-10', 1453368.31, 26160.63, 353677.69, 379838.32, 1099690.62, 'pendiente', NULL),
  (1, 34, '2029-04-10', 1099690.62, 19794.43, 360043.89, 379838.32, 739646.73, 'pendiente', NULL),
  (1, 35, '2029-05-10', 739646.73, 13313.64, 366524.68, 379838.32, 373122.05, 'pendiente', NULL),
  (1, 36, '2029-06-10', 373122.05, 6716.20, 373122.05, 379838.25, 0.00, 'pendiente', NULL),
  (2, 1, '2026-08-15', 5000000.00, 45000.00, 187575.19, 232575.19, 4812424.81, 'pendiente', NULL),
  (2, 2, '2026-09-15', 4812424.81, 43311.82, 189263.37, 232575.19, 4623161.44, 'pendiente', NULL),
  (2, 3, '2026-10-15', 4623161.44, 41608.45, 190966.74, 232575.19, 4432194.70, 'pendiente', NULL),
  (2, 4, '2026-11-15', 4432194.70, 39889.75, 192685.44, 232575.19, 4239509.26, 'pendiente', NULL),
  (2, 5, '2026-12-15', 4239509.26, 38155.58, 194419.61, 232575.19, 4045089.65, 'pendiente', NULL),
  (2, 6, '2027-01-15', 4045089.65, 36405.81, 196169.38, 232575.19, 3848920.27, 'pendiente', NULL),
  (2, 7, '2027-02-15', 3848920.27, 34640.28, 197934.91, 232575.19, 3650985.36, 'pendiente', NULL),
  (2, 8, '2027-03-15', 3650985.36, 32858.87, 199716.32, 232575.19, 3451269.04, 'pendiente', NULL),
  (2, 9, '2027-04-15', 3451269.04, 31061.42, 201513.77, 232575.19, 3249755.27, 'pendiente', NULL),
  (2, 10, '2027-05-15', 3249755.27, 29247.80, 203327.39, 232575.19, 3046427.88, 'pendiente', NULL),
  (2, 11, '2027-06-15', 3046427.88, 27417.85, 205157.34, 232575.19, 2841270.54, 'pendiente', NULL),
  (2, 12, '2027-07-15', 2841270.54, 25571.43, 207003.76, 232575.19, 2634266.78, 'pendiente', NULL),
  (2, 13, '2027-08-15', 2634266.78, 23708.40, 208866.79, 232575.19, 2425399.99, 'pendiente', NULL),
  (2, 14, '2027-09-15', 2425399.99, 21828.60, 210746.59, 232575.19, 2214653.40, 'pendiente', NULL),
  (2, 15, '2027-10-15', 2214653.40, 19931.88, 212643.31, 232575.19, 2002010.09, 'pendiente', NULL),
  (2, 16, '2027-11-15', 2002010.09, 18018.09, 214557.10, 232575.19, 1787452.99, 'pendiente', NULL),
  (2, 17, '2027-12-15', 1787452.99, 16087.08, 216488.11, 232575.19, 1570964.88, 'pendiente', NULL),
  (2, 18, '2028-01-15', 1570964.88, 14138.68, 218436.51, 232575.19, 1352528.37, 'pendiente', NULL),
  (2, 19, '2028-02-15', 1352528.37, 12172.76, 220402.43, 232575.19, 1132125.94, 'pendiente', NULL),
  (2, 20, '2028-03-15', 1132125.94, 10189.13, 222386.06, 232575.19, 909739.88, 'pendiente', NULL),
  (2, 21, '2028-04-15', 909739.88, 8187.66, 224387.53, 232575.19, 685352.35, 'pendiente', NULL),
  (2, 22, '2028-05-15', 685352.35, 6168.17, 226407.02, 232575.19, 458945.33, 'pendiente', NULL),
  (2, 23, '2028-06-15', 458945.33, 4130.51, 228444.68, 232575.19, 230500.65, 'pendiente', NULL),
  (2, 24, '2028-07-15', 230500.65, 2074.51, 230500.65, 232575.16, 0.00, 'pendiente', NULL),
  (3, 1, '2026-12-05', 25000000.00, 300000.00, 388188.80, 688188.80, 24611811.20, 'pendiente', NULL),
  (3, 2, '2027-01-05', 24611811.20, 295341.73, 392847.07, 688188.80, 24218964.13, 'pendiente', NULL),
  (3, 3, '2027-02-05', 24218964.13, 290627.57, 397561.23, 688188.80, 23821402.90, 'pendiente', NULL),
  (3, 4, '2027-03-05', 23821402.90, 285856.83, 402331.97, 688188.80, 23419070.93, 'pendiente', NULL),
  (3, 5, '2027-04-05', 23419070.93, 281028.85, 407159.95, 688188.80, 23011910.98, 'pendiente', NULL),
  (3, 6, '2027-05-05', 23011910.98, 276142.93, 412045.87, 688188.80, 22599865.11, 'pendiente', NULL),
  (3, 7, '2027-06-05', 22599865.11, 271198.38, 416990.42, 688188.80, 22182874.69, 'pendiente', NULL),
  (3, 8, '2027-07-05', 22182874.69, 266194.50, 421994.30, 688188.80, 21760880.39, 'pendiente', NULL),
  (3, 9, '2027-08-05', 21760880.39, 261130.56, 427058.24, 688188.80, 21333822.15, 'pendiente', NULL),
  (3, 10, '2027-09-05', 21333822.15, 256005.87, 432182.93, 688188.80, 20901639.22, 'pendiente', NULL),
  (3, 11, '2027-10-05', 20901639.22, 250819.67, 437369.13, 688188.80, 20464270.09, 'pendiente', NULL),
  (3, 12, '2027-11-05', 20464270.09, 245571.24, 442617.56, 688188.80, 20021652.53, 'pendiente', NULL),
  (3, 13, '2027-12-05', 20021652.53, 240259.83, 447928.97, 688188.80, 19573723.56, 'pendiente', NULL),
  (3, 14, '2028-01-05', 19573723.56, 234884.68, 453304.12, 688188.80, 19120419.44, 'pendiente', NULL),
  (3, 15, '2028-02-05', 19120419.44, 229445.03, 458743.77, 688188.80, 18661675.67, 'pendiente', NULL),
  (3, 16, '2028-03-05', 18661675.67, 223940.11, 464248.69, 688188.80, 18197426.98, 'pendiente', NULL),
  (3, 17, '2028-04-05', 18197426.98, 218369.12, 469819.68, 688188.80, 17727607.30, 'pendiente', NULL),
  (3, 18, '2028-05-05', 17727607.30, 212731.29, 475457.51, 688188.80, 17252149.79, 'pendiente', NULL),
  (3, 19, '2028-06-05', 17252149.79, 207025.80, 481163.00, 688188.80, 16770986.79, 'pendiente', NULL),
  (3, 20, '2028-07-05', 16770986.79, 201251.84, 486936.96, 688188.80, 16284049.83, 'pendiente', NULL),
  (3, 21, '2028-08-05', 16284049.83, 195408.60, 492780.20, 688188.80, 15791269.63, 'pendiente', NULL),
  (3, 22, '2028-09-05', 15791269.63, 189495.24, 498693.56, 688188.80, 15292576.07, 'pendiente', NULL),
  (3, 23, '2028-10-05', 15292576.07, 183510.91, 504677.89, 688188.80, 14787898.18, 'pendiente', NULL),
  (3, 24, '2028-11-05', 14787898.18, 177454.78, 510734.02, 688188.80, 14277164.16, 'pendiente', NULL),
  (3, 25, '2028-12-05', 14277164.16, 171325.97, 516862.83, 688188.80, 13760301.33, 'pendiente', NULL),
  (3, 26, '2029-01-05', 13760301.33, 165123.62, 523065.18, 688188.80, 13237236.15, 'pendiente', NULL),
  (3, 27, '2029-02-05', 13237236.15, 158846.83, 529341.97, 688188.80, 12707894.18, 'pendiente', NULL),
  (3, 28, '2029-03-05', 12707894.18, 152494.73, 535694.07, 688188.80, 12172200.11, 'pendiente', NULL),
  (3, 29, '2029-04-05', 12172200.11, 146066.40, 542122.40, 688188.80, 11630077.71, 'pendiente', NULL),
  (3, 30, '2029-05-05', 11630077.71, 139560.93, 548627.87, 688188.80, 11081449.84, 'pendiente', NULL),
  (3, 31, '2029-06-05', 11081449.84, 132977.40, 555211.40, 688188.80, 10526238.44, 'pendiente', NULL),
  (3, 32, '2029-07-05', 10526238.44, 126314.86, 561873.94, 688188.80, 9964364.50, 'pendiente', NULL),
  (3, 33, '2029-08-05', 9964364.50, 119572.37, 568616.43, 688188.80, 9395748.07, 'pendiente', NULL),
  (3, 34, '2029-09-05', 9395748.07, 112748.98, 575439.82, 688188.80, 8820308.25, 'pendiente', NULL),
  (3, 35, '2029-10-05', 8820308.25, 105843.70, 582345.10, 688188.80, 8237963.15, 'pendiente', NULL),
  (3, 36, '2029-11-05', 8237963.15, 98855.56, 589333.24, 688188.80, 7648629.91, 'pendiente', NULL),
  (3, 37, '2029-12-05', 7648629.91, 91783.56, 596405.24, 688188.80, 7052224.67, 'pendiente', NULL),
  (3, 38, '2030-01-05', 7052224.67, 84626.70, 603562.10, 688188.80, 6448662.57, 'pendiente', NULL),
  (3, 39, '2030-02-05', 6448662.57, 77383.95, 610804.85, 688188.80, 5837857.72, 'pendiente', NULL),
  (3, 40, '2030-03-05', 5837857.72, 70054.29, 618134.51, 688188.80, 5219723.21, 'pendiente', NULL),
  (3, 41, '2030-04-05', 5219723.21, 62636.68, 625552.12, 688188.80, 4594171.09, 'pendiente', NULL),
  (3, 42, '2030-05-05', 4594171.09, 55130.05, 633058.75, 688188.80, 3961112.34, 'pendiente', NULL),
  (3, 43, '2030-06-05', 3961112.34, 47533.35, 640655.45, 688188.80, 3320456.89, 'pendiente', NULL),
  (3, 44, '2030-07-05', 3320456.89, 39845.48, 648343.32, 688188.80, 2672113.57, 'pendiente', NULL),
  (3, 45, '2030-08-05', 2672113.57, 32065.36, 656123.44, 688188.80, 2015990.13, 'pendiente', NULL),
  (3, 46, '2030-09-05', 2015990.13, 24191.88, 663996.92, 688188.80, 1351993.21, 'pendiente', NULL),
  (3, 47, '2030-10-05', 1351993.21, 16223.92, 671964.88, 688188.80, 680028.33, 'pendiente', NULL),
  (3, 48, '2030-11-05', 680028.33, 8160.34, 680028.33, 688188.67, 0.00, 'pendiente', NULL);


-- ---------------------------------------------------------------------
-- FIRMAS OTP DE PRUEBA
--   Prestamo 1 y 2: firma empleado Y gerente -> APROBADO (RN-08)
--   Prestamo 3:     solo firma del empleado  -> PENDIENTE de gerente
--   La validacion real (10 min de vigencia, 3 intentos) vive en FirmaService.
-- ---------------------------------------------------------------------
INSERT INTO firma (id_firma, doc_tipo, referencia_id, firmante, codigo_otp, enviado_el, firmado_el, estado, intentos) VALUES
  (1, 'prestamo', 1, 'empleado', '482913', '2026-06-10 08:15:00', '2026-06-10 08:20:00', 'firmado', 0),
  (2, 'prestamo', 1, 'gerente', '731054', '2026-06-10 09:00:00', '2026-06-10 09:05:00', 'firmado', 0),
  (3, 'prestamo', 2, 'empleado', '159357', '2026-07-15 10:30:00', '2026-07-15 10:36:00', 'firmado', 1),
  (4, 'prestamo', 2, 'gerente', '264810', '2026-07-15 11:00:00', '2026-07-15 11:04:00', 'firmado', 0),
  (5, 'prestamo', 3, 'empleado', '908172', '2026-11-05 14:00:00', '2026-11-05 14:07:00', 'firmado', 2),
  (6, 'prestamo', 3, 'gerente', '345612', '2026-11-05 14:30:00', NULL, 'pendiente', 0);

-- --- Aportes al fondo: 6 periodos por afiliado (2026-06 .. 2026-11) ---
--     saldo_ahorro de afiliacion = SUM(aportes) = aporte_mensual x 6
INSERT INTO aporte (id_aporte, id_afiliacion, periodo, monto, fecha_registro) VALUES
  (1, 1, '2026-06', 200000.00, '2026-06-05 08:00:00'),
  (2, 1, '2026-07', 200000.00, '2026-07-05 08:00:00'),
  (3, 1, '2026-08', 200000.00, '2026-08-05 08:00:00'),
  (4, 1, '2026-09', 200000.00, '2026-09-05 08:00:00'),
  (5, 1, '2026-10', 200000.00, '2026-10-05 08:00:00'),
  (6, 1, '2026-11', 200000.00, '2026-11-05 08:00:00'),
  (7, 2, '2026-06', 250000.00, '2026-06-05 08:00:00'),
  (8, 2, '2026-07', 250000.00, '2026-07-05 08:00:00'),
  (9, 2, '2026-08', 250000.00, '2026-08-05 08:00:00'),
  (10, 2, '2026-09', 250000.00, '2026-09-05 08:00:00'),
  (11, 2, '2026-10', 250000.00, '2026-10-05 08:00:00'),
  (12, 2, '2026-11', 250000.00, '2026-11-05 08:00:00'),
  (13, 3, '2026-06', 150000.00, '2026-06-05 08:00:00'),
  (14, 3, '2026-07', 150000.00, '2026-07-05 08:00:00'),
  (15, 3, '2026-08', 150000.00, '2026-08-05 08:00:00'),
  (16, 3, '2026-09', 150000.00, '2026-09-05 08:00:00'),
  (17, 3, '2026-10', 150000.00, '2026-10-05 08:00:00'),
  (18, 3, '2026-11', 150000.00, '2026-11-05 08:00:00'),
  (19, 4, '2026-06', 300000.00, '2026-06-05 08:00:00'),
  (20, 4, '2026-07', 300000.00, '2026-07-05 08:00:00'),
  (21, 4, '2026-08', 300000.00, '2026-08-05 08:00:00'),
  (22, 4, '2026-09', 300000.00, '2026-09-05 08:00:00'),
  (23, 4, '2026-10', 300000.00, '2026-10-05 08:00:00'),
  (24, 4, '2026-11', 300000.00, '2026-11-05 08:00:00');

-- --- Descuentos de nomina generados (RF-21 / RF-22) ---
--     RN-09: solo el PRESTAMO 1 (en_pago) genera cuotas. El prestamo 2
--     esta aprobado pero aun no entra a nomina; el 3 ni siquiera esta
--     aprobado. Los aportes SI se descuentan de todos los afiliados.
INSERT INTO descuento_nomina (id_descuento, periodo, id_empleado, tipo, id_prestamo, monto, generado_el) VALUES
  (1, '2026-10', 1, 'aporte', NULL, 200000.00, '2026-10-28 18:00:00'),
  (2, '2026-10', 2, 'aporte', NULL, 250000.00, '2026-10-28 18:00:00'),
  (3, '2026-10', 3, 'aporte', NULL, 150000.00, '2026-10-28 18:00:00'),
  (4, '2026-10', 6, 'aporte', NULL, 300000.00, '2026-10-28 18:00:00'),
  (5, '2026-11', 1, 'aporte', NULL, 200000.00, '2026-11-28 18:00:00'),
  (6, '2026-11', 2, 'aporte', NULL, 250000.00, '2026-11-28 18:00:00'),
  (7, '2026-11', 3, 'aporte', NULL, 150000.00, '2026-11-28 18:00:00'),
  (8, '2026-11', 6, 'aporte', NULL, 300000.00, '2026-11-28 18:00:00'),
  (9, '2026-10', 1, 'cuota', 1, 379838.32, '2026-10-28 18:05:00'),
  (10, '2026-11', 1, 'cuota', 1, 379838.32, '2026-11-28 18:05:00');

-- =====================================================================
-- Fin del script
-- =====================================================================

