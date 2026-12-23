# Manual Detallado para Administración Central
**Sistema Institucional de Seguimiento Hospitalario, Necesidades, Compromisos y Comunicación**

---

## 1. Alcance y responsabilidades del Administrador Central

El **Administrador Central** supervisa la operación consolidada de todos los hospitales y administra la configuración institucional sin intervención técnica en código:
- Monitoreo consolidado en el **Tablero Consolidado** (`/dashboard`) y exportación de reportes `.xlsx`.
- Revisión, seguimiento, cierre y reapertura de **incidencias** de cualquier hospital.
- Emisión de compromisos **descendentes** (hacia hospitales) e **internos** (entre áreas centrales), y validación de cumplimientos.
- Creación y gestión de **grupos institucionales de mensajería**.
- Administración de **hospitales**, **usuarios/roles**, **catálogos configurables** y consulta de la **bitácora de auditoría**.

> **Política de privacidad en mensajería:** el rol de Administrador Central *no* permite leer conversaciones privadas entre terceros; solo puedes consultar conversaciones en las que participas explícitamente.

---

## 2. Tablero Consolidado (`/dashboard`)

Al iniciar sesión como Administrador Central (`admin@institucion.local`), el tablero presenta indicadores reales en tiempo real de toda la red hospitalaria:

![Tablero Consolidado de Administración Central](capturas/09_dashboard_central.png)

### 2.1 Tarjetas KPI y distribución de riesgo
- **Incidencias activas:** total abiertas, cuántas ingresaron hoy (`+n hoy`) y cuántas son de riesgo **Alto / Crítico**.
- **Compromisos vencidos:** compromisos con fecha límite rebasada que no están cumplidos ni cancelados, junto con los próximos a vencer (≤ 3 días) y abiertos.
- **Solicitudes de apoyo:** incidencias activas marcadas por los hospitales como urgentes de apoyo central.
- **Resueltos / Cumplidos:** relación entre incidencias cerradas y compromisos cumplidos.
- **Barra de distribución de riesgo:** muestra la proporción visual de incidencias activas en `Crítico`, `Alto`, `Medio` y `Bajo`.

### 2.2 Semáforo Operativo por Hospital (cálculo objetivo)
El semáforo **no es editable manualmente**; se calcula automáticamente con las siguientes reglas:

| Color / Estado | Condición objetiva |
| :--- | :--- |
| **Rojo (`Crítico / Vencido`)** | El hospital tiene **al menos 1 incidencia activa crítica** o **al menos 1 compromiso vencido**. |
| **Amarillo (`Atención`)** | No está en rojo, pero tiene incidencias activas de riesgo **alto**, compromisos **próximos a vencer (≤ 3 días)** o lleva **más de 7 días sin actividad**. |
| **Verde (`Al corriente`)** | Sin casos críticos/altos activos, sin vencimientos próximos ni vencidos, y con actividad reciente. |

Haz clic en **`Ver ↗`** en cualquier hospital para abrir directamente el listado de incidencias filtrado para ese hospital.

### 2.3 Centro de Atención Prioritaria y Exportación `.xlsx`
- Pestañas rápidas: **Críticos**, **Sin revisar** y **Vencidos** para acceder con un clic a los casos que requieren atención inmediata.
- Botones **`Exportar Incidencias`** y **`Exportar Compromisos`** en la parte superior derecha para descargar libros Excel (`.xlsx`) consolidados con todos los hospitales.

---

## 3. Supervisión y control de Incidencias (`/incidencias`)

1. En **Incidencias**, utiliza el selector de hospital, categoría, riesgo, estado o los chips rápidos (`Riesgo Crítico`, `Riesgo Alto`, `Nuevas`).
2. Al entrar a una incidencia (`/incidencias/[slug]`):
   - **Marcar como revisada:** haz clic en **`Marcar como revisada`** (o registra un seguimiento como administrador). Esto deja constancia de la revisión central y **bloquea** que el hospital pueda cerrar o eliminar esa incidencia por su cuenta.
   - **Cerrar / Reabrir:** puedes cerrar cualquier incidencia activa documentando solución y resultado, o **Reabrir incidencia** cuando haya recurrencia o resolución incompleta (indicando el motivo obligatorio).
   - **Evidencias:** puedes revisar en sitio imágenes y PDFs con **`Vista previa`** o descargarlos.

