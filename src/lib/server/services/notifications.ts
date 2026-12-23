import { and, count, eq, isNull } from 'drizzle-orm';
import { db } from '#lib/server/db';
import { notifications } from '#lib/server/db/schema';

type DbOrTx = Pick<typeof db, 'insert'>;

export function notifyUsers(
	params: {
		userIds: number[];
		excludeUserId?: number;
		eventType: string;
		title: string;
		body: string;
		linkUrl?: string | null;
		entityType?: string | null;
		entityId?: number | null;
	},
	executor: DbOrTx = db
): void {
	const uniqueIds = [...new Set(params.userIds)].filter((id) => id !== params.excludeUserId);
	if (uniqueIds.length === 0) return;

	executor
		.insert(notifications)
		.values(
			uniqueIds.map((userId) => ({
				userId,
				eventType: params.eventType,
				title: params.title.slice(0, 180),
				body: params.body.slice(0, 500),
				linkUrl: params.linkUrl ?? null,
				entityType: params.entityType ?? null,
				entityId: params.entityId ?? null
			}))
		)
		.run();
}

export async function getUnreadNotificationCount(userId: number): Promise<number> {
	const [row] = await db
		.select({ total: count() })
		.from(notifications)
		.where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
	return row?.total ?? 0;
}
