package co.sena.fem.repository;

import co.sena.fem.model.Prestamo;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrestamoRepository extends JpaRepository<Prestamo, Integer> {

    // RN-05: total de cuotas mensuales que YA tiene un empleado (para la capacidad)
    // Solo cuentan los préstamos que descuentan por nómina y no están pagados
    List<Prestamo> findByEmpleadoIdEmpleadoAndDescuentaNominaTrueAndEstadoNot(
            Integer idEmpleado, String estado);

    // Préstamos de un empleado (estado de cuenta RF-07)
    List<Prestamo> findByEmpleadoIdEmpleadoOrderByIdPrestamoDesc(Integer idEmpleado);

    // Listado general para la pantalla (RF: préstamos por estado)
    List<Prestamo> findByEstadoOrderByIdPrestamoDesc(String estado);

    List<Prestamo> findAllByOrderByIdPrestamoDesc();
}
