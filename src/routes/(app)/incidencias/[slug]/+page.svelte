<script lang="ts">
	import { enhance } from '$app/forms';
	import { INCIDENT_STATUS_LIST, RISK_LABELS, STATUS_LABELS } from '#lib/schemas/incidents';
	import EvidenceSection from '#lib/components/EvidenceSection.svelte';
	import { ArrowLeft, CheckCircle2, Lock, RotateCcw, Trash2 } from '@lucide/svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Incidencia #{data.incident.id} — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href="/incidencias"
			class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
		>
			<ArrowLeft class="h-4 w-4" />
			Volver a incidencias
		</a>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href="/compromisos?incidentId={data.incident.id}"
				class="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100"
			>
				+ Compromiso vinculado
			</a>
			{#if data.isCentral && !data.incident.reviewedByAdminAt}
				<form method="POST" action="?/markReviewed" {@attach enhance()}>
					<button
						type="submit"
						class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-800"
					>
						<CheckCircle2 class="h-3.5 w-3.5" />
						Marcar como revisada
					</button>
				</form>
			{/if}

			{#if data.canCloseOrDelete}
				<form method="POST" action="?/softDelete" {@attach enhance()}>
					<button
						type="submit"
						class="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
					>
						<Trash2 class="h-3.5 w-3.5" />
						Eliminar
					</button>
				</form>
			{:else if data.closeOrDeleteReason}
				<span class="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
					<Lock class="h-3.5 w-3.5" />
					Revisada por administración
				</span>
			{/if}
		</div>
	</div>

	{#if form?.error}
		<div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			{form.error}
		</div>
	{/if}
	{#if form?.success}
		<div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
			{form.success}
		</div>
	{/if}

	<div class="grid gap-6 lg:grid-cols-3">
		<!-- Columna principal: descripción, línea de tiempo y actualización -->
		<div class="space-y-6 lg:col-span-2">
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
					<div>
						<div class="text-xs font-medium text-slate-500">
							#{data.incident.id} · {data.incident.hospitalCode} ({data.incident.hospitalName}) · {data.incident.categoryName}
						</div>
						<h1 class="mt-1 text-xl font-semibold tracking-tight text-slate-900">
							{data.incident.title}
						</h1>
					</div>
					<div class="flex flex-wrap gap-2 text-xs font-medium">
						<span class="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
							Riesgo: {RISK_LABELS[data.incident.riskLevel]}
						</span>
						<span class="rounded-full bg-sky-100 px-2.5 py-1 text-sky-800">
							{STATUS_LABELS[data.incident.status]}
						</span>
					</div>
				</div>

				<div class="mt-4 space-y-3 text-sm text-slate-700">
					<p class="whitespace-pre-line">{data.incident.description}</p>
					{#if data.incident.operationalImpact}
						<div class="rounded-xl bg-slate-50 p-3 text-xs">
							<span class="font-semibold text-slate-900">Impacto operativo:</span>
							{data.incident.operationalImpact}
						</div>
					{/if}
					{#if data.incident.initialActions}
						<div class="rounded-xl bg-slate-50 p-3 text-xs">
							<span class="font-semibold text-slate-900">Acciones iniciales:</span>
							{data.incident.initialActions}
						</div>
					{/if}
					<div class="text-xs text-slate-400">
						Registrada por {data.incident.creatorName} el {new Date(data.incident.createdAt).toLocaleString('es-MX')}
					</div>
				</div>

				{#if data.incident.status === 'cerrada' && data.incident.resolutionSummary}
					<div class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
						<div class="font-semibold text-emerald-900">Resolución registrada</div>
						<p class="mt-1 text-emerald-800">{data.incident.resolutionSummary}</p>
						{#if data.incident.resolutionResult}
							<p class="mt-1 text-xs text-emerald-700">Resultado: {data.incident.resolutionResult}</p>
						{/if}
					</div>
				{/if}
			</div>

			<!-- Línea de tiempo cronológica -->
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<h2 class="text-base font-semibold text-slate-900">Línea de tiempo de seguimiento</h2>
				{#if data.updates.length === 0}
					<p class="mt-3 text-sm text-slate-500">Aún no hay actualizaciones registradas.</p>
				{:else}
					<ol class="mt-5 space-y-5 border-l-2 border-slate-200 pl-5">
						{#each data.updates as upd}
							<li class="relative space-y-1.5 text-sm">
								<span class="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-sky-600 ring-2 ring-sky-100"></span>
								<div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
									<span class="font-semibold text-slate-900">{upd.authorName}</span>
									<span>· {new Date(upd.createdAt).toLocaleString('es-MX')}</span>
									{#if upd.newStatus && upd.newStatus !== upd.previousStatus}
										<span class="rounded-full bg-sky-50 px-2 py-0.5 font-medium text-sky-800">
											→ {STATUS_LABELS[upd.newStatus]}
										</span>
									{/if}
								</div>
								<p class="text-slate-800">{upd.updateText}</p>
								{#if upd.obstacles}
									<p class="text-xs text-amber-800">Obstáculos: {upd.obstacles}</p>
								{/if}
								{#if upd.supportRequested}
									<p class="text-xs text-purple-800">Apoyo requerido: {upd.supportRequested}</p>
								{/if}
								{#if upd.areaName}
									<p class="text-xs text-slate-500">Área involucrada: {upd.areaName}</p>
								{/if}
							</li>
						{/each}
					</ol>
				{/if}
			</div>

			{#if data.canUpdate}
				<form
					method="POST"
					action="?/addUpdate"
					{@attach enhance()}
					class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
				>
					<h2 class="text-base font-semibold text-slate-900">Agregar actualización</h2>
					<div>
						<label for="updateText" class="mb-1 block text-xs font-medium text-slate-700">
							Avance o acción realizada
						</label>
						<textarea id="updateText" name="updateText" rows="3" required class="w-full rounded-xl border-slate-300 text-sm"></textarea>
					</div>
					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<label for="obstacles" class="mb-1 block text-xs font-medium text-slate-700">Obstáculos</label>
							<input id="obstacles" name="obstacles" class="w-full rounded-xl border-slate-300 text-sm" />
						</div>
						<div>
							<label for="supportRequested" class="mb-1 block text-xs font-medium text-slate-700">Apoyo requerido</label>
							<input id="supportRequested" name="supportRequested" class="w-full rounded-xl border-slate-300 text-sm" />
						</div>
						<div>
							<label for="responsibleAreaId" class="mb-1 block text-xs font-medium text-slate-700">Área</label>
							<select id="responsibleAreaId" name="responsibleAreaId" class="w-full rounded-xl border-slate-300 text-sm">
								<option value="">Sin cambio / Opcional</option>
								{#each data.areas as a}
									<option value={a.id}>{a.name}</option>
								{/each}
							</select>
						</div>
						<div>
							<label for="newStatus" class="mb-1 block text-xs font-medium text-slate-700">Cambiar estado</label>
							<select id="newStatus" name="newStatus" class="w-full rounded-xl border-slate-300 text-sm">
								{#each INCIDENT_STATUS_LIST.filter((s) => s !== 'cerrada') as s}
									<option value={s} selected={s === data.incident.status}>{STATUS_LABELS[s]}</option>
								{/each}
							</select>
						</div>
					</div>
					<button
						type="submit"
						class="rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
					>
						Guardar seguimiento
					</button>
				</form>
			{/if}
		</div>

		<!-- Columna lateral: Evidencias y cierre/reapertura -->
		<div class="space-y-6">
			<EvidenceSection items={data.attachments} canUpload={data.canUpdate} defaultKind="inicial" />

			{#if data.canCloseOrDelete && data.incident.status !== 'cerrada'}
				<form
					method="POST"
					action="?/close"
					{@attach enhance()}
					class="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
				>
					<h2 class="text-sm font-semibold text-slate-900">Cerrar incidencia</h2>
					<div>
						<label for="resolutionSummary" class="mb-1 block text-xs font-medium text-slate-700">
							Descripción de la solución
						</label>
						<textarea id="resolutionSummary" name="resolutionSummary" rows="2" required class="w-full rounded-xl border-slate-300 text-sm"></textarea>
					</div>
					<div>
						<label for="resolutionResult" class="mb-1 block text-xs font-medium text-slate-700">
							Resultado obtenido
						</label>
						<textarea id="resolutionResult" name="resolutionResult" rows="2" required class="w-full rounded-xl border-slate-300 text-sm"></textarea>
					</div>
					<button
						type="submit"
						class="w-full rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
					>
						Cerrar incidencia
					</button>
				</form>
			{/if}

			{#if data.canReopen}
				<form
					method="POST"
					action="?/reopen"
					{@attach enhance()}
					class="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
				>
					<label for="reason" class="block text-xs font-semibold text-slate-700">
						Motivo de reapertura (solo administración)
					</label>
					<input id="reason" name="reason" required class="w-full rounded-xl border-slate-300 text-sm" />
					<button
						type="submit"
						class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
					>
						<RotateCcw class="h-4 w-4" />
						Reabrir incidencia
					</button>
				</form>
			{/if}
		</div>
	</div>
</div>
