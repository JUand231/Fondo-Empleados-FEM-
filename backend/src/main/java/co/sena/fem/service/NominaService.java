package co.sena.fem.service;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.model.DescuentoNomina;
import co.sena.fem.model.Empleado;
import co.sena.fem.model.PlanPago;
import co.sena.fem.model.Prestamo;
import co.sena.fem.repository.AfiliacionRepository;
import co.sena.fem.repository.DescuentoNominaRepository;
import co.sena.fem.repository.EmpleadoRepository;
import co.sena.fem.repository.PlanPagoRepository;
import co.sena.fem.repository.PrestamoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nomina y reportes del fondo.
 *
 * RF-21: generar los descuentos de un periodo =
 *        aporte al fondo + cuota de los prestamos APROBADOS.
 * RN-09: solo se descuenta un prestamo con las DOS firmas
 *        (estado 'aprobado' o 'en_pago'); un 'solicitado' NUNCA.
 * RN-10: los descuentos no se eliminan: son historial.
 */
@Service
public class NominaService {

    private final DescuentoNominaRepository descuentoRepository;
    private final AfiliacionRepository afiliacionRepository;
    private final PrestamoRepository prestamoRepository;
    private final EmpleadoRepository empleadoRepository;
    private final PlanPagoRepository planPagoRepository;

    public NominaService(DescuentoNominaRepository descuentoRepository,
                         AfiliacionRepository afiliacionRepository,
                         PrestamoRepository prestamoRepository,
                         EmpleadoRepository empleadoRepository,
                         PlanPagoRepository planPagoRepository) {
        this.descuentoRepository = descuentoRepository;
        this.afiliacionRepository = afiliacionRepository;
        this.prestamoRepository = prestamoRepository;
        this.empleadoRepository = empleadoRepository;
        this.planPagoRepository = planPagoRepository;
    }

    // ───────────────────── RF-21: GENERAR NÓMINA ─────────────────────

    /**
     * Genera todos los descuentos de un periodo.
     *
     * Idempotente: si el periodo ya existe no se vuelve a generar
     * (no se duplican descuentos).
     *
     * @param periodo formato 'AAAA-MM' (ej. '2026-12')
     * @return resumen con lo generado
     */
    @Transactional
    public Map<String, Object> generar(String periodo) {

        validarPeriodo(periodo);

        if (descuentoRepository.existsByPeriodo(periodo)) {
            throw new RuntimeException("La nomina del periodo " + periodo
                    + " ya fue generada. No se permite duplicar (idempotencia).");
        }

        List<DescuentoNomina> generados = new ArrayList<>();
        LocalDateTime ahora = LocalDateTime.now();

        // ── 1) Aportes: todos los afiliados ACTIVOS ──
        List<Afiliacion> afiliados = afiliacionRepository.findByActivoTrue();
        for (Afiliacion afiliacion : afiliados) {
            DescuentoNomina d = new DescuentoNomina();
            d.setPeriodo(periodo);
            d.setEmpleado(afiliacion.getEmpleado());
            d.setTipo("aporte");
            d.setPrestamo(null);          // el aporte no apunta a ningun prestamo
            d.setMonto(afiliacion.getAporteMensual());
            d.setGeneradoEl(ahora);
            generados.add(descuentoRepository.save(d));
        }

        // ── 2) Cuotas: SOLO prestamos aprobados (RN-09) ──
        List<Prestamo> aprobados = prestamoRepository
                .findByEstadoOrderByIdPrestamoDesc("aprobado");
        List<Prestamo> enPago = prestamoRepository
                .findByEstadoOrderByIdPrestamoDesc("en_pago");

        List<Prestamo> descuentables = new ArrayList<>();
        descuentables.addAll(aprobados);
        descuentables.addAll(enPago);

        for (Prestamo prestamo : descuentables) {
            // Solo los que efectivamente descuentan por nomina (RF-12)
            if (!Boolean.TRUE.equals(prestamo.getDescuentaNomina())) {
                continue;
            }
            // Solo afiliados activos
            if (!esAfiliadoActivo(prestamo.getEmpleado())) {
                continue;
            }

            // La nomina es el pago: busca la primera cuota pendiente del prestamo
            List<PlanPago> cuotas = planPagoRepository
                    .findByPrestamoIdPrestamoOrderByNumero(prestamo.getIdPrestamo());

            PlanPago pendiente = cuotas.stream()
                    .filter(c -> "pendiente".equals(c.getEstado()))
                    .findFirst()
                    .orElse(null);

            // Sin cuota pendiente: el prestamo ya quedo saldado
            if (pendiente == null) {
                if (!cuotas.isEmpty() && !"pagado".equals(prestamo.getEstado())) {
                    prestamo.setEstado("pagado");
                    prestamoRepository.save(prestamo);
                }
                continue;
            }

            DescuentoNomina d = new DescuentoNomina();
            d.setPeriodo(periodo);
            d.setEmpleado(prestamo.getEmpleado());
            d.setTipo("cuota");
            d.setPrestamo(prestamo);
            d.setMonto(prestamo.getCuotaMensual());
            d.setGeneradoEl(ahora);
            generados.add(descuentoRepository.save(d));

            // La cuota descontada queda pagada con su fecha (historial, no se borra)
            pendiente.setEstado("pagado");
            pendiente.setFechaPago(LocalDate.now());
            planPagoRepository.save(pendiente);

            // Maquina de estados del prestamo: aprobado -> en_pago -> pagado
            boolean quedanPendientes = cuotas.stream()
                    .anyMatch(c -> "pendiente".equals(c.getEstado()));

            if (!quedanPendientes) {
                prestamo.setEstado("pagado");
            } else if ("aprobado".equals(prestamo.getEstado())) {
                prestamo.setEstado("en_pago");
            }
            prestamoRepository.save(prestamo);
        }

        // ── Resumen ──
        BigDecimal total = generados.stream()
                .map(DescuentoNomina::getMonto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> resumen = new LinkedHashMap<>();
        resumen.put("periodo", periodo);
        resumen.put("aportes", generados.stream().filter(d -> "aporte".equals(d.getTipo())).count());
        resumen.put("cuotas", generados.stream().filter(d -> "cuota".equals(d.getTipo())).count());
        resumen.put("totalDescuentos", generados.size());
        resumen.put("totalRecaudado", total);
        return resumen;
    }

    // ───────────────────── RF-22: REPORTE POR EMPLEADO ─────────────────────

    /**
     * Reporte de descuentos de un periodo: cuánto descontó cada empleado
     * (aporte + cuotas) y el total recaudado.
     */
    public Map<String, Object> reportePorEmpleado(String periodo) {
        validarPeriodo(periodo);

        List<DescuentoNomina> descuentos = descuentoRepository
                .findByPeriodoOrderByIdDescuento(periodo);

        // Agrupar por empleado conservando el orden del documento
        Map<Integer, Map<String, Object>> porEmpleado = new LinkedHashMap<>();

        for (DescuentoNomina d : descuentos) {
            Empleado emp = d.getEmpleado();
            Map<String, Object> fila = porEmpleado.computeIfAbsent(emp.getIdEmpleado(), k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("idEmpleado", emp.getIdEmpleado());
                m.put("nombre", emp.getNombres() + " " + emp.getApellidos());
                m.put("documento", emp.getDocumento());
                m.put("cargo", emp.getCargo().getNombre());
                m.put("aporte", BigDecimal.ZERO);
                m.put("cuotas", BigDecimal.ZERO);
                m.put("total", BigDecimal.ZERO);
                return m;
            });

            BigDecimal aporte = (BigDecimal) fila.get("aporte");
            BigDecimal cuotas = (BigDecimal) fila.get("cuotas");

            if ("aporte".equals(d.getTipo())) {
                fila.put("aporte", aporte.add(d.getMonto()));
            } else {
                fila.put("cuotas", cuotas.add(d.getMonto()));
            }
            // El total SIEMPRE se recalcula desde los dos acumulados,
            // asi nunca duplica montos aunque haya varias filas
            fila.put("total", ((BigDecimal) fila.get("aporte"))
                    .add((BigDecimal) fila.get("cuotas")));
        }

        BigDecimal totalRecaudado = descuentoRepository.totalDelPeriodo(periodo);

        Map<String, Object> reporte = new LinkedHashMap<>();
        reporte.put("periodo", periodo);
        reporte.put("empleados", new ArrayList<>(porEmpleado.values()));
        reporte.put("totalDescuentos", descuentos.size());
        reporte.put("totalRecaudado", totalRecaudado);
        return reporte;
    }

