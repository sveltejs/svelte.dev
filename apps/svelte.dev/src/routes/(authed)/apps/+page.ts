import { browser } from '$app/env';
import { HttpError } from '#lib/apps.js';

// shown until the next answer, so changing tabs does not blink. Only the browser ever sets it
let last_count = '…';

// private apps need the tokens, which only the browser has: the server renders "loading"
export async function load({ data, parent }) {
	const { accounts } = await parent();
	const user = accounts.atproto;
	if (!user?.private_apps) return { ...data, loading: false };

	const on_private = data.tab === 'atproto-private';
	const counts = { ...data.counts, 'atproto-private': last_count };
	if (!browser) return { ...data, counts, loading: on_private };

	const listing = import('#lib/atproto/browser.js')
		.then(({ list_private }) => list_private(user, data.search, on_private ? data.offset : 0))
		.then((page) => {
			last_count = `${page.total}${page.capped ? '+' : ''}`;
			return { ...page, count: last_count };
		});

	if (!on_private) {
		// not awaited: the other tabs work without it
		const private_count = listing.then(
			({ count }) => count,
			() => '?'
		);
		return { ...data, counts, private_count, loading: false };
	}

	try {
		const { apps, next, count } = await listing;
		return {
			...data,
			apps,
			next,
			counts: { ...counts, 'atproto-private': count },
			loading: false
		};
	} catch (e) {
		console.warn(e);
		const expired = e instanceof HttpError && e.status === 401;
		return {
			...data,
			error: expired ? ('session' as const) : ('unavailable' as const),
			loading: false
		};
	}
}
