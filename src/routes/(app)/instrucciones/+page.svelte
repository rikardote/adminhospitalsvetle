<script lang="ts">
	import { BookOpen, Building2, Printer, ShieldCheck, Wrench } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let activeTab = $state<'operadores' | 'admin' | 'ejemplo'>('operadores');

	$effect(() => {
		activeTab = data.isCentral ? 'admin' : 'operadores';
	});
</script>

<svelte:head>
	<title>Instrucciones — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4 print:hidden">
		<div>
			<h1 class="flex items-center gap-2.5 text-2xl font-semibold tracking-tight text-slate-900">
				<BookOpen class="h-6 w-6 text-sky-700" />
				Instrucciones y Manual de Uso
			</h1>
			<p class="mt-1 text-sm text-slate-500">
				Guía detallada para operadores hospitalarios, administración central y caso práctico ilustrado.
			</p>
		</div>

		<button
			type="button"
			onclick={() => window.print()}
			class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
		>
			<Printer class="h-4 w-4 text-slate-500" />
			Imprimir / Guardar PDF
		</button>
	</div>

	<!-- Selector de manual -->
	<div class="flex flex-wrap gap-2 rounded-xl bg-slate-200/70 p-1 text-sm font-medium print:hidden">
		<button
			type="button"
			onclick={() => (activeTab = 'operadores')}
			class="inline-flex items-center gap-2 rounded-lg px-4 py-2 transition {activeTab === 'operadores'
				? 'bg-white text-slate-900 shadow-xs'
				: 'text-slate-600 hover:text-slate-900'}"
		>
			<Building2 class="h-4 w-4 text-sky-700" />
			Manual de Operadores Hospitalarios
		</button>
		<button
			type="button"
			onclick={() => (activeTab = 'admin')}
			class="inline-flex items-center gap-2 rounded-lg px-4 py-2 transition {activeTab === 'admin'
				? 'bg-white text-slate-900 shadow-xs'
				: 'text-slate-600 hover:text-slate-900'}"
		>
			<ShieldCheck class="h-4 w-4 text-emerald-700" />
			Manual de Administración Central
		</button>
		<button
			type="button"
			onclick={() => (activeTab = 'ejemplo')}
			class="inline-flex items-center gap-2 rounded-lg px-4 py-2 transition {activeTab === 'ejemplo'
				? 'bg-white text-slate-900 shadow-xs'
				: 'text-slate-600 hover:text-slate-900'}"
		>
			<Wrench class="h-4 w-4 text-amber-600" />
			Ejemplo Práctico (Rayos X)
		</button>
	</div>

	{#if activeTab === 'operadores'}
		<article class="space-y-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
			<header class="border-b border-slate-100 pb-4">
				<h2 class="text-xl font-semibold text-slate-900">Manual para Operadores Hospitalarios</h2>
				<p class="mt-1 text-sm text-slate-500">
					Dirigido a Subdirectores Hospitalarios, Colaboradores y usuarios de Consulta.
				</p>
			</header>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">1. Aislamiento y privacidad</h3>
				<ul class="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
					<li><strong>Aislamiento multi-hospital:</strong> solo puedes consultar y operar información de tu hospital adscrito (y compromisos asignados directamente a tu usuario).</li>
					<li><strong>Privacidad clínica:</strong> queda prohibido incluir nombres, expedientes, CURP o fotografías identificables de pacientes en incidencias, mensajes o evidencias.</li>
				</ul>
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">2. Inicio de sesión y Tablero Operativo</h3>
				<p class="text-sm text-slate-700">
					Ingresa en <code>/login</code> con tu correo institucional. Al entrar llegarás al <strong>Panel Operativo</strong> de tu hospital con indicadores en tiempo real, accesos rápidos y exportación a Excel (<code>.xlsx</code>).
				</p>
				<div class="grid gap-4 lg:grid-cols-2">
					<img src="/manual/capturas/01_login.png" alt="Inicio de sesión" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/02_dashboard_hospital.png" alt="Tablero Hospitalario" class="rounded-xl border border-slate-200 shadow-xs" />
				</div>
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">3. Registro y seguimiento de Incidencias</h3>
				<ul class="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
					<li>Haz clic en <strong>+ Nueva incidencia</strong> para abrir el modal de captura rápida.</li>
					<li>Si necesitas una categoría nueva, usa <strong>+ Nueva</strong> junto al selector para crearla al vuelo sin perder lo capturado.</li>
					<li>La <strong>Línea de tiempo</strong> conserva todo el historial cronológico sin sobrescribir avances previos.</li>
					<li><strong>Regla de cierre y borrado:</strong> el hospital puede cerrar o eliminar (baja lógica) una incidencia <em>únicamente mientras Administración Central no la haya revisado</em>. Una vez revisada, solo Administración Central puede cerrarla o reabrirla.</li>
				</ul>
				<div class="grid gap-4 lg:grid-cols-2">
					<img src="/manual/capturas/03_modal_incidencia_rx.png" alt="Modal Nueva Incidencia" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/04_detalle_incidencia_rx.png" alt="Detalle de Incidencia" class="rounded-xl border border-slate-200 shadow-xs" />
				</div>
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">4. Evidencias y vista previa en sitio</h3>
				<p class="text-sm text-slate-700">
					Se aceptan <code>JPG</code>, <code>PNG</code>, <code>WebP</code>, <code>PDF</code>, <code>DOC/DOCX</code> y <code>XLS/XLSX</code> (máximo 10 MB). Las imágenes y PDFs cuentan con botón <strong>Vista previa</strong> para verlos en pantalla sin descargarlos.
				</p>
				<img src="/manual/capturas/05_vista_previa_evidencia.png" alt="Vista previa de evidencia" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">5. Compromisos (fechas dd/mm/aaaa)</h3>
				<p class="text-sm text-slate-700">
					Desde una incidencia usa <strong>+ Compromiso vinculado</strong> (o desde <strong>Compromisos → Nuevo compromiso</strong>) para crear solicitudes <strong>Ascendentes (Hospital → Central)</strong> con fecha límite en formato <code>dd/mm/aaaa</code>. Subir una evidencia no marca cumplido el compromiso automáticamente: debes usar <strong>Marcar como cumplido</strong>.
				</p>
				<div class="grid gap-4 lg:grid-cols-2">
					<img src="/manual/capturas/06_modal_compromiso_rx.png" alt="Modal Compromiso" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/07_detalle_compromiso_rx.png" alt="Detalle Compromiso" class="rounded-xl border border-slate-200 shadow-xs" />
				</div>
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">6. Chat institucional y Notificaciones</h3>
				<p class="text-sm text-slate-700">
					En <strong>Mensajes</strong> cada conversación muestra primero el hospital o centro de trabajo y debajo el tema, todo en una sola pantalla. En <strong>Notificaciones</strong> recibes avisos personales en tiempo real.
				</p>
				<div class="grid gap-4 lg:grid-cols-2">
					<img src="/manual/capturas/08_chat_institucional.png" alt="Chat institucional" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/10_notificaciones.png" alt="Centro de notificaciones" class="rounded-xl border border-slate-200 shadow-xs" />
				</div>
			</section>
		</article>
	{:else if activeTab === 'admin'}
		<article class="space-y-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
			<header class="border-b border-slate-100 pb-4">
				<h2 class="text-xl font-semibold text-slate-900">Manual para Administración Central</h2>
				<p class="mt-1 text-sm text-slate-500">
					Supervisión consolidada, semáforo objetivo, compromisos descendentes y catálogos institucionales.
				</p>
			</header>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">1. Tablero Consolidado y Semáforo Operativo</h3>
				<p class="text-sm text-slate-700">
					El semáforo por hospital se calcula automáticamente (nunca editable manualmente):
				</p>
				<ul class="list-disc space-y-1 pl-5 text-sm text-slate-700">
					<li><strong class="text-red-700">Rojo (Crítico / Vencido):</strong> tiene al menos 1 incidencia crítica activa o 1 compromiso vencido.</li>
					<li><strong class="text-amber-700">Amarillo (Atención):</strong> tiene incidencias de riesgo alto, compromisos próximos a vencer (≤ 3 días) o más de 7 días sin actividad.</li>
					<li><strong class="text-emerald-700">Verde (Al corriente):</strong> sin casos críticos/altos ni vencimientos y con actividad reciente.</li>
				</ul>
				<img src="/manual/capturas/09_dashboard_central.png" alt="Tablero Consolidado Central" class="rounded-xl border border-slate-200 shadow-xs" />
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">2. Revisión, cierre y reapertura de incidencias</h3>
				<p class="text-sm text-slate-700">
					Al hacer clic en <strong>Marcar como revisada</strong> (o agregar un seguimiento como administrador), el hospital ya no podrá cerrar ni eliminar esa incidencia. Administración puede cerrar o reabrir cualquier incidencia indicando el motivo.
				</p>
				<img src="/manual/capturas/04_detalle_incidencia_rx.png" alt="Revisión de incidencia" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">3. Compromisos descendentes, internos y validación</h3>
				<p class="text-sm text-slate-700">
					Puedes emitir compromisos <strong>Descendentes (Central → Hospital)</strong> o <strong>Internos</strong> con fecha límite <code>dd/mm/aaaa</code>, reprogramar fechas conservando historial y usar <strong>Validar cumplimiento</strong> cuando un compromiso pase a estado <em>Cumplido</em>.
				</p>
				<img src="/manual/capturas/07_detalle_compromiso_rx.png" alt="Validación de compromiso" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
			</section>

			<section class="space-y-3">
				<h3 class="text-base font-semibold text-slate-900">4. Administración de Hospitales, Usuarios, Catálogos y Auditoría</h3>
				<ul class="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
					<li><strong>Hospitales:</strong> alta y desactivación sin borrar historial; desactivar un hospital revoca sesiones activas de sus usuarios.</li>
					<li><strong>Usuarios:</strong> cambiar rol, hospital o desactivar una cuenta cierra automáticamente sus sesiones activas y registra el cambio en auditoría.</li>
					<li><strong>Catálogos:</strong> gestión de categorías, áreas responsables y tipos de incidencia.</li>
					<li><strong>Auditoría:</strong> bitácora cronológica inmutable de sesiones, cambios de incidencias/compromisos, evidencias y grupos de chat.</li>
				</ul>
				<div class="grid gap-4 lg:grid-cols-3">
					<img src="/manual/capturas/11_admin_hospitales.png" alt="Administración de Hospitales" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/12_admin_usuarios.png" alt="Administración de Usuarios" class="rounded-xl border border-slate-200 shadow-xs" />
					<img src="/manual/capturas/13_admin_auditoria.png" alt="Bitácora de Auditoría" class="rounded-xl border border-slate-200 shadow-xs" />
				</div>
			</section>
		</article>
	{:else}
		<article class="space-y-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
			<header class="border-b border-slate-100 pb-4">
				<h2 class="text-xl font-semibold text-slate-900">Ejemplo Práctico: Falla en Equipo de Rayos X</h2>
				<p class="mt-1 text-sm text-slate-500">
					Flujo real completo desde que el hospital reporta la falla hasta la supervisión en Administración Central.
				</p>
			</header>

			<ol class="space-y-6 text-sm text-slate-700">
				<li class="space-y-2">
					<div class="font-semibold text-slate-900">Paso 1 — El hospital ingresa al sistema y registra la incidencia crítica</div>
					<p>Desde <strong>Incidencias → Nueva incidencia</strong> captura <em>Equipo de Rayos X fijo de sala 1 sin emisión</em>, marca riesgo <strong>Crítico</strong> y solicita apoyo central.</p>
					<img src="/manual/capturas/03_modal_incidencia_rx.png" alt="Paso 1 Modal Incidencia" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
				</li>
				<li class="space-y-2">
					<div class="font-semibold text-slate-900">Paso 2 — Sube la foto/dictamen y la revisa en sitio</div>
					<p>Adjunta la evidencia en la barra derecha y utiliza <strong>Vista previa</strong> para verificarla sin descargarla.</p>
					<img src="/manual/capturas/05_vista_previa_evidencia.png" alt="Paso 2 Vista previa" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
				</li>
				<li class="space-y-2">
					<div class="font-semibold text-slate-900">Paso 3 — Formaliza la solicitud con un Compromiso Ascendente</div>
					<p>Hace clic en <strong>+ Compromiso vinculado</strong>, asigna a Ingeniería Biomédica y fija fecha límite en <code>dd/mm/aaaa</code>.</p>
					<img src="/manual/capturas/06_modal_compromiso_rx.png" alt="Paso 3 Modal Compromiso" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
				</li>
				<li class="space-y-2">
					<div class="font-semibold text-slate-900">Paso 4 — Administración Central supervisa el semáforo en el Tablero Consolidado</div>
					<p>El caso crítico coloca al hospital en alerta roja en el Centro de Atención Prioritaria para gestión inmediata.</p>
					<img src="/manual/capturas/09_dashboard_central.png" alt="Paso 4 Tablero Central" class="max-w-3xl rounded-xl border border-slate-200 shadow-xs" />
				</li>
			</ol>
		</article>
	{/if}
</div>
