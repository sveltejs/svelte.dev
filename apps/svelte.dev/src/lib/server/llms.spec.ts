import { expect, test, vi } from 'vitest';
import { remove_playground_links } from './llms.ts';

vi.mock('./content', () => ({ index: {} }));

test.each([
	['a ([demo](/playground/untitled#H4sIAAA)):', 'a (demo):'],
	[
		'the [example](/playground/abc) below) in an [effect](/docs/svelte/$effect)',
		'the example below) in an [effect](/docs/svelte/$effect)'
	],
	['[one](/playground/a) or [two](https://svelte.dev/playground/b) today', 'one or two today'],
	['[docs](/docs/svelte/overview) (unchanged)', '[docs](/docs/svelte/overview) (unchanged)']
])('removes only the playground link from %j', (input, expected) => {
	expect(remove_playground_links(input)).toBe(expected);
});
