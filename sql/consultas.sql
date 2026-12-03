-- =====================================================================
--  FEM · Fondo de Empleados — Consultas requeridas
--  Taller SENA ADSO · sección 6.2 del PDF
--
--  Todas usan consultas PARAMETRIZADAS por la aplicación (JPA/Hibernate).
--  Aquí se dejan como referencia / para verificar en phpMyAdmin.
--  Recuerda cambiar el período '2026-11' por el que necesites.
-- =====================================================================

USE fem;

-- ---------------------------------------------------------------------
-- CONSULTA 1 — Empleados con el total de sus cuotas mensuales
--              y el porcentaje que representan de su salario.
--              (incluye el aporte al fondo en el total descontado)
-- ---------------------------------------------------------------------
SELECT e.id_empleado,
       e.documento,
       CONCAT(e.nombres, ' ', e.apellidos)          AS empleado,
       e.salario,
       COALESCE(SUM(p.cuota_mensual), 0)            AS total_cuotas,
       COALESCE(a.aporte_mensual, 0)                AS aporte_mensual,
       COALESCE(SUM(p.cuota_mensual), 0) + COALESCE(a.aporte_mensual, 0) AS total_descuento,
       ROUND(
           (COALESCE(SUM(p.cuota_mensual), 0) + COALESCE(a.aporte_mensual, 0))
           / NULLIF(e.salario, 0) * 100, 2
       ) AS porcentaje_salario
FROM empleado e
LEFT JOIN afiliacion a ON a.id_empleado = e.id_empleado AND a.activo = TRUE
LEFT JOIN prestamo   p ON p.id_empleado = e.id_empleado
                       AND p.estado IN ('aprobado', 'en_pago')
                       AND p.descuenta_nomina = TRUE
WHERE e.activo = TRUE
GROUP BY e.id_empleado, e.documento, e.nombres, e.apellidos, e.salario, a.aporte_mensual
ORDER BY porcentaje_salario DESC;


-- ---------------------------------------------------------------------
-- CONSULTA 2 — Total de descuentos por nómina de un período, por empleado.
--              Incluye el detalle de aportes y de cuotas de préstamo.
-- ---------------------------------------------------------------------
SET @periodo = '2026-11';              -- ← cambia aquí el período a consultar

SELECT d.periodo,
       e.id_empleado,
       e.documento,
       CONCAT(e.nombres, ' ', e.apellidos) AS empleado,
       SUM(CASE WHEN d.tipo = 'aporte' THEN d.monto ELSE 0 END) AS aportes,
       SUM(CASE WHEN d.tipo = 'cuota'  THEN d.monto ELSE 0 END) AS cuotas_prestamo,
       SUM(d.monto)                                            AS total_periodo
FROM descuento_nomina d
JOIN empleado e ON e.id_empleado = d.id_empleado
WHERE d.periodo = @periodo             -- en JPA se envía como parámetro :periodo
GROUP BY d.periodo, e.id_empleado, e.documento, e.nombres, e.apellidos
ORDER BY total_periodo DESC;


-- ---------------------------------------------------------------------
-- CONSULTA 3 — Préstamos APROBADOS (con las dos firmas) y los que
--              están PENDIENTES DE FIRMA.
--              RN-08: aprobado = firma del empleado Y de la gerente.
-- ---------------------------------------------------------------------
SELECT p.id_prestamo,
       e.documento,
       CONCAT(e.nombres, ' ', e.apellidos) AS empleado,
       tp.nombre                           AS tipo_prestamo,
       p.monto,
       p.plazo_meses,
       p.cuota_mensual,
       p.estado,
       p.fecha_solicitud,
       (SELECT COUNT(*)
          FROM firma f
         WHERE f.doc_tipo   = 'prestamo'
           AND f.referencia_id = p.id_prestamo
           AND f.estado     = 'firmado')                    AS firmas_registradas,
       IF((SELECT COUNT(*)
             FROM firma f
            WHERE f.doc_tipo   = 'prestamo'
              AND f.referencia_id = p.id_prestamo
              AND f.estado     = 'firmado') >= 2,
          'APROBADO (2 firmas)',
          'PENDIENTE DE FIRMA')                             AS situacion
FROM prestamo p
JOIN empleado e      ON e.id_empleado  = p.id_empleado
JOIN tipo_prestamo tp ON tp.id_tipo    = p.id_tipo
ORDER BY FIELD(p.estado, 'solicitado', 'aprobado', 'en_pago', 'pagado'),
         p.id_prestamo;


-- ---------------------------------------------------------------------
-- CONSULTA 4 — Total recaudado por tipo de préstamo.
--              Se usa una subconsulta por columna para que el JOIN con
--              descuento_nomina NO multiplique los montos (cada préstamo
--              tiene varios descuentos de cuota).
-- ---------------------------------------------------------------------
SELECT tp.nombre                                   AS tipo_prestamo,
       tp.tasa                                     AS tasa_mensual,
       (SELECT COUNT(*)
          FROM prestamo p
         WHERE p.id_tipo = tp.id_tipo)             AS num_prestamos,
       (SELECT COALESCE(SUM(p.monto), 0)
          FROM prestamo p
         WHERE p.id_tipo = tp.id_tipo)             AS monto_otorgado,
       (SELECT COALESCE(SUM(d.monto), 0)
          FROM descuento_nomina d
          JOIN prestamo p ON p.id_prestamo = d.id_prestamo
         WHERE p.id_tipo = tp.id_tipo
           AND d.tipo = 'cuota')                   AS total_recaudado
FROM tipo_prestamo tp
ORDER BY total_recaudado DESC;
