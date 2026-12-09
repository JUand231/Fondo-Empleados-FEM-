package co.sena.fem.service;

import co.sena.fem.model.Aporte;
import co.sena.fem.model.Afiliacion;
import co.sena.fem.repository.AporteRepository;
import co.sena.fem.repository.AfiliacionRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AporteService {

    private final AporteRepository aporteRepository;
    private final AfiliacionRepository afiliacionRepository;

    public AporteService(AporteRepository aporteRepository, AfiliacionRepository afiliacionRepository) {
        this.aporteRepository = aporteRepository;
        this.afiliacionRepository = afiliacionRepository;
    }

    public List<Aporte> listarPorAfiliacion(Integer idAfiliacion) {
        return aporteRepository.findByAfiliacionIdAfiliacionOrderByIdAporteDesc(idAfiliacion);
    }

    public List<Aporte> listarPorPeriodo(String periodo) {
        return aporteRepository.findByPeriodoOrderByAfiliacionIdAfiliacion(periodo);
    }

    @Transactional
    public Aporte registrar(Aporte aporte) {

        if (aporte.getAfiliacion() == null || aporte.getAfiliacion().getIdAfiliacion() == null) {
            throw new RuntimeException("Debe seleccionar la afiliación del empleado");
        }

        Afiliacion afiliacion = afiliacionRepository.findById(aporte.getAfiliacion().getIdAfiliacion())
                .orElseThrow(() -> new RuntimeException("Afiliación no encontrada"));

        if (!Boolean.TRUE.equals(afiliacion.getActivo())) {
            throw new RuntimeException("La afiliación está inactiva; no se pueden registrar aportes");
        }

        if (aporte.getMonto() == null || aporte.getMonto().signum() <= 0) {
            throw new RuntimeException("El monto del aporte debe ser mayor a cero");
        }
        if (aporte.getPeriodo() == null || !aporte.getPeriodo().matches("\\d{4}-\\d{2}")) {
            throw new RuntimeException("El período tiene el formato inválido (use AAAA-MM, ej. 2026-11)");
        }

        if (aporteRepository.existsByAfiliacionIdAfiliacionAndPeriodo(afiliacion.getIdAfiliacion(), aporte.getPeriodo())) {
            throw new RuntimeException("Ya existe un aporte registrado para el período " + aporte.getPeriodo());
        }

        aporte.setAfiliacion(afiliacion);
        aporte.setFechaRegistro(LocalDateTime.now());
        Aporte guardado = aporteRepository.save(aporte);

        afiliacion.setSaldoAhorro(afiliacion.getSaldoAhorro().add(aporte.getMonto()));
        afiliacionRepository.save(afiliacion);

        return guardado;
    }
}
