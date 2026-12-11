import { expect, test } from 'vitest';
import { negotiate } from './negotiate.ts';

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
	['image/png', null],
	['application/json, image/*;q=0.5', null],
	['text/html;q=0, text/markdown;q=0', null],
	['text/html;q=0', null]
] as const)('negotiate(%j) → %s', (accept, expected) => {
	expect(negotiate(accept)).toBe(expected);
});
