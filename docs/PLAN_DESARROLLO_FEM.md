# PLAN DE DESARROLLO — FEM · Fondo de Empleados

> **Fuente:** `Taller_FEM_Fondo_Empleados_ADSO (1).pdf` — SENA, Centro Industrial de Mantenimiento y Manufactura (CIMM), Regional Boyacá · Tecnólogo ADSO
> **Duración:** 5 sesiones (20 horas) · **Modalidad:** individual o en parejas
> **Objetivo:** aplicación para gestionar empleados, afiliación, préstamos con amortización, descuentos por nómina y **firma digital OTP por WhatsApp (doble firma)**, exportando el pagaré a PDF.

---

## 0. Decisiones de stack (y el POR QUÉ de cada una)

| Capa | Tecnología | Por qué esta y no otra |
|---|---|---|
| Frontend (IU) | **Angular 20+ (Angular CLI, standalone components, signals, HttpClient)** | Requerido por el taller: la IU es con Angular. Trae todo integrado (enrutador, formularios reactivos, peticiones HTTP) sin librerías externas, y sus **servicios inyectables** encajan perfecto con la separación por capas del taller. |
| Estilos | **Bootstrap 5 + SweetAlert2** | Ya los usas en Ia-Inventario: mismo patrón de diseño, cero curva nueva, se ve limpio y profesional. |
| Backend | **Java 21 (JDK 24) + Spring Boot 4.2.0 (Maven)** | Elegido por ti. Spring Boot obliga a separar por capas (Controller → Service → Repository), que es exactamente lo que puntúa el taller en «Arquitectura y reglas de negocio». Se usa la línea estable 4.2.x de Spring Initializr (compila con `--release 21`). |
| ORM / DAO | **Spring Data JPA (Hibernate)** | El DAO viene resuelto: consultas parametrizadas automáticas (cumple el requisito de «prohibido concatenar SQL»). |
| Base de datos | **MySQL (XAMPP) — BD `fem`** | Exigido por el taller (MySQL/PostgreSQL) y **ya tienes XAMPP con MySQL funcionando**. Se administra desde **phpMyAdmin**. |
| Generación PDF | **OpenPDF** | Librería Java libre (licencia LGPL). *iText es AGPL: te obligaría a publicar tu código; por eso OpenPDF.* |
| WhatsApp | **Twilio o CallMeBot (real), o modo simulado** | El taller permite simular. Lo resolvemos con **una interfaz `WhatsAppService` y tres implementaciones**, que cambias con una propiedad en `application.properties`. |
| Control de versiones | **Git + GitHub** | Exigido: mínimo 12 commits descriptivos. |

### Respuestas a tus dudas

**¿Para qué nos serviría Node/Express si elegimos Java?**
Para nada, si ya elegimos Java. Node/Express **no es una pieza adicional**: es **una alternativa al backend** (hacer todo el servidor en JavaScript en vez de en Java). Es como elegir entre Java o Python para el mismo trabajo. Como tu backend es Spring Boot (Java), Node/Express **no se usa**. Angular va igual en ambos casos, porque es solo el frontend.

**¿Y el SSMS?**
⚠️ **SSMS (SQL Server Management Studio) NO sirve para MySQL**: es una herramienta exclusiva de SQL Server. Tu taller exige MySQL, así que la BD `fem` se crea y administra con **phpMyAdmin** (viene en XAMPP, en `http://localhost/phpmyadmin`). Si en algún momento quieres usar SSMS, sería conectándote a SQL Server (lo que tienes en `MSSQL$SQLEXPRESS`), pero eso se sale del requisito del taller. *DBeaver es una alternativa gratuita que administra MySQL y SQL Server desde la misma app, si quieres una sola herramienta.*

---

## 1. Alcance: qué se construye (mapa RF + RN)

| Módulo | Requisitos | Prioridad |
|---|---|---|
| **Empleados y cargos** | RF-01 a RF-04 (CRUD, búsqueda, borrado lógico) | Obligatorio · Sesión 1 |
| **Fondo (afiliación y ahorro)** | RF-05, RF-06, RF-07 (afiliar, aportes, estado de cuenta) | Obligatorio/Deseable · Sesión 2 |
| **Préstamos** | RF-08 a RF-12 (parametrización, solicitud, cuota, capacidad, plan de pagos, libranza) | Obligatorio · Sesiones 2-3 |
| **Actualización de datos con firma OTP** | RF-13 a RF-16 | Obligatorio · Sesión 4 |
| **Firma de documentos del préstamo** | RF-17 a RF-20, RF-24 (doble firma + PDF) | Obligatorio · Sesión 4 |
| **Nómina y reportes** | RF-21 a RF-23 | Obligatorio/Deseable · Sesión 5 |
| **Reglas de negocio** | RN-01 a RN-11 → **todas viven en la capa de Servicio** | Transversal |

---

## 2. Arquitectura (separación por capas)

