package co.sena.fem.service;

import co.sena.fem.model.Afiliacion;
import co.sena.fem.model.Empleado;
import co.sena.fem.model.Prestamo;
import co.sena.fem.model.TipoPrestamo;
import co.sena.fem.repository.AfiliacionRepository;
import co.sena.fem.repository.EmpleadoRepository;
import co.sena.fem.repository.PlanPagoRepository;
import co.sena.fem.repository.PrestamoRepository;
import co.sena.fem.repository.TipoPrestamoRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Pruebas de las reglas de negocio del préstamo (RF-09):
 *
 *   RN-02 el empleado debe estar afiliado y activo;
 *   RN-04 monto y plazo no superan el tipo de préstamo;
 *   RN-05 aporte + cuotas + cuota nueva ≤ 50 % del salario.
 *
 * Pruebas PURAS con Mockito: no arrancan Spring ni tocan la base de datos.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PrestamoServiceTest {

    @Mock private PrestamoRepository prestamoRepository;
    @Mock private PlanPagoRepository planPagoRepository;
    @Mock private EmpleadoRepository empleadoRepository;
    @Mock private TipoPrestamoRepository tipoRepository;
    @Mock private AfiliacionRepository afiliacionRepository;

    private PrestamoService service;

    private Empleado empleado;
    private TipoPrestamo tipoLibre;

    @BeforeEach
    void preparar() {
        service = new PrestamoService(
                prestamoRepository, planPagoRepository, empleadoRepository,
                tipoRepository, afiliacionRepository, new AmortizacionService());

        // Empleado activo con salario 4.000.000 (límite RN-05 = 2.000.000)
        empleado = new Empleado();
        empleado.setIdEmpleado(1);
        empleado.setActivo(true);
        empleado.setSalario(new BigDecimal("4000000"));

        // Tipo "Libre": máximo 20.000.000 a 36 meses, tasa 1.8 % mensual
        tipoLibre = new TipoPrestamo();
        tipoLibre.setIdTipo(2);
        tipoLibre.setNombre("Libre");
        tipoLibre.setMontoMax(new BigDecimal("20000000"));
        tipoLibre.setPlazoMax(36);
        tipoLibre.setTasa(new BigDecimal("1.8"));

        Afiliacion afiliacion = new Afiliacion();
        afiliacion.setEmpleado(empleado);
        afiliacion.setActivo(true);
        afiliacion.setAporteMensual(new BigDecimal("200000"));

        when(empleadoRepository.findById(1)).thenReturn(Optional.of(empleado));
        when(tipoRepository.findById(2)).thenReturn(Optional.of(tipoLibre));
        when(afiliacionRepository.findByEmpleadoIdEmpleado(1))
                .thenReturn(Optional.of(afiliacion));
        when(prestamoRepository.findByEmpleadoIdEmpleadoAndDescuentaNominaTrueAndEstadoNot(
                1, "pagado")).thenReturn(java.util.List.of());
        when(prestamoRepository.save(any(Prestamo.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(planPagoRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    /** Arma una solicitud válida por defecto (10.000.000 / 36 meses / Libre). */
    private Prestamo solicitudValida() {
        Prestamo solicitud = new Prestamo();
        Empleado ref = new Empleado();
        ref.setIdEmpleado(1);
        solicitud.setEmpleado(ref);
        TipoPrestamo refTipo = new TipoPrestamo();
        refTipo.setIdTipo(2);
        solicitud.setTipo(refTipo);
        solicitud.setMonto(new BigDecimal("10000000"));
        solicitud.setPlazoMeses(36);
        return solicitud;
    }

    // ───────────────────────── RN-02 ─────────────────────────

    @Test
    void rn02_empleado_sin_afiliacion_es_rechazado() {
        when(afiliacionRepository.findByEmpleadoIdEmpleado(1))
                .thenReturn(Optional.empty());

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitudValida()));
        assertTrue(error.getMessage().contains("afiliado"));
    }

    @Test
    void rn02_afiliacion_inactiva_es_rechazado() {
        Afiliacion inactiva = new Afiliacion();
        inactiva.setEmpleado(empleado);
        inactiva.setActivo(false);
        when(afiliacionRepository.findByEmpleadoIdEmpleado(1))
                .thenReturn(Optional.of(inactiva));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitudValida()));
        assertTrue(error.getMessage().contains("RN-02"));
    }

    @Test
    void empleado_inactivo_no_puede_solicitar() {
        empleado.setActivo(false);

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitudValida()));
        assertTrue(error.getMessage().contains("ACTIVO"));
    }

    // ───────────────────────── RN-04 ─────────────────────────

    @Test
    void rn04_monto_supera_el_maximo_del_tipo() {
        Prestamo solicitud = solicitudValida();
        solicitud.setMonto(new BigDecimal("30000000"));   // tipoLibre: 20.000.000

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitud));
        assertTrue(error.getMessage().contains("RN-04"));
        assertTrue(error.getMessage().contains("monto"));
    }

    @Test
    void rn04_plazo_supera_el_maximo_del_tipo() {
        Prestamo solicitud = solicitudValida();
        solicitud.setPlazoMeses(48);                      // tipoLibre: 36 meses

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitud));
        assertTrue(error.getMessage().contains("RN-04"));
        assertTrue(error.getMessage().contains("plazo"));
    }

    // ───────────────────────── RN-05 ─────────────────────────

    @Test
    void rn05_capacidad_de_endeudamiento_excedida() {
        // aporte 200.000 + cuotas existentes 300.000 + cuota nueva 379.838,32
        // = 879.838,32 > 50 % de 1.000.000 (500.000)
        empleado.setSalario(new BigDecimal("1000000"));
        Prestamo cuotaPrevia = new Prestamo();
        cuotaPrevia.setCuotaMensual(new BigDecimal("300000"));
        when(prestamoRepository.findByEmpleadoIdEmpleadoAndDescuentaNominaTrueAndEstadoNot(
                1, "pagado")).thenReturn(java.util.List.of(cuotaPrevia));

        RuntimeException error = assertThrows(RuntimeException.class,
                () -> service.solicitar(solicitudValida()));
        assertTrue(error.getMessage().contains("RN-05"));
    }

    // ─────────────────── solicitud válida (feliz) ───────────────────

    @Test
    void solicitud_valida_se_guarda_en_estado_solicitado_con_tasa_congelada() {
        Prestamo guardado = service.solicitar(solicitudValida());

        assertEquals("solicitado", guardado.getEstado());
        // RN-03: la tasa se congela al momento de solicitar (1.8 %)
        assertEquals(new BigDecimal("1.8"), guardado.getTasa());
        assertNotNull(guardado.getCuotaMensual());
        assertTrue(guardado.getCuotaMensual().compareTo(BigDecimal.ZERO) > 0);
        assertNotNull(guardado.getFechaSolicitud());
        // RF-12: la libranza queda activada por defecto
        assertEquals(Boolean.TRUE, guardado.getDescuentaNomina());

        verify(prestamoRepository).save(any(Prestamo.class));
        // RF-11: se genera el plan de pagos (una fila por mes)
        verify(planPagoRepository, atLeastOnce()).save(any());
    }
}
