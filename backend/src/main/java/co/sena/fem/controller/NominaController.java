package co.sena.fem.controller;

import co.sena.fem.model.DescuentoNomina;
import co.sena.fem.service.NominaService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

/**
 * Sesion 5 — Nomina y reportes.
 *
 *   POST /api/nomina/generar           -> genera los descuentos del periodo (RF-21)
 *   GET  /api/nomina/{periodo}/reporte -> descuentos por empleado + total (RF-22)
 *   GET  /api/nomina/{periodo}/descuentos -> listado plano
 *   GET  /api/reportes/prestamos       -> prestamos por tipo y estado (RF-23)
 */
@RestController
public class NominaController {

    private final NominaService service;

    public NominaController(NominaService service) {
        this.service = service;
    }

    /** RF-21: generar la nomina de un periodo (idempotente). */
    @PostMapping("/api/nomina/generar")
    public Map<String, Object> generar(@RequestBody Map<String, String> cuerpo) {
        String periodo = cuerpo.get("periodo");
        if (periodo == null || periodo.isBlank()) {
            throw new RuntimeException("Debe indicar el periodo (AAAA-MM)");
        }
        return service.generar(periodo);
    }

    /** RF-22: reporte de descuentos por empleado y total recaudado. */
    @GetMapping("/api/nomina/{periodo}/reporte")
    public Map<String, Object> reporte(@PathVariable String periodo) {
        return service.reportePorEmpleado(periodo);
    }

    /** Listado plano de los descuentos de un periodo. */
    @GetMapping("/api/nomina/{periodo}/descuentos")
    public List<DescuentoNomina> descuentos(@PathVariable String periodo) {
        return service.listarPorPeriodo(periodo);
    }

    /** RF-23: reporte de prestamos por tipo y estado. */
    @GetMapping("/api/reportes/prestamos")
    public Map<String, Object> reportePrestamos() {
        return service.reportePrestamos();
    }
}
