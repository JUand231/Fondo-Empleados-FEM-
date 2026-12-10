package co.sena.fem.repository;

import co.sena.fem.model.SolicitudActualizacion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SolicitudActualizacionRepository extends JpaRepository<SolicitudActualizacion, Integer> {

    // Solicitudes de un empleado, de mas reciente a mas antigua
    List<SolicitudActualizacion> findByEmpleadoIdEmpleadoOrderByIdActualizacionDesc(Integer idEmpleado);

    // Solicitudes pendientes (para la cola de revision)
    List<SolicitudActualizacion> findByEstadoOrderByIdActualizacionDesc(String estado);
}
