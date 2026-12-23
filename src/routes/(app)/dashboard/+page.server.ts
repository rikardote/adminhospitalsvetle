import type { PageServerLoad } from './$types';
import { isCentralAdmin, requireAuth } from '#lib/server/auth/rbac';
import { getCentralDashboardData, getHospitalDashboardData } from '#lib/server/services/dashboard';

export const load: PageServerLoad = async ({ locals }) => {
	const user = requireAuth(locals);
	const central = isCentralAdmin(user);

	if (central) {
		return {
			isCentral: true as const,
			central: await getCentralDashboardData(),
			hospital: null
		};
	}

	return {
		isCentral: false as const,
		central: null,
		hospital: await getHospitalDashboardData(user.hospitalId ?? -1, user.id)
	};
};