    // ───────────────────── RF-23: REPORTE POR TIPO Y ESTADO ─────────────────────

    /**
     * Reporte de prestamos agrupados por tipo y estado
     * (solicitado, aprobado, en_pago, pagado).
     */
    public Map<String, Object> reportePrestamos() {
        List<Prestamo> todos = prestamoRepository.findAll();

        // Agrupa: clave = "tipo|estado" -> {cantidad, montoTotal}
        Map<String, Map<String, Object>> grupos = new TreeMap<>();

        for (Prestamo p : todos) {
            String clave = p.getTipo().getNombre() + " | " + p.getEstado();
            Map<String, Object> grupo = grupos.computeIfAbsent(clave, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("tipo", p.getTipo().getNombre());
                m.put("estado", p.getEstado());
                m.put("cantidad", 0);
                m.put("montoTotal", BigDecimal.ZERO);
                m.put("cuotaMensualTotal", BigDecimal.ZERO);
                return m;
            });

            grupo.put("cantidad", (Integer) grupo.get("cantidad") + 1);
            grupo.put("montoTotal", ((BigDecimal) grupo.get("montoTotal")).add(p.getMonto()));
            grupo.put("cuotaMensualTotal",
                    ((BigDecimal) grupo.get("cuotaMensualTotal")).add(p.getCuotaMensual()));
        }

        BigDecimal montoGeneral = todos.stream()
                .map(Prestamo::getMonto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> reporte = new LinkedHashMap<>();
        reporte.put("totalPrestamos", todos.size());
        reporte.put("montoTotal", montoGeneral);
        reporte.put("grupos", new ArrayList<>(grupos.values()));
        return reporte;
    }

    // ───────────────────── LISTADOS ─────────────────────

    public List<DescuentoNomina> listarPorPeriodo(String periodo) {
        validarPeriodo(periodo);
        return descuentoRepository.findByPeriodoOrderByIdDescuento(periodo);
    }

    // ───────────────────── AUXILIARES ─────────────────────

    /** El periodo siempre tiene el formato 'AAAA-MM'. */
    private void validarPeriodo(String periodo) {
        if (periodo == null || !periodo.matches("\\d{4}-\\d{2}")) {
            throw new RuntimeException("El periodo tiene el formato inválido (use AAAA-MM, ej. 2026-12)");
        }
    }

    /** RN-02/RN-09: solo afiliados activos entran a nomina. */
    private boolean esAfiliadoActivo(Empleado empleado) {
        return afiliacionRepository.findByEmpleadoIdEmpleado(empleado.getIdEmpleado())
                .map(Afiliacion::getActivo)
                .map(Boolean::booleanValue)
                .orElse(false);
    }
}
