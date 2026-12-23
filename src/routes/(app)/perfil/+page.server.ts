import { fail } from '@sveltejs/kit';
import { and, eq, ne } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { changePasswordSchema, updateProfileSchema } from '#lib/schemas/profile';
import { db } from '#lib/server/db';
import { sessions, users } from '#lib/server/db/schema';
import { hashPassword, verifyPassword } from '#lib/server/auth/password';
import { requireAuth } from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';

export const load: PageServerLoad = async ({ locals }) => {
	const user = requireAuth(locals);
	return { user };
};

export const actions: Actions = {
	updateProfile: async ({ request, locals, getClientAddress }) => {
		const actor = requireAuth(locals);
		const formData = await request.formData();

		const parsed = updateProfileSchema.safeParse({
			fullName: formData.get('fullName'),
			position: formData.get('position')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		db.transaction((tx) => {
			tx.update(users)
				.set({
					fullName: parsed.data.fullName,
					position: parsed.data.position || null
				})
				.where(eq(users.id, actor.id))
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: actor.hospitalId,
					action: 'user.profile_updated',
					entityType: 'user',
					entityId: actor.id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { successProfile: 'Datos de perfil actualizados.' };
	},

	changePassword: async ({ request, locals, getClientAddress }) => {
		const actor = requireAuth(locals);
		const formData = await request.formData();

		const parsed = changePasswordSchema.safeParse({
			currentPassword: formData.get('currentPassword'),
			newPassword: formData.get('newPassword'),
			confirmPassword: formData.get('confirmPassword')
		});

		if (!parsed.success) {
			return fail(400, { errorPassword: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const [row] = await db
			.select({ passwordHash: users.passwordHash })
			.from(users)
			.where(eq(users.id, actor.id))
			.limit(1);

		if (!row || !(await verifyPassword(row.passwordHash, parsed.data.currentPassword))) {
			return fail(400, { errorPassword: 'La contraseña actual es incorrecta.' });
		}

		const nextHash = await hashPassword(parsed.data.newPassword);

		db.transaction((tx) => {
			tx.update(users).set({ passwordHash: nextHash }).where(eq(users.id, actor.id)).run();

			// Cerrar otras sesiones abiertas del mismo usuario por seguridad
			if (locals.sessionId) {
				tx.delete(sessions)
					.where(and(eq(sessions.userId, actor.id), ne(sessions.id, locals.sessionId)))
					.run();
			}

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: actor.hospitalId,
					action: 'user.password_changed',
					entityType: 'user',
					entityId: actor.id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { successPassword: 'Contraseña actualizada correctamente.' };
	}
};
