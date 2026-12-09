package co.sena.fem.repository;

import co.sena.fem.model.TipoPrestamo;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TipoPrestamoRepository extends JpaRepository<TipoPrestamo, Integer> {

    List<TipoPrestamo> findAllByOrderByNombreAsc();

    Optional<TipoPrestamo> findByNombre(String nombre);
}
