import * as at from '#lib/atproto/apps.js';

export async function load({ url, parent }) {
	const { accounts } = await parent();
	const user = accounts.atproto;

	// streamed: the page must not wait on the PDS
	const private_count = user?.private_apps
		? at
				.list_private(url.origin, user, null)
				.then(({ total, capped }) => `${total}${capped ? '+' : ''}`)
				.catch(() => null)
		: Promise.resolve(null);

	return { private_count };
}
