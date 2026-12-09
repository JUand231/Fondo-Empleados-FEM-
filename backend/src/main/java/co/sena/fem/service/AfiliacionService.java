package co.sena.fem.service;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.model.Empleado;
import co.sena.fem.model.Prestamo;
import co.sena.fem.repository.AfiliacionRepository;
import co.sena.fem.repository.AporteRepository;
import co.sena.fem.repository.EmpleadoRepository;
import co.sena.fem.repository.PrestamoRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class AfiliacionService {

    private final AfiliacionRepository repository;
    private final EmpleadoRepository empleadoRepository;
    private final AporteRepository aporteRepository;
    private final PrestamoRepository prestamoRepository;

    public AfiliacionService(AfiliacionRepository repository,
                             EmpleadoRepository empleadoRepository,
                             AporteRepository aporteRepository,
                             PrestamoRepository prestamoRepository) {
        this.repository = repository;
        this.empleadoRepository = empleadoRepository;
        this.aporteRepository = aporteRepository;
        this.prestamoRepository = prestamoRepository;
    }

    public List<Afiliacion> listarActivas() {
        return repository.findByActivoTrue();
    }

    public Afiliacion obtenerPorId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Afiliación no encontrada: " + id));
    }

    /**
     * RF-07 (deseable): estado de cuenta del afiliado.
     * Devuelve el saldo de ahorro, el historial de aportes y los
     * prestamos vigentes (los que aún se están pagando).
     */
    public Map<String, Object> estadoDeCuenta(Integer idEmpleado) {

        Empleado empleado = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        Afiliacion afiliacion = repository.findByEmpleadoIdEmpleado(idEmpleado)
                .orElseThrow(() -> new RuntimeException(
                        "El empleado no está afiliado al fondo"));

        // Historial de aportes (del más reciente al más antiguo)
        var aportes = aporteRepository
                .findByAfiliacionIdAfiliacionOrderByIdAporteDesc(afiliacion.getIdAfiliacion());

        // Préstamos vigentes: los que faltan por pagar (todo lo que no sea 'pagado')
        List<Prestamo> vigentes = prestamoRepository
                .findByEmpleadoIdEmpleadoOrderByIdPrestamoDesc(idEmpleado)
                .stream()
                .filter(p -> !"pagado".equals(p.getEstado()))
                .toList();

        BigDecimal cuotasVigentes = vigentes.stream()
                .map(Prestamo::getCuotaMensual)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> cuenta = new LinkedHashMap<>();
        cuenta.put("empleado", empleado);
        cuenta.put("afiliacion", afiliacion);
        cuenta.put("saldoAhorro", afiliacion.getSaldoAhorro());
        cuenta.put("aporteMensual", afiliacion.getAporteMensual());
        cuenta.put("totalAportes", aportes.stream()
                .map(a -> a.getMonto())
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        cuenta.put("aportes", aportes);
        cuenta.put("prestamosVigentes", vigentes);
        cuenta.put("cuotaMensualTotal", cuotasVigentes);
        return cuenta;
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
