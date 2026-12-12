import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';
import { routes } from '@vercel/config/v1';
import { create_docs_headers, prefers_markdown } from './vercel.ts';

afterEach(() => {
	vi.unstubAllEnvs();
	vi.resetModules();
});

test('generates link headers for doc pages and per-document markdown routes', () => {
	const directory = mkdtempSync(join(tmpdir(), 'svelte-dev-vercel-'));
	mkdirSync(join(directory, 'svelte', '01-introduction'), { recursive: true });
	mkdirSync(join(directory, 'kit', '20-core-concepts'), { recursive: true });
	mkdirSync(join(directory, 'kit', '20-core-concepts', '.generated'), { recursive: true });
	mkdirSync(join(directory, 'svelte', '02-runes'), { recursive: true });
	mkdirSync(join(directory, 'svelte', '99-legacy'), { recursive: true });
	writeFileSync(join(directory, 'svelte', '01-introduction', '02-getting-started.md'), '');
	writeFileSync(join(directory, 'kit', '20-core-concepts', '60-remote-functions.md'), '');
	writeFileSync(join(directory, 'svelte', '01-introduction', 'index.md'), '');
	writeFileSync(join(directory, 'kit', '20-core-concepts', '.generated', 'reference.md'), '');
	writeFileSync(join(directory, 'svelte', '02-runes', '08-$host.md'), '');
	writeFileSync(join(directory, 'svelte', '99-legacy', '21-legacy-$$slots.md'), '');

	const headers = create_docs_headers(directory);

	expect(headers).toEqual([
		routes.header('/docs/kit/remote-functions', [
			{
				key: 'Link',
				value:
					'<https://svelte.dev/docs/kit/remote-functions.md>; rel="alternate"; type="text/markdown"'
			}
		]),
		routes.header('/docs/kit/remote-functions.md', [
			{
				key: 'Link',
				value: '<https://svelte.dev/docs/kit/remote-functions>; rel="canonical"'
			}
		]),
		routes.header('/docs/svelte/$host', [
			{
				key: 'Link',
				value: '<https://svelte.dev/docs/svelte/%24host.md>; rel="alternate"; type="text/markdown"'
			}
		]),
		routes.header('/docs/svelte/$host.md', [
			{
				key: 'Link',
				value: '<https://svelte.dev/docs/svelte/%24host>; rel="canonical"'
			}
		]),
		routes.header('/docs/svelte/getting-started', [
			{
				key: 'Link',
				value:
					'<https://svelte.dev/docs/svelte/getting-started.md>; rel="alternate"; type="text/markdown"'
			}
		]),
		routes.header('/docs/svelte/getting-started.md', [
			{
				key: 'Link',
				value: '<https://svelte.dev/docs/svelte/getting-started>; rel="canonical"'
			}
		]),
		routes.header('/docs/svelte/legacy-$$slots', [
			{
				key: 'Link',
				value:
					'<https://svelte.dev/docs/svelte/legacy-%24%24slots.md>; rel="alternate"; type="text/markdown"'
			}
		]),
		routes.header('/docs/svelte/legacy-$$slots.md', [
			{
				key: 'Link',
				value: '<https://svelte.dev/docs/svelte/legacy-%24%24slots>; rel="canonical"'
			}
		])
	]);

	for (const rule of headers) {
		expect(rule.headers.every(({ value }) => !value.includes('$'))).toBe(true);
	}
});

