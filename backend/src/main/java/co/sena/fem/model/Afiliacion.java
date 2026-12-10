package co.sena.fem.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "afiliacion")
public class Afiliacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idAfiliacion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_empleado", nullable = false, unique = true)
    private Empleado empleado;

    @Column(name = "fecha_afiliacion", nullable = false)
    private LocalDate fechaAfiliacion;

    @Column(name = "aporte_mensual", nullable = false, precision = 12, scale = 2)
    private BigDecimal aporteMensual;

    @Column(name = "saldo_ahorro", nullable = false, precision = 12, scale = 2)
    private BigDecimal saldoAhorro = BigDecimal.ZERO;

    private Boolean activo = true;

    public Integer getIdAfiliacion() {
        return idAfiliacion;
    }

    public void setIdAfiliacion(Integer idAfiliacion) {
        this.idAfiliacion = idAfiliacion;
    }

    public Empleado getEmpleado() {
        return empleado;
    }

    public void setEmpleado(Empleado empleado) {
        this.empleado = empleado;
    }

    public LocalDate getFechaAfiliacion() {
        return fechaAfiliacion;
    }

    public void setFechaAfiliacion(LocalDate fechaAfiliacion) {
        this.fechaAfiliacion = fechaAfiliacion;
    }

    public BigDecimal getAporteMensual() {
        return aporteMensual;
    }

    public void setAporteMensual(BigDecimal aporteMensual) {
        this.aporteMensual = aporteMensual;
    }

    public BigDecimal getSaldoAhorro() {
        return saldoAhorro;
    }

    public void setSaldoAhorro(BigDecimal saldoAhorro) {
        this.saldoAhorro = saldoAhorro;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }
}
