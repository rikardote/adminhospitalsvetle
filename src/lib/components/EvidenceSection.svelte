<script lang="ts">
	import { enhance } from '$app/forms';
	import { EVIDENCE_KIND_LABELS, EVIDENCE_KIND_LIST } from '#lib/schemas/attachments';
	import type { EvidenceKind } from '#lib/server/db/schema/attachments';
	import { Download, Eye, FileText, Paperclip, Upload, X } from '@lucide/svelte';

	export interface EvidenceItem {
		id: number;
		originalName: string;
		mimeType: string;
		sizeBytes: number;
		evidenceKind: EvidenceKind;
		description: string | null;
		adminViewedAt: Date | null;
		uploaderName: string;
	}

	let {
		items,
		canUpload,
		defaultKind = 'otro',
		hintText = 'No subir documentos con datos personales de pacientes.'
	}: {
		items: EvidenceItem[];
		canUpload: boolean;
		defaultKind?: EvidenceKind;
		hintText?: string;
	} = $props();

	let previewItem = $state<EvidenceItem | null>(null);

	function canPreviewInline(mimeType: string): boolean {
		return mimeType.startsWith('image/') || mimeType === 'application/pdf';
	}
</script>

<div class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
	<div class="space-y-1 border-b border-slate-100 pb-3">
		<h2 class="flex items-center gap-2 text-sm font-semibold text-slate-900">
			<Paperclip class="h-4 w-4 shrink-0 text-slate-500" />
			<span>Evidencias y documentos ({items.length})</span>
		</h2>
		<p class="text-xs text-amber-700">{hintText}</p>
	</div>

	{#if items.length > 0}
		<ul class="mt-3 divide-y divide-slate-100 text-sm">
			{#each items as att}
				<li class="space-y-2.5 py-3">
					<div class="flex items-start gap-3">
						{#if att.mimeType.startsWith('image/')}
							<button
								type="button"
								onclick={() => (previewItem = att)}
								class="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 hover:opacity-90"
								title="Ver imagen"
							>
								<img
									src="/api/attachments/{att.id}?inline=1"
									alt={att.originalName}
									class="h-full w-full object-cover"
									loading="lazy"
								/>
							</button>
						{:else}
							<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
								<FileText class="h-5 w-5" />
							</div>
						{/if}

						<div class="min-w-0 flex-1 space-y-0.5">
							<div class="text-xs font-semibold break-words text-slate-900">
								{att.originalName}
							</div>
							<div class="text-[11px] leading-relaxed text-slate-500">
								<span class="font-medium text-slate-700">{EVIDENCE_KIND_LABELS[att.evidenceKind]}</span>
								· {(att.sizeBytes / 1024).toFixed(1)} KB
							</div>
							<div class="text-[11px] text-slate-500">
								Subido por {att.uploaderName}
								{#if att.adminViewedAt}
									· <span class="font-medium text-emerald-700">Visto por admin</span>
								{/if}
							</div>
							{#if att.description}
								<p class="text-[11px] text-slate-600">{att.description}</p>
							{/if}
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						{#if canPreviewInline(att.mimeType)}
							<button
								type="button"
								onclick={() => (previewItem = att)}
								class="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100"
							>
								<Eye class="h-3.5 w-3.5" />
								Vista previa
							</button>
						{/if}
						<a
							href="/api/attachments/{att.id}"
							class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
						>
							<Download class="h-3.5 w-3.5" />
							Descargar
						</a>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="py-4 text-xs text-slate-500">Sin evidencias adjuntas.</p>
	{/if}

	{#if canUpload}
		<form
			method="POST"
			action="?/uploadEvidence"
			enctype="multipart/form-data"
			{@attach enhance()}
			class="mt-3 space-y-2.5 border-t border-slate-100 pt-4"
		>
			<div>
				<label for="evidence-file" class="mb-1 block text-xs font-medium text-slate-700">
					Archivo (JPG, PNG, WebP, PDF, Word, Excel · máx. 10 MB)
				</label>
				<input
					id="evidence-file"
					type="file"
					name="file"
					required
					accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx"
					class="block w-full min-w-0 text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
				/>
			</div>

			<div>
				<label for="evidence-kind" class="mb-1 block text-xs font-medium text-slate-700">
					Tipo de evidencia
				</label>
				<select
					id="evidence-kind"
					name="evidenceKind"
					class="w-full rounded-xl border-slate-300 text-xs"
				>
					{#each EVIDENCE_KIND_LIST as k}
						<option value={k} selected={k === defaultKind}>{EVIDENCE_KIND_LABELS[k]}</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="evidence-desc" class="mb-1 block text-xs font-medium text-slate-700">
					Descripción breve (opcional)
				</label>
				<input
					id="evidence-desc"
					name="description"
					placeholder="Ej. Foto del tablero eléctrico"
					class="w-full rounded-xl border-slate-300 text-xs"
				/>
			</div>

			<button
				type="submit"
				class="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-900"
			>
				<Upload class="h-3.5 w-3.5" />
				Subir evidencia
			</button>
		</form>
	{/if}
</div>

{#if previewItem}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label="Vista previa de evidencia"
	>
		<div class="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
			<div class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
				<div class="min-w-0 pr-4">
					<div class="truncate text-sm font-semibold text-slate-900">{previewItem.originalName}</div>
					<div class="text-xs text-slate-500">
						{EVIDENCE_KIND_LABELS[previewItem.evidenceKind]} · {previewItem.uploaderName}
					</div>
				</div>
				<div class="flex items-center gap-2">
					<a
						href="/api/attachments/{previewItem.id}"
						class="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
					>
						<Download class="h-3.5 w-3.5" />
						Descargar
					</a>
					<button
						type="button"
						onclick={() => (previewItem = null)}
						class="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
						aria-label="Cerrar vista previa"
					>
						<X class="h-5 w-5" />
					</button>
				</div>
			</div>

			<div class="flex-1 overflow-auto bg-slate-100 p-4">
				{#if previewItem.mimeType.startsWith('image/')}
					<img
						src="/api/attachments/{previewItem.id}?inline=1"
						alt={previewItem.originalName}
						class="mx-auto max-h-[75vh] rounded-lg object-contain shadow-xs"
					/>
				{:else if previewItem.mimeType === 'application/pdf'}
					<iframe
						src="/api/attachments/{previewItem.id}?inline=1"
						title={previewItem.originalName}
						class="h-[75vh] w-full rounded-lg border border-slate-200 bg-white"
					></iframe>
				{:else}
					<div class="py-12 text-center text-sm text-slate-600">
						Este tipo de documento ({previewItem.mimeType}) requiere descarga para abrirse.
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
