package co.sena.fem.service;

/**
 * Abstraccion del canal de mensajeria WhatsApp.
 *
 * El resto del sistema SOLO conoce esta interfaz; el transporte concreto
 * (CallMeBot, Twilio, etc.) se inyecta en tiempo de ejecucion, de modo que
 * cambiar de proveedor no toca ni FirmaService ni ActualizacionService.
 */
public interface WhatsAppService {

    /**
     * Envia un mensaje de texto a un numero de WhatsApp.
     *
     * @param telefono numero con codigo de pais y sin '+' (ej: 573001234567)
     * @param mensaje  texto plano que se entrega al usuario
     * @return true si el proveedor acepto el mensaje
     */
    boolean enviar(String telefono, String mensaje);
}