```
┌─────────────────────────────────────────────────────────────────────┐
│  PRESENTACIÓN — Angular (Páginas / Componentes standalone)          │
│  Componentes → Servicios (HttpClient + signals) → API REST          │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTP/JSON  (REST)
┌──────────────────────────────▼──────────────────────────────────────┐
│  BACKEND — Spring Boot                                              │
│                                                                     │
│  ┌──────────────┐   ┌──────────────────────┐   ┌─────────────────┐  │
│  │  CONTROLLER  │──▶│  SERVICE             │──▶│  REPOSITORY     │  │
│  │  (HTTP/DTO)  │   │  ★ REGLAS DE NEGOCIO │   │  (JPA/Hibernate)│  │
│  │  sin lógica  │   │  RN-01 … RN-11       │   │  sin lógica     │  │
│  └──────────────┘   └──────┬───────────────┘   └────────┬────────┘  │
│                            │                            │           │
│              ┌─────────────▼──────────┐    ┌────────────▼────────┐  │
│              │ WhatsAppService        │    │ MySQL (BD `fem`)    │  │
│              │ (Twilio|CallMeBot|Simulado) │    │                     │  │
│              └────────────────────────┘    └─────────────────────┘  │
│              ┌────────────────────────┐                             │
│              │ PdfService (OpenPDF)   │                             │
│              └────────────────────────┘                             │
└─────────────────────────────────────────────────────────────────────┘
```

**Regla de oro (la que más puntúa):** *una regla de negocio (RN) vive en una sola clase de servicio y es invocada aunque el dato llegue por otra vía.* El Controller solo recibe/responde HTTP; el Repository solo persiste. Si mañana cambias la UI o agregas un job programado, las RN no se tocan.

**Por qué así:** testeo aislado (probar `PrestamoService` sin HTTP ni BD), cambio de BD sin tocar la lógica, y el evaluador encuentra cada RN en un archivo concreto.

---

## 3. Estructura del repositorio (monorepo)

```
fem-fondo-empleados/
├── README.md                     ← descripción, instalación, capturas
├── docs/
│   ├── modelo-er.png             ← diagrama entidad-relación
│   └── evidencias-otp/           ← capturas del flujo OTP
├── sql/
│   ├── script-creacion.sql       ← todas las tablas + datos de prueba
│   └── consultas.sql             ← las 4 consultas de la sección 6.2
├── backend/                      ← Spring Boot (proyecto Maven)
│   ├── pom.xml
│   └── src/main/java/co/sena/fem/
│       ├── FemApplication.java
│       ├── controller/           ← solo HTTP (DTOs de entrada/salida)
│       ├── service/              ★ reglas de negocio (RN-01..RN-11)
│       │   └── impl/             ← WhatsAppService: Twilio / CallMeBot / Simulado
│       ├── repository/           ← interfaces JPA (DAO)
│       ├── model/                ← entidades JPA (tablas)
│       ├── dto/                  ← objetos de entrada/salida
│       ├── exception/            ← errores en español + @ControllerAdvice
│       └── config/               ← CORS, propiedades (WhatsApp, etc.)
│   └── src/main/resources/
│       ├── application.properties   (sin secretos: usa variables de entorno)
│       └── db/                       (datos de prueba opcionales)
└── frontend/                     ← Angular (proyecto Angular CLI)
    ├── angular.json / package.json
    └── src/
        ├── main.ts / index.html
        ├── proxy.conf.json       ← proxy /api → localhost:8080 (evita CORS)
        └── app/
            ├── app.routes.ts     ← rutas de las páginas
            ├── app.component.*   ← layout con sidebar
            ├── core/             ← interceptor HTTP y configuración
            ├── services/         ← un servicio por módulo (HttpClient + signals)
            ├── models/           ← interfaces (DTOs)
            ├── components/       ← OtpInput, DataTable, EstadoBadge, Modal…
            └── pages/            ← una página por pantalla (ver sección 9)
```

**Por qué un monorepo:** el taller pide **un solo repositorio** en GitHub con todo el código organizado por capas.

---

## 4. Modelo de datos

### 4.1 Diagrama entidad-relación

```mermaid
erDiagram
    CARGO ||--o{ EMPLEADO : "ocupa"
    EMPLEADO ||--o| AFILIACION : "se afilia"
    EMPLEADO ||--o{ PRESTAMO : "solicita"
    TIPO_PRESTAMO ||--o{ PRESTAMO : "clasifica"
    PRESTAMO ||--o{ PLAN_PAGO : "genera"
    PRESTAMO ||--o{ FIRMA : "firma"
    EMPLEADO ||--o{ SOLICITUD_ACTUALIZACION : "pide cambio"
    SOLICITUD_ACTUALIZACION ||--o{ FIRMA : "firma"
    AFILIACION ||--o{ APORTE : "registra"
    EMPLEADO ||--o{ DESCUENTO_NOMINA : "descuento"
    PRESTAMO ||--o{ DESCUENTO_NOMINA : "descuenta cuota"
```

