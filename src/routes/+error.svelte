<script lang="ts">
	import { page } from '$app/state';
	import { AlertTriangle, ArrowLeft } from '@lucide/svelte';

	const titleByStatus = $derived.by(() => {
		switch (page.status) {
			case 403:
				return 'Acceso denegado';
			case 404:
				return 'Página o recurso no encontrado';
			default:
				return 'Error inesperado del sistema';
		}
	});
</script>

<svelte:head>
	<title>Error {page.status} — Seguimiento Hospitalario</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
	<div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
		<div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
			<AlertTriangle class="h-6 w-6" />
		</div>
		<div class="text-xs font-semibold tracking-wider text-slate-400 uppercase tabular-nums">
			Error {page.status}
		</div>
		<h1 class="mt-1 text-xl font-semibold text-slate-900">{titleByStatus}</h1>
		<p class="mt-2 text-sm text-slate-600">
			{page.error?.message || 'Ocurrió un problema al procesar tu solicitud.'}
		</p>
		<a
			href="/dashboard"
			class="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
		>
			<ArrowLeft class="h-4 w-4" />
			Volver al tablero
		</a>
	</div>
</div>
