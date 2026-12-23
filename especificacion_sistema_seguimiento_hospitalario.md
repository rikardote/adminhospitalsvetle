# Especificación funcional y técnica
## Sistema institucional de seguimiento hospitalario, necesidades, compromisos y comunicación

**Versión:** 0.1 — Documento inicial para agente de desarrollo  
**Stack objetivo:** SvelteKit (Svelte 5), TypeScript, Drizzle ORM, MariaDB, Tailwind CSS, shadcn-svelte  
**Estado:** Definición funcional en curso. No iniciar implementación completa hasta revisar las decisiones pendientes al final.

---

## 1. Propósito del sistema

Desarrollar una aplicación web institucional que permita a los hospitales registrar necesidades, incidencias y riesgos operativos; documentar acciones y evidencias; dar seguimiento a compromisos; y facilitar la coordinación bidireccional entre los hospitales y la administración central.

La aplicación debe sustituir progresivamente el seguimiento disperso en hojas de cálculo, correos y mensajes, proporcionando una fuente institucional de información con historial y trazabilidad.

### Objetivos principales

- Conocer las necesidades y problemas de cada hospital.
- Registrar qué acciones se acordaron para atenderlos.
- Asignar responsables individuales y áreas responsables.
- Controlar fechas compromiso, avances, obstáculos y vencimientos.
- Adjuntar fotografías y documentos como evidencia.
- Permitir que los hospitales soliciten apoyo a administración central.
- Permitir que administración central emita solicitudes y compromisos hacia los hospitales.
- Facilitar comunicación directa entre usuarios, tanto privada como institucional/grupal.
- Ofrecer a administración central una vista consolidada y actualizada de todos los hospitales.
- Conservar el historial de cambios, mensajes, archivos y decisiones.

La prioridad de experiencia de usuario es que la captura y actualización sean sencillas y rápidas, especialmente para subdirectores hospitalarios que no deben invertir demasiado tiempo en alimentar el sistema.

---

## 2. Alcance general

El sistema será multi-hospital y escalable. No debe limitarse a un número fijo de hospitales, usuarios o responsables.

Administración central podrá:

- Crear, editar, activar y desactivar hospitales.
- Crear, editar, activar y desactivar usuarios.
- Asignar usuarios a hospitales y modificar su adscripción.
- Administrar roles y permisos.
- Crear y asignar compromisos a hospitales, usuarios o áreas responsables.
- Consultar información consolidada y el historial institucional.
- Enviar mensajes individuales o grupales.

Los hospitales podrán:

- Registrar necesidades e incidencias de su hospital.
- Solicitar apoyo a administración central.
- Actualizar avances y documentar acciones.
- Adjuntar fotografías y documentos.
- Atender compromisos que les hayan sido asignados.
- Comunicarse con administración central y con otros usuarios autorizados.

No crear tablas independientes por hospital. Todos los registros deben compartir un modelo de datos común y relacionarse mediante `hospital_id` cuando corresponda.

---

## 3. Conceptos fundamentales del dominio

Es indispensable separar los siguientes conceptos:

### 3.1 Necesidad o incidencia

Representa un problema, necesidad, riesgo o situación operativa que requiere atención. Puede permanecer activa durante varios días o semanas y recibir múltiples actualizaciones.

Ejemplo: tomógrafo fuera de servicio.

Una incidencia debe conservar su historial. Las actualizaciones posteriores no deben sobrescribir la información anterior.

### 3.2 Compromiso

Representa una acción concreta que una persona, área u organización se compromete a realizar, con un resultado esperado y una fecha límite.

Una incidencia puede tener varios compromisos, con responsables distintos. Un compromiso también puede existir sin una incidencia asociada, por ejemplo, una solicitud administrativa independiente.

Ejemplo relacionado con el tomógrafo:

1. El hospital enviará el diagnóstico técnico.
2. Administración central gestionará la disponibilidad presupuestal.
3. El área responsable coordinará la reparación.

Cada acción debe tener su propio responsable, fecha y estado.

### 3.3 Seguimiento