### 4.2 Tablas — las dadas por el taller

`cargo`, `empleado`, `tipo_prestamo`, `prestamo`, `firma` están definidas en el PDF (sección 6 y 5.2). **Respétalas tal cual** (nombres de campo, tipos y restricciones): son las que se evalúan.

### 4.3 Tablas que debes crear (TAREA 1 del taller) + una propuesta extra

| Tabla | Campos clave | Notas |
|---|---|---|
| **`afiliacion`** | `id_afiliacion` PK · `id_empleado` **UNIQUE** FK · `fecha_afiliacion` DATE · `aporte_mensual` DECIMAL(12,2) · `saldo_ahorro` DECIMAL(12,2) DEFAULT 0 · `activo` BOOLEAN | **UNIQUE en `id_empleado`** = un empleado solo puede estar afiliado una vez (RF-05). `saldo_ahorro` se actualiza en cada aporte (RF-06). |
| **`plan_pago`** | `id_cuota` PK · `id_prestamo` FK · `numero` INT · `fecha_vencimiento` DATE · `saldo_inicial` · `interes` · `abono` · `cuota` · `saldo_final` · `estado` VARCHAR(10) `pendiente/pagado` · `fecha_pago` DATE NULL | Una fila por mes. Se genera en el Service con el sistema francés (ver §7.1). `UNIQUE(id_prestamo, numero)`. |
| **`firma`** | (ya definida en el PDF) · **agrega** `intentos` INT DEFAULT 0 | `intentos` sostiene la **RN-11** (3 fallos → reenviar código). |
| **`descuento_nomina`** | `id_descuento` PK · `periodo` VARCHAR(7) `'2026-11'` · `id_empleado` FK · `tipo` VARCHAR(10) `aporte/cuota` · `id_prestamo` FK **NULL** · `monto` DECIMAL(12,2) · `generado_el` DATETIME | El `id_prestamo` es opcional: el descuento del **aporte** no apunta a préstamo (como dice el PDF). |
| **`aporte`** *(propuesta)* | `id_aporte` PK · `id_afiliacion` FK · `periodo` VARCHAR(7) · `monto` DECIMAL(12,2) · `fecha_registro` DATETIME | **Por qué la propongo:** el PDF solo pide 4 tablas, pero RF-06 (registrar aportes, sesión 2) y RF-21 (generar nómina, sesión 5) son momentos distintos. Sin esta tabla tendrías que meter aportes en `descuento_nomina` desde la sesión 2 y mezclar dos conceptos. Con `aporte` el saldo de ahorro es `SUM(aportes)` y queda historial limpio. Es una tabla extra permitida («el aprendiz completa las tablas restantes»). |
| **`solicitud_actualizacion`** *(propuesta)* | `id_actualizacion` PK · `id_empleado` FK · `datos_nuevos` TEXT (JSON con los campos modificados) · `estado` VARCHAR(12) `pendiente/firmada/aplicada/rechazada` · `creado_el` · `aplicado_el` NULL | **Por qué:** RF-13 dice que el cambio queda «pendiente de firma» y RN-07 que **solo se aplica cuando el empleado firma**. Hace falta dónde guardar el cambio *antes* de aplicarlo. La `firma` apunta aquí con `doc_tipo='actualizacion_datos'` y `referencia_id=id_actualizacion`. Al firmar, el Service copia `datos_nuevos` sobre la tabla `empleado`. |

**Índices útiles:** `empleado(documento)` y `empleado(celular)` ya son UNIQUE (RN-01); agregar índice en `prestamo(estado)`, `prestamo(id_empleado)` y `descuento_nomina(periodo)`.

---

## 5. API REST (contrato backend ⇄ frontend)

Todas bajo `/api`, respuestas JSON. Errores: `{ "mensaje": "Texto en español", "campo": "..." }` con código HTTP (400 validación, 404 no existe, 409 conflicto de negocio, 422 regla de negocio).

### 5.1 Empleados y cargos (Sesión 1)
| Método | Ruta | Descripción | RF/RN |
|---|---|---|---|
| GET/POST | `/api/cargos` | Listar / crear cargo | RF-02 |
| PUT/DELETE | `/api/cargos/{id}` | Editar / inactivar cargo | RF-02 |
| GET | `/api/empleados?buscar=&pagina=` | Listar y buscar por documento o apellido | RF-03 |
| POST | `/api/empleados` | Registrar empleado | RF-01 |
| GET/PUT | `/api/empleados/{id}` | Consultar / editar | RF-03 |
| PATCH | `/api/empleados/{id}/inactivar` | Borrado lógico (`activo=false`) | RF-04 |
| GET | `/api/empleados/{id}/estado-cuenta` | Saldo de ahorro + préstamos vigentes | RF-07 |

