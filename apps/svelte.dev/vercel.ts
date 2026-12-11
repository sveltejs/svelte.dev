import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { routes, type VercelConfig, type HeaderRule } from '@vercel/config/v1';

const domain = 'https://svelte.dev';
const project_directory = existsSync(join(process.cwd(), 'content', 'docs'))
	? process.cwd()
	: join(process.cwd(), 'apps', 'svelte.dev');
const docs_directory = join(project_directory, 'content', 'docs');

/** Vercel interpolates `$`-variables like `$host` in route values */
function escape_value(pathname: string): string {
	return pathname.replace(/\$/g, '%24');
}

export function create_llms_canonical(directory = docs_directory): HeaderRule[] {
	return readdirSync(directory, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'index.md')
		.map((entry) => {
			const relative_path = `${entry.parentPath.slice(directory.length + 1)}/${entry.name}`;
			const [topic, section, file, extra] = relative_path.split('/');

			if (!topic || !section || !file || extra) return null;

			const page = file.replace(/^\d+-/, '').replace(/\.md$/, '');
			const canonical = `${domain}/docs/${topic}/${page}`;

			return routes.header(`/docs/${topic}/${page}.md`, [
				{ key: 'Link', value: `<${escape_value(canonical)}>; rel="canonical"` }
			]);
		})
		.filter((header) => header !== null)
		.sort((a, b) => a.source.localeCompare(b.source));
}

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
		...renamed_docs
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
		...create_llms_canonical()
	],
	...(process.env.VERCEL_GIT_COMMIT_REF === 'main'
		? { git: { deploymentEnabled: { next: false } } }
		: {})
};
