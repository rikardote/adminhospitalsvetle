import { error, fail, redirect } from '@sveltejs/kit';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	addIncidentUpdateSchema,
	closeIncidentSchema,
	reopenIncidentSchema
} from '#lib/schemas/incidents';
import { db } from '#lib/server/db';
import {
	categories,
	hospitals,
	incidents,
	incidentTypes,
	incidentUpdates,
	responsibleAreas,
	users
} from '#lib/server/db/schema';
import {
	assertHospitalAccess,
	hasPermission,
	isCentralAdmin,
	requirePermission
} from '#lib/server/auth/rbac';
import {
	canHospitalOrAdminCloseOrDelete,
	canReopenIncident,
	isValidIncidentTransition
} from '#lib/server/services/incidents';
import { listEntityAttachments, saveAttachment } from '#lib/server/services/attachments';
import { EVIDENCE_KIND_LIST } from '#lib/schemas/attachments';
import { recordAudit } from '#lib/server/services/audit';

async function loadActiveIncidentBySlug(slug: string) {
	const rows = await db
		.select({
			id: incidents.id,
			slug: incidents.slug,
			hospitalId: incidents.hospitalId,
			hospitalCode: hospitals.code,
			hospitalName: hospitals.name,
			categoryName: categories.name,
			typeName: incidentTypes.name,
			title: incidents.title,
			description: incidents.description,
			riskLevel: incidents.riskLevel,
			operationalImpact: incidents.operationalImpact,
			initialActions: incidents.initialActions,
			requiresSupport: incidents.requiresSupport,
			status: incidents.status,
			reviewedByAdminAt: incidents.reviewedByAdminAt,
			reviewedByAdminId: incidents.reviewedByAdminId,
			resolutionSummary: incidents.resolutionSummary,
			resolutionResult: incidents.resolutionResult,
			resolvedAt: incidents.resolvedAt,
			closedAt: incidents.closedAt,
			deletedAt: incidents.deletedAt,
			createdAt: incidents.createdAt,
			creatorName: users.fullName
		})
		.from(incidents)
		.innerJoin(hospitals, eq(incidents.hospitalId, hospitals.id))
		.innerJoin(categories, eq(incidents.categoryId, categories.id))
		.innerJoin(incidentTypes, eq(incidents.incidentTypeId, incidentTypes.id))
		.innerJoin(users, eq(incidents.createdBy, users.id))
		.where(and(eq(incidents.slug, slug), isNull(incidents.deletedAt)))
		.limit(1);

	return rows[0] ?? null;
}

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = requirePermission(locals, 'incidents:read');
	const slug = params.slug?.trim();
	if (!slug) {
		error(404, 'Incidencia no encontrada.');
	}

	const incident = await loadActiveIncidentBySlug(slug);
	if (!incident) {
		error(404, 'Incidencia no encontrada.');
	}
	const id = incident.id;

	assertHospitalAccess(user, incident.hospitalId);

	const [updates, areas, evidenceList] = await Promise.all([
		db
			.select({
				id: incidentUpdates.id,
				updateText: incidentUpdates.updateText,
				obstacles: incidentUpdates.obstacles,
				supportRequested: incidentUpdates.supportRequested,
				commitmentDate: incidentUpdates.commitmentDate,
				previousStatus: incidentUpdates.previousStatus,
				newStatus: incidentUpdates.newStatus,
				createdAt: incidentUpdates.createdAt,
				authorName: users.fullName,
				areaName: responsibleAreas.name
			})
			.from(incidentUpdates)
			.innerJoin(users, eq(incidentUpdates.createdBy, users.id))
			.leftJoin(responsibleAreas, eq(incidentUpdates.responsibleAreaId, responsibleAreas.id))
			.where(eq(incidentUpdates.incidentId, id))
			.orderBy(asc(incidentUpdates.createdAt)),
		db
			.select()
			.from(responsibleAreas)
			.where(eq(responsibleAreas.isActive, true))
			.orderBy(asc(responsibleAreas.name)),
		listEntityAttachments('incident', id)
	]);

	const closeDeletePolicy = canHospitalOrAdminCloseOrDelete(user, incident);
	const reopenPolicy = canReopenIncident(user, incident);

	return {
		incident,
		updates,
		areas,
		attachments: evidenceList,
		isCentral: isCentralAdmin(user),
		canUpdate: hasPermission(user, 'incidents:update') && incident.status !== 'cerrada',
		canCloseOrDelete: closeDeletePolicy.allowed,
		closeOrDeleteReason: closeDeletePolicy.reason ?? null,
		canReopen: reopenPolicy.allowed
	};
};

