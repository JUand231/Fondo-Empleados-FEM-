package co.sena.fem.repository;

import co.sena.fem.model.Cargo;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CargoRepository extends JpaRepository<Cargo, Integer> {

    List<Cargo> findAllByOrderByNombreAsc();

    Optional<Cargo> findByNombre(String nombre);
}