Es el registro cronológico de avances, acciones realizadas, obstáculos, comentarios y cambios relevantes sobre una incidencia o compromiso.

No debe reemplazar ni borrar registros anteriores.

### 3.4 Evidencia

Es un archivo o documento que respalda una necesidad, avance, diagnóstico, gestión o cumplimiento. Adjuntar evidencia no significa que el compromiso se haya cumplido automáticamente.

### 3.5 Mensaje y notificación

- **Mensaje:** comunicación escrita entre usuarios, individual o grupal.
- **Notificación:** aviso dirigido a un usuario para informarle de un evento, mensaje, asignación, actualización o vencimiento.

Los mensajes y las notificaciones deben ser entidades distintas. Un mensaje puede generar notificaciones para sus destinatarios.

---

## 4. Usuarios, roles y permisos

### Roles iniciales

**Administrador**
- Acceso institucional a todos los hospitales.
- Administración de hospitales, usuarios, roles y configuración.
- Consulta de incidencias, compromisos, evidencias y comunicaciones conforme a permisos.
- Emisión de compromisos descendentes.
- Envío de mensajes individuales y grupales.
- Seguimiento y supervisión consolidada.

**Subdirector**
- Acceso a la información operativa de su hospital.
- Registro y actualización de incidencias.
- Solicitud de apoyo.
- Atención de compromisos asignados a su hospital o a su usuario.
- Envío y recepción de mensajes según permisos.

**Roles futuros previstos**
- Colaborador: captura y seguimiento limitado al hospital asignado.
- Consulta: solo lectura.

Preparar el diseño para permitir nuevos roles sin rehacer la arquitectura. La herramienta concreta de autorización (por ejemplo, policies/gates nativos o paquete de permisos) queda a criterio técnico justificado del agente.

### Reglas de usuarios

- Un hospital puede tener múltiples usuarios.
- Un usuario debe tener una adscripción institucional definida, salvo roles centrales que puedan no pertenecer a un hospital.
- Los cambios de adscripción y permisos deben quedar auditados.
- Desactivar un usuario no elimina sus registros históricos.
- Desactivar un hospital no elimina su historial.
- No borrar físicamente información institucional con actividad histórica mediante operaciones ordinarias.

---

## 5. Módulo de hospitales

Administración podrá crear y mantener el catálogo de hospitales.

Campos iniciales sugeridos:
- Nombre oficial.
- Clave o identificador institucional.
- Datos de ubicación/contacto, si se requieren.
- Estado: activo/inactivo.
- Fechas de creación y actualización.

Los registros existentes en el archivo de referencia incluyen las hojas `HG 5`, `FRAY` y `CHENSENADA`, además de una hoja `Seguimiento Ejecutivo` que aparenta ser un concentrado. El archivo refleja cuatro hospitales en el contexto del proyecto, pero solo se identificaron tres hojas hospitalarias. El cuarto hospital debe confirmarse antes de cargar el catálogo inicial.

No codificar los nombres de hospitales directamente en la lógica de la aplicación.

---

## 6. Módulo de necesidades e incidencias

### Registro inicial

El formulario debe ser breve y permitir registrar, como mínimo:

- Hospital (asignado automáticamente según usuario, salvo administrador).
- Categoría o área.
- Tipo de incidencia.
- Tema, equipo o descripción breve.
- Descripción del problema/necesidad.
- Nivel de riesgo.
- Impacto operativo.
- Acciones iniciales realizadas.
- Indicación de si requiere apoyo.
- Fecha y hora de registro (automáticas).
- Usuario que registra (automático).

Categorías de referencia observadas en el reporte existente:

1. Infraestructura y mantenimiento.
2. Equipo médico y biomédico.
3. Servicios críticos.
4. Servicios integrales.
5. Servicios subrogados.
6. Recursos humanos.
7. Abasto.
8. Finanzas.
9. Riesgos operativos.

Estas categorías deben ser configurables desde administración, no valores rígidos en código.

### Seguimiento de incidencia

