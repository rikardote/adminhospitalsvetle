import { fail } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { createUserSchema, updateUserAssignmentSchema } from '#lib/schemas/phase1';
import { db } from '#lib/server/db';
import { hospitals, roles, sessions, users } from '#lib/server/db/schema';
import { hashPassword } from '#lib/server/auth/password';
import { requirePermission } from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'users:manage');

	const [userList, roleList, hospitalList] = await Promise.all([
		db
			.select({
				id: users.id,
				email: users.email,
				fullName: users.fullName,
				position: users.position,
				roleId: users.roleId,
				roleName: roles.name,
				hospitalId: users.hospitalId,
				hospitalCode: hospitals.code,
				isActive: users.isActive
			})
			.from(users)
			.innerJoin(roles, eq(users.roleId, roles.id))
			.leftJoin(hospitals, eq(users.hospitalId, hospitals.id))
			.orderBy(desc(users.isActive), users.fullName),
		db.select().from(roles).orderBy(roles.name),
		db.select().from(hospitals).where(eq(hospitals.isActive, true)).orderBy(hospitals.name)
	]);

	return { users: userList, roles: roleList, hospitals: hospitalList };
};

export const actions: Actions = {
	create: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'users:manage');
		const formData = await request.formData();

		const parsed = createUserSchema.safeParse({
			email: formData.get('email'),
			password: formData.get('password'),
			fullName: formData.get('fullName'),
			position: formData.get('position'),
			roleId: formData.get('roleId'),
			hospitalId: formData.get('hospitalId')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
		}

		const normalizedEmail = parsed.data.email.toLowerCase();
		const existing = await db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, normalizedEmail))
			.limit(1);

		if (existing.length > 0) {
			return fail(409, { error: 'Ya existe un usuario con ese correo.' });
		}

		const passwordHash = await hashPassword(parsed.data.password);

		db.transaction((tx) => {
			const res = tx
				.insert(users)
				.values({
					email: normalizedEmail,
					passwordHash,
					fullName: parsed.data.fullName,
					position: parsed.data.position || null,
					roleId: parsed.data.roleId,
					hospitalId: parsed.data.hospitalId
				})
				.returning({ id: users.id })
				.get();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: parsed.data.hospitalId,
					action: 'user.created',
					entityType: 'user',
					entityId: res.id,
					metadata: {
						email: normalizedEmail,
						roleId: parsed.data.roleId,
						hospitalId: parsed.data.hospitalId
					},
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Usuario creado correctamente.' };
	},

	updateAssignment: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'users:manage');
		const formData = await request.formData();

		const parsed = updateUserAssignmentSchema.safeParse({
			userId: formData.get('userId'),
			roleId: formData.get('roleId'),
			hospitalId: formData.get('hospitalId'),
			isActive: formData.get('isActive') === 'true'
		});

		if (!parsed.success) {
			return fail(400, { error: 'Datos de asignación inválidos.' });
		}

		if (parsed.data.userId === actor.id && !parsed.data.isActive) {
			return fail(400, { error: 'No puedes desactivar tu propia cuenta.' });
		}

		const prevRows = await db
			.select({
				roleId: users.roleId,
				hospitalId: users.hospitalId,
				isActive: users.isActive
			})
			.from(users)
			.where(eq(users.id, parsed.data.userId))
			.limit(1);

		const prev = prevRows[0];
		if (!prev) {
			return fail(404, { error: 'Usuario no encontrado.' });
		}

		db.transaction((tx) => {
			tx.update(users)
				.set({
					roleId: parsed.data.roleId,
					hospitalId: parsed.data.hospitalId,
					isActive: parsed.data.isActive
				})
				.where(eq(users.id, parsed.data.userId))
				.run();

			// Revocar sesiones si se desactiva o cambia adscripción/rol
			if (
				!parsed.data.isActive ||
				prev.roleId !== parsed.data.roleId ||
				prev.hospitalId !== parsed.data.hospitalId
			) {
				tx.delete(sessions).where(eq(sessions.userId, parsed.data.userId)).run();
			}

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: parsed.data.hospitalId,
					action: 'user.assignment_updated',
					entityType: 'user',
					entityId: parsed.data.userId,
					metadata: {
						before: prev,
						after: {
							roleId: parsed.data.roleId,
							hospitalId: parsed.data.hospitalId,
							isActive: parsed.data.isActive
						}
					},
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Adscripción y estado actualizados.' };
	}
};
