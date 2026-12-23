import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { deleteSessionCookie, invalidateSession } from '#lib/server/auth/session';
import { recordAudit } from '#lib/server/services/audit';

export const POST: RequestHandler = async ({ locals, cookies, getClientAddress }) => {
	if (locals.sessionId) {
		await invalidateSession(locals.sessionId);
	}
	if (locals.user) {
		await recordAudit({
			actorUserId: locals.user.id,
			hospitalId: locals.user.hospitalId,
			action: 'auth.logout',
			entityType: 'user',
			entityId: locals.user.id,
			ipAddress: getClientAddress()
		});
	}
	deleteSessionCookie(cookies);
	redirect(303, '/login');
};
