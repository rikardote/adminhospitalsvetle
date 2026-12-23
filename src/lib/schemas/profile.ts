import { z } from './zod-es';

export const updateProfileSchema = z.object({
	fullName: z.string().trim().min(3, 'El nombre completo es obligatorio').max(180),
	position: z.string().trim().max(150).optional().or(z.literal(''))
});

export const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, 'Ingresa tu contraseña actual'),
		newPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres').max(128),
		confirmPassword: z.string().min(1, 'Confirma la nueva contraseña')
	})
	.refine((d) => d.newPassword === d.confirmPassword, {
		message: 'La confirmación no coincide con la nueva contraseña',
		path: ['confirmPassword']
	});
