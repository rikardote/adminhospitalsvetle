<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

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
						<li class="flex items-center justify-between gap-2 py-2">
							<div class="min-w-0">
								<span class={item.isActive ? 'text-slate-800' : 'text-slate-400 line-through'}>
									{item.name}
								</span>
								{#if 'hospitalCode' in item && item.hospitalCode}
									<span class="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
										{item.hospitalCode}
									</span>
								{/if}
							</div>
							<div class="flex shrink-0 items-center gap-2">
								{#if section.kind === 'category' && 'hospitalId' in item && item.hospitalId}
									<form method="POST" action="?/promoteGlobal" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="text-[11px] font-medium text-emerald-700 hover:underline">
											Hacer global
										</button>
									</form>
								{/if}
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
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
</div>
