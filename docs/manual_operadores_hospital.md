# Manual Detallado para Operadores Hospitalarios
**Sistema Institucional de Seguimiento Hospitalario, Necesidades, Compromisos y Comunicación**

---

## 1. Introducción, roles y seguridad multi-hospital

Este manual guía paso a paso al personal operativo de cada hospital en el uso diario de la plataforma.

### Perfiles hospitalarios
- **Subdirector Hospitalario:** registra y actualiza incidencias de su hospital, solicita apoyo a administración central (`compromiso ascendente`), atiende compromisos asignados, carga evidencias, usa el chat institucional y puede cerrar o dar de baja lógica incidencias *únicamente mientras administración central no las haya revisado*.
- **Colaborador:** captura y da seguimiento a incidencias y consulta compromisos de su hospital.
- **Consulta:** acceso de solo lectura según su alcance.

### Reglas de aislamiento y privacidad
- **Aislamiento automático:** el sistema asigna automáticamente tu `hospital` en el servidor. Nunca verás incidencias ni archivos de otros hospitales.
- **Privacidad clínica:** queda estrictamente prohibido incluir nombres, expedientes, CURP o fotografías identificables de pacientes en incidencias, comentarios, mensajes o evidencias.

---

## 2. Inicio de sesión y navegación general

### 2.1 Acceso al sistema (`/login`)
1. Abre la dirección institucional en tu navegador e ingresa a `/login`.
2. Escribe tu **Correo institucional** y **Contraseña**.
3. Haz clic en **`Ingresar al sistema`**.

![Pantalla de inicio de sesión](capturas/01_login.png)

> **Si ves un aviso de cuenta o hospital inactivo:** significa que Administración Central desactivó temporalmente el acceso. No se pierde ningún historial, pero deberás solicitar la reactivación a Administración Central.

### 2.2 Estructura de la pantalla
- **Menú lateral izquierdo (oscuro):**
  - **Operación:** *Tablero*, *Incidencias*, *Compromisos*.
  - **Comunicación:** *Mensajes*, *Notificaciones* (con contadores en tiempo real de elementos no leídos).
  - **Pie del menú:** muestra tu nombre, hospital adscrito y el botón **`Cerrar sesión`**.
- **Barra superior:** indica el nombre oficial de tu hospital, tu rol, el botón rápido **`+ Nueva incidencia`** y accesos directos a mensajes y notificaciones.

---

## 3. Tablero Operativo Hospitalario (`/dashboard`)

Al iniciar sesión llegas al **Panel Operativo** de tu hospital, donde ves cifras reales y actualizadas:

![Tablero Operativo del Hospital](capturas/02_dashboard_hospital.png)

- **Accesos rápidos:** **`+ Nueva incidencia`**, **`Mis compromisos`** y **`Mensajes (n)`**.
- **Tarjetas KPI:**
  - *Incidencias activas* (y cuántas son de riesgo Alto/Crítico).
  - *Compromisos vencidos* (y cuántos están próximos a vencer en ≤ 3 días).
  - *Casos resueltos* (y solicitudes de apoyo pendientes).
  - *Avisos y mensajes sin leer*.
- **Listados rápidos:** *Incidencias activas recientes* y *Compromisos urgentes / vencidos*.
- **Exportación Excel:** botones **`Exportar Incidencias`** y **`Exportar Compromisos`** en la esquina superior derecha para descargar un archivo `.xlsx` con los registros de tu hospital.

---

## 4. Módulo de Necesidades e Incidencias (`/incidencias`)

Una **incidencia** documenta un problema, falla o necesidad operativa (ej. falla de equipo médico, desabasto de insumos, fuga hidráulica).

### 4.1 Registrar una nueva incidencia (Modal)
1. En **Incidencias** haz clic en **`Nueva incidencia`** (o **`+ Nueva incidencia`** en la barra superior).
2. Completa los campos del modal:
   - **Categoría:** selecciona una existente. Si necesitas una categoría nueva que no está en el catálogo, haz clic en **`+ Nueva`**, escribe el nombre y presiona **`Crear`**; quedará seleccionada automáticamente sin perder lo que ya capturaste.
   - **Tipo:** ej. *Falla de equipo*, *Desabasto*, *Infraestructura*.
   - **Nivel de riesgo:** `Bajo`, `Medio`, `Alto` o `Crítico`.
   - **Tema, equipo o descripción breve:** título conciso (ej. *Equipo de Rayos X fijo de sala 1 sin emisión*).
   - **Descripción del problema o necesidad:** explica qué ocurre y desde cuándo.
   - **Impacto operativo** y **Acciones iniciales realizadas** *(opcionales pero recomendados)*.
   - **Requiere apoyo de administración central:** marca esta casilla si el problema rebasa la capacidad local del hospital.
3. Haz clic en **`Registrar incidencia`**.

![Modal de captura rápida de incidencia](capturas/03_modal_incidencia_rx.png)

### 4.2 Consultar, filtrar y usar chips rápidos
- En `/incidencias` puedes usar los **chips rápidos** (`Todas`, `Riesgo Crítico`, `Riesgo Alto`, `Nuevas`) o filtrar por texto, categoría, riesgo y estado.
- Cada incidencia abre con una URL segura por **slug** (ej. `/incidencias/hg5-equipo-de-rayos-x-fijo-de-sala-1-sin-emision-a1b2c3`).

