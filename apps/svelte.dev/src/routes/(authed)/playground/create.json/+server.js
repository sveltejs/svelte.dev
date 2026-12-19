import * as gist from '#lib/db/gist.js';
import * as session from '#lib/db/session.js';
import { error, json } from '@sveltejs/kit';

/**
 * @type {import('./$types').RequestHandler}
 */
export async function POST({ request }) {
	const user = await session.from_cookie(request.headers.get('cookie'));
	if (!user) error(401);

	const body = await request.json();
	const result = await gist.create(user, body);

	// normalize id
	result.id = result.id.replace(/-/g, '');

	return json(result, {
		status: 201
	});
}
