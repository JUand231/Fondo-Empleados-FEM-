package co.sena.fem.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * RF-08: Parametrización de los 4 tipos de préstamo
 * (Vehiculo, Libre, Educativo, Libranza) con su monto máximo,
 * plazo máximo y tasa de interés mensual.
 */
@Entity
@Table(name = "tipo_prestamo")
public class TipoPrestamo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idTipo;

    @Column(nullable = false, unique = true, length = 30)
    private String nombre;

    @Column(name = "monto_max", nullable = false, precision = 12, scale = 2)
    private BigDecimal montoMax;

    @Column(name = "plazo_max", nullable = false)
    private Integer plazoMax;

    // Tasa mensual en % (ej. 1.20 = 1.2% mensual) — se usa en la RN-03/RN-04
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal tasa;

    public Integer getIdTipo() {
        return idTipo;
    }

    public void setIdTipo(Integer idTipo) {
        this.idTipo = idTipo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public BigDecimal getMontoMax() {
        return montoMax;
    }

    public void setMontoMax(BigDecimal montoMax) {
        this.montoMax = montoMax;
    }

    public Integer getPlazoMax() {
        return plazoMax;
    }

    public void setPlazoMax(Integer plazoMax) {
        this.plazoMax = plazoMax;
    }

    public BigDecimal getTasa() {
        return tasa;
    }

    public void setTasa(BigDecimal tasa) {
        this.tasa = tasa;
    }
}
