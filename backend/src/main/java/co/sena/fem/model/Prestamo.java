package co.sena.fem.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * RF-09 a RF-12: Préstamo de un afiliado al fondo.
 * RN-02: solo empleados activos y afiliados.
 * RN-04: monto y plazo no superan el tipo de préstamo.
 * RN-05: capacidad de endeudamiento ≤ 50% del salario.
 * RN-08: queda APROBADO solo con las DOS firmas.
 * RN-10: los préstamos NO se eliminan (historial).
 *
 * estado: solicitado → aprobado → en_pago → pagado
 */
@Entity
@Table(name = "prestamo")
public class Prestamo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idPrestamo;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_empleado", nullable = false)
    private Empleado empleado;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_tipo", nullable = false)
    private TipoPrestamo tipo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monto;

    @Column(name = "plazo_meses", nullable = false)
    private Integer plazoMeses;

    // Tasa copiada del tipo al momento de solicitar (si luego cambia el
    // parámetro, el préstamo conserva su tasa original)
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal tasa;

    @Column(name = "cuota_mensual", nullable = false, precision = 12, scale = 2)
    private BigDecimal cuotaMensual;

    // RF-12: libranza → descuento por nómina (default TRUE)
    @Column(name = "descuenta_nomina", nullable = false)
    private Boolean descuentaNomina = true;

    @Column(nullable = false, length = 15)
    private String estado = "solicitado";   // solicitado/aprobado/en_pago/pagado

    @Column(name = "fecha_solicitud", nullable = false)
    private LocalDate fechaSolicitud;

    public Integer getIdPrestamo() {
        return idPrestamo;
    }

    public void setIdPrestamo(Integer idPrestamo) {
        this.idPrestamo = idPrestamo;
    }

    public Empleado getEmpleado() {
        return empleado;
    }

    public void setEmpleado(Empleado empleado) {
        this.empleado = empleado;
    }

    public TipoPrestamo getTipo() {
        return tipo;
    }

    public void setTipo(TipoPrestamo tipo) {
        this.tipo = tipo;
    }

    public BigDecimal getMonto() {
        return monto;
    }

    public void setMonto(BigDecimal monto) {
        this.monto = monto;
    }

    public Integer getPlazoMeses() {
        return plazoMeses;
    }

    public void setPlazoMeses(Integer plazoMeses) {
        this.plazoMeses = plazoMeses;
    }

    public BigDecimal getTasa() {
        return tasa;
    }

    public void setTasa(BigDecimal tasa) {
        this.tasa = tasa;
    }

    public BigDecimal getCuotaMensual() {
        return cuotaMensual;
    }

    public void setCuotaMensual(BigDecimal cuotaMensual) {
        this.cuotaMensual = cuotaMensual;
    }

    public Boolean getDescuentaNomina() {
        return descuentaNomina;
    }

    public void setDescuentaNomina(Boolean descuentaNomina) {
        this.descuentaNomina = descuentaNomina;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public LocalDate getFechaSolicitud() {
        return fechaSolicitud;
    }

    public void setFechaSolicitud(LocalDate fechaSolicitud) {
        this.fechaSolicitud = fechaSolicitud;
    }
}
