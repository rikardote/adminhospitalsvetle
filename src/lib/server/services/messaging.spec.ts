import { describe, expect, it } from 'vitest';
import { canCreateGroupConversation } from './messaging';
import { createConversationSchema, sendMessageSchema } from '#lib/schemas/messaging';
import type { AuthenticatedUser } from '#lib/server/auth/session';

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
	permissions: ['messages:send', 'messages:create_group']
};

const subdirectorUser: AuthenticatedUser = {
	id: 2,
	email: 'sub@hg5.local',
	fullName: 'Subdirector',
	position: null,
	roleId: 2,
	roleSlug: 'subdirector',
	roleName: 'Subdirector',
	hospitalId: 5,
	hospitalCode: 'HG5',
	hospitalName: 'HG 5',
	permissions: ['messages:send']
};

describe('Mensajería y permisos de grupo', () => {
	it('solo permite crear grupos institucionales a usuarios con permiso', () => {
		expect(canCreateGroupConversation(adminUser)).toBe(true);
		expect(canCreateGroupConversation(subdirectorUser)).toBe(false);
	});

	it('valida creación de conversaciones y envío de mensajes', () => {
		expect(
			createConversationSchema.safeParse({
				type: 'direct',
				recipientIds: [2],
				initialMessage: '¿Ya tienen el diagnóstico del tomógrafo?'
			}).success
		).toBe(true);

		expect(
			createConversationSchema.safeParse({
				type: 'direct',
				recipientIds: [],
				initialMessage: 'Hola'
			}).success
		).toBe(false);

		expect(sendMessageSchema.safeParse({ body: '   ' }).success).toBe(false);
		expect(sendMessageSchema.safeParse({ body: 'Confirmado, se envía hoy.' }).success).toBe(true);
	});
});