### 5.2 Fondo: afiliación y aportes (Sesión 2)
| Método | Ruta | Descripción | RF |
|---|---|---|---|
| GET/POST | `/api/afiliaciones` | Listar afiliados / afiliar empleado | RF-05 |
| POST | `/api/aportes` | Registrar aporte del período → actualiza `saldo_ahorro` | RF-06 |
| GET | `/api/aportes?periodo=` | Aportes de un período | RF-06 |
| GET/POST/PUT/DELETE | `/api/tipos-prestamo` | Parametrizar (monto/plazo/tasa máximos) | RF-08 |

### 5.3 Préstamos (Sesión 3)
| Método | Ruta | Descripción | RF/RN |
|---|---|---|---|
| GET | `/api/prestamos/simular?tipoId=&monto=&plazo=` | **Cuota en vivo** sin guardar (para el formulario) | RF-09 |
| POST | `/api/prestamos` | Solicitar: calcula cuota, valida RN-02/04/05 → `solicitado` | RF-09, RF-10 |
| GET | `/api/prestamos?estado=&empleado=` | Listar (filtros para reportes) | RF-23 |
| GET | `/api/prestamos/{id}` | Detalle + firmas | — |
| GET | `/api/prestamos/{id}/plan-pago` | Tabla de amortización | RF-11 |
| PATCH | `/api/prestamos/{id}/descuento-nomina` | Marcar/desmarcar libranza | RF-12 |

### 5.4 Firma OTP y actualizaciones (Sesión 4)
| Método | Ruta | Descripción | RF/RN |
|---|---|---|---|
| POST | `/api/actualizaciones` | Editar datos → crea cambio **pendiente de firma** | RF-13 |
| GET | `/api/actualizaciones?estado=` | Cola de cambios pendientes | RF-13 |
| POST | `/api/documentos/{docTipo}/{refId}/firmantes/{firmante}/otp` | Genera OTP, guarda `firma`, envía por WhatsApp | RF-14, RF-16, RF-18, RF-19, RN-06 |
| POST | `/api/firmas/validar` | `{docTipo, referenciaId, firmante, codigo}` → valida y firma | RF-15, RF-20, RN-07, RN-08, RN-11 |
| GET | `/api/firmas?docTipo=&ref=` | Estado de las firmas de un documento | RF-16 |
| GET | `/api/prestamos/{id}/documento.pdf` | Pagaré **firmado** exportado a PDF | RF-24 |

### 5.5 Nómina y reportes (Sesión 5)
| Método | Ruta | Descripción | RF/RN |
|---|---|---|---|
| POST | `/api/nomina/descuentos/generar` | `{periodo}` → aporte + cuotas de préstamos **aprobados** | RF-21, RN-09 |
| GET | `/api/nomina/descuentos?periodo=` | Descuentos por empleado + total del período | RF-22 |
| GET | `/api/reportes/prestamos?tipo=&estado=` | Préstamos por tipo y estado | RF-23 |
| GET | `/api/reportes/recaudado?periodo=` | Total recaudado por tipo | RF-22/23 |

---

## 6. Reglas de negocio → dónde vive cada una

| RN | Regla | Clase | Método (idea) |
|---|---|---|---|
| RN-01 | Documento y celular únicos | `EmpleadoService` + BD | `registrar()` → catch de `DataIntegrityViolationException` → «El documento ya está registrado» |
| RN-02 | Solo activo y afiliado solicita préstamo | `PrestamoService` | `solicitar()` → valida `activo && afiliacion != null` |
| RN-03 | Cuota = amortización de cuota fija | `AmortizacionService` (o método estático) | `calcularCuota(monto, tasaMensual, plazo)` → fórmula §7.1 |
| RN-04 | Monto/plazo ≤ parámetros del tipo | `PrestamoService` | `solicitar()` → valida contra `tipoPrestamo` |
| RN-05 | aporte + cuotas ≤ **50 % del salario** | `PrestamoService` | `validarCapacidad(empleado, nuevaCuota)` → **antes** de aprobar |
| RN-06 | OTP aleatorio, 1 solo uso, expira 10 min | `FirmaService` | `generarOtp()` / `validarOtp()` (compara hora actual vs `enviado_el`) |
| RN-07 | Cambio de datos solo se aplica si el empleado firma | `ActualizacionService` | `aplicar(id)` → **solo** llamado desde `FirmaService` tras validar OTP |
| RN-08 | Préstamo APROBADO = firma empleado **Y** gerente | `FirmaService` | `validarOtp()` → si las 2 firmas están `firmado` → `prestamo.estado = 'aprobado'` |
| RN-09 | Nómina solo descuenta préstamos aprobados | `NominaService` | `generar(periodo)` → filtra `estado='aprobado'` |
| RN-10 | Préstamos, firmas y descuentos **no se eliminan** | `Repository` | **No** exponer `DELETE` para esas entidades (historial) |
| RN-11 | Código incorrecto/vencido no firma; 3 fallos → reenvío | `FirmaService` | `validarOtp()` → incrementa `intentos`; si `>= 3` genera código nuevo y reenvía |

