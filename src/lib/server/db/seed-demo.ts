import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import { generateIncidentSlug } from '../services/incidents';
import * as schema from './schema';

const DATABASE_URL = process.env.DATABASE_URL ?? './local.db';
const sqlite = new Database(DATABASE_URL);
sqlite.pragma('foreign_keys = ON');
const db = drizzle(sqlite, { schema });

const TOPICS = [
	'Tomógrafo de 64 cortes con falla en fuente de poder',
	'Fuga en línea hidráulica de cuarto de máquinas',
	'Desabasto parcial de solución salina 0.9%',
	'Aire acondicionado de quirófano 2 sin enfriar',
	'Planta de emergencia requiere mantenimiento preventivo',
	'Autoclave de CEYE con alarma de presión',
	'Falta de cobertura de enfermería en turno nocturno',
	'Subestación eléctrica con variación de voltaje',
	'Elevador de camillas fuera de servicio',
	'Equipo de rayos X portátil con batería agotada',
	'Contrato de recolección de RPBI próximo a vencer',
	'Desabasto de reactivos para química sanguínea',
	'Bomba de vacío de gases medicinales con ruido anómalo',
	'Impermeabilización pendiente en techo de urgencias',
	'Monitor multiparámetros de UCI requiere sensor SpO2',
	'Red de oxígeno medicinal con baja presión en piso 3',
	'Caldera principal con falla en quemador',
	'Falta de insumos de curación en urgencias',
	'Sistema de respaldo UPS de laboratorio dañado',
	'Servicio subrogado de hemodiálisis con retraso',
	'Refrigerador de banco de sangre fuera de rango',
	'Ventilador mecánico en revisión por biomédica',
	'Iluminación deficiente en rampa de ambulancias',
	'Falta de papelería y formatos de archivo clínico',
	'Compresor de aire grado médico en mantenimiento'
];

