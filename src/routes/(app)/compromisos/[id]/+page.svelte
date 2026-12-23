<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		COMMITMENT_STATUS_LABELS,
		COMMITMENT_STATUS_LIST,
		DIRECTION_LABELS
	} from '#lib/schemas/commitments';
	import EvidenceSection from '#lib/components/EvidenceSection.svelte';
	import { ArrowLeft, CheckCircle2 } from '@lucide/svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let newDueDateInput = $state('');

	function formatDateInput(raw: string): string {
		const digits = raw.replace(/\D/g, '').slice(0, 8);
		if (digits.length <= 2) return digits;
		if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
		return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
	}
</script>

<svelte:head>
	<title>Compromiso #{data.commitment.id} — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href="/compromisos"
			class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
		>
			<ArrowLeft class="h-4 w-4" />
			Volver a compromisos
		</a>

		{#if data.isCentral && data.commitment.status === 'cumplido' && !data.commitment.validatedByAdminAt}
			<form method="POST" action="?/validate" {@attach enhance()}>
				<button
					type="submit"
					class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-800"
				>
					<CheckCircle2 class="h-3.5 w-3.5" />
					Validar cumplimiento
				</button>
			</form>
		{/if}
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
		<!-- Columna principal -->
		<div class="space-y-6 lg:col-span-2">
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
					<div>
						<div class="text-xs font-medium text-slate-500">
							Compromiso #{data.commitment.id} · {DIRECTION_LABELS[data.commitment.direction]}
							{#if data.commitment.hospitalCode}
								· {data.commitment.hospitalCode}
							{/if}
						</div>
						<h1 class="mt-1 text-xl font-semibold tracking-tight text-slate-900">
							{data.commitment.description}
						</h1>
					</div>
					<div class="flex flex-wrap gap-2 text-xs font-medium">
						<span class="rounded-full bg-sky-100 px-2.5 py-1 text-sky-800">
							{COMMITMENT_STATUS_LABELS[data.commitment.status]}
						</span>
						{#if data.commitment.isOverdue}
							<span class="rounded-full bg-red-100 px-2.5 py-1 text-red-800">Vencido</span>
						{:else if data.commitment.isDueSoon}
							<span class="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">Próximo a vencer</span>
						{/if}
						{#if data.commitment.validatedByAdminAt}
							<span class="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">Validado</span>
						{/if}
					</div>
				</div>

				<div class="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
					<div class="rounded-xl bg-slate-50 p-3 text-xs">
						<span class="font-semibold text-slate-900">Entregable esperado:</span>
						<div class="mt-0.5 text-slate-700">{data.commitment.expectedDeliverable}</div>
					</div>
					<div class="rounded-xl bg-slate-50 p-3 text-xs">
						<span class="font-semibold text-slate-900">Fecha límite:</span>
						<div class="mt-0.5 font-medium text-slate-900 tabular-nums">
							{new Date(data.commitment.dueDate).toLocaleDateString('es-MX')}
						</div>
					</div>
					<div>
						<span class="font-medium text-slate-900">Responsable:</span>
						{data.commitment.assignedUserName ?? 'Sin usuario asignado'}
					</div>
					<div>
						<span class="font-medium text-slate-900">Área responsable:</span>
						{data.commitment.areaName ?? 'Sin área asignada'}
					</div>
					{#if data.commitment.incidentSlug}
						<div class="sm:col-span-2">
							<span class="font-medium text-slate-900">Incidencia vinculada:</span>
							<a href="/incidencias/{data.commitment.incidentSlug}" class="text-sky-700 hover:underline">
								{data.commitment.incidentTitle}
							</a>
						</div>
					{/if}
				</div>

				{#if data.commitment.completionNotes}
					<div class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
						<div class="font-semibold">Cumplimiento documentado</div>
						<p class="mt-1">{data.commitment.completionNotes}</p>
					</div>
				{/if}
			</div>

			<!-- Línea de tiempo -->
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<h2 class="text-base font-semibold text-slate-900">Historial de avances y cambios</h2>
				{#if data.updates.length === 0}
					<p class="mt-3 text-sm text-slate-500">Sin avances registrados aún.</p>
				{:else}
					<ol class="mt-5 space-y-5 border-l-2 border-slate-200 pl-5">
						{#each data.updates as u}
							<li class="relative space-y-1.5 text-sm">
								<span class="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-sky-600 ring-2 ring-sky-100"></span>
								<div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
									<span class="font-semibold text-slate-900">{u.authorName}</span>
									<span>· {new Date(u.createdAt).toLocaleString('es-MX')}</span>
									{#if u.newStatus && u.newStatus !== u.previousStatus}
										<span class="rounded-full bg-sky-50 px-2 py-0.5 font-medium text-sky-800">
											→ {COMMITMENT_STATUS_LABELS[u.newStatus]}
										</span>
									{/if}
									{#if u.newDueDate}
										<span class="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
											Nueva fecha: {new Date(u.newDueDate).toLocaleDateString('es-MX')}
										</span>
									{/if}
								</div>
								<p class="text-slate-800">{u.comment}</p>
								{#if u.obstacles}
									<p class="text-xs text-amber-800">Obstáculos: {u.obstacles}</p>
								{/if}
							</li>
						{/each}
					</ol>
				{/if}
			</div>

			{#if data.canUpdate && data.commitment.status !== 'cumplido'}
				<form
					method="POST"
					action="?/addUpdate"
					{@attach enhance()}
					class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
				>
					<h2 class="text-base font-semibold text-slate-900">Registrar avance / actualización</h2>
					<div>
						<label for="comment" class="mb-1 block text-xs font-medium text-slate-700">Comentario o avance</label>
						<textarea id="comment" name="comment" rows="2" required class="w-full rounded-xl border-slate-300 text-sm"></textarea>
					</div>
					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<label for="obstacles" class="mb-1 block text-xs font-medium text-slate-700">Obstáculos</label>
							<input id="obstacles" name="obstacles" class="w-full rounded-xl border-slate-300 text-sm" />
						</div>
						<div>
							<label for="newDueDate" class="mb-1 block text-xs font-medium text-slate-700">Reprogramar fecha (dd/mm/aaaa)</label>
							<input
								id="newDueDate"
								name="newDueDate"
								type="text"
								inputmode="numeric"
								maxlength="10"
								pattern="\d&#123;2&#125;/\d&#123;2&#125;/\d&#123;4&#125;"
								placeholder="dd/mm/aaaa"
								value={newDueDateInput}
								oninput={(e) => {
									newDueDateInput = formatDateInput(e.currentTarget.value);
								}}
								class="w-full rounded-xl border-slate-300 text-sm tabular-nums"
							/>
						</div>
						<div>
							<label for="newAssignedUserId" class="mb-1 block text-xs font-medium text-slate-700">Reasignar usuario</label>
							<select id="newAssignedUserId" name="newAssignedUserId" class="w-full rounded-xl border-slate-300 text-sm">
								<option value="">Sin cambio</option>
								{#each data.users as u}
									<option value={u.id}>{u.fullName}</option>
								{/each}
							</select>
						</div>
						<div>
							<label for="newStatus" class="mb-1 block text-xs font-medium text-slate-700">Estado</label>
							<select id="newStatus" name="newStatus" class="w-full rounded-xl border-slate-300 text-sm">
								{#each COMMITMENT_STATUS_LIST.filter((s) => s !== 'cumplido') as s}
									<option value={s} selected={s === data.commitment.status}>{COMMITMENT_STATUS_LABELS[s]}</option>
								{/each}
							</select>
						</div>
					</div>
					<button
						type="submit"
						class="rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
					>
						Guardar avance
					</button>
				</form>
			{/if}
		</div>

		<!-- Columna lateral: Evidencias y cumplimiento -->
		<div class="space-y-6">
			<EvidenceSection
				items={data.attachments}
				canUpload={data.canUpdate && data.commitment.status !== 'cumplido'}
				defaultKind="cumplimiento"
				hintText="Adjuntar evidencia no marca cumplido el compromiso automáticamente."
			/>

			{#if data.canUpdate && data.commitment.status !== 'cumplido'}
				<form
					method="POST"
					action="?/complete"
					{@attach enhance()}
					class="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
				>
					<h2 class="text-sm font-semibold text-slate-900">Documentar cumplimiento</h2>
					<textarea
						name="completionNotes"
						rows="3"
						required
						placeholder="Describe la evidencia o resultado que acredita el cumplimiento..."
						class="w-full rounded-xl border-slate-300 text-sm"
					></textarea>
					<button
						type="submit"
						class="w-full rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
					>
						Marcar como cumplido
					</button>
				</form>
			{/if}
		</div>
	</div>
</div>
