package co.sena.fem.controller;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.service.AfiliacionService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** RF-05: Afiliación de empleados al fondo. */
@RestController
@RequestMapping("/api/afiliaciones")
public class AfiliacionController {

    private final AfiliacionService service;

    public AfiliacionController(AfiliacionService service) {
        this.service = service;
    }

    @GetMapping
    public List<Afiliacion> listarActivas() {
        return service.listarActivas();
    }

    @GetMapping("/{id}")
    public Afiliacion obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    @PostMapping
    public Afiliacion afiliar(@RequestBody Afiliacion afiliacion) {
        return service.afiliar(afiliacion);
    }

    @DeleteMapping("/{id}")
    public void desafiliar(@PathVariable Integer id) {
        service.desafiliar(id);
    }
}
