package co.sena.fem.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Firma digital con OTP por WhatsApp. Relacion polimorfica:
 *   doc_tipo = 'prestamo'            -> referencia_id = id_prestamo
 *   doc_tipo = 'actualizacion_datos' -> referencia_id = id_actualizacion
 *
 * Reglas:
 *   - Codigo de 6 digitos, un solo uso, vigencia de 10 minutos.
 *   - Maximo 3 intentos fallidos: a la 3a se genera y reenvia otro codigo.
 *   - Un prestamo queda 'aprobado' solo con firma del empleado Y del gerente.
 */
@Entity
@Table(name = "firma")
public class Firma {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idFirma;

    @Column(name = "doc_tipo", nullable = false, length = 20)
    private String docTipo;             // prestamo / actualizacion_datos

    @Column(name = "referencia_id", nullable = false)
    private Integer referenciaId;       // id del prestamo o de la solicitud

    @Column(nullable = false, length = 15)
    private String firmante;            // empleado / gerente

    @Column(name = "codigo_otp", nullable = false, length = 6)
    private String codigoOtp;

    @Column(name = "enviado_el", nullable = false)
    private LocalDateTime enviadoEl;

    @Column(name = "firmado_el")
    private LocalDateTime firmadoEl;

    @Column(nullable = false, length = 12)
    private String estado = "pendiente";   // pendiente / firmado / vencido

    @Column(nullable = false)
    private Integer intentos = 0;

    public Integer getIdFirma() {
        return idFirma;
    }

    public void setIdFirma(Integer idFirma) {
        this.idFirma = idFirma;
    }

    public String getDocTipo() {
        return docTipo;
    }

    public void setDocTipo(String docTipo) {
        this.docTipo = docTipo;
    }

    public Integer getReferenciaId() {
        return referenciaId;
    }

    public void setReferenciaId(Integer referenciaId) {
        this.referenciaId = referenciaId;
    }

    public String getFirmante() {
        return firmante;
    }

    public void setFirmante(String firmante) {
        this.firmante = firmante;
    }

    public String getCodigoOtp() {
        return codigoOtp;
    }

    public void setCodigoOtp(String codigoOtp) {
        this.codigoOtp = codigoOtp;
    }

    public LocalDateTime getEnviadoEl() {
        return enviadoEl;
    }

    public void setEnviadoEl(LocalDateTime enviadoEl) {
        this.enviadoEl = enviadoEl;
    }

    public LocalDateTime getFirmadoEl() {
        return firmadoEl;
    }

    public void setFirmadoEl(LocalDateTime firmadoEl) {
        this.firmadoEl = firmadoEl;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public Integer getIntentos() {
        return intentos;
    }

    public void setIntentos(Integer intentos) {
        this.intentos = intentos;
    }
}
