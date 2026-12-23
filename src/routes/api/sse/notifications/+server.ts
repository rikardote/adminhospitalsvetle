import type { RequestHandler } from './$types';
import { requireAuth } from '#lib/server/auth/rbac';
import { getUnreadMessageCount } from '#lib/server/services/messaging';
import { getUnreadNotificationCount } from '#lib/server/services/notifications';

export const GET: RequestHandler = async ({ locals, request }) => {
	const user = requireAuth(locals);
	const encoder = new TextEncoder();

	let timer: ReturnType<typeof setInterval> | null = null;
	let closed = false;

	const stream = new ReadableStream({
		async start(controller) {
			const pushCounts = async () => {
				if (closed) return;
				try {
					const [unreadMessages, unreadNotifications] = await Promise.all([
						getUnreadMessageCount(user.id),
						getUnreadNotificationCount(user.id)
					]);
					const payload = JSON.stringify({ unreadMessages, unreadNotifications });
					controller.enqueue(encoder.encode(`event: counts\ndata: ${payload}\n\n`));
				} catch {
					// Ignorar errores transitorios si el cliente cerró
				}
			};

			await pushCounts();
			timer = setInterval(pushCounts, 8000);

			request.signal.addEventListener('abort', () => {
				closed = true;
				if (timer) clearInterval(timer);
				try {
					controller.close();
				} catch {
					// Ya cerrado
				}
			});
		},
		cancel() {
			closed = true;
			if (timer) clearInterval(timer);
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive'
		}
	});
};
