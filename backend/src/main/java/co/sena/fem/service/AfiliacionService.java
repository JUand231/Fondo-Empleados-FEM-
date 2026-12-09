package co.sena.fem.service;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.model.Empleado;
import co.sena.fem.repository.AfiliacionRepository;
import co.sena.fem.repository.EmpleadoRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class AfiliacionService {

    private final AfiliacionRepository repository;
    private final EmpleadoRepository empleadoRepository;

    public AfiliacionService(AfiliacionRepository repository, EmpleadoRepository empleadoRepository) {
        this.repository = repository;
        this.empleadoRepository = empleadoRepository;
    }

    public List<Afiliacion> listarActivas() {
        return repository.findByActivoTrue();
    }

    public Afiliacion obtenerPorId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Afiliación no encontrada: " + id));
    }

    public Afiliacion afiliar(Afiliacion afiliacion) {

        if (afiliacion.getEmpleado() == null || afiliacion.getEmpleado().getIdEmpleado() == null) {
            throw new RuntimeException("Debe seleccionar un empleado");
        }

        Empleado empleado = empleadoRepository.findById(afiliacion.getEmpleado().getIdEmpleado())
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        if (!Boolean.TRUE.equals(empleado.getActivo())) {
            throw new RuntimeException("No se puede afiliar un empleado inactivo");
        }

        if (repository.findByEmpleadoIdEmpleado(empleado.getIdEmpleado()).isPresent()) {
            throw new RuntimeException("El empleado ya está afiliado al fondo: "
                    + empleado.getNombres() + " " + empleado.getApellidos());
        }

        if (afiliacion.getFechaAfiliacion() == null) {
            throw new RuntimeException("La fecha de afiliación es obligatoria");
        }
        if (afiliacion.getAporteMensual() == null || afiliacion.getAporteMensual().signum() <= 0) {
            throw new RuntimeException("El aporte mensual debe ser mayor a cero");
        }

        afiliacion.setEmpleado(empleado);
        afiliacion.setSaldoAhorro(BigDecimal.ZERO);
        afiliacion.setActivo(true);

        return repository.save(afiliacion);
    }

    public void desafiliar(Integer id) {
        Afiliacion afiliacion = obtenerPorId(id);
        afiliacion.setActivo(false);
        repository.save(afiliacion);
    }
}
