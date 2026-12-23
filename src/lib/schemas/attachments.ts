export const EVIDENCE_KIND_LIST = ['inicial', 'avance', 'diagnostico', 'cumplimiento', 'otro'] as const;

export const EVIDENCE_KIND_LABELS: Record<(typeof EVIDENCE_KIND_LIST)[number], string> = {
	inicial: 'Estado inicial',
	avance: 'Avance / trabajo realizado',
	diagnostico: 'Diagnóstico técnico / cotización',
	cumplimiento: 'Documento de cumplimiento',
	otro: 'Otro documento'
};
