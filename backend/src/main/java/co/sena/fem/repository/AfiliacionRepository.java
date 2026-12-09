package co.sena.fem.repository;

import co.sena.fem.model.Afiliacion;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AfiliacionRepository extends JpaRepository<Afiliacion, Integer> {

    // RN-02 / RF-05: cada empleado tiene COMO MÁXIMO una afiliación
    // (el parámetro id_empleado corresponde a la propiedad empleado.idEmpleado)
    Optional<Afiliacion> findByEmpleadoIdEmpleado(Integer idEmpleado);

    // Listado de afiliados activos para el fondo
    List<Afiliacion> findByActivoTrue();
}
