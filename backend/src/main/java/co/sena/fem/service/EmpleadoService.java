package co.sena.fem.service;

import co.sena.fem.model.Empleado;
import co.sena.fem.repository.EmpleadoRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class EmpleadoService {

    private final EmpleadoRepository repository;

    public EmpleadoService(EmpleadoRepository repository) {
        this.repository = repository;
    }

    public List<Empleado> listarActivos() {
        return repository.findByActivoTrue();
    }

    /**
     * Listado completo de empleados: trae ACTIVOS e INACTIVOS.
     *
     * El frontend es quien filtra por estado (chip Todos/Activos/Inactivos);
     * si el backend solo devolviera los activos, un empleado inactivado
     * desaparecia de la vista y no se podria ver nunca mas.
     */
    public List<Empleado> buscar(String texto) {
        if (texto == null || texto.isBlank()) {
            return repository.findAll();
        }
        String limpio = texto.trim();

        return repository.findByDocumentoContainingOrApellidosContainingIgnoreCase(limpio, limpio);
    }

    public Empleado obtenerPorId(Integer id) {
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Empleado no encontrado: " + id));
    }

    public Empleado guardar(Empleado empleado) {

        boolean esCreacion = (empleado.getIdEmpleado() == null);

        if (esCreacion && repository.existsByDocumento(empleado.getDocumento())) {
            throw new RuntimeException("Ya existe un empleado con el documento: " + empleado.getDocumento());
        }

        if (!esCreacion) {
            Empleado original = obtenerPorId(empleado.getIdEmpleado());
            if (!original.getDocumento().equals(empleado.getDocumento()) && repository.existsByDocumento(empleado.getDocumento())) {
                throw new RuntimeException("Ya existe otro empleado con ese documento");
            }
        }

        if (esCreacion && repository.existsByCelular(empleado.getCelular())) {
            throw new RuntimeException("Ya existe un empleado con el celular: " + empleado.getCelular());
        }
        if (!esCreacion) {
            Empleado original = obtenerPorId(empleado.getIdEmpleado());
            if (!original.getCelular().equals(empleado.getCelular()) && repository.existsByCelular(empleado.getCelular())) {
                throw new RuntimeException("Ya existe otro empleado con ese celular");
            }
        }
        if (empleado.getDocumento() == null || empleado.getDocumento().isBlank()) {
            throw new RuntimeException("El documento es obligatorio");
        }
        if (empleado.getNombres() == null || empleado.getNombres().isBlank()) {
            throw new RuntimeException("Los nombres son obligatorios");
        }
        if (empleado.getFechaNacimiento() == null) {
            throw new RuntimeException("La fecha de nacimiento es obligatoria");
        }
        if (empleado.getSalario() == null || empleado.getSalario().signum() <= 0) {
            throw new RuntimeException("El salario debe ser mayor a cero");
        }

        // Longitudes: validamos ANTES de llegar a MySQL para que el mensaje
        // sea claro (si no, el error sale crudo del SQL)
        if (empleado.getCelular() == null || empleado.getCelular().isBlank()) {
            throw new RuntimeException("El celular es obligatorio");
        }
        validarLongitud("El documento", empleado.getDocumento(), 15);
        validarLongitud("El celular", empleado.getCelular(), 15);
        validarLongitud("El correo", empleado.getCorreo(), 80);
        validarLongitud("La dirección", empleado.getDireccion(), 120);
        validarLongitud("Los nombres", empleado.getNombres(), 60);
        validarLongitud("Los apellidos", empleado.getApellidos(), 60);

        if (empleado.getCargo() == null) {
            throw new RuntimeException("Debe seleccionar un cargo");
        }

        if (esCreacion) {
            empleado.setActivo(true);
        }

        return repository.save(empleado);
    }

    /** Evita el error crudo "Data too long" de MySQL. */
    private void validarLongitud(String campo, String valor, int maximo) {
        if (valor != null && valor.length() > maximo) {
            throw new RuntimeException(campo + " no puede superar " + maximo
                    + " caracteres (recibido: " + valor.length() + ")");
        }
    }

    public void eliminarLogicamente(Integer id) {
        Empleado empleado = obtenerPorId(id);
        empleado.setActivo(false);
        repository.save(empleado);
    }
}
