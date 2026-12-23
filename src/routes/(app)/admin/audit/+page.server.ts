import { desc, eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { activityLogs, hospitals, users } from '#lib/server/db/schema';
import { requirePermission } from '#lib/server/auth/rbac';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'audit:read');

	const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
	const pageSize = 30;
	const offset = (page - 1) * pageSize;

	const logs = await db
		.select({
			id: activityLogs.id,
			action: activityLogs.action,
			entityType: activityLogs.entityType,
			entityId: activityLogs.entityId,
			metadata: activityLogs.metadata,
			ipAddress: activityLogs.ipAddress,
			createdAt: activityLogs.createdAt,
			actorName: users.fullName,
			actorEmail: users.email,
			hospitalCode: hospitals.code
		})
		.from(activityLogs)
		.leftJoin(users, eq(activityLogs.actorUserId, users.id))
		.leftJoin(hospitals, eq(activityLogs.hospitalId, hospitals.id))
		.orderBy(desc(activityLogs.createdAt))
		.limit(pageSize)
		.offset(offset);

	return { logs, page };
};
