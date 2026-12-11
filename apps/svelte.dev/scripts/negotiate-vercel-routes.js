// @ts-check
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/**
 * @typedef {{ type: 'header', key: string, value: string }} Condition
 * @typedef {{ src?: string, dest?: string, headers?: Record<string, string>, continue?: boolean, has?: Condition[], missing?: Condition[], [key: string]: unknown }} Route
 */

// `/docs/kit/modules` is a page of links to moved docs with no `.md` version
const page = '^/docs/([^/.]+)/((?!modules$)[^/.]+)$';

/** @param {string} value */
const accept = (value) => /** @type {Condition} */ ({ type: 'header', key: 'accept', value });

/** @param {string} params */
const markdown = (params) => `^(.*,)?\\s*text/markdown\\s*${params}\\s*(,.*)?$`;

/**
 * each entry is a case where the `Accept` header prefers Markdown to HTML
 * the CDN matches patterns and cannot compare two q-values
 * which leaves `text/markdown;q=0.9, text/html;q=0.8` served as HTML
 * @type {Array<Pick<Route, 'has' | 'missing'>>}
 */
export const prefers_markdown = [
	// at q=1 nothing outranks it and it wins a tie because it was named
	{ has: [accept(markdown('(;\\s*q=1(\\.0*)?)?'))] },
	// at a lower nonzero q it only wins when no range covers HTML
	{
		has: [accept(markdown(';\\s*q=0\\.\\d*[1-9]\\d*'))],
		missing: [accept('^.*(text/html|text/\\*|\\*/\\*).*$')]
	}
];

/**
 * rewrites in vercel.ts lose to the prerendered HTML so these go ahead of the filesystem
 * @param {Route[]} routes
 * @returns {Route[]}
 */
export function negotiate_routes(routes) {
	// the adapter's leading `continue` routes must still run first
	let index = routes.findIndex((route) => !route.continue);
	if (index === -1) index = routes.length;

	return [
		...routes.slice(0, index),
		{ src: page, headers: { Vary: 'Accept' }, continue: true },
		...prefers_markdown.map((conditions) => ({ src: page, ...conditions, dest: '/docs/$1/$2.md' })),
		...routes.slice(index)
	];
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
	const file = process.argv[2] ?? new URL('../.vercel/output/config.json', import.meta.url);
	const config = JSON.parse(readFileSync(file, 'utf8'));
	config.routes = negotiate_routes(config.routes);
	writeFileSync(file, `${JSON.stringify(config, null, '\t')}\n`);
	console.info('[vercel] Added content negotiation routes for docs pages');
}
