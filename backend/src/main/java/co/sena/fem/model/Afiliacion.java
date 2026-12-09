package co.sena.fem.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * RF-05: Afiliación de un empleado al fondo.
 * UNIQUE(id_empleado): un empleado solo puede estar afiliado UNA vez.
 * saldo_ahorro se actualiza con cada aporte (RF-06).
 */
@Entity
@Table(name = "afiliacion")
public class Afiliacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idAfiliacion;

    // UNIQUE: un empleado = una afiliación (la restricción vive en la BD y en el service)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_empleado", nullable = false, unique = true)
    private Empleado empleado;

    @Column(name = "fecha_afiliacion", nullable = false)
    private LocalDate fechaAfiliacion;

    @Column(name = "aporte_mensual", nullable = false, precision = 12, scale = 2)
    private BigDecimal aporteMensual;

    // Se incrementa con cada aporte registrado (RF-06)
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
