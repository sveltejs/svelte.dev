import '@sveltejs/site-kit/polyfills';
import type { CompileResult } from 'svelte/compiler';
import type { ExposedCompilerOptions, File } from '../../Workspace.svelte';
import { load_svelte } from '../npm';
import { strip_types } from '../typescript-strip-types';

// hack for magic-string and Svelte 4 compiler
// do not put this into a separate module and import it, would be treeshaken in prod
self.window = self;

declare var self: Window & typeof globalThis & { svelte: typeof import('svelte/compiler') };

const cache: Record<string, Promise<any>> = {};

addEventListener('message', async (event) => {
	const { id, file, version, options } = event.data as {
		id: number;
		file: File;
		version: string;
		options: ExposedCompilerOptions;
	};

	cache[version] ??= load_svelte(version);
	cache[version].catch(() => {
		delete cache[version];
	});
	const {
		can_use_experimental_async,
		can_use_custom_renderer,
		can_use_scoped_component_styles,
		svelte
	} = await cache[version];

	if (!file.name.endsWith('.svelte') && !svelte.compileModule) {
		// .svelte.js file compiled with Svelte 3/4 compiler
		postMessage({
			id,
			filename: file.name,
			payload: {
				error: null,
				result: null,
				migration: null
			}
		});
		return;
	}

	let migration = null;

	if (svelte.migrate) {
		try {
			migration = svelte.migrate(file.contents, { filename: file.name });
		} catch (e) {
			// can this happen?
		}
	}

	try {
		let result: CompileResult;

		if (file.name.endsWith('.svelte')) {
			const is_svelte_3_or_4 = !svelte.compileModule;
			const compilerOptions: any = {
				generate: is_svelte_3_or_4
					? options.generate === 'client'
						? 'dom'
						: 'ssr'
					: options.generate,
				dev: options.dev,
				filename: file.name,
				fragments: options.fragments
			};

			if (!is_svelte_3_or_4) {
				compilerOptions.modernAst = options.modernAst; // else Svelte 3/4 will throw an "unknown option" error
			}

			if (can_use_experimental_async) {
				compilerOptions.experimental = { async: true };
			}

			if (can_use_custom_renderer && options.customRenderer) {
				// only set when enabled, since the mere presence of the option changes the output
				compilerOptions.experimental = { ...compilerOptions.experimental, customRenderer: true };
			}

			if (can_use_scoped_component_styles && options.scopedComponentStyles) {
				compilerOptions.experimental = {
					...compilerOptions.experimental,
					scopedComponentStyles: true
				};
			}

			if (compilerOptions.fragments == null) {
				// if fragments is not set it probably means we are using
				// a version that doesn't support it, so we need to remove it
				delete compilerOptions.fragments;
			}

			result = svelte.compile(file.contents, compilerOptions);
		} else {
			const compilerOptions: any = {
				generate: options.generate,
				dev: options.dev,
				filename: file.name
			};

			if (can_use_experimental_async) {
				compilerOptions.experimental = { async: true };
			}

			const content = file.basename.endsWith('.ts') ? strip_types(file.contents) : file.contents;
			result = svelte.compileModule(content, compilerOptions);
		}

		postMessage({
			id,
			filename: file.name,
			payload: {
				error: null,
				result: {
					// @ts-expect-error
					metadata: { runes: false },
					...result,
					warnings: result.warnings.map((w) => {
						// @ts-expect-error
						delete w.toString;
						// @ts-expect-error
						return { message: w.message, ...w };
					})
				},
				migration
			}
		});
	} catch (error) {
		const e = error as any;

		if (!e.position && e.loc) {
			// this came from tsBlankSpace. Workspace expects a
			// `position` property from a Svelte compile error;
			// this is a hacky but pragmatic way to solve it
			e.position = [e.pos, e.raisedAt];
		} else if (!e.position && e.start?.character != null) {
			// legacy (Svelte 3/4) errors expose `start`/`end` loc objects
			// instead of a `position` range
			e.position = [e.start.character, e.end?.character ?? e.start.character];
		}

		postMessage({
			id,
			filename: file.name,
			payload: {
				error: { message: e.message, ...e },
				result: null,
				migration: null
			}
		});
	}
});
