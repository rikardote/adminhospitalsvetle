import { error, redirect } from '@sveltejs/kit';
import type { AuthenticatedUser } from './session';

export function hasPermission(user: AuthenticatedUser | null | undefined, permission: string): boolean {
	if (!user) return false;
	return user.permissions.includes(permission);
}

export function isCentralAdmin(user: AuthenticatedUser | null | undefined): boolean {
	if (!user) return false;
	return user.roleSlug === 'administrador' || hasPermission(user, 'hospitals:read_all');
}

export function requireAuth(locals: App.Locals): AuthenticatedUser {
	if (!locals.user) {
		redirect(303, '/login');
	}
	return locals.user;
}

export function requirePermission(locals: App.Locals, permission: string): AuthenticatedUser {
	const user = requireAuth(locals);
	if (!hasPermission(user, permission)) {
		error(403, 'No tienes permisos para realizar esta acción.');
	}
	return user;
}

/**
 * Garantiza aislamiento multi-hospital en servidor.
 * Usuarios hospitalarios solo acceden a recursos de su propia adscripción.
 */
export function assertHospitalAccess(
	user: AuthenticatedUser,
	targetHospitalId: number | null | undefined
): void {
	if (isCentralAdmin(user)) return;

	if (user.hospitalId === null || targetHospitalId !== user.hospitalId) {
		error(403, 'Acceso denegado: el recurso pertenece a otro hospital.');
	}
}

/**
 * Resuelve el hospital_id efectivo sin confiar en el valor enviado por el navegador
 * cuando el usuario pertenece a un rol hospitalario.
 */
export function resolveScopedHospitalId(
	user: AuthenticatedUser,
	requestedHospitalId?: number | null
): number | null {
	if (isCentralAdmin(user)) {
		return requestedHospitalId ?? null;
	}
	if (user.hospitalId === null) {
		error(403, 'El usuario no tiene un hospital asignado.');
	}
	return user.hospitalId;
}
