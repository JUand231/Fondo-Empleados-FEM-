package co.sena.fem.service;

import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Implementacion REAL de WhatsAppService usando CallMeBot
 * (https://www.callmebot.com).
 *
 * Flujo del proveedor: se hace un GET a
 *   https://api.callmebot.com/whatsapp.php?phone=...&text=...&apikey=...
 * y CallMeBot entrega el mensaje en el WhatsApp vinculado a la apikey.
 *
 * La apikey NUNCA se escribe en el codigo: vive en application.properties
 * (o en la variable de entorno FEM_WHATSAPP_APIKEY) y se inyecta con @Value.
 */
@Service
@ConditionalOnProperty(name = "fem.whatsapp.proveedor", havingValue = "callmebot")
public class CallMeBotWhatsAppService implements WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(CallMeBotWhatsAppService.class);
    private static final String URL_BASE = "https://api.callmebot.com/whatsapp.php";

    private final RestClient restClient = RestClient.create();

    @Value("${fem.whatsapp.apikey:}")
    private String apikey;

    @Value("${fem.whatsapp.habilitado:false}")
    private boolean habilitado;

    @Override
    public boolean enviar(String telefono, String mensaje) {

        if (!habilitado) {
            log.warn("WhatsApp DESHABILITADO (fem.whatsapp.habilitado=false). "
                    + "Mensaje NO enviado a {}: {}", telefono, mensaje);
            return false;
        }
        if (apikey == null || apikey.isBlank()) {
            log.error("Falta la apikey de CallMeBot (fem.whatsapp.apikey)");
            return false;
        }

        try {
            URI url = URI.create(URL_BASE
                    + "?phone=" + telefono
                    + "&text=" + java.net.URLEncoder.encode(mensaje, java.nio.charset.StandardCharsets.UTF_8)
                    + "&apikey=" + apikey);

            ResponseEntity<String> respuesta = restClient.get()
                    .uri(url)
                    .retrieve()
                    .toEntity(String.class);

            boolean ok = respuesta.getStatusCode().is2xxSuccessful();
            log.info("CallMeBot respondio {} para {}: {}",
                    respuesta.getStatusCode().value(), telefono, respuesta.getBody());
            return ok;

        } catch (Exception ex) {
            // No reventamos la app: el codigo OTP queda guardado en BD y se
            // reintenta; el error queda en el log del servidor.
            log.error("Error enviando WhatsApp a {}: {}", telefono, ex.getMessage());
            return false;
        }
    }
}
