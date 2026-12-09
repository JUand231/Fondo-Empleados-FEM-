package co.sena.fem.service;

import co.sena.fem.model.*;
import co.sena.fem.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Sesión 3 — Solicitud de préstamos (RF-09 a RF-12).
 *
 * Reglas de negocio que viven AQUÍ:
 *   RN-02: solo empleados activos Y afiliados pueden solicitar.
 *   RN-03: la cuota sale de AmortizacionService (fórmula francesa).
 *   RN-04: monto y plazo no superan los parámetros del tipo.
 *   RN-05: aporte + cuotas ≤ 50% del salario (capacidad de endeudamiento).
 *   RN-10: los préstamos no se eliminan.
 */
@Service
public class PrestamoService {

    private final PrestamoRepository prestamoRepository;
    private final PlanPagoRepository planPagoRepository;
    private final EmpleadoRepository empleadoRepository;
    private final TipoPrestamoRepository tipoRepository;
    private final AfiliacionRepository afiliacionRepository;
    private final AmortizacionService amortizacion;

    public PrestamoService(PrestamoRepository prestamoRepository,
                           PlanPagoRepository planPagoRepository,
                           EmpleadoRepository empleadoRepository,
                           TipoPrestamoRepository tipoRepository,
                           AfiliacionRepository afiliacionRepository,
                           AmortizacionService amortizacion) {
        this.prestamoRepository = prestamoRepository;
        this.planPagoRepository = planPagoRepository;
        this.empleadoRepository = empleadoRepository;
        this.tipoRepository = tipoRepository;
        this.afiliacionRepository = afiliacionRepository;
        this.amortizacion = amortizacion;
    }

    // ───────────────────────── LECTURAS ─────────────────────────

    public List<Prestamo> listar() {
        return prestamoRepository.findAllByOrderByIdPrestamoDesc();
    }

    public Prestamo obtenerPorId(Integer id) {
        return prestamoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Préstamo no encontrado: " + id));
    }

    /** RF-11: tabla de amortización de un préstamo. */
    public List<PlanPago> obtenerPlanDePagos(Integer idPrestamo) {
        obtenerPorId(idPrestamo);   // valida que exista
        return planPagoRepository.findByPrestamoIdPrestamoOrderByNumero(idPrestamo);
    }

    // ───────────────────────── SIMULACIÓN (para el formulario) ─────────────────────────

