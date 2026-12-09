package co.sena.fem.service;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Prueba unitaria de la RN-03 (amortización francesa).
 * Es una prueba PURA: no arranca Spring ni toca la base de datos.
 *
 * Los valores esperados salen del script sql/script-creacion.sql
 * (préstamo 1: Libre 10.000.000 a 36 meses con tasa 1.8%).
 */
class AmortizacionServiceTest {

    private final AmortizacionService service = new AmortizacionService();

    @Test
    void cuota_prestamoLibre_10millones_36meses() {
        // RN-03: cuota = monto * i / (1 - (1+i)^-n)
        BigDecimal cuota = service.calcularCuota(
                new BigDecimal("10000000"), new BigDecimal("1.8"), 36);

        assertEquals(new BigDecimal("379838.32"), cuota);
    }

    @Test
    void cuota_prestamoEducativo_5millones_24meses() {
        BigDecimal cuota = service.calcularCuota(
                new BigDecimal("5000000"), new BigDecimal("0.9"), 24);

        assertEquals(new BigDecimal("232575.19"), cuota);
    }

    @Test
    void plan_de_pagos_termina_en_cero() {
        // RF-11: el saldo final de la última cuota debe ser 0 exacto
        List<AmortizacionService.Cuota> plan =
                service.generarPlan(new BigDecimal("10000000"), new BigDecimal("1.8"), 36);

        assertEquals(36, plan.size(), "Debe haber una fila por mes");
        assertEquals(0, plan.get(35).getSaldoFinal().compareTo(BigDecimal.ZERO),
                "La última cuota debe dejar saldo en 0");
    }

    @Test
    void plan_saldos_consistentes() {
        // Cada saldo_final = saldo_inicial - abono, y el siguiente saldo_inicial
        // debe ser igual al saldo_final anterior
        List<AmortizacionService.Cuota> plan =
                service.generarPlan(new BigDecimal("25000000"), new BigDecimal("1.2"), 48);

        for (int k = 0; k < plan.size(); k++) {
            AmortizacionService.Cuota c = plan.get(k);
            BigDecimal esperado = c.getSaldoInicial().subtract(c.getAbono());
            assertEquals(0, esperado.compareTo(c.getSaldoFinal()),
                    "Cuota " + c.numero + ": saldo_inicial - abono debe ser saldo_final");

            if (k > 0) {
                assertEquals(0, plan.get(k - 1).getSaldoFinal().compareTo(c.getSaldoInicial()),
                        "Cuota " + c.numero + ": el saldo inicial debe continuar el anterior");
            }
        }
    }

    @Test
    void plan_sin_interes_divide_el_monto() {
        // Tasa 0: cuota simple = monto / plazo
        BigDecimal cuota = service.calcularCuota(
                new BigDecimal("120000"), new BigDecimal("0"), 12);

        assertEquals(new BigDecimal("10000.00"), cuota);
    }

    @Test
    void valida_monto_y_plazo() {
        assertThrows(RuntimeException.class, () ->
                service.calcularCuota(BigDecimal.ZERO, new BigDecimal("1.8"), 36));
        assertThrows(RuntimeException.class, () ->
                service.calcularCuota(new BigDecimal("1000000"), new BigDecimal("1.8"), 0));
        assertThrows(RuntimeException.class, () ->
                service.calcularCuota(new BigDecimal("1000000"), new BigDecimal("-1"), 36));
    }
}
