import * as gist from '#lib/db/gist.js';
import * as at from '#lib/atproto/apps.js';
import { is_destination } from '#lib/destination.js';

/** @typedef {'unavailable' | null} ListError */
/** @typedef {{ apps: Array<{ id: string, name: string }>, next: number | null, total?: number, capped?: boolean }} Page */

/**
 * @param {Promise<Page> | null} promise
 * @returns {Promise<{ page: Page | null, error: ListError }>}
 */
async function attempt(promise) {
	if (!promise) return { page: null, error: null };
	try {
		return { page: await promise, error: null };
	} catch (e) {
		console.warn(`apps list: ${/** @type {Error} */ (e).message}`);
		return { page: null, error: 'unavailable' };
	}
}

/** @param {Page | null} page @param {ListError} error */
function count(page, error) {
	if (error) return '?';
	if (!page) return '0';
	return `${page.total ?? page.apps.length}${page.capped || (page.total === undefined && page.next !== null) ? '+' : ''}`;
}

export async function load({ url, parent }) {
	const search = url.searchParams.get('search');
	// garbage or negative: first page, not an empty one
	const offset = Math.max(0, parseInt(url.searchParams.get('offset') ?? '') || 0);

	const { accounts, destination } = await parent();

	const tab_param = url.searchParams.get('tab');
	// an unavailable tab still opens: it explains how to enable it
	const tab = is_destination(tab_param) ? tab_param : (destination ?? 'atproto-public');

	// atproto lists are walked whole anyway, so they double as counts
	const [github, atproto] = await Promise.all([
		attempt(
			accounts.github
				? gist
						.list(accounts.github, { offset: tab === 'github' ? offset : 0, search })
						.then(({ gists, next }) => ({ apps: gists, next }))
				: null
		),
		attempt(
			accounts.atproto
				? at.list(
						accounts.atproto.did,
						search,
						tab === 'atproto-public' ? offset : 0,
						accounts.atproto.did
					)
				: null
		)
	]);

	const results = { github, 'atproto-public': atproto };
	// +page.ts lists the private ones
	const { page, error } = tab === 'atproto-private' ? { page: null, error: null } : results[tab];

	return {
		apps: page?.apps ?? [],
		next: page?.next ?? null,
		error,
		search,
		offset,
		tab,
		/** @type {Record<string, string>} */
		counts: Object.fromEntries(
			Object.entries(results).map(([id, r]) => [id, count(r.page, r.error)])
		)
	};
}
