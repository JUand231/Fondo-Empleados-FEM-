package co.sena.fem.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Solicitud de actualizacion de datos personales del empleado.
 * Los cambios NO se aplican de una vez: quedan guardados en datos_nuevos
 * (JSON) y solo se copian sobre la tabla empleado cuando el empleado
 * firma con el OTP valido.
 *
 * estados: pendiente -> firmada -> aplicada  (o rechazada)
 */
@Entity
@Table(name = "solicitud_actualizacion")
public class SolicitudActualizacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idActualizacion;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_empleado", nullable = false)
    private Empleado empleado;

    // JSON con los campos modificados: {"correo":"...","direccion":"...","celular":"..."}
    @Column(name = "datos_nuevos", nullable = false, columnDefinition = "TEXT")
    private String datosNuevos;

    @Column(nullable = false, length = 12)
    private String estado = "pendiente";   // pendiente / firmada / aplicada / rechazada

    @Column(name = "creado_el", nullable = false)
    private LocalDateTime creadoEl = LocalDateTime.now();

    @Column(name = "aplicado_el")
    private LocalDateTime aplicadoEl;

    public Integer getIdActualizacion() {
        return idActualizacion;
    }

    public void setIdActualizacion(Integer idActualizacion) {
        this.idActualizacion = idActualizacion;
    }

    public Empleado getEmpleado() {
        return empleado;
    }

    public void setEmpleado(Empleado empleado) {
        this.empleado = empleado;
    }

    public String getDatosNuevos() {
        return datosNuevos;
    }

    public void setDatosNuevos(String datosNuevos) {
        this.datosNuevos = datosNuevos;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public LocalDateTime getCreadoEl() {
        return creadoEl;
    }

    public void setCreadoEl(LocalDateTime creadoEl) {
        this.creadoEl = creadoEl;
    }

    public LocalDateTime getAplicadoEl() {
        return aplicadoEl;
    }

    public void setAplicadoEl(LocalDateTime aplicadoEl) {
        this.aplicadoEl = aplicadoEl;
    }
}
