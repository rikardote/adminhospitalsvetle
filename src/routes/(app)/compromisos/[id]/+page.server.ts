import { error, fail } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	addCommitmentUpdateSchema,
	completeCommitmentSchema,
	parseDdMmYyyy
} from '#lib/schemas/commitments';
import { db } from '#lib/server/db';
import {
	commitments,
	commitmentUpdates,
	hospitals,
	incidents,
	responsibleAreas,
	users
} from '#lib/server/db/schema';
import { isCentralAdmin, requirePermission } from '#lib/server/auth/rbac';
import {
	canAccessCommitment,
	canUpdateCommitment,
	isCommitmentDueSoon,
	isCommitmentOverdue
} from '#lib/server/services/commitments';
import { listEntityAttachments, saveAttachment } from '#lib/server/services/attachments';
import { EVIDENCE_KIND_LIST } from '#lib/schemas/attachments';
import { recordAudit } from '#lib/server/services/audit';

async function loadCommitment(id: number) {
	const rows = await db
		.select({
			id: commitments.id,
			incidentId: commitments.incidentId,
			incidentSlug: incidents.slug,
			incidentTitle: incidents.title,
			hospitalId: commitments.hospitalId,
			hospitalCode: hospitals.code,
			hospitalName: hospitals.name,
			direction: commitments.direction,
			description: commitments.description,
			expectedDeliverable: commitments.expectedDeliverable,
			assignedUserId: commitments.assignedUserId,
			assignedUserName: users.fullName,
			responsibleAreaId: commitments.responsibleAreaId,
			areaName: responsibleAreas.name,
			dueDate: commitments.dueDate,
			status: commitments.status,
			completedAt: commitments.completedAt,
			completionNotes: commitments.completionNotes,
			validatedByAdminAt: commitments.validatedByAdminAt,
			createdAt: commitments.createdAt
		})
		.from(commitments)
		.leftJoin(hospitals, eq(commitments.hospitalId, hospitals.id))
		.leftJoin(incidents, eq(commitments.incidentId, incidents.id))
		.leftJoin(users, eq(commitments.assignedUserId, users.id))
		.leftJoin(responsibleAreas, eq(commitments.responsibleAreaId, responsibleAreas.id))
		.where(eq(commitments.id, id))
		.limit(1);

	return rows[0] ?? null;
}

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = requirePermission(locals, 'commitments:read');
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) error(404, 'Compromiso no encontrado.');

	const commitment = await loadCommitment(id);
	if (!commitment) error(404, 'Compromiso no encontrado.');

	if (!canAccessCommitment(user, commitment)) {
		error(403, 'No tienes acceso a este compromiso.');
	}

	const [updates, activeUsers, evidenceList] = await Promise.all([
		db
			.select({
				id: commitmentUpdates.id,
				comment: commitmentUpdates.comment,
				obstacles: commitmentUpdates.obstacles,
				previousDueDate: commitmentUpdates.previousDueDate,
				newDueDate: commitmentUpdates.newDueDate,
				previousStatus: commitmentUpdates.previousStatus,
				newStatus: commitmentUpdates.newStatus,
				createdAt: commitmentUpdates.createdAt,
				authorName: users.fullName
			})
			.from(commitmentUpdates)
			.innerJoin(users, eq(commitmentUpdates.createdBy, users.id))
			.where(eq(commitmentUpdates.commitmentId, id))
			.orderBy(asc(commitmentUpdates.createdAt)),
		db
			.select({ id: users.id, fullName: users.fullName })
			.from(users)
			.where(eq(users.isActive, true))
			.orderBy(asc(users.fullName)),
		listEntityAttachments('commitment', id)
	]);

	return {
		commitment: {
			...commitment,
			isOverdue: isCommitmentOverdue(commitment),
			isDueSoon: isCommitmentDueSoon(commitment)
		},
		updates,
		users: activeUsers,
		attachments: evidenceList,
		isCentral: isCentralAdmin(user),
		canUpdate: canUpdateCommitment(user, commitment)
	};
};

