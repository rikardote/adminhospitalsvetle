<script lang="ts">
	import { Calendar, ChevronLeft, ChevronRight, X } from '@lucide/svelte';

	let {
		id,
		name,
		value = $bindable(''),
		required = false,
		placeholder = 'dd/mm/aaaa'
	}: {
		id?: string;
		name: string;
		value?: string;
		required?: boolean;
		placeholder?: string;
	} = $props();

	const MONTHS_ES = [
		'Enero',
		'Febrero',
		'Marzo',
		'Abril',
		'Mayo',
		'Junio',
		'Julio',
		'Agosto',
		'Septiembre',
		'Octubre',
		'Noviembre',
		'Diciembre'
	];
	const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

	const now = new Date();
	let open = $state(false);
	let viewYear = $state(now.getFullYear());
	let viewMonth = $state(now.getMonth());
	let containerEl: HTMLDivElement | undefined = $state();
	let popoverStyle = $state('');

	function parseValue(val: string): Date | null {
		const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(val.trim());
		if (!m) return null;
		const d = Number(m[1]);
		const mo = Number(m[2]);
		const y = Number(m[3]);
		const dt = new Date(y, mo - 1, d);
		if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
		return dt;
	}

	function formatDate(dt: Date): string {
		const dd = String(dt.getDate()).padStart(2, '0');
		const mm = String(dt.getMonth() + 1).padStart(2, '0');
		const yyyy = dt.getFullYear();
		return `${dd}/${mm}/${yyyy}`;
	}

	function formatTyped(raw: string): string {
		const digits = raw.replace(/\D/g, '').slice(0, 8);
		if (digits.length <= 2) return digits;
		if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
		return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
	}

	const selectedDate = $derived(parseValue(value));

	const calendarDays = $derived.by(() => {
		const firstDay = new Date(viewYear, viewMonth, 1);
		// Convertir domingo (0) -> 6, lunes (1) -> 0
		const startOffset = (firstDay.getDay() + 6) % 7;
		const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
		const cells: Array<{
			day: number | null;
			date: Date | null;
			isSelected: boolean;
			isToday: boolean;
		}> = [];

		for (let i = 0; i < startOffset; i++) {
			cells.push({ day: null, date: null, isSelected: false, isToday: false });
		}
		for (let d = 1; d <= daysInMonth; d++) {
			const dt = new Date(viewYear, viewMonth, d);
			cells.push({
				day: d,
				date: dt,
				isSelected: isSameDay(dt, selectedDate),
				isToday: isSameDay(dt, now)
			});
		}
		return cells;
	});

	function updatePosition() {
		if (!containerEl) return;
		const rect = containerEl.getBoundingClientRect();
		const width = 288;
		const estimatedHeight = 330;
		const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
		const spaceBelow = window.innerHeight - rect.bottom;
		const top =
			spaceBelow >= estimatedHeight || spaceBelow >= rect.top
				? rect.bottom + 6
				: Math.max(12, rect.top - estimatedHeight - 6);
		popoverStyle = `top: ${top}px; left: ${left}px;`;
	}

	function openPicker() {
		const parsed = parseValue(value);
		if (parsed) {
			viewYear = parsed.getFullYear();
			viewMonth = parsed.getMonth();
		} else {
			const today = new Date();
			viewYear = today.getFullYear();
			viewMonth = today.getMonth();
		}
		updatePosition();
		open = !open;
	}

	function selectDate(dt: Date) {
		value = formatDate(dt);
		open = false;
	}

	function addDaysAndSelect(days: number) {
		const dt = new Date();
		dt.setDate(dt.getDate() + days);
		selectDate(dt);
	}

	function prevMonth() {
		if (viewMonth === 0) {
			viewMonth = 11;
			viewYear -= 1;
		} else {
			viewMonth -= 1;
		}
	}

	function nextMonth() {
		if (viewMonth === 11) {
			viewMonth = 0;
			viewYear += 1;
		} else {
			viewMonth += 1;
		}
	}

	function isSameDay(a: Date | null, b: Date | null): boolean {
		if (!a || !b) return false;
		return (
			a.getFullYear() === b.getFullYear() &&
			a.getMonth() === b.getMonth() &&
			a.getDate() === b.getDate()
		);
	}

	$effect(() => {
		if (!open) return;
		const onClickOutside = (e: MouseEvent) => {
			if (containerEl && !containerEl.contains(e.target as Node)) {
				open = false;
			}
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') open = false;
		};
		window.addEventListener('mousedown', onClickOutside);
		window.addEventListener('keydown', onKeyDown);
		return () => {
			window.removeEventListener('mousedown', onClickOutside);
			window.removeEventListener('keydown', onKeyDown);
		};
	});
