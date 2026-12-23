import { and, desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db';
import {
	attachments,
	users,
	type AttachmentEntityType,
	type EvidenceKind
} from '#lib/server/db/schema';
import { isCentralAdmin } from '#lib/server/auth/rbac';
import type { AuthenticatedUser } from '#lib/server/auth/session';
import { generateStorageKey, storageProvider } from '#lib/server/storage/provider';
import { validateAttachmentBuffer } from '#lib/server/storage/validation';
import { recordAudit } from './audit';

export async function saveAttachment(params: {
	actor: AuthenticatedUser;
	file: File;
	entityType: AttachmentEntityType;
	entityId: number;
	hospitalId: number | null;
	evidenceKind: EvidenceKind;
	description?: string | null;
	ipAddress?: string | null;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
	const arrayBuf = await params.file.arrayBuffer();
	const buffer = Buffer.from(arrayBuf);
	const originalName = params.file.name || 'archivo';

	const validation = await validateAttachmentBuffer(buffer, originalName);
	if (!validation.ok) {
		return validation;
	}

	const storageKey = generateStorageKey(validation.ext);
	await storageProvider.put(storageKey, buffer);

	try {
		const id = db.transaction((tx) => {
			const res = tx
				.insert(attachments)
				.values({
					hospitalId: params.hospitalId,
					entityType: params.entityType,
					entityId: params.entityId,
					evidenceKind: params.evidenceKind,
					originalName: originalName.slice(0, 255),
					storageKey,
					mimeType: validation.mimeType,
					sizeBytes: buffer.length,
					description: params.description?.trim() || null,
					uploadedBy: params.actor.id
				})
				.returning({ id: attachments.id })
				.get();

			recordAudit(
				{
					actorUserId: params.actor.id,
					hospitalId: params.hospitalId,
					action: 'attachment.uploaded',
					entityType: 'attachment',
					entityId: res.id,
					metadata: {
						targetEntityType: params.entityType,
						targetEntityId: params.entityId,
						originalName: originalName.slice(0, 120),
						mimeType: validation.mimeType,
						sizeBytes: buffer.length
					},
					ipAddress: params.ipAddress ?? null
				},
				tx
			);

			return res.id;
		});

		return { ok: true, id };
	} catch (err) {
		await storageProvider.remove(storageKey);
		throw err;
	}
}

export async function listEntityAttachments(entityType: AttachmentEntityType, entityId: number) {
	return db
		.select({
			id: attachments.id,
			originalName: attachments.originalName,
			mimeType: attachments.mimeType,
			sizeBytes: attachments.sizeBytes,
			evidenceKind: attachments.evidenceKind,
			description: attachments.description,
			adminViewedAt: attachments.adminViewedAt,
			createdAt: attachments.createdAt,
			uploaderName: users.fullName
		})
		.from(attachments)
		.innerJoin(users, eq(attachments.uploadedBy, users.id))
		.where(
			and(
				eq(attachments.entityType, entityType),
				eq(attachments.entityId, entityId),
				eq(attachments.isActive, true)
			)
		)
		.orderBy(desc(attachments.createdAt));
}

export function canDownloadAttachment(
	user: AuthenticatedUser,
	attachment: { hospitalId: number | null; uploadedBy: number }
): boolean {
	if (isCentralAdmin(user)) return true;
	if (attachment.uploadedBy === user.id) return true;
	if (user.hospitalId !== null && attachment.hospitalId === user.hospitalId) return true;
	return false;
}
