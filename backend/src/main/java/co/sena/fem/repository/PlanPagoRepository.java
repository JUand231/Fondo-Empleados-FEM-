package co.sena.fem.repository;

import co.sena.fem.model.PlanPago;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanPagoRepository extends JpaRepository<PlanPago, Integer> {

    // RF-11: tabla de amortización de un préstamo, ordenada por número de cuota
    List<PlanPago> findByPrestamoIdPrestamoOrderByNumero(Integer idPrestamo);
}