**Por qué en el Service:** el taller lo evalúa literal («Arquitectura y reglas de negocio: capas separadas; reglas en el servicio»). Nada de `if` de negocio en Controllers ni en componentes Angular.

---

## 7. Motor de cálculo

### 7.1 Cuota mensual — sistema francés (cuota fija)
```
i = tasa mensual en decimal   (1.2 % → 0.012)
n = plazo en meses

cuota = monto · i / ( 1 − (1 + i)^(−n) )
```
**Plan de pagos mes a mes:**
```
saldo = monto
para cada mes m = 1..n:
    interes  = saldo · i
    abono    = cuota − interes      (el último mes: abono = saldo, para que saldo quede en 0)
    saldo    = saldo − abono
    guardar(id_prestamo, m, fecha_vencimiento, saldo_inicial, interes, abono, cuota, saldo)
```
⚠️ **Cuidado con el último mes:** redondeo de decimales; fuerza `saldo_final = 0` en la última cuota.

### 7.2 Capacidad de endeudamiento (RN-05)
```
aporte_mensual + Σ cuotas de préstamos vigentes (con las dos firmas)  ≤  0.50 · salario
```
Se valida **antes** de crear/aprobar el préstamo. Si falla → HTTP 422 con mensaje en español: *«La cuota supera el 50 % del salario del empleado (tope: $X)»*.

### 7.3 OTP (RN-06, RN-11)
```java
// generar
String codigo = String.format("%06d", new SecureRandom().nextInt(1_000_000));
// guardar firma(doc_tipo, referencia_id, firmante, codigo, enviado_el=ahora, intentos=0)
// enviar por WhatsApp: "Su codigo FEM es: " + codigo

// validar al firmar
if (!codigoIngresado.equals(firma.getCodigoOtp())) → error "Codigo incorrecto" (+ intentos++)
if (ChronoUnit.MINUTES.between(firma.getEnviadoEl(), now) > 10) → error "Codigo vencido"
firma.setEstado("firmado"); firma.setFirmadoEl(now);
```
Usa `SecureRandom` (no `Random`): es un código de seguridad.

---

## 8. Flujo de firma OTP (el corazón del taller)

```mermaid
sequenceDiagram
    participant R as Responsable FEM
    participant UI as Angular (página)
    participant S as PrestamoService/FirmaService
    participant W as WhatsAppService
    participant E as Empleado
    participant G as Gerente

    R->>UI: Crea préstamo / edita datos
    UI->>S: POST /prestamos (queda "solicitado" / cambio "pendiente")
    S->>UI: OK
    UI->>S: POST .../otp (firmante=empleado)
    S->>S: genera código 6 dígitos, guarda firma, inicia 10 min
    S->>W: enviar(celular, codigo)
    W-->>E: WhatsApp: "Su codigo FEM es 482913"
    E->>UI: Ingresa el código
    UI->>S: POST /firmas/validar
    S-->>UI: firma registrada (o error en español)
    Note over S: Préstamo: ahora falta la gerente
    UI->>S: POST .../otp (firmante=gerente)
    S-->>G: WhatsApp con su código
    G->>UI: Ingresa su código
    UI->>S: POST /firmas/validar
    S->>S: ¿empleado ✓ y gerente ✓? → prestamo.estado = "aprobado"
    S-->>UI: "Préstamo aprobado con las dos firmas"
```

**Máquina de estados del préstamo:**
```
solicitado ──(2 firmas)──▶ aprobado ──(primer descuento nómina)──▶ en_pago ──(todas las cuotas pagadas)──▶ pagado
```
**Modo simulado (Plan B del taller):** `WhatsAppService` en modo `simulado` escribe el código en el log y lo devuelve en la respuesta (`{ "codigoSimulado": "482913" }`) para que la página lo muestre en pantalla. **El flujo completo (generar, vigencia, validar, doble firma) es idéntico**: solo cambia quién entrega el mensaje. Se activa con `FEM_WHATSAPP_PROVIDER=simulado|callmebot`.

---

## 9. Vistas Angular (las IU)

### 9.1 Base del frontend
- **Rutas** declaradas en `app.routes.ts` con **componentes standalone** y layout con sidebar (`AppComponent`): Dashboard, Empleados, Fondo, Préstamos, Firmas, Nómina, Reportes.
- **Servicios inyectables** por módulo (patrón singleton, `providedIn: 'root'`): `EmpleadoService`, `PrestamoService`, `FirmaService`, `NominaService`, `UiService` (toasts/cargando). Estado con **signals** (Angular moderno); RxJS solo para lo necesario.
- **Capa `src/app/services/`**: un servicio por módulo sobre `HttpClient`, con **interceptor funcional de errores** (`HttpErrorResponse`) que muestra el `mensaje` en español con SweetAlert2 (nunca errores crudos en consola para el usuario).
- **Naming:** página = `empleados.page.ts` (clase `EmpleadosPage`); componente reutilizable = `otp-input.component.ts` (clase `OtpInputComponent`).

