package co.sena.fem.service;

import co.sena.fem.model.Firma;
import co.sena.fem.model.Prestamo;
import co.sena.fem.model.SolicitudActualizacion;
import co.sena.fem.repository.FirmaRepository;
import co.sena.fem.repository.PrestamoRepository;
import co.sena.fem.repository.SolicitudActualizacionRepository;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Firma digital con OTP enviado por WhatsApp.
 *
 * Reglas que viven aqui:
 *   - Codigo de 6 digitos, UN SOLO USO y vigencia de 10 minutos.
 *   - Maximo 3 intentos fallidos: a la 3a falla se invalida el codigo y se
 *     genera y reenvia OTRO codigo nuevo por WhatsApp.
 *   - Un prestamo queda 'aprobado' solo con la firma del empleado Y del
 *     gerente (doble firma).
 *
 * Nota: el contador de intentos se persiste en una transaccion PROPIA
 * (REQUIRES_NEW). Si se guardara en la transaccion del llamador, el
 * RuntimeException que devolvemos la revocaria y el contador volveria a 0.
 */
@Service
public class FirmaService {

    // Minutos de vigencia del codigo
    private static final int MINUTOS_VIGENCIA = 10;
    // Intentos fallidos permitidos antes de reenviar otro codigo
    private static final int MAX_INTENTOS = 3;

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final FirmaRepository firmaRepository;
    private final PrestamoRepository prestamoRepository;
    private final SolicitudActualizacionRepository solicitudRepository;
    private final WhatsAppService whatsapp;
    private final TransactionTemplate txPropia;

    // Telefono del gerente: vive en application.properties
    @Value("${fem.gerente.telefono:}")
    private String telefonoGerente;

    public FirmaService(FirmaRepository firmaRepository,
                        PrestamoRepository prestamoRepository,
                        SolicitudActualizacionRepository solicitudRepository,
                        WhatsAppService whatsapp,
                        PlatformTransactionManager txManager) {
        this.firmaRepository = firmaRepository;
        this.prestamoRepository = prestamoRepository;
        this.solicitudRepository = solicitudRepository;
        this.whatsapp = whatsapp;
        // Transaccion independiente: se confirma sola aunque despues
        // el llamador haga rollback
        this.txPropia = new TransactionTemplate(txManager);
        this.txPropia.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    // ───────────────────── GENERAR Y ENVIAR OTP ─────────────────────

    /**
     * Genera un codigo de 6 digitos, lo guarda como firma 'pendiente'
     * y lo envia por WhatsApp al telefono indicado.
     *
     * @param docTipo      'prestamo' o 'actualizacion_datos'
     * @param referenciaId id del documento que se firma
     * @param firmante     'empleado' o 'gerente'
     * @param telefono     destino del WhatsApp (sin '+')
     * @param nombreDoc    descripcion legible para el mensaje
     */
    @Transactional
    public Firma generarYEnviar(String docTipo, Integer referenciaId, String firmante,
                                String telefono, String nombreDoc) {

        validarTelefono(telefono, firmante);

        // Si ya hay un codigo pendiente, se invalida antes de emitir otro
        Optional<Firma> pendiente = firmaRepository
                .findTopByDocTipoAndReferenciaIdAndFirmanteAndEstadoOrderByIdFirmaDesc(
                        docTipo, referenciaId, firmante, "pendiente");
        if (pendiente.isPresent()) {
            Firma antigua = pendiente.get();
            antigua.setEstado("vencido");
            firmaRepository.save(antigua);
        }

        Firma firma = crearPendiente(docTipo, referenciaId, firmante);
        whatsapp.enviar(telefono, mensajeOtp(firma.getCodigoOtp(), nombreDoc));
        return firma;
    }

    /**
     * Genera y envia el OTP para firmar un prestamo resolviendo SOLO aqui
     * a quien se le envia:
     *   - firmante 'empleado' -> celular del empleado (del prestamo)
     *   - firmante 'gerente'  -> telefono configurado en properties
     */
    @Transactional
    public Firma generarFirmaPrestamo(Integer idPrestamo, String firmante, String telefonoOpcional) {

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() -> new RuntimeException("Prestamo no encontrado"));

        String destino;
        if ("gerente".equals(firmante)) {
            destino = (telefonoOpcional != null && !telefonoOpcional.isBlank())
                    ? telefonoOpcional : telefonoGerente;
        } else {
            destino = (telefonoOpcional != null && !telefonoOpcional.isBlank())
                    ? telefonoOpcional : prestamo.getEmpleado().getCelular();
        }

        return generarYEnviar("prestamo", idPrestamo, firmante, destino,
                "el prestamo #" + idPrestamo + " (" + prestamo.getTipo().getNombre()
                        + " por $" + prestamo.getMonto() + ")");
    }

