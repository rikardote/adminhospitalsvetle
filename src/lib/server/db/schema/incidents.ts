import { sqliteTable, integer, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { categories, hospitals, incidentTypes, responsibleAreas } from './catalogs';
import { users } from './auth';

export const INCIDENT_RISK_LEVELS = ['bajo', 'medio', 'alto', 'critico'] as const;
export type IncidentRiskLevel = (typeof INCIDENT_RISK_LEVELS)[number];

export const INCIDENT_STATUSES = [
	'nueva',
	'en_revision',
	'en_proceso',
	'en_espera_info',
	'en_espera_apoyo',
	'resuelta',
	'cerrada'
] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const incidents = sqliteTable(
	'incidents',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		slug: text('slug').notNull().default(''),
		hospitalId: integer('hospital_id')
			.notNull()
			.references(() => hospitals.id),
		categoryId: integer('category_id')
			.notNull()
			.references(() => categories.id),
		incidentTypeId: integer('incident_type_id')
			.notNull()
			.references(() => incidentTypes.id),
		title: text('title').notNull(),
		description: text('description').notNull(),
		riskLevel: text('risk_level', { enum: INCIDENT_RISK_LEVELS }).notNull().default('medio'),
		operationalImpact: text('operational_impact'),
		initialActions: text('initial_actions'),
		requiresSupport: integer('requires_support', { mode: 'boolean' }).notNull().default(false),
		status: text('status', { enum: INCIDENT_STATUSES }).notNull().default('nueva'),
		reviewedByAdminAt: integer('reviewed_by_admin_at', { mode: 'timestamp_ms' }),
		reviewedByAdminId: integer('reviewed_by_admin_id').references(() => users.id),
		resolutionSummary: text('resolution_summary'),
		resolutionResult: text('resolution_result'),
		resolvedAt: integer('resolved_at', { mode: 'timestamp_ms' }),
		closedBy: integer('closed_by').references(() => users.id),
		closedAt: integer('closed_at', { mode: 'timestamp_ms' }),
		deletedBy: integer('deleted_by').references(() => users.id),
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [
		uniqueIndex('idx_incidents_slug').on(t.slug),
		index('idx_incidents_hospital').on(t.hospitalId),
		index('idx_incidents_status').on(t.status),
		index('idx_incidents_risk').on(t.riskLevel),
		index('idx_incidents_deleted').on(t.deletedAt),
		index('idx_incidents_created').on(t.createdAt)
	]
);

export const incidentUpdates = sqliteTable(
	'incident_updates',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		incidentId: integer('incident_id')
			.notNull()
			.references(() => incidents.id, { onDelete: 'cascade' }),
		updateText: text('update_text').notNull(),
		obstacles: text('obstacles'),
		supportRequested: text('support_requested'),
		responsibleAreaId: integer('responsible_area_id').references(() => responsibleAreas.id),
		commitmentDate: integer('commitment_date', { mode: 'timestamp_ms' }),
		previousStatus: text('previous_status', { enum: INCIDENT_STATUSES }),
		newStatus: text('new_status', { enum: INCIDENT_STATUSES }),
		createdBy: integer('created_by')
			.notNull()
			.references(() => users.id),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(t) => [index('idx_incident_updates_incident').on(t.incidentId, t.createdAt)]
);
