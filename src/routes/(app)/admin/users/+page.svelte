<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Usuarios — Administración</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold text-slate-900">Usuarios, Roles y Adscripción</h1>
		<p class="mt-1 text-sm text-slate-600">
			Todo cambio de rol, hospital o estado revoca sesiones activas y queda registrado en auditoría.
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
		class="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-3"
	>
		<div>
			<label for="fullName" class="mb-1 block text-xs font-medium text-slate-700">Nombre completo</label>
			<input id="fullName" name="fullName" required class="w-full rounded-lg border-slate-300 text-sm" />
		</div>
		<div>
			<label for="email" class="mb-1 block text-xs font-medium text-slate-700">Correo</label>
			<input id="email" name="email" type="email" required class="w-full rounded-lg border-slate-300 text-sm" />
		</div>
		<div>
			<label for="password" class="mb-1 block text-xs font-medium text-slate-700">Contraseña inicial</label>
			<input
				id="password"
				name="password"
				type="password"
				minlength="8"
				required
				class="w-full rounded-lg border-slate-300 text-sm"
			/>
		</div>
		<div>
			<label for="position" class="mb-1 block text-xs font-medium text-slate-700">Cargo</label>
			<input id="position" name="position" placeholder="Subdirector médico" class="w-full rounded-lg border-slate-300 text-sm" />
		</div>
		<div>
			<label for="roleId" class="mb-1 block text-xs font-medium text-slate-700">Rol</label>
			<select id="roleId" name="roleId" required class="w-full rounded-lg border-slate-300 text-sm">
				{#each data.roles as r}
					<option value={r.id}>{r.name}</option>
				{/each}
			</select>
		</div>
		<div class="flex items-end gap-2">
			<div class="flex-1">
				<label for="hospitalId" class="mb-1 block text-xs font-medium text-slate-700">Hospital (opcional p/ central)</label>
				<select id="hospitalId" name="hospitalId" class="w-full rounded-lg border-slate-300 text-sm">
					<option value="">Administración Central</option>
					{#each data.hospitals as h}
						<option value={h.id}>{h.code} — {h.name}</option>
					{/each}
				</select>
			</div>
			<button
				type="submit"
				class="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
			>
				Crear
			</button>
		</div>
	</form>

	<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
		<table class="min-w-full divide-y divide-slate-200 text-sm">
			<thead class="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
				<tr>
					<th class="px-4 py-3">Usuario</th>
					<th class="px-4 py-3">Rol</th>
					<th class="px-4 py-3">Hospital</th>
					<th class="px-4 py-3">Estado</th>
					<th class="px-4 py-3 text-right">Guardar</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-slate-100">
				{#each data.users as u}
					<tr>
						<td class="px-4 py-3">
							<div class="font-medium text-slate-900">{u.fullName}</div>
							<div class="text-xs text-slate-500">{u.email}</div>
						</td>
						<td colspan="4" class="px-4 py-2">
							<form method="POST" action="?/updateAssignment" {@attach enhance()} class="flex flex-wrap items-center gap-2">
								<input type="hidden" name="userId" value={u.id} />
								<select name="roleId" value={u.roleId} class="rounded-md border-slate-300 text-xs">
									{#each data.roles as r}
										<option value={r.id}>{r.name}</option>
									{/each}
								</select>
								<select name="hospitalId" value={u.hospitalId ?? ''} class="rounded-md border-slate-300 text-xs">
									<option value="">Central</option>
									{#each data.hospitals as h}
										<option value={h.id}>{h.code}</option>
									{/each}
								</select>
								<select name="isActive" value={String(u.isActive)} class="rounded-md border-slate-300 text-xs">
									<option value="true">Activo</option>
									<option value="false">Inactivo</option>
								</select>
								<button
									type="submit"
									class="ml-auto rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
								>
									Actualizar
								</button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
