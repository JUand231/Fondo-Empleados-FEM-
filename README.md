# FEM · Fondo de Empleados

Aplicación para gestionar el Fondo de Empleados: afiliación, aportes, préstamos con amortización,
descuentos por nómina y **firma digital OTP por WhatsApp (doble firma)**.

> **Taller ADSO** — Centro Industrial de Mantenimiento y Manufactura (CIMM), Regional Boyacá
> **Repo:** https://github.com/JUand231/Fondo-Empleados-FEM-.git
> Plan completo: `docs/PLAN_DESARROLLO_FEM.md` · Diseño de interfaz: `docs/DISENO_UI.md`

> **Nota académica:** FEM es un escenario de práctica. **No es un producto real de Microsoft**;
> el nombre se usa únicamente como contexto del ejercicio formativo.

## Equipo

| Rol | GitHub |
|---|---|
| Desarrollador 1 | [@JUand231](https://github.com/JUand231) |
| Desarrolladora 2 | [@SofiaLara25](https://github.com/SofiaLara25) |

## Estado

| Sesión | Alcance | Estado |
|---|---|---|
| 1 | Modelo de datos, empleados y cargos (RF-01 a RF-04) | ✅ |
| 2 | Afiliación, aportes y tipos de préstamo (RF-05 a RF-08) | ✅ |
| 3 | Préstamos, capacidad de endeudamiento y plan de pagos (RF-09 a RF-12) | ✅ |
| 4 | Firma OTP por WhatsApp, doble firma y pagaré PDF (RF-13 a RF-20, RF-24) | ✅ |
| 5 | Descuentos por nómina y reportes (RF-21 a RF-23) | ✅ |
| — | Frontend Angular (10 pantallas, design system) | ✅ `frontend/` (devSofia) |

**Requisitos funcionales:** 24/24 implementados en el backend (22 obligatorios + 2 deseables).
**Reglas de negocio:** 11/11 implementadas en la capa de servicio.

**Máquina de estados del préstamo:** `solicitado` →(2 firmas)→ `aprobado` →(primer descuento de nómina)→ `en pago` →(todas las cuotas pagadas)→ `pagado`.
Al generar la nómina de un período, cada cuota descontada se marca como **pagada** en el plan y el préstamo avanza de estado automáticamente.

## Requisitos

| Herramienta | Versión |
|---|---|
| JDK | 21+ (probado con JDK 24) |
| Maven | o usar el wrapper `mvnw` |
| MySQL | XAMPP, base de datos `fem` (collation `utf8mb4_general_ci`) |
| Node.js | 24.x |
| Angular CLI | 22.x |

## Estructura

```
fem-fondo-empleados/
├── backend/    ← Spring Boot 4.2.0 (Java 21) — API REST
├── frontend/   ← Angular 22 — interfaz de usuario (design system propio)
├── sql/        ← script de creación de BD (10 tablas) + 4 consultas
├── docs/       ← plan de desarrollo y diseño de interfaz
├── evidencias/ ← PDF del pagaré firmado y capturas del taller
└── README.md
```

## Puesta en marcha

1. Iniciar **MySQL** desde el XAMPP Control Panel (Apache no es necesario para el backend).
2. Crear la base de datos `fem` (collation `utf8mb4_general_ci`) y ejecutar
   `sql/script-creacion.sql` desde phpMyAdmin.
3. **Backend:** abrir `backend/` en NetBeans y ejecutar la clase `Fem` (**F6**) → `http://localhost:8080`.
4. **Frontend:** `cd frontend && npm start` → `http://localhost:4200`
   (`npm start` ya enruta `/api` al backend con `proxy.conf.json`).

> ⚠️ Antes de ejecutar: MySQL debe estar encendido y el puerto 8080 libre (detener la corrida anterior con Shift+F5).

> **Sin backend la interfaz igual funciona:** si `/api` no responde, los servicios caen en
> **datos de demostración** para poder recorrer todas las pantallas (aparece un `502`/error en
> consola, es esperado).

### Variables de entorno

El backend no guarda secretos en el código (se leen con `${...:valor}`):

| Variable | Para qué | Default |
|---|---|---|
| `FEM_DB_USER` | usuario de MySQL | `root` |
| `FEM_DB_PASSWORD` | contraseña de MySQL | *(vacío)* |
| `FEM_WHATSAPP_APIKEY` | CallMeBot (solo modo real) | — |
| `FEM_WHATSAPP_HABILITADO` | habilita el envío real (`callmebot` / `twilio`) | `false` |
| `FEM_TWILIO_ACCOUNT_SID` | Twilio: Account SID (solo modo real) | — |
| `FEM_TWILIO_AUTH_TOKEN` | Twilio: Auth Token (solo modo real) | — |
| `FEM_TWILIO_WHATSAPP_FROM` | Twilio: número origen, ej. `whatsapp:+14155238886` | — |

Ver `backend/.env.example`.

## Endpoints principales

Todas bajo `/api`; errores en español: `{ "mensaje": "...", "campo": "..." }`.

### Empleados y cargos
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/empleados` | Listar |
| GET | `/api/empleados?buscar=1032` | Buscar por documento o apellido |
| POST | `/api/empleados` | Registrar |
| PUT | `/api/empleados/{id}` | Editar |
| DELETE | `/api/empleados/{id}` | Inactivar (borrado lógico) |
| GET/POST | `/api/cargos` | Listar y crear cargos |
| GET/PUT | `/api/cargos/{id}` | Consultar y editar cargo |

### Fondo (afiliación y ahorro)
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/afiliaciones` | Afiliados activos |
| POST | `/api/afiliaciones` | Afiliar (un empleado = una afiliación) |
| DELETE | `/api/afiliaciones/{id}` | Retirar afiliación |
| GET | `/api/afiliaciones/empleado/{id}/estado-cuenta` | **Estado de cuenta** (saldo + préstamos vigentes) |
| POST | `/api/aportes` | Registrar aporte (actualiza `saldo_ahorro`) |
| GET | `/api/aportes/periodo/{periodo}` | Aportes de un período |

### Préstamos
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST | `/api/tipos-prestamo` | Listar y crear tipos (monto/plazo/tasa — RF-08) |
| GET/PUT | `/api/tipos-prestamo/{id}` | Consultar y editar un tipo |
| GET | `/api/prestamos` | Listar (filtros `?estado=&empleado=`) |
| GET | `/api/prestamos/{id}` | Detalle del préstamo |
| POST | `/api/prestamos` | Solicitar (calcula cuota y plan de pagos) |
| GET | `/api/prestamos/simular?empleado=1&tipo=2&monto=5000000&plazo=36` | Simulador en vivo (no guarda) |
| GET | `/api/prestamos/{id}/plan` | Tabla de amortización |
| PATCH | `/api/prestamos/{id}/descuento-nomina` | Marcar/desmarcar libranza (`{"descuentaNomina":true}` — RF-12) |
| GET | `/api/prestamos/{id}/pagare` | **Descargar pagaré en PDF** |

### Firma digital OTP
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/prestamos/{id}/firmas` | Generar y enviar OTP (`{"firmante":"empleado"}` o `"gerente"`) |
| POST | `/api/prestamos/{id}/firmar` | Verificar OTP (`{"firmante":"...","codigo":"123456"}`) |
| GET | `/api/prestamos/{id}/firmas` | Estado de las dos firmas |
| POST | `/api/actualizaciones` | Proponer cambio de datos (queda pendiente de firma) |
| GET | `/api/actualizaciones?estado=pendiente` | Cola de cambios pendientes de firma |
| POST | `/api/actualizaciones/{id}/aplicar` | Firmar con OTP y aplicar el cambio |
| POST | `/api/actualizaciones/{id}/rechazar` | Rechazar un cambio propuesto |

### Nómina y reportes
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/nomina/generar` | `{"periodo":"2026-12"}` — genera descuentos, **paga las cuotas** y actualiza el estado del préstamo (idempotente) |
| GET | `/api/nomina/{periodo}/reporte` | Descuentos por empleado + total recaudado |
| GET | `/api/nomina/{periodo}/descuentos` | Listado crudo de descuentos del período |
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
con tres implementaciones que se cambian **sin tocar código**:

| Implementación | Cuándo se usa | Cómo activarla |
|---|---|---|
| `SimuladoWhatsAppService` | Demostraciones / sin internet | `fem.whatsapp.proveedor=simulado` (por defecto) |
| `CallMeBotWhatsAppService` | Envío real de WhatsApp | `fem.whatsapp.proveedor=callmebot` + apikey |
| `TwilioWhatsAppService` | Envío real de WhatsApp vía Twilio | `fem.whatsapp.proveedor=twilio` + credenciales Twilio |

Para usar CallMeBot real:

1. Enviar un WhatsApp al `+34 644 71 81 99` con el texto: `I allow callmebot to send me messages`
2. El bot responde con una apikey.
3. Definir en `application.properties` o por variable de entorno:
   ```
   fem.whatsapp.proveedor=callmebot
   fem.whatsapp.habilitado=true
   fem.whatsapp.apikey=<tu-apikey>
   fem.gerente.telefono=573001112233
   ```

Para usar Twilio real:

1. Crear una cuenta en <https://www.twilio.com> y activar el canal de WhatsApp
   (sandbox `+1 415 523 8886` de pruebas o un número Business propio).
2. Copiar el **Account SID** y el **Auth Token** desde la consola de Twilio.
3. Definir en `application.properties` o por variables de entorno:
   ```
   fem.whatsapp.proveedor=twilio
   fem.whatsapp.habilitado=true
   fem.twilio.account-sid=<tu-account-sid>
   fem.twilio.auth-token=<tu-auth-token>
   fem.twilio.whatsapp.from=whatsapp:+14155238886
   fem.gerente.telefono=573001112233
   ```
   > En modo Twilio el código OTP **no** se devuelve en la respuesta
   > (`codigoSimulado` no existe): solo llega al celular, igual que en un
   > entorno productivo.

## Consultas de verificación

`sql/consultas.sql` contiene las 4 consultas de la sección 6.2 del PDF
(afiliados, aportes por período, préstamos por estado y total del fondo).
## Catálogo de pantallas

| Ruta | Pantalla | Qué hace |
|---|---|---|
| `/` | Dashboard | KPIs, recaudación del mes y firmas pendientes |
| `/empleados` | Empleados | CRUD, búsqueda por documento/apellido, borrado lógico |
| `/fondo` | Fondo y aportes | Afiliados, saldo de ahorro y registro de aporte |
| `/prestamos` | Préstamos | Cartera filtrable y contador de firmas `x/2` |
| `/prestamos/nuevo` | Simulador | Cuota en vivo + semáforo de capacidad de endeudamiento |
| `/prestamos/:id` | Detalle | Tabla de amortización, doble firma y PDF |
| `/firmar` | Firma OTP | Código de 6 dígitos, contador 10:00, 3 intentos |
| `/nomina` | Nómina | Genera descuentos de aporte + cuotas por periodo |

## Demo de la firma OTP (modo simulado)

1. Entra a **Firmar documento** y selecciona el préstamo.
2. Pulsa **Enviar código por WhatsApp** → aparece el contador de 10:00.
3. Escribe el código de prueba **`246810`** (se muestra en pantalla).
4. Si es correcto: *"¡Firma registrada!"*; si no: `Intento 1 de 3` (3 fallos = código nuevo).
5. Repite con el otro firmante → **PRÉSTAMO APROBADO (2/2)**.

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| `502`/error de `/api` en consola | El backend no está corriendo (o falta el proxy): levanta `mvnw spring-boot:run` |
| `Port 4200 is in use` | `ng serve --port 4210` o cierra la instancia anterior |
| Error de conexión JDBC | Arranca **MySQL** en XAMPP y verifica la BD `fem` |
| El OTP no llega al celular | Estás en **modo simulado**: el código se muestra en pantalla (`246810`) |

## Estrategia Git

- Ramas: `main` (base) · `devSofia` · `devCalixto` (una por desarrollador).
- Commits descriptivos en español, formato `tipo(alcance): descripción`
  (p. ej. `feat(frontend): pantallas de préstamo y firma OTP`).
- Mínimo **12 commits** en GitHub para la entrega.

## Diseño de interfaz

Estética **"claro minimalista con violeta suave"**: fondo gris muy claro, tarjetas planas
blancas con bordes finos, mucho espacio en blanco y **un solo acento** (`#6c5ce7`) que siempre
significa algo. Tipografía **Inter** + **JetBrains Mono** para datos numéricos.

Todo vive en el design system global `frontend/src/styles.scss`:

| Token / clase | Qué define |
|---|---|
| `--bg-0`, `--glass`, `--glass-border` | fondo `#f5f5f8`, tarjetas blancas y bordes `#e8e8ef` |
| `--accent`, `--accent-soft`, `--accent-line` | violeta suave: acción, tinte y filete |
| `--ok`, `--warn`, `--danger`, `--info` | semáforo de endeudamiento y estados |
| `--shadow-sm`, `--shadow`, `--shadow-lg` | sombras muy suaves (sin glow) |
| `.glass`, `.glass--line`, `.glass--hot` | paneles; `--hot` sube 1px y oscurece el borde |
| `.btn`, `.btn--primary`, `.btn--ghost`, `.btn--danger` | botones (el primario es violeta sólido) |
| `.badge--*` | estado de préstamo / firma / afiliación |
| `.kpi`, `.meter`, `.otp`, `.table-wrap table.data` | tarjetas, medidor, casillas OTP y tablas |
| `.seg`, `.toolbar`, `.form-grid`, `.resumen` | controles compartidos entre páginas |

Las páginas están en `frontend/src/app/pages/` (lazy loading) y las reglas de negocio visibles
—cuota francesa, capacidad de endeudamiento, doble firma— en `frontend/src/app/core/finanzas.ts`.
Guía completa: `docs/DISENO_UI.md`.

## Comandos

```bash
# frontend
npm start          # desarrollo con proxy -> localhost:8080
npm run build      # build de producción (dist/frontend)

# backend
mvnw -q -DskipTests compile   # compilar
mvnw spring-boot:run          # levantar API en :8080
```

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 · standalone components · signals · design system propio (SCSS) |
| Backend | Spring Boot 4.2.0 · Spring Data JPA · Validation |
| BD | MySQL (XAMPP / phpMyAdmin) |
| PDF | OpenPDF |
| WhatsApp | Twilio · CallMeBot (o modo simulado) |

## Entregables (checklist)

- [x] Código fuente completo y organizado por capas
- [x] `sql/script-creacion.sql` + `sql/consultas.sql` (4 consultas)
- [x] `README.md` con descripción, requisitos e instalación
- [x] Modelo entidad-relación — [`evidencias/MER-FEM.pdf`](evidencias/MER-FEM.pdf)
- [ ] Capturas de evidencia del flujo OTP
- [x] PDF del préstamo firmado — [`evidencias/pagare-prestamo-1.pdf`](evidencias/pagare-prestamo-1.pdf)
- [x] ≥ 12 commits descriptivos en GitHub
- [ ] Capturas en el README