    // ───────────────────── VERIFICAR OTP ─────────────────────

    /**
     * Verifica el codigo digitado contra el OTP vigente.
     *
     * Devuelve la firma en estado 'firmado' si todo esta bien.
     * Lanza RuntimeException con el motivo si algo falla
     * (codigo invalido, vencido, ya usado o intentos agotados).
     */
    @Transactional
    public Firma verificar(String docTipo, Integer referenciaId, String firmante, String codigo) {

        Optional<Firma> pendiente = firmaRepository
                .findTopByDocTipoAndReferenciaIdAndFirmanteAndEstadoOrderByIdFirmaDesc(
                        docTipo, referenciaId, firmante, "pendiente");

        if (pendiente.isEmpty()) {
            throw new RuntimeException("No hay un codigo pendiente para este documento. Solicite uno nuevo.");
        }
        Firma firma = pendiente.get();

        // Vigencia de 10 minutos desde el envio
        if (firma.getEnviadoEl().plusMinutes(MINUTOS_VIGENCIA).isBefore(LocalDateTime.now())) {
            txPropia.executeWithoutResult(s -> {
                firma.setEstado("vencido");
                firmaRepository.saveAndFlush(firma);
            });
            throw new RuntimeException("El codigo vencio (vigencia de "
                    + MINUTOS_VIGENCIA + " minutos). Solicite uno nuevo.");
        }

        if (!firma.getCodigoOtp().equals(codigo)) {
            int intentos = firma.getIntentos() + 1;
            firma.setIntentos(intentos);

            if (intentos >= MAX_INTENTOS) {
                // 3 fallos -> se invalida el codigo y se reenvia OTRO nuevo
                Firma nueva = reenviarNuevoCodigo(docTipo, referenciaId, firmante, firma);
                throw new RuntimeException("Se agotaron los " + MAX_INTENTOS
                        + " intentos. Se ha generado el codigo " + nueva.getCodigoOtp()
                        + " y se envio de nuevo por WhatsApp.");
            }

            txPropia.executeWithoutResult(s -> firmaRepository.saveAndFlush(firma));
            throw new RuntimeException("Codigo incorrecto. Intento " + intentos
                    + " de " + MAX_INTENTOS + ".");
        }

        // Codigo correcto: un solo uso
        firma.setEstado("firmado");
        firma.setFirmadoEl(LocalDateTime.now());
        return firmaRepository.save(firma);
    }

    // ───────────────────── DOBLE FIRMA DE PRESTAMO ─────────────────────

    /**
     * Firma un prestamo. Si con esta firma ya firmaron el empleado Y el
     * gerente, el prestamo pasa a 'aprobado'.
     */
    @Transactional
    public Firma firmarPrestamo(Integer idPrestamo, String firmante, String codigo) {

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() -> new RuntimeException("Prestamo no encontrado"));

        Firma firma = verificar("prestamo", idPrestamo, firmante, codigo);

        // Doble firma: comprobar si ya estan AMBAS
        List<Firma> firmas = firmaRepository
                .findByDocTipoAndReferenciaId("prestamo", idPrestamo);

        boolean firmoEmpleado = firmas.stream()
                .anyMatch(f -> "empleado".equals(f.getFirmante()) && "firmado".equals(f.getEstado()));
        boolean firmoGerente = firmas.stream()
                .anyMatch(f -> "gerente".equals(f.getFirmante()) && "firmado".equals(f.getEstado()));

        if (firmoEmpleado && firmoGerente && !"aprobado".equals(prestamo.getEstado())) {
            prestamo.setEstado("aprobado");
            prestamoRepository.save(prestamo);
        }

