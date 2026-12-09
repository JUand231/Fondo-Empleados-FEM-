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
| Desarrolladora 2 | [@devSofia](https://github.com/devSofia) |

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
├── docs/       ← plan de desarrollo, diseño de interfaz, modelo ER y evidencias
└── README.md
```

## Puesta en marcha

1. Iniciar **MySQL** desde el XAMPP Control Panel.
2. Crear la base de datos `fem` (collation `utf8mb4_general_ci`) y ejecutar
   `sql/script-creacion.sql` desde phpMyAdmin.
3. **Backend:** abrir `backend/` en NetBeans y ejecutar (`mvnw spring-boot:run`) → `http://localhost:8080`.
4. **Frontend:** `cd frontend && npm start` → `http://localhost:4200`
   (`npm start` ya enruta `/api` al backend con `proxy.conf.json`).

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

Ver `backend/.env.example`.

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

## Estado del proyecto

| Módulo | Estado |
|---|---|
| Modelo de datos (10 tablas + 4 consultas) | ✅ `sql/` |
| Entidades JPA y repositories de `cargo`/`empleado` | ✅ |
| Services de `cargo`/`empleado` (CRUD, RN-01, RF-03) | ✅ |
| Controllers `/api/empleados`, `/api/cargos` + `@RestControllerAdvice` | ✅ |
| DTOs y respuestas tipadas | ⏳ falta |
| Préstamos, amortización y capacidad (RN-02…RN-05) | ⏳ falta |
| Aportes, afiliación y nómina (RF-05…RF-07, RF-21) | ⏳ falta |
| OTP por WhatsApp y doble firma (RN-06…RN-11) | ⏳ falta |
| PDF del pagaré (OpenPDF) | ⏳ falta |
| Frontend Angular (8 pantallas + design system) | ✅ `frontend/` |
| Modelo entidad-relación en `docs/` | ⏳ falta |
| Capturas de evidencia OTP y PDF firmado | ⏳ falta |

## API REST (contrato previsto)

Todas bajo `/api`; errores en español: `{ "mensaje": "...", "campo": "..." }`.

| Método | Ruta | Uso |
|---|---|---|
| GET/POST | `/api/empleados` | Listar, buscar y registrar |
| PATCH | `/api/empleados/{id}/inactivar` | Borrado lógico |
| GET/POST | `/api/afiliaciones`, `/api/aportes` | Afiliación y aportes |
| GET | `/api/prestamos/simular?monto=&plazo=` | Cuota en vivo |
| GET | `/api/prestamos/{id}/plan-pago` | Tabla de amortización |
| POST | `/api/documentos/{tipo}/{id}/firmantes/{rol}/otp` | Genera y envía OTP |
| POST | `/api/nomina/{periodo}/generar` | Descuentos por nómina |

> **Hoy solo están implementados** `GET/POST/PUT/DELETE /api/empleados` y `/api/cargos`
> (con `?buscar=` para RF-03). El resto es el contrato previsto; mientras no existan,
> el frontend usa datos de demostración.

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
| WhatsApp | CallMeBot (o modo simulado) |

## Entregables (checklist)

- [x] Código fuente completo y organizado por capas
- [x] `sql/script-creacion.sql` + `sql/consultas.sql` (4 consultas)
- [x] `README.md` con descripción, requisitos e instalación
- [ ] Modelo entidad-relación en `/docs`
- [ ] Capturas de evidencia del flujo OTP
- [ ] PDF del préstamo firmado dentro del repo
- [ ] ≥ 12 commits descriptivos en GitHub
- [ ] Capturas en el README