test('preserves existing Vercel configuration and generates unique rules within the limit', async () => {
	vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'main');
	vi.resetModules();
	const { config } = await import('./vercel.ts');

	expect(config.rewrites).toEqual([
		routes.rewrite(
			'/opencode/schema.json',
			'https://raw.githubusercontent.com/sveltejs/ai-tools/refs/heads/main/packages/opencode/schema.json'
		),
		routes.rewrite(
			'/pi/schema.json',
			'https://raw.githubusercontent.com/sveltejs/ai-tools/refs/heads/main/packages/pi/schema.json'
		)
	]);

	expect(config.redirects![0]).toEqual({
		source: '/docs/:topic/:page.md/',
		destination: '/docs/:topic/:page.md',
		permanent: true
	});
	const sources = config.redirects!.map((redirect) => redirect.source);
	expect(sources.indexOf('/docs/kit/assets')).toBeLessThan(
		sources.indexOf('/docs/:topic/:page((?!modules$)[^/.]+)')
	);
	expect(config.redirects).toContainEqual({
		source: '/docs/kit/assets',
		destination: '/docs/kit/images',
		permanent: false
	});

	expect(config.git).toEqual({ deploymentEnabled: { next: false } });

	const doc_headers = config.headers!.slice(2);
	expect(doc_headers.length).toBeGreaterThan(0);
	expect(config.headers!.length).toBeLessThanOrEqual(2048);
	expect(new Set(doc_headers.map((header) => header.source)).size).toBe(doc_headers.length);
	expect(doc_headers.some((header) => header.source === '/docs/svelte/llms.txt')).toBe(false);
	expect(doc_headers.some((header) => header.source === '/docs/svelte.md')).toBe(false);
	expect(doc_headers.some((header) => header.source === '/docs/svelte')).toBe(false);
	expect(doc_headers.some((header) => header.source === '/docs/svelte/getting-started')).toBe(true);
	expect(doc_headers.some((header) => header.source === '/docs/svelte/getting-started.md')).toBe(
		true
	);
});

test.each(['main', 'feature'])(
	'only emits nonempty header rules on %s and limits noindex to previews',
	async (branch) => {
		vi.stubEnv('VERCEL_GIT_COMMIT_REF', branch);
		vi.resetModules();
		const { config } = await import('./vercel.ts');

		// Vercel converts these arrays to route header objects, which must have at
		// least one property. An empty production rule fails patchBuild validation.
		for (const rule of config.headers!) {
			expect(rule.headers.length).toBeGreaterThan(0);
		}

		const noindex = config.headers!.filter((rule) =>
			rule.headers.some((header) => header.key === 'X-Robots-Tag')
		);
		expect(noindex).toEqual(
			branch === 'main' ? [] : [routes.header('/(.*)', [{ key: 'X-Robots-Tag', value: 'noindex' }])]
		);
	}
);

test('disables next deployments only when the current branch is main', async () => {
	vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'main');
	vi.resetModules();
	expect((await import('./vercel.ts')).config.git).toEqual({ deploymentEnabled: { next: false } });

	vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'feature');
	vi.resetModules();
	expect((await import('./vercel.ts')).config).not.toHaveProperty('git');
});

test.each([
	['*/*', false],
	['text/*', false],
	['text/html', false],
	['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', false],
	['image/png', false],
	['text/markdown', true],
	['text/markdown, */*;q=0.1', true],
	['text/markdown;q=1.0, text/html', true],
	['text/html, text/markdown', true],
	['text/html;q=0.9, text/markdown, */*;q=0.8', true],
	['text/html, text/markdown;q=0.5', false],
	['text/markdown;q=0.5', true],
	['application/json, text/markdown;q=0.5', true],
	['text/markdown;q=0.5, */*;q=0.1', false],
	['text/markdown;q=0', false],
	['text/markdown;q=0.0, image/png', false],
	['text/x-markdown', false],
	['text/markdown-extra', false]
])('Accept: %s prefers Markdown: %s', (accept, expected) => {
	const matches = (condition: (typeof prefers_markdown)[number]['has'][number]) =>
		'key' in condition &&
		typeof condition.value === 'object' &&
		new RegExp(condition.value.re!).test(accept);

	expect(
		prefers_markdown.some(({ has, missing = [] }) => has.every(matches) && !missing.some(matches))
	).toBe(expected);
});
