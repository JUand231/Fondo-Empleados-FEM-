package co.sena.fem.repository;

import co.sena.fem.model.Empleado;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmpleadoRepository extends JpaRepository<Empleado, Integer> {

    boolean existsByDocumento(String documento);

    boolean existsByCelular(String celular);

    List<Empleado> findByActivoTrue();

    List<Empleado> findByNombresContainingIgnoreCaseOrApellidosContainingIgnoreCase(
            String nombres, String apellidos);
}
