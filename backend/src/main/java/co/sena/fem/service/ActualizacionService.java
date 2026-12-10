package co.sena.fem.service;

import co.sena.fem.model.Empleado;
import co.sena.fem.model.SolicitudActualizacion;
import co.sena.fem.repository.EmpleadoRepository;
import co.sena.fem.repository.SolicitudActualizacionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Actualizacion de datos personales del empleado con firma digital.
 *
 * Flujo:
 *   1. El empleado pide cambiar datos -> se guarda en 'datos_nuevos' (JSON)
 *      con estado 'pendiente' (NADA se toca en la tabla empleado).
 *   2. Se envia un OTP por WhatsApp al celular del empleado.
 *   3. Solo cuando el OTP es valido, el estado pasa a 'aplicada' y los
 *      campos se copian sobre la tabla empleado.
 */
@Service
public class ActualizacionService {

    private final SolicitudActualizacionRepository repository;
    private final EmpleadoRepository empleadoRepository;
    private final FirmaService firmaService;
    private final JsonMapper objectMapper;

    public ActualizacionService(SolicitudActualizacionRepository repository,
                                EmpleadoRepository empleadoRepository,
                                FirmaService firmaService) {
        this.repository = repository;
        this.empleadoRepository = empleadoRepository;
        this.firmaService = firmaService;
        this.objectMapper = new JsonMapper();
    }

    public List<SolicitudActualizacion> listarPorEmpleado(Integer idEmpleado) {
        return repository.findByEmpleadoIdEmpleadoOrderByIdActualizacionDesc(idEmpleado);
    }

    public List<SolicitudActualizacion> listarPorEstado(String estado) {
        return repository.findByEstadoOrderByIdActualizacionDesc(estado);
    }

    public SolicitudActualizacion obtenerPorId(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Solicitud no encontrada: " + id));
    }

    /**
     * Resultado del paso 1: la solicitud guardada + el OTP generado.
     * El codigo solo se expone para que el modo SIMULADO pueda mostrarlo
     * en pantalla (en modo real viaja unicamente por WhatsApp).
     */
    public record SolicitudConOtp(SolicitudActualizacion solicitud, String codigoOtp) {}

    /**
     * Crea la solicitud con los cambios propuestos (NADA se aplica aun)
     * y envia el OTP por WhatsApp al empleado.
     */
    @Transactional
    public SolicitudConOtp solicitar(Integer idEmpleado, String datosNuevosJson) {

        Empleado empleado = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        if (datosNuevosJson == null || datosNuevosJson.isBlank()) {
            throw new RuntimeException("Debe indicar los datos a actualizar");
        }

        // Validar que el JSON sea un objeto con campos conocidos
        JsonNode cambios = parsear(datosNuevosJson);
        if (cambios == null || cambios.isEmpty()) {
            throw new RuntimeException("Los datos a actualizar estan vacios");
        }
        validarCampos(cambios);

        SolicitudActualizacion solicitud = new SolicitudActualizacion();
        solicitud.setEmpleado(empleado);
        solicitud.setDatosNuevos(datosNuevosJson);
        solicitud.setEstado("pendiente");
        solicitud.setCreadoEl(LocalDateTime.now());
        SolicitudActualizacion guardada = repository.save(solicitud);

        // OTP por WhatsApp al celular del empleado (RN-06: 6 digitos, 10 min)
        var otp = firmaService.generarYEnviar("actualizacion_datos",
                guardada.getIdActualizacion(), "empleado",
                empleado.getCelular(),
                "la actualizacion de sus datos personales");

        return new SolicitudConOtp(guardada, otp.getCodigoOtp());
    }

    /**
     * Verifica el OTP y, si es valido, APLICA los cambios sobre el empleado.
     */
    @Transactional
    public SolicitudActualizacion aplicar(Integer idActualizacion, String codigo) {

        SolicitudActualizacion solicitud = obtenerPorId(idActualizacion);

        if (!"pendiente".equals(solicitud.getEstado())) {
            throw new RuntimeException("La solicitud ya fue procesada (estado: "
                    + solicitud.getEstado() + ")");
        }

        // Verifica OTP (RN-06/RN-11) — solo aqui se firma
        firmaService.verificar("actualizacion_datos", idActualizacion, "empleado", codigo);

        // Copiar los campos nuevos sobre la tabla empleado
        Empleado empleado = solicitud.getEmpleado();
        JsonNode cambios = parsear(solicitud.getDatosNuevos());
        aplicarCambios(empleado, cambios);
        empleadoRepository.save(empleado);

        solicitud.setEstado("aplicada");
        solicitud.setAplicadoEl(LocalDateTime.now());
        return repository.save(solicitud);
    }

    /**
     * Rechazar una solicitud sin aplicar nada (por ejemplo, si el
     * empleado se equivoco y no quiere continuar).
     */
    public SolicitudActualizacion rechazar(Integer idActualizacion) {
        SolicitudActualizacion solicitud = obtenerPorId(idActualizacion);
        if (!"pendiente".equals(solicitud.getEstado())) {
            throw new RuntimeException("Solo se pueden rechazar solicitudes pendientes");
        }
        solicitud.setEstado("rechazada");
        return repository.save(solicitud);
    }

    // ───────────────────── AUXILIARES ─────────────────────

    private JsonNode parsear(String json) {
        try {
            JsonNode nodo = objectMapper.readTree(json);
            return nodo.isObject() ? nodo : null;
        } catch (Exception ex) {
            throw new RuntimeException("El JSON de datos nuevos es invalido: " + ex.getMessage());
        }
    }

    /** Solo se permiten campos editables por el empleado. */
    private void validarCampos(JsonNode cambios) {
        List<String> permitidos = List.of("celular", "correo", "direccion");
        List<String> invalidos = new java.util.ArrayList<>();
        for (String campo : cambios.propertyNames()) {
            if (!permitidos.contains(campo)) {
                invalidos.add(campo);
            }
        }
        if (!invalidos.isEmpty()) {
            throw new RuntimeException("Campos no permitidos para autoactualizacion: "
                    + invalidos + ". Permitidos: " + permitidos);
        }
    }

    /** Copia cada campo del JSON sobre el empleado (solo los permitidos). */
    private void aplicarCambios(Empleado empleado, JsonNode cambios) {
        if (cambios.has("celular")) {
            empleado.setCelular(cambios.get("celular").asText());
        }
        if (cambios.has("correo")) {
            empleado.setCorreo(cambios.get("correo").asText());
        }
        if (cambios.has("direccion")) {
            empleado.setDireccion(cambios.get("direccion").asText());
        }
    }
}