function daysAgo(days: number): Date {
	return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
	return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
	console.log('Generando 75 registros de prueba (25 por hospital)...');

	const hospitalRows = await db.select().from(schema.hospitals);
	const categoryRows = await db.select().from(schema.categories);
	const typeRows = await db.select().from(schema.incidentTypes);
	const areaRows = await db.select().from(schema.responsibleAreas);
	const userRows = await db.select().from(schema.users);

	const adminUser = userRows.find((u) => u.hospitalId === null) ?? userRows[0];
	if (!adminUser || hospitalRows.length < 3 || categoryRows.length === 0 || typeRows.length === 0) {
		throw new Error('Ejecuta primero `npm run db:seed` para tener hospitales, catálogos y usuarios base.');
	}

	const hg5 = hospitalRows.find((h) => h.code === 'HG5') ?? hospitalRows[0];
	const fray = hospitalRows.find((h) => h.code === 'FRAY') ?? hospitalRows[1];
	const chensenada = hospitalRows.find((h) => h.code === 'CHENSENADA') ?? hospitalRows[2];

	const hospitalConfigs = [
		{
			hospital: hg5,
			profile: 'rojo' as const,
			risks: ['critico', 'critico', 'alto', 'alto', 'medio', 'bajo'] as const,
			statuses: ['nueva', 'en_revision', 'en_proceso', 'en_espera_apoyo', 'resuelta', 'cerrada'] as const
		},
		{
			hospital: fray,
			profile: 'amarillo' as const,
			risks: ['alto', 'alto', 'medio', 'medio', 'bajo'] as const,
			statuses: ['nueva', 'en_revision', 'en_proceso', 'en_espera_info', 'resuelta', 'cerrada'] as const
		},
		{
			hospital: chensenada,
			profile: 'verde' as const,
			risks: ['medio', 'bajo', 'bajo', 'medio'] as const,
			statuses: ['en_proceso', 'resuelta', 'cerrada', 'cerrada'] as const
		}
	];

	const subHg5 = userRows.find((u) => u.hospitalId === hg5.id) ?? adminUser;
	let createdIncidents = 0;
	let createdCommitments = 0;

	db.transaction((tx) => {
		for (const cfg of hospitalConfigs) {
			const creator = cfg.hospital.id === hg5.id ? subHg5 : adminUser;

			for (let i = 0; i < 25; i++) {
				const topic = TOPICS[i % TOPICS.length];
				const category = categoryRows[i % categoryRows.length];
				const incType = typeRows[i % typeRows.length];
				const area = areaRows[i % areaRows.length];

				const status = cfg.statuses[i % cfg.statuses.length];
				const isClosed = status === 'resuelta' || status === 'cerrada';
				// Para verde, las activas son recientes (< 3 días) y sin riesgo alto/crítico
				const riskLevel = cfg.risks[i % cfg.risks.length];
				const createdDate = daysAgo(cfg.profile === 'verde' ? (i % 3) + 1 : (i % 14) + 1);
				const updatedDate = daysAgo(cfg.profile === 'verde' ? i % 2 : i % 5);

				const reviewed = status !== 'nueva' && i % 3 !== 0;

				const inc = tx
					.insert(schema.incidents)
					.values({
						slug: generateIncidentSlug(cfg.hospital.code, `${topic} ${i + 1}`),
						hospitalId: cfg.hospital.id,
						categoryId: category.id,
						incidentTypeId: incType.id,
						title: `${topic} (${cfg.hospital.code} #${i + 1})`,
						description: `Situación operativa reportada en ${cfg.hospital.name} correspondiente al rubro de ${category.name}. Requiere seguimiento institucional.`,
						riskLevel,
						operationalImpact:
							riskLevel === 'critico' || riskLevel === 'alto'
								? 'Afectación directa a continuidad operativa del servicio.'
								: 'Impacto moderado controlado con medidas alternas.',
						initialActions: 'Se notificó al área técnica y se levantó bitácora de turno.',
						requiresSupport: i % 3 === 0 && !isClosed,
						status,
						reviewedByAdminAt: reviewed ? updatedDate : null,
						reviewedByAdminId: reviewed ? adminUser.id : null,
						resolutionSummary: isClosed ? 'Atendido y verificado por mantenimiento/área.' : null,
						resolutionResult: isClosed ? 'Servicio restablecido al 100%.' : null,
						resolvedAt: isClosed ? updatedDate : null,
						closedBy: isClosed ? adminUser.id : null,
						closedAt: isClosed ? updatedDate : null,
						createdBy: creator.id,
						createdAt: createdDate,
						updatedAt: updatedDate
					})
					.returning({ id: schema.incidents.id })
					.get();

				createdIncidents++;

				// Agregar 1 o 2 actualizaciones cronológicas
				tx.insert(schema.incidentUpdates)
					.values({
						incidentId: inc.id,
						updateText: 'Diagnóstico inicial documentado por el área operativa.',
						obstacles: i % 4 === 0 ? 'En espera de cotización de refacción.' : null,
						supportRequested: i % 3 === 0 ? 'Gestión presupuestal central.' : null,
						responsibleAreaId: area?.id ?? null,
						previousStatus: 'nueva',
						newStatus: status === 'nueva' ? 'nueva' : 'en_proceso',
						createdBy: creator.id,
						createdAt: updatedDate
					})
					.run();

				if (i % 2 === 0) {
					tx.insert(schema.incidentUpdates)
						.values({
							incidentId: inc.id,
							updateText: 'Seguimiento de verificación y avance con proveedor/área.',
							responsibleAreaId: area?.id ?? null,
							previousStatus: 'en_proceso',
							newStatus: status,
							createdBy: adminUser.id,
							createdAt: new Date()
						})
						.run();
				}

				// Crear compromisos asociados en algunas incidencias para diferenciar semáforos
				if (i < 6) {
					let dueDate = daysFromNow(10);
					let compStatus: (typeof schema.COMMITMENT_STATUSES)[number] = 'en_proceso';

					if (cfg.profile === 'rojo' && i < 2) {
						dueDate = daysAgo(3 + i); // Vencido -> Rojo
						compStatus = 'pendiente';
					} else if (cfg.profile === 'amarillo' && i < 2) {
						dueDate = daysFromNow(2); // Próximo a vencer -> Amarillo
						compStatus = 'en_proceso';
					} else if (i >= 4) {
						dueDate = daysAgo(1);
						compStatus = 'cumplido';
					}

					const comp = tx
						.insert(schema.commitments)
						.values({
							incidentId: inc.id,
							hospitalId: cfg.hospital.id,
							direction: i % 2 === 0 ? 'descendente' : 'ascendente',
							description: `Acción comprometida para ${topic} (${cfg.hospital.code})`,
							expectedDeliverable: 'Evidencia técnica o dictamen de solución',
							assignedUserId: creator.id,
							responsibleAreaId: area?.id ?? null,
							dueDate,
							status: compStatus,
							completedAt: compStatus === 'cumplido' ? new Date() : null,
							completionNotes: compStatus === 'cumplido' ? 'Entregable validado.' : null,
							createdBy: adminUser.id,
							assignedBy: adminUser.id
						})
						.returning({ id: schema.commitments.id })
						.get();

					createdCommitments++;

					tx.insert(schema.commitmentUpdates)
						.values({
							commitmentId: comp.id,
							comment: 'Compromiso asignado y en seguimiento.',
							previousStatus: 'pendiente',
							newStatus: compStatus,
							createdBy: adminUser.id
						})
						.run();
				}
			}
		}

		// Crear una conversación de ejemplo y notificación
		const conv = tx
			.insert(schema.conversations)
			.values({
				type: 'group',
				subject: 'Seguimiento semanal red hospitalaria',
				createdBy: adminUser.id
			})
			.returning({ id: schema.conversations.id })
			.get();

		const participants = [adminUser.id, ...(subHg5.id !== adminUser.id ? [subHg5.id] : [])];
		tx.insert(schema.conversationParticipants)
			.values(
				participants.map((uid) => ({
					conversationId: conv.id,
					userId: uid,
					participantRole: uid === adminUser.id ? ('owner' as const) : ('member' as const)
				}))
			)
			.run();

		tx.insert(schema.messages)
			.values({
				conversationId: conv.id,
				senderId: adminUser.id,
				body: 'Bienvenidos al tablero institucional. Por favor mantengan actualizadas las incidencias críticas y compromisos próximos a vencer.'
			})
			.run();

		if (subHg5.id !== adminUser.id) {
			tx.insert(schema.notifications)
				.values({
					userId: subHg5.id,
					eventType: 'message.group',
					title: 'Nuevo comunicado de Administración Central',
					body: 'Revisa los compromisos asignados a HG 5 en el panel operativo.',
					linkUrl: `/mensajes/${conv.id}`,
					entityType: 'conversation',
					entityId: conv.id
				})
				.run();
		}
	});

	console.log(`Listo: ${createdIncidents} incidencias (25 por hospital) y ${createdCommitments} compromisos creados.`);
	sqlite.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
