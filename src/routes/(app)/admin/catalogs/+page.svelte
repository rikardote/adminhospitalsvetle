<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const sections = $derived([
		{ kind: 'category', title: 'Categorías de incidencias', items: data.categories },
		{ kind: 'area', title: 'Áreas responsables', items: data.areas },
		{ kind: 'incident_type', title: 'Tipos de incidencia', items: data.incidentTypes }
	]);
</script>

<svelte:head>
	<title>Catálogos — Administración</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Catálogos Configurables</h1>
		<p class="mt-1 text-sm text-slate-600">
			Administra categorías, áreas responsables y tipos de incidencia sin modificar código.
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

	<div class="grid gap-6 lg:grid-cols-3">
		{#each sections as section}
			<div class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
				<h2 class="text-base font-semibold text-slate-900">{section.title}</h2>

				<form method="POST" action="?/create" {@attach enhance()} class="mt-3 flex gap-2">
					<input type="hidden" name="kind" value={section.kind} />
					<input
						name="name"
						required
						placeholder="Nuevo elemento..."
						class="min-w-0 flex-1 rounded-lg border-slate-300 text-sm"
					/>
					<button
						type="submit"
						class="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
					>
						Agregar
					</button>
				</form>

				<ul class="mt-4 divide-y divide-slate-100 text-sm">
					{#each section.items as item}
						<li class="flex items-center justify-between py-2">
							<span class={item.isActive ? 'text-slate-800' : 'text-slate-400 line-through'}>
								{item.name}
							</span>
							<form method="POST" action="?/toggle" {@attach enhance()}>
								<input type="hidden" name="kind" value={section.kind} />
								<input type="hidden" name="id" value={item.id} />
								<input type="hidden" name="nextState" value={String(!item.isActive)} />
								<button
									type="submit"
									class="text-xs font-medium text-sky-700 hover:underline"
								>
									{item.isActive ? 'Desactivar' : 'Activar'}
								</button>
							</form>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</div>
