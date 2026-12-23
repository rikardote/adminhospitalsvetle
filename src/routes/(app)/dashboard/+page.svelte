<script lang="ts">
	import { RISK_LABELS, STATUS_LABELS } from '#lib/schemas/incidents';
	import {
		AlertTriangle,
		ArrowUpRight,
		Bell,
		Building2,
		CheckCircle2,
		Clock,
		FileSpreadsheet,
		MessageSquare,
		Plus
	} from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const c = $derived(data.central);
	const h = $derived(data.hospital);
	let priorityTab = $state<'critical' | 'unreviewed' | 'overdue'>('critical');

	const maxCategoryTotal = $derived(
		c ? Math.max(1, ...c.byCategory.map((x) => x.total)) : 1
	);

	const totalRiskActive = $derived(
		c ? Math.max(1, c.byRisk.critico + c.byRisk.alto + c.byRisk.medio + c.byRisk.bajo) : 1
	);

	function lightBadge(light: 'verde' | 'amarillo' | 'rojo') {
		switch (light) {
			case 'rojo':
				return 'bg-red-50 text-red-700 border-red-200';
			case 'amarillo':
				return 'bg-amber-50 text-amber-800 border-amber-200';
			default:
				return 'bg-emerald-50 text-emerald-700 border-emerald-200';
		}
	}

	function lightDot(light: 'verde' | 'amarillo' | 'rojo') {
		switch (light) {
			case 'rojo':
				return 'bg-red-500 animate-pulse';
			case 'amarillo':
				return 'bg-amber-500';
			default:
				return 'bg-emerald-500';
		}
	}

	function lightLabel(light: 'verde' | 'amarillo' | 'rojo') {
		switch (light) {
			case 'rojo':
				return 'Crítico / Vencido';
			case 'amarillo':
				return 'Atención';
			default:
				return 'Al corriente';
		}
	}
</script>

