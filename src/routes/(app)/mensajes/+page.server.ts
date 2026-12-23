import { error, fail, redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, isNull, ne } from 'drizzle-orm';
import { dev } from '$app/env';
import type { Actions, PageServerLoad } from './$types';
import { createConversationSchema, sendMessageSchema } from '#lib/schemas/messaging';
import { db } from '#lib/server/db';
import {
	attachments,
	commitments,
	conversationParticipants,
	conversations,
	hospitals,
	incidents,
	messageAttachments,
	messageReads,
	messages,
	users
} from '#lib/server/db/schema';
import { isCentralAdmin, requirePermission } from '#lib/server/auth/rbac';
import { canCreateGroupConversation, isConversationParticipant } from '#lib/server/services/messaging';
import { saveAttachment } from '#lib/server/services/attachments';
import { notifyUsers } from '#lib/server/services/notifications';
import { recordAudit } from '#lib/server/services/audit';

const ACTIVE_CHAT_COOKIE = 'adminhosp_active_chat';

export const load: PageServerLoad = async ({ locals, url, cookies }) => {
	const user = requirePermission(locals, 'messages:send');
	const central = isCentralAdmin(user);
	const canCreateGroup = canCreateGroupConversation(user);
	const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
	const cookieConvRaw = cookies.get(ACTIVE_CHAT_COOKIE);
	const requestedConvId = cookieConvRaw ? Number(cookieConvRaw) : null;

	const participantRows = await db
		.select({ conversationId: conversationParticipants.conversationId })
		.from(conversationParticipants)
		.where(eq(conversationParticipants.userId, user.id));

	const convIds = participantRows.map((r) => r.conversationId);

	let convList: Array<{
		id: number;
		type: 'direct' | 'group';
		centerLabel: string;
		subject: string | null;
		incidentId: number | null;
		commitmentId: number | null;
		updatedAt: Date;
		participants: string[];
		lastMessage: string | null;
		unreadCount: number;
	}> = [];

	if (convIds.length > 0) {
		const [convs, allParts, allMsgs, reads] = await Promise.all([
			db
				.select({
					id: conversations.id,
					type: conversations.type,
					subject: conversations.subject,
					hospitalId: conversations.hospitalId,
					hospitalCode: hospitals.code,
					hospitalName: hospitals.name,
					incidentId: conversations.incidentId,
					commitmentId: conversations.commitmentId,
					updatedAt: conversations.updatedAt
				})
				.from(conversations)
				.leftJoin(hospitals, eq(conversations.hospitalId, hospitals.id))
				.where(inArray(conversations.id, convIds))
				.orderBy(desc(conversations.updatedAt)),
			db
				.select({
					conversationId: conversationParticipants.conversationId,
					userId: users.id,
					fullName: users.fullName,
					hospitalCode: hospitals.code,
					hospitalName: hospitals.name
				})
				.from(conversationParticipants)
				.innerJoin(users, eq(conversationParticipants.userId, users.id))
				.leftJoin(hospitals, eq(users.hospitalId, hospitals.id))
				.where(inArray(conversationParticipants.conversationId, convIds)),
			db
				.select()
				.from(messages)
				.where(and(inArray(messages.conversationId, convIds), eq(messages.isActive, true)))
				.orderBy(desc(messages.createdAt)),
			db
				.select({ messageId: messageReads.messageId })
				.from(messageReads)
				.where(eq(messageReads.userId, user.id))
		]);

		const readSet = new Set(reads.map((r) => r.messageId));

		convList = convs
			.map((c) => {
				const otherParts = allParts.filter(
					(p) => p.conversationId === c.id && p.userId !== user.id
				);
				const parts = otherParts.map((p) => p.fullName);
				const partCenter = otherParts.find((p) => p.hospitalCode)?.hospitalName ?? otherParts.find((p) => p.hospitalCode)?.hospitalCode;
				const centerLabel = c.hospitalName ?? c.hospitalCode ?? partCenter ?? 'Administración Central';
				const msgs = allMsgs.filter((m) => m.conversationId === c.id);
				const unreadCount = msgs.filter((m) => m.senderId !== user.id && !readSet.has(m.id)).length;
				return {
					id: c.id,
					type: c.type,
					centerLabel,
					subject: c.subject,
					incidentId: c.incidentId,
					commitmentId: c.commitmentId,
					updatedAt: c.updatedAt,
					participants: parts,
					lastMessage: msgs[0]?.body ?? null,
					unreadCount
				};
			})
			.filter((c) => {
				if (!q) return true;
				return (
					c.centerLabel.toLowerCase().includes(q) ||
					(c.subject ?? '').toLowerCase().includes(q) ||
					c.participants.some((p) => p.toLowerCase().includes(q)) ||
					(c.lastMessage ?? '').toLowerCase().includes(q)
				);
			});
	}

	// Determinar conversación activa (la solicitada o la más reciente)
	const activeConvId =
		requestedConvId && convIds.includes(requestedConvId)
			? requestedConvId
			: (convList[0]?.id ?? null);

	let activeChat: {
		conversation: typeof conversations.$inferSelect & { centerLabel: string; incidentSlug: string | null };
		participants: Array<{ userId: number; fullName: string; participantRole: string }>;
		messages: Array<{
			id: number;
			senderId: number;
			senderName: string;
			body: string;
			createdAt: Date;
			attachments: Array<{
				id: number;
				originalName: string;
				mimeType: string;
				sizeBytes: number;
			}>;
		}>;
		canManageParticipants: boolean;
		addableUsers: Array<{ id: number; fullName: string }>;
	} | null = null;

	if (activeConvId !== null) {
		const [conv] = await db
			.select()
			.from(conversations)
			.where(eq(conversations.id, activeConvId))
			.limit(1);

		if (conv) {
			const [participants, msgRows] = await Promise.all([
				db
					.select({
						userId: users.id,
						fullName: users.fullName,
						participantRole: conversationParticipants.participantRole
					})
					.from(conversationParticipants)
					.innerJoin(users, eq(conversationParticipants.userId, users.id))
					.where(eq(conversationParticipants.conversationId, activeConvId)),
				db
					.select({
						id: messages.id,
						senderId: messages.senderId,
						senderName: users.fullName,
						body: messages.body,
						createdAt: messages.createdAt
					})
					.from(messages)
					.innerJoin(users, eq(messages.senderId, users.id))
					.where(and(eq(messages.conversationId, activeConvId), eq(messages.isActive, true)))
					.orderBy(asc(messages.createdAt))
			]);

			const otherMsgIds = msgRows.filter((m) => m.senderId !== user.id).map((m) => m.id);
			if (otherMsgIds.length > 0) {
				db.insert(messageReads)
					.values(otherMsgIds.map((messageId) => ({ messageId, userId: user.id })))
					.onConflictDoNothing()
					.run();
			}

			const allMsgIds = msgRows.map((m) => m.id);
			const msgAttachments =
				allMsgIds.length > 0
					? await db
							.select({
								messageId: messageAttachments.messageId,
								id: attachments.id,
								originalName: attachments.originalName,
								mimeType: attachments.mimeType,
								sizeBytes: attachments.sizeBytes
							})
							.from(messageAttachments)
							.innerJoin(attachments, eq(messageAttachments.attachmentId, attachments.id))
							.where(inArray(messageAttachments.messageId, allMsgIds))
					: [];

			const canManageParticipants = conv.type === 'group' && canCreateGroup;
			const existingIds = new Set(participants.map((p) => p.userId));
			const addableUsers = canManageParticipants
				? (
						await db
							.select({ id: users.id, fullName: users.fullName })
							.from(users)
							.where(eq(users.isActive, true))
							.orderBy(asc(users.fullName))
					).filter((u) => !existingIds.has(u.id))
				: [];

			// Limpiar contador de no leídos en la lista para la conversación que acabamos de abrir
			const activeInList = convList.find((c) => c.id === activeConvId);
			if (activeInList) activeInList.unreadCount = 0;

			let incidentSlug: string | null = null;
			if (conv.incidentId) {
				const [incRow] = await db
					.select({ slug: incidents.slug })
					.from(incidents)
					.where(eq(incidents.id, conv.incidentId))
					.limit(1);
				incidentSlug = incRow?.slug ?? null;
			}

			activeChat = {
				conversation: {
					...conv,
					centerLabel: activeInList?.centerLabel ?? 'Administración Central',
					incidentSlug
				},
				participants,
				messages: msgRows.map((m) => ({
					...m,
					attachments: msgAttachments.filter((a) => a.messageId === m.id)
				})),
				canManageParticipants,
				addableUsers
			};
		}
	}

	const [recipientList, incidentList, commitmentList] = await Promise.all([
		db
			.select({
				id: users.id,
				fullName: users.fullName,
				hospitalCode: hospitals.code
			})
			.from(users)
			.leftJoin(hospitals, eq(users.hospitalId, hospitals.id))
			.where(and(eq(users.isActive, true), ne(users.id, user.id)))
			.orderBy(asc(users.fullName)),
		db
			.select({ id: incidents.id, title: incidents.title })
			.from(incidents)
			.where(
				central
					? isNull(incidents.deletedAt)
					: and(isNull(incidents.deletedAt), eq(incidents.hospitalId, user.hospitalId ?? -1))
			)
			.orderBy(desc(incidents.createdAt))
			.limit(30),
		db
			.select({ id: commitments.id, description: commitments.description })
			.from(commitments)
			.where(central ? undefined : eq(commitments.hospitalId, user.hospitalId ?? -1))
			.orderBy(desc(commitments.createdAt))
			.limit(30)
	]);

	return {
		conversations: convList,
		activeChat,
		recipients: recipientList,
		incidents: incidentList,
		commitments: commitmentList,
		canCreateGroup,
		q
	};
};

