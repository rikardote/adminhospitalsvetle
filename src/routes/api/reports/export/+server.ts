import ExcelJS from 'exceljs';
import { and, desc, eq, isNull } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db';
import {
	categories,
	commitments,
	hospitals,
	incidents,
	responsibleAreas,
	users
} from '#lib/server/db/schema';
import { isCentralAdmin, requireAuth } from '#lib/server/auth/rbac';
import { isCommitmentOverdue } from '#lib/server/services/commitments';

export const GET: RequestHandler = async ({ locals, url }) => {
	const user = requireAuth(locals);
	const central = isCentralAdmin(user);
	const type = url.searchParams.get('type') === 'commitments' ? 'commitments' : 'incidents';

	const workbook = new ExcelJS.Workbook();
	workbook.creator = 'Sistema Institucional de Seguimiento Hospitalario';
	workbook.created = new Date();

	if (type === 'incidents') {
		const sheet = workbook.addWorksheet('Incidencias');
		sheet.columns = [
			{ header: 'ID', key: 'id', width: 8 },
			{ header: 'Hospital', key: 'hospital', width: 18 },
			{ header: 'Categoría', key: 'category', width: 28 },
			{ header: 'Tema / Equipo', key: 'title', width: 35 },
			{ header: 'Riesgo', key: 'riskLevel', width: 12 },
			{ header: 'Estado', key: 'status', width: 18 },
			{ header: 'Requiere apoyo', key: 'requiresSupport', width: 15 },
			{ header: 'Revisada', key: 'reviewed', width: 14 },
			{ header: 'Fecha registro', key: 'createdAt', width: 20 }
		];

		const rows = await db
			.select({
				id: incidents.id,
				hospital: hospitals.code,
				category: categories.name,
				title: incidents.title,
				riskLevel: incidents.riskLevel,
				status: incidents.status,
				requiresSupport: incidents.requiresSupport,
				reviewedByAdminAt: incidents.reviewedByAdminAt,
				createdAt: incidents.createdAt
			})
			.from(incidents)
			.innerJoin(hospitals, eq(incidents.hospitalId, hospitals.id))
			.innerJoin(categories, eq(incidents.categoryId, categories.id))
			.where(
				central
					? isNull(incidents.deletedAt)
					: and(isNull(incidents.deletedAt), eq(incidents.hospitalId, user.hospitalId ?? -1))
			)
			.orderBy(desc(incidents.createdAt));

		for (const r of rows) {
			sheet.addRow({
				id: r.id,
				hospital: r.hospital,
				category: r.category,
				title: r.title,
				riskLevel: r.riskLevel,
				status: r.status,
				requiresSupport: r.requiresSupport ? 'Sí' : 'No',
				reviewed: r.reviewedByAdminAt ? 'Sí' : 'No',
				createdAt: new Date(r.createdAt).toLocaleString('es-MX')
			});
		}
	} else {
		const sheet = workbook.addWorksheet('Compromisos');
		sheet.columns = [
			{ header: 'ID', key: 'id', width: 8 },
			{ header: 'Dirección', key: 'direction', width: 14 },
			{ header: 'Hospital', key: 'hospital', width: 16 },
			{ header: 'Acción comprometida', key: 'description', width: 40 },
			{ header: 'Responsable', key: 'assignee', width: 24 },
			{ header: 'Área', key: 'area', width: 24 },
			{ header: 'Fecha límite', key: 'dueDate', width: 16 },
			{ header: 'Estado', key: 'status', width: 14 },
			{ header: 'Vencido', key: 'overdue', width: 10 }
		];

		const rows = await db
			.select({
				id: commitments.id,
				direction: commitments.direction,
				hospital: hospitals.code,
				description: commitments.description,
				assignee: users.fullName,
				area: responsibleAreas.name,
				dueDate: commitments.dueDate,
				status: commitments.status
			})
			.from(commitments)
			.leftJoin(hospitals, eq(commitments.hospitalId, hospitals.id))
			.leftJoin(users, eq(commitments.assignedUserId, users.id))
			.leftJoin(responsibleAreas, eq(commitments.responsibleAreaId, responsibleAreas.id))
			.where(central ? undefined : eq(commitments.hospitalId, user.hospitalId ?? -1))
			.orderBy(desc(commitments.createdAt));

		const now = new Date();
		for (const r of rows) {
			sheet.addRow({
				id: r.id,
				direction: r.direction,
				hospital: r.hospital ?? 'Central',
				description: r.description,
				assignee: r.assignee ?? 'Sin usuario',
				area: r.area ?? 'Sin área',
				dueDate: new Date(r.dueDate).toLocaleDateString('es-MX'),
				status: r.status,
				overdue: isCommitmentOverdue(r, now) ? 'Sí' : 'No'
			});
		}
	}

	const buffer = await workbook.xlsx.writeBuffer();
	const filename = `reporte_${type}_${new Date().toISOString().slice(0, 10)}.xlsx`;

	return new Response(new Uint8Array(buffer as ArrayBuffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition': `attachment; filename="${filename}"`,
			'Cache-Control': 'private, no-store'
		}
	});
};
