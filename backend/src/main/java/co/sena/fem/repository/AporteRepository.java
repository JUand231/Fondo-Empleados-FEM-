package co.sena.fem.repository;

import co.sena.fem.model.Aporte;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AporteRepository extends JpaRepository<Aporte, Integer> {

    List<Aporte> findByAfiliacionIdAfiliacionOrderByIdAporteDesc(Integer idAfiliacion);

    boolean existsByAfiliacionIdAfiliacionAndPeriodo(Integer idAfiliacion, String periodo);

    List<Aporte> findByPeriodoOrderByAfiliacionIdAfiliacion(String periodo);
}
