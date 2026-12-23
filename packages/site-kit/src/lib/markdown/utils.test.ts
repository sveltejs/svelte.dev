import { describe, expect, test } from 'vitest';
import { clean } from './utils';

describe('clean', () => {
	test('strips an inline code span in the middle of a heading', () => {
		expect(clean('Using `getRequestEvent`')).toBe('Using getRequestEvent');
		expect(clean('How do I run the `sv` CLI?')).toBe('How do I run the sv CLI?');
	});

	test('strips every code span in a heading, not just the first', () => {
		const three = '`PORT`, `HOST` and `SOCKET_PATH`';
		expect(clean(three)).toBe('PORT, HOST and SOCKET_PATH');

		const two = '`redirect` and `error` are no longer thrown by you';
		expect(clean(two)).toBe('redirect and error are no longer thrown by you');
	});

	test('keeps the text of a code span that starts with a symbol', () => {
		expect(clean('The `$lib` alias is now `#lib`')).toBe('The $lib alias is now #lib');
	});

	test('leaves a heading with no markdown alone', () => {
		expect(clean('animation_missing_key')).toBe('animation_missing_key');
	});
});
