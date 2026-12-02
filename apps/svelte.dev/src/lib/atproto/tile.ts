import { error } from '@sveltejs/kit';
import { encode } from '@atcute/cbor';
import { CODEC_DCBOR, create, toString } from '@atcute/cid';
import type { AtprotoSessionUser } from '#lib/db/types.d.ts';
import { restore } from './client.js';
import { resolve } from './identity.js';

// A web tile (dasl.ing/tiles.html): a MASL manifest in an `ing.dasl.masl` record, each file a blob.

const COLLECTION = 'ing.dasl.masl';

const TYPES: Record<string, string> = {
	'/': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css'
};

const EXTENSION_REGEX = /\.[a-z]+$/;

function content_type(path: string) {
	return TYPES[path === '/' ? '/' : (EXTENSION_REGEX.exec(path)?.[0] ?? '')] ?? 'text/plain';
}

/** `files` maps a tile path (`/` is the entry) to its text. Same rkey as the app, so republishing replaces it. */
export async function publish(
	origin: string,
	user: AtprotoSessionUser,
	{
		name,
		files,
		rkey,
		sizing
	}: {
		name: string;
		files: Record<string, string>;
		rkey?: string;
		/** CSS px; hosts size the tile from it, a tile without one gets a small default */
		sizing?: { width: number; height: number };
	}
) {
	const session = await restore(origin, user.did);

	async function xrpc(nsid: string, init: RequestInit) {
		const r = await session.fetchHandler(`/xrpc/${nsid}`, init);
		if (!r.ok) error(r.status >= 500 ? 502 : r.status, `${nsid}: ${await r.text()}`);
		return r.json();
	}

	const resources: Record<string, unknown> = {};
	for (const [path, text] of Object.entries(files)) {
		// octet-stream: the PDS must not sniff or rewrite it, `content-type` below is what loaders serve
		const { blob } = await xrpc('com.atproto.repo.uploadBlob', {
			method: 'POST',
			headers: { 'content-type': 'application/octet-stream' },
			body: new TextEncoder().encode(text)
		});
		resources[path] = { src: blob, 'content-type': content_type(path) };
	}

	const tile = { name, resources, ...(sizing && { sizing }) };
	const cid = toString(await create(CODEC_DCBOR, encode(tile)));
	const record = { $type: COLLECTION, cid, tile, createdAt: new Date().toISOString() };

	const { uri } = await xrpc(
		rkey ? 'com.atproto.repo.putRecord' : 'com.atproto.repo.createRecord',
		{
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ repo: user.did, collection: COLLECTION, rkey, record })
		}
	);

	const { handle } = await resolve(user.did);
	return { uri: uri as string, url: `https://appmosphe.re/@${handle}/${uri.split('/').pop()}` };
}
