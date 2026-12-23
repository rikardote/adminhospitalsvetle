import type { PageServerLoad } from './$types';
import { isCentralAdmin, requireAuth } from '#lib/server/auth/rbac';

export const load: PageServerLoad = async ({ locals }) => {
	const user = requireAuth(locals);
	return {
		isCentral: isCentralAdmin(user)
	};
};
