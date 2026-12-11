import { expect, test } from 'vitest';
import middleware from './middleware.ts';

test.each([
	[null, 'html'],
	['', 'html'],
	['*/*', 'html'],
	['text/*', 'html'],
	['text/html', 'html'],
	['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'html'],
	['text/markdown', 'markdown'],
	['TEXT/Markdown', 'markdown'],
	['text/markdown, */*;q=0.1', 'markdown'],
	['text/html, text/markdown;q=0.5', 'html'],
	['text/html;q=0.5, text/markdown', 'markdown'],
	['text/html;q=0.8, text/markdown;q=0.9', 'markdown'],
	['text/html, text/markdown', 'markdown'],
	['text/markdown;q=0.7, */*;q=0.7', 'markdown'],
	['text/html;q=0.7, text/*;q=0.7', 'html'],
	['*/*, text/markdown;q=0', 'html'],
	['text/*;q=0.2, text/html;q=0, text/markdown;q=0.1', 'markdown'],
	['text/html;q=0, */*', 'markdown'],
	['image/png', 'html'],
	['application/json, image/*;q=0.5', 'html'],
	['text/html;q=0, text/markdown;q=0', 'html'],
	['text/html;q=0', 'html']
] as const)('Accept: %j serves %s', (accept, expected) => {
	const headers = new Headers(accept === null ? {} : { accept });
	const response = middleware(new Request('https://svelte.dev/docs/svelte/overview', { headers }));

	expect(response.headers.get('vary')).toBe('Accept');
	expect(response.headers.get('x-middleware-rewrite')).toBe(
		expected === 'markdown' ? 'https://svelte.dev/docs/svelte/overview.md' : null
	);
	expect(response.headers.get('x-middleware-next')).toBe(expected === 'markdown' ? null : '1');
});

test.each(['/docs/kit/modules', '/docs/svelte/overview/'])(
	'%s has no Markdown version',
	(pathname) => {
		const headers = { accept: 'text/markdown' };
		const response = middleware(new Request(`https://svelte.dev${pathname}`, { headers }));

		expect(response.headers.get('x-middleware-next')).toBe('1');
		expect(response.headers.get('x-middleware-rewrite')).toBe(null);
	}
);
