package co.sena.fem.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Implementacion SIMULADA de WhatsAppService.
 *
 * Se activa cuando fem.whatsapp.proveedor=simulado (o si no se configura
 * nada). En vez de llamar a un proveedor externo, imprime el mensaje en el
 * log del servidor: ahi queda visible el codigo OTP para poder completar la
 * demostracion aunque no haya servicio de mensajeria.
 *
 * Es el respaldo de demostracion; para enviar mensajes REALES basta con
 * cambiar fem.whatsapp.proveedor=callmebot en application.properties.
 */
@Service
@ConditionalOnProperty(name = "fem.whatsapp.proveedor", havingValue = "simulado", matchIfMissing = true)
public class SimuladoWhatsAppService implements WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(SimuladoWhatsAppService.class);

    @Override
    public boolean enviar(String telefono, String mensaje) {
        log.info("====================================================");
        log.info("[WHATSAPP SIMULADO] Para: {}", telefono);
        log.info("{}", mensaje);
        log.info("====================================================");
        return true;
    }
}
