import { describe, expect, it } from 'vitest';
import {
	canAccessCommitment,
	canCreateCommitment,
	isCommitmentDueSoon,
	isCommitmentOverdue
} from './commitments';
import type { AuthenticatedUser } from '#lib/server/auth/session';
import { createCommitmentSchema, parseDdMmYyyy } from '#lib/schemas/commitments';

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
	permissions: ['hospitals:read_all', 'commitments:read', 'commitments:create_downward']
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
	permissions: ['commitments:read', 'commitments:create_upward']
};

describe('Reglas de negocio de compromisos', () => {
	it('calcula correctamente vencido y próximo a vencer sin almacenarlo como estado', () => {
		const now = new Date('2026-12-23T12:00:00Z');
		expect(
			isCommitmentOverdue({ status: 'pendiente', dueDate: new Date('2026-12-22T23:59:59Z') }, now)
		).toBe(true);
		expect(
			isCommitmentOverdue({ status: 'cumplido', dueDate: new Date('2026-12-20T23:59:59Z') }, now)
		).toBe(false);
		expect(
			isCommitmentDueSoon({ status: 'en_proceso', dueDate: new Date('2026-12-25T12:00:00Z') }, 3, now)
		).toBe(true);
	});

	it('restringe creación de compromisos descendentes/internos a administración central', () => {
		expect(canCreateCommitment(subdirectorHg5, 'ascendente').allowed).toBe(true);
		expect(canCreateCommitment(subdirectorHg5, 'descendente').allowed).toBe(false);
		expect(canCreateCommitment(subdirectorHg5, 'interno').allowed).toBe(false);
		expect(canCreateCommitment(adminUser, 'descendente').allowed).toBe(true);
		expect(canCreateCommitment(adminUser, 'interno').allowed).toBe(true);
	});

	it('valida acceso multi-hospital y asignación directa', () => {
		expect(canAccessCommitment(subdirectorHg5, { hospitalId: 5, assignedUserId: 99 })).toBe(true);
		expect(canAccessCommitment(subdirectorHg5, { hospitalId: 8, assignedUserId: 2 })).toBe(true);
		expect(canAccessCommitment(subdirectorHg5, { hospitalId: 8, assignedUserId: 99 })).toBe(false);
		expect(canAccessCommitment(adminUser, { hospitalId: 8, assignedUserId: 99 })).toBe(true);
	});

	it('exige al menos usuario o área responsable en createCommitmentSchema', () => {
		expect(
			createCommitmentSchema.safeParse({
				direction: 'ascendente',
				description: 'Solicitar refacción de tomógrafo',
				expectedDeliverable: 'Orden de compra emitida',
				dueDate: '2026-12-30'
			}).success
		).toBe(false);

		expect(
			createCommitmentSchema.safeParse({
				direction: 'ascendente',
				description: 'Solicitar refacción de tomógrafo',
				expectedDeliverable: 'Orden de compra emitida',
				responsibleAreaId: 1,
				dueDate: '30/12/2026'
			}).success
		).toBe(true);
	});

	it('valida fechas reales en formato dd/mm/aaaa', () => {
		const valid = parseDdMmYyyy('25/12/2026');
		expect(valid).not.toBeNull();
		expect(valid?.getFullYear()).toBe(2026);
		expect(valid?.getMonth()).toBe(11);
		expect(valid?.getDate()).toBe(25);

		expect(parseDdMmYyyy('31/02/2026')).toBeNull();
		expect(parseDdMmYyyy('2026-12-25')).toBeNull();
	});
});
