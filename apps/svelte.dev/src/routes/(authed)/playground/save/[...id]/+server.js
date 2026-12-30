import * as gist from '#lib/db/gist.js';
import * as session from '#lib/db/session.js';
import { error } from '@sveltejs/kit';

/**
 * @type {import('./$types').RequestHandler}
 */
// TODO reimplement as an action
export async function PUT({ params, request }) {
	const user = await session.from_cookie(request.headers.get('cookie'));
	if (!user) error(401, 'Unauthorized');

	const body = await request.json();
	await gist.update(user, params.id, body);

	return new Response(undefined, { status: 204 });
}
