# Diseño de la interfaz · FEM

> Estética **"light minimal · violeta suave"**: elegante, sobria y luminosa, con más
> profundidad que la primera versión (gradientes suaves, jerarquía clara, estados
> completos y micro-interacciones).
> Pensada para un fondo de empleados: nada estridente, todo legible y con aire.

---

## 1. Principios

1. **Menos es más.** Fondo gris muy claro con lavado violeta, tarjetas blancas de 1 px de
   borde y sombras casi imperceptibles.
2. **Un solo acento.** El violeta `#6c5ce7` aparece solo donde hay una acción o un dato
   destacado; nunca decora. El color siempre significa algo (estado, alerta, énfasis).
3. **Los números mandan.** Montos, cuotas y porcentajes en monoespaciada tabular
   (`JetBrains Mono`) para que las columnas se alineen y se lean de un vistazo.
4. **Feedback en español.** Ningún error técnico llega al usuario: las reglas de negocio
   explican el porqué (ej. *"supera el 50 % (RN-05)"*).
5. **Todo pantalla tiene su estado.** Carga (`cargando`), vacío (`empty`), sin backend
   (`banner`) y error de formulario (`is-invalid` + `invalid-feedback`).
6. **Cuerpo de texto con contraste AA.** Texto principal `#17171d` sobre `#f5f5f8`.

## 2. Paleta y tipografía

| Rol | Token | Valor |
|---|---|---|
| Fondo | `--bg-0` | `#f5f5f8` (+ lavado violeta arriba a la derecha) |
| Tarjeta | `--glass` | `#ffffff`, borde `--glass-border` |
| Acento | `--accent` | `#6c5ce7` · tinte `--accent-soft` · filete `--accent-line` |
| Éxito / aviso / error / info | `--ok` / `--warn` / `--danger` / `--info` | con sus `*-soft` y `*-line` |
| Texto | `--text` / `--text-dim` / `--text-mute` | `#17171d` / `#56566a` / `#8b8b9c` |

| Uso | Fuente |
|---|---|
| Títulos, botones y etiquetas | **Inter** 500/600 con `letter-spacing` negativo |
| Texto corrido | **Inter** 400 |
| Datos numéricos | **JetBrains Mono** (`.mono`) |

Sombra única: `0 1px 3px rgba(17,17,26,.06), 0 10px 28px rgba(17,17,26,.05)`.

## 3. Design system (`frontend/src/styles.css`)

Archivo único con tokens + componentes (presupuesto de estilos por componente:
4 kB aviso / 8 kB error → todo lo compartido vive aquí).

### Estructura y navegación

| Clase | Uso |
|---|---|
| `.shell` `.sidebar` `.main` `.content` | layout de la app (menú fija + zona principal) |
| `.brand` `.nav__group` `.nav__label` `.nav__link.is-active` | menú lateral agrupado (General / Personas / Fondo / Préstamos / Firma y nómina) |
| `.side-card` `.user` `.pulse` | tarjeta informativa y usuario en el pie del menú |
| `.topbar` `.topbar__crumb` `.topbar__fecha` `.status` | barra superior: miga de pan, fecha y estado de la API (en línea / sin conexión / verificando) |
| `.burger` `.scrim` | menú en móvil (off-canvas con velo) |

### Pantalla

| Clase | Uso |
|---|---|
| `.page` `.page-head` `.page-head .kicker` | contenedor y cabecera con antetítulo monoespaciado |
| `.panel` `.panel--flush` `.panel-title` `.dot` `.section-title` | tarjetas de contenido; `--flush` quita el padding para pegar la tabla |
| `.hero` `.hero__kicker/title/sub/actions/aside` | portada del dashboard con degradado violeta y contador de firmas |
| `.kpi-grid` `.kpi` (+ `--ok --warn --info --danger`) | tarjetas de indicador con icon-chip y meta inferior |
| `.banner` `.banner--info` | aviso de backend caído / información destacada |
| `.note` (+ `--ok --warn --danger`) | notas con fondo tintado |
| `.steps` `.step` `.step--done` | flujo aprobatorio de 4 pasos |
| `.kv` `.kv__k` `.kv__v` | pares clave/valor del detalle |
| `.toolbar` `.search` `.seg` | buscador en vivo + control segmentado de filtros |
| `.stack` `.row-between` `.divider` `.empty` | utilidades de composición y estado vacío |

### Datos y estados