### 4.3 Seguimiento cronológico (`/incidencias/[slug]`)
La ficha se divide en **dos columnas**:
- **Columna izquierda:** ficha técnica del problema, **Línea de tiempo de seguimiento** (inmutable: ninguna actualización borra ni edita las anteriores) y el formulario **Agregar actualización** (donde registras avances, obstáculos, apoyo requerido, área involucrada y cambio de estado).
- **Columna derecha:** **Evidencias y documentos** y bloque de **Cerrar incidencia**.

![Ficha de detalle de incidencia y evidencias](capturas/04_detalle_incidencia_rx.png)

### 4.4 Regla de cierre y eliminación (baja lógica)
- **Antes de revisión administrativa:** si administración central **aún no** ha revisado la incidencia, verás los controles para **Cerrar incidencia** (registrando *Descripción de la solución* y *Resultado obtenido*) o **Eliminar** (baja lógica auditada).
- **Después de revisión administrativa:** en cuanto administración marca la incidencia como revisada o agrega un seguimiento central, aparecerá la insignia **`Revisada por administración`** y el cierre/eliminación queda reservado exclusivamente a administración central. El hospital puede seguir agregando avances y evidencias.

---

## 5. Evidencias y Vista Previa en Sitio

En la columna derecha de cualquier incidencia o compromiso:
1. Selecciona el archivo (`JPG`, `JPEG`, `PNG`, `WebP`, `PDF`, `DOC/DOCX` o `XLS/XLSX`, máximo **10 MB**).
2. Elige el **Tipo de evidencia** (*Estado inicial*, *Avance*, *Diagnóstico técnico*, *Documento de cumplimiento* u *Otro*) y escribe una descripción breve opcional.
3. Haz clic en **`Subir evidencia`**.

- **Vista previa sin descargar:** las imágenes muestran una miniatura y tanto imágenes como PDFs incluyen el botón **`Vista previa`**, que abre el visor integrado en pantalla.
- **Descarga autorizada:** usa **`Descargar`** para archivos Office (`Word`/`Excel`) o cuando requieras guardar el archivo localmente. Toda carga, vista previa y descarga queda registrada en auditoría.

![Visor de vista previa en sitio](capturas/05_vista_previa_evidencia.png)

---

## 6. Módulo de Compromisos (`/compromisos`)

Mientras la incidencia describe **el problema**, el **compromiso** controla **cada acción concreta** acordada para resolverlo (con responsable, entregable y fecha límite en formato `dd/mm/aaaa`).

### 6.1 Crear un compromiso ascendente (Hospital → Central)
1. Desde una incidencia haz clic en **`+ Compromiso vinculado`** (o en **Compromisos → `Nuevo compromiso`**).
2. Completa el modal:
   - **Dirección:** `Ascendente (Hospital → Central)`.
   - **Incidencia vinculada:** ya viene seleccionada si entraste desde una incidencia (también puedes crear compromisos independientes).
   - **Fecha compromiso (`dd/mm/aaaa`):** escribe los 8 dígitos (ej. `30122026`) y el campo agregará las diagonales automáticamente (`30/12/2026`). El sistema valida fechas reales de calendario.
   - **Área responsable** y/o **Usuario responsable** *(al menos uno obligatorio)*.
   - **Acción comprometida** y **Resultado o entregable esperado**.
3. Haz clic en **`Guardar compromiso`**.

![Modal de compromiso vinculado](capturas/06_modal_compromiso_rx.png)

### 6.2 Seguimiento, reprogramación y cumplimiento (`/compromisos/[id]`)
- En la ficha del compromiso verás si está **`Pendiente`**, **`En proceso`**, **`En espera`**, **`Cumplido`** o **`Cancelado`**, además de las alertas automáticas **`Próximo a vencer`** (≤ 3 días) y **`Vencido`**.
- Puedes registrar avances, obstáculos o **Reprogramar fecha (`dd/mm/aaaa`)**; el sistema conserva la fecha anterior en la línea de tiempo.
- Para cerrarlo como cumplido, adjunta la evidencia correspondiente y documenta el resultado en **Documentar cumplimiento → `Marcar como cumplido`**. *(Subir un archivo por sí solo no cambia el estado a cumplido).*

![Detalle de compromiso vinculado](capturas/07_detalle_compromiso_rx.png)

---

## 7. Chat Institucional (`/mensajes`) y Notificaciones (`/notificaciones`)

### 7.1 Chat en una sola página (`/mensajes`)
- **Panel izquierdo:** lista de conversaciones mostrando primero el **hospital o centro de trabajo** (en azul) y debajo el **tema**, con buscador y contador de no leídos.
- **Panel derecho:** hilo activo con burbujas de chat, enlaces a incidencias/compromisos vinculados y barra inferior para escribir y adjuntar archivos.
- **Nueva conversación:** haz clic en **`Nuevo`** para iniciar un mensaje privado (1 a 1). La URL siempre permanece limpia en `/mensajes` sin exponer números de conversación.

![Chat institucional en una sola página](capturas/08_chat_institucional.png)

### 7.2 Centro de Notificaciones (`/notificaciones`)
- Concentra avisos personales sobre mensajes nuevos, compromisos asignados o cambios en incidencias.
- Usa **`Marcar leída`** o **`Marcar todas como leídas`** y haz clic en **`Ir al elemento relacionado →`** para ir directo al recurso.

![Centro de Notificaciones](capturas/10_notificaciones.png)