</script>

<div bind:this={containerEl} class="relative">
	<div class="relative flex items-center">
		<input
			{id}
			{name}
			type="text"
			inputmode="numeric"
			maxlength="10"
			pattern="\d&#123;2&#125;/\d&#123;2&#125;/\d&#123;4&#125;"
			{placeholder}
			{required}
			{value}
			oninput={(e) => {
				value = formatTyped(e.currentTarget.value);
			}}
			class="w-full rounded-xl border-slate-300 pr-10 text-sm tabular-nums focus:border-sky-600 focus:ring-sky-600"
		/>
		<button
			type="button"
			onclick={openPicker}
			class="absolute right-2 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-sky-700"
			aria-label="Abrir calendario"
			title="Seleccionar fecha"
		>
			<Calendar class="h-4 w-4" />
		</button>
	</div>

	{#if open}
		<div
			style={popoverStyle}
			class="fixed z-[70] w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl"
		>
			<!-- Header mes/año -->
			<div class="mb-3 flex items-center justify-between gap-1">
				<button
					type="button"
					onclick={prevMonth}
					class="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
					aria-label="Mes anterior"
				>
					<ChevronLeft class="h-4 w-4" />
				</button>

				<div class="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
					<select
						bind:value={viewMonth}
						class="rounded-lg border-slate-200 py-1 pr-6 pl-2 text-xs font-semibold text-slate-800"
					>
						{#each MONTHS_ES as monthName, idx}
							<option value={idx}>{monthName}</option>
						{/each}
					</select>
					<input
						type="number"
						bind:value={viewYear}
						min="2020"
						max="2050"
						class="w-16 rounded-lg border-slate-200 px-2 py-1 text-center text-xs font-semibold text-slate-800 tabular-nums"
					/>
				</div>

				<button
					type="button"
					onclick={nextMonth}
					class="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
					aria-label="Mes siguiente"
				>
					<ChevronRight class="h-4 w-4" />
				</button>
			</div>

			<!-- Días semana -->
			<div class="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400">
				{#each WEEKDAYS_ES as wd}
					<div class="py-1">{wd}</div>
				{/each}
			</div>

			<!-- Cuadrícula de días -->
			<div class="grid grid-cols-7 gap-0.5 text-center text-xs">
				{#each calendarDays as cell}
					{#if cell.day && cell.date}
						<button
							type="button"
							onclick={() => cell.date && selectDate(cell.date)}
							class="flex h-8 w-full items-center justify-center rounded-lg font-medium tabular-nums transition {cell.isSelected
								? 'bg-sky-700 font-semibold text-white shadow-xs'
								: cell.isToday
									? 'bg-sky-50 font-semibold text-sky-800 ring-1 ring-sky-200'
									: 'text-slate-700 hover:bg-slate-100'}"
						>
							{cell.day}
						</button>
					{:else}
						<div></div>
					{/if}
				{/each}
			</div>

			<!-- Atajos rápidos -->
			<div class="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 text-[11px]">
				<div class="flex gap-1">
					<button
						type="button"
						onclick={() => addDaysAndSelect(0)}
						class="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800"
					>
						Hoy
					</button>
					<button
						type="button"
						onclick={() => addDaysAndSelect(3)}
						class="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800"
					>
						+3d
					</button>
					<button
						type="button"
						onclick={() => addDaysAndSelect(7)}
						class="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-800"
					>
						+7d
					</button>
				</div>
				{#if value}
					<button
						type="button"
						onclick={() => {
							value = '';
							open = false;
						}}
						class="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-slate-500 hover:bg-red-50 hover:text-red-700"
					>
						<X class="h-3 w-3" />
						Limpiar
					</button>
				{/if}
			</div>
		</div>
	{/if}
</div>