Cada actualización debe permitir:
- Descripción del avance o acción realizada.
- Obstáculos o asuntos pendientes.
- Apoyo requerido.
- Responsable o área involucrada, cuando corresponda.
- Fecha compromiso, cuando corresponda.
- Cambio de estado, si aplica.
- Evidencias adjuntas.
- Usuario y fecha/hora automáticos.

### Estados sugeridos

- Nueva.
- En revisión.
- En proceso.
- En espera de información.
- En espera de apoyo/tercero.
- Resuelta.
- Cerrada.

Definir transiciones válidas y permisos por rol. No permitir que una actualización borre el historial anterior.

### Cierre y reapertura

Al resolver una incidencia, registrar:
- Descripción de la solución.
- Resultado obtenido.
- Fecha de resolución.
- Usuario responsable del cierre.
- Evidencia de resolución, cuando exista.

Debe contemplarse la posibilidad de reapertura por recurrencia o resolución incompleta. **Regla aprobada:** el hospital puede cerrar o eliminar (baja lógica auditada) una incidencia **únicamente si administración central aún no la ha revisado** (por ejemplo, antes de que exista revisión/validación registrada por administración). Una vez revisada por administración, solo administración puede cerrarla, revisarla o reabrirla.

---

## 7. Módulo de compromisos

Los compromisos son entidades independientes de las incidencias.

### Dirección del compromiso

Soportar al menos:

- **Ascendente:** el hospital solicita una acción o apoyo a administración central.
- **Descendente:** administración central emite una solicitud o acción hacia un hospital.
- **Interno/administrativo:** compromiso de un área o responsable central que no necesariamente corresponde a una solicitud hospitalaria.

El flujo descendente está confirmado como requisito.

### Campos sugeridos

- Identificador.
- Incidencia relacionada (`incident_id`, nullable).
- Hospital relacionado o beneficiado (`hospital_id`, nullable cuando no aplique).
- Dirección/origen.
- Descripción de la acción comprometida.
- Resultado o entregable esperado.
- Usuario responsable (`assigned_user_id`, nullable si se asigna inicialmente a un área).
- Área responsable (`responsible_area_id`).
- Fecha compromiso.
- Estado.
- Fecha de cumplimiento.
- Notas de cumplimiento.
- Usuario creador.
- Usuario que asignó.
- Fecha de creación y actualización.

El modelo debe permitir que el responsable sea una persona, un área o ambos, según el flujo definido.

### Estados sugeridos

- Pendiente.
- En proceso.
- En espera.
- Cumplido.
- Cancelado.

El estado **vencido** debe calcularse a partir de la fecha límite y de que el compromiso no esté cumplido/cancelado; evitar almacenarlo como estado independiente si puede derivarse.

### Seguimiento de compromisos

Cada avance debe generar un registro histórico con:
- Comentario/avance.
- Obstáculos.
- Fecha y usuario.
- Evidencias.
- Cambios de fecha o responsable, conservando el valor anterior en auditoría.

El cumplimiento debe documentarse. La evidencia presentada no debe marcar automáticamente el compromiso como cumplido.

**Está pendiente definir si administración central debe validar todos los cumplimientos o únicamente determinados tipos de compromiso.**

---

## 8. Módulo de evidencias y archivos

El sistema debe aceptar imágenes y documentos.

### Formatos iniciales

- Imágenes: JPG/JPEG, PNG y WebP.
- PDF.
- Word: DOC/DOCX.
- Excel: XLS/XLSX.

Usos previstos:
- Fotografías del estado inicial.
- Fotografías de avances y trabajos realizados.
- Diagnósticos técnicos.
- Cotizaciones.
- Órdenes de servicio.
- Oficios.
- Solicitudes.
- Documentos de cumplimiento.

### Metadatos sugeridos

- Nombre original.
- Nombre interno aleatorio.
- Tipo MIME detectado.
- Tamaño.
- Descripción.
- Tipo de evidencia: inicial, avance, diagnóstico, cumplimiento u otro.
- Usuario que carga.
- Hospital.
- Entidad relacionada (incidencia, actualización, compromiso, mensaje).
- Fecha y hora de carga.

### Seguridad de archivos

