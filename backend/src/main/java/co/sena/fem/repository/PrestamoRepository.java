package co.sena.fem.repository;

import co.sena.fem.model.Prestamo;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrestamoRepository extends JpaRepository<Prestamo, Integer> {

    List<Prestamo> findByEmpleadoIdEmpleadoAndDescuentaNominaTrueAndEstadoNot(Integer idEmpleado, String estado);

    List<Prestamo> findByEmpleadoIdEmpleadoOrderByIdPrestamoDesc(Integer idEmpleado);

    List<Prestamo> findByEstadoOrderByIdPrestamoDesc(String estado);

    List<Prestamo> findAllByOrderByIdPrestamoDesc();
}
