package co.sena.fem.repository;

import co.sena.fem.model.Afiliacion;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AfiliacionRepository extends JpaRepository<Afiliacion, Integer> {

    Optional<Afiliacion> findByEmpleadoIdEmpleado(Integer idEmpleado);

    List<Afiliacion> findByActivoTrue();
}
