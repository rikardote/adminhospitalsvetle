import { json } from '@sveltejs/kit';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { catalogItemSchema } from '#lib/schemas/phase1';
import { db } from '#lib/server/db';
import { categories } from '#lib/server/db/schema';
import { hasPermission, isCentralAdmin, requireAuth } from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';

export const POST: RequestHandler = async ({ request, locals, getClientAddress }) => {
	const actor = requireAuth(locals);
	if (!hasPermission(actor, 'incidents:create') && !hasPermission(actor, 'catalogs:manage')) {
		return json({ error: 'No tienes permiso para crear categorías.' }, { status: 403 });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Cuerpo JSON inválido.' }, { status: 400 });
	}

	const parsed = catalogItemSchema.safeParse({
		name: (body as Record<string, unknown>)?.name,
		description: (body as Record<string, unknown>)?.description ?? ''
	});

	if (!parsed.success) {
		return json({ error: parsed.error.issues[0]?.message ?? 'Nombre inválido.' }, { status: 400 });
	}

	const cleanName = parsed.data.name.replace(/\s+/g, ' ').trim();
	const scopedHospitalId = isCentralAdmin(actor) ? null : actor.hospitalId;

	const scopeCond =
		scopedHospitalId === null
			? isNull(categories.hospitalId)
			: or(isNull(categories.hospitalId), eq(categories.hospitalId, scopedHospitalId));

	const existing = await db
		.select({ id: categories.id, name: categories.name, isActive: categories.isActive })
		.from(categories)
		.where(and(sql`lower(${categories.name}) = lower(${cleanName})`, scopeCond))
		.limit(1);

	if (existing[0]) {
		if (!existing[0].isActive) {
			db.update(categories)
				.set({ isActive: true })
				.where(eq(categories.id, existing[0].id))
				.run();
		}
		return json({ category: { id: existing[0].id, name: existing[0].name } }, { status: 200 });
	}

	const created = db.transaction((tx) => {
		const row = tx
			.insert(categories)
			.values({
				hospitalId: scopedHospitalId,
				name: cleanName,
				description: parsed.data.description || null,
				sortOrder: 999
			})
			.returning({ id: categories.id, name: categories.name })
			.get();

		recordAudit(
			{
				actorUserId: actor.id,
				hospitalId: scopedHospitalId,
				action: 'catalog.category.created_inline',
				entityType: 'category',
				entityId: row.id,
				metadata: { name: row.name, scopedHospitalId },
				ipAddress: getClientAddress()
			},
			tx
		);

		return row;
	});

	return json({ category: created }, { status: 201 });
};
