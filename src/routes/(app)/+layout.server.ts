import type { LayoutServerLoad } from './$types';
import { requireAuth } from '#lib/server/auth/rbac';
import { getUnreadMessageCount } from '#lib/server/services/messaging';
import { getUnreadNotificationCount } from '#lib/server/services/notifications';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = requireAuth(locals);
	const [unreadMessages, unreadNotifications] = await Promise.all([
		getUnreadMessageCount(user.id),
		getUnreadNotificationCount(user.id)
	]);

	return {
		user,
		unreadMessages,
		unreadNotifications
	};
};