### 9.2 Catálogo de páginas

| Ruta | Página | Componentes clave | RF |
|---|---|---|---|
| `/` | `DashboardPage` | tarjetas: total afiliados, préstamos pendientes de firma, recaudado del mes | — |
| `/empleados` | `EmpleadosPage` | buscador (documento/apellido), tabla, botón inactivar (confirmación) | RF-03, RF-04 |
| `/empleados/nuevo` | `EmpleadoFormPage` | formulario validado (documento, celular únicos) | RF-01, RF-02 |
| `/empleados/:id/editar` | `EmpleadoFormPage` (modo edición) | al guardar → **crea solicitud pendiente de firma** y dispara OTP | RF-13 |
| `/empleados/:id/estado-cuenta` | `EstadoCuentaPage` | saldo de ahorro + préstamos vigentes + % de cuotas sobre salario | RF-07 |
| `/cargos` | `CargosPage` | CRUD parametrización | RF-02 |
| `/afiliacion` | `AfiliacionesPage` | lista de afiliados + modal «Afiliar empleado» | RF-05 |
| `/aportes` | `AportesPage` | registrar aporte por período (empleado + mes + monto) | RF-06 |
| `/tipos-prestamo` | `TiposPrestamoPage` | tabla editable (monto máx, plazo máx, tasa) | RF-08 |
| `/prestamos` | `PrestamosPage` | filtros por estado/empleado, badge de estado, botón «Ver plan» | RF-23 |
| `/prestamos/nuevo` | `PrestamoSolicitudPage` | selector tipo + monto + plazo → **simulador de cuota en vivo** + semáforo de capacidad de endeudamiento | RF-09, RF-10 |
| `/prestamos/:id` | `PrestamoDetallePage` | datos, **tabla de amortización**, estado de firmas (2 bloques), botones «Enviar código al empleado / a la gerente», botón «Descargar PDF» | RF-11, RF-12, RF-17 a RF-20, RF-24 |
| `/firmar` | `FirmarPage` | pantalla OTP: 6 dígitos, **contador 10:00**, botón reenviar (3 intentos), mensaje claro de error | RF-15, RF-18, RF-19 |
| `/actualizaciones` | `ActualizacionesPage` | cola de cambios pendientes (qué campo cambió, estado) | RF-13 a RF-16 |
| `/nomina` | `NominaPage` | selector de período → «Generar descuentos» (con confirmación) | RF-21 |
| `/nomina/:periodo` | `NominaReportePage` | tabla por empleado (aporte + cuotas), total recaudado | RF-22 |
| `/reportes` | `ReportesPage` | préstamos por tipo/estado + recaudado por tipo | RF-23 |

### 9.3 Componentes reutilizables
- `OtpInputComponent`: casillas de 6 dígitos con autocompletado, pegado desde portapapeles y cuenta regresiva (control de formulario reactivo).
- `DataTableComponent`: tabla con paginación y estado vacío.
- `EstadoBadgeComponent`: color por estado (`solicitado` gris, `aprobado` verde, `en_pago` azul, `pagado` oscuro).
- `ModalFormComponent` + `ConfirmDialogComponent` (SweetAlert2).
- `PlanPagoTableComponent`: tabla de amortización con totales (interés total, saldo total).

### 9.4 UX del OTP (lo que se ve en la demo)
1. Botón «Firmar con código» → modal: *«Se enviará un código de 6 dígitos al celular terminado en XXXX»* → Confirmar.
2. En modo simulado aparece el código en pantalla (evidencia para la captura).
3. Componente `OtpInputComponent` con contador `09:59…00:00`.
4. Error → SweetAlert en español («Código incorrecto. Intento 1 de 3»).
5. Éxito → badge de firma en verde con fecha/hora; si faltan firmas, botón para el siguiente firmante; si están las dos → *«Préstamo APROBADO»*.

---

## 10. Seguridad y configuración (requisitos del taller)