        return firma;
    }

    /**
     * Consulta el estado de las firmas de un prestamo (para que el
     * frontend sepa quien falta por firmar).
     */
    public Map<String, Object> estadoFirmas(Integer idPrestamo) {
        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() -> new RuntimeException("Prestamo no encontrado"));

        List<Firma> firmas = firmaRepository
                .findByDocTipoAndReferenciaIdOrderByIdFirmaAsc("prestamo", idPrestamo);

        boolean empleado = firmas.stream()
                .anyMatch(f -> "empleado".equals(f.getFirmante()) && "firmado".equals(f.getEstado()));
        boolean gerente = firmas.stream()
                .anyMatch(f -> "gerente".equals(f.getFirmante()) && "firmado".equals(f.getEstado()));

        Map<String, Object> r = new LinkedHashMap<>();
        r.put("idPrestamo", idPrestamo);
        r.put("estado", prestamo.getEstado());
        r.put("firmoEmpleado", empleado);
        r.put("firmoGerente", gerente);
        r.put("aprobado", empleado && gerente);
        r.put("firmas", firmas);
        return r;
    }

    // ───────────────────── AUXILIARES ─────────────────────

    /** Crea y guarda una firma 'pendiente' con codigo nuevo. */
    private Firma crearPendiente(String docTipo, Integer referenciaId, String firmante) {
        Firma firma = new Firma();
        firma.setDocTipo(docTipo);
        firma.setReferenciaId(referenciaId);
        firma.setFirmante(firmante);
        firma.setCodigoOtp(codigoDe6Digitos());
        firma.setEnviadoEl(LocalDateTime.now());
        firma.setEstado("pendiente");
        firma.setIntentos(0);
        return firmaRepository.save(firma);
    }

    /**
     * A la 3a falla: vence el codigo viejo, se crea otro nuevo y se envia
     * por WhatsApp. Todo en una transaccion PROPIA para que sobreviva al
     * rollback de la verificacion.
     */
    private Firma reenviarNuevoCodigo(String docTipo, Integer referenciaId,
                                      String firmante, Firma vieja) {
        return txPropia.execute(s -> {
            vieja.setEstado("vencido");
            firmaRepository.saveAndFlush(vieja);

            Firma nueva = crearPendiente(docTipo, referenciaId, firmante);

            String telefono = telefonoDe(docTipo, referenciaId, firmante);
            validarTelefono(telefono, firmante);
            whatsapp.enviar(telefono, mensajeOtp(nueva.getCodigoOtp(),
                    nombreDocDe(docTipo, referenciaId)) + "\n\n(Nuevo codigo por intentos agotados)");
            return nueva;
        });
    }

    /** Telefono al que se le envia el codigo segun el tipo de documento. */
    private String telefonoDe(String docTipo, Integer referenciaId, String firmante) {
        if ("gerente".equals(firmante)) {
            return telefonoGerente;
        }
        if ("prestamo".equals(docTipo)) {
            Prestamo prestamo = prestamoRepository.findById(referenciaId)
                    .orElseThrow(() -> new RuntimeException("Prestamo no encontrado"));
            return prestamo.getEmpleado().getCelular();
        }
        SolicitudActualizacion solicitud = solicitudRepository.findById(referenciaId)
                .orElseThrow(() -> new RuntimeException("Solicitud no encontrada"));
        return solicitud.getEmpleado().getCelular();
    }

    /** Descripcion legible del documento para el mensaje de WhatsApp. */
    private String nombreDocDe(String docTipo, Integer referenciaId) {
        if ("prestamo".equals(docTipo)) {
            return "el prestamo #" + referenciaId;
        }
        return "la actualizacion de sus datos personales";
    }

    private void validarTelefono(String telefono, String firmante) {
        if (telefono == null || telefono.isBlank()) {
            String quien = "gerente".equals(firmante)
                    ? "el gerente (fem.gerente.telefono en application.properties)"
                    : "el empleado (celular en la tabla empleado)";
            throw new RuntimeException("No hay telefono registrado para enviar el codigo: " + quien);
        }
    }

    private String mensajeOtp(String codigo, String nombreDoc) {
        return "FEM - Fondo de Empleados\n"
                + "Su codigo de verificacion para firmar " + nombreDoc + " es:\n\n"
                + codigo + "\n\n"
                + "Vigencia: " + MINUTOS_VIGENCIA + " minutos. No lo comparta.";
    }

    private String codigoDe6Digitos() {
        int n = 100000 + ALEATORIO.nextInt(900000);   // 100000..999999
        return String.valueOf(n);
    }
}
