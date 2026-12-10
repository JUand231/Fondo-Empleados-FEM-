package co.sena.fem.controller;

import co.sena.fem.model.PlanPago;
import co.sena.fem.model.Prestamo;
import co.sena.fem.service.PdfService;
import co.sena.fem.service.PrestamoService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/prestamos")
public class PrestamoController {

    private final PrestamoService service;
    private final PdfService pdfService;

    public PrestamoController(PrestamoService service, PdfService pdfService) {
        this.service = service;
        this.pdfService = pdfService;
    }

    @GetMapping
    public List<Prestamo> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public Prestamo obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    @GetMapping("/{id}/plan")
    public List<PlanPago> planDePagos(@PathVariable Integer id) {
        return service.obtenerPlanDePagos(id);
    }

    /**
     * RF-12: marcar/desmarcar el descuento por nomina (libranza).
     * PATCH /api/prestamos/1/descuento-nomina  {"descuentaNomina": true}
     */
    @PatchMapping("/{id}/descuento-nomina")
    public Prestamo cambiarDescuentoNomina(@PathVariable Integer id,
                                           @RequestBody Map<String, Boolean> cuerpo) {
        boolean descuenta = Boolean.TRUE.equals(cuerpo.get("descuentaNomina"));
        return service.cambiarDescuentoNomina(id, descuenta);
    }

    /**
     * Pagaré en PDF descargable:
     * GET /api/prestamos/1/pagare
     *
     * El header Content-Disposition hace que el navegador abra el dialogo
     * de "Guardar como" en vez de mostrar el contenido en pantalla.
     */
    @GetMapping("/{id}/pagare")
    public ResponseEntity<byte[]> pagare(@PathVariable Integer id) {
        byte[] pdf = pdfService.generarPagare(id);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=pagare-prestamo-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/simular")
    public Map<String, Object> simular(
            @RequestParam(name = "empleado", required = false) Integer empleado,
            @RequestParam(name = "tipo", required = false) Integer tipo,
            @RequestParam(name = "monto", required = false) BigDecimal monto,
            @RequestParam(name = "plazo", required = false) Integer plazo) {
        return service.simular(empleado, tipo, monto, plazo);
    }

    @PostMapping
    public Prestamo solicitar(@RequestBody Prestamo prestamo) {
        return service.solicitar(prestamo);
    }
}