- Usar almacenamiento privado en servidor (fuera de rutas públicas, con abstracción compatible con S3/MinIO).
- No exponer archivos institucionales mediante URLs públicas permanentes.
- Autorizar cada descarga según usuario, rol y hospital.
- Validar MIME real y extensión.
- Aplicar límites de tamaño configurables.
- Usar nombres internos aleatorios.
- Registrar cargas y descargas relevantes.
- No reemplazar evidencias anteriores; conservar versiones/historial.
- Diseñar una abstracción que permita migrar en el futuro a S3 u otro almacenamiento.

Evitar incluir datos personales identificables de pacientes en mensajes, fotografías o documentos. La aplicación debe advertir y limitar el manejo de información sensible.

---

## 9. Módulo de comunicación: mensajes directos y grupales

Este módulo queda **confirmado para la primera versión**.

Debe permitir comunicación bidireccional entre usuarios y soportar dos modalidades:

### 9.1 Mensajes privados

Conversación entre dos usuarios.

Ejemplos:
- Subdirector hacia administrador.
- Administrador hacia subdirector.
- Usuario autorizado de un hospital hacia otro usuario autorizado.

Características:
- Bandeja de entrada.
- Mensajes enviados.
- Conversación cronológica.
- Indicador de mensajes no leídos.
- Fecha y hora.
- Adjuntos, sujeto a las reglas de seguridad del módulo de archivos.
- Búsqueda básica de conversaciones/mensajes, respetando permisos.

### 9.2 Mensajes institucionales o grupales

Conversaciones o mensajes dirigidos a varios usuarios.

Casos de uso:
- Administración central hacia todos los subdirectores.
- Administración hacia un conjunto seleccionado de hospitales.
- Administración hacia usuarios específicos o responsables de determinadas áreas.
- Comunicación entre un grupo de trabajo autorizado.

Debe poder seleccionarse destinatarios individuales y grupos institucionales. No asumir que todos los usuarios pueden crear grupos institucionales: la creación y administración de grupos debe controlarse mediante permisos.

### 9.3 Conversaciones vinculadas a incidencias o compromisos

Una conversación puede asociarse opcionalmente a:
- Una incidencia.
- Un compromiso.
- Un hospital.

Ejemplo: conversación para solicitar el diagnóstico de un tomógrafo, vinculada a la incidencia correspondiente.

La comunicación facilita coordinación, pero **no sustituye el registro formal de avances, acuerdos o cumplimiento**. Si en una conversación se acuerda una acción, debe registrarse también como compromiso o actualización formal.

### 9.4 Lectura, privacidad y trazabilidad

- Registrar remitente, destinatarios y fecha/hora.
- Registrar estado de lectura por destinatario.
- Los usuarios solo pueden consultar conversaciones de las que son participantes o a las que tienen acceso explícito por rol.
- Los administradores no deben obtener acceso indiscriminado a conversaciones privadas solo por tener rol administrativo; definir una política institucional explícita de acceso y auditoría.
- No permitir que un usuario agregue destinatarios a una conversación existente sin las reglas correspondientes.
- Conservar historial institucional según la política de retención que se defina.
- Auditar acciones administrativas relevantes, como agregar participantes o modificar grupos.

### 9.5 Modelo de datos sugerido

- `conversations`: tipo, asunto opcional, creador, relación opcional con incidencia/compromiso/hospital.
- `conversation_participants`: conversación, usuario, rol/estado del participante, fecha de incorporación.
- `messages`: conversación, remitente, contenido, fecha/hora, estado lógico.
- `message_reads`: mensaje, usuario, fecha de lectura.
- `message_attachments`: relación entre mensaje y archivo.

Puede utilizarse un modelo común de archivos (`attachments`) con relaciones polimórficas si se implementa de manera segura y mantenible.

---

## 10. Módulo de notificaciones personales

Cada usuario tendrá su propio centro de notificaciones.

### Eventos que deben generar notificación

