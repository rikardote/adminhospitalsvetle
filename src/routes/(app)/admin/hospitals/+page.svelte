<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Hospitales — Administración</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Catálogo de Hospitales</h1>
		<p class="mt-1 text-sm text-slate-600">
			Alta y estado operativo de hospitales. Desactivar un hospital conserva su historial y revoca accesos activos.
		</p>
	</div>

	{#if form?.error}
		<div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			{form.error}
		</div>
	{/if}
	{#if form?.success}
		<div class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
			{form.success}
		</div>
	{/if}

	<form
		method="POST"
		action="?/create"
		{@attach enhance()}
		class="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
	>
		<div>
			<label for="code" class="mb-1 block text-xs font-medium text-slate-700">Clave</label>
			<input
				id="code"
				name="code"
				required
				placeholder="Ej. HG5"
				class="w-full rounded-lg border-slate-300 text-sm"
			/>
		</div>
		<div>
			<label for="name" class="mb-1 block text-xs font-medium text-slate-700">Nombre oficial</label>
			<input
				id="name"
				name="name"
				required
				placeholder="Hospital General..."
				class="w-full rounded-lg border-slate-300 text-sm"
			/>
		</div>
		<div>
			<label for="location" class="mb-1 block text-xs font-medium text-slate-700">Ubicación</label>
			<input
				id="location"
				name="location"
				placeholder="Ciudad / Municipio"
				class="w-full rounded-lg border-slate-300 text-sm"
			/>
		</div>
		<div class="flex items-end gap-2">
			<div class="flex-1">
				<label for="contactInfo" class="mb-1 block text-xs font-medium text-slate-700">Contacto</label>
				<input
					id="contactInfo"
					name="contactInfo"
					placeholder="Teléfono / Ext."
					class="w-full rounded-lg border-slate-300 text-sm"
				/>
			</div>
			<button
				type="submit"
				class="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
			>
				Agregar
			</button>
		</div>
	</form>

	<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Clave</th>
					<th class="px-4 py-3">Nombre</th>
					<th class="px-4 py-3">Ubicación</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3 text-right">Acción</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.hospitals as h}
					<tr>
						<td class="px-4 py-3 font-mono font-medium text-slate-900">{h.code}</td>
						<td class="px-4 py-3 text-slate-800">{h.name}</td>
						<td class="px-4 py-3 text-slate-500">{h.location ?? '—'}</td>
						<td class="px-4 py-3">
							<span
								class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium {h.isActive
									? 'bg-emerald-100 text-emerald-800'
									: 'bg-slate-200 text-slate-700'}"
							>
								{h.isActive ? 'Activo' : 'Inactivo'}
							</span>
						</td>
						<td class="px-4 py-3 text-right">
							<form method="POST" action="?/toggle" {@attach enhance()} class="inline">
								<input type="hidden" name="id" value={h.id} />
								<input type="hidden" name="nextState" value={String(!h.isActive)} />
								<button
									type="submit"
									class="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
								>
									{h.isActive ? 'Desactivar' : 'Activar'}
								</button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
