import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import {
	SESSION_COOKIE_NAME,
	deleteSessionCookie,
	validateSessionToken
} from '#lib/server/auth/session';

function applySecurityHeaders(response: Response): Response {
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	return response;
}

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE_NAME);

	if (!token) {
		event.locals.user = null;
		event.locals.sessionId = null;
		return applySecurityHeaders(await resolve(event));
	}

	const session = await validateSessionToken(token);
	if (!session) {
		deleteSessionCookie(event.cookies);
		event.locals.user = null;
		event.locals.sessionId = null;
		return applySecurityHeaders(await resolve(event));
	}

	event.locals.user = session.user;
	event.locals.sessionId = session.sessionId;
	return applySecurityHeaders(await resolve(event));
};

export const handleError: HandleServerError = async ({ error }) => {
	console.error(error);
	return {
		message: 'Ocurrió un error interno en el servidor. Intenta nuevamente.'
	};
};