export const actions: Actions = {
	addUpdate: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'commitments:read');
		const id = Number(params.id);
		const commitment = await loadCommitment(id);
		if (!commitment) error(404, 'Compromiso no encontrado.');

		if (!canUpdateCommitment(actor, commitment)) {
			error(403, 'No tienes permiso para actualizar este compromiso.');
		}

		const formData = await request.formData();
		const parsed = addCommitmentUpdateSchema.safeParse({
			comment: formData.get('comment'),
			obstacles: formData.get('obstacles'),
			newDueDate: formData.get('newDueDate'),
			newAssignedUserId: formData.get('newAssignedUserId'),
			newStatus: formData.get('newStatus') || undefined
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const nextDueDate = parsed.data.newDueDate
			? parseDdMmYyyy(parsed.data.newDueDate)
			: commitment.dueDate;
		if (!nextDueDate) {
			return fail(400, { error: 'Fecha límite inválida. Usa dd/mm/aaaa.' });
		}

		const nextAssignedUserId =
			parsed.data.newAssignedUserId !== null
				? parsed.data.newAssignedUserId
				: commitment.assignedUserId;
		const nextStatus = parsed.data.newStatus ?? commitment.status;

		const dueDateChanged = nextDueDate.getTime() !== commitment.dueDate.getTime();
		const assigneeChanged = nextAssignedUserId !== commitment.assignedUserId;

		db.transaction((tx) => {
			tx.insert(commitmentUpdates)
				.values({
					commitmentId: id,
					comment: parsed.data.comment,
					obstacles: parsed.data.obstacles || null,
					previousDueDate: dueDateChanged ? commitment.dueDate : null,
					newDueDate: dueDateChanged ? nextDueDate : null,
					previousAssignedUserId: assigneeChanged ? commitment.assignedUserId : null,
					newAssignedUserId: assigneeChanged ? nextAssignedUserId : null,
					previousStatus: commitment.status,
					newStatus: nextStatus,
					createdBy: actor.id
				})
				.run();

			tx.update(commitments)
				.set({
					dueDate: nextDueDate,
					assignedUserId: nextAssignedUserId,
					status: nextStatus
				})
				.where(eq(commitments.id, id))
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: commitment.hospitalId,
					action: 'commitment.updated',
					entityType: 'commitment',
					entityId: id,
					metadata: {
						dueDateChanged,
						assigneeChanged,
						previousStatus: commitment.status,
						newStatus: nextStatus
					},
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Avance registrado.' };
	},

	complete: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'commitments:read');
		const id = Number(params.id);
		const commitment = await loadCommitment(id);
		if (!commitment) error(404, 'Compromiso no encontrado.');

		if (!canUpdateCommitment(actor, commitment)) {
			error(403, 'No tienes permiso para documentar este compromiso.');
		}

		const formData = await request.formData();
		const parsed = completeCommitmentSchema.safeParse({
			completionNotes: formData.get('completionNotes')
		});
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Notas obligatorias.' });
		}

		const now = new Date();
		db.transaction((tx) => {
			tx.update(commitments)
				.set({
					status: 'cumplido',
					completedAt: now,
					completionNotes: parsed.data.completionNotes
				})
				.where(eq(commitments.id, id))
				.run();

			tx.insert(commitmentUpdates)
				.values({
					commitmentId: id,
					comment: `Cumplimiento documentado: ${parsed.data.completionNotes}`,
					previousStatus: commitment.status,
					newStatus: 'cumplido',
					createdBy: actor.id
				})
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: commitment.hospitalId,
					action: 'commitment.completed',
					entityType: 'commitment',
					entityId: id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Cumplimiento registrado.' };
	},

	validate: async ({ locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'commitments:read');
		if (!isCentralAdmin(actor)) {
			error(403, 'Solo administración central puede validar el cumplimiento.');
		}

		const id = Number(params.id);
		const commitment = await loadCommitment(id);
		if (!commitment) error(404, 'Compromiso no encontrado.');

		db.transaction((tx) => {
			tx.update(commitments)
				.set({ validatedByAdminAt: new Date(), validatedByAdminId: actor.id })
				.where(eq(commitments.id, id))
				.run();

			tx.insert(commitmentUpdates)
				.values({
					commitmentId: id,
					comment: 'Cumplimiento validado por administración central.',
					previousStatus: commitment.status,
					newStatus: commitment.status,
					createdBy: actor.id
				})
				.run();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: commitment.hospitalId,
					action: 'commitment.validated',
					entityType: 'commitment',
					entityId: id,
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: 'Compromiso validado por administración central.' };
	},

	uploadEvidence: async ({ request, locals, params, getClientAddress }) => {
		const actor = requirePermission(locals, 'commitments:read');
		const id = Number(params.id);
		const commitment = await loadCommitment(id);
		if (!commitment) error(404, 'Compromiso no encontrado.');

		if (!canUpdateCommitment(actor, commitment)) {
			error(403, 'No tienes permiso para adjuntar evidencias en este compromiso.');
		}

		const formData = await request.formData();
		const file = formData.get('file');
		if (!(file instanceof File)) {
			return fail(400, { error: 'Selecciona un archivo válido.' });
		}

		const kindRaw = String(formData.get('evidenceKind') ?? 'cumplimiento');
		const evidenceKind = (EVIDENCE_KIND_LIST as readonly string[]).includes(kindRaw)
			? (kindRaw as (typeof EVIDENCE_KIND_LIST)[number])
			: 'cumplimiento';

		const saved = await saveAttachment({
			actor,
			file,
			entityType: 'commitment',
			entityId: id,
			hospitalId: commitment.hospitalId,
			evidenceKind,
			description: String(formData.get('description') ?? ''),
			ipAddress: getClientAddress()
		});

		if (!saved.ok) {
			return fail(400, { error: saved.error });
		}
		return { success: 'Evidencia adjuntada (el compromiso no se marca cumplido automáticamente).' };
	}
};
