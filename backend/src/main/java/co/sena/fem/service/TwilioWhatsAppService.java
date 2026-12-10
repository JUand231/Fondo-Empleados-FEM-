package co.sena.fem.service;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Implementacion REAL de WhatsAppService usando Twilio
 * (https://www.twilio.com/docs/whatsapp).
 *
 * Flujo del proveedor: se hace un POST a
 *   https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages.json
 * con autenticacion Basic (AccountSid:AuthToken) y los campos form-encoded
 *   To=whatsapp:+573001234567 & From=whatsapp:+14155238886 & Body=...
 * y Twilio entrega el mensaje en el WhatsApp del destinatario.
 *
 * Ningun secreto se escribe en el codigo: viven en application.properties
 * (o en las variables de entorno FEM_TWILIO_ACCOUNT_SID, FEM_TWILIO_AUTH_TOKEN
 * y FEM_TWILIO_WHATSAPP_FROM) y se inyectan con @Value.
 *
 * Se activa con fem.whatsapp.proveedor=twilio (mismo interruptor que
 * 'simulado' y 'callmebot': la aplicacion siempre inyecta UNA sola
 * implementacion de WhatsAppService).
 */
@Service
@ConditionalOnProperty(name = "fem.whatsapp.proveedor", havingValue = "twilio")
public class TwilioWhatsAppService implements WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(TwilioWhatsAppService.class);
    private static final String URL_BASE = "https://api.twilio.com/2010-04-01/Accounts/";

    private final RestClient restClient = RestClient.create();

    @Value("${fem.twilio.account-sid:}")
    private String accountSid;

    @Value("${fem.twilio.auth-token:}")
    private String authToken;

    // Origen Twilio: 'whatsapp:+14155238886' (sandbox) o el numero Business
    @Value("${fem.twilio.whatsapp.from:}")
    private String from;

    @Value("${fem.whatsapp.habilitado:false}")
    private boolean habilitado;

    @Override
    public boolean enviar(String telefono, String mensaje) {

        if (!habilitado) {
            log.warn("WhatsApp DESHABILITADO (fem.whatsapp.habilitado=false). "
                    + "Mensaje NO enviado a {}: {}", telefono, mensaje);
            return false;
        }
        if (accountSid == null || accountSid.isBlank()
                || authToken == null || authToken.isBlank()) {
            log.error("Faltan las credenciales de Twilio "
                    + "(fem.twilio.account-sid / fem.twilio.auth-token)");
            return false;
        }
        if (from == null || from.isBlank()) {
            log.error("Falta el numero de origen de Twilio (fem.twilio.whatsapp.from)");
            return false;
        }

        try {
            // Autenticacion Basic: AccountSid:AuthToken en Base64
            String basic = Base64.getEncoder().encodeToString(
                    (accountSid + ":" + authToken).getBytes(StandardCharsets.UTF_8));

            String cuerpo = "To=" + encode("whatsapp:" + e164(telefono))
                    + "&From=" + encode(origenTwilio(from))
                    + "&Body=" + encode(mensaje);

            ResponseEntity<String> respuesta = restClient.post()
                    .uri(URI.create(URL_BASE + accountSid + "/Messages.json"))
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + basic)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(cuerpo)
                    .retrieve()
                    .toEntity(String.class);

            boolean ok = respuesta.getStatusCode().is2xxSuccessful();
            log.info("Twilio respondio {} para {}: {}",
                    respuesta.getStatusCode().value(), telefono, respuesta.getBody());
            return ok;

        } catch (Exception ex) {
            // No reventamos la app: el codigo OTP queda guardado en BD y se
            // reintenta; el error queda en el log del servidor.
            log.error("Error enviando WhatsApp (Twilio) a {}: {}", telefono, ex.getMessage());
            return false;
        }
    }

    /**
     * Normaliza a E.164 con '+': el sistema trabaja sin '+' (573001234567)
     * pero Twilio exige el formato '+573001234567'.
     */
    private String e164(String telefono) {
        String limpio = telefono.replaceAll("[\\s\\-()]", "");
        return limpio.startsWith("+") ? limpio : "+" + limpio;
    }

    /** Acepta 'whatsapp:+1415...' o solo el numero; agrega el prefijo si falta. */
    private String origenTwilio(String valor) {
        String limpio = valor.trim();
        if (limpio.toLowerCase().startsWith("whatsapp:")) {
            return "whatsapp:" + e164(limpio.substring("whatsapp:".length()));
        }
        return "whatsapp:" + e164(limpio);
    }

    private String encode(String valor) {
        return java.net.URLEncoder.encode(valor, StandardCharsets.UTF_8);
    }
}
