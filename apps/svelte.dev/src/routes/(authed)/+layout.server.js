import * as session from '#lib/db/session.js';

export const prerender = false;

/**
 * @param {import('./$types').LayoutServerLoadEvent} arg0
 */
export async function load({ request }) {
	return {
		user: await session.from_cookie(request.headers.get('cookie'))
	};
}
