// @ts-check
import { Jimp } from 'jimp';
import { is_blank, update_supporters } from './utils.js';

const repositories = ['svelte', 'kit', 'cli', 'vite-plugin-svelte', 'language-tools', 'ai-tools'];
const automated_accounts = new Set(['copilot', 'claude']);

/**
 * @typedef {{ login: string; avatar_url: string; contributions: number }} Contributor
 */

/**
 * @param {Contributor[][]} contributor_lists
 * @param {number} max
 */
function select_contributors(contributor_lists, max) {
	const lists = contributor_lists.map((contributors) =>
		contributors.filter(
			({ login }) => !login.includes('[bot]') && !automated_accounts.has(login.toLowerCase())
		)
	);
	const indices = lists.map(() => 0);
	const selected = [];
	const selected_logins = new Set();

	while (selected.length < max) {
		let advanced = false;

		for (let i = 0; i < lists.length && selected.length < max; i += 1) {
			while (indices[i] < lists[i].length) {
				const contributor = lists[i][indices[i]++];
				advanced = true;

				if (selected_logins.has(contributor.login)) continue;

				selected.push(contributor);
				selected_logins.add(contributor.login);
				break;
			}
		}

		if (!advanced) break;
	}

	return selected;
}

await update_supporters('contributors', async () => {
	const MAX = 48;
	const SIZE = 128;

	/** @type {Record<string, string>} */
	const headers = {};
	const { GITHUB_TOKEN, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = process.env;

	// GitHub CI automatically generates GITHUB_TOKEN
	if (GITHUB_TOKEN) {
		headers.authorization = `Bearer ${GITHUB_TOKEN}`;
	} else if (GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET) {
		headers.authorization = `Basic ${btoa(`${GITHUB_CLIENT_ID}:${GITHUB_CLIENT_SECRET}`)}`;
	}
	// if both are unavailable, fallback to GitHub's 60req/hour for anonymous users

	const contributor_lists = await Promise.all(
		repositories.map(async (repository) => {
			const contributors = [];
			let page = 1;

			while (true) {
				const params = new URLSearchParams({ per_page: '100', page: String(page++) });

				const url = `https://api.github.com/repos/sveltejs/${repository}/contributors?${params}`;
				const res = await fetch(url, { headers });
				if (!res.ok)
					throw new Error(`Could not load contributors for ${repository}: ${res.status}`);

				const list = await res.json();
				if (!Array.isArray(list)) throw new Error(`Expected an array for ${repository}`);
				if (list.length === 0) break;

				contributors.push(...list);
			}

			return contributors;
		})
	);

	const candidates = select_contributors(contributor_lists, Infinity);
	const authors = [];
	const images = [];

	for (const author of candidates) {
		console.log(`${authors.length + 1} / ${MAX}: ${author.login}`);

		const image_data = await fetch(author.avatar_url);
		const buffer = await image_data.arrayBuffer();
		const image = await Jimp.fromBuffer(buffer);

		image.resize({ w: SIZE, h: SIZE });

		if (is_blank(image)) {
			console.log(`Skipping ${author.login}: low-variance avatar`);
			continue;
		}

		authors.push(author);
		images.push(image);
		if (authors.length === MAX) break;
	}

	const sprite = new Jimp({ width: SIZE * authors.length, height: SIZE });
	for (let i = 0; i < images.length; i += 1) {
		sprite.composite(images[i], i * SIZE, 0);
	}

	const str = `[\n\t${authors.map((a) => `'${a.login}'`).join(',\n\t')}\n]`;

	return { sprite, list: `export default ${str};` };
});
