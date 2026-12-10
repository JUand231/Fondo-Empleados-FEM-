package co.sena.fem.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Descuento generado en la nomina de un periodo.
 *
 * Dos tipos de fila:
 *   tipo='aporte' -> descuento del aporte al fondo (id_prestamo = NULL)
 *   tipo='cuota'  -> descuento de la cuota de un prestamo aprobado
 *
 * Reglas:
 *   - Solo se descuentan prestamos APROBADOS (con las dos firmas).
 *   - Nunca se eliminan: son el historial del fondo.
 */
@Entity
@Table(name = "descuento_nomina")
public class DescuentoNomina {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idDescuento;

    // Periodo en formato 'AAAA-MM' (ej. '2026-11')
    @Column(nullable = false, length = 7)
    private String periodo;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_empleado", nullable = false)
    private Empleado empleado;

    // aporte / cuota
    @Column(nullable = false, length = 10)
    private String tipo;

    // NULL cuando tipo='aporte' (el aporte no apunta a ningun prestamo)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_prestamo")
    private Prestamo prestamo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monto;

    @Column(name = "generado_el", nullable = false)
    private LocalDateTime generadoEl = LocalDateTime.now();

    public Integer getIdDescuento() {
        return idDescuento;
    }

    public void setIdDescuento(Integer idDescuento) {
        this.idDescuento = idDescuento;
    }

    public String getPeriodo() {
        return periodo;
    }

    public void setPeriodo(String periodo) {
        this.periodo = periodo;
    }

    public Empleado getEmpleado() {
        return empleado;
    }

    public void setEmpleado(Empleado empleado) {
        this.empleado = empleado;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public Prestamo getPrestamo() {
        return prestamo;
    }

    public void setPrestamo(Prestamo prestamo) {
        this.prestamo = prestamo;
    }

    public BigDecimal getMonto() {
        return monto;
    }

    public void setMonto(BigDecimal monto) {
        this.monto = monto;
    }

    public LocalDateTime getGeneradoEl() {
        return generadoEl;
    }

    public void setGeneradoEl(LocalDateTime generadoEl) {
        this.generadoEl = generadoEl;
    }
}
