import { expect, test } from 'vitest';
import middleware from './middleware.ts';

function request(accept: string) {
	return middleware(
		new Request('https://svelte.dev/docs/svelte/overview', { headers: { accept } })
	);
}

test('rewrites to the Markdown version when it is preferred', () => {
	const response = request('text/markdown');
	expect(response.headers.get('x-middleware-rewrite')).toBe(
		'https://svelte.dev/docs/svelte/overview.md'
	);
	expect(response.headers.get('vary')).toBe('Accept');
});

test.each(['text/html, text/markdown;q=0.5', '*/*', 'image/png'])(
	'passes %s through to the HTML',
	(accept) => {
		const response = request(accept);
		expect(response.headers.get('x-middleware-next')).toBe('1');
		expect(response.headers.has('x-middleware-rewrite')).toBe(false);
		expect(response.headers.get('vary')).toBe('Accept');
	}
);