<svelte:head>
	<title>Tablero — Seguimiento Hospitalario</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight text-slate-900">
				{data.isCentral
					? 'Tablero Consolidado'
					: `Panel Operativo — ${data.user.hospitalName ?? ''}`}
			</h1>
			<p class="mt-1 text-sm text-slate-500">
				Indicadores en tiempo real calculados directamente desde la operación registrada.
			</p>
		</div>

		<div class="flex flex-wrap gap-2">
			<a
				href="/api/reports/export?type=incidents"
				class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
			>
				<FileSpreadsheet class="h-4 w-4 text-emerald-600" />
				Exportar Incidencias
			</a>
			<a
				href="/api/reports/export?type=commitments"
				class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
			>
				<FileSpreadsheet class="h-4 w-4 text-sky-600" />
				Exportar Compromisos
			</a>
		</div>
	</div>

	{#if data.isCentral && c}
		<!-- KPIs Centrales -->
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<a
				href="/incidencias?scope=active"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-amber-300 hover:shadow-sm"
			>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase group-hover:text-amber-700">
						Incidencias activas
					</span>
					<div class="rounded-lg bg-amber-50 p-2 text-amber-600">
						<AlertTriangle class="h-4 w-4" />
					</div>
				</div>
				<div class="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
					{c.kpis.activeIncidents}
				</div>
				<div class="mt-1.5 text-xs text-slate-500 tabular-nums">
					<span class="font-medium text-slate-700">+{c.kpis.newToday}</span> hoy ·
					<span class="font-medium text-red-700">{c.kpis.highCriticalActive}</span> alto/crítico
				</div>
			</a>

			<a
				href="/compromisos?status=vencido"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-red-300 hover:shadow-sm"
			>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase group-hover:text-red-700">
						Compromisos vencidos
					</span>
					<div class="rounded-lg bg-red-50 p-2 text-red-600">
						<Clock class="h-4 w-4" />
					</div>
				</div>
				<div class="mt-3 text-3xl font-bold tracking-tight text-red-700 tabular-nums">
					{c.kpis.overdueCommitments}
				</div>
				<div class="mt-1.5 text-xs text-slate-500 tabular-nums">
					<span class="font-medium text-amber-700">{c.kpis.dueSoonCommitments}</span> por vencer ·
					{c.kpis.pendingCommitments} abiertos
				</div>
			</a>

			<a
				href="/incidencias?scope=active&requiresSupport=1"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-purple-300 hover:shadow-sm"
			>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase group-hover:text-purple-700">
						Solicitudes de apoyo
					</span>
					<div class="rounded-lg bg-purple-50 p-2 text-purple-600">
						<Building2 class="h-4 w-4" />
					</div>
				</div>
				<div class="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
					{c.kpis.pendingSupport}
				</div>
				<div class="mt-1.5 text-xs text-slate-500">
					Incidencias activas que requieren gestión central
				</div>
			</a>

			<a
				href="/incidencias?scope=resolved"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-sm"
			>
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase group-hover:text-emerald-700">
						Resueltos / Cumplidos
					</span>
					<div class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
						<CheckCircle2 class="h-4 w-4" />
					</div>
				</div>
				<div class="mt-3 text-3xl font-bold tracking-tight text-emerald-700 tabular-nums">
					{c.kpis.resolvedIncidents}
					<span class="text-lg font-medium text-slate-400">/ {c.kpis.completedCommitments}</span>
				</div>
				<div class="mt-1.5 text-xs text-slate-500">
					Incidencias cerradas / Compromisos cumplidos
				</div>
			</a>
		</div>

		<!-- Distribución por nivel de riesgo -->
		<div class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-sm font-semibold text-slate-900">Distribución de riesgo en incidencias activas</h2>
				<div class="flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
					<span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-red-500"></span> Crítico: <strong>{c.byRisk.critico}</strong></span>
					<span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-orange-500"></span> Alto: <strong>{c.byRisk.alto}</strong></span>
					<span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-amber-400"></span> Medio: <strong>{c.byRisk.medio}</strong></span>
					<span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-slate-400"></span> Bajo: <strong>{c.byRisk.bajo}</strong></span>
				</div>
			</div>
			<div class="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
				<div class="bg-red-500 transition-all" style="width: {(c.byRisk.critico / totalRiskActive) * 100}%"></div>
				<div class="bg-orange-500 transition-all" style="width: {(c.byRisk.alto / totalRiskActive) * 100}%"></div>
				<div class="bg-amber-400 transition-all" style="width: {(c.byRisk.medio / totalRiskActive) * 100}%"></div>
				<div class="bg-slate-400 transition-all" style="width: {(c.byRisk.bajo / totalRiskActive) * 100}%"></div>
			</div>
		</div>

		<!-- Comparativo por hospital y Semáforo objetivo -->
		<div class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
				<div>
					<h2 class="text-base font-semibold text-slate-900">Semáforo Operativo por Hospital</h2>
					<p class="text-xs text-slate-500">Haz clic en cualquier hospital para inspeccionar sus incidencias.</p>
				</div>
			</div>
			<div class="overflow-x-auto">
				<table class="min-w-full divide-y divide-slate-200 text-sm">
					<thead class="bg-slate-50/80 text-left text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
						<tr>
							<th class="px-6 py-3">Hospital</th>
							<th class="px-4 py-3">Semáforo</th>
							<th class="px-4 py-3 text-right">Activas</th>
							<th class="px-4 py-3">Riesgo Alto / Crítico</th>
							<th class="px-4 py-3 text-right">Comp. Vencidos</th>
							<th class="px-4 py-3 text-right">Resueltas</th>
							<th class="px-4 py-3">Última actividad</th>
							<th class="px-6 py-3"></th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each c.hospitalComparison as hosp}
							<tr class="transition hover:bg-slate-50/80">
								<td class="px-6 py-3.5">
									<div class="font-semibold text-slate-900">{hosp.code}</div>
									<div class="text-xs text-slate-500">{hosp.name}</div>
								</td>
								<td class="px-4 py-3.5">
									<span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium {lightBadge(hosp.trafficLight)}">
										<span class="h-2 w-2 rounded-full {lightDot(hosp.trafficLight)}"></span>
										{lightLabel(hosp.trafficLight)}
									</span>
								</td>
								<td class="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
									{hosp.activeIncidents}
								</td>
								<td class="px-4 py-3.5 text-xs tabular-nums">
									<span class="text-orange-700">{hosp.highActive} alto</span> ·
									<span class="font-semibold text-red-700">{hosp.criticalActive} crítico</span>
								</td>
								<td class="px-4 py-3.5 text-right font-semibold tabular-nums {hosp.overdueCommitments > 0 ? 'text-red-700' : 'text-slate-500'}">
									{hosp.overdueCommitments}
								</td>
								<td class="px-4 py-3.5 text-right font-medium text-emerald-700 tabular-nums">
									{hosp.resolvedIncidents}
								</td>
								<td class="px-4 py-3.5 text-xs text-slate-500 tabular-nums">
									{hosp.lastUpdate ? new Date(hosp.lastUpdate).toLocaleDateString('es-MX') : 'Sin actividad'}
								</td>
								<td class="px-6 py-3.5 text-right">
									<a
										href="/incidencias?hospitalId={hosp.id}"
										class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-white hover:text-sky-700"
									>
										Ver
										<ArrowUpRight class="h-3.5 w-3.5" />
									</a>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>

		<!-- Centro de Atención Prioritaria + Categorías -->
		<div class="grid gap-6 lg:grid-cols-2">
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
					<h2 class="text-base font-semibold text-slate-900">Centro de Atención Prioritaria</h2>
					<div class="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
						<button
							type="button"
							onclick={() => (priorityTab = 'critical')}
							class="rounded-md px-2.5 py-1 transition {priorityTab === 'critical'
								? 'bg-white text-slate-900 shadow-xs'
								: 'text-slate-600 hover:text-slate-900'}"
						>
							Críticos ({c.priorityCenter.criticalCases.length})
						</button>
						<button
							type="button"
							onclick={() => (priorityTab = 'unreviewed')}
							class="rounded-md px-2.5 py-1 transition {priorityTab === 'unreviewed'
								? 'bg-white text-slate-900 shadow-xs'
								: 'text-slate-600 hover:text-slate-900'}"
						>
							Sin revisar ({c.priorityCenter.unreviewedIncidents.length})
						</button>
						<button
							type="button"
							onclick={() => (priorityTab = 'overdue')}
							class="rounded-md px-2.5 py-1 transition {priorityTab === 'overdue'
								? 'bg-white text-slate-900 shadow-xs'
								: 'text-slate-600 hover:text-slate-900'}"
						>
							Vencidos ({c.priorityCenter.overdueCommitments.length})
						</button>
					</div>
				</div>

				<div class="mt-4 divide-y divide-slate-100 text-sm">
					{#if priorityTab === 'critical'}
						{#if c.priorityCenter.criticalCases.length === 0}
							<p class="py-6 text-center text-xs text-slate-500">Sin casos críticos activos.</p>
						{/if}
						{#each c.priorityCenter.criticalCases as item}
							<a href="/incidencias/{item.slug}" class="flex items-center justify-between gap-3 py-2.5 hover:text-sky-700">
								<span class="truncate font-medium text-slate-800">{item.title}</span>
								<span class="shrink-0 rounded-md bg-red-50 px-2 py-0.5 font-mono text-xs font-medium text-red-700">
									{item.hospitalCode}
								</span>
							</a>
						{/each}
					{:else if priorityTab === 'unreviewed'}
						{#if c.priorityCenter.unreviewedIncidents.length === 0}
							<p class="py-6 text-center text-xs text-slate-500">Todas las incidencias activas han sido revisadas.</p>
						{/if}
						{#each c.priorityCenter.unreviewedIncidents as item}
							<a href="/incidencias/{item.slug}" class="flex items-center justify-between gap-3 py-2.5 hover:text-sky-700">
								<span class="truncate font-medium text-slate-800">{item.title}</span>
								<span class="shrink-0 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-medium text-amber-800">
									{item.hospitalCode}
								</span>
							</a>
						{/each}
					{:else}
						{#if c.priorityCenter.overdueCommitments.length === 0}
							<p class="py-6 text-center text-xs text-slate-500">Sin compromisos vencidos.</p>
						{/if}
						{#each c.priorityCenter.overdueCommitments as comp}
							<a href="/compromisos/{comp.id}" class="flex items-center justify-between gap-3 py-2.5 hover:text-sky-700">
								<span class="truncate font-medium text-slate-800">#{comp.id} — {comp.description}</span>
								<span class="shrink-0 rounded-md bg-red-50 px-2 py-0.5 font-mono text-xs font-medium text-red-700">
									{comp.hospitalCode}
								</span>
							</a>
						{/each}
					{/if}
				</div>
			</div>

			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<h2 class="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
					Incidencias Activas por Categoría
				</h2>
				<div class="mt-4 space-y-3">
					{#each c.byCategory as cat}
						<div>
							<div class="flex justify-between text-xs text-slate-700">
								<span class="font-medium">{cat.name}</span>
								<span class="font-semibold tabular-nums">{cat.total}</span>
							</div>
							<div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
								<div
									class="h-full rounded-full bg-sky-600 transition-all"
									style="width: {(cat.total / maxCategoryTotal) * 100}%"
								></div>
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
	{:else if h}
		<!-- Dashboard Hospitalario -->
		<div class="flex flex-wrap gap-2.5">
			<a
				href="/incidencias?new=1"
				class="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-sky-800"
			>
				<Plus class="h-4 w-4" />
				Nueva incidencia
			</a>
			<a
				href="/compromisos"
				class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
			>
				Mis compromisos
			</a>
			<a
				href="/mensajes"
				class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
			>
				<MessageSquare class="h-4 w-4" />
				Mensajes ({h.kpis.unreadMessages})
			</a>
		</div>

		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<a
				href="/incidencias?scope=active"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-amber-300 hover:shadow-sm"
			>
				<div class="text-xs font-semibold text-slate-500 uppercase group-hover:text-amber-700">
					Incidencias activas
				</div>
				<div class="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{h.kpis.activeIncidents}</div>
				<div class="mt-1 text-xs text-slate-500">{h.kpis.highCritical} alto/crítico</div>
			</a>
			<a
				href="/compromisos?status=vencido"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-red-300 hover:shadow-sm"
			>
				<div class="text-xs font-semibold text-slate-500 uppercase group-hover:text-red-700">
					Compromisos vencidos
				</div>
				<div class="mt-3 text-3xl font-bold text-red-700 tabular-nums">{h.kpis.overdueCommitments}</div>
				<div class="mt-1 text-xs text-slate-500">{h.kpis.dueSoonCommitments} próximos a vencer</div>
			</a>
			<a
				href="/incidencias?scope=resolved"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-sm"
			>
				<div class="text-xs font-semibold text-slate-500 uppercase group-hover:text-emerald-700">
					Casos resueltos
				</div>
				<div class="mt-3 text-3xl font-bold text-emerald-700 tabular-nums">{h.kpis.resolvedIncidents}</div>
				<div class="mt-1 text-xs text-slate-500">{h.kpis.pendingSupport} con solicitud de apoyo</div>
			</a>
			<a
				href="/notificaciones"
				class="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-sky-300 hover:shadow-sm"
			>
				<div class="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase group-hover:text-sky-700">
					<span>Avisos sin leer</span>
					<Bell class="h-4 w-4 text-sky-600" />
				</div>
				<div class="mt-3 text-3xl font-bold text-sky-800 tabular-nums">{h.kpis.unreadNotifications}</div>
				<div class="mt-1 text-xs text-slate-500">{h.kpis.unreadMessages} mensajes no leídos</div>
			</a>
		</div>

		<div class="grid gap-6 lg:grid-cols-2">
			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<h2 class="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
					Incidencias activas recientes
				</h2>
				{#if h.recentIncidents.length === 0}
					<p class="py-6 text-center text-sm text-slate-500">Sin incidencias activas.</p>
				{:else}
					<ul class="mt-3 divide-y divide-slate-100 text-sm">
						{#each h.recentIncidents as inc}
							<li class="flex items-center justify-between gap-3 py-2.5">
								<a href="/incidencias/{inc.slug}" class="truncate font-medium text-sky-800 hover:underline">
									{inc.title}
								</a>
								<span class="shrink-0 text-xs text-slate-500">
									{RISK_LABELS[inc.riskLevel]} · {STATUS_LABELS[inc.status]}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			<div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
				<h2 class="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
					Compromisos urgentes / vencidos
				</h2>
				{#if h.urgentCommitments.length === 0}
					<p class="py-6 text-center text-sm text-slate-500">Sin compromisos próximos a vencer o vencidos.</p>
				{:else}
					<ul class="mt-3 divide-y divide-slate-100 text-sm">
						{#each h.urgentCommitments as comp}
							<li class="flex items-center justify-between gap-3 py-2.5">
								<a href="/compromisos/{comp.id}" class="truncate font-medium text-sky-800 hover:underline">
									#{comp.id} — {comp.description}
								</a>
								<span class="shrink-0 text-xs text-slate-500 tabular-nums">
									{new Date(comp.dueDate).toLocaleDateString('es-MX')}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/if}
</div>
