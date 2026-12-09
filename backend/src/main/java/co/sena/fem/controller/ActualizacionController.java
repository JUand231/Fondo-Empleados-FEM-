package co.sena.fem.controller;

import co.sena.fem.model.SolicitudActualizacion;
import co.sena.fem.service.ActualizacionService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

/**
 * Actualizacion de datos personales del empleado.
 *
 *   POST /api/actualizaciones              -> propone cambios (NADA se aplica)
 *   POST /api/actualizaciones/1/aplicar    -> firma con OTP y APLICA los cambios
 *   POST /api/actualizaciones/1/rechazada  -> cancela sin aplicar
 */
@RestController
@RequestMapping("/api/actualizaciones")
public class ActualizacionController {

    private final ActualizacionService service;

    public ActualizacionController(ActualizacionService service) {
        this.service = service;
    }

    @GetMapping("/empleado/{idEmpleado}")
    public List<SolicitudActualizacion> listarPorEmpleado(@PathVariable Integer idEmpleado) {
        return service.listarPorEmpleado(idEmpleado);
    }

    @GetMapping
    public List<SolicitudActualizacion> listarPorEstado(
            @RequestParam(name = "estado", defaultValue = "pendiente") String estado) {
        return service.listarPorEstado(estado);
    }

    @GetMapping("/{id}")
    public SolicitudActualizacion obtenerPorId(@PathVariable Integer id) {
        return service.obtenerPorId(id);
    }

    /** Paso 1: proponer los cambios + envio del OTP por WhatsApp. */
    @PostMapping
    public SolicitudActualizacion solicitar(@RequestBody Map<String, Object> cuerpo) {
        Integer idEmpleado = Integer.valueOf(String.valueOf(cuerpo.get("idEmpleado")));
        String datosNuevos = String.valueOf(cuerpo.get("datosNuevos"));
        return service.solicitar(idEmpleado, datosNuevos);
    }

    /** Paso 2: verificar el OTP y aplicar los cambios sobre el empleado. */
    @PostMapping("/{id}/aplicar")
    public SolicitudActualizacion aplicar(@PathVariable Integer id,
                                          @RequestBody Map<String, String> cuerpo) {
        String codigo = cuerpo.get("codigo");
        if (codigo == null || codigo.isBlank()) {
            throw new RuntimeException("Debe digitar el codigo de verificacion");
        }
        return service.aplicar(id, codigo);
    }

    /** Cancelar sin aplicar nada. */
    @PostMapping("/{id}/rechazar")
    public SolicitudActualizacion rechazar(@PathVariable Integer id) {
        return service.rechazar(id);
    }
}
