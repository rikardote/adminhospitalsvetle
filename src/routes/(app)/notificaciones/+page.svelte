<script lang="ts">
	import { enhance } from '$app/forms';
	import { Bell, CheckCheck } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Notificaciones — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900">Centro de Notificaciones</h1>
			<p class="mt-1 text-sm text-slate-600">
				Avisos personales sobre mensajes, incidencias y compromisos.
			</p>
		</div>

		{#if data.notifications.some((n) => !n.readAt)}
			<form method="POST" action="?/markAllRead" {@attach enhance()}>
				<button
					type="submit"
					class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
				>
					<CheckCheck class="h-4 w-4" />
					Marcar todas como leídas
				</button>
			</form>
		{/if}
	</div>

	<div class="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
		{#if data.notifications.length === 0}
			<div class="p-8 text-center text-sm text-slate-500">
				<Bell class="mx-auto mb-2 h-6 w-6 text-slate-400" />
				No tienes notificaciones registradas.
			</div>
		{/if}

		{#each data.notifications as n}
			<div class="flex flex-wrap items-start justify-between gap-3 p-4 {n.readAt ? 'bg-white' : 'bg-sky-50/50'}">
				<div class="min-w-0 flex-1 space-y-1">
					<div class="flex items-center gap-2">
						{#if !n.readAt}
							<span class="h-2 w-2 rounded-full bg-sky-600"></span>
						{/if}
						<span class="text-sm font-semibold text-slate-900">{n.title}</span>
						<span class="text-xs text-slate-400">
							{new Date(n.createdAt).toLocaleString('es-MX')}
						</span>
					</div>
					<p class="text-sm text-slate-700">{n.body}</p>
					{#if n.linkUrl}
						<a href={n.linkUrl} class="inline-block text-xs font-medium text-sky-700 hover:underline">
							Ir al elemento relacionado →
						</a>
					{/if}
				</div>

				{#if !n.readAt}
					<form method="POST" action="?/markRead" {@attach enhance()}>
						<input type="hidden" name="id" value={n.id} />
						<button
							type="submit"
							class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
						>
							Marcar leída
						</button>
					</form>
				{/if}
			</div>
		{/each}
	</div>
</div>
