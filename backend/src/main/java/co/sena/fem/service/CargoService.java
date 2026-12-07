package co.sena.fem.service;

import co.sena.fem.model.Cargo;
import co.sena.fem.repository.CargoRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class CargoService {

    private final CargoRepository repository;

    public CargoService(CargoRepository repository) {
        this.repository = repository;
    }

    public List<Cargo> listarOrdenados() {
        return repository.findAllByOrderByNombreAsc();
    }

    public Cargo guardar(Cargo cargo) {

        if (cargo.getNombre() == null || cargo.getNombre().isBlank()) {
            throw new RuntimeException("El nombre del cargo es obligatorio");
        }

        boolean esCreacion = (cargo.getIdCargo() == null);
        if (esCreacion) {
            if (repository.findByNombre(cargo.getNombre()).isPresent()) {
                throw new RuntimeException("Ya existe un cargo con ese nombre: " + cargo.getNombre());
            }
        } else {
            Cargo original = repository.findById(cargo.getIdCargo()).orElseThrow(() -> new RuntimeException("Cargo no encontrado: " + cargo.getIdCargo()));

            if (!original.getNombre().equals(cargo.getNombre()) && repository.findByNombre(cargo.getNombre()).isPresent()) {
                throw new RuntimeException("Ya existe otro cargo con ese nombre: " + cargo.getNombre());
            }
        }
        return repository.save(cargo);
    }

    public Cargo obtenerPorId(Integer id) {
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Cargo no encontrado: " + id));
    }
}
