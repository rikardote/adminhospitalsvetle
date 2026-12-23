import { error } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db';
import { attachments, messages } from '#lib/server/db/schema';
import { isCentralAdmin, requireAuth } from '#lib/server/auth/rbac';
import { canDownloadAttachment } from '#lib/server/services/attachments';
import { isConversationParticipant } from '#lib/server/services/messaging';
import { storageProvider } from '#lib/server/storage/provider';
import { recordAudit } from '#lib/server/services/audit';

export const GET: RequestHandler = async ({ locals, params, url, getClientAddress }) => {
	const user = requireAuth(locals);
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) {
		error(404, 'Archivo no encontrado.');
	}

	const [fileRow] = await db
		.select()
		.from(attachments)
		.where(and(eq(attachments.id, id), eq(attachments.isActive, true)))
		.limit(1);

	if (!fileRow) {
		error(404, 'Archivo no encontrado.');
	}

	if (fileRow.entityType === 'message') {
		const [msg] = await db
			.select({ conversationId: messages.conversationId })
			.from(messages)
			.where(eq(messages.id, fileRow.entityId))
			.limit(1);
		if (!msg || !(await isConversationParticipant(user.id, msg.conversationId))) {
			error(403, 'No tienes autorización para descargar este adjunto de conversación.');
		}
	} else if (!canDownloadAttachment(user, fileRow)) {
		error(403, 'No tienes autorización para descargar este archivo.');
	}

	const data = await storageProvider.get(fileRow.storageKey);
	if (!data) {
		error(404, 'El archivo físico no está disponible.');
	}

	const isInlineAllowed =
		url.searchParams.get('inline') === '1' &&
		(fileRow.mimeType.startsWith('image/') || fileRow.mimeType === 'application/pdf');

	if (isCentralAdmin(user) && fileRow.adminViewedAt === null) {
		db.update(attachments)
			.set({ adminViewedAt: new Date(), adminViewedBy: user.id })
			.where(eq(attachments.id, fileRow.id))
			.run();
	}

	recordAudit({
		actorUserId: user.id,
		hospitalId: fileRow.hospitalId,
		action: isInlineAllowed ? 'attachment.previewed' : 'attachment.downloaded',
		entityType: 'attachment',
		entityId: fileRow.id,
		ipAddress: getClientAddress()
	});

	const safeName = fileRow.originalName.replace(/["\r\n]/g, '_');

	return new Response(new Uint8Array(data), {
		headers: {
			'Content-Type': fileRow.mimeType,
			'Content-Length': String(data.length),
			'Content-Disposition': `${isInlineAllowed ? 'inline' : 'attachment'}; filename="${safeName}"`,
			'X-Content-Type-Options': 'nosniff',
			'Cache-Control': 'private, no-store'
		}
	});
};
