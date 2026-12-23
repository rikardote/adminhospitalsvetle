import { untrack } from 'svelte';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
	id: number;
	message: string;
	variant: ToastVariant;
}

let nextId = 1;
let items = $state<ToastItem[]>([]);

function push(message: string, variant: ToastVariant = 'info', durationMs = 4500) {
	untrack(() => {
		const id = nextId++;
		items = [...items, { id, message, variant }];
		if (typeof window !== 'undefined' && durationMs > 0) {
			setTimeout(() => {
				dismiss(id);
			}, durationMs);
		}
	});
}

function dismiss(id: number) {
	untrack(() => {
		items = items.filter((t) => t.id !== id);
	});
}

export const toast = {
	get items() {
		return items;
	},
	success(message: string) {
		push(message, 'success');
	},
	error(message: string) {
		push(message, 'error', 6000);
	},
	info(message: string) {
		push(message, 'info');
	},
	dismiss
};
