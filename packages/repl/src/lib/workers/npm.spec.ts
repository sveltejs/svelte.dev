import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const COMPILER = 'globalThis.svelte = { compile() {}, compileModule() {} };';

vi.mock('tarparser', () => ({
	parseTar: async () => [
		{ type: 'file', name: 'package/package.json', text: '{}' },
		{ type: 'file', name: 'package/compiler/index.js', text: COMPILER }
	]
}));

const INJECTED = 'globalThis.injected = true';
const LINE_TERMINATORS = ['\n', '\r', '\u2028', '\u2029'];

let resolved: string;

beforeEach(() => {
	vi.resetModules();
	resolved = '5.0.0';
	vi.stubGlobal('location', { origin: 'https://svelte.dev' });
	vi.stubGlobal('injected', false);
	vi.stubGlobal('svelte', undefined);
	vi.stubGlobal('fetch', async () => ({
		ok: true,
		json: async () => ({ version: resolved }),
		arrayBuffer: async () => new ArrayBuffer(0)
	}));
});

afterEach(() => {
	vi.unstubAllGlobals();
});

// saved apps choose the version, and the compiler runs on our origin
describe('load_svelte', () => {
	it.each(['pr-123', 'commit-abc1234', 'branch-feat/some.thing_1', 'latest', '5'])(
		'loads %s',
		async (version) => {
			const { load_svelte } = await import('./npm');
			const loaded = await load_svelte(version);
			expect(loaded.version).toBe(version.includes('-') ? version : '5.0.0');
		}
	);

	it.each(LINE_TERMINATORS)('does not run code after %j in a reference', async (terminator) => {
		const { load_svelte } = await import('./npm');
		await load_svelte(`branch-main${terminator}${INJECTED}`).catch(() => {});
		expect(globalThis).toHaveProperty('injected', false);
	});

	it.each(LINE_TERMINATORS)('does not run code after %j in a version', async (terminator) => {
		resolved = `5.0.0${terminator}${INJECTED}`;
		const { load_svelte } = await import('./npm');
		await load_svelte('latest').catch(() => {});
		expect(globalThis).toHaveProperty('injected', false);
	});
});
