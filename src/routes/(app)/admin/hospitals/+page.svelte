<script lang="ts">
	import { enhance } from '$app/forms';
	import { Pencil, Plus, X } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let showCreate = $state(false);
	let editing = $state<{
		id: number;
		code: string;
		name: string;
		location: string;
		contactInfo: string;
	} | null>(null);
</script>

<svelte:head>
	<title>Centros de Trabajo — Administración</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-slate-900">
				Catálogo de Centros de Trabajo
			</h1>
			<p class="mt-1 text-sm text-slate-500">
				Alta, edición y estado operativo de hospitales y centros de trabajo. Desactivar conserva su historial y revoca accesos activos.
			</p>
		</div>
		<button
			type="button"
			onclick={() => (showCreate = true)}
			class="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
		>
			<Plus class="h-4 w-4" />
			Nuevo centro de trabajo
		</button>
	</div>

	<div class="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Clave</th>
					<th class="px-4 py-3">Nombre</th>
					<th class="px-4 py-3">Ubicación</th>
					<th class="px-4 py-3">Contacto</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3 text-right">Acciones</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.hospitals as h}
					<tr class="hover:bg-slate-50/70">
						<td class="px-4 py-3 font-mono font-medium text-slate-900">{h.code}</td>
						<td class="px-4 py-3 text-slate-800">{h.name}</td>
						<td class="px-4 py-3 text-slate-500">{h.location ?? '—'}</td>
						<td class="px-4 py-3 text-slate-500">{h.contactInfo ?? '—'}</td>
						<td class="px-4 py-3">
							<span
								class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium {h.isActive
									? 'bg-emerald-100 text-emerald-800'
									: 'bg-slate-200 text-slate-700'}"
							>
								{h.isActive ? 'Activo' : 'Inactivo'}
							</span>
						</td>
						<td class="px-4 py-3 text-right">
							<div class="inline-flex items-center gap-2">
								<button
									type="button"
									onclick={() =>
										(editing = {
											id: h.id,
											code: h.code,
											name: h.name,
											location: h.location ?? '',
											contactInfo: h.contactInfo ?? ''
										})}
									class="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100"
								>
									<Pencil class="h-3 w-3" />
									Editar
								</button>
								<form method="POST" action="?/toggle" {@attach enhance()} class="inline">
									<input type="hidden" name="id" value={h.id} />
									<input type="hidden" name="nextState" value={String(!h.isActive)} />
									<button
										type="submit"
										class="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
									>
										{h.isActive ? 'Desactivar' : 'Activar'}
									</button>
								</form>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

{#if showCreate}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
				<h2 class="text-lg font-semibold text-slate-900">Nuevo Centro de Trabajo</h2>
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
				{@attach enhance(() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') showCreate = false;
					};
				})}
				class="space-y-4"
			>
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<label for="code" class="mb-1 block text-xs font-medium text-slate-700">Clave</label>
						<input
							id="code"
							name="code"
							required
							placeholder="Ej. HG5"
							class="w-full rounded-xl border-slate-300 text-sm"
						/>
					</div>
					<div>
						<label for="contactInfo" class="mb-1 block text-xs font-medium text-slate-700">Contacto</label>
						<input
							id="contactInfo"
							name="contactInfo"
							placeholder="Teléfono / Ext."
							class="w-full rounded-xl border-slate-300 text-sm"
						/>
					</div>
				</div>

				<div>
					<label for="name" class="mb-1 block text-xs font-medium text-slate-700">Nombre oficial</label>
					<input
						id="name"
						name="name"
						required
						placeholder="Hospital General..."
						class="w-full rounded-xl border-slate-300 text-sm"
					/>
				</div>

				<div>
					<label for="location" class="mb-1 block text-xs font-medium text-slate-700">Ubicación</label>
					<input
						id="location"
						name="location"
						placeholder="Ciudad / Municipio"
						class="w-full rounded-xl border-slate-300 text-sm"
					/>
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
						Guardar centro
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

{#if editing}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
				<h2 class="text-lg font-semibold text-slate-900">Editar Centro de Trabajo</h2>
				<button
					type="button"
					onclick={() => (editing = null)}
					class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
				>
					<X class="h-5 w-5" />
				</button>
			</div>

			<form
				method="POST"
				action="?/update"
				{@attach enhance(() => {
					return async ({ result, update }) => {
						await update();
						if (result.type === 'success') editing = null;
					};
				})}
				class="space-y-4"
			>
				<input type="hidden" name="id" value={editing.id} />
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<label for="edit-code" class="mb-1 block text-xs font-medium text-slate-700">Clave</label>
						<input
							id="edit-code"
							name="code"
							required
							bind:value={editing.code}
							class="w-full rounded-xl border-slate-300 text-sm"
						/>
					</div>
					<div>
						<label for="edit-contact" class="mb-1 block text-xs font-medium text-slate-700">Contacto</label>
						<input
							id="edit-contact"
							name="contactInfo"
							bind:value={editing.contactInfo}
							class="w-full rounded-xl border-slate-300 text-sm"
						/>
					</div>
				</div>

				<div>
					<label for="edit-name" class="mb-1 block text-xs font-medium text-slate-700">Nombre oficial</label>
					<input
						id="edit-name"
						name="name"
						required
						bind:value={editing.name}
						class="w-full rounded-xl border-slate-300 text-sm"
					/>
				</div>

				<div>
					<label for="edit-location" class="mb-1 block text-xs font-medium text-slate-700">Ubicación</label>
					<input
						id="edit-location"
						name="location"
						bind:value={editing.location}
						class="w-full rounded-xl border-slate-300 text-sm"
					/>
				</div>

				<div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
					<button
						type="button"
						onclick={() => (editing = null)}
						class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
					>
						Cancelar
					</button>
					<button
						type="submit"
						class="rounded-xl bg-sky-700 px-5 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
					>
						Guardar cambios
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
