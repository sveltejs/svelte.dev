import { browser } from '$app/env';
import { HttpError } from '#lib/apps.js';

// private apps need the tokens, which only the browser has: the server renders "loading"
export async function load({ data, parent }) {
	const { accounts } = await parent();
	const user = accounts.atproto;
	if (data.tab !== 'atproto-private' || !user?.private_apps) return { ...data, loading: false };
	if (!browser) {
		return { ...data, counts: { ...data.counts, 'atproto-private': '…' }, loading: true };
	}

	try {
		const { list_private } = await import('#lib/atproto/browser.js');
		const { apps, next, total, capped } = await list_private(user, data.search, data.offset);
		const counts = { ...data.counts, 'atproto-private': `${total}${capped ? '+' : ''}` };
		return { ...data, apps, next, counts, loading: false };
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
