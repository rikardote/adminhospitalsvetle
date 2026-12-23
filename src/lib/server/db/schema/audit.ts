import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { hospitals } from './catalogs';
import { users } from './auth';

export const activityLogs = sqliteTable(
	'activity_logs',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'set null' }),
		action: text('action').notNull(),
		entityType: text('entity_type').notNull(),
		entityId: text('entity_id').notNull(),
		metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>(),
		ipAddress: text('ip_address'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [
		index('idx_audit_actor').on(t.actorUserId),
		index('idx_audit_hospital').on(t.hospitalId),
		index('idx_audit_entity').on(t.entityType, t.entityId),
		index('idx_audit_created').on(t.createdAt)
	]
);
