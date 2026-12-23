import { fail, redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, isNull, lt, ne, or, type SQL } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	COMMITMENT_DIRECTION_LIST,
	COMMITMENT_STATUS_LIST,
	createCommitmentSchema,
	parseDdMmYyyy
} from '#lib/schemas/commitments';
import { db } from '#lib/server/db';
import {
	commitments,
	hospitals,
	incidents,
	responsibleAreas,
	users
} from '#lib/server/db/schema';
import {
	assertHospitalAccess,
	hasPermission,
	isCentralAdmin,
	requirePermission,
	resolveScopedHospitalId
} from '#lib/server/auth/rbac';
import {
	canCreateCommitment,
	isCommitmentDueSoon,
	isCommitmentOverdue
} from '#lib/server/services/commitments';
import { recordAudit } from '#lib/server/services/audit';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requirePermission(locals, 'commitments:read');
	const central = isCentralAdmin(user);

	const direction = url.searchParams.get('direction');
	const statusFilter = url.searchParams.get('status');
	const areaId = url.searchParams.get('areaId') ? Number(url.searchParams.get('areaId')) : null;
	const requestedHospitalId = url.searchParams.get('hospitalId')
		? Number(url.searchParams.get('hospitalId'))
		: null;
	const prefillIncidentId = url.searchParams.get('incidentId')
		? Number(url.searchParams.get('incidentId'))
		: null;

	const conditions: SQL[] = [];

	if (central) {
		if (requestedHospitalId && Number.isInteger(requestedHospitalId)) {
			conditions.push(eq(commitments.hospitalId, requestedHospitalId));
		}
	} else {
		// Usuario hospitalario ve compromisos de su hospital o asignados directamente a él
		const scopeCond =
			user.hospitalId !== null
				? or(eq(commitments.hospitalId, user.hospitalId), eq(commitments.assignedUserId, user.id))
				: eq(commitments.assignedUserId, user.id);
		if (scopeCond) conditions.push(scopeCond);
	}

	if (direction && (COMMITMENT_DIRECTION_LIST as readonly string[]).includes(direction)) {
		conditions.push(
			eq(commitments.direction, direction as (typeof COMMITMENT_DIRECTION_LIST)[number])
		);
	}

	if (statusFilter === 'vencido') {
		conditions.push(
			lt(commitments.dueDate, new Date()),
			ne(commitments.status, 'cumplido'),
			ne(commitments.status, 'cancelado')
		);
	} else if (
		statusFilter &&
		(COMMITMENT_STATUS_LIST as readonly string[]).includes(statusFilter)
	) {
		conditions.push(
			eq(commitments.status, statusFilter as (typeof COMMITMENT_STATUS_LIST)[number])
		);
	}

	if (areaId && Number.isInteger(areaId)) {
		conditions.push(eq(commitments.responsibleAreaId, areaId));
	}

	const [rows, hospitalList, areaList, activeUsers, activeIncidents] = await Promise.all([
		db
			.select({
				id: commitments.id,
				incidentId: commitments.incidentId,
				hospitalId: commitments.hospitalId,
				hospitalCode: hospitals.code,
				direction: commitments.direction,
				description: commitments.description,
				expectedDeliverable: commitments.expectedDeliverable,
				dueDate: commitments.dueDate,
				status: commitments.status,
				validatedByAdminAt: commitments.validatedByAdminAt,
				assignedUserName: users.fullName,
				areaName: responsibleAreas.name
			})
			.from(commitments)
			.leftJoin(hospitals, eq(commitments.hospitalId, hospitals.id))
			.leftJoin(users, eq(commitments.assignedUserId, users.id))
			.leftJoin(responsibleAreas, eq(commitments.responsibleAreaId, responsibleAreas.id))
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.orderBy(asc(commitments.dueDate), desc(commitments.createdAt))
			.limit(50),
		central
			? db.select().from(hospitals).where(eq(hospitals.isActive, true)).orderBy(asc(hospitals.name))
			: Promise.resolve([]),
		db
			.select()
			.from(responsibleAreas)
			.where(eq(responsibleAreas.isActive, true))
			.orderBy(asc(responsibleAreas.name)),
		db
			.select({ id: users.id, fullName: users.fullName, hospitalId: users.hospitalId })
			.from(users)
			.where(eq(users.isActive, true))
			.orderBy(asc(users.fullName)),
		db
			.select({ id: incidents.id, title: incidents.title, hospitalId: incidents.hospitalId })
			.from(incidents)
			.where(
				central
					? isNull(incidents.deletedAt)
					: and(isNull(incidents.deletedAt), eq(incidents.hospitalId, user.hospitalId ?? -1))
			)
			.orderBy(desc(incidents.createdAt))
			.limit(40)
	]);

	const now = new Date();
	const enriched = rows.map((r) => ({
		...r,
		isOverdue: isCommitmentOverdue({ status: r.status, dueDate: r.dueDate }, now),
		isDueSoon: isCommitmentDueSoon({ status: r.status, dueDate: r.dueDate }, 3, now)
	}));

	return {
		commitments: enriched,
		hospitals: hospitalList,
		areas: areaList,
		users: activeUsers,
		incidents: activeIncidents,
		isCentral: central,
		canCreateUpward: central || hasPermission(user, 'commitments:create_upward'),
		canCreateDownward: central || hasPermission(user, 'commitments:create_downward'),
		prefillIncidentId,
		filters: {
			direction: direction ?? '',
			status: statusFilter ?? '',
			hospitalId: requestedHospitalId,
			areaId
		}
	};
};

