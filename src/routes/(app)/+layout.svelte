<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import {
		AlertTriangle,
		Bell,
		BookOpen,
		Building2,
		CheckSquare,
		ClipboardList,
		LayoutDashboard,
		LogOut,
		Menu,
		MessageSquare,
		Plus,
		ShieldCheck,
		Tags,
		Users,
		X
	} from '@lucide/svelte';
	import Toaster from '#lib/components/Toaster.svelte';
	import { toast } from '#lib/stores/toast.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let mobileOpen = $state(false);
	let liveMessages = $state<number | null>(null);
	let liveNotifications = $state<number | null>(null);

	const unreadMessages = $derived(liveMessages ?? data.unreadMessages);
	const unreadNotifications = $derived(liveNotifications ?? data.unreadNotifications);

	$effect(() => {
		const source = new EventSource('/api/sse/notifications');
		source.addEventListener('counts', (ev) => {
			try {
				const parsed = JSON.parse((ev as MessageEvent).data);
				liveMessages = parsed.unreadMessages;
				liveNotifications = parsed.unreadNotifications;
			} catch {
				// Ignorar
			}
		});
		return () => source.close();
	});

	let lastHandledForm: unknown = null;

	$effect(() => {
		const f = page.form as Record<string, unknown> | null | undefined;
		if (!f || f === lastHandledForm) return;
		lastHandledForm = f;

		untrack(() => {
			if (typeof f.error === 'string' && f.error) toast.error(f.error);
			if (typeof f.errorPassword === 'string' && f.errorPassword) toast.error(f.errorPassword);
			if (typeof f.success === 'string' && f.success) toast.success(f.success);
			if (typeof f.successProfile === 'string' && f.successProfile) toast.success(f.successProfile);
			if (typeof f.successPassword === 'string' && f.successPassword) toast.success(f.successPassword);
		});
	});

	const perms = $derived(new Set(data.user.permissions));
	const initials = $derived(
		data.user.fullName
			.split(' ')
			.slice(0, 2)
			.map((p) => p[0]?.toUpperCase() ?? '')
			.join('')
	);

	const operationNav = $derived([
		{ href: '/dashboard', label: 'Tablero', icon: LayoutDashboard, show: true, badge: 0 },
		{
			href: '/incidencias',
			label: 'Incidencias',
			icon: AlertTriangle,
			show: perms.has('incidents:read'),
			badge: 0
		},
		{
			href: '/compromisos',
			label: 'Compromisos',
			icon: CheckSquare,
			show: perms.has('commitments:read'),
			badge: 0
		}
	]);

	const commNav = $derived([
		{
			href: '/mensajes',
			label: 'Mensajes',
			icon: MessageSquare,
			show: perms.has('messages:send') || perms.has('hospitals:read_all'),
			badge: unreadMessages
		},
		{
			href: '/notificaciones',
			label: 'Notificaciones',
			icon: Bell,
			show: true,
			badge: unreadNotifications
		}
	]);

	const adminNav = $derived([
		{
			href: '/admin/hospitals',
			label: 'Centro de Trabajo',
			icon: Building2,
			show: perms.has('hospitals:manage'),
			badge: 0
		},
		{
			href: '/admin/users',
			label: 'Usuarios',
			icon: Users,
			show: perms.has('users:manage'),
			badge: 0
		},
		{
			href: '/admin/catalogs',
			label: 'Catálogos',
			icon: Tags,
			show: perms.has('catalogs:manage'),
			badge: 0
		},
		{
			href: '/admin/audit',
			label: 'Auditoría',
			icon: ClipboardList,
			show: perms.has('audit:read'),
			badge: 0
		}
	]);

	const hasAdminNav = $derived(adminNav.some((i) => i.show));
</script>

