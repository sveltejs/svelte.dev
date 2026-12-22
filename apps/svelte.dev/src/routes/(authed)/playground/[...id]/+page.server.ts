import { api_url } from '#lib/apps.js';
import * as account from '#lib/atproto/account.js';
import { error } from '@sveltejs/kit';
import type { Examples } from '../api/examples/all.json/+server.js';

export async function load({ fetch, params, cookies }) {
	const examples_res = fetch('/playground/api/examples/all.json').then((r) => r.json());
	const url = api_url(params.id);
	if (!url) error(404);

	const res = await fetch(url);

	// maybe one of the viewer's private apps: only their browser can tell (+page.js)
	const viewer = account.read(cookies);
	const maybe_private =
		res.status === 404 && !!viewer?.private_apps && params.id.startsWith(`${viewer.handle}/`);

	if (!res.ok && !maybe_private) {
		error(res.status);
	}

	const [gist, examples] = await Promise.all([
		maybe_private ? null : res.json(),
		examples_res as Promise<Examples>
	]);

	return {
		gist,
		examples: examples
			.filter((section) => !section.title.includes('Embeds'))
			.map((section) => ({
				title: section.title,
				examples: section.examples.map((example) => ({
					title: example.title,
					slug: example.slug
				}))
			}))
	};
}
