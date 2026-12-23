import { redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import type { PageServerLoad } from './$types';
import { requirePermission } from '#lib/server/auth/rbac';
import { isConversationParticipant } from '#lib/server/services/messaging';

export const load: PageServerLoad = async ({ locals, params, cookies }) => {
	const user = requirePermission(locals, 'messages:send');
	const convId = Number(params.id);
	if (Number.isInteger(convId) && (await isConversationParticipant(user.id, convId))) {
		cookies.set('adminhosp_active_chat', String(convId), {
			path: '/mensajes',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev
		});
	}
	redirect(303, '/mensajes');
};
