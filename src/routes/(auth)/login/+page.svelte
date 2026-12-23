<script lang="ts">
	import { enhance } from '$app/forms';
	import { Building2, CheckCircle2, Lock, Mail, ShieldCheck } from '@lucide/svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Iniciar sesión — Seguimiento Hospitalario</title>
</svelte:head>

<div class="grid min-h-screen lg:grid-cols-2">
	<!-- Panel institucional izquierdo -->
	<div class="hidden flex-col justify-between bg-slate-950 p-12 text-slate-200 lg:flex">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
				<Building2 class="h-5 w-5" />
			</div>
			<div>
				<div class="text-base font-semibold text-white">Seguimiento Hospitalario</div>
				<div class="text-xs text-slate-400">Plataforma Institucional de Operación</div>
			</div>
		</div>

		<div class="max-w-md space-y-6">
			<h2 class="text-3xl font-semibold tracking-tight text-white">
				Trazabilidad operativa, compromisos y coordinación en un solo lugar.
			</h2>
			<ul class="space-y-3 text-sm text-slate-300">
				<li class="flex items-start gap-2.5">
					<CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
					<span>Registro ágil de necesidades e incidencias con historial cronológico inmutable.</span>
				</li>
				<li class="flex items-start gap-2.5">
					<CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
					<span>Control de compromisos ascendentes y descendentes con alertas de vencimiento.</span>
				</li>
				<li class="flex items-start gap-2.5">
					<CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
					<span>Evidencias privadas, comunicación directa y tablero consolidado en tiempo real.</span>
				</li>
			</ul>
		</div>

		<div class="flex items-center gap-2 text-xs text-slate-400">
			<ShieldCheck class="h-4 w-4 text-emerald-400" />
			<span>Acceso auditado por rol y adscripción hospitalaria.</span>
		</div>
	</div>

	<!-- Formulario de acceso -->
	<div class="flex items-center justify-center bg-slate-50 px-6 py-12">
		<div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
			<div class="mb-6 flex items-center gap-3 lg:hidden">
				<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-700 text-white">
					<Building2 class="h-5 w-5" />
				</div>
				<div>
					<h1 class="text-base font-semibold text-slate-900">Seguimiento Hospitalario</h1>
					<p class="text-xs text-slate-500">Acceso institucional</p>
				</div>
			</div>

			<div class="mb-6">
				<h1 class="text-xl font-semibold tracking-tight text-slate-900">Iniciar sesión</h1>
				<p class="mt-1 text-sm text-slate-500">
					Ingresa tus credenciales institucionales para continuar.
				</p>
			</div>

			{#if form?.error}
				<div class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
					{form.error}
				</div>
			{/if}

			<form method="POST" {@attach enhance()} class="space-y-4">
				<div>
					<label for="email" class="mb-1.5 block text-xs font-semibold text-slate-700">
						Correo institucional
					</label>
					<div class="relative">
						<Mail class="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
						<input
							id="email"
							name="email"
							type="email"
							required
							autocomplete="email"
							value={form?.email ?? ''}
							placeholder="usuario@institucion.local"
							class="w-full rounded-xl border-slate-300 pl-9 text-sm focus:border-sky-600 focus:ring-sky-600"
						/>
					</div>
				</div>

				<div>
					<label for="password" class="mb-1.5 block text-xs font-semibold text-slate-700">
						Contraseña
					</label>
					<div class="relative">
						<Lock class="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
						<input
							id="password"
							name="password"
							type="password"
							required
							autocomplete="current-password"
							placeholder="••••••••"
							class="w-full rounded-xl border-slate-300 pl-9 text-sm focus:border-sky-600 focus:ring-sky-600"
						/>
					</div>
				</div>

				<button
					type="submit"
					class="mt-2 w-full rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-800 focus:ring-2 focus:ring-sky-600 focus:ring-offset-2 focus:outline-none"
				>
					Ingresar al sistema
				</button>
			</form>
		</div>
	</div>
</div>