![Detalle de incidencia y evidencias](capturas/04_detalle_incidencia_rx.png)

---

## 4. Compromisos Descendentes, Internos y Validación (`/compromisos`)

1. Haz clic en **`Nuevo compromiso`** (o **`+ Compromiso vinculado`** desde una incidencia).
2. Puedes emitir compromisos en tres modalidades:
   - **`Descendente (Central → Hospital)`:** asigna una acción obligatoria a un hospital y área/usuario responsable con fecha límite `dd/mm/aaaa`.
   - **`Interno / Administrativo`:** compromete a un área central (puede ir sin hospital).
   - **`Ascendente`:** para registrar solicitudes recibidas.
3. Usa el chip **`Vencidos`** o el filtro **`Vencido (calculado)`** para dar seguimiento a retrasos.
4. En el detalle (`/compromisos/[id]`):
   - Puedes **reprogramar fecha (`dd/mm/aaaa`)** o **reasignar usuario**, quedando guardado el valor anterior en el historial.
   - Cuando un compromiso está marcado como **`Cumplido`**, aparecerá el botón **`Validar cumplimiento`** en la parte superior para registrar la validación formal de Administración Central.

![Detalle de compromiso](capturas/07_detalle_compromiso_rx.png)

---

## 5. Comunicación Institucional y Grupos (`/mensajes`)

- En **Mensajes** (`/mensajes`), haz clic en **`Nuevo`** y selecciona **`Mensaje grupal / institucional`** para enviar comunicados a varios subdirectores, hospitales o áreas a la vez (`Ctrl`/`Cmd + clic` para seleccionar múltiples destinatarios).
- Cada chat muestra primero el **centro de trabajo / hospital** y luego el **tema**, con barra de envío alineada y soporte para adjuntos privados.
- En la cabecera de un chat grupal puedes usar **`+ Participante...`** para agregar nuevos usuarios; el sistema notifica al usuario agregado y registra la acción en auditoría.

![Chat institucional](capturas/08_chat_institucional.png)

---

## 6. Módulos de Administración (`/admin/*`)

### 6.1 Catálogo de Hospitales (`/admin/hospitals`)
Permite dar de alta hospitales (clave, nombre oficial, ubicación, contacto) y activar/desactivar su estado operativo.
> **Efecto de desactivar un hospital:** conserva íntegramente su historial de incidencias, compromisos y archivos, pero **revoca inmediatamente las sesiones activas** de todos los usuarios adscritos a ese hospital.

![Catálogo de Hospitales](capturas/11_admin_hospitales.png)

### 6.2 Usuarios, Roles y Adscripción (`/admin/users`)
Permite crear cuentas nuevas y actualizar en línea su **Rol**, **Hospital adscrito** (o *Central*) y **Estado** (`Activo` / `Inactivo`).
> **Seguridad automática:** al desactivar un usuario o cambiarle de rol/hospital, sus sesiones activas se cierran automáticamente y el cambio (`antes → después`) queda registrado en auditoría.

![Gestión de Usuarios y Roles](capturas/12_admin_usuarios.png)

### 6.3 Catálogos Configurables (`/admin/catalogs`)
Administra **Categorías de incidencias**, **Áreas responsables** y **Tipos de incidencia**.
- Los operadores pueden crear categorías nuevas al vuelo desde el formulario de incidencias; desde este catálogo puedes activar, desactivar o revisar todas las categorías creadas.

### 6.4 Bitácora de Auditoría (`/admin/audit`)
Registro cronológico inmutable de eventos críticos del sistema: inicios/cierres de sesión, altas y cambios en incidencias/compromisos, cargas/vistas previas/descargas de evidencias, cambios de adscripción, altas/bajas de hospitales y cambios en participantes de chat.

![Bitácora de Auditoría](capturas/13_admin_auditoria.png)

---

## 7. Operación técnica y respaldos

Para variables de entorno, despliegue con Node/Docker + HTTPS y comandos de respaldo/restauración, consulta [manual_operativo_y_despliegue.md](file:///home/rishar/Projects/adminhospsvetle/docs/manual_operativo_y_despliegue.md).
