import { fail } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { catalogItemSchema } from '#lib/schemas/phase1';
import { db } from '#lib/server/db';
import { categories, hospitals, incidentTypes, responsibleAreas } from '#lib/server/db/schema';
import { requirePermission } from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';

const CATALOG_TABLES = {
	category: categories,
	area: responsibleAreas,
	incident_type: incidentTypes
} as const;

type CatalogKind = keyof typeof CATALOG_TABLES;

function isCatalogKind(v: unknown): v is CatalogKind {
	return typeof v === 'string' && v in CATALOG_TABLES;
}

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'catalogs:manage');

	const [cats, areas, types] = await Promise.all([
		db
			.select({
				id: categories.id,
				name: categories.name,
				isActive: categories.isActive,
				hospitalId: categories.hospitalId,
				hospitalCode: hospitals.code
			})
			.from(categories)
			.leftJoin(hospitals, eq(categories.hospitalId, hospitals.id))
			.orderBy(asc(categories.sortOrder), asc(categories.name)),
		db
			.select({
				id: responsibleAreas.id,
				name: responsibleAreas.name,
				isActive: responsibleAreas.isActive
			})
			.from(responsibleAreas)
			.orderBy(asc(responsibleAreas.name)),
		db
			.select({
				id: incidentTypes.id,
				name: incidentTypes.name,
				isActive: incidentTypes.isActive,
				hospitalId: incidentTypes.hospitalId,
				hospitalCode: hospitals.code
			})
			.from(incidentTypes)
			.leftJoin(hospitals, eq(incidentTypes.hospitalId, hospitals.id))
			.orderBy(asc(incidentTypes.name))
	]);

	return { categories: cats, areas, incidentTypes: types };
};

export const actions: Actions = {
	create: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'catalogs:manage');
		const formData = await request.formData();
		const kind = formData.get('kind');

		if (!isCatalogKind(kind)) {
			return fail(400, { error: 'Tipo de catálogo inválido.' });
		}

		const parsed = catalogItemSchema.safeParse({
			name: formData.get('name'),
			description: formData.get('description'),
			sortOrder: formData.get('sortOrder') ?? 0
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
		}

		const table = CATALOG_TABLES[kind];
		const existing = await db
			.select({ id: table.id })
			.from(table)
			.where(eq(table.name, parsed.data.name))
			.limit(1);

		if (existing.length > 0) {
			return fail(409, { error: `Ya existe "${parsed.data.name}" en este catálogo.` });
		}

		db.transaction((tx) => {
			const values =
				kind === 'category'
					? {
							name: parsed.data.name,
							description: parsed.data.description || null,
							sortOrder: parsed.data.sortOrder
						}
					: {
							name: parsed.data.name,
							description: parsed.data.description || null
						};

			const res = tx.insert(table).values(values).returning({ id: table.id }).get();

			recordAudit(
				{
					actorUserId: actor.id,
					action: `catalog.${kind}.created`,
					entityType: kind,
					entityId: res.id,
					metadata: { name: parsed.data.name },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Registro agregado al catálogo.' };
	},

	toggle: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'catalogs:manage');
		const formData = await request.formData();
		const kind = formData.get('kind');
		const id = Number(formData.get('id'));
		const nextState = formData.get('nextState') === 'true';

		if (!isCatalogKind(kind) || !Number.isInteger(id) || id <= 0) {
			return fail(400, { error: 'Parámetros inválidos.' });
		}

		const table = CATALOG_TABLES[kind];
		db.transaction((tx) => {
			tx.update(table).set({ isActive: nextState }).where(eq(table.id, id)).run();
			recordAudit(
				{
					actorUserId: actor.id,
					action: `catalog.${kind}.${nextState ? 'activated' : 'deactivated'}`,
					entityType: kind,
					entityId: id,
					metadata: { isActive: nextState },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Estado del catálogo actualizado.' };
	},

	promoteGlobal: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'catalogs:manage');
		const formData = await request.formData();
		const id = Number(formData.get('id'));
		if (!Number.isInteger(id) || id <= 0) {
			return fail(400, { error: 'ID inválido.' });
		}

		db.transaction((tx) => {
			tx.update(categories).set({ hospitalId: null }).where(eq(categories.id, id)).run();
			recordAudit(
				{
					actorUserId: actor.id,
					action: 'catalog.category.promoted_global',
					entityType: 'category',
					entityId: id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Categoría promovida a catálogo global.' };
	}
};