export const actions: Actions = {
	select: async ({ request, locals, cookies }) => {
		const actor = requirePermission(locals, 'messages:send');
		const formData = await request.formData();
		const convId = Number(formData.get('conversationId'));
		if (!Number.isInteger(convId) || !(await isConversationParticipant(actor.id, convId))) {
			error(403, 'No tienes acceso a esta conversación.');
		}
		cookies.set(ACTIVE_CHAT_COOKIE, String(convId), {
			path: '/mensajes',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev
		});
		return { success: true };
	},

	create: async ({ request, locals, cookies, getClientAddress }) => {
		const actor = requirePermission(locals, 'messages:send');
		const formData = await request.formData();

		const type = formData.get('type') === 'group' ? 'group' : 'direct';
		if (type === 'group' && !canCreateGroupConversation(actor)) {
			return fail(403, { error: 'No tienes permiso para crear conversaciones grupales.' });
		}

		const recipientIdsRaw = formData.getAll('recipientIds');
		const parsed = createConversationSchema.safeParse({
			type,
			subject: formData.get('subject'),
			recipientIds: recipientIdsRaw,
			initialMessage: formData.get('initialMessage'),
			incidentId: formData.get('incidentId'),
			commitmentId: formData.get('commitmentId')
		});

		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' });
		}

		const uniqueRecipients = [...new Set(parsed.data.recipientIds)].filter((id) => id !== actor.id);
		if (uniqueRecipients.length === 0) {
			return fail(400, { error: 'Selecciona al menos un destinatario distinto a tu usuario.' });
		}
		if (type === 'direct' && uniqueRecipients.length > 1) {
			return fail(400, { error: 'Un mensaje privado solo puede tener un destinatario.' });
		}

		const convId = db.transaction((tx) => {
			const conv = tx
				.insert(conversations)
				.values({
					type,
					subject: parsed.data.subject || null,
					createdBy: actor.id,
					hospitalId: actor.hospitalId,
					incidentId: parsed.data.incidentId,
					commitmentId: parsed.data.commitmentId
				})
				.returning({ id: conversations.id })
				.get();

			tx.insert(conversationParticipants)
				.values([
					{ conversationId: conv.id, userId: actor.id, participantRole: 'owner' },
					...uniqueRecipients.map((uid) => ({
						conversationId: conv.id,
						userId: uid,
						participantRole: 'member' as const
					}))
				])
				.run();

			tx.insert(messages)
				.values({
					conversationId: conv.id,
					senderId: actor.id,
					body: parsed.data.initialMessage
				})
				.run();

			notifyUsers(
				{
					userIds: uniqueRecipients,
					excludeUserId: actor.id,
					eventType: type === 'group' ? 'message.group' : 'message.direct',
					title:
						type === 'group'
							? `Nuevo comunicado grupal de ${actor.fullName}`
							: `Nuevo mensaje de ${actor.fullName}`,
					body: parsed.data.initialMessage,
					linkUrl: '/mensajes',
					entityType: 'conversation',
					entityId: conv.id
				},
				tx
			);

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: actor.hospitalId,
					action: `conversation.${type}.created`,
					entityType: 'conversation',
					entityId: conv.id,
					metadata: { recipientCount: uniqueRecipients.length },
					ipAddress: getClientAddress()
				},
				tx
			);

			return conv.id;
		});

		cookies.set(ACTIVE_CHAT_COOKIE, String(convId), {
			path: '/mensajes',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev
		});
		redirect(303, '/mensajes');
	},

	reply: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'messages:send');
		const formData = await request.formData();
		const convId = Number(formData.get('conversationId'));

		if (!Number.isInteger(convId) || !(await isConversationParticipant(actor.id, convId))) {
			error(403, 'No eres participante de esta conversación.');
		}

		const parsed = sendMessageSchema.safeParse({ body: formData.get('body') });
		if (!parsed.success) {
			return fail(400, { error: parsed.error.issues[0]?.message ?? 'Mensaje inválido.' });
		}

		const [conv] = await db
			.select({ type: conversations.type, hospitalId: conversations.hospitalId })
			.from(conversations)
			.where(eq(conversations.id, convId))
			.limit(1);
		if (!conv) error(404, 'Conversación no encontrada.');

		const participants = await db
			.select({ userId: conversationParticipants.userId })
			.from(conversationParticipants)
			.where(
				and(
					eq(conversationParticipants.conversationId, convId),
					ne(conversationParticipants.userId, actor.id)
				)
			);

		const msgId = db.transaction((tx) => {
			const msg = tx
				.insert(messages)
				.values({
					conversationId: convId,
					senderId: actor.id,
					body: parsed.data.body
				})
				.returning({ id: messages.id })
				.get();

			tx.update(conversations)
				.set({ updatedAt: new Date() })
				.where(eq(conversations.id, convId))
				.run();

			notifyUsers(
				{
					userIds: participants.map((p) => p.userId),
					excludeUserId: actor.id,
					eventType: conv.type === 'group' ? 'message.group' : 'message.direct',
					title: `Nuevo mensaje de ${actor.fullName}`,
					body: parsed.data.body,
					linkUrl: '/mensajes',
					entityType: 'conversation',
					entityId: convId
				},
				tx
			);

			return msg.id;
		});

		const file = formData.get('file');
		if (file instanceof File && file.size > 0) {
			const saved = await saveAttachment({
				actor,
				file,
				entityType: 'message',
				entityId: msgId,
				hospitalId: conv.hospitalId ?? actor.hospitalId,
				evidenceKind: 'otro',
				ipAddress: getClientAddress()
			});
			if (!saved.ok) {
				return fail(400, { error: `Mensaje enviado, pero el adjunto falló: ${saved.error}` });
			}
			db.insert(messageAttachments).values({ messageId: msgId, attachmentId: saved.id }).run();
		}

		return { success: true };
	},

	addParticipant: async ({ request, locals, getClientAddress }) => {
		const actor = requirePermission(locals, 'messages:send');
		if (!canCreateGroupConversation(actor)) {
			error(403, 'No tienes permiso para agregar participantes.');
		}

		const formData = await request.formData();
		const convId = Number(formData.get('conversationId'));
		const targetUserId = Number(formData.get('userId'));

		if (!Number.isInteger(convId) || !(await isConversationParticipant(actor.id, convId))) {
			error(403, 'No eres participante de esta conversación.');
		}
		if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
			return fail(400, { error: 'Usuario inválido.' });
		}

		db.transaction((tx) => {
			tx.insert(conversationParticipants)
				.values({ conversationId: convId, userId: targetUserId, participantRole: 'member' })
				.onConflictDoNothing()
				.run();

			notifyUsers(
				{
					userIds: [targetUserId],
					excludeUserId: actor.id,
					eventType: 'conversation.participant_added',
					title: 'Agregado a conversación grupal',
					body: `${actor.fullName} te agregó a una conversación institucional.`,
					linkUrl: '/mensajes',
					entityType: 'conversation',
					entityId: convId
				},
				tx
			);

			recordAudit(
				{
					actorUserId: actor.id,
					hospitalId: actor.hospitalId,
					action: 'conversation.participant_added',
					entityType: 'conversation',
					entityId: convId,
					metadata: { addedUserId: targetUserId },
					ipAddress: getClientAddress()
				},
				tx
			);
		});

		return { success: true };
	}
};