Como mínimo:
- Nuevo mensaje privado.
- Nuevo mensaje grupal/institucional.
- Usuario agregado a una conversación.
- Nuevo compromiso asignado.
- Cambio de responsable o fecha compromiso.
- Nueva incidencia relevante para el usuario.
- Actualización de una incidencia o compromiso que el usuario sigue o tiene asignado.
- Solicitud de información adicional.
- Compromiso próximo a vencer.
- Compromiso vencido.
- Evidencia enviada para revisión.
- Evidencia validada, rechazada o con observaciones, cuando exista ese flujo.
- Incidencia cerrada o reabierta.
- Avisos institucionales emitidos por administración.

### Características

- Notificaciones individuales, no solo avisos globales.
- Indicador de no leídas.
- Marcar una notificación como leída.
- Marcar todas como leídas.
- Acceso directo al mensaje, incidencia o compromiso relacionado.
- Preferencias de notificación por tipo de evento, si se habilitan.
- Evitar notificaciones duplicadas.
- Registrar fecha de creación y lectura.
- Las notificaciones no deben conceder acceso a un recurso que el usuario no tenga permiso de consultar.

### Canales

Primera etapa:
- Centro de notificaciones dentro de la aplicación.
- Indicador visual de notificaciones no leídas.

Etapa siguiente o según factibilidad:
- Actualización en tiempo real mediante Server-Sent Events (SSE) en SvelteKit o WebSockets (con Redis Pub/Sub si escala).
- Correo electrónico para eventos importantes y avisos institucionales.

No hacer obligatorio el correo electrónico para utilizar el sistema.

---

## 11. Dashboards

### 11.1 Dashboard de administración central

Mostrar información consolidada y accionable:

- Incidencias activas.
- Incidencias nuevas del día.
- Incidencias en proceso y resueltas.
- Incidencias de riesgo alto/crítico.
- Solicitudes de apoyo pendientes.
- Compromisos pendientes, próximos a vencer y vencidos.
- Compromisos cumplidos.
- Comparativo por hospital.
- Incidencias por categoría.
- Evolución de 7 y 30 días.
- Distribución por nivel de riesgo.
- Tiempo/tasa de resolución por hospital.
- Problemas recurrentes.
- Última actualización por hospital.

Incluir un área prioritaria de atención inmediata:
- Casos críticos.
- Compromisos vencidos.
- Solicitudes de apoyo pendientes.
- Hospitales sin actualización reciente.

El semáforo operativo por hospital debe calcularse a partir de indicadores objetivos y no ser un campo editable manualmente.

Incluir un **Centro de Atención y Compromisos** que concentre:
- Solicitudes de hospitales hacia administración.
- Compromisos emitidos por administración hacia hospitales.
- Pendientes de asignación.
- Pendientes de respuesta.
- Pendientes de revisión.
- Vencidos.

### 11.2 Dashboard hospitalario

Mostrar:
- Necesidades/incidencias activas.
- Casos de riesgo alto/crítico.
- Solicitudes de apoyo pendientes.
- Compromisos próximos a vencer.
- Compromisos vencidos.
- Casos resueltos.
- Notificaciones y mensajes no leídos.

Acciones principales:
- Nueva necesidad/incidencia.
- Mis seguimientos.
- Mis compromisos.
- Solicitar apoyo.
- Mensajes.

La información debe limitarse al hospital y permisos del usuario.

---

## 12. Reporte diario operativo

El Excel de referencia contiene apartados de seguimiento ejecutivo por hospital, incluidos temas como infraestructura, equipo médico, servicios críticos, servicios integrales, servicios subrogados, recursos humanos, abasto, finanzas, riesgos operativos, boletín mañanera y mantenimientos preventivos/correctivos.

Es importante distinguir:

- **Reporte diario:** fotografía del estado operativo del hospital en una fecha determinada.
- **Incidencia:** problema específico que puede mantenerse activo y evolucionar durante varios días.

No convertir automáticamente cada renglón diario en una incidencia ni sobrescribir el historial de incidencias con la captura del día.

La necesidad de incluir un módulo de reporte diario independiente aún está pendiente de confirmación. Si se aprueba, debe diseñarse como módulo separado, relacionado con incidencias cuando corresponda, y contemplar exportación PDF/Excel.

---

## 13. Auditoría e historial

