import type { AuthenticatedUser } from '#lib/server/auth/session';

declare global {
	namespace App {
		interface Locals {
			user: AuthenticatedUser | null;
			sessionId: string | null;
		}
	}
}

export {};
