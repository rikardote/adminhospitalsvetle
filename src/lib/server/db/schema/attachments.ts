import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { hospitals } from './catalogs';
import { users } from './auth';

export const EVIDENCE_KINDS = ['inicial', 'avance', 'diagnostico', 'cumplimiento', 'otro'] as const;
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];

export const ATTACHMENT_ENTITY_TYPES = [
	'incident',
	'incident_update',
	'commitment',
	'commitment_update',
	'message'
] as const;
export type AttachmentEntityType = (typeof ATTACHMENT_ENTITY_TYPES)[number];

export const attachments = sqliteTable(
	'attachments',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'set null' }),
		entityType: text('entity_type', { enum: ATTACHMENT_ENTITY_TYPES }).notNull(),
		entityId: integer('entity_id').notNull(),
		evidenceKind: text('evidence_kind', { enum: EVIDENCE_KINDS }).notNull().default('otro'),
		originalName: text('original_name').notNull(),
		storageKey: text('storage_key').notNull().unique(),
		mimeType: text('mime_type').notNull(),
		sizeBytes: integer('size_bytes').notNull(),
		description: text('description'),
		uploadedBy: integer('uploaded_by')
			.notNull()
			.references(() => users.id),
		adminViewedAt: integer('admin_viewed_at', { mode: 'timestamp_ms' }),
		adminViewedBy: integer('admin_viewed_by').references(() => users.id),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [
		index('idx_attachments_entity').on(t.entityType, t.entityId),
		index('idx_attachments_hospital').on(t.hospitalId),
		index('idx_attachments_uploader').on(t.uploadedBy)
	]
);
