import { z } from './zod-es';

export const COMMITMENT_DIRECTION_LIST = ['ascendente', 'descendente', 'interno'] as const;
export const COMMITMENT_STATUS_LIST = [
	'pendiente',
	'en_proceso',
	'en_espera',
	'cumplido',
	'cancelado'
] as const;

export const DIRECTION_LABELS: Record<(typeof COMMITMENT_DIRECTION_LIST)[number], string> = {
	ascendente: 'Ascendente (Hospital → Central)',
	descendente: 'Descendente (Central → Hospital)',
	interno: 'Interno / Administrativo'
};

export const COMMITMENT_STATUS_LABELS: Record<(typeof COMMITMENT_STATUS_LIST)[number], string> = {
	pendiente: 'Pendiente',
	en_proceso: 'En proceso',
	en_espera: 'En espera',
	cumplido: 'Cumplido',
	cancelado: 'Cancelado'
};

const optionalPositiveInt = z.preprocess(
	(v) => (v === '' || v === null || v === undefined ? null : v),
	z.union([z.null(), z.coerce.number().int().positive()])
);

export function parseDdMmYyyy(value: string): Date | null {
	const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
	if (!match) return null;
	const day = Number(match[1]);
	const month = Number(match[2]);
	const year = Number(match[3]);
	if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) {
		return null;
	}
	const date = new Date(year, month - 1, day, 23, 59, 59);
	if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
		return null;
	}
	return date;
}

const ddMmYyyyRequired = z
	.string()
	.trim()
	.refine((v) => parseDdMmYyyy(v) !== null, 'Usa el formato dd/mm/aaaa (fecha válida)');

const ddMmYyyyOptional = z
	.string()
	.trim()
	.refine((v) => v === '' || parseDdMmYyyy(v) !== null, 'Usa el formato dd/mm/aaaa (fecha válida)');

export const createCommitmentSchema = z
	.object({
		incidentId: optionalPositiveInt,
		hospitalId: optionalPositiveInt,
		direction: z.enum(COMMITMENT_DIRECTION_LIST),
		description: z.string().trim().min(5, 'Describe la acción comprometida').max(4000),
		expectedDeliverable: z.string().trim().min(3, 'Indica el resultado o entregable esperado').max(2000),
		assignedUserId: optionalPositiveInt,
		responsibleAreaId: optionalPositiveInt,
		dueDate: ddMmYyyyRequired
	})
	.refine((d) => d.assignedUserId !== null || d.responsibleAreaId !== null, {
		message: 'Asigna al menos un usuario responsable o un área responsable',
		path: ['responsibleAreaId']
	});

export const addCommitmentUpdateSchema = z.object({
	comment: z.string().trim().min(3, 'Agrega un comentario o avance').max(4000),
	obstacles: z.string().trim().max(2000).optional().or(z.literal('')),
	newDueDate: ddMmYyyyOptional.optional().or(z.literal('')),
	newAssignedUserId: optionalPositiveInt,
	newStatus: z.enum(COMMITMENT_STATUS_LIST).optional()
});

export const completeCommitmentSchema = z.object({
	completionNotes: z.string().trim().min(3, 'Documenta el cumplimiento').max(4000)
});
