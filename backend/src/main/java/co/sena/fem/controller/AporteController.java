package co.sena.fem.controller;

import co.sena.fem.model.Aporte;
import co.sena.fem.service.AporteService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** RF-06: Registro de aportes mensuales (actualiza el saldo de ahorro). */
@RestController
@RequestMapping("/api/aportes")
public class AporteController {

    private final AporteService service;

    public AporteController(AporteService service) {
        this.service = service;
    }

    // Historial de un afiliado: GET /api/aportes/afiliacion/1
    @GetMapping("/afiliacion/{idAfiliacion}")
    public List<Aporte> listarPorAfiliacion(@PathVariable Integer idAfiliacion) {
        return service.listarPorAfiliacion(idAfiliacion);
    }

    // Aportes de un período: GET /api/aportes/periodo/2026-11
    @GetMapping("/periodo/{periodo}")
    public List<Aporte> listarPorPeriodo(@PathVariable String periodo) {
        return service.listarPorPeriodo(periodo);
    }

    @PostMapping
    public Aporte registrar(@RequestBody Aporte aporte) {
        return service.registrar(aporte);
    }
}
