import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { routes, type Condition, type VercelConfig, type HeaderRule } from '@vercel/config/v1';

const domain = 'https://svelte.dev';
const project_directory = existsSync(join(process.cwd(), 'content', 'docs'))
	? process.cwd()
	: join(process.cwd(), 'apps', 'svelte.dev');
const docs_directory = join(project_directory, 'content', 'docs');

/** Vercel interpolates `$`-variables like `$host` in route values */
function escape_value(pathname: string): string {
	return pathname.replace(/\$/g, '%24');
}

export function create_docs_headers(directory = docs_directory): HeaderRule[] {
	return readdirSync(directory, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'index.md')
		.flatMap((entry) => {
			const relative_path = `${entry.parentPath.slice(directory.length + 1)}/${entry.name}`;
			const [topic, section, file, extra] = relative_path.split('/');

			if (!topic || !section || !file || extra) return [];

			const page = file.replace(/^\d+-/, '').replace(/\.md$/, '');
			const pathname = `/docs/${topic}/${page}`;
			const url = `${domain}${pathname}`;

			return [
				routes.header(pathname, [
					{
						key: 'Link',
						value: `<${escape_value(`${url}.md`)}>; rel="alternate"; type="text/markdown"`
					}
				]),
				routes.header(`${pathname}.md`, [
					{
						key: 'Link',
						value: `<${escape_value(url)}>; rel="canonical"`
					}
				])
			];
		})
		.sort((a, b) => a.source.localeCompare(b.source));
}

// `/docs/kit/modules` is a page of links to moved docs with no `.md` version
const docs_page = '/docs/:topic/:page((?!modules$)[^/.]+)';
const accept = (re: string): Condition => ({ type: 'header', key: 'accept', value: { re } });
const markdown = (params: string) => `^(.*,)?\\s*text/markdown\\s*${params}\\s*(,.*)?$`;

/**
 * each entry is a case where the `Accept` header prefers Markdown to HTML
 * the CDN matches patterns and cannot compare two q-values
 * which leaves `text/markdown;q=0.9, text/html;q=0.8` served as HTML
 */
export const prefers_markdown: Array<{ has: Condition[]; missing?: Condition[] }> = [
	// at q=1 nothing outranks it and it wins a tie because it was named
	{ has: [accept(markdown('(;\\s*q=1(\\.0*)?)?'))] },
	// at a lower nonzero q it only wins when no range covers HTML
	{
		has: [accept(markdown(';\\s*q=0\\.\\d*[1-9]\\d*'))],
		missing: [accept('^.*(text/html|text/\\*|\\*/\\*).*$')]
	}
];

// the hook has the same redirects because prerendering follows links to the old URLs
const renamed_docs = [
	{ source: '/docs/mcp/:path+', destination: '/docs/ai/:path+', permanent: true },
	...Object.entries({
		'/docs/kit/assets': '/docs/kit/images',
		'/docs/kit/configuration': '/docs/kit/@sveltejs-kit-vite',
		'/docs/ai/plugin': '/docs/ai/claude-plugin',
		'/docs/ai/opencode-subagent': '/docs/ai/subagent',
		'/docs/cli/mcp': '/docs/cli/ai-tools'
	}).map(([source, destination]) => ({ source, destination, permanent: false }))
];

export const config: VercelConfig = {
	rewrites: [
		routes.rewrite(
			'/opencode/schema.json',
			'https://raw.githubusercontent.com/sveltejs/ai-tools/refs/heads/main/packages/opencode/schema.json'
		),
		routes.rewrite(
			'/pi/schema.json',
			'https://raw.githubusercontent.com/sveltejs/ai-tools/refs/heads/main/packages/pi/schema.json'
		)
	],
	redirects: [
		// Vercel also serves static files with a trailing slash, bypassing the canonical headers
		{ source: '/docs/:topic/:page.md/', destination: '/docs/:topic/:page.md', permanent: true },
		// these come first so that an old URL reaches its new name before the `.md` redirect
		...renamed_docs,
		// a rewrite would lose to the prerendered HTML
		...prefers_markdown.map((conditions) => ({
			source: docs_page,
			destination: '/docs/:topic/:page.md',
			permanent: false,
			...conditions
		}))
	],
	headers: [
		...(process.env.VERCEL_GIT_COMMIT_REF === 'main'
			? []
			: [routes.header('/(.*)', [{ key: 'X-Robots-Tag', value: 'noindex' }])]),
		routes.header('/_app/immutable/workers/(.*)', [
			{ key: 'cross-origin-opener-policy', value: 'same-origin' },
			{ key: 'cross-origin-embedder-policy', value: 'require-corp' },
			{ key: 'cross-origin-resource-policy', value: 'cross-origin' }
		]),
		routes.header('/tutorial/kit/(.*)', [
			{ key: 'cross-origin-opener-policy', value: 'same-origin' },
			{ key: 'cross-origin-embedder-policy', value: 'require-corp' },
			{ key: 'cross-origin-resource-policy', value: 'cross-origin' }
		]),
		...create_docs_headers(),
		routes.header(docs_page, [{ key: 'Vary', value: 'Accept' }])
	],
	...(process.env.VERCEL_GIT_COMMIT_REF === 'main'
		? { git: { deploymentEnabled: { next: false } } }
		: {})
};
