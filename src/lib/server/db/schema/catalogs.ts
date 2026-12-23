import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';

export const hospitals = sqliteTable(
	'hospitals',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		code: text('code').notNull().unique(),
		name: text('name').notNull(),
		location: text('location'),
		contactInfo: text('contact_info'),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [index('idx_hospitals_active').on(t.isActive)]
);

export const responsibleAreas = sqliteTable(
	'responsible_areas',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		name: text('name').notNull().unique(),
		description: text('description'),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [index('idx_areas_active').on(t.isActive)]
);

export const categories = sqliteTable(
	'categories',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		sortOrder: integer('sort_order').notNull().default(0),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [
		index('idx_categories_active').on(t.isActive),
		index('idx_categories_hospital').on(t.hospitalId)
	]
);

export const incidentTypes = sqliteTable(
	'incident_types',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		hospitalId: integer('hospital_id').references(() => hospitals.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
			.$onUpdateFn(() => new Date())
	},
	(t) => [
		index('idx_incident_types_active').on(t.isActive),
		index('idx_incident_types_hospital').on(t.hospitalId)
	]
);
