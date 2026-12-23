# Ejemplo Práctico Guiado: Falla en Equipo de Rayos X
**Recorrido paso a paso con capturas reales del sistema**

---

## Escenario
El **Hospital General 5 (`HG5`)** detecta que su **Equipo de Rayos X fijo de sala 1** dejó de emitir disparo a las 07:30 hrs. El subdirector hospitalario registra la falla, adjunta evidencia, solicita apoyo mediante un compromiso y Administración Central lo supervisa en el tablero consolidado.

---

## Paso 1 — Inicio de sesión del hospital
El operador ingresa a `/login` con su cuenta adscrita a `HG5`. El sistema limita automáticamente su vista a su hospital.

![Inicio de sesión](capturas/01_login.png)

---

## Paso 2 — Panel Operativo del Hospital
Al iniciar sesión, el tablero muestra sus incidencias activas, compromisos próximos a vencer/vencidos, avisos sin leer y accesos rápidos.

![Tablero Hospitalario](capturas/02_dashboard_hospital.png)

---

## Paso 3 — Registrar la incidencia en modal
Desde **Incidencias → `Nueva incidencia`**, captura categoría (`Equipo médico y biomédico`), tipo, nivel de riesgo (`Crítico`), descripción, impacto operativo, acciones iniciales y marca **Requiere apoyo de administración central**.

![Modal Nueva Incidencia Rx](capturas/03_modal_incidencia_rx.png)

---

## Paso 4 — Ficha de la incidencia (URL por slug) y carga de evidencia
Al guardar, se abre la ficha con URL segura por slug (`/incidencias/hg5-equipo-de-rayos-x-...`). En la barra derecha (**Evidencias y documentos**) sube la captura de la falla de consola.

![Detalle de Incidencia y Evidencia](capturas/04_detalle_incidencia_rx.png)

---

## Paso 5 — Vista previa en sitio de la evidencia
Al hacer clic en **`Vista previa`**, la imagen o PDF se muestra en el visor integrado sin necesidad de descargar el archivo.

![Vista Previa de Evidencia](capturas/05_vista_previa_evidencia.png)

---

## Paso 6 — Crear compromiso vinculado (`Ascendente`)
Desde la incidencia, al hacer clic en **`+ Compromiso vinculado`**, se abre el modal con la incidencia ya ligada. Se selecciona dirección **Ascendente (Hospital → Central)**, área responsable y fecha compromiso en formato **`dd/mm/aaaa`**.

![Modal Compromiso Vinculado](capturas/06_modal_compromiso_rx.png)

---

## Paso 7 — Seguimiento del compromiso
El compromiso muestra su entregable esperado, fecha límite, historial de avances, evidencias y estado (`Pendiente` / `En proceso` / `Cumplido`).

![Detalle de Compromiso](capturas/07_detalle_compromiso_rx.png)

---

## Paso 8 — Chat institucional en una sola página
En **Mensajes** (`/mensajes`, sin IDs en la URL), cada conversación muestra primero el **hospital o centro de trabajo** y luego el **tema**, con barra de envío alineada y adjuntos privados.

![Chat Institucional](capturas/08_chat_institucional.png)

---

## Paso 9 — Supervisión en Tablero Consolidado (Administración Central)
Administración Central inicia sesión y visualiza de inmediato el **Semáforo Operativo por Hospital**, la distribución de riesgo, el **Centro de Atención Prioritaria** y la exportación a `.xlsx`.

![Tablero Consolidado Central](capturas/09_dashboard_central.png)
