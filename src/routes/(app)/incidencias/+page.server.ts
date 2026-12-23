import { fail, redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, isNull, like, ne, or, type SQL } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { createIncidentSchema, INCIDENT_STATUS_LIST, RISK_LEVELS } from '#lib/schemas/incidents';
import { db } from '#lib/server/db';
import { categories, hospitals, incidents, incidentTypes, users } from '#lib/server/db/schema';
import {
	hasPermission,
	isCentralAdmin,
	requirePermission,
	resolveScopedHospitalId
} from '#lib/server/auth/rbac';
import { recordAudit } from '#lib/server/services/audit';
import { generateIncidentSlug } from '#lib/server/services/incidents';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = requirePermission(locals, 'incidents:read');
	const central = isCentralAdmin(user);

	const requestedHospitalId = url.searchParams.get('hospitalId')
		? Number(url.searchParams.get('hospitalId'))
		: null;
	const scopedHospitalId = resolveScopedHospitalId(user, requestedHospitalId);

	const categoryId = url.searchParams.get('categoryId')
		? Number(url.searchParams.get('categoryId'))
		: null;
	const riskLevel = url.searchParams.get('riskLevel');
	const status = url.searchParams.get('status');
	const scope = url.searchParams.get('scope');
	const requiresSupport = url.searchParams.get('requiresSupport') === '1';
	const q = url.searchParams.get('q')?.trim() ?? '';
	const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
	const pageSize = 20;

	const conditions: SQL[] = [isNull(incidents.deletedAt)];

	if (scopedHospitalId !== null) {
		conditions.push(eq(incidents.hospitalId, scopedHospitalId));
	}
	if (categoryId && Number.isInteger(categoryId)) {
		conditions.push(eq(incidents.categoryId, categoryId));
	}
	if (riskLevel && (RISK_LEVELS as readonly string[]).includes(riskLevel)) {
		conditions.push(eq(incidents.riskLevel, riskLevel as (typeof RISK_LEVELS)[number]));
	}
	if (status && (INCIDENT_STATUS_LIST as readonly string[]).includes(status)) {
		conditions.push(eq(incidents.status, status as (typeof INCIDENT_STATUS_LIST)[number]));
	} else if (scope === 'active') {
		conditions.push(ne(incidents.status, 'resuelta'), ne(incidents.status, 'cerrada'));
	} else if (scope === 'resolved') {
		conditions.push(or(eq(incidents.status, 'resuelta'), eq(incidents.status, 'cerrada'))!);
	}
	if (requiresSupport) {
		conditions.push(eq(incidents.requiresSupport, true));
	}
	if (q) {
		const pattern = `%${q}%`;
		conditions.push(or(like(incidents.title, pattern), like(incidents.description, pattern))!);
	}

	const [rows, hospitalList, categoryList, typeList] = await Promise.all([
		db
			.select({
				id: incidents.id,
				slug: incidents.slug,
				title: incidents.title,
				riskLevel: incidents.riskLevel,
				status: incidents.status,
				requiresSupport: incidents.requiresSupport,
				reviewedByAdminAt: incidents.reviewedByAdminAt,
				createdAt: incidents.createdAt,
				hospitalCode: hospitals.code,
				hospitalName: hospitals.name,
				categoryName: categories.name,
				typeName: incidentTypes.name,
				creatorName: users.fullName
			})
			.from(incidents)
			.innerJoin(hospitals, eq(incidents.hospitalId, hospitals.id))
			.innerJoin(categories, eq(incidents.categoryId, categories.id))
			.innerJoin(incidentTypes, eq(incidents.incidentTypeId, incidentTypes.id))
			.innerJoin(users, eq(incidents.createdBy, users.id))
			.where(and(...conditions))
			.orderBy(desc(incidents.createdAt))
			.limit(pageSize)
			.offset((page - 1) * pageSize),
		central
			? db.select().from(hospitals).where(eq(hospitals.isActive, true)).orderBy(asc(hospitals.name))
			: Promise.resolve([]),
		db
			.select()
			.from(categories)
			.where(
				central
					? eq(categories.isActive, true)
					: and(
							eq(categories.isActive, true),
							or(isNull(categories.hospitalId), eq(categories.hospitalId, user.hospitalId ?? -1))
						)
			)
			.orderBy(asc(categories.sortOrder), asc(categories.name)),
		db
			.select()
			.from(incidentTypes)
			.where(
				central
					? eq(incidentTypes.isActive, true)
					: and(
							eq(incidentTypes.isActive, true),
							or(
								isNull(incidentTypes.hospitalId),
								eq(incidentTypes.hospitalId, user.hospitalId ?? -1)
							)
						)
			)
			.orderBy(asc(incidentTypes.name))
	]);

	return {
		incidents: rows,
		hospitals: hospitalList,
		categories: categoryList,
		incidentTypes: typeList,
		isCentral: central,
		canCreate: hasPermission(user, 'incidents:create'),
		filters: {
			hospitalId: scopedHospitalId,
			categoryId,
			riskLevel: riskLevel ?? '',
			status: status ?? '',
			q,
			page
		}
	};
};

export const actions: Actions = {
	create: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'incidents:create');
		const formData = await request.formData();

		const parsed = createIncidentSchema.safeParse({
			hospitalId: formData.get('hospitalId'),
			categoryId: formData.get('categoryId'),
			incidentTypeId: formData.get('incidentTypeId'),
			title: formData.get('title'),
			description: formData.get('description'),
			riskLevel: formData.get('riskLevel'),
			operationalImpact: formData.get('operationalImpact'),
			initialActions: formData.get('initialActions'),
			requiresSupport: formData.get('requiresSupport') === 'on'
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const effectiveHospitalId = resolveScopedHospitalId(actor, parsed.data.hospitalId);
		if (effectiveHospitalId === null) {
			return fail(400, { error: 'Selecciona el hospital al que corresponde la incidencia.' });
		}

		const [hospRow] = await db
			.select({ code: hospitals.code })
			.from(hospitals)
			.where(eq(hospitals.id, effectiveHospitalId))
			.limit(1);

		const newSlug = generateIncidentSlug(hospRow?.code ?? 'HOSP', parsed.data.title);

		const newId = db.transaction((tx) => {
			const res = tx
				.insert(incidents)
				.values({
					slug: newSlug,
					hospitalId: effectiveHospitalId,
					categoryId: parsed.data.categoryId,
					incidentTypeId: parsed.data.incidentTypeId,
					title: parsed.data.title,
					description: parsed.data.description,
					riskLevel: parsed.data.riskLevel,
					operationalImpact: parsed.data.operationalImpact || null,
					initialActions: parsed.data.initialActions || null,
					requiresSupport: parsed.data.requiresSupport,
					createdBy: actor.id
				})
				.returning({ id: incidents.id })
				.get();

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: effectiveHospitalId,
					action: 'incident.created',
					entityType: 'incident',
					entityId: res.id,
					metadata: {
						title: parsed.data.title,
						riskLevel: parsed.data.riskLevel,
						requiresSupport: parsed.data.requiresSupport
					},
					ipAddress: getClientAddress()
				},
				tx
			);

			return res.id;
		});

		redirect(303, `/incidencias/${newSlug}`);
	}
};
