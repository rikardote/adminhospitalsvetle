import { sqliteTable, integer, text, primaryKey, index } from 'drizzle-orm/sqlite-core';
import { hospitals } from './catalogs';
import { users } from './auth';
import { incidents } from './incidents';
import { commitments } from './commitments';
import { attachments } from './attachments';

export const CONVERSATION_TYPES = ['direct', 'group'] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const conversations = sqliteTable(
	'conversations',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		type: text('type', { enum: CONVERSATION_TYPES }).notNull(),
		subject: text('subject'),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'set null' }),
		incidentId: integer('incident_id').references(() => incidents.id, { onDelete: 'set null' }),
		commitmentId: integer('commitment_id').references(() => commitments.id, {
			onDelete: 'set null'
		}),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [
		index('idx_conversations_type').on(t.type),
		index('idx_conversations_updated').on(t.updatedAt)
	]
);

export const conversationParticipants = sqliteTable(
	'conversation_participants',
	{
		conversationId: integer('conversation_id')
			.notNull()
			.references(() => conversations.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		participantRole: text('participant_role', { enum: ['owner', 'member'] })
			.notNull()
			.default('member'),
		joinedAt: integer('joined_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [
		primaryKey({ columns: [t.conversationId, t.userId] }),
		index('idx_conv_part_user').on(t.userId)
	]
);

export const messages = sqliteTable(
	'messages',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		conversationId: integer('conversation_id')
			.notNull()
			.references(() => conversations.id, { onDelete: 'cascade' }),
		senderId: integer('sender_id')
			.notNull()
			.references(() => users.id),
		body: text('body').notNull(),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [index('idx_messages_conv').on(t.conversationId, t.createdAt)]
);

export const messageReads = sqliteTable(
	'message_reads',
	{
		messageId: integer('message_id')
			.notNull()
			.references(() => messages.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		readAt: integer('read_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [primaryKey({ columns: [t.messageId, t.userId] })]
);

export const messageAttachments = sqliteTable(
	'message_attachments',
	{
		messageId: integer('message_id')
			.notNull()
			.references(() => messages.id, { onDelete: 'cascade' }),
		attachmentId: integer('attachment_id')
			.notNull()
			.references(() => attachments.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.messageId, t.attachmentId] })]
);
