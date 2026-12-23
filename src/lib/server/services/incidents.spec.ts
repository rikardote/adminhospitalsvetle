import { describe, expect, it } from 'vitest';
import {
	canHospitalOrAdminCloseOrDelete,
	canReopenIncident,
	generateIncidentSlug,
	isValidIncidentTransition
} from './incidents';
import type { AuthenticatedUser } from '#lib/server/auth/session';
import { closeIncidentSchema, createIncidentSchema } from '#lib/schemas/incidents';

const adminUser: AuthenticatedUser = {
	id: 1,
	email: 'admin@institucion.local',
	fullName: 'Admin',
	position: null,
	roleId: 1,
	roleSlug: 'administrador',
	roleName: 'Administrador Central',
	hospitalId: null,
	hospitalCode: null,
	hospitalName: null,
	permissions: ['hospitals:read_all', 'incidents:read', 'incidents:update']
};

const subdirectorHg5: AuthenticatedUser = {
	id: 2,
	email: 'sub@hg5.local',
	fullName: 'Subdirector HG5',
	position: null,
	roleId: 2,
	roleSlug: 'subdirector',
	roleName: 'Subdirector',
	hospitalId: 5,
	hospitalCode: 'HG5',
	hospitalName: 'HG 5',
	permissions: ['incidents:read', 'incidents:create', 'incidents:update']
};

describe('Políticas de cierre, borrado y reapertura de incidencias', () => {
	it('permite al hospital cerrar o eliminar su incidencia si administración aún no la revisa', () => {
		const res = canHospitalOrAdminCloseOrDelete(subdirectorHg5, {
			hospitalId: 5,
			status: 'nueva',
			reviewedByAdminAt: null,
			deletedAt: null
		});
		expect(res.allowed).toBe(true);
	});

	it('bloquea al hospital cerrar o eliminar si administración ya la revisó', () => {
		const res = canHospitalOrAdminCloseOrDelete(subdirectorHg5, {
			hospitalId: 5,
			status: 'en_revision',
			reviewedByAdminAt: new Date(),
			deletedAt: null
		});
		expect(res.allowed).toBe(false);
	});

	it('bloquea al hospital cerrar o eliminar incidencias de otro hospital', () => {
		const res = canHospitalOrAdminCloseOrDelete(subdirectorHg5, {
			hospitalId: 99,
			status: 'nueva',
			reviewedByAdminAt: null,
			deletedAt: null
		});
		expect(res.allowed).toBe(false);
	});

	it('permite a administración central cerrar, eliminar y reabrir', () => {
		const closeRes = canHospitalOrAdminCloseOrDelete(adminUser, {
			hospitalId: 5,
			status: 'en_revision',
			reviewedByAdminAt: new Date(),
			deletedAt: null
		});
		expect(closeRes.allowed).toBe(true);

		expect(
			canReopenIncident(adminUser, {
				hospitalId: 5,
				status: 'cerrada',
				reviewedByAdminAt: new Date(),
				deletedAt: null
			}).allowed
		).toBe(true);

		expect(
			canReopenIncident(subdirectorHg5, {
				hospitalId: 5,
				status: 'cerrada',
				reviewedByAdminAt: null,
				deletedAt: null
			}).allowed
		).toBe(false);
	});

	it('valida transiciones de estado y esquemas Zod', () => {
		expect(isValidIncidentTransition('nueva', 'en_proceso')).toBe(true);
		expect(isValidIncidentTransition('cerrada', 'resuelta')).toBe(false);

		expect(
			createIncidentSchema.safeParse({
				hospitalId: '',
				categoryId: 1,
				incidentTypeId: 1,
				title: 'Tomógrafo sin operar',
				description: 'Falla en fuente de poder desde las 08:00',
				riskLevel: 'critico',
				requiresSupport: true
			}).success
		).toBe(true);

		expect(
			closeIncidentSchema.safeParse({
				resolutionSummary: 'Cambio de pieza',
				resolutionResult: 'Equipo operando'
			}).success
		).toBe(true);
	});

	it('genera slugs legibles sin acentos y con sufijo único', () => {
		const s1 = generateIncidentSlug('HG5', 'Tomógrafo de 64 cortes!');
		const s2 = generateIncidentSlug('HG5', 'Tomógrafo de 64 cortes!');
		expect(s1).toMatch(/^hg5-tomografo-de-64-cortes-[a-f0-9]{6}$/);
		expect(s1).not.toBe(s2);
	});
});
