<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { RISK_LABELS, RISK_LEVELS, STATUS_LABELS, INCIDENT_STATUS_LIST } from '#lib/schemas/incidents';
	import { Plus, Search, X } from '@lucide/svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let showCreate = $state(false);

	$effect(() => {
		if (page.url.searchParams.get('new') === '1') {
			showCreate = true;
		}
	});
	let extraCategories = $state<Array<{ id: number; name: string }>>([]);
	let selectedCategoryId = $state<string>('');
	let addingCategory = $state(false);
	let newCategoryName = $state('');
	let categoryError = $state<string | null>(null);
	let savingCategory = $state(false);

	const allCategories = $derived.by(() => {
		const map = new Map<number, { id: number; name: string }>();
		for (const c of data.categories) map.set(c.id, { id: c.id, name: c.name });
		for (const c of extraCategories) map.set(c.id, c);
		return [...map.values()];
	});

	async function createCategoryInline() {
		categoryError = null;
		const trimmed = newCategoryName.trim();
		if (trimmed.length < 2) {
			categoryError = 'Escribe al menos 2 caracteres.';
			return;
		}
		savingCategory = true;
		try {
			const res = await fetch('/api/catalogs/categories', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: trimmed })
			});
			const payload = await res.json();
			if (!res.ok) {
				categoryError = payload.error ?? 'No se pudo crear la categoría.';
				return;
			}
			extraCategories = [...extraCategories, payload.category];
			selectedCategoryId = String(payload.category.id);
			newCategoryName = '';
			addingCategory = false;
		} catch {
			categoryError = 'Error de red al crear la categoría.';
		} finally {
			savingCategory = false;
		}
	}

	function riskBadgeClass(risk: string): string {
		switch (risk) {
			case 'critico':
				return 'bg-red-100 text-red-800';
			case 'alto':
				return 'bg-orange-100 text-orange-800';
			case 'medio':
				return 'bg-amber-100 text-amber-800';
			default:
				return 'bg-slate-100 text-slate-700';
		}
	}
</script>

