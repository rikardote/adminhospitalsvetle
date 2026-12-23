<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		COMMITMENT_DIRECTION_LIST,
		COMMITMENT_STATUS_LABELS,
		COMMITMENT_STATUS_LIST,
		DIRECTION_LABELS
	} from '#lib/schemas/commitments';
	import { Plus, X } from '@lucide/svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let showCreate = $state(false);
	let dueDateInput = $state('');

	function formatDateInput(raw: string): string {
		const digits = raw.replace(/\D/g, '').slice(0, 8);
		if (digits.length <= 2) return digits;
		if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
		return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
	}

	$effect(() => {
		if (data.prefillIncidentId) {
			showCreate = true;
		}
	});
</script>

<svelte:head>
	<title>Compromisos — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Compromisos y Solicitudes</h1>
			<p class="mt-1 text-sm text-slate-600">
				Acciones acordadas con responsable, área, fecha límite e historial.
			</p>
		</div>
		{#if data.canCreateUpward || data.canCreateDownward}
			<button
				type="button"
				onclick={() => (showCreate = !showCreate)}
				class="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
			>
				<Plus class="h-4 w-4" />
				{showCreate ? 'Ocultar formulario' : 'Nuevo compromiso'}
			</button>
		{/if}
	</div>

	{#if form?.error}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			{form.error}
		</div>
	{/if}

	{#if showCreate}
		<!-- Modal de creación de compromiso -->
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
			role="dialog"
			aria-modal="true"
		>
			<div class="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
				<div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
					<div>
						<h2 class="text-lg font-semibold text-slate-900">Registrar Compromiso</h2>
						<p class="text-xs text-slate-500">Define dirección, responsable o área y fecha compromiso.</p>
					</div>
					<button
						type="button"
						onclick={() => (showCreate = false)}
						class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
					>
						<X class="h-5 w-5" />
					</button>
				</div>

				<form
					method="POST"
					action="?/create"
					{@attach enhance()}
					class="space-y-4"
				>

			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<div>
					<label for="direction" class="mb-1 block text-xs font-medium text-slate-700">Dirección</label>
					<select id="direction" name="direction" required class="w-full rounded-lg border-slate-300 text-sm">
						{#if data.canCreateUpward}
							<option value="ascendente">{DIRECTION_LABELS.ascendente}</option>
						{/if}
						{#if data.canCreateDownward}
							<option value="descendente">{DIRECTION_LABELS.descendente}</option>
							<option value="interno">{DIRECTION_LABELS.interno}</option>
						{/if}
					</select>
				</div>

				{#if data.isCentral}
					<div>
						<label for="hospitalId" class="mb-1 block text-xs font-medium text-slate-700">Hospital (opcional p/ interno)</label>
						<select id="hospitalId" name="hospitalId" class="w-full rounded-lg border-slate-300 text-sm">
							<option value="">Sin hospital / Central</option>
							{#each data.hospitals as h}
								<option value={h.id}>{h.code} — {h.name}</option>
							{/each}
						</select>
					</div>
				{/if}

				<div>
					<label for="incidentId" class="mb-1 block text-xs font-medium text-slate-700">Incidencia vinculada (opcional)</label>
					<select id="incidentId" name="incidentId" class="w-full rounded-lg border-slate-300 text-sm">
						<option value="">Compromiso independiente</option>
						{#each data.incidents as inc}
							<option value={inc.id} selected={data.prefillIncidentId === inc.id}>
								#{inc.id} — {inc.title}
							</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="dueDate" class="mb-1 block text-xs font-medium text-slate-700">Fecha compromiso (dd/mm/aaaa)</label>
					<input
						id="dueDate"
						name="dueDate"
						type="text"
						inputmode="numeric"
						maxlength="10"
						pattern="\d&#123;2&#125;/\d&#123;2&#125;/\d&#123;4&#125;"
						placeholder="dd/mm/aaaa"
						required
						value={dueDateInput}
						oninput={(e) => {
							dueDateInput = formatDateInput(e.currentTarget.value);
						}}
						class="w-full rounded-lg border-slate-300 text-sm tabular-nums"
					/>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div>
					<label for="responsibleAreaId" class="mb-1 block text-xs font-medium text-slate-700">Área responsable</label>
					<select id="responsibleAreaId" name="responsibleAreaId" class="w-full rounded-lg border-slate-300 text-sm">
						<option value="">Opcional si se asigna usuario</option>
						{#each data.areas as a}
							<option value={a.id}>{a.name}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="assignedUserId" class="mb-1 block text-xs font-medium text-slate-700">Usuario responsable</label>
					<select id="assignedUserId" name="assignedUserId" class="w-full rounded-lg border-slate-300 text-sm">
						<option value="">Opcional si se asigna área</option>
						{#each data.users as u}
							<option value={u.id}>{u.fullName}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div>
					<label for="description" class="mb-1 block text-xs font-medium text-slate-700">
						Acción comprometida
					</label>
					<textarea id="description" name="description" rows="2" required class="w-full rounded-lg border-slate-300 text-sm"></textarea>
				</div>
				<div>
					<label for="expectedDeliverable" class="mb-1 block text-xs font-medium text-slate-700">
						Resultado o entregable esperado
					</label>
					<textarea id="expectedDeliverable" name="expectedDeliverable" rows="2" required class="w-full rounded-lg border-slate-300 text-sm"></textarea>
				</div>
			</div>

			<div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
				<button
					type="button"
					onclick={() => (showCreate = false)}
					class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
				>
					Cancelar
				</button>
				<button
					type="submit"
					class="rounded-xl bg-sky-700 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
				>
					Guardar compromiso
				</button>
			</div>
		</form>
			</div>
		</div>
	{/if}

	<!-- Quick filter chips -->
	<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
		<a
			href="/compromisos"
			class="rounded-full border px-3 py-1 transition {!data.filters.direction && !data.filters.status
				? 'border-sky-700 bg-sky-700 text-white'
				: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
		>
			Todos
		</a>
		<a
			href="/compromisos?status=vencido"
			class="rounded-full border px-3 py-1 transition {data.filters.status === 'vencido'
				? 'border-red-600 bg-red-600 text-white'
				: 'border-slate-200 bg-white text-red-700 hover:bg-red-50'}"
		>
			Vencidos
		</a>
		<a
			href="/compromisos?direction=ascendente"
			class="rounded-full border px-3 py-1 transition {data.filters.direction === 'ascendente'
				? 'border-sky-600 bg-sky-600 text-white'
				: 'border-slate-200 bg-white text-sky-700 hover:bg-sky-50'}"
		>
			Ascendentes
		</a>
		<a
			href="/compromisos?direction=descendente"
			class="rounded-full border px-3 py-1 transition {data.filters.direction === 'descendente'
				? 'border-indigo-600 bg-indigo-600 text-white'
				: 'border-slate-200 bg-white text-indigo-700 hover:bg-indigo-50'}"
		>
			Descendentes
		</a>
	</div>

	<!-- Filtros -->
	<form method="GET" class="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
		<select name="direction" class="rounded-lg border-slate-300 text-sm">
			<option value="">Todas las direcciones</option>
			{#each COMMITMENT_DIRECTION_LIST as d}
				<option value={d} selected={data.filters.direction === d}>{DIRECTION_LABELS[d]}</option>
			{/each}
		</select>

		<select name="status" class="rounded-lg border-slate-300 text-sm">
			<option value="">Todos los estados</option>
			<option value="vencido" selected={data.filters.status === 'vencido'}>Vencido (calculado)</option>
			{#each COMMITMENT_STATUS_LIST as s}
				<option value={s} selected={data.filters.status === s}>{COMMITMENT_STATUS_LABELS[s]}</option>
			{/each}
		</select>

		{#if data.isCentral}
			<select name="hospitalId" class="rounded-lg border-slate-300 text-sm">
				<option value="">Todos los hospitales</option>
				{#each data.hospitals as h}
					<option value={h.id} selected={data.filters.hospitalId === h.id}>{h.code}</option>
				{/each}
			</select>
		{/if}

		<select name="areaId" class="rounded-lg border-slate-300 text-sm">
			<option value="">Todas las áreas</option>
			{#each data.areas as a}
				<option value={a.id} selected={data.filters.areaId === a.id}>{a.name}</option>
			{/each}
		</select>

		<button
			type="submit"
			class="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
		>
			Filtrar
		</button>
	</form>

	<!-- Listado -->
	<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Compromiso</th>
					<th class="px-4 py-3">Dirección</th>
					<th class="px-4 py-3">Hospital</th>
					<th class="px-4 py-3">Responsable</th>
					<th class="px-4 py-3">Fecha límite</th>
					<th class="px-4 py-3">Estado</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.commitments.length === 0}
					<tr>
						<td colspan="6" class="px-4 py-8 text-center text-slate-500">
							No hay compromisos registrados.
						</td>
					</tr>
				{/if}
				{#each data.commitments as c}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3">
							<a href="/compromisos/{c.id}" class="font-medium text-sky-800 hover:underline">
								#{c.id} — {c.description}
							</a>
							<div class="text-xs text-slate-500">
								Entregable: {c.expectedDeliverable}
								{#if c.incidentId}
									· <span class="text-sky-700">Incidencia #{c.incidentId}</span>
								{/if}
							</div>
						</td>
						<td class="px-4 py-3 text-xs text-slate-600">{c.direction}</td>
						<td class="px-4 py-3 font-mono text-xs text-slate-700">{c.hospitalCode ?? 'Central'}</td>
						<td class="px-4 py-3 text-xs text-slate-700">
							<div>{c.assignedUserName ?? 'Sin usuario'}</div>
							<div class="text-slate-500">{c.areaName ?? ''}</div>
						</td>
						<td class="px-4 py-3 whitespace-nowrap text-xs">
							<div>{new Date(c.dueDate).toLocaleDateString('es-MX')}</div>
							{#if c.isOverdue}
								<span class="inline-block rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-800">
									Vencido
								</span>
							{:else if c.isDueSoon}
								<span class="inline-block rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">
									Próximo a vencer
								</span>
							{/if}
						</td>
						<td class="px-4 py-3 text-xs font-medium text-slate-700">
							{COMMITMENT_STATUS_LABELS[c.status]}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
