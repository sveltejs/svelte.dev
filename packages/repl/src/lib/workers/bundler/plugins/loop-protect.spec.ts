import { describe, expect, it } from 'vitest';
import { NPM, VIRTUAL } from '../../constants';
import { resolve } from './alias';
import loop_protect from './loop-protect';

describe('loop protection', () => {
	const code = 'let i = 0; while (i < 3) i++;';

	it.each(['App.svelte', 'helper.js'])('guards loops in local %s', (name) => {
		const id = resolve(
			new Map([[name, { type: 'file', name, basename: name, contents: code, text: true }]]),
			`./${name}`,
			`${VIRTUAL}/__entry.js`
		);

		expect(loop_protect.transform(code, id)?.code).toContain('Infinite loop detected');
	});

	it.each([`${NPM}/pkg@1.0.0/index.js`, 'https://example.com/index.js'])('skips %s', (id) => {
		expect(loop_protect.transform(code, id)).toBeUndefined();
	});
});
