import { db } from '#lib/server/db';
import { activityLogs } from '#lib/server/db/schema';

type DbOrTx = Pick<typeof db, 'insert'>;

export interface AuditInput {
	actorUserId: number | null;
	hospitalId?: number | null;
	action: string;
	entityType: string;
	entityId: string | number;
	metadata?: Record<string, unknown>;
	ipAddress?: string | null;
}

export function recordAudit(input: AuditInput, executor: DbOrTx = db): void {
	executor
		.insert(activityLogs)
		.values({
			actorUserId: input.actorUserId,
			hospitalId: input.hospitalId ?? null,
			action: input.action,
			entityType: input.entityType,
			entityId: String(input.entityId),
			metadata: input.metadata ?? null,
			ipAddress: input.ipAddress ?? null
		})
		.run();
}
