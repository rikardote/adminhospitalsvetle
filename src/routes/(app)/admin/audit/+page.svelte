<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Auditoría — Administración</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Bitácora de Auditoría</h1>
		<p class="mt-1 text-sm text-slate-600">
			Registro cronológico de acciones institucionales relevantes.
		</p>
	</div>

	<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Fecha</th>
					<th class="px-4 py-3">Usuario</th>
					<th class="px-4 py-3">Hospital</th>
					<th class="px-4 py-3">Acción</th>
					<th class="px-4 py-3">Entidad</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.logs as log}
					<tr>
						<td class="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
							{new Date(log.createdAt).toLocaleString('es-MX')}
						</td>
						<td class="px-4 py-3">
							<div class="font-medium text-slate-800">{log.actorName ?? 'Sistema'}</div>
							<div class="text-xs text-slate-500">{log.actorEmail ?? ''}</div>
						</td>
						<td class="px-4 py-3 text-xs text-slate-600">{log.hospitalCode ?? 'Central'}</td>
						<td class="px-4 py-3 font-mono text-xs text-sky-800">{log.action}</td>
						<td class="px-4 py-3 text-xs text-slate-600">
							{log.entityType} #{log.entityId}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<div class="flex justify-between text-sm">
		{#if data.page > 1}
			<a href="?page={data.page - 1}" class="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">
				Anterior
			</a>
		{:else}
			<span></span>
		{/if}
		{#if data.logs.length === 30}
			<a href="?page={data.page + 1}" class="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50">
				Siguiente
			</a>
		{/if}
	</div>
</div>
