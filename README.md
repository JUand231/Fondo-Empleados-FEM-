# FEM · Fondo de Empleados

Aplicación para gestionar el Fondo de Empleados del SENA: afiliación, aportes, préstamos con amortización, descuentos por nómina y **firma digital OTP por WhatsApp (doble firma)**.

> **Taller ADSO** — Centro Industrial de Mantenimiento y Manufactura (CIMM), Regional Boyacá
> **Repo:** https://github.com/JUand231/Fondo-Empleados-FEM-.git
> Plan completo de desarrollo: `docs/PLAN_DESARROLLO_FEM.md`

## Equipo

| Rol | GitHub |
|---|---|
| Desarrollador 1 | [@JUand231](https://github.com/JUand231) |
| Desarrolladora 2 | [@devSofia](https://github.com/devSofia) |

## Estado

| Sesión | Alcance | Estado |
|---|---|---|
| 1 | Modelo de datos, empleados y cargos (RF-01 a RF-04) | ✅ |
| 2 | Afiliación, aportes y tipos de préstamo (RF-05 a RF-08) | ✅ |
| 3 | Préstamos, capacidad de endeudamiento y plan de pagos (RF-09 a RF-12) | ✅ |
| 4 | Firma OTP por WhatsApp, doble firma y pagaré PDF (RF-13 a RF-20, RF-24) | ✅ |
| 5 | Descuentos por nómina y reportes (RF-21 a RF-23) | ✅ |
| — | Frontend Angular | ⏳ en desarrollo (devSofia) |

**Requisitos funcionales:** 24/24 implementados en el backend (22 obligatorios + 2 deseables).
**Reglas de negocio:** 11/11 implementadas en la capa de servicio.

## Requisitos

- JDK 21+ (probado con JDK 24)
- Maven (o usar el wrapper `mvnw`)
- MySQL (XAMPP) con la base de datos `fem`
- Node.js + Angular CLI (para el frontend)

## Estructura

```
fem-fondo-empleados/
├── backend/    ← Spring Boot 4.2.0 (Java 21) — API REST
├── sql/        ← script de creación de BD y consultas del PDF
├── docs/       ← plan de desarrollo y evidencias
└── README.md
```

## Puesta en marcha

1. Iniciar **MySQL** desde el XAMPP Control Panel (Apache no es necesario para el backend).
2. Crear la base de datos `fem` (collation `utf8mb4_general_ci`) y ejecutar `sql/script-creacion.sql`.
3. Backend: abrir `backend/` en NetBeans y ejecutar la clase `Fem` (**F6**) → `http://localhost:8080`.

> ⚠️ Antes de ejecutar: MySQL debe estar encendido y el puerto 8080 libre (detener la corrida anterior con Shift+F5).

## Endpoints principales

### Empleados y cargos
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/empleados` | Listar |
| GET | `/api/empleados?buscar=1032` | Buscar por documento o apellido |
| POST | `/api/empleados` | Registrar |
| PUT | `/api/empleados/{id}` | Editar |
| DELETE | `/api/empleados/{id}` | Inactivar (borrado lógico) |
| GET/POST | `/api/cargos` | Listar y crear cargos |

### Fondo (afiliación y ahorro)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/afiliaciones` | Afiliados activos |
| POST | `/api/afiliaciones` | Afiliar (un empleado = una afiliación) |
| GET | `/api/afiliaciones/empleado/{id}/estado-cuenta` | **Estado de cuenta** (saldo + préstamos vigentes) |
| POST | `/api/aportes` | Registrar aporte (actualiza `saldo_ahorro`) |
| GET | `/api/tipos-prestamo` | Los 4 tipos parametrizados |

### Préstamos
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/prestamos` | Listar |
| POST | `/api/prestamos` | Solicitar (calcula cuota y plan de pagos) |
| GET | `/api/prestamos/simular?empleado=1&tipo=2&monto=5000000&plazo=36` | Simulador en vivo (no guarda) |
| GET | `/api/prestamos/{id}/plan` | Tabla de amortización |
| GET | `/api/prestamos/{id}/pagare` | **Descargar pagaré en PDF** |

### Firma digital OTP
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/prestamos/{id}/firmas` | Generar y enviar OTP (`{"firmante":"empleado"}` o `"gerente"`) |
| POST | `/api/prestamos/{id}/firmar` | Verificar OTP (`{"firmante":"...","codigo":"123456"}`) |
| GET | `/api/prestamos/{id}/firmas` | Estado de las dos firmas |
| POST | `/api/actualizaciones` | Proponer cambio de datos (queda pendiente de firma) |
| POST | `/api/actualizaciones/{id}/aplicar` | Firmar con OTP y aplicar el cambio |

### Nómina y reportes
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/nomina/generar` | `{"periodo":"2026-12"}` — genera descuentos (idempotente) |
| GET | `/api/nomina/{periodo}/reporte` | Descuentos por empleado + total recaudado |
| GET | `/api/reportes/prestamos` | Préstamos por tipo y estado |

## Dónde vive cada regla de negocio

Las reglas están **solo en la capa de servicio** (requisito del taller).

| RN | Regla | Archivo |
|---|---|---|
| RN-01 | Documento y celular únicos | `EmpleadoService` |
| RN-02 | Solo empleados activos y afiliados solicitan préstamo | `PrestamoService`, `AfiliacionService` |
| RN-03 | Cuota fija con amortización francesa | `AmortizacionService` |
| RN-04 | Monto y plazo no superan el tipo de préstamo | `PrestamoService` |
| RN-05 | Aporte + cuotas ≤ 50% del salario | `PrestamoService` |
| RN-06 | OTP de 6 dígitos, un solo uso, vigencia 10 minutos | `FirmaService` |
| RN-07 | La actualización se aplica solo al firmar | `ActualizacionService` |
| RN-08 | Préstamo aprobado = firma del empleado **y** de la gerente | `FirmaService` |
| RN-09 | Solo se descuentan préstamos aprobados | `NominaService` |
| RN-10 | Préstamos, firmas y descuentos no se eliminan | `PrestamoService`, `FirmaService`, `NominaService` |
| RN-11 | 3 intentos fallidos → se reenvía un código nuevo | `FirmaService` |

## Configuración de WhatsApp

El canal de mensajería está desacoplado detrás de la interfaz `WhatsAppService`,
con dos implementaciones que se cambian **sin tocar código**:

| Implementación | Cuándo se usa | Cómo activarla |
|---|---|---|
| `SimuladoWhatsAppService` | Demostraciones / sin internet | `fem.whatsapp.proveedor=simulado` (por defecto) |
| `CallMeBotWhatsAppService` | Envío real de WhatsApp | `fem.whatsapp.proveedor=callmebot` + apikey |

Para usar CallMeBot real:

1. Enviar un WhatsApp al `+34 644 71 81 99` con el texto: `I allow callmebot to send me messages`
2. El bot responde con una apikey.
3. Definir en `application.properties` o por variable de entorno:
   ```
   fem.whatsapp.proveedor=callmebot
   fem.whatsapp.apikey=<tu-apikey>
   fem.gerente.telefono=573001112233
   ```

## Consultas de verificación

`sql/consultas.sql` contiene las 4 consultas de la sección 6.2 del PDF
(afiliados, aportes por período, préstamos por estado y total del fondo).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 20+ · Bootstrap 5 · SweetAlert2 *(en desarrollo)* |
| Backend | Spring Boot 4.2.0 · Spring Data JPA · Validation |
| BD | MySQL (XAMPP / phpMyAdmin) |
| PDF | OpenPDF |
| WhatsApp | CallMeBot (o modo simulado) |