    /**
     * Simula un préstamo SIN guardarlo: calcula la cuota, el % del salario
     * y si pasa las validaciones. El frontend lo llama mientras el usuario
     * escribe (semáforo de endeudamiento).
     */
    public Map<String, Object> simular(Integer idEmpleado, Integer idTipo,
                                       BigDecimal monto, Integer plazoMeses) {

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("cuotaMensual", null);
        respuesta.put("porcentajeSalario", BigDecimal.ZERO);
        respuesta.put("valido", false);
        respuesta.put("mensaje", "Complete todos los datos para simular");

        if (idEmpleado == null || idTipo == null || monto == null || plazoMeses == null) {
            return respuesta;
        }

        Empleado empleado = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));
        TipoPrestamo tipo = tipoRepository.findById(idTipo)
                .orElseThrow(() -> new RuntimeException("Tipo de préstamo no encontrado"));

        // RN-02: el simulador también avisa si no está afiliado
        if (!Boolean.TRUE.equals(empleado.getActivo())) {
            respuesta.put("mensaje", "RN-02: el empleado debe estar ACTIVO");
            return respuesta;
        }
        Afiliacion afiliacion = afiliacionRepository
                .findByEmpleadoIdEmpleado(empleado.getIdEmpleado())
                .orElse(null);
        if (afiliacion == null || !Boolean.TRUE.equals(afiliacion.getActivo())) {
            respuesta.put("mensaje", "RN-02: el empleado no está afiliado al fondo");
            return respuesta;
        }

        try {
            // RN-04: monto y plazo dentro del tipo
            validarParametrosDelTipo(tipo, monto, plazoMeses);

            // RN-03: cuota
            BigDecimal cuota = amortizacion.calcularCuota(monto, tipo.getTasa(), plazoMeses);
            respuesta.put("cuotaMensual", cuota);

            // % del salario = (aporte + cuota + cuotas existentes) / salario * 100
            BigDecimal totalMensual = aporteMensual(empleado)
                    .add(cuotasExistentes(empleado))
                    .add(cuota);
            BigDecimal porcentaje = totalMensual
                    .multiply(new BigDecimal("100"))
                    .divide(empleado.getSalario(), 2, RoundingMode.HALF_UP);
            respuesta.put("porcentajeSalario", porcentaje);

            // RN-05: ¿pasa el 50%?
            BigDecimal limite = empleado.getSalario()
                    .multiply(new BigDecimal("50"))
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

            if (totalMensual.compareTo(limite) > 0) {
                respuesta.put("valido", false);
                respuesta.put("mensaje", "Capacidad excedida: el total mensual ($"
                        + totalMensual + ") supera el 50% del salario ($" + limite + ")");
            } else {
                respuesta.put("valido", true);
                respuesta.put("mensaje", "Préstamo viable: cuota $"
                        + cuota + " (" + porcentaje + "% del salario)");
                respuesta.put("plan", new ArrayList<>(
                        amortizacion.generarPlan(monto, tipo.getTasa(), plazoMeses)));
            }
        } catch (RuntimeException ex) {
            respuesta.put("valido", false);
            respuesta.put("mensaje", ex.getMessage());
        }

        return respuesta;
    }

    // ───────────────────────── SOLICITAR (RF-09) ─────────────────────────

    /**
     * RF-09: solicita un préstamo → valida RN-02/03/04/05 →
     * guarda en estado 'solicitado' y genera el plan de pagos (RF-11).
     */
    @Transactional
    public Prestamo solicitar(Prestamo solicitud) {

        // ── RN-02: empleado activo Y afiliado ──
        if (solicitud.getEmpleado() == null || solicitud.getEmpleado().getIdEmpleado() == null) {
            throw new RuntimeException("Debe seleccionar un empleado");
        }
        Empleado empleado = empleadoRepository.findById(solicitud.getEmpleado().getIdEmpleado())
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        if (!Boolean.TRUE.equals(empleado.getActivo())) {
            throw new RuntimeException("RN-02: el empleado debe estar ACTIVO para solicitar un préstamo");
        }

        Afiliacion afiliacion = afiliacionRepository
                .findByEmpleadoIdEmpleado(empleado.getIdEmpleado())
                .orElseThrow(() -> new RuntimeException(
                        "RN-02: el empleado no está afiliado al fondo"));
        if (!Boolean.TRUE.equals(afiliacion.getActivo())) {
            throw new RuntimeException("RN-02: la afiliación del empleado está inactiva");
        }

        // ── Tipo de préstamo (RN-04) ──
        if (solicitud.getTipo() == null || solicitud.getTipo().getIdTipo() == null) {
            throw new RuntimeException("Debe seleccionar el tipo de préstamo");
        }
        TipoPrestamo tipo = tipoRepository.findById(solicitud.getTipo().getIdTipo())
                .orElseThrow(() -> new RuntimeException("Tipo de préstamo no encontrado"));

        validarParametrosDelTipo(tipo, solicitud.getMonto(), solicitud.getPlazoMeses());

        // ── RN-03: calcular la cuota con la fórmula francesa ──
        BigDecimal cuota = amortizacion.calcularCuota(
                solicitud.getMonto(), tipo.getTasa(), solicitud.getPlazoMeses());

        // ── RN-05: capacidad de endeudamiento ≤ 50% del salario ──
        BigDecimal totalMensual = aporteMensual(empleado)
                .add(cuotasExistentes(empleado))
                .add(cuota);
        BigDecimal limite = empleado.getSalario()
                .multiply(new BigDecimal("50"))
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        if (totalMensual.compareTo(limite) > 0) {
            throw new RuntimeException("RN-05: capacidad de endeudamiento excedida — total mensual $"
                    + totalMensual + " (aporte + cuotas) supera el 50% del salario ($" + limite + ")");
        }

        // ── Guardar el préstamo en estado 'solicitado' ──
        solicitud.setEmpleado(empleado);
        solicitud.setTipo(tipo);
        solicitud.setTasa(tipo.getTasa());          // tasa congelada al momento de solicitar
        solicitud.setCuotaMensual(cuota);
        solicitud.setEstado("solicitado");
        solicitud.setFechaSolicitud(LocalDate.now());
        if (solicitud.getDescuentaNomina() == null) {
            solicitud.setDescuentaNomina(true);      // RF-12: libranza por defecto
        }

        Prestamo guardado = prestamoRepository.save(solicitud);

        // ── RF-11: generar el plan de pagos (una fila por mes) ──
        generarPlanDePagos(guardado);

        return guardado;
    }

    // ───────────────────────── AUXILIARES ─────────────────────────

    /** RN-04: monto y plazo no pueden superar el tipo de préstamo. */
    private void validarParametrosDelTipo(TipoPrestamo tipo, BigDecimal monto, Integer plazo) {
        if (monto == null || monto.signum() <= 0) {
            throw new RuntimeException("El monto debe ser mayor a cero");
        }
        if (plazo == null || plazo <= 0) {
            throw new RuntimeException("El plazo debe ser mayor a cero meses");
        }
        if (monto.compareTo(tipo.getMontoMax()) > 0) {
            throw new RuntimeException("RN-04: el monto supera el máximo del tipo "
                    + tipo.getNombre() + " ($" + tipo.getMontoMax() + ")");
        }
        if (plazo > tipo.getPlazoMax()) {
            throw new RuntimeException("RN-04: el plazo supera el máximo del tipo "
                    + tipo.getNombre() + " (" + tipo.getPlazoMax() + " meses)");
        }
    }

    /** RN-05: aporte mensual del afiliado (0 si no tiene). */
    private BigDecimal aporteMensual(Empleado empleado) {
        return afiliacionRepository.findByEmpleadoIdEmpleado(empleado.getIdEmpleado())
                .map(Afiliacion::getAporteMensual)
                .orElse(BigDecimal.ZERO);
    }

    /**
     * RN-05: suma de cuotas de los préstamos vigentes que descuentan por nómina.
     * Excluye los 'pagados' (ya no descuentan).
     */
    private BigDecimal cuotasExistentes(Empleado empleado) {
        List<Prestamo> vigentes = prestamoRepository
                .findByEmpleadoIdEmpleadoAndDescuentaNominaTrueAndEstadoNot(
                        empleado.getIdEmpleado(), "pagado");
        BigDecimal total = BigDecimal.ZERO;
        for (Prestamo p : vigentes) {
            total = total.add(p.getCuotaMensual());
        }
        return total;
    }

    /** RF-11: crea las filas del plan con fecha de vencimiento mes a mes. */
    private void generarPlanDePagos(Prestamo prestamo) {
        List<AmortizacionService.Cuota> plan = amortizacion.generarPlan(
                prestamo.getMonto(), prestamo.getTasa(), prestamo.getPlazoMeses());

        LocalDate primeraCuota = prestamo.getFechaSolicitud().plusMonths(1);

        for (AmortizacionService.Cuota c : plan) {
            PlanPago fila = new PlanPago();
            fila.setPrestamo(prestamo);
            fila.setNumero(c.getNumero());
            fila.setFechaVencimiento(primeraCuota.plusMonths(c.getNumero() - 1));
            fila.setSaldoInicial(c.getSaldoInicial());
            fila.setInteres(c.getInteres());
            fila.setAbono(c.getAbono());
            fila.setCuota(c.getCuota());
            fila.setSaldoFinal(c.getSaldoFinal());
            fila.setEstado("pendiente");
            planPagoRepository.save(fila);
        }
    }
}
