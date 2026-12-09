package co.sena.fem.service;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.model.Empleado;
import co.sena.fem.repository.AfiliacionRepository;
import co.sena.fem.repository.EmpleadoRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * RF-05: Afiliar a un empleado al fondo (fecha + aporte mensual).
 * RN-02: solo empleados ACTIVOS y no afiliados previamente.
 */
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

    /** RF-05: afiliar — UN empleado = UNA afiliación (UNIQUE en BD + validación). */
    public Afiliacion afiliar(Afiliacion afiliacion) {

        // 1) El empleado debe venir en la petición
        if (afiliacion.getEmpleado() == null || afiliacion.getEmpleado().getIdEmpleado() == null) {
            throw new RuntimeException("Debe seleccionar un empleado");
        }

        // 2) Debe existir en la BD (no confiamos en lo que llega del front)
        Empleado empleado = empleadoRepository.findById(afiliacion.getEmpleado().getIdEmpleado())
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        // 3) RN-02: solo empleados ACTIVOS
        if (!Boolean.TRUE.equals(empleado.getActivo())) {
            throw new RuntimeException("No se puede afiliar un empleado inactivo");
        }

        // 4) No puede estar ya afiliado (respeta UNIQUE(id_empleado))
        if (repository.findByEmpleadoIdEmpleado(empleado.getIdEmpleado()).isPresent()) {
            throw new RuntimeException("El empleado ya está afiliado al fondo: "
                    + empleado.getNombres() + " " + empleado.getApellidos());
        }

        // 5) Validaciones del aporte y la fecha
        if (afiliacion.getFechaAfiliacion() == null) {
            throw new RuntimeException("La fecha de afiliación es obligatoria");
        }
        if (afiliacion.getAporteMensual() == null || afiliacion.getAporteMensual().signum() <= 0) {
            throw new RuntimeException("El aporte mensual debe ser mayor a cero");
        }

        // 6) El saldo empieza en 0 (se incrementa con cada aporte — RF-06)
        afiliacion.setEmpleado(empleado);
        afiliacion.setSaldoAhorro(BigDecimal.ZERO);
        afiliacion.setActivo(true);

        return repository.save(afiliacion);
    }

    /** RF-04 aplicado al fondo: desafiliar = borrado LÓGICO (RN-10, no se borra el historial). */
    public void desafiliar(Integer id) {
        Afiliacion afiliacion = obtenerPorId(id);
        afiliacion.setActivo(false);
        repository.save(afiliacion);
    }
}
