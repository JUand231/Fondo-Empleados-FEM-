package co.sena.fem.repository;

import co.sena.fem.model.TipoPrestamo;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TipoPrestamoRepository extends JpaRepository<TipoPrestamo, Integer> {

    // Para el desplegable del formulario de préstamo (RF-08)
    List<TipoPrestamo> findAllByOrderByNombreAsc();

    // RN-04/RN-08: validar nombre único al parametrizar
    Optional<TipoPrestamo> findByNombre(String nombre);
}
