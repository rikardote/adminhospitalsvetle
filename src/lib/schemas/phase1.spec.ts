import { describe, expect, it } from 'vitest';
import { createUserSchema, hospitalSchema, loginSchema } from './phase1';

describe('Esquemas de validación Fase 1', () => {
	it('normaliza clave de hospital a mayúsculas y rechaza caracteres inválidos', () => {
		const ok = hospitalSchema.safeParse({ code: 'hg5', name: 'Hospital General 5' });
		expect(ok.success).toBe(true);
		if (ok.success) expect(ok.data.code).toBe('HG5');

		const bad = hospitalSchema.safeParse({ code: 'hg 5!', name: 'Hospital' });
		expect(bad.success).toBe(false);
	});

	it('valida formato de correo en login', () => {
		expect(loginSchema.safeParse({ email: 'no-es-correo', password: 'secret' }).success).toBe(false);
		expect(loginSchema.safeParse({ email: 'user@hosp.mx', password: 'secret' }).success).toBe(true);
	});

	it('convierte hospitalId vacío en null para roles centrales', () => {
		const parsed = createUserSchema.safeParse({
			email: 'central@hosp.mx',
			password: 'Password123',
			fullName: 'Usuario Central',
			roleId: '1',
			hospitalId: ''
		});
		expect(parsed.success).toBe(true);
		if (parsed.success) expect(parsed.data.hospitalId).toBeNull();
	});
});
