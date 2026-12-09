package co.sena.fem.controller;

import co.sena.fem.model.PlanPago;
import co.sena.fem.model.Prestamo;
import co.sena.fem.service.PrestamoService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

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

    @GetMapping("/{id}/plan")
    public List<PlanPago> planDePagos(@PathVariable Integer id) {
        return service.obtenerPlanDePagos(id);
    }

    @GetMapping("/simular")
    public Map<String, Object> simular(
            @RequestParam(name = "empleado", required = false) Integer empleado,
            @RequestParam(name = "tipo", required = false) Integer tipo,
            @RequestParam(name = "monto", required = false) BigDecimal monto,
            @RequestParam(name = "plazo", required = false) Integer plazo) {
        return service.simular(empleado, tipo, monto, plazo);
    }

    @PostMapping
    public Prestamo solicitar(@RequestBody Prestamo prestamo) {
        return service.solicitar(prestamo);
    }
}