| Requisito | Cómo se cumple |
|---|---|
| «El código OTP y las credenciales de la BD no se escriben fijos en el código» | Backend: `application.properties` con **variables de entorno** (`${FEM_DB_USER}`, `${FEM_WHATSAPP_APIKEY}`). Frontend: `src/environments/environment.ts` (con `environment.prod.ts`) conteniendo solo la URL de la API — nunca secretos. Los datos sensibles **van en `.gitignore`**; se entrega un `.env.example`. |
| «Consultas parametrizadas; prohibido concatenar SQL» | JPA/Hibernate parametriza todo. **Prohibido** `@Query` con concatenación de strings; para búsquedas dinámicas usa `Specification` o `LIKE CONCAT(:param, '%')`. |
| «Mensajes de error en español y comprensibles» | `@RestControllerAdvice` + `ManejadorDeExcepcionesGlobal` mapea excepciones a `{mensaje}` en español. En Angular: **interceptor funcional de `HttpClient`** → SweetAlert2. |
| CORS | En dev, **proxy de Angular** (`proxy.conf.json` → `/api` → `http://localhost:8080`, se sirve con `ng serve --proxy-config proxy.conf.json`) evita CORS; en producción, la config de CORS de Spring solo permite el origen del frontend. |
| Roles (opcional, no exigido) | El taller no pide login. Si quieres puntaje extra: login simple con 2 roles (`GERENTE`, `OPERADOR`) usando Spring Security + JWT + *route guards* en Angular. **Ojo:** no lo intentes en la sesión 4, es riesgo. |

---

## 11. Cronograma por sesión (5 × 4 h)

### Sesión 1 — Modelo de datos y CRUD de empleados
- [ ] Dibujar el ER a mano (el taller lo pide) → pasarlo a `/docs/modelo-er.png`
- [ ] BD `fem` en phpMyAdmin + `sql/script-creacion.sql` (tablas dadas + `afiliacion`, `plan_pago`, `firma`, `descuento_nomina`, `aporte`, `solicitud_actualizacion`) + datos de prueba (4 tipos de préstamo del PDF, cargos, 6 empleados)
- [ ] Arrancar Spring Boot: proyecto Maven desde `start.spring.io` (web, data-jpa, validation, mysql) → abrir en NetBeans
- [ ] Entidades + Repositorios de `cargo` y `empleado`
- [ ] `EmpleadoService` (RN-01, borrado lógico) + `EmpleadoController`
- [ ] Frontend Angular: `ng new frontend`, layout con sidebar, rutas standalone, `EmpleadosPage` con búsqueda y `EmpleadoFormPage`
- **Meta:** CRUD de empleados y cargos funcionando de punta a punta.

### Sesión 2 — Fondo y parametrización de préstamos
- [ ] `AfiliacionService` (afiliar; UNIQUE por empleado) + `AporteService` (actualiza `saldo_ahorro`)
- [ ] Páginas `AfiliacionesPage`, `AportesPage`, `EstadoCuentaPage` (RF-07)
- [ ] CRUD `tipo_prestamo` (RF-08) + página `TiposPrestamoPage`
- [ ] Arrancar `AmortizacionService` (fórmula §7.1) — validado en tiempo de ejecución
- **Meta:** afiliación, aportes y tipos de préstamo listos.

### Sesión 3 — Préstamos y amortización
- [ ] `PrestamoService.solicitar()`: RN-02, RN-03, RN-04, **RN-05** → estado `solicitado`
- [ ] Generación de `plan_pago` (RF-11) + endpoint de simulación para el formulario
- [ ] Páginas `PrestamosPage`, `PrestamoSolicitudPage` (simulador en vivo + semáforo de endeudamiento), `PrestamoDetallePage` con tabla de amortización
- [ ] Marcador de libranza (RF-12)
- **Meta:** solicitud con cálculo de cuota, plan de pagos y capacidad de endeudamiento.

### Sesión 4 — Firma OTP por WhatsApp y doble firma ⭐ (la sesión clave)
- [ ] Tablas `firma` y `solicitud_actualizacion` + `FirmaService` (RN-06, RN-11)
- [ ] `WhatsAppService` con implementación **simulada**, **CallMeBot** y **Twilio** (Anexo A.1) — cambiar con una propiedad
- [ ] `ActualizacionService` (RF-13 → RF-16, RN-07): el cambio solo se aplica al firmar
- [ ] `PrestamoService`: doble firma → **RN-08** → `aprobado`
- [ ] `PdfService` con OpenPDF: pagaré con datos, plan de pagos y bloque de firmas (nombre, fecha/hora, código) → RF-24
- [ ] Páginas `FirmarPage` (componente `OtpInputComponent` + contador), `ActualizacionesPage`, botones de OTP en `PrestamoDetallePage`
- **Meta:** actualización de datos firmada y préstamo aprobado con las dos firmas.

### Sesión 5 — Nómina, reportes y entrega
- [ ] `NominaService.generar(periodo)`: RN-09 (solo aprobados) + idempotencia (no duplicar un período ya generado)
- [ ] Páginas `NominaPage`, `NominaReportePage` (RF-22), `ReportesPage` (RF-23)
- [ ] `sql/consultas.sql` con las 4 consultas de la sección 6.2 del PDF
- [ ] `README.md`: descripción, requisitos, instalación paso a paso, capturas
- [ ] Evidencias: capturas OTP, PDF firmado dentro del repo, historial de commits
- [ ] Ensayo de la sustentación de 10 minutos (¿dónde vive cada RN? demo de doble firma)
- **Meta:** descuentos por nómina, reportes, README y entrega.

