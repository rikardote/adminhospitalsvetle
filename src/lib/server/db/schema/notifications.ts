import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { users } from './auth';

export const notifications = sqliteTable(
	'notifications',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		eventType: text('event_type').notNull(),
		title: text('title').notNull(),
		body: text('body').notNull(),
		linkUrl: text('link_url'),
		entityType: text('entity_type'),
		entityId: integer('entity_id'),
		readAt: integer('read_at', { mode: 'timestamp_ms' }),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [
		index('idx_notifications_user_read').on(t.userId, t.readAt),
		index('idx_notifications_created').on(t.createdAt)
	]
);