Registrar como mínimo:
- Creación y modificación de incidencias.
- Cambios de estado.
- Creación y modificación de compromisos.
- Cambios de responsable y fecha compromiso.
- Cierres y reaperturas.
- Cargas y descargas de evidencias.
- Cambios de adscripción y permisos.
- Creación/desactivación de hospitales y usuarios.
- Cambios en participantes y grupos de conversación.
- Acciones administrativas relevantes.

Cada evento debe identificar usuario, fecha/hora, entidad afectada y datos necesarios para reconstruir el cambio.

No depender exclusivamente de `updated_at` para reconstruir el historial.

---

## 14. Modelo de datos preliminar

El agente debe revisar y normalizar este modelo antes de generar migraciones. Es una guía conceptual, no un esquema SQL definitivo.

### Catálogos y acceso
- `users`
- `hospitals`
- `roles` / `permissions` (o solución equivalente)
- `responsible_areas`
- `categories`
- `incident_types`

### Necesidades e incidencias
- `incidents`
- `incident_updates`

### Compromisos
- `commitments`
- `commitment_updates`

### Archivos y evidencias
- `attachments`
- `evidence_types` (si conviene catálogo configurable)

### Mensajería
- `conversations`
- `conversation_participants`
- `messages`
- `message_reads`
- `message_attachments` (o relación mediante attachments)

### Notificaciones
- `notifications` (almacenamiento persistente en base de datos por usuario destinatario).

### Auditoría
- `activity_logs` o mecanismo equivalente.

### Reporte diario (solo si se confirma)
- `daily_reports`
- Tablas hijas para secciones y registros del reporte, según el diseño aprobado.

### Consideraciones relacionales
- `incidents.hospital_id` es obligatorio.
- `commitments.incident_id` debe ser nullable.
- `commitments.hospital_id` puede ser nullable cuando sea un compromiso administrativo sin hospital beneficiario.
- Un compromiso debe identificar quién lo creó/asignó y a quién o qué área se asignó.
- Las conversaciones pueden tener varios participantes.
- Los mensajes pertenecen a una conversación y tienen un remitente.
- Las notificaciones pertenecen a un usuario destinatario.
- Las evidencias deben asociarse a la entidad o actualización correspondiente sin perder trazabilidad.
- Utilizar claves foráneas e índices adecuados.
- No usar tablas separadas por hospital.

---

## 15. Stack y lineamientos técnicos

### Stack acordado

- Node.js (LTS) y TypeScript (estricto).
- SvelteKit (Svelte 5) en arquitectura full-stack monolítica (`@sveltejs/adapter-node`).
- Drizzle ORM con MariaDB (`mysql2`).
- Tailwind CSS y `shadcn-svelte` (Bits UI) + `Lucide Svelte`.
- `Zod` + `sveltekit-superforms` para validación compartida cliente/servidor.
- Autenticación basada en sesiones en base de datos (`HttpOnly` cookies + `@node-rs/argon2`).
- Almacenamiento privado en servidor mediante abstracción `StorageProvider` (disco local privado / S3 compatible) y validación de MIME real (`file-type`).

### Tecnologías complementarias a evaluar

- Server-Sent Events (SSE) nativo en SvelteKit (`+server.ts`) o WebSockets (con Redis Pub/Sub si hay múltiples réplicas) para notificaciones y mensajes en tiempo real.
- `ExcelJS` para importación/exportación Excel.
- `Playwright` (HTML/Svelte a PDF) o `PDFKit` para generación de PDF.
- `Chart.js` o `LayerChart` para gráficas de dashboards.
- `Vitest` y `Playwright` para pruebas unitarias, de integración y E2E.
- Helpers y políticas de autorización centralizadas en servidor (`hooks.server.ts` y capa de servicios).

No introducir React, Vue ni una SPA desacoplada innecesaria. La interfaz y la capa de servidor deben construirse con SvelteKit (Svelte 5), aprovechando SSR, *Form Actions* y endpoints API (`+server.ts`).

### Lineamientos de implementación

