import { redirect } from '@sveltejs/kit';

/**
 * @param {import('./$types').PageLoadEvent} arg0
 */
export function load({ url }) {
	const query = url.searchParams;
	const gist = query.get('gist');
	const example = query.get('example');
	const version = query.get('version');
	const vim = query.get('vim');

	// redirect to v2 REPL if appropriate
	if (version && /^[^>]?[12]/.test(version)) {
		redirect(302, `https://v2.svelte.dev/repl?${query}`, { external: true });
	}

	const id = gist || example || 'hello-world';
	// we need to filter out null values
	const q = new URLSearchParams();
	if (version) q.set('version', version);
	if (vim) q.set('vim', vim);
	if (!gist && !example) q.set('show', 'input'); // show input screen on mobile if navigating via `/playground`
	redirect(301, `/playground/${id}?${q}`);
}
