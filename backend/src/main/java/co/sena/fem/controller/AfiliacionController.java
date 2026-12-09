package co.sena.fem.controller;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.service.AfiliacionService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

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

    /** RF-07: estado de cuenta del afiliado (saldo + préstamos vigentes). */
    @GetMapping("/empleado/{idEmpleado}/estado-cuenta")
    public java.util.Map<String, Object> estadoDeCuenta(@PathVariable Integer idEmpleado) {
        return service.estadoDeCuenta(idEmpleado);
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
