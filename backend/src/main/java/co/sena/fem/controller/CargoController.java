package co.sena.fem.controller;

import co.sena.fem.model.Cargo;
import co.sena.fem.service.CargoService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cargos")
public class CargoController {

    private final CargoService service;

    public CargoController(CargoService service) {
        this.service = service;
    }

    @GetMapping
    public List<Cargo> listar() {
        return service.listarOrdenados();
    }

    @GetMapping("/{id}")
    public Cargo obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    @PostMapping
    public Cargo crear(@RequestBody Cargo cargo) {
        return service.guardar(cargo);
    }

    @PutMapping("/{id}")
    public Cargo editar(@PathVariable Integer id, @RequestBody Cargo cargo) {
        cargo.setIdCargo(id);
        return service.guardar(cargo);
    }
}
