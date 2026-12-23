import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { hospitals, responsibleAreas } from './catalogs';
import { users } from './auth';
import { incidents } from './incidents';

export const COMMITMENT_DIRECTIONS = ['ascendente', 'descendente', 'interno'] as const;
export type CommitmentDirection = (typeof COMMITMENT_DIRECTIONS)[number];

export const COMMITMENT_STATUSES = [
	'pendiente',
	'en_proceso',
	'en_espera',
	'cumplido',
	'cancelado'
] as const;
export type CommitmentStatus = (typeof COMMITMENT_STATUSES)[number];

export const commitments = sqliteTable(
	'commitments',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		incidentId: integer('incident_id').references(() => incidents.id, { onDelete: 'set null' }),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'set null' }),
		direction: text('direction', { enum: COMMITMENT_DIRECTIONS }).notNull(),
		description: text('description').notNull(),
		expectedDeliverable: text('expected_deliverable').notNull(),
		assignedUserId: integer('assigned_user_id').references(() => users.id),
		responsibleAreaId: integer('responsible_area_id').references(() => responsibleAreas.id),
		dueDate: integer('due_date', { mode: 'timestamp_ms' }).notNull(),
		status: text('status', { enum: COMMITMENT_STATUSES }).notNull().default('pendiente'),
		completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
		completionNotes: text('completion_notes'),
		validatedByAdminAt: integer('validated_by_admin_at', { mode: 'timestamp_ms' }),
		validatedByAdminId: integer('validated_by_admin_id').references(() => users.id),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		assignedBy: integer('assigned_by').references(() => users.id),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [
		index('idx_commitments_hospital').on(t.hospitalId),
		index('idx_commitments_incident').on(t.incidentId),
		index('idx_commitments_assigned').on(t.assignedUserId),
		index('idx_commitments_status').on(t.status),
		index('idx_commitments_due').on(t.dueDate)
	]
);

export const commitmentUpdates = sqliteTable(
	'commitment_updates',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		commitmentId: integer('commitment_id')
			.notNull()
			.references(() => commitments.id, { onDelete: 'cascade' }),
		comment: text('comment').notNull(),
		obstacles: text('obstacles'),
		previousDueDate: integer('previous_due_date', { mode: 'timestamp_ms' }),
		newDueDate: integer('new_due_date', { mode: 'timestamp_ms' }),
		previousAssignedUserId: integer('previous_assigned_user_id').references(() => users.id),
		newAssignedUserId: integer('new_assigned_user_id').references(() => users.id),
		previousStatus: text('previous_status', { enum: COMMITMENT_STATUSES }),
		newStatus: text('new_status', { enum: COMMITMENT_STATUSES }),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [index('idx_commitment_updates_commitment').on(t.commitmentId, t.createdAt)]
);
