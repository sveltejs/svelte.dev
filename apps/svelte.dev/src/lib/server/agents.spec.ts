import { expect, test } from 'vitest';
import { negotiate_error_content_type } from './agents.ts';

const html = (status = 404) =>
	new Response('<h1>Not found!</h1>', {
		status,
		headers: { 'content-type': 'text/html', 'content-length': '19' }
	});

const request = (accept: string) => new Request('https://svelte.dev/nope', { headers: { accept } });

test('Markdown 404 explains the error and links to the docs', async () => {
	const response = negotiate_error_content_type(
		html(),
		request('text/markdown, text/html, */*'),
		'/nope'
	);
	const body = await response.text();

	expect(response.status).toBe(404);
	expect(response.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
	expect(response.headers.get('vary')).toBe('Accept');
	expect(response.headers.has('content-length')).toBe(false);
	expect(body).toMatch(/^# 404: Not found\n/);
	expect(body).toContain('There is no page at /nope.');
	expect(body).toContain('(https://svelte.dev/llms.txt)');
});

test('other statuses get their own wording', async () => {
	const response = negotiate_error_content_type(html(500), request('text/markdown'), '/nope');

	expect(response.status).toBe(500);
	expect(await response.text()).toMatch(/^# 500: Something went wrong\n/);
});

test('browsers still get the HTML error page', async () => {
	const accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
	const response = negotiate_error_content_type(html(), request(accept), '/nope');

	expect(response.status).toBe(404);
	expect(response.headers.get('content-type')).toBe('text/html');
	expect(response.headers.get('vary')).toBe('Accept');
	expect(response.headers.get('content-length')).toBe('19');
	expect(await response.text()).toBe('<h1>Not found!</h1>');
});

test('non-HTML errors are untouched', () => {
	const json = Response.json({ message: 'Not Found' }, { status: 404 });
	expect(negotiate_error_content_type(json, request('text/markdown'), '/api')).toBe(json);
});
