import { describe, expect, it } from 'vitest';
import {
	assertHospitalAccess,
	hasPermission,
	isCentralAdmin,
	resolveScopedHospitalId
} from './rbac';
import type { AuthenticatedUser } from './session';

const adminUser: AuthenticatedUser = {
	id: 1,
	email: 'admin@institucion.local',
	fullName: 'Admin Central',
	position: 'Admin',
	roleId: 1,
	roleSlug: 'administrador',
	roleName: 'Administrador Central',
	hospitalId: null,
	hospitalCode: null,
	hospitalName: null,
	permissions: ['hospitals:manage', 'hospitals:read_all', 'users:manage']
};

const subdirectorHg5: AuthenticatedUser = {
	id: 2,
	email: 'sub.hg5@institucion.local',
	fullName: 'Subdirector HG5',
	position: 'Subdirector',
	roleId: 2,
	roleSlug: 'subdirector',
	roleName: 'Subdirector Hospitalario',
	hospitalId: 10,
	hospitalCode: 'HG5',
	hospitalName: 'Hospital General 5',
	permissions: ['incidents:read', 'incidents:create']
};

describe('RBAC y aislamiento multi-hospital', () => {
	it('identifica correctamente al administrador central y permisos', () => {
		expect(isCentralAdmin(adminUser)).toBe(true);
		expect(isCentralAdmin(subdirectorHg5)).toBe(false);
		expect(hasPermission(adminUser, 'hospitals:manage')).toBe(true);
		expect(hasPermission(subdirectorHg5, 'hospitals:manage')).toBe(false);
	});

	it('permite a admin central acceder a cualquier hospital', () => {
		expect(() => assertHospitalAccess(adminUser, 10)).not.toThrow();
		expect(() => assertHospitalAccess(adminUser, 99)).not.toThrow();
	});

	it('permite al subdirector acceder solo a su hospital y bloquea otros', () => {
		expect(() => assertHospitalAccess(subdirectorHg5, 10)).not.toThrow();
		expect(() => assertHospitalAccess(subdirectorHg5, 20)).toThrow();
		expect(() => assertHospitalAccess(subdirectorHg5, null)).toThrow();
	});

	it('ignora hospital_id enviado por el cliente para roles hospitalarios', () => {
		expect(resolveScopedHospitalId(subdirectorHg5, 999)).toBe(10);
		expect(resolveScopedHospitalId(adminUser, 999)).toBe(999);
		expect(resolveScopedHospitalId(adminUser, null)).toBeNull();
	});
});
