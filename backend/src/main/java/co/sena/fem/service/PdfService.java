package co.sena.fem.service;

import co.sena.fem.model.Empleado;
import co.sena.fem.model.Firma;
import co.sena.fem.model.PlanPago;
import co.sena.fem.model.Prestamo;
import co.sena.fem.repository.FirmaRepository;
import co.sena.fem.repository.PlanPagoRepository;
import co.sena.fem.repository.PrestamoRepository;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

/**
 * Generacion de documentos PDF (pagare del prestamo).
 *
 * OpenPDF escribe el documento en MEMORIA (ByteArrayOutputStream):
 * no se crea ningun archivo en disco. El controller devuelve esos bytes
 * con el header Content-Disposition para que el navegador lo descargue.
 *
 * Es un servicio SIN transacciones: solo lee datos y los dibuja.
 */
@Service
public class PdfService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final NumberFormat MONEDA = NumberFormat.getIntegerInstance(new Locale("es", "CO"));

    // Tipografias reutilizadas en todo el documento
    private static final Font FUENTE_TITULO = new Font(Font.HELVETICA, 16, Font.BOLD);
    private static final Font FUENTE_SUB = new Font(Font.HELVETICA, 11, Font.BOLD);
    private static final Font FUENTE_NORMAL = new Font(Font.HELVETICA, 10);
    private static final Font FUENTE_PEQUE = new Font(Font.HELVETICA, 8);
    private static final Font FUENTE_CABECERA = new Font(Font.HELVETICA, 9, Font.BOLD);

    private final PrestamoRepository prestamoRepository;
    private final PlanPagoRepository planPagoRepository;
    private final FirmaRepository firmaRepository;

    public PdfService(PrestamoRepository prestamoRepository,
                      PlanPagoRepository planPagoRepository,
                      FirmaRepository firmaRepository) {
        this.prestamoRepository = prestamoRepository;
        this.planPagoRepository = planPagoRepository;
        this.firmaRepository = firmaRepository;
    }

    /**
     * RF-24: pagaré de un prestamo.
     *
     * @return los bytes del PDF listos para enviar como descarga
     */
    public byte[] generarPagare(Integer idPrestamo) {

        Prestamo prestamo = prestamoRepository.findById(idPrestamo)
                .orElseThrow(() -> new RuntimeException("Prestamo no encontrado"));
        Empleado empleado = prestamo.getEmpleado();
        List<PlanPago> plan = planPagoRepository
                .findByPrestamoIdPrestamoOrderByNumero(idPrestamo);

        try (ByteArrayOutputStream salida = new ByteArrayOutputStream()) {

            Document documento = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(documento, salida);
            documento.open();

            // ── Encabezado ──
            documento.add(new Paragraph("FONDO DE EMPLEADOS - FEM", FUENTE_TITULO));
            documento.add(new Paragraph("PAGARE DE PRESTAMO No. " + prestamo.getIdPrestamo(), FUENTE_SUB));
            documento.add(new Paragraph(" "));
            documento.add(new Paragraph("Lugar y fecha: "
                    + prestamo.getFechaSolicitud().format(FECHA), FUENTE_NORMAL));
            documento.add(new Paragraph(" "));

            // ── Datos del prestatario ──
            documento.add(new Paragraph("DATOS DEL SOLICITANTE", FUENTE_SUB));
            PdfPTable tDatos = new PdfPTable(2);
            tDatos.setWidthPercentage(100);
            tDatos.setWidths(new float[]{35, 65});
            agregarFila(tDatos, "Nombre completo", empleado.getNombres() + " " + empleado.getApellidos());
            agregarFila(tDatos, "Documento", empleado.getDocumento());
            agregarFila(tDatos, "Celular", empleado.getCelular());
            agregarFila(tDatos, "Correo", empleado.getCorreo());
            agregarFila(tDatos, "Direccion", empleado.getDireccion());
            agregarFila(tDatos, "Cargo", empleado.getCargo().getNombre());
            agregarFila(tDatos, "Salario mensual", dinero(empleado.getSalario()));
            documento.add(tDatos);
            documento.add(new Paragraph(" "));

            // ── Condiciones del prestamo ──
            documento.add(new Paragraph("CONDICIONES DEL PRESTAMO", FUENTE_SUB));
            PdfPTable tPrestamo = new PdfPTable(2);
            tPrestamo.setWidthPercentage(100);
            tPrestamo.setWidths(new float[]{35, 65});
            agregarFila(tPrestamo, "Tipo de prestamo", prestamo.getTipo().getNombre());
            agregarFila(tPrestamo, "Monto solicitado", dinero(prestamo.getMonto()));
            agregarFila(tPrestamo, "Tasa de interes mensual", prestamo.getTasa() + " %");
            agregarFila(tPrestamo, "Plazo", prestamo.getPlazoMeses() + " meses");
            agregarFila(tPrestamo, "Cuota mensual", dinero(prestamo.getCuotaMensual()));
            agregarFila(tPrestamo, "Total a pagar", dinero(totalAPagar(prestamo)));
            agregarFila(tPrestamo, "Estado", prestamo.getEstado());
            agregarFila(tPrestamo, "Descuento por nomina",
                    Boolean.TRUE.equals(prestamo.getDescuentaNomina()) ? "Si" : "No");
            documento.add(tPrestamo);
            documento.add(new Paragraph(" "));

            // ── Plan de pagos ──
            documento.add(new Paragraph("PLAN DE PAGOS (TABLA DE AMORTIZACION)", FUENTE_SUB));
            documento.add(agregarPlanDePagos(plan));
            documento.add(new Paragraph(" "));

            // ── Firmas ──
            documento.add(new Paragraph("FIRMAS", FUENTE_SUB));
            documento.add(new Paragraph(" "));
            documento.add(agregarFirmas(idPrestamo, empleado));

            documento.add(new Paragraph(" "));
            documento.add(new Paragraph(
                    "Este pagare certifica la obligacion de pago del solicitante ante el "
                    + "Fondo de Empleados FEM, bajo las condiciones aqui descritas.",
                    FUENTE_PEQUE));

            documento.close();
            return salida.toByteArray();

        } catch (DocumentException | java.io.IOException ex) {
            throw new RuntimeException("No se pudo generar el PDF: " + ex.getMessage());
        }
    }

    // ───────────────────── ARMADO DEL DOCUMENTO ─────────────────────

    private void agregarFila(PdfPTable tabla, String etiqueta, String valor) {
        PdfPCell celdaEtiqueta = new PdfPCell(new Phrase(etiqueta, FUENTE_CABECERA));
        celdaEtiqueta.setPadding(4);
        tabla.addCell(celdaEtiqueta);

        PdfPCell celdaValor = new PdfPCell(new Phrase(valor == null ? "" : valor, FUENTE_NORMAL));
        celdaValor.setPadding(4);
        tabla.addCell(celdaValor);
    }

    private PdfPTable agregarPlanDePagos(List<PlanPago> plan) throws DocumentException {
        PdfPTable tabla = new PdfPTable(6);
        tabla.setWidthPercentage(100);
        tabla.setWidths(new float[]{8, 18, 20, 18, 18, 18});

        String[] encabezados = {"Cuota", "Vence", "Saldo inicial", "Interes", "Abono", "Cuota"};
        for (String encabezado : encabezados) {
            PdfPCell celda = new PdfPCell(new Phrase(encabezado, FUENTE_CABECERA));
            celda.setHorizontalAlignment(PdfPCell.ALIGN_CENTER);
            celda.setPadding(3);
            tabla.addCell(celda);
        }

        for (PlanPago cuota : plan) {
            PdfPCell[] celdas = {
                celdaCenta(String.valueOf(cuota.getNumero())),
                celdaCenta(cuota.getFechaVencimiento().format(FECHA)),
                celdaCenta(dinero(cuota.getSaldoInicial())),
                celdaCenta(dinero(cuota.getInteres())),
                celdaCenta(dinero(cuota.getAbono())),
                celdaCenta(dinero(cuota.getCuota()))
            };
            for (PdfPCell celda : celdas) {
                tabla.addCell(celda);
            }
        }
        return tabla;
    }

    private PdfPCell celdaCenta(String texto) {
        PdfPCell celda = new PdfPCell(new Phrase(texto, FUENTE_PEQUE));
        celda.setHorizontalAlignment(PdfPCell.ALIGN_CENTER);
        celda.setPadding(3);
        return celda;
    }

    /**
     * RF-24: bloque de firmas con nombre, fecha/hora y el codigo con que
     * firmo cada parte (o el estado si aun no ha firmado).
     */
    private PdfPTable agregarFirmas(Integer idPrestamo, Empleado empleado) throws DocumentException {
        List<Firma> firmas = firmaRepository.findByDocTipoAndReferenciaId("prestamo", idPrestamo);

        PdfPTable tabla = new PdfPTable(2);
        tabla.setWidthPercentage(100);

        for (String parte : new String[]{"empleado", "gerente"}) {
            Firma firma = firmas.stream()
                    .filter(f -> parte.equals(f.getFirmante()))
                    .findFirst()
                    .orElse(null);

            StringBuilder texto = new StringBuilder();
            texto.append("________________________\n");
            texto.append("empleado".equals(parte)
                    ? "Firma del solicitante: " + empleado.getNombres() + " " + empleado.getApellidos()
                    : "Firma de la gerencia");
            texto.append("\n");

            if (firma != null && "firmado".equals(firma.getEstado())) {
                // RF-24: nombre, fecha/hora y codigo con que firmo
                texto.append("Fecha: ")
                        .append(firma.getFirmadoEl().format(FECHA_HORA)).append("\n");
                texto.append("Codigo: ").append(firma.getCodigoOtp());
            } else {
                texto.append("(pendiente de firma)");
            }

            PdfPCell celda = new PdfPCell(new Phrase(texto.toString(), FUENTE_NORMAL));
            celda.setHorizontalAlignment(PdfPCell.ALIGN_CENTER);
            celda.setPadding(10);
            tabla.addCell(celda);
        }
        return tabla;
    }

    // ───────────────────── AUXILIARES ─────────────────────

    private BigDecimal totalAPagar(Prestamo prestamo) {
        return prestamo.getCuotaMensual()
                .multiply(new BigDecimal(prestamo.getPlazoMeses()))
                .setScale(2, RoundingMode.HALF_UP);
    }

    private String dinero(BigDecimal valor) {
        if (valor == null) {
            return "";
        }
        return "$ " + MONEDA.format(valor.longValue());
    }
}