- Mantener arquitectura modular y código mantenible.
- Separar la lógica de negocio (servicios y repositorios/queries Drizzle) de los componentes Svelte y `+page.server.ts`/`+server.ts`.
- Validar autorización en servidor (`hooks.server.ts` y acciones/endpoints), no solo ocultar botones en UI.
- Usar esquemas `Zod` consistentes en cliente y servidor (con `sveltekit-superforms` cuando aplique).
- Implementar paginación y filtros en listados.
- Evitar consultas N+1 y revisar índices.
- Usar transacciones para operaciones relacionadas.
- Proteger formularios contra CSRF y validar entradas.
- Aplicar políticas de acceso por hospital y rol.
- Diseñar interfaz responsive para escritorio, tablet y móvil.
- Utilizar fechas y horas consistentes; definir zona horaria institucional/configurable.
- No incluir datos reales de pacientes en datos de prueba.
- No inventar registros institucionales ni indicadores para aparentar datos reales.

---

## 16. Experiencia de usuario

Principios obligatorios:

- Captura breve y rápida.
- Evitar pedir dos veces la misma información.
- Autocompletar hospital y usuario cuando sea posible.
- Fechas y horas automáticas cuando proceda.
- Formularios con campos condicionales para no saturar la pantalla.
- Borradores cuando una captura pueda ser extensa.
- Historial cronológico fácil de leer.
- Filtros por hospital, categoría, riesgo, estado, responsable y fecha.
- Acceso claro a notificaciones y mensajes.
- Indicadores visibles de mensajes/no leídos y vencimientos.
- Diseño accesible y usable en pantallas pequeñas.

No sacrificar la trazabilidad por reducir campos: la captura inicial debe ser breve y los detalles deben incorporarse mediante actualizaciones posteriores.

---

## 17. Seguridad y privacidad institucional

- Aplicar autorización por rol, hospital y participación.
- No confiar en identificadores enviados por el navegador para definir el hospital permitido.
- Proteger archivos con descargas autorizadas.
- Limitar el acceso a mensajes privados a sus participantes y roles expresamente autorizados.
- Auditar acciones administrativas sensibles.
- No mostrar información de un hospital a usuarios de otro hospital salvo autorización.
- Evitar incluir datos personales de pacientes.
- Establecer límites de carga, validación de MIME y protección frente a archivos maliciosos.
- Usar HTTPS en despliegue.
- Gestionar secretos mediante variables de entorno.
- Definir respaldos de base de datos y archivos.
- Definir política de conservación y eliminación lógica de información.

---

## 18. Fases sugeridas de desarrollo

El agente debe proponer entregas pequeñas y verificables. No implementar todo en un único bloque.

### Fase 0 — Revisión y diseño
- Revisar repositorio y entorno existente.
- Confirmar versiones instaladas.
- Proponer estructura modular.
- Validar modelo entidad-relación.
- Confirmar decisiones pendientes.
- Entregar plan de migraciones y permisos.

### Fase 1 — Fundamentos
- Autenticación.
- Usuarios, roles y permisos.
- Catálogo de hospitales.
- Catálogos configurables.
- Restricciones de acceso multi-hospital.
- Auditoría básica.

### Fase 2 — Incidencias
- Alta de necesidades/incidencias.
- Listado y filtros.
- Actualizaciones e historial.
- Estados y riesgo.
- Cierre y reapertura según política aprobada.

### Fase 3 — Compromisos
- Compromisos ascendentes, descendentes e internos.
- Asignación a usuarios/áreas.
- Fechas y estados.
- Historial de avances.
- Alertas de vencimiento.

### Fase 4 — Evidencias
- Carga privada de imágenes y documentos.
- Asociación a incidencias, actualizaciones y compromisos.
- Autorización de visualización/descarga.
- Historial de archivos.

### Fase 5 — Mensajería y notificaciones
- Mensajes privados.
- Mensajes institucionales/grupales.
- Conversaciones vinculadas a incidencias/compromisos.
- Lecturas y no leídos.
- Centro de notificaciones.
- Notificaciones automáticas.
- Tiempo real con SSE o WebSockets si se aprueba en la arquitectura.

