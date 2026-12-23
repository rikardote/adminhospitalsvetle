import { and, count, eq, isNull, ne } from 'drizzle-orm';
import { db } from '#lib/server/db';
import { conversationParticipants, messageReads, messages } from '#lib/server/db/schema';
import { hasPermission, isCentralAdmin } from '#lib/server/auth/rbac';
import type { AuthenticatedUser } from '#lib/server/auth/session';

export function canCreateGroupConversation(user: AuthenticatedUser): boolean {
	return isCentralAdmin(user) || hasPermission(user, 'messages:create_group');
}

export async function isConversationParticipant(
	userId: number,
	conversationId: number
): Promise<boolean> {
	const rows = await db
		.select({ userId: conversationParticipants.userId })
		.from(conversationParticipants)
		.where(
			and(
				eq(conversationParticipants.conversationId, conversationId),
				eq(conversationParticipants.userId, userId)
			)
		)
		.limit(1);

	return rows.length > 0;
}

export async function getUnreadMessageCount(userId: number): Promise<number> {
	const [row] = await db
		.select({ total: count() })
		.from(messages)
		.innerJoin(
			conversationParticipants,
			and(
				eq(messages.conversationId, conversationParticipants.conversationId),
				eq(conversationParticipants.userId, userId)
			)
		)
		.leftJoin(
			messageReads,
			and(eq(messages.id, messageReads.messageId), eq(messageReads.userId, userId))
		)
		.where(
			and(
				eq(messages.isActive, true),
				ne(messages.senderId, userId),
				isNull(messageReads.messageId)
			)
		);

	return row?.total ?? 0;
}
