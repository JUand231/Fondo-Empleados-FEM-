package co.sena.fem.service;

import co.sena.fem.model.TipoPrestamo;
import co.sena.fem.repository.TipoPrestamoRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * RF-08: Parametrización de tipos de préstamo.
 * La RN-04 (monto/plazo no superan el tipo) se valida AQUÍ cuando en la
 * Sesión 3 exista PrestamoService — esta capa es la dueña de los parámetros.
 */
@Service
public class TipoPrestamoService {

    private final TipoPrestamoRepository repository;

    public TipoPrestamoService(TipoPrestamoRepository repository) {
        this.repository = repository;
    }

    public List<TipoPrestamo> listar() {
        return repository.findAllByOrderByNombreAsc();
    }

    public TipoPrestamo obtenerPorId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tipo de préstamo no encontrado: " + id));
    }

    public TipoPrestamo guardar(TipoPrestamo tipo) {

        // --- Validaciones de parámetros (RF-08) ---
        if (tipo.getNombre() == null || tipo.getNombre().isBlank()) {
            throw new RuntimeException("El nombre del tipo de préstamo es obligatorio");
        }
        if (tipo.getMontoMax() == null || tipo.getMontoMax().signum() <= 0) {
            throw new RuntimeException("El monto máximo debe ser mayor a cero");
        }
        if (tipo.getPlazoMax() == null || tipo.getPlazoMax() <= 0) {
            throw new RuntimeException("El plazo máximo debe ser mayor a cero");
        }
        if (tipo.getTasa() == null || tipo.getTasa().compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("La tasa no puede ser negativa");
        }

        // --- Nombre único (mismo patrón de esCreacion que en EmpleadoService) ---
        boolean esCreacion = (tipo.getIdTipo() == null);
        if (esCreacion) {
            if (repository.findByNombre(tipo.getNombre()).isPresent()) {
                throw new RuntimeException("Ya existe un tipo de préstamo con ese nombre: " + tipo.getNombre());
            }
        } else {
            TipoPrestamo original = obtenerPorId(tipo.getIdTipo());
            if (!original.getNombre().equals(tipo.getNombre())
                    && repository.findByNombre(tipo.getNombre()).isPresent()) {
                throw new RuntimeException("Ya existe otro tipo de préstamo con ese nombre");
            }
        }

        return repository.save(tipo);
    }
}