### Fase 6 — Dashboards e informes
- Dashboard de administración.
- Dashboard hospitalario.
- Centro de Atención y Compromisos.
- Indicadores calculados con datos reales.
- Reportes/exportaciones que se aprueben.

### Fase 7 — Pruebas y despliegue
- Pruebas unitarias y funcionales.
- Pruebas de autorización entre hospitales.
- Pruebas de carga/descarga de archivos.
- Pruebas de mensajería y notificaciones.
- Revisión de seguridad.
- Manual breve de usuario y administración.
- Procedimiento de respaldo y restauración.

---

## 19. Criterios mínimos de aceptación

La primera versión funcional debe demostrar que:

1. Administración puede crear hospitales y usuarios sin cambios de código.
2. Un usuario hospitalario solo ve los datos permitidos de su hospital.
3. Un hospital puede registrar una incidencia y agregar actualizaciones sin perder el historial.
4. Una incidencia puede tener varios compromisos.
5. Administración puede crear un compromiso y asignarlo a un hospital (flujo descendente).
6. Un hospital puede solicitar apoyo (flujo ascendente).
7. Los compromisos tienen responsable, fecha límite e historial.
8. Se pueden adjuntar imágenes y documentos de forma privada.
9. Dos usuarios pueden intercambiar mensajes privados.
10. Administración puede enviar mensajes a varios usuarios mediante comunicación grupal/institucional.
11. Cada destinatario recibe una notificación individual y puede consultar sus mensajes no leídos.
12. Los mensajes pueden relacionarse con una incidencia o compromiso.
13. Los permisos se validan en servidor.
14. Los cambios importantes quedan auditados.
15. Los dashboards muestran datos reales de la base de datos, nunca cifras ficticias presentadas como reales.

---

## 20. Decisiones pendientes antes de cerrar el diseño

No asumir estas decisiones. Solicitar confirmación al responsable del proyecto:

1. **Reporte diario:** ¿se requiere además del módulo de incidencias, o el sistema se concentrará inicialmente solo en incidencias y compromisos?
2. **Cierre y eliminación de incidencias (Resuelta):** el hospital puede cerrar o eliminar (baja lógica auditada) una incidencia únicamente mientras administración central no la haya revisado aún; después de la revisión administrativa, el cierre/reapertura corresponde a administración.
3. **Cumplimiento de compromisos:** ¿administración debe validar todos los compromisos cumplidos o solo los que determine?
4. **Hospital inicial faltante:** confirmar el cuarto hospital que no aparece como hoja hospitalaria independiente en el archivo revisado.
5. **Mensajes grupales:** definir quién puede crear grupos y enviar comunicados institucionales (propuesta: administración central; otros roles solo si se autorizan).
6. **Notificaciones externas:** confirmar si correo electrónico se habilita desde la primera versión o después. El centro interno de notificaciones sí forma parte del alcance.
7. **Política de mensajes:** definir conservación, edición/eliminación y acceso administrativo a conversaciones. Propuesta inicial: conservar historial, no permitir borrado ordinario y limitar conversaciones privadas a participantes, con acceso excepcional auditado si la institución lo autoriza.

---

## 21. Instrucciones para el agente de desarrollo

Antes de programar:

1. Inspecciona el repositorio y describe brevemente su estado actual.
2. Confirma versiones de Node.js, SvelteKit, Drizzle ORM y MariaDB.
3. Identifica autenticación, estructura de carpetas, convenciones y paquetes ya instalados.
4. No reemplaces ni migres componentes existentes sin explicar el motivo.
5. Presenta un modelo entidad-relación y un plan de migraciones.
6. Presenta una matriz de roles/permisos y reglas de acceso multi-hospital.
7. Identifica riesgos de privacidad, archivos y mensajería.
8. Señala qué decisiones pendientes bloquean cada módulo.
9. Propón una implementación por fases con pruebas.
10. Espera aprobación del diseño antes de ejecutar cambios estructurales o generar grandes cantidades de código.

**Prioridad de producto:** confiabilidad, trazabilidad, facilidad de uso y seguridad institucional. La aplicación debe resolver el seguimiento real de necesidades y compromisos; no ser solamente una reproducción visual del Excel.
