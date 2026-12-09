package co.sena.fem.controller;

import co.sena.fem.service.FirmaService;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

/**
 * Firma digital con OTP por WhatsApp.
 *
 * Para un prestamo se necesitan DOS firmas (empleado y gerente):
 *   POST /api/prestamos/1/firmas        -> genera y envia el OTP
 *   POST /api/prestamos/1/firmar        -> verifica el OTP
 *   GET  /api/prestamos/1/firmas        -> quien ha firmado y quien falta
 */
@RestController
public class FirmaController {

    private final FirmaService service;

    public FirmaController(FirmaService service) {
        this.service = service;
    }

    // ── Firmas de un préstamo ──

    @PostMapping("/api/prestamos/{id}/firmas")
    public Map<String, Object> solicitarFirma(@PathVariable Integer id,
                                              @RequestBody Map<String, String> cuerpo) {

        String firmante = cuerpo.getOrDefault("firmante", "empleado");
        String telefono = cuerpo.get("telefono");   // opcional: si no llega, resuelve el service

        var firma = service.generarFirmaPrestamo(id, firmante, telefono);

        return Map.of(
                "idFirma", firma.getIdFirma(),
                "firmante", firmante,
                "estado", firma.getEstado(),
                "enviadoEl", firma.getEnviadoEl().toString(),
                "mensaje", "Codigo enviado por WhatsApp");
    }

    @PostMapping("/api/prestamos/{id}/firmar")
    public Map<String, Object> firmar(@PathVariable Integer id,
                                      @RequestBody Map<String, String> cuerpo) {

        String firmante = cuerpo.getOrDefault("firmante", "empleado");
        String codigo = cuerpo.get("codigo");

        if (codigo == null || codigo.isBlank()) {
            throw new RuntimeException("Debe digitar el codigo de verificacion");
        }

        var firma = service.firmarPrestamo(id, firmante, codigo);

        return Map.of(
                "firmado", true,
                "firmante", firmante,
                "firmadoEl", firma.getFirmadoEl().toString(),
                "firmas", service.estadoFirmas(id));
    }

    @GetMapping("/api/prestamos/{id}/firmas")
    public Map<String, Object> estadoFirmas(@PathVariable Integer id) {
        return service.estadoFirmas(id);
    }
}