export const actions: Actions = {
	create: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'commitments:read');
		const formData = await request.formData();

		const parsed = createCommitmentSchema.safeParse({
			incidentId: formData.get('incidentId'),
			hospitalId: formData.get('hospitalId'),
			direction: formData.get('direction'),
			description: formData.get('description'),
			expectedDeliverable: formData.get('expectedDeliverable'),
			assignedUserId: formData.get('assignedUserId'),
			responsibleAreaId: formData.get('responsibleAreaId'),
			dueDate: formData.get('dueDate')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const policy = canCreateCommitment(actor, parsed.data.direction);
		if (!policy.allowed) {
			return fail(403, { error: policy.reason ?? 'No tienes permiso para crear este compromiso.' });
		}

		const dueDateObj = parseDdMmYyyy(parsed.data.dueDate);
		if (!dueDateObj) {
			return fail(400, { error: 'Fecha compromiso inválida. Usa dd/mm/aaaa.' });
		}

		let effectiveHospitalId = resolveScopedHospitalId(actor, parsed.data.hospitalId);

		if (parsed.data.incidentId !== null) {
			const [inc] = await db
				.select({ id: incidents.id, hospitalId: incidents.hospitalId })
				.from(incidents)
				.where(and(eq(incidents.id, parsed.data.incidentId), isNull(incidents.deletedAt)))
				.limit(1);

			if (!inc) {
				return fail(404, { error: 'La incidencia relacionada no existe.' });
			}
			assertHospitalAccess(actor, inc.hospitalId);
			effectiveHospitalId = effectiveHospitalId ?? inc.hospitalId;
		}

		const newId = db.transaction((tx) => {
			const res = tx
				.insert(commitments)
				.values({
					incidentId: parsed.data.incidentId,
					hospitalId: effectiveHospitalId,
					direction: parsed.data.direction,
					description: parsed.data.description,
					expectedDeliverable: parsed.data.expectedDeliverable,
					assignedUserId: parsed.data.assignedUserId,
					responsibleAreaId: parsed.data.responsibleAreaId,
					dueDate: dueDateObj,
					createdBy: actor.id,
					assignedBy: actor.id
				})
				.returning({ id: commitments.id })
				.get();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: effectiveHospitalId,
					action: 'commitment.created',
					entityType: 'commitment',
					entityId: res.id,
					metadata: {
						direction: parsed.data.direction,
						incidentId: parsed.data.incidentId,
						dueDate: parsed.data.dueDate
					},
					ipAddress: getClientAddress()
				},
				tx
			);

			return res.id;
		});

		redirect(303, `/compromisos/${newId}`);
	}
};
