package co.sena.fem.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class AmortizacionService {

    public static class Cuota {

        public int numero;
        public BigDecimal saldoInicial;
        public BigDecimal interes;
        public BigDecimal abono;
        public BigDecimal cuota;
        public BigDecimal saldoFinal;

        public Cuota(int numero, BigDecimal saldoInicial, BigDecimal interes,
                BigDecimal abono, BigDecimal cuota, BigDecimal saldoFinal) {
            this.numero = numero;
            this.saldoInicial = saldoInicial;
            this.interes = interes;
            this.abono = abono;
            this.cuota = cuota;
            this.saldoFinal = saldoFinal;
        }

        public int getNumero() {
            return numero;
        }

        public BigDecimal getSaldoInicial() {
            return saldoInicial;
        }

        public BigDecimal getInteres() {
            return interes;
        }

        public BigDecimal getAbono() {
            return abono;
        }

        public BigDecimal getCuota() {
            return cuota;
        }

        public BigDecimal getSaldoFinal() {
            return saldoFinal;
        }
    }

    public BigDecimal calcularCuota(BigDecimal monto, BigDecimal tasaPorcentaje, int plazoMeses) {

        if (monto == null || monto.signum() <= 0) {
            throw new RuntimeException("El monto debe ser mayor a cero");
        }
        if (plazoMeses <= 0) {
            throw new RuntimeException("El plazo debe ser mayor a cero meses");
        }
        if (tasaPorcentaje == null || tasaPorcentaje.signum() < 0) {
            throw new RuntimeException("La tasa no puede ser negativa");
        }

        BigDecimal i = tasaPorcentaje.divide(new BigDecimal("100"), 10, RoundingMode.HALF_UP);

        if (i.signum() == 0) {

            return monto.divide(new BigDecimal(plazoMeses), 2, RoundingMode.HALF_UP);
        }

        BigDecimal uno = BigDecimal.ONE;
        BigDecimal base = uno.add(i);
        BigDecimal elevado = BigDecimal.valueOf(Math.pow(base.doubleValue(), -plazoMeses));
        BigDecimal denominador = uno.subtract(elevado);
        BigDecimal numerador = monto.multiply(i);

        return numerador.divide(denominador, 2, RoundingMode.HALF_UP);
    }

    public List<Cuota> generarPlan(BigDecimal monto, BigDecimal tasaPorcentaje, int plazoMeses) {

        BigDecimal cuota = calcularCuota(monto, tasaPorcentaje, plazoMeses);
        BigDecimal i = tasaPorcentaje.divide(new BigDecimal("100"), 10, RoundingMode.HALF_UP);

        List<Cuota> plan = new ArrayList<>();
        BigDecimal saldo = monto.setScale(2, RoundingMode.HALF_UP);

        for (int k = 1; k <= plazoMeses; k++) {

            BigDecimal saldoInicial = saldo;
            BigDecimal interes = saldoInicial.multiply(i).setScale(2, RoundingMode.HALF_UP);
            BigDecimal abono;
            BigDecimal cuotaK;
            BigDecimal saldoFinal;

            if (k == plazoMeses) {

                abono = saldoInicial;
                cuotaK = abono.add(interes);
                saldoFinal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            } else {
                cuotaK = cuota;
                abono = cuotaK.subtract(interes);
                saldoFinal = saldoInicial.subtract(abono);
            }

            plan.add(new Cuota(k, saldoInicial, interes, abono, cuotaK, saldoFinal));
            saldo = saldoFinal;
        }

        return plan;
    }
}
