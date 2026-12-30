// @ts-check
import { Jimp } from 'jimp';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const FALLBACK_MARKER = '// fallback';

/**
 * GitHub and OSC profile pictures are a single plain colour (usually black)
 * for disabled accounts. There's no point to show these profile pictures if
 * they're from OSC because all OSC contributors link to the same Svelte OSC
 * page anyway (GitHub ones link to their user profile).
 * @param {{ bitmap: { data: Buffer } }} image
 * @returns {boolean}
 */
export function is_blank(image) {
	const { data } = image.bitmap;
	const min = [255, 255, 255];
	const max = [0, 0, 0];

	for (let i = 0; i < data.length; i += 4) {
		for (let channel = 0; channel < 3; channel += 1) {
			min[channel] = Math.min(min[channel], data[i + channel]);
			max[channel] = Math.max(max[channel], data[i + channel]);
		}
	}

	return max.every((value, channel) => value - min[channel] <= 32);
}

/**
 * @param {'contributors' | 'donors'} name
 * @param {() => Promise<{ sprite: import('jimp').JimpInstance, list: string }>} generate
 */
export async function update_supporters(name, generate) {
	const force = process.env.FORCE_UPDATE === 'true';
	const fallback = process.env.ALLOW_FALLBACK === 'true';
	const base = path.resolve(import.meta.dirname, '../src/routes/_home/Supporters', name);
	const out = `${base}.js`;
	/** @type {`${string}.jpg`} */
	const sprite_out = `${base}.jpg`;

	function can_reuse(allow_fallback = false) {
		return (
			existsSync(out) &&
			existsSync(sprite_out) &&
			(allow_fallback || !readFileSync(out, 'utf-8').includes(FALLBACK_MARKER))
		);
	}

	// Only type checking and local dev can reuse a placeholder. Builds must retry.
	if (!force && can_reuse(fallback)) {
		console.info(`[update/${name}] ${path.relative(process.cwd(), out)} exists. Skipping`);
		return;
	}

	let result;
	try {
		result = await generate();
	} catch (err) {
		// Another update may have finished while we were fetching.
		if (can_reuse()) {
			console.warn(`[update/${name}] Could not load ${name}, keeping existing list: ${err}`);
			return;
		}

		if (!fallback) throw err;

		console.warn(`[update/${name}] Could not load ${name}, writing an empty list: ${err}`);
		result = {
			sprite: new Jimp({ width: 1, height: 1 }),
			list: `export default []; ${FALLBACK_MARKER}`
		};
	}

	await result.sprite.write(sprite_out, { quality: 80 });
	await writeFile(out, result.list);
}
