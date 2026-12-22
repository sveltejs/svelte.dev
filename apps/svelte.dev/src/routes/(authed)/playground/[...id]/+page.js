import { browser } from '$app/env';
import { HttpError } from '#lib/apps.js';
import { to_components } from '#lib/files.js';
import { error } from '@sveltejs/kit';

/** @param {import('#lib/db/types.d.ts').AtprotoSessionUser | null} user @param {string} id */
async function read_private(user, id) {
	if (!user) error(404);
	// the tokens are in the browser: the server renders the page around the app
	if (!browser) return { id, name: '', owner: user.did, private: true, components: [] };

	const at = await import('#lib/atproto/browser.js');
	const app = await at.read_private(user, id).catch((e) => {
		if (!(e instanceof HttpError) || e.status !== 401) throw e;
		error(401, 'Your Atmosphere session expired. Log in again from Accounts.');
	});
	if (!app) error(404);

	const { files, ...rest } = app;
	return { ...rest, components: to_components(files) };
}

export async function load({ data, url, params, parent }) {
	const { accounts } = await parent();
	const gist = data.gist ?? (await read_private(accounts.atproto, params.id));

	// initialize vim with the search param
	const vim_search_params = url.searchParams.get('vim');
	let vim = vim_search_params !== null && vim_search_params !== 'false';
	// when in the browser check if there's a local storage entry and eventually override
	// vim if there's not a search params otherwise update the local storage
	if (browser) {
		try {
			const vim_local_storage = window.localStorage.getItem('svelte:vim-enabled');
			if (vim_search_params !== null) {
				window.localStorage.setItem('svelte:vim-enabled', vim.toString());
			} else if (vim_local_storage) {
				vim = vim_local_storage !== 'false';
			}
		} catch {
			// localStorage access disabled
		}
	}
	return { ...data, gist, vim };
}
