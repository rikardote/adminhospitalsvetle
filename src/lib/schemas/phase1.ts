import { z } from './zod-es';

export const loginSchema = z.object({
	email: z.string().trim().email('Correo electrónico inválido').max(190),
	password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres').max(128)
});

export const hospitalSchema = z.object({
	code: z
		.string()
		.trim()
		.min(2, 'La clave debe tener al menos 2 caracteres')
		.max(32)
		.regex(/^[A-Z0-9_-]+$/i, 'Solo letras, números, guion y guion bajo')
		.transform((v) => v.toUpperCase()),
	name: z.string().trim().min(3, 'El nombre oficial es obligatorio').max(200),
	location: z.string().trim().max(255).optional().or(z.literal('')),
	contactInfo: z.string().trim().max(255).optional().or(z.literal(''))
});

export const createUserSchema = z.object({
	email: z.string().trim().email('Correo inválido').max(190),
	password: z.string().min(8, 'Mínimo 8 caracteres').max(128),
	fullName: z.string().trim().min(3, 'Nombre completo obligatorio').max(180),
	position: z.string().trim().max(150).optional().or(z.literal('')),
	roleId: z.coerce.number().int().positive('Rol obligatorio'),
	hospitalId: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).transform((v) =>
		v === '' || v === null ? null : v
	)
});

export const updateUserAssignmentSchema = z.object({
	userId: z.coerce.number().int().positive(),
	roleId: z.coerce.number().int().positive(),
	hospitalId: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).transform((v) =>
		v === '' || v === null ? null : v
	),
	isActive: z.boolean()
});

export const catalogItemSchema = z.object({
	name: z.string().trim().min(2, 'El nombre es obligatorio').max(150),
	description: z.string().trim().max(255).optional().or(z.literal('')),
	sortOrder: z.coerce.number().int().min(0).max(9999).default(0)
});
