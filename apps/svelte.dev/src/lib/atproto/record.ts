import type { RecordInput } from 'airspace';
import type { Gist } from '#lib/db/types.d.ts';
import type { playground } from './lexicons.js';

export type Value = RecordInput<typeof playground>;

export type Input = Pick<
	Gist,
	'name' | 'tailwind' | 'svelte_version' | 'async' | 'forked_from' | 'files'
>;

export function to_value(input: Input, created_at?: Value['createdAt']): Value {
	const now = new Date().toISOString() as Value['createdAt'];
	return {
		name: input.name,
		files: input.files.map((f) => ({ name: f.name, contents: f.source })),
		...(input.tailwind ? { tailwind: true } : {}),
		...(input.svelte_version ? { svelteVersion: input.svelte_version } : {}),
		...(input.async !== undefined ? { async: input.async } : {}),
		...(input.forked_from ? { forkedFrom: input.forked_from } : {}),
		createdAt: created_at ?? now,
		updatedAt: now
	};
}

export function to_gist(
	owner: { did: string; handle: string },
	rkey: string,
	value: Value,
	is_private: boolean
): Gist {
	return {
		private: is_private,
		id: `${owner.handle}/${rkey}`,
		name: value.name,
		owner: owner.did,
		owner_handle: owner.handle,
		tailwind: value.tailwind ?? false,
		svelte_version: value.svelteVersion,
		async: value.async,
		forked_from: value.forkedFrom,
		files: value.files.map((f) => ({ name: f.name, type: '', source: f.contents }))
	};
}
