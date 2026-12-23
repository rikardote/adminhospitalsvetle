import { z } from './zod-es';

const optionalPositiveInt = z.preprocess(
	(v) => (v === '' || v === null || v === undefined ? null : v),
	z.union([z.null(), z.coerce.number().int().positive()])
);

export const createConversationSchema = z.object({
	type: z.enum(['direct', 'group']),
	subject: z.string().trim().max(160).optional().or(z.literal('')),
	recipientIds: z.array(z.coerce.number().int().positive()).min(1, 'Selecciona al menos un destinatario'),
	initialMessage: z.string().trim().min(1, 'Escribe un mensaje inicial').max(4000),
	incidentId: optionalPositiveInt,
	commitmentId: optionalPositiveInt
});

export const sendMessageSchema = z.object({
	body: z.string().trim().min(1, 'El mensaje no puede estar vacío').max(4000)
});
