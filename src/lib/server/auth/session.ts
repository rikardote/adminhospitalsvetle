import crypto from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { dev } from '$app/env';
import { db } from '#lib/server/db';
import { hospitals, permissions, rolePermissions, roles, sessions, users } from '#lib/server/db/schema';

export const SESSION_COOKIE_NAME = 'adminhosp_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 días
const SESSION_RENEW_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 7; // renueva si falta < 7 días

export interface AuthenticatedUser {
	id: number;
	email: string;
	fullName: string;
	position: string | null;
	roleId: number;
	roleSlug: string;
	roleName: string;
	hospitalId: number | null;
	hospitalCode: string | null;
	hospitalName: string | null;
	permissions: string[];
}

export function generateSessionToken(): string {
	return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
	return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: number): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
	const token = generateSessionToken();
	const sessionId = hashSessionToken(token);
	const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

	await db.insert(sessions).values({
		id: sessionId,
		userId,
		expiresAt
	});

	return { token, sessionId, expiresAt };
}

export async function validateSessionToken(
	token: string
): Promise<{ user: AuthenticatedUser; sessionId: string } | null> {
	const sessionId = hashSessionToken(token);

	const rows = await db
		.select({
			sessionId: sessions.id,
			expiresAt: sessions.expiresAt,
			userId: users.id,
			email: users.email,
			fullName: users.fullName,
			position: users.position,
			userActive: users.isActive,
			roleId: roles.id,
			roleSlug: roles.slug,
			roleName: roles.name,
			hospitalId: users.hospitalId,
			hospitalCode: hospitals.code,
			hospitalName: hospitals.name,
			hospitalActive: hospitals.isActive
		})
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.innerJoin(roles, eq(users.roleId, roles.id))
		.leftJoin(hospitals, eq(users.hospitalId, hospitals.id))
		.where(eq(sessions.id, sessionId))
		.limit(1);

	const row = rows[0];
	if (!row) return null;

	const now = Date.now();
	if (row.expiresAt.getTime() <= now) {
		await db.delete(sessions).where(eq(sessions.id, sessionId));
		return null;
	}

	// Si el usuario fue desactivado o su hospital adscrito fue desactivado, revocar sesión
	if (!row.userActive || (row.hospitalId !== null && row.hospitalActive === false)) {
		await db.delete(sessions).where(eq(sessions.id, sessionId));
		return null;
	}

	if (row.expiresAt.getTime() - now < SESSION_RENEW_THRESHOLD_MS) {
		const newExpiresAt = new Date(now + SESSION_TTL_MS);
		await db.update(sessions).set({ expiresAt: newExpiresAt }).where(eq(sessions.id, sessionId));
	}

	const permRows = await db
		.select({ key: permissions.key })
		.from(rolePermissions)
		.innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
		.where(eq(rolePermissions.roleId, row.roleId));

	return {
		sessionId,
		user: {
			id: row.userId,
			email: row.email,
			fullName: row.fullName,
			position: row.position,
			roleId: row.roleId,
			roleSlug: row.roleSlug,
			roleName: row.roleName,
			hospitalId: row.hospitalId,
			hospitalCode: row.hospitalCode,
			hospitalName: row.hospitalName,
			permissions: permRows.map((p) => p.key)
		}
	};
}

export async function invalidateSession(sessionId: string): Promise<void> {
	await db.delete(sessions).where(eq(sessions.id, sessionId));
}

export async function invalidateUserSessions(userId: number): Promise<void> {
	await db.delete(sessions).where(eq(sessions.userId, userId));
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date): void {
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		expires: expiresAt
	});
}

export function deleteSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}
