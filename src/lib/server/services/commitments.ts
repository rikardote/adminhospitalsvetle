import { hasPermission, isCentralAdmin } from '#lib/server/auth/rbac';
import type { AuthenticatedUser } from '#lib/server/auth/session';
import type { CommitmentDirection, CommitmentStatus } from '#lib/server/db/schema/commitments';

export interface CommitmentPolicyTarget {
	hospitalId: number | null;
	assignedUserId: number | null;
	status: CommitmentStatus;
	dueDate: Date;
}

export function isCommitmentOverdue(
	commitment: Pick<CommitmentPolicyTarget, 'status' | 'dueDate'>,
	now: Date = new Date()
): boolean {
	if (commitment.status === 'cumplido' || commitment.status === 'cancelado') {
		return false;
	}
	return commitment.dueDate.getTime() < now.getTime();
}

export function isCommitmentDueSoon(
	commitment: Pick<CommitmentPolicyTarget, 'status' | 'dueDate'>,
	days: number = 3,
	now: Date = new Date()
): boolean {
	if (commitment.status === 'cumplido' || commitment.status === 'cancelado') {
		return false;
	}
	const diff = commitment.dueDate.getTime() - now.getTime();
	return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
}

export function canCreateCommitment(
	user: AuthenticatedUser,
	direction: CommitmentDirection
): { allowed: boolean; reason?: string } {
	if (isCentralAdmin(user)) {
		return { allowed: true };
	}

	if (direction === 'ascendente' && hasPermission(user, 'commitments:create_upward')) {
		return { allowed: true };
	}

	if (direction === 'descendente' && hasPermission(user, 'commitments:create_downward')) {
		return { allowed: true };
	}

	return {
		allowed: false,
		reason: 'Solo administración central puede emitir compromisos descendentes o internos.'
	};
}

export function canAccessCommitment(
	user: AuthenticatedUser,
	commitment: Pick<CommitmentPolicyTarget, 'hospitalId' | 'assignedUserId'>
): boolean {
	if (isCentralAdmin(user)) return true;
	if (commitment.assignedUserId !== null && commitment.assignedUserId === user.id) return true;
	if (user.hospitalId !== null && commitment.hospitalId === user.hospitalId) return true;
	return false;
}

export function canUpdateCommitment(
	user: AuthenticatedUser,
	commitment: Pick<CommitmentPolicyTarget, 'hospitalId' | 'assignedUserId' | 'status'>
): boolean {
	if (commitment.status === 'cancelado') return false;
	if (isCentralAdmin(user)) return true;
	if (!hasPermission(user, 'commitments:read')) return false;
	return canAccessCommitment(user, commitment);
}
