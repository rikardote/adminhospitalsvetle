<script lang="ts">
	import { enhance } from '$app/forms';
	import { KeyRound, User } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Mi Perfil — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight text-slate-900">Mi Perfil</h1>
		<p class="mt-1 text-sm text-slate-500">
			Actualiza tus datos de contacto y cambia tu contraseña institucional.
		</p>
	</div>

	<div class="grid gap-6 lg:grid-cols-2">
		<!-- Datos personales -->
		<form
			method="POST"
			action="?/updateProfile"
			{@attach enhance()}
			class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
		>
			<h2 class="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
				<User class="h-4 w-4 text-sky-700" />
				Información de cuenta
			</h2>

			<div>
				<label for="email" class="mb-1 block text-xs font-medium text-slate-700">Correo institucional</label>
				<input
					id="email"
					type="email"
					value={data.user.email}
					disabled
					class="w-full rounded-xl border-slate-200 bg-slate-50 text-sm text-slate-500"
				/>
			</div>

			<div>
				<label for="fullName" class="mb-1 block text-xs font-medium text-slate-700">Nombre completo</label>
				<input
					id="fullName"
					name="fullName"
					required
					value={data.user.fullName}
					class="w-full rounded-xl border-slate-300 text-sm"
				/>
			</div>

			<div>
				<label for="position" class="mb-1 block text-xs font-medium text-slate-700">Cargo</label>
				<input
					id="position"
					name="position"
					value={data.user.position ?? ''}
					placeholder="Ej. Subdirector Médico"
					class="w-full rounded-xl border-slate-300 text-sm"
				/>
			</div>

			<div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
				<div><strong>Rol:</strong> {data.user.roleName}</div>
				<div><strong>Adscripción:</strong> {data.user.hospitalName ?? 'Administración Central'}</div>
			</div>

			<button
				type="submit"
				class="rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-sky-800"
			>
				Guardar perfil
			</button>
		</form>

		<!-- Cambio de contraseña -->
		<form
			method="POST"
			action="?/changePassword"
			{@attach enhance()}
			class="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
		>
			<h2 class="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
				<KeyRound class="h-4 w-4 text-amber-600" />
				Cambiar contraseña
			</h2>

			<div>
				<label for="currentPassword" class="mb-1 block text-xs font-medium text-slate-700">Contraseña actual</label>
				<input
					id="currentPassword"
					name="currentPassword"
					type="password"
					required
					class="w-full rounded-xl border-slate-300 text-sm"
				/>
			</div>

			<div>
				<label for="newPassword" class="mb-1 block text-xs font-medium text-slate-700">
					Nueva contraseña (mínimo 8 caracteres)
				</label>
				<input
					id="newPassword"
					name="newPassword"
					type="password"
					minlength="8"
					required
					class="w-full rounded-xl border-slate-300 text-sm"
				/>
			</div>

			<div>
				<label for="confirmPassword" class="mb-1 block text-xs font-medium text-slate-700">
					Confirmar nueva contraseña
				</label>
				<input
					id="confirmPassword"
					name="confirmPassword"
					type="password"
					minlength="8"
					required
					class="w-full rounded-xl border-slate-300 text-sm"
				/>
			</div>

			<button
				type="submit"
				class="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-slate-900"
			>
				Actualizar contraseña
			</button>
		</form>
	</div>
</div>