<div class="min-h-screen bg-slate-50 text-slate-900 lg:flex">
	<!-- Mobile top bar -->
	<header class="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 text-white lg:hidden">
		<div class="flex items-center gap-2.5">
			<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
				<Building2 class="h-4 w-4" />
			</div>
			<span class="text-sm font-semibold tracking-tight">Red Hospitalaria</span>
		</div>
		<div class="flex items-center gap-2">
			<a href="/notificaciones" class="relative rounded-lg p-1.5 text-slate-300 hover:bg-slate-800">
				<Bell class="h-5 w-5" />
				{#if unreadNotifications > 0}
					<span class="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-white">
						{unreadNotifications}
					</span>
				{/if}
			</a>
			<button
				type="button"
				onclick={() => (mobileOpen = !mobileOpen)}
				class="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
				aria-label="Abrir menú"
			>
				{#if mobileOpen}
					<X class="h-5 w-5" />
				{:else}
					<Menu class="h-5 w-5" />
				{/if}
			</button>
		</div>
	</header>

	<!-- Dark Institutional Sidebar -->
	<aside
		class="{mobileOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-64 shrink-0 flex-col bg-slate-950 text-slate-300 lg:sticky lg:top-0 lg:flex lg:h-screen"
	>
		<!-- Brand -->
		<div class="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
			<a href="/dashboard" class="flex items-center gap-3">
				<div class="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm shadow-sky-900/50">
					<Building2 class="h-5 w-5" />
				</div>
				<div class="leading-tight">
					<div class="text-sm font-semibold tracking-tight text-white">Seguimiento</div>
					<div class="text-[11px] font-medium text-slate-400">Red Hospitalaria</div>
				</div>
			</a>
			<button
				type="button"
				onclick={() => (mobileOpen = false)}
				class="rounded-md p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
			>
				<X class="h-4 w-4" />
			</button>
		</div>

		<!-- Navigation -->
		<nav class="flex-1 space-y-6 overflow-y-auto px-3 py-4">
			<div>
				<div class="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
					Operación
				</div>
				<div class="space-y-0.5">
					{#each operationNav.filter((i) => i.show) as item}
						<a
							href={item.href}
							onclick={() => (mobileOpen = false)}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition {page.url.pathname.startsWith(item.href)
								? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
								: 'text-slate-300 hover:bg-slate-900 hover:text-white'}"
						>
							<item.icon class="h-4 w-4 shrink-0" />
							<span class="flex-1">{item.label}</span>
						</a>
					{/each}
				</div>
			</div>

			<div>
				<div class="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
					Comunicación
				</div>
				<div class="space-y-0.5">
					{#each commNav.filter((i) => i.show) as item}
						<a
							href={item.href}
							onclick={() => (mobileOpen = false)}
							class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition {page.url.pathname.startsWith(item.href)
								? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
								: 'text-slate-300 hover:bg-slate-900 hover:text-white'}"
						>
							<item.icon class="h-4 w-4 shrink-0" />
							<span class="flex-1">{item.label}</span>
							{#if item.badge > 0}
								<span class="rounded-full bg-sky-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
									{item.badge}
								</span>
							{/if}
						</a>
					{/each}
				</div>
			</div>

			{#if hasAdminNav}
				<div>
					<div class="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
						Administración
					</div>
					<div class="space-y-0.5">
						{#each adminNav.filter((i) => i.show) as item}
							<a
								href={item.href}
								onclick={() => (mobileOpen = false)}
								class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition {page.url.pathname.startsWith(item.href)
									? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
									: 'text-slate-300 hover:bg-slate-900 hover:text-white'}"
							>
								<item.icon class="h-4 w-4 shrink-0" />
								<span class="flex-1">{item.label}</span>
							</a>
						{/each}
					</div>
				</div>
			{/if}

			<div>
				<div class="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
					Ayuda
				</div>
				<a
					href="/instrucciones"
					onclick={() => (mobileOpen = false)}
					class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition {page.url.pathname.startsWith('/instrucciones')
						? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30'
						: 'text-slate-300 hover:bg-slate-900 hover:text-white'}"
				>
					<BookOpen class="h-4 w-4 shrink-0" />
					<span class="flex-1">Instrucciones</span>
				</a>
			</div>
		</nav>

		<!-- User profile & logout -->
		<div class="border-t border-slate-800/80 bg-slate-900/50 p-3">
			<a
				href="/perfil"
				onclick={() => (mobileOpen = false)}
				class="mb-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/70"
				title="Mi perfil y contraseña"
			>
				<div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-sky-300 ring-1 ring-slate-700">
					{initials}
				</div>
				<div class="min-w-0 flex-1">
					<div class="truncate text-xs font-semibold text-white">{data.user.fullName}</div>
					<div class="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
						<ShieldCheck class="h-3 w-3 shrink-0 text-sky-400" />
						<span class="truncate">{data.user.hospitalCode ?? 'Central'} · Mi perfil</span>
					</div>
				</div>
			</a>
			<form method="POST" action="/logout">
				<button
					type="submit"
					class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
				>
					<LogOut class="h-3.5 w-3.5" />
					Cerrar sesión
				</button>
			</form>
		</div>
	</aside>

	<!-- Workspace -->
	<div class="flex min-w-0 flex-1 flex-col">
		<!-- Desktop top utility bar -->
		<header class="sticky top-0 z-20 hidden items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 py-3 backdrop-blur-sm lg:flex">
			<div class="flex items-center gap-2 text-xs text-slate-500">
				<span class="font-medium text-slate-800">
					{data.user.hospitalName ?? 'Administración Central'}
				</span>
				<span>·</span>
				<span>{data.user.roleName}</span>
			</div>

			<div class="flex items-center gap-3">
				{#if perms.has('incidents:create')}
					<a
						href="/incidencias?new=1"
						class="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-sky-800"
					>
						<Plus class="h-3.5 w-3.5" />
						Nueva incidencia
					</a>
				{/if}

				<a
					href="/mensajes"
					class="relative rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
					title="Mensajes"
				>
					<MessageSquare class="h-4 w-4" />
					{#if unreadMessages > 0}
						<span class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white tabular-nums">
							{unreadMessages}
						</span>
					{/if}
				</a>

				<a
					href="/notificaciones"
					class="relative rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-50"
					title="Notificaciones"
				>
					<Bell class="h-4 w-4" />
					{#if unreadNotifications > 0}
						<span class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white tabular-nums">
							{unreadNotifications}
						</span>
					{/if}
				</a>
			</div>
		</header>

		<main class="flex-1 p-4 sm:p-6 lg:p-8">
			<div class="mx-auto max-w-7xl">
				{@render children()}
			</div>
		</main>
	</div>
</div>

<Toaster />
