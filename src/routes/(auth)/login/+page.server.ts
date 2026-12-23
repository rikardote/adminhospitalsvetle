import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { loginSchema } from '#lib/schemas/phase1';
import { db } from '#lib/server/db';
import { hospitals, users } from '#lib/server/db/schema';
import { verifyPassword } from '#lib/server/auth/password';
import { createSession, setSessionCookie } from '#lib/server/auth/session';
import { recordAudit } from '#lib/server/services/audit';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) {
		redirect(303, '/dashboard');
	}
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const formData = await request.formData();
		const parsed = loginSchema.safeParse({
			email: formData.get('email'),
			password: formData.get('password')
		});

		if (!parsed.success) {
			return fail(400, {
				email: String(formData.get('email') ?? ''),
				error: parsed.error.issues[0]?.message ?? 'Datos inválidos'
			});
		}

		const { email, password } = parsed.data;
		const rows = await db
			.select({
				id: users.id,
				email: users.email,
				passwordHash: users.passwordHash,
				isActive: users.isActive,
				hospitalId: users.hospitalId,
				hospitalActive: hospitals.isActive
			})
			.from(users)
			.leftJoin(hospitals, eq(users.hospitalId, hospitals.id))
			.where(eq(users.email, email.toLowerCase()))
			.limit(1);

		const user = rows[0];
		if (!user || !(await verifyPassword(user.passwordHash, password))) {
			return fail(401, {
				email,
				error: 'Credenciales incorrectas.'
			});
		}

		if (!user.isActive) {
			return fail(403, {
				email,
				error: 'Tu cuenta ha sido desactivada. Contacta a administración central.'
			});
		}

		if (user.hospitalId !== null && user.hospitalActive === false) {
			return fail(403, {
				email,
				error: 'El hospital al que estás adscrito se encuentra inactivo.'
			});
		}

		const { token, expiresAt } = await createSession(user.id);
		setSessionCookie(cookies, token, expiresAt);

		await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

		await recordAudit({
			actorUserId: user.id,
			hospitalId: user.hospitalId,
			action: 'auth.login',
			entityType: 'user',
			entityId: user.id,
			ipAddress: getClientAddress()
		});

		redirect(303, '/dashboard');
	}
};
