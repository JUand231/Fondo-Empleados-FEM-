package co.sena.fem.repository;

import co.sena.fem.model.DescuentoNomina;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DescuentoNominaRepository extends JpaRepository<DescuentoNomina, Integer> {

    // Idempotencia: un periodo NO se genera dos veces
    boolean existsByPeriodo(String periodo);

    // Los descuentos de un periodo, para el reporte (RF-22)
    List<DescuentoNomina> findByPeriodoOrderByIdDescuento(String periodo);

    // RF-22: total recaudado en un periodo (aportes + cuotas)
    @Query("SELECT COALESCE(SUM(d.monto), 0) FROM DescuentoNomina d WHERE d.periodo = :periodo")
    BigDecimal totalDelPeriodo(@Param("periodo") String periodo);

    // Sin DELETE: los descuentos son historial (no existe deleteBy...)
}
