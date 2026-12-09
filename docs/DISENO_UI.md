# Diseño de la interfaz · FEM

> Estética **"claro minimalista · violeta suave"**: elegante, sobria y luminosa.
> Pensada para un fondo de empleados: nada estridente, todo legible y con aire.

---

## 1. Principios

1. **Menos es más.** Sin halos, sin rejillas, sin degradados llamativos: un fondo gris muy
   claro, tarjetas blancas de 1 px de borde y sombras casi imperceptibles.
2. **Un solo acento.** El violeta `#6c5ce7` aparece solo donde hay una acción o un dato
   destacado; nunca decora. El color siempre significa algo (estado, alerta, énfasis).
3. **Los números mandan.** Montos, cuotas y porcentajes en monoespaciada tabular
   (`JetBrains Mono`) para que las columnas se alineen y se lean de un vistazo.
4. **Feedback en español.** Ningún error técnico llega al usuario: `UiService.success/error/info`
   muestra toasts claros y las reglas de negocio explican el porqué (ej. *"supera el 35 % (RN-05)"*).
5. **Cuerpo de texto con contraste AA.** Texto principal `#17171d` sobre `#f5f5f8`.

## 2. Paleta y tipografía

| Rol | Token | Valor |
|---|---|---|
| Fondo | `--bg-0` | `#f5f5f8` (+ lavado violeta `#efebff` arriba a la derecha) |
| Tarjeta | `--glass` | `#ffffff`, borde `#e8e8ef` |
| Acento | `--accent` | `#6c5ce7` · tinte `#f2efff` · filete `#ded8ff` |
| Éxito / límite / error | `--ok` / `--warn` / `--danger` | `#12a97b` / `#b7791f` / `#d6455e` |
| Texto | `--text` / `--text-dim` / `--text-mute` | `#17171d` / `#56566a` / `#8b8b9c` |

| Uso | Fuente |
|---|---|
| Títulos, botones y etiquetas | **Inter** 500/600 con `letter-spacing` negativo |
| Texto corrido | **Inter** 400 |
| Datos numéricos | **JetBrains Mono** |

Sombra única: `0 1px 3px rgba(17,17,26,.06), 0 10px 28px rgba(17,17,26,.05)` — presente pero
casi invisible; es lo que da la sensación de "limpio".

## 3. Componentes (design system en `frontend/src/styles.scss`)

| Clase | Uso |
|---|---|
| `.glass`, `.glass--line`, `.glass--hot` | tarjetas; `--line` agrega un filete violeta tenue arriba, `--hot` sube 1 px al pasar el mouse |
| `.kpi` | tarjeta de indicador con icon-chip de color |
| `.btn`, `--primary`, `--ghost`, `--danger`, `--sm`, `--block` | botones; el primario es violeta sólido con texto blanco |
| `.badge--grey/cyan/violet/ok/warn/danger` | estados de préstamo, firma y afiliación (fondo tintado + punto) |
| `.meter__fill--ok/warn/danger` | semáforo de capacidad de endeudamiento |
| `.otp input` | casillas de 6 dígitos: foco violeta con anillo suave, relleno verde |
| `.seg` | control segmentado sobre gris con "pastilla" blanca activa |
| `.table-wrap table.data` | tablas: encabezado `#fafafc`, fila resaltada en `#faf9ff` |
| `.page-head .kicker` | antetítulo monoespaciado violeta con filete corto |
| `.toast--ok/error/info` | notificaciones blancas con filete lateral de color |
| `.note`, `--ok`, `--warn` | notas informativas con fondo tintado |
| `.skeleton` | estados de carga con shimmer gris |

## 4. Pantallas

| Ruta | Pantalla | Idea principal |
|---|---|---|
| `/` | Dashboard | 4 KPI, gráfico de recaudación y cola de firmas pendientes |
| `/empleados` | Empleados | buscador + filtros + modal de crear/editar (pide firma OTP) |
| `/fondo` | Fondo y aportes | afiliados, saldo de ahorro y registro de aporte rápido |
| `/prestamos` | Préstamos | cartera con filtros por estado y contador de firmas `x/2` |
| `/prestamos/nuevo` | Simulador | cuota en vivo + medidor de endeudamiento (verde/ámbar/rojo) |
| `/prestamos/:id` | Detalle | tabla de amortización + bloques de doble firma + PDF |
| `/firmar` | Firma OTP | código de 6 dígitos, contador 10:00, 3 intentos |
| `/nomina` | Nómina | genera aportes y cuotas del periodo con confirmación |

## 5. Flujo de firma (la pieza central)

```
[Empleado / Gerente]  →  "Enviar código por WhatsApp"
        │
        ▼
   OTP 6 dígitos (10:00)  ── incorrecto ──▶  intento 1/3 … 3/3 → solicitar código nuevo
        │ correcto (246810 en modo demo)
        ▼
   firma registrada (fecha/hora)  ──▶  si faltan firmas: siguiente firmante
        │
        ▼
   PRÉSTAMO APROBADO  (2 de 2 firmas)
```

## 6. Responsive

- **> 1024 px:** sidebar fija de 250 px + rejillas de 4/3/2 columnas.
- **≤ 1024 px:** sidebar fuera-canvas con botón hamburguesa y velo suave.
- **≤ 760 px:** las rejillas pasan a una columna; las tablas usan scroll horizontal.

## 7. Cómo cambiar el tema

Todo el tema vive en `:root` de `styles.scss`. Cambiando 6 variables cambia la apariencia
completa sin tocar ninguna página:

```css
--bg-0      /* fondo general            */
--glass     /* tarjetas                 */
--accent    /* violeta de acento        */
--accent-soft, --accent-line   /* tinte y filete */
--shadow    /* profundidad              */
```
