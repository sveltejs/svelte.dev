import { describe, expect, test } from 'vitest';
import {
	create_error_json,
	create_error_markdown,
	create_error_response,
	negotiate
} from './agents.ts';

describe('negotiate', () => {
	test.each([
		[null, 'html'],
		['*/*', 'html'],
		['text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'html'],
		['text/markdown', 'markdown'],
		['text/markdown, text/html, */*', 'markdown'],
		['text/html, text/markdown;q=0.5', 'html'],
		['application/json', 'json'],
		['text/html, application/json;q=0.9', 'html']
	])('%s → %s', (accept, expected) => {
		expect(negotiate(accept)).toBe(expected);
	});
});

describe('error responses', () => {
	const html = () =>
		new Response('<h1>Not found!</h1>', {
			status: 404,
			headers: { 'content-type': 'text/html', 'content-length': '19' }
		});

	const request = (accept: string) =>
		new Request('https://svelte.dev/nope', { headers: { accept } });

	test('Markdown 404 explains the error and links to the docs', async () => {
		const response = create_error_response(html(), request('text/markdown'), '/nope');
		const body = await response.text();

		expect(response.status).toBe(404);
		expect(response.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
		expect(response.headers.get('vary')).toBe('Accept');
		expect(response.headers.has('content-length')).toBe(false);
		expect(body).toBe(create_error_markdown(404, '/nope'));
		expect(body).toMatch(/^# 404: Not found\n/);
		expect(body).toContain('There is no page at /nope.');
		expect(body).toContain('(https://svelte.dev/llms.txt)');
		expect(body).toContain('(https://svelte.dev/docs)');
	});

	test('JSON 404 has a code, message and resolution hint', async () => {
		const response = create_error_response(html(), request('application/json'), '/nope');

		expect(response.status).toBe(404);
		expect(response.headers.get('content-type')).toBe('application/json');
		expect(response.headers.get('vary')).toBe('Accept');
		expect(await response.json()).toEqual(create_error_json(404, '/nope'));
		expect(create_error_json(404, '/nope')).toEqual({
			error: {
				status: 404,
				code: 'not_found',
				message: 'There is no page at /nope.',
				hint: expect.stringContaining('llms.txt'),
				links: {
					docs: 'https://svelte.dev/docs',
					llms: 'https://svelte.dev/llms.txt',
					search: 'https://svelte.dev/content.json'
				}
			}
		});
	});

	test('other statuses get their own codes', () => {
		expect(create_error_json(500, '/x').error.code).toBe('internal_error');
		expect(create_error_json(403, '/x').error.code).toBe('request_failed');
		expect(create_error_markdown(500, '/x')).toMatch(/^# 500: Something went wrong\n/);
	});

	test('browsers still get the HTML error page', async () => {
		const response = create_error_response(html(), request('text/html,*/*;q=0.8'), '/nope');

		expect(response.status).toBe(404);
		expect(response.headers.get('content-type')).toBe('text/html');
		expect(response.headers.get('vary')).toBe('Accept');
		expect(response.headers.get('content-length')).toBe('19');
		expect(await response.text()).toBe('<h1>Not found!</h1>');
	});

	test('successful responses and non-HTML errors are untouched', () => {
		const ok = new Response('ok', { headers: { 'content-type': 'text/html' } });
		expect(create_error_response(ok, request('text/markdown'), '/')).toBe(ok);

		const json = Response.json({ message: 'Not Found' }, { status: 404 });
		expect(create_error_response(json, request('text/markdown'), '/api')).toBe(json);
	});
});
