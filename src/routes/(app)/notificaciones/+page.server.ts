import { and, desc, eq, isNull } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { notifications } from '#lib/server/db/schema';
import { requireAuth } from '#lib/server/auth/rbac';

export const load: PageServerLoad = async ({ locals }) => {
	const user = requireAuth(locals);

	const list = await db
		.select()
		.from(notifications)
		.where(eq(notifications.userId, user.id))
		.orderBy(desc(notifications.createdAt))
		.limit(60);

	return { notifications: list };
};

export const actions: Actions = {
	markRead: async ({ request, locals }) => {
		const user = requireAuth(locals);
		const formData = await request.formData();
		const id = Number(formData.get('id'));
		if (!Number.isInteger(id) || id <= 0) return { success: false };

		await db
			.update(notifications)
			.set({ readAt: new Date() })
			.where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));

		return { success: true };
	},

	markAllRead: async ({ locals }) => {
		const user = requireAuth(locals);
		await db
			.update(notifications)
			.set({ readAt: new Date() })
			.where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));

		return { success: true };
	}
};