export const actions: Actions = {
	addUpdate: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:update');
		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		assertHospitalAccess(actor, incident.hospitalId);

		if (incident.status === 'cerrada') {
			return fail(400, { error: 'La incidencia está cerrada; debe reabrirse antes de agregar avances.' });
		}

		const formData = await request.formData();
		const parsed = addIncidentUpdateSchema.safeParse({
			updateText: formData.get('updateText'),
			obstacles: formData.get('obstacles'),
			supportRequested: formData.get('supportRequested'),
			responsibleAreaId: formData.get('responsibleAreaId'),
			commitmentDate: formData.get('commitmentDate'),
			newStatus: formData.get('newStatus') || undefined
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const nextStatus = parsed.data.newStatus ?? incident.status;
		if (!isValidIncidentTransition(incident.status, nextStatus)) {
			return fail(400, { error: 'Transición de estado no permitida.' });
		}

		if (nextStatus === 'cerrada') {
			const policy = canHospitalOrAdminCloseOrDelete(actor, incident);
			if (!policy.allowed) {
				return fail(403, { error: policy.reason ?? 'No puedes cerrar esta incidencia.' });
			}
		}

		const central = isCentralAdmin(actor);
		const commitmentDateVal = parsed.data.commitmentDate
			? new Date(parsed.data.commitmentDate)
			: null;

		db.transaction((tx) => {
			tx.insert(incidentUpdates)
				.values({
					incidentId: id,
					updateText: parsed.data.updateText,
					obstacles: parsed.data.obstacles || null,
					supportRequested: parsed.data.supportRequested || null,
					responsibleAreaId: parsed.data.responsibleAreaId,
					commitmentDate: commitmentDateVal,
					previousStatus: incident.status,
					newStatus: nextStatus,
					createdBy: actor.id
				})
				.run();

			const patch: Partial<typeof incidents.$inferInsert> = {
				status: nextStatus
			};
			if (central && incident.reviewedByAdminAt === null) {
				patch.reviewedByAdminAt = new Date();
				patch.reviewedByAdminId = actor.id;
			}
			if (nextStatus === 'cerrada') {
				patch.closedBy = actor.id;
				patch.closedAt = new Date();
			}

			tx.update(incidents).set(patch).where(eq(incidents.id, id)).run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: incident.hospitalId,
					action: 'incident.updated',
					entityType: 'incident',
					entityId: id,
					metadata: { previousStatus: incident.status, newStatus: nextStatus },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Seguimiento registrado.' };
	},

	markReviewed: async ({ locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:read');
		if (!isCentralAdmin(actor)) {
			error(403, 'Solo administración central puede marcar incidencias como revisadas.');
		}

		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		if (incident.reviewedByAdminAt !== null) {
			return { success: 'La incidencia ya estaba marcada como revisada.' };
		}

		const nextStatus = incident.status === 'nueva' ? 'en_revision' : incident.status;

		db.transaction((tx) => {
			tx.update(incidents)
				.set({
					reviewedByAdminAt: new Date(),
					reviewedByAdminId: actor.id,
					status: nextStatus
				})
				.where(eq(incidents.id, id))
				.run();

			tx.insert(incidentUpdates)
				.values({
					incidentId: id,
					updateText: 'Incidencia revisada por administración central.',
					previousStatus: incident.status,
					newStatus: nextStatus,
					createdBy: actor.id
				})
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: incident.hospitalId,
					action: 'incident.reviewed',
					entityType: 'incident',
					entityId: id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Incidencia marcada como revisada.' };
	},

	close: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:update');
		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		const policy = canHospitalOrAdminCloseOrDelete(actor, incident);
		if (!policy.allowed) {
			return fail(403, { error: policy.reason ?? 'No puedes cerrar esta incidencia.' });
		}

		const formData = await request.formData();
		const parsed = closeIncidentSchema.safeParse({
			resolutionSummary: formData.get('resolutionSummary'),
			resolutionResult: formData.get('resolutionResult')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos de cierre inválidos.' });
		}

		const now = new Date();
		db.transaction((tx) => {
			tx.update(incidents)
				.set({
					status: 'cerrada',
					resolutionSummary: parsed.data.resolutionSummary,
					resolutionResult: parsed.data.resolutionResult,
					resolvedAt: now,
					closedBy: actor.id,
					closedAt: now
				})
				.where(eq(incidents.id, id))
				.run();

			tx.insert(incidentUpdates)
				.values({
					incidentId: id,
					updateText: `Cierre de incidencia: ${parsed.data.resolutionSummary}`,
					previousStatus: incident.status,
					newStatus: 'cerrada',
					createdBy: actor.id
				})
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: incident.hospitalId,
					action: 'incident.closed',
					entityType: 'incident',
					entityId: id,
					metadata: { resolutionResult: parsed.data.resolutionResult },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Incidencia cerrada correctamente.' };
	},

	reopen: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:update');
		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		const policy = canReopenIncident(actor, incident);
		if (!policy.allowed) {
			return fail(403, { error: policy.reason ?? 'No puedes reabrir esta incidencia.' });
		}

		const formData = await request.formData();
		const parsed = reopenIncidentSchema.safeParse({ reason: formData.get('reason') });
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Motivo obligatorio.' });
		}

		db.transaction((tx) => {
			tx.update(incidents)
				.set({ status: 'en_proceso', closedAt: null, closedBy: null })
				.where(eq(incidents.id, id))
				.run();

			tx.insert(incidentUpdates)
				.values({
					incidentId: id,
					updateText: `Reapertura de incidencia: ${parsed.data.reason}`,
					previousStatus: incident.status,
					newStatus: 'en_proceso',
					createdBy: actor.id
				})
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: incident.hospitalId,
					action: 'incident.reopened',
					entityType: 'incident',
					entityId: id,
					metadata: { reason: parsed.data.reason },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Incidencia reabierta.' };
	},

	softDelete: async ({ locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:update');
		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		const policy = canHospitalOrAdminCloseOrDelete(actor, incident);
		if (!policy.allowed) {
			return fail(403, { error: policy.reason ?? 'No puedes eliminar esta incidencia.' });
		}

		db.transaction((tx) => {
			tx.update(incidents)
				.set({ deletedAt: new Date(), deletedBy: actor.id })
				.where(eq(incidents.id, id))
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: incident.hospitalId,
					action: 'incident.deleted',
					entityType: 'incident',
					entityId: id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		redirect(303, '/incidencias');
	},

	uploadEvidence: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:update');
		const incident = await loadActiveIncidentBySlug(params.slug);
		if (!incident) error(404, 'Incidencia no encontrada.');
		const id = incident.id;

		assertHospitalAccess(actor, incident.hospitalId);

		const formData = await request.formData();
		const file = formData.get('file');
		if (!(file instanceof File)) {
			return fail(400, { error: 'Selecciona un archivo válido.' });
		}

		const kindRaw = String(formData.get('evidenceKind') ?? 'otro');
		const evidenceKind = (EVIDENCE_KIND_LIST as readonly string[]).includes(kindRaw)
			? (kindRaw as (typeof EVIDENCE_KIND_LIST)[number])
			: 'otro';

		const saved = await saveAttachment({
			actor,
			file,
			entityType: 'incident',
			entityId: id,
			hospitalId: incident.hospitalId,
			evidenceKind,
			description: String(formData.get('description') ?? ''),
			ipAddress: getClientAddress()
		});

		if (!saved.ok) {
			return fail(400, { error: saved.error });
		}
		return { success: 'Evidencia adjuntada de forma privada.' };
	}
};
