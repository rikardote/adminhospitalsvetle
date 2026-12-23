import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { db } from '#lib/server/db';
import { categories, commitments, hospitals, incidents } from '#lib/server/db/schema';
import { isCommitmentDueSoon, isCommitmentOverdue } from './commitments';
import { getUnreadMessageCount } from './messaging';
import { getUnreadNotificationCount } from './notifications';

export type TrafficLight = 'verde' | 'amarillo' | 'rojo';

export function computeHospitalTrafficLight(metrics: {
	criticalActive: number;
	highActive: number;
	overdueCommitments: number;
	dueSoonCommitments: number;
	daysSinceLastUpdate: number | null;
}): TrafficLight {
	if (metrics.criticalActive > 0 || metrics.overdueCommitments > 0) {
		return 'rojo';
	}
	if (
		metrics.highActive > 0 ||
		metrics.dueSoonCommitments > 0 ||
		(metrics.daysSinceLastUpdate !== null && metrics.daysSinceLastUpdate > 7)
	) {
		return 'amarillo';
	}
	return 'verde';
}

function isIncidentClosed(status: string): boolean {
	return status === 'resuelta' || status === 'cerrada';
}

export async function getCentralDashboardData() {
	const now = new Date();
	const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

	const [hospitalList, incidentList, commitmentList, categoryList] = await Promise.all([
		db.select().from(hospitals).where(eq(hospitals.isActive, true)).orderBy(asc(hospitals.name)),
		db
			.select({
				id: incidents.id,
				slug: incidents.slug,
				hospitalId: incidents.hospitalId,
				categoryId: incidents.categoryId,
				title: incidents.title,
				riskLevel: incidents.riskLevel,
				status: incidents.status,
				requiresSupport: incidents.requiresSupport,
				reviewedByAdminAt: incidents.reviewedByAdminAt,
				createdAt: incidents.createdAt,
				updatedAt: incidents.updatedAt
			})
			.from(incidents)
			.where(isNull(incidents.deletedAt))
			.orderBy(desc(incidents.updatedAt)),
		db.select().from(commitments).orderBy(asc(commitments.dueDate)),
		db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sortOrder))
	]);

	const activeIncidents = incidentList.filter((i) => !isIncidentClosed(i.status));
	const resolvedIncidents = incidentList.filter((i) => isIncidentClosed(i.status));
	const newToday = incidentList.filter((i) => i.createdAt.getTime() >= startOfToday);
	const highCriticalActive = activeIncidents.filter(
		(i) => i.riskLevel === 'alto' || i.riskLevel === 'critico'
	);
	const pendingSupport = activeIncidents.filter((i) => i.requiresSupport);

	const overdueCommitments = commitmentList.filter((c) => isCommitmentOverdue(c, now));
	const dueSoonCommitments = commitmentList.filter((c) => isCommitmentDueSoon(c, 3, now));
	const pendingCommitments = commitmentList.filter(
		(c) => c.status !== 'cumplido' && c.status !== 'cancelado'
	);
	const completedCommitments = commitmentList.filter((c) => c.status === 'cumplido');

	const hospitalComparison = hospitalList.map((h) => {
		const hIncs = incidentList.filter((i) => i.hospitalId === h.id);
		const hActive = hIncs.filter((i) => !isIncidentClosed(i.status));
		const hCritical = hActive.filter((i) => i.riskLevel === 'critico').length;
		const hHigh = hActive.filter((i) => i.riskLevel === 'alto').length;
		const hResolved = hIncs.filter((i) => isIncidentClosed(i.status)).length;

		const hComms = commitmentList.filter((c) => c.hospitalId === h.id);
		const hOverdue = hComms.filter((c) => isCommitmentOverdue(c, now)).length;
		const hDueSoon = hComms.filter((c) => isCommitmentDueSoon(c, 3, now)).length;

		const lastUpdate = hIncs[0]?.updatedAt ?? null;
		const daysSinceLastUpdate = lastUpdate
			? Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24))
			: null;

		return {
			id: h.id,
			code: h.code,
			name: h.name,
			activeIncidents: hActive.length,
			resolvedIncidents: hResolved,
			criticalActive: hCritical,
			highActive: hHigh,
			overdueCommitments: hOverdue,
			dueSoonCommitments: hDueSoon,
			lastUpdate,
			trafficLight: computeHospitalTrafficLight({
				criticalActive: hCritical,
				highActive: hHigh,
				overdueCommitments: hOverdue,
				dueSoonCommitments: hDueSoon,
				daysSinceLastUpdate
			})
		};
	});

	const byCategory = categoryList.map((cat) => ({
		name: cat.name,
		total: activeIncidents.filter((i) => i.categoryId === cat.id).length
	}));

	const byRisk = {
		critico: activeIncidents.filter((i) => i.riskLevel === 'critico').length,
		alto: activeIncidents.filter((i) => i.riskLevel === 'alto').length,
		medio: activeIncidents.filter((i) => i.riskLevel === 'medio').length,
		bajo: activeIncidents.filter((i) => i.riskLevel === 'bajo').length
	};

	const hospitalNameById = new Map(hospitalList.map((h) => [h.id, h.code]));

	return {
		kpis: {
			activeIncidents: activeIncidents.length,
			newToday: newToday.length,
			resolvedIncidents: resolvedIncidents.length,
			highCriticalActive: highCriticalActive.length,
			pendingSupport: pendingSupport.length,
			pendingCommitments: pendingCommitments.length,
			dueSoonCommitments: dueSoonCommitments.length,
			overdueCommitments: overdueCommitments.length,
			completedCommitments: completedCommitments.length
		},
		hospitalComparison,
		byCategory,
		byRisk,
		priorityCenter: {
			criticalCases: activeIncidents
				.filter((i) => i.riskLevel === 'critico')
				.slice(0, 6)
				.map((i) => ({ ...i, hospitalCode: hospitalNameById.get(i.hospitalId) ?? '—' })),
			overdueCommitments: overdueCommitments.slice(0, 6).map((c) => ({
				...c,
				hospitalCode: c.hospitalId ? (hospitalNameById.get(c.hospitalId) ?? '—') : 'Central'
			})),
			upwardRequests: commitmentList
				.filter((c) => c.direction === 'ascendente' && c.status !== 'cumplido' && c.status !== 'cancelado')
				.slice(0, 6)
				.map((c) => ({
					...c,
					hospitalCode: c.hospitalId ? (hospitalNameById.get(c.hospitalId) ?? '—') : '—'
				})),
			unreviewedIncidents: activeIncidents
				.filter((i) => i.reviewedByAdminAt === null)
				.slice(0, 6)
				.map((i) => ({ ...i, hospitalCode: hospitalNameById.get(i.hospitalId) ?? '—' }))
		}
	};
}