---

## 12. Estrategia Git (mínimo 12 commits descriptivos)

Rama `main` desde el inicio; commits al cierre de cada tarea (nunca todo al final):

1. `chore: inicializar repositorio y estructura de carpetas`
2. `feat: crear script SQL con modelo de datos completo y datos de prueba`
3. `feat: agregar entidades y repositorios de cargo y empleado`
4. `feat: implementar CRUD de empleados con borrado lógico`
5. `feat: construir páginas de empleados y cargos en Angular`
6. `feat: agregar afiliación y registro de aportes con saldo`
7. `feat: parametrizar tipos de préstamo`
8. `feat: calcular cuota con amortización francesa y plan de pagos`
9. `feat: validar capacidad de endeudamiento en solicitud de préstamo`
10. `feat: implementar generación y envío de código OTP por WhatsApp`
11. `feat: aplicar doble firma y aprobar préstamo`
12. `feat: exportar pagaré firmado a PDF`
13. `feat: generar descuentos por nómina del período`
14. `docs: agregar README con capturas y evidencias OTP`

---

## 13. Matriz: criterios de evaluación → dónde se cumple

| Criterio | Peso | Dónde queda |
|---|---|---|
| Modelo de datos y script SQL | 15 % | `sql/script-creacion.sql` + ER en `/docs` |
| CRUD empleados, afiliación, préstamos | 20 % | Secciones 5.1-5.3 + páginas §9.2 |
| Cálculo de cuota y plan de pagos | 15 % | `AmortizacionService` (§7.1) + RN-05 (§7.2) |
| Firma OTP, doble firma y PDF | 20 % | `FirmaService` (§7.3, §8) + `PdfService` + `FirmarPage` |
| Descuentos por nómina y reportes | 10 % | `NominaService` + páginas `/nomina`, `/reportes` |
| **Arquitectura y reglas de negocio** | 10 % | Diagrama §2 + tabla RN→Service §6 |
| Documentación y uso de Git | 5 % | README + tabla §12 |
| Sustentación | 5 % | Preparada en sesión 5 (§11) |

---

## 14. Entregables (checklist final)

- [ ] Código fuente completo y funcional, organizado por capas (§3)
- [ ] `sql/script-creacion.sql` + `sql/consultas.sql` (4 consultas de la sección 6.2)
- [ ] Modelo entidad-relación (imagen o PDF) en `/docs`
- [ ] `README.md` con descripción, requisitos, instalación y capturas
- [ ] Evidencia del flujo OTP (capturas de envío y firma, o del log si se simuló)
- [ ] Documento del préstamo firmado exportado en PDF, dentro del repo
- [ ] ≥ 12 commits descriptivos en GitHub
- [ ] Sustentación de 10 minutos: explicar dónde quedó cada RN y demostrar la doble firma

---

## 15. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| JDK 24 muy nuevo para algunas libs | En `pom.xml`: `<java.version>21</java.version>` (compila con `--release 21` usando tu JDK 24). |
| Arranque de MySQL | MySQL vive en **XAMPP**: arrancar «MySQL» en XAMPP Control Panel antes de correr el backend. |
| Confusión SSMS ⇄ MySQL | phpMyAdmin (`http://localhost/phpmyadmin`) para `fem`. SSMS es solo SQL Server. |
| WhatsApp real (apikey) | Empezar en **modo simulado** (siempre funciona para la demo); CallMeBot solo al final si da tiempo. |
| Licencia iText (AGPL) | Usar **OpenPDF** (LGPL). |
| Redondeos en la última cuota | Forzar `saldo_final = 0` en la cuota `n` y probar con los 4 tipos de préstamo. |
| Duplicar nómina al regenerar | Validar en `NominaService` si ya existe el período → responder «El período 2026-11 ya fue generado». |
| Tildes/ñ en el PDF | OpenPDF con codificación Latin-1 resuelve acentos; prueba con «Vehículo» y «Libranza». |
| Angular CLI vs Node 24 | Usa la última versión estable de Angular CLI (soporta Node 24); si `ng new` queja, actualiza con `npm i -g @angular/cli@latest`. |

---

## 16. Primeros pasos (cuando le des al «play»)

1. `git init` + crear repo privado en GitHub (commit 1).
2. Crear BD `fem` en phpMyAdmin y el `sql/script-creacion.sql` completo (commit 2).
3. Proyecto Spring Boot desde `start.spring.io` → abrir en NetBeans (commit 3).
4. Frontend Angular: `npm i -g @angular/cli` y `ng new frontend --style=scss --routing` en `/frontend` (commit 4).
5. Primer CRUDD de empleados de punta a punta: BD → Repository → Service → Controller → página Angular.

---

*Plan preparado para Juanda · Jarvis ⚡ — «Antes de programar, dibuje el modelo de datos y el flujo de la firma. La lógica se escribe después.» (taller, §11)*
