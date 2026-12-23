import crypto from 'node:crypto';
import { hasPermission, isCentralAdmin } from '#lib/server/auth/rbac';
import type { AuthenticatedUser } from '#lib/server/auth/session';
import type { IncidentStatus } from '#lib/server/db/schema/incidents';

export function generateIncidentSlug(hospitalCode: string, title: string): string {
	const base = `${hospitalCode} ${title}`
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 48)
		.replace(/-+$/, '');

	const suffix = crypto.randomBytes(3).toString('hex');
	return `${base || 'incidencia'}-${suffix}`;
}

export interface IncidentPolicyTarget {
	hospitalId: number;
	status: IncidentStatus;
	reviewedByAdminAt: Date | null;
	deletedAt: Date | null;
}

const VALID_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
	nueva: ['en_revision', 'en_proceso', 'en_espera_info', 'en_espera_apoyo', 'resuelta', 'cerrada'],
	en_revision: ['en_proceso', 'en_espera_info', 'en_espera_apoyo', 'resuelta', 'cerrada'],
	en_proceso: ['en_revision', 'en_espera_info', 'en_espera_apoyo', 'resuelta', 'cerrada'],
	en_espera_info: ['en_revision', 'en_proceso', 'en_espera_apoyo', 'resuelta', 'cerrada'],
	en_espera_apoyo: ['en_revision', 'en_proceso', 'en_espera_info', 'resuelta', 'cerrada'],
	resuelta: ['cerrada', 'en_proceso'],
	cerrada: ['en_proceso']
};

export function isValidIncidentTransition(from: IncidentStatus, to: IncidentStatus): boolean {
	if (from === to) return true;
	return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Regla aprobada:
 * - Administración central puede cerrar o eliminar (baja lógica) cualquier incidencia activa.
 * - El hospital puede cerrar o eliminar una incidencia únicamente si administración central aún no la ha revisado.
 */
export function canHospitalOrAdminCloseOrDelete(
	user: AuthenticatedUser,
	incident: IncidentPolicyTarget
): { allowed: boolean; reason?: string } {
	if (incident.deletedAt !== null) {
		return { allowed: false, reason: 'La incidencia ya fue eliminada.' };
	}

	if (isCentralAdmin(user)) {
		return { allowed: true };
	}

	if (user.hospitalId === null || user.hospitalId !== incident.hospitalId) {
		return { allowed: false, reason: 'La incidencia pertenece a otro hospital.' };
	}

	if (!hasPermission(user, 'incidents:update')) {
		return { allowed: false, reason: 'No tienes permiso para modificar incidencias.' };
	}

	if (incident.reviewedByAdminAt !== null) {
		return {
			allowed: false,
			reason:
				'Esta incidencia ya fue revisada por administración central; ya no puede cerrarse ni eliminarse desde el hospital.'
		};
	}

	return { allowed: true };
}

export function canReopenIncident(
	user: AuthenticatedUser,
	incident: IncidentPolicyTarget
): { allowed: boolean; reason?: string } {
	if (incident.deletedAt !== null) {
		return { allowed: false, reason: 'No se puede reabrir una incidencia eliminada.' };
	}
	if (!isCentralAdmin(user)) {
		return { allowed: false, reason: 'Solo administración central puede reabrir incidencias.' };
	}
	if (incident.status !== 'cerrada' && incident.status !== 'resuelta') {
		return { allowed: false, reason: 'La incidencia no está resuelta ni cerrada.' };
	}
	return { allowed: true };
}