export async function getHospitalDashboardData(hospitalId: number, userId: number) {
	const now = new Date();
	const [incidentList, commitmentList, unreadMessages, unreadNotifications] = await Promise.all([
		db
			.select()
			.from(incidents)
			.where(and(eq(incidents.hospitalId, hospitalId), isNull(incidents.deletedAt)))
			.orderBy(desc(incidents.updatedAt)),
		db
			.select()
			.from(commitments)
			.where(eq(commitments.hospitalId, hospitalId))
			.orderBy(asc(commitments.dueDate)),
		getUnreadMessageCount(userId),
		getUnreadNotificationCount(userId)
	]);

	const activeIncidents = incidentList.filter((i) => !isIncidentClosed(i.status));
	const resolvedIncidents = incidentList.filter((i) => isIncidentClosed(i.status));
	const highCritical = activeIncidents.filter(
		(i) => i.riskLevel === 'alto' || i.riskLevel === 'critico'
	);
	const pendingSupport = activeIncidents.filter((i) => i.requiresSupport);
	const overdueCommitments = commitmentList.filter((c) => isCommitmentOverdue(c, now));
	const dueSoonCommitments = commitmentList.filter((c) => isCommitmentDueSoon(c, 3, now));

	return {
		kpis: {
			activeIncidents: activeIncidents.length,
			highCritical: highCritical.length,
			pendingSupport: pendingSupport.length,
			resolvedIncidents: resolvedIncidents.length,
			dueSoonCommitments: dueSoonCommitments.length,
			overdueCommitments: overdueCommitments.length,
			unreadMessages,
			unreadNotifications
		},
		recentIncidents: activeIncidents.slice(0, 5),
		urgentCommitments: [...overdueCommitments, ...dueSoonCommitments].slice(0, 5)
	};
}
