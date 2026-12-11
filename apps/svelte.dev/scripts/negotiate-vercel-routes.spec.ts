import { expect, test } from 'vitest';
import { negotiate_routes } from './negotiate-vercel-routes.js';

type Route = Parameters<typeof negotiate_routes>[0][number];

const original: Route[] = [
	{ src: '.*', continue: true, transforms: [] },
	{ src: '^(/docs/svelte/[^/.?]+)$', dest: '$1/' },
	{ handle: 'filesystem' },
	{ src: '/.*', dest: '/![-]/catchall' }
];

function route(pathname: string, accept: string) {
	const headers: Record<string, string> = {};

	for (const { src, has = [], missing = [], ...rest } of negotiate_routes(original)) {
		const captures = src && new RegExp(src).exec(pathname);
		if (!captures) continue;

		const matches = ({ value }: { value: string }) => new RegExp(value).test(accept);
		if (!has.every(matches) || missing.some(matches)) continue;

		Object.assign(headers, rest.headers);
		if (rest.continue) continue;

		return { dest: rest.dest?.replace(/\$(\d)/g, (_, i) => captures[i]), headers };
	}
}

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
	expect(route('/docs/svelte/overview', accept)).toEqual({
		dest: expected ? '/docs/svelte/overview.md' : '/docs/svelte/overview/',
		headers: { Vary: 'Accept' }
	});
});

test.each([
	'/docs/svelte/overview.md',
	'/docs/svelte/overview/',
	'/docs/svelte/llms.txt',
	'/docs/kit/modules',
	'/docs/svelte',
	'/blog/whats-new'
])('%s is not negotiated', (pathname) => {
	expect(route(pathname, 'text/markdown')?.dest).not.toMatch(/\.md$/);
	expect(route(pathname, 'text/markdown')?.headers).toEqual({});
});

test('keeps the adapter routes in order', () => {
	const routes = negotiate_routes(original);
	expect(routes[0]).toBe(original[0]);
	expect(routes.filter((route) => original.includes(route))).toEqual(original);
});
