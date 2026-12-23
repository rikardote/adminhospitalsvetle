import { z } from './zod-es';

export const RISK_LEVELS = ['bajo', 'medio', 'alto', 'critico'] as const;
export const INCIDENT_STATUS_LIST = [
	'nueva',
	'en_revision',
	'en_proceso',
	'en_espera_info',
	'en_espera_apoyo',
	'resuelta',
	'cerrada'
] as const;

export const RISK_LABELS: Record<(typeof RISK_LEVELS)[number], string> = {
	bajo: 'Bajo',
	medio: 'Medio',
	alto: 'Alto',
	critico: 'Crítico'
};

export const STATUS_LABELS: Record<(typeof INCIDENT_STATUS_LIST)[number], string> = {
	nueva: 'Nueva',
	en_revision: 'En revisión',
	en_proceso: 'En proceso',
	en_espera_info: 'En espera de información',
	en_espera_apoyo: 'En espera de apoyo/tercero',
	resuelta: 'Resuelta',
	cerrada: 'Cerrada'
};

export const createIncidentSchema = z.object({
	hospitalId: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).transform((v) =>
		v === '' || v === null ? null : v
	),
	categoryId: z.coerce.number().int().positive('Selecciona una categoría'),
	incidentTypeId: z.coerce.number().int().positive('Selecciona un tipo de incidencia'),
	title: z.string().trim().min(3, 'El tema o equipo es obligatorio').max(200),
	description: z.string().trim().min(5, 'Describe el problema o necesidad').max(5000),
	riskLevel: z.enum(RISK_LEVELS).default('medio'),
	operationalImpact: z.string().trim().max(2000).optional().or(z.literal('')),
	initialActions: z.string().trim().max(2000).optional().or(z.literal('')),
	requiresSupport: z.boolean().default(false)
});

export const addIncidentUpdateSchema = z.object({
	updateText: z.string().trim().min(3, 'Describe el avance o acción realizada').max(5000),
	obstacles: z.string().trim().max(2000).optional().or(z.literal('')),
	supportRequested: z.string().trim().max(2000).optional().or(z.literal('')),
	responsibleAreaId: z
		.union([z.coerce.number().int().positive(), z.literal(''), z.null()])
		.transform((v) => (v === '' || v === null ? null : v)),
	commitmentDate: z.string().trim().optional().or(z.literal('')),
	newStatus: z.enum(INCIDENT_STATUS_LIST).optional()
});

export const closeIncidentSchema = z.object({
	resolutionSummary: z.string().trim().min(3, 'Describe la solución aplicada').max(5000),
	resolutionResult: z.string().trim().min(3, 'Describe el resultado obtenido').max(3000)
});

export const reopenIncidentSchema = z.object({
	reason: z.string().trim().min(3, 'Indica el motivo de la reapertura').max(2000)
});
