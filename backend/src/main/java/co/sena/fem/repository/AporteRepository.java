package co.sena.fem.repository;

import co.sena.fem.model.Aporte;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AporteRepository extends JpaRepository<Aporte, Integer> {

    // Historial de aportes de un afiliado (estado de cuenta RF-07)
    List<Aporte> findByAfiliacionIdAfiliacionOrderByIdAporteDesc(Integer idAfiliacion);

    // RF-06: un solo aporte por afiliación y período (respeta UNIQUE(id_afiliacion, periodo))
    boolean existsByAfiliacionIdAfiliacionAndPeriodo(Integer idAfiliacion, String periodo);

    // Aportes de un período (RF-06 / RF-07)
    List<Aporte> findByPeriodoOrderByAfiliacionIdAfiliacion(String periodo);
}
