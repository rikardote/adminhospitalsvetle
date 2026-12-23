import { fail } from '@sveltejs/kit';
import { and, desc, eq, ne } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { hospitalSchema } from '#lib/schemas/phase1';
import { db } from '#lib/server/db';
import { hospitals, sessions, users } from '#lib/server/db/schema';
import { requirePermission } from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'hospitals:manage');

	const list = await db.select().from(hospitals).orderBy(desc(hospitals.isActive), hospitals.name);
	return { hospitals: list };
};

export const actions: Actions = {
	create: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'hospitals:manage');
		const formData = await request.formData();

		const parsed = hospitalSchema.safeParse({
			code: formData.get('code'),
			name: formData.get('name'),
			location: formData.get('location'),
			contactInfo: formData.get('contactInfo')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
		}

		const existing = await db
			.select({ id: hospitals.id })
			.from(hospitals)
			.where(eq(hospitals.code, parsed.data.code))
			.limit(1);

		if (existing.length > 0) {
			return fail(409, { error: `Ya existe un hospital con clave ${parsed.data.code}.` });
		}

		db.transaction((tx) => {
			const res = tx
				.insert(hospitals)
				.values({
					code: parsed.data.code,
					name: parsed.data.name,
					location: parsed.data.location || null,
					contactInfo: parsed.data.contactInfo || null
				})
				.returning({ id: hospitals.id })
				.get();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: res.id,
					action: 'hospital.created',
					entityType: 'hospital',
					entityId: res.id,
					metadata: { code: parsed.data.code, name: parsed.data.name },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Centro de trabajo registrado correctamente.' };
	},

	update: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'hospitals:manage');
		const formData = await request.formData();
		const id = Number(formData.get('id'));

		if (!Number.isInteger(id) || id <= 0) {
			return fail(400, { error: 'ID de centro de trabajo inválido.' });
		}

		const parsed = hospitalSchema.safeParse({
			code: formData.get('code'),
			name: formData.get('name'),
			location: formData.get('location'),
			contactInfo: formData.get('contactInfo')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
		}

		const [prev] = await db.select().from(hospitals).where(eq(hospitals.id, id)).limit(1);
		if (!prev) {
			return fail(404, { error: 'Centro de trabajo no encontrado.' });
		}

		const duplicate = await db
			.select({ id: hospitals.id })
			.from(hospitals)
			.where(and(eq(hospitals.code, parsed.data.code), ne(hospitals.id, id)))
			.limit(1);

		if (duplicate.length > 0) {
			return fail(409, { error: `Ya existe otro centro de trabajo con clave ${parsed.data.code}.` });
		}

		db.transaction((tx) => {
			tx.update(hospitals)
				.set({
					code: parsed.data.code,
					name: parsed.data.name,
					location: parsed.data.location || null,
					contactInfo: parsed.data.contactInfo || null
				})
				.where(eq(hospitals.id, id))
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: id,
					action: 'hospital.updated',
					entityType: 'hospital',
					entityId: id,
					metadata: {
						before: {
							code: prev.code,
							name: prev.name,
							location: prev.location,
							contactInfo: prev.contactInfo
						},
						after: parsed.data
					},
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Centro de trabajo actualizado.' };
	},

	toggle: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'hospitals:manage');
		const formData = await request.formData();
		const id = Number(formData.get('id'));
		const nextState = formData.get('nextState') === 'true';

		if (!Number.isInteger(id) || id <= 0) {
			return fail(400, { error: 'ID de hospital inválido.' });
		}

		db.transaction((tx) => {
			tx.update(hospitals).set({ isActive: nextState }).where(eq(hospitals.id, id)).run();

			// Si se desactiva el hospital, revocar sesiones de usuarios adscritos
			if (!nextState) {
				const hospitalUsers = tx
					.select({ id: users.id })
					.from(users)
					.where(eq(users.hospitalId, id))
					.all();

				for (const u of hospitalUsers) {
					tx.delete(sessions).where(eq(sessions.userId, u.id)).run();
				}
			}

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: id,
					action: nextState ? 'hospital.activated' : 'hospital.deactivated',
					entityType: 'hospital',
					entityId: id,
					metadata: { isActive: nextState },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: nextState ? 'Hospital activado.' : 'Hospital desactivado.' };
	}
};