<svelte:head>
	<title>Incidencias — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Necesidades e Incidencias</h1>
			<p class="mt-1 text-sm text-slate-600">
				Registro operativo con historial cronológico inmutable.
			</p>
		</div>
		{#if data.canCreate}
			<button
				type="button"
				onclick={() => (showCreate = !showCreate)}
				class="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
			>
				<Plus class="h-4 w-4" />
				{showCreate ? 'Ocultar formulario' : 'Nueva incidencia'}
			</button>
		{/if}
	</div>

	{#if form?.error}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			{form.error}
		</div>
	{/if}

	{#if showCreate && data.canCreate}
		<!-- Modal de captura rápida -->
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
			role="dialog"
			aria-modal="true"
		>
			<div class="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
				<div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
					<div>
						<h2 class="text-lg font-semibold text-slate-900">Nueva Incidencia Operativa</h2>
						<p class="text-xs text-amber-700">No incluir datos personales identificables de pacientes.</p>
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
				{#if data.isCentral}
					<div>
						<label for="hospitalId" class="mb-1 block text-xs font-medium text-slate-700">Hospital</label>
						<select id="hospitalId" name="hospitalId" required class="w-full rounded-lg border-slate-300 text-sm">
							<option value="">Selecciona hospital...</option>
							{#each data.hospitals as h}
								<option value={h.id}>{h.code} — {h.name}</option>
							{/each}
						</select>
					</div>
				{/if}

				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="categoryId" class="block text-xs font-medium text-slate-700">Categoría</label>
						<button
							type="button"
							onclick={() => {
								addingCategory = !addingCategory;
								categoryError = null;
							}}
							class="text-[11px] font-medium text-sky-700 hover:underline"
						>
							{addingCategory ? 'Cancelar' : '+ Nueva'}
						</button>
					</div>
					<select
						id="categoryId"
						name="categoryId"
						required
						bind:value={selectedCategoryId}
						class="w-full rounded-lg border-slate-300 text-sm"
					>
						<option value="">Selecciona...</option>
						{#each allCategories as c}
							<option value={String(c.id)}>{c.name}</option>
						{/each}
					</select>

					{#if addingCategory}
						<div class="mt-2 space-y-1.5 rounded-lg border border-sky-200 bg-sky-50 p-2">
							<div class="flex gap-1.5">
								<input
									type="text"
									bind:value={newCategoryName}
									placeholder="Nombre de categoría..."
									class="min-w-0 flex-1 rounded border-slate-300 px-2 py-1 text-xs"
								/>
								<button
									type="button"
									disabled={savingCategory}
									onclick={createCategoryInline}
									class="rounded bg-sky-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-800 disabled:opacity-50"
								>
									{savingCategory ? '...' : 'Crear'}
								</button>
							</div>
							{#if categoryError}
								<p class="text-[11px] text-red-700">{categoryError}</p>
							{/if}
						</div>
					{/if}
				</div>

				<div>
					<label for="incidentTypeId" class="mb-1 block text-xs font-medium text-slate-700">Tipo</label>
					<select id="incidentTypeId" name="incidentTypeId" required class="w-full rounded-lg border-slate-300 text-sm">
						<option value="">Selecciona...</option>
						{#each data.incidentTypes as t}
							<option value={t.id}>{t.name}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="riskLevel" class="mb-1 block text-xs font-medium text-slate-700">Nivel de riesgo</label>
					<select id="riskLevel" name="riskLevel" class="w-full rounded-lg border-slate-300 text-sm">
						{#each RISK_LEVELS as r}
							<option value={r} selected={r === 'medio'}>{RISK_LABELS[r]}</option>
						{/each}
					</select>
				</div>
			</div>

			<div>
				<label for="title" class="mb-1 block text-xs font-medium text-slate-700">
					Tema, equipo o descripción breve
				</label>
				<input
					id="title"
					name="title"
					required
					placeholder="Ej. Tomógrafo fuera de servicio"
					class="w-full rounded-lg border-slate-300 text-sm"
				/>
			</div>

			<div>
				<label for="description" class="mb-1 block text-xs font-medium text-slate-700">
					Descripción del problema o necesidad
				</label>
				<textarea
					id="description"
					name="description"
					rows="3"
					required
					class="w-full rounded-lg border-slate-300 text-sm"
				></textarea>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				<div>
					<label for="operationalImpact" class="mb-1 block text-xs font-medium text-slate-700">
						Impacto operativo (opcional)
					</label>
					<input id="operationalImpact" name="operationalImpact" class="w-full rounded-lg border-slate-300 text-sm" />
				</div>
				<div>
					<label for="initialActions" class="mb-1 block text-xs font-medium text-slate-700">
						Acciones iniciales realizadas (opcional)
					</label>
					<input id="initialActions" name="initialActions" class="w-full rounded-lg border-slate-300 text-sm" />
				</div>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
				<label class="inline-flex items-center gap-2 text-sm text-slate-700">
					<input type="checkbox" name="requiresSupport" class="rounded border-slate-300 text-sky-700" />
					Requiere apoyo de administración central
				</label>
				<div class="flex gap-2">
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
						Registrar incidencia
					</button>
				</div>
			</div>
		</form>
			</div>
		</div>
	{/if}

	<!-- Quick filter chips -->
	<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
		<a
			href="/incidencias"
			class="rounded-full border px-3 py-1 transition {!data.filters.riskLevel && !data.filters.status
				? 'border-sky-700 bg-sky-700 text-white'
				: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}"
		>
			Todas
		</a>
		<a
			href="/incidencias?riskLevel=critico"
			class="rounded-full border px-3 py-1 transition {data.filters.riskLevel === 'critico'
				? 'border-red-600 bg-red-600 text-white'
				: 'border-slate-200 bg-white text-red-700 hover:bg-red-50'}"
		>
			Riesgo Crítico
		</a>
		<a
			href="/incidencias?riskLevel=alto"
			class="rounded-full border px-3 py-1 transition {data.filters.riskLevel === 'alto'
				? 'border-orange-600 bg-orange-600 text-white'
				: 'border-slate-200 bg-white text-orange-700 hover:bg-orange-50'}"
		>
			Riesgo Alto
		</a>
		<a
			href="/incidencias?status=nueva"
			class="rounded-full border px-3 py-1 transition {data.filters.status === 'nueva'
				? 'border-sky-600 bg-sky-600 text-white'
				: 'border-slate-200 bg-white text-sky-700 hover:bg-sky-50'}"
		>
			Nuevas
		</a>
	</div>

	<!-- Filtros -->
	<form method="GET" class="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
		<div class="relative lg:col-span-2">
			<Search class="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
			<input
				name="q"
				value={data.filters.q}
				placeholder="Buscar por tema o descripción..."
				class="w-full rounded-lg border-slate-300 pl-9 text-sm"
			/>
		</div>

		{#if data.isCentral}
			<select name="hospitalId" class="rounded-lg border-slate-300 text-sm">
				<option value="">Todos los hospitales</option>
				{#each data.hospitals as h}
					<option value={h.id} selected={data.filters.hospitalId === h.id}>{h.code}</option>
				{/each}
			</select>
		{/if}

		<select name="categoryId" class="rounded-lg border-slate-300 text-sm">
			<option value="">Todas las categorías</option>
			{#each data.categories as c}
				<option value={c.id} selected={data.filters.categoryId === c.id}>{c.name}</option>
			{/each}
		</select>

		<select name="riskLevel" class="rounded-lg border-slate-300 text-sm">
			<option value="">Todos los riesgos</option>
			{#each RISK_LEVELS as r}
				<option value={r} selected={data.filters.riskLevel === r}>{RISK_LABELS[r]}</option>
			{/each}
		</select>

		<div class="flex gap-2">
			<select name="status" class="min-w-0 flex-1 rounded-lg border-slate-300 text-sm">
				<option value="">Todos los estados</option>
				{#each INCIDENT_STATUS_LIST as s}
					<option value={s} selected={data.filters.status === s}>{STATUS_LABELS[s]}</option>
				{/each}
			</select>
			<button
				type="submit"
				class="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
			>
				Filtrar
			</button>
		</div>
	</form>

	<!-- Listado -->
	<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Incidencia</th>
					{#if data.isCentral}
						<th class="px-4 py-3">Hospital</th>
					{/if}
					<th class="px-4 py-3">Categoría</th>
					<th class="px-4 py-3">Riesgo</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3">Revisión</th>
					<th class="px-4 py-3">Fecha</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#if data.incidents.length === 0}
					<tr>
						<td colspan={data.isCentral ? 7 : 6} class="px-4 py-8 text-center text-slate-500">
							No hay incidencias registradas con los filtros actuales.
						</td>
					</tr>
				{/if}
				{#each data.incidents as inc}
					<tr class="hover:bg-slate-50">
						<td class="px-4 py-3">
							<a href="/incidencias/{inc.slug}" class="font-medium text-sky-800 hover:underline">
								{inc.title}
							</a>
							<div class="text-xs text-slate-500">
								{inc.typeName} · {inc.creatorName}
								{#if inc.requiresSupport}
									<span class="ml-1 rounded bg-purple-100 px-1.5 py-0.5 text-purple-800">Apoyo</span>
								{/if}
							</div>
						</td>
						{#if data.isCentral}
							<td class="px-4 py-3 font-mono text-xs text-slate-700">{inc.hospitalCode}</td>
						{/if}
						<td class="px-4 py-3 text-xs text-slate-600">{inc.categoryName}</td>
						<td class="px-4 py-3">
							<span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium {riskBadgeClass(inc.riskLevel)}">
								{RISK_LABELS[inc.riskLevel]}
							</span>
						</td>
						<td class="px-4 py-3 text-xs font-medium text-slate-700">
							{STATUS_LABELS[inc.status]}
						</td>
						<td class="px-4 py-3 text-xs">
							{#if inc.reviewedByAdminAt}
								<span class="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Revisada</span>
							{:else}
								<span class="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">Sin revisar</span>
							{/if}
						</td>
						<td class="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
							{new Date(inc.createdAt).toLocaleDateString('es-MX')}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