| Clase | Uso |
|---|---|
| `.badge-estado` + `--solicitado --aprobado --en_pago --pagado` | estado del préstamo (punto + texto) |
| `.badge-activo` `.badge-inactivo` | estado del empleado |
| `.badge-firmado` `.badge-pendiente` | firma del documento |
| `.firmas-chip` `--ok` | contador `0/2`, `1/2`, `2/2` (RN-08) |
| `.chip` `--accent --ok --warn --mono` | etiquetas cortas (tipo de préstamo, período) |
| `.avatar` `--sm --lg` `.cell-2` `.cell-main` `.cell-actions` | celdas de tabla con avatar e iniciales |
| `.bars` `.bars__row/fill/label/value` | gráfico de cartera por tipo (sin librerías) |
| `.meter` `.meter__fill--ok/warn/danger` | semáforo de capacidad de endeudamiento (RN-05) |
| `.progress-line` | avance de cuotas pagadas del plan |
| `.table-wrap` | scroll horizontal de tablas anchas |
| `.skeleton` | estados de carga con shimmer |
| `.reloj` `.stat` | reloj del OTP y estadísticas de apoyo |

### Formularios y firma

| Clase | Uso |
|---|---|
| `.form-control` `.form-select` `.form-label` `.is-invalid` `.invalid-feedback` | campos con validación en español |
| `.firma` `.firma__head/who/state` `--firmado` | ficha de cada firmante (empleado / gerente) |
| `.otp input` (`:focus`, `.is-filled`, `.is-error`) | casillas de 6 dígitos con anillo violeta |
| `.quick` `.quick__item` `.quick__arrow` | accesos rápidos del dashboard |
| `.btn` `--primary --outline-secondary --ghost-link --white --sm --lg .btn-block` | botones (`.btn-block` lo define el proyecto: Bootstrap 5 ya no lo trae) |

### Animaciones

`.anim-in` con `.anim-1 … .anim-4` (entrada escalonada de los paneles) y `.pulse` para el
estado de la API.

## 4. Pantallas (catálogo de rutas)

| Ruta | Pantalla | Idea principal |
|---|---|---|
| `/` | Dashboard | hero + 4 KPI, cartera por tipo, cola de firmas, flujo OTP y accesos rápidos |
| `/empleados` | Empleados | 3 KPI, buscador en vivo, filtro por estado y acciones editar/inactivar |
| `/empleados/nuevo` · `/empleados/:id/editar` | Formulario de empleado | 2 columnas: datos + "qué valida el formulario" (RN-01) |
| `/cargos` | Cargos | lista y CRUD de cargos con salario base |
| `/fondo` | Fondo y aportes | 3 KPI + registrar aporte + afiliar empleado + tabla de afiliados |
| `/prestamos` | Cartera | 4 KPI, buscador, segmentado por estado, chip de firmas `x/2` |
| `/prestamos/nuevo` | Simulador | cuota en vivo vía `GET /api/prestamos/simular` + medidor RN-05 |
| `/prestamos/:id` | Detalle | datos, fichas de doble firma, plan de amortización y totales |
| `/firmar` | Firma OTP | código de 6 dígitos, contador 10:00, 3 intentos (RN-06/RN-11) |
| `/nomina` | Nómina | vista previa de descuentos (aportes + cuotas) y generación del período |

Todas las pantallas de lectura toleran el backend caído: piden con cabecera
`X-Silencioso`, el interceptor no alerta y la pantalla muestra su `banner` + estado vacío.

## 5. Flujo de firma (la pieza central)

```
[Empleado / Gerente]  →  "Enviar código por WhatsApp"
        │
        ▼
   OTP 6 dígitos (10:00)  ── incorrecto ──▶  intento 1/3 … 3/3 → solicitar código nuevo
        │ correcto (código mostrado en modo demo)
        ▼
   firma registrada (fecha/hora)  ──▶  si faltan firmas: siguiente firmante
        │
        ▼
   PRÉSTAMO APROBADO  (2 de 2 firmas, RN-08)
```

La lógica vive en `frontend/src/app/services/firma.service.ts` (modo demo mientras el
backend no expone OTP): al implementar `/api/.../otp` y `/api/firmas/validar` solo se
cambia el interior del servicio; las pantallas no se tocan.

## 6. Responsive

- **> 1024 px:** sidebar fija + rejillas de 4/3/2 columnas.
- **≤ 1024 px:** sidebar fuera-canvas con botón hamburguesa y velo suave.
- **≤ 760 px:** las rejillas pasan a una columna; las tablas usan scroll horizontal.

## 7. Cómo cambiar el tema

Todo el tema vive en `:root` de `frontend/src/styles.css`. Cambiando 6 variables cambia la
apariencia completa sin tocar ninguna página:

```css
--bg-0      /* fondo general            */
--glass     /* tarjetas                 */
--accent    /* violeta de acento        */
--accent-soft, --accent-line   /* tinte y filete */
--shadow    /* profundidad              */
```
