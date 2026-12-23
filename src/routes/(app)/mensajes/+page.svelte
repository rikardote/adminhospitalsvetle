<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		ArrowLeft,
		Download,
		Eye,
		MessageSquare,
		Paperclip,
		Plus,
		Search,
		Send,
		UserPlus,
		Users,
		X
	} from '@lucide/svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let showCreate = $state(false);
	let mobileShowChat = $state(false);
	let convType = $state<'direct' | 'group'>('direct');
	let replyBody = $state('');
	const chat = $derived(data.activeChat);

	function getInitials(name: string): string {
		return name
			.split(' ')
			.slice(0, 2)
			.map((p) => p[0]?.toUpperCase() ?? '')
			.join('');
	}
</script>

<svelte:head>
	<title>Mensajes — Seguimiento Hospitalario</title>
</svelte:head>

{#if form?.error}
	<div class="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
		{form.error}
	</div>
{/if}

<!-- Contenedor Chat Full-Height -->
<div class="grid h-[calc(100vh-8.5rem)] min-h-[540px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:grid-cols-[340px_1fr]">
	<!-- Panel izquierdo: Lista de conversaciones -->
	<aside
		class="{mobileShowChat ? 'hidden lg:flex' : 'flex'} flex-col overflow-hidden border-r border-slate-200 bg-white"
	>
		<div class="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
			<h1 class="text-base font-semibold text-slate-900">Chats</h1>
			<button
				type="button"
				onclick={() => (showCreate = true)}
				class="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-sky-800"
			>
				<Plus class="h-3.5 w-3.5" />
				Nuevo
			</button>
		</div>

		<form method="GET" class="border-b border-slate-100 p-3">
			<div class="relative">
				<Search class="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
				<input
					name="q"
					value={data.q}
					placeholder="Buscar chat o persona..."
					class="w-full rounded-xl border-slate-200 bg-slate-50 py-1.5 pl-8 text-xs focus:bg-white"
				/>
			</div>
		</form>

		<div class="flex-1 divide-y divide-slate-100 overflow-y-auto">
			{#if data.conversations.length === 0}
				<div class="p-8 text-center text-xs text-slate-500">
					<MessageSquare class="mx-auto mb-2 h-6 w-6 text-slate-300" />
					No tienes conversaciones aún.
				</div>
			{/if}

			{#each data.conversations as conv}
				<form
					method="POST"
					action="?/select"
					{@attach enhance(() => {
						return async ({ update }) => {
							mobileShowChat = true;
							await update();
						};
					})}
				>
					<input type="hidden" name="conversationId" value={conv.id} />
					<button
						type="submit"
						class="flex w-full items-start gap-3 px-4 py-3 text-left transition {chat?.conversation.id === conv.id
							? 'border-l-4 border-sky-600 bg-sky-50/70'
							: 'hover:bg-slate-50'}"
					>
						<div
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold {conv.type === 'group'
								? 'bg-indigo-100 text-indigo-700'
								: 'bg-slate-200 text-slate-700'}"
						>
							{#if conv.type === 'group'}
								<Users class="h-4 w-4" />
							{:else}
								{getInitials(conv.participants[0] ?? 'U')}
							{/if}
						</div>

						<div class="min-w-0 flex-1">
							<div class="flex items-center justify-between gap-2">
								<span class="truncate text-xs font-semibold text-sky-800">
									{conv.centerLabel}
								</span>
								<span class="shrink-0 text-[10px] text-slate-400 tabular-nums">
									{new Date(conv.updatedAt).toLocaleDateString('es-MX')}
								</span>
							</div>

							<div class="mt-0.5 truncate text-sm font-semibold text-slate-900">
								{conv.subject || conv.participants.join(', ') || `Chat #${conv.id}`}
							</div>

							<div class="mt-0.5 flex items-center justify-between gap-2">
								<p class="truncate text-xs text-slate-500">
									{conv.lastMessage ?? 'Sin mensajes'}
								</p>
								{#if conv.unreadCount > 0}
									<span class="shrink-0 rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
										{conv.unreadCount}
									</span>
								{/if}
							</div>
						</div>
					</button>
				</form>
			{/each}
		</div>
	</aside>

	<!-- Panel derecho: Hilo activo -->
	<section
		class="{mobileShowChat ? 'flex' : 'hidden lg:flex'} flex-col overflow-hidden bg-slate-50/50"
	>
		{#if chat}
			<!-- Header del chat -->
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
				<div class="flex min-w-0 items-center gap-3">
					<button
						type="button"
						onclick={() => (mobileShowChat = false)}
						class="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
					>
						<ArrowLeft class="h-4 w-4" />
					</button>
					<div class="min-w-0">
						<div class="flex flex-wrap items-center gap-2">
							<span class="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
								{chat.conversation.centerLabel}
							</span>
							<h2 class="truncate text-sm font-semibold text-slate-900">
								{chat.conversation.subject ||
									chat.participants
										.filter((p) => p.userId !== data.user.id)
										.map((p) => p.fullName)
										.join(', ') ||
									`Conversación #${chat.conversation.id}`}
							</h2>
						</div>
						<div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
							<span class="truncate">
								{chat.participants.map((p) => p.fullName).join(', ')}
							</span>
							{#if chat.conversation.incidentSlug}
								<a href="/incidencias/{chat.conversation.incidentSlug}" class="text-sky-700 hover:underline">
									· Ver incidencia vinculada
								</a>
							{/if}
							{#if chat.conversation.commitmentId}
								<a href="/compromisos/{chat.conversation.commitmentId}" class="text-emerald-700 hover:underline">
									· Compromiso #{chat.conversation.commitmentId}
								</a>
							{/if}
						</div>
					</div>
				</div>

				{#if chat.canManageParticipants && chat.addableUsers.length > 0}
					<form method="POST" action="?/addParticipant" {@attach enhance()} class="flex items-center gap-1.5">
						<input type="hidden" name="conversationId" value={chat.conversation.id} />
						<select name="userId" required class="rounded-lg border-slate-300 py-1 text-xs">
							<option value="">+ Participante...</option>
							{#each chat.addableUsers as u}
								<option value={u.id}>{u.fullName}</option>
							{/each}
						</select>
						<button
							type="submit"
							class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
						>
							<UserPlus class="h-3.5 w-3.5" />
						</button>
					</form>
				{/if}
			</div>

			<!-- Mensajes -->
			<div class="flex-1 space-y-3 overflow-y-auto p-5">
				{#each chat.messages as msg}
					<div class="flex {msg.senderId === data.user.id ? 'justify-end' : 'justify-start'}">
						<div
							class="max-w-lg rounded-2xl px-4 py-2.5 text-sm shadow-2xs {msg.senderId === data.user.id
								? 'rounded-br-xs bg-sky-700 text-white'
								: 'rounded-bl-xs border border-slate-200 bg-white text-slate-800'}"
						>
							<div class="mb-1 flex items-center gap-2 text-[11px] {msg.senderId === data.user.id ? 'text-sky-100' : 'text-slate-400'}">
								<span class="font-semibold">{msg.senderName}</span>
								<span>· {new Date(msg.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</span>
							</div>
							<p class="whitespace-pre-line">{msg.body}</p>

							{#if msg.attachments.length > 0}
								<div class="mt-2 space-y-1 border-t pt-2 {msg.senderId === data.user.id ? 'border-sky-600' : 'border-slate-100'}">
									{#each msg.attachments as att}
										<div class="flex items-center gap-2 text-xs">
											<Paperclip class="h-3.5 w-3.5" />
											<span class="truncate">{att.originalName}</span>
											{#if att.mimeType.startsWith('image/') || att.mimeType === 'application/pdf'}
												<a
													href="/api/attachments/{att.id}?inline=1"
													target="_blank"
													rel="noopener noreferrer"
													class="inline-flex items-center gap-0.5 underline"
												>
													<Eye class="h-3 w-3" /> Ver
												</a>
											{/if}
											<a href="/api/attachments/{att.id}" class="inline-flex items-center gap-0.5 underline">
												<Download class="h-3 w-3" /> Descargar
											</a>
										</div>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{/each}
			</div>

			<!-- Composer -->
			<form
				method="POST"
				action="?/reply"
				enctype="multipart/form-data"
				{@attach enhance(() => {
					return async ({ update }) => {
						replyBody = '';
						await update();
					};
				})}
				class="space-y-2.5 border-t border-slate-200 bg-white p-3.5"
			>
				<input type="hidden" name="conversationId" value={chat.conversation.id} />
				<textarea
					name="body"
					rows="2"
					required
					bind:value={replyBody}
					placeholder="Escribe un mensaje..."
					class="w-full resize-none rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white"
				></textarea>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<input
						type="file"
						name="file"
						accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx"
						class="min-w-0 flex-1 text-xs text-slate-500 file:mr-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
					/>
					<button
						type="submit"
						class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-sky-800"
					>
						<Send class="h-4 w-4" />
						Enviar
					</button>
				</div>
			</form>
		{:else}
			<div class="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-500">
				<MessageSquare class="mb-3 h-10 w-10 text-slate-300" />
				<p class="text-sm font-medium text-slate-700">Selecciona una conversación o inicia una nueva</p>
				<p class="mt-1 text-xs text-slate-400">
					Comunicación privada y grupal entre hospitales y administración central.
				</p>
			</div>
		{/if}
	</section>
</div>

<!-- Modal Nueva Conversación -->
{#if showCreate}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
				<div>
					<h2 class="text-lg font-semibold text-slate-900">Nueva Conversación</h2>
					<p class="text-xs text-amber-700">No incluir datos personales identificables de pacientes.</p>
				</div>
				<button
					type="button"
					onclick={() => (showCreate = false)}
					class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
				>
					<X class="h-5 w-5" />
				</button>
			</div>

			<form method="POST" action="?/create" {@attach enhance()} class="space-y-4">
				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<label for="type" class="mb-1 block text-xs font-medium text-slate-700">Modalidad</label>
						<select id="type" name="type" bind:value={convType} class="w-full rounded-xl border-slate-300 text-sm">
							<option value="direct">Mensaje privado (1 a 1)</option>
							{#if data.canCreateGroup}
								<option value="group">Mensaje grupal / institucional</option>
							{/if}
						</select>
					</div>
					<div>
						<label for="subject" class="mb-1 block text-xs font-medium text-slate-700">Asunto (opcional)</label>
						<input id="subject" name="subject" placeholder="Ej. Seguimiento tomógrafo" class="w-full rounded-xl border-slate-300 text-sm" />
					</div>
				</div>

				<div>
					<label for="recipientIds" class="mb-1 block text-xs font-medium text-slate-700">
						{convType === 'group' ? 'Destinatarios (Ctrl/Cmd + clic para varios)' : 'Destinatario'}
					</label>
					<select
						id="recipientIds"
						name="recipientIds"
						multiple={convType === 'group'}
						required
						class="w-full rounded-xl border-slate-300 text-sm"
					>
						{#each data.recipients as r}
							<option value={r.id}>{r.fullName} ({r.hospitalCode ?? 'Central'})</option>
						{/each}
					</select>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<label for="incidentId" class="mb-1 block text-xs font-medium text-slate-700">Incidencia (opcional)</label>
						<select id="incidentId" name="incidentId" class="w-full rounded-xl border-slate-300 text-sm">
							<option value="">Ninguna</option>
							{#each data.incidents as inc}
								<option value={inc.id}>#{inc.id} — {inc.title}</option>
							{/each}
						</select>
					</div>
					<div>
						<label for="commitmentId" class="mb-1 block text-xs font-medium text-slate-700">Compromiso (opcional)</label>
						<select id="commitmentId" name="commitmentId" class="w-full rounded-xl border-slate-300 text-sm">
							<option value="">Ninguno</option>
							{#each data.commitments as c}
								<option value={c.id}>#{c.id} — {c.description}</option>
							{/each}
						</select>
					</div>
				</div>

				<div>
					<label for="initialMessage" class="mb-1 block text-xs font-medium text-slate-700">Mensaje</label>
					<textarea id="initialMessage" name="initialMessage" rows="3" required class="w-full rounded-xl border-slate-300 text-sm"></textarea>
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
						Enviar mensaje
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
