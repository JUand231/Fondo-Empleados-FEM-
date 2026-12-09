package co.sena.fem.controller;

import co.sena.fem.model.TipoPrestamo;
import co.sena.fem.service.TipoPrestamoService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** RF-08: CRUD de parámetros de tipos de préstamo. */
@RestController
@RequestMapping("/api/tipos-prestamo")
public class TipoPrestamoController {

    private final TipoPrestamoService service;

    public TipoPrestamoController(TipoPrestamoService service) {
        this.service = service;
    }

    @GetMapping
    public List<TipoPrestamo> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public TipoPrestamo obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    @PostMapping
    public TipoPrestamo crear(@RequestBody TipoPrestamo tipo) {
        return service.guardar(tipo);
    }

    @PutMapping("/{id}")
    public TipoPrestamo editar(@PathVariable Integer id, @RequestBody TipoPrestamo tipo) {
        tipo.setIdTipo(id);
        return service.guardar(tipo);
    }
}
