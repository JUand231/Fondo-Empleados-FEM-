package co.sena.fem.controller;

import co.sena.fem.model.PlanPago;
import co.sena.fem.model.Prestamo;
import co.sena.fem.service.PrestamoService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

/** Sesión 3 — RF-09 a RF-12: solicitud de préstamos y plan de pagos. */
@RestController
@RequestMapping("/api/prestamos")
public class PrestamoController {

    private final PrestamoService service;

    public PrestamoController(PrestamoService service) {
        this.service = service;
    }

    @GetMapping
    public List<Prestamo> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public Prestamo obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    /** RF-11: tabla de amortización — GET /api/prestamos/5/plan */
    @GetMapping("/{id}/plan")
    public List<PlanPago> planDePagos(@PathVariable Integer id) {
        return service.obtenerPlanDePagos(id);
    }

    /**
     * Simulador en vivo para el formulario (NO guarda nada):
     * GET /api/prestamos/simular?empleado=1&tipo=2&monto=5000000&plazo=24
     */
    @GetMapping("/simular")
    public Map<String, Object> simular(
            @RequestParam(name = "empleado", required = false) Integer empleado,
            @RequestParam(name = "tipo", required = false) Integer tipo,
            @RequestParam(name = "monto", required = false) BigDecimal monto,
            @RequestParam(name = "plazo", required = false) Integer plazo) {
        return service.simular(empleado, tipo, monto, plazo);
    }

    /** RF-09: solicitar — POST /api/prestamos (body JSON del préstamo) */
    @PostMapping
    public Prestamo solicitar(@RequestBody Prestamo prestamo) {
        return service.solicitar(prestamo);
    }
}
