package co.sena.fem.repository;

import co.sena.fem.model.Firma;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FirmaRepository extends JpaRepository<Firma, Integer> {

    // Ultima firma pendiente de un documento para un firmante
    // (el OTP mas reciente sigue vigente)
    Optional<Firma> findTopByDocTipoAndReferenciaIdAndFirmanteAndEstadoOrderByIdFirmaDesc(
            String docTipo, Integer referenciaId, String firmante, String estado);

    // Historial de firmas de un documento (para verificar RN-08:
    // prestamo aprobado = firma del empleado Y del gerente)
    List<Firma> findByDocTipoAndReferenciaIdOrderByIdFirmaAsc(String docTipo, Integer referenciaId);

    // Todas las firmas de un documento (cualquier estado)
    List<Firma> findByDocTipoAndReferenciaId(String docTipo, Integer referenciaId);
}
