<script lang="ts">
	import { toast } from '#lib/stores/toast.svelte';
	import { AlertCircle, CheckCircle2, Info, X } from '@lucide/svelte';
</script>

{#if toast.items.length > 0}
	<div
		class="pointer-events-none fixed right-4 bottom-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
		aria-live="polite"
	>
		{#each toast.items as item (item.id)}
			<div
				class="pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 text-sm shadow-lg backdrop-blur-sm transition-all {item.variant === 'success'
					? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
					: item.variant === 'error'
						? 'border-red-200 bg-red-50/95 text-red-900'
						: 'border-slate-200 bg-white/95 text-slate-900'}"
				role="status"
			>
				{#if item.variant === 'success'}
					<CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
				{:else if item.variant === 'error'}
					<AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
				{:else}
					<Info class="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
				{/if}

				<p class="min-w-0 flex-1 text-xs font-medium leading-relaxed">{item.message}</p>

				<button
					type="button"
					onclick={() => toast.dismiss(item.id)}
					class="rounded-md p-0.5 opacity-60 transition hover:opacity-100"
					aria-label="Cerrar notificación"
				>
					<X class="h-4 w-4" />
				</button>
			</div>
		{/each}
	</div>
{/if}
