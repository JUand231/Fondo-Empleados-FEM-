package co.sena.fem.controller;

import co.sena.fem.model.Aporte;
import co.sena.fem.service.AporteService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/aportes")
public class AporteController {

    private final AporteService service;

    public AporteController(AporteService service) {
        this.service = service;
    }

    @GetMapping("/afiliacion/{idAfiliacion}")
    public List<Aporte> listarPorAfiliacion(@PathVariable Integer idAfiliacion) {
        return service.listarPorAfiliacion(idAfiliacion);
    }

    @GetMapping("/periodo/{periodo}")
    public List<Aporte> listarPorPeriodo(@PathVariable String periodo) {
        return service.listarPorPeriodo(periodo);
    }

    @PostMapping
    public Aporte registrar(@RequestBody Aporte aporte) {
        return service.registrar(aporte);
    }
}
