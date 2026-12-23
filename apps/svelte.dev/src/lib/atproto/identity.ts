import type { DidString } from 'airspace';
import flru from 'flru';
import { anonymous, lookup, within } from './client.js';

const TTL_MS = 10 * 60 * 1000;

interface Cached<T> {
	at: number;
	value: T;
}

// flru bounds the size, `at` bounds the age
function fresh<T>(hit: Cached<T> | undefined) {
	return hit && Date.now() - hit.at < TTL_MS ? hit : undefined;
}

export interface Resolved {
	did: string;
	handle: string;
	pds: string;
}

const identities = flru<Cached<Resolved>>(2000);

export async function resolve(actor: string): Promise<Resolved> {
	const hit = fresh(identities.get(actor));
	if (hit) return hit.value;

	const identity = await lookup(actor);
	const from_doc = actor === identity.did ? identity : await lookup(identity.did);
	const handle = from_doc.handle?.toLowerCase();
	// a handle is shown only when it and the DID document point at each other, else anyone can pose as anyone
	const verified =
		handle &&
		(handle === actor.toLowerCase() ||
			(await lookup(handle).catch(() => null))?.did === identity.did);
	const value = {
		did: identity.did,
		handle: verified ? handle : identity.did,
		pds: identity.service
	};
	identities.set(actor, { at: Date.now(), value });
	identities.set(value.did, { at: Date.now(), value });
	return value;
}

export interface Profile {
	display_name: string;
	avatar: string;
}

const profiles = flru<Cached<Profile | null>>(2000);

/** Null for accounts without a Bluesky profile. */
export async function profile({ did, pds }: Resolved): Promise<Profile | null> {
	const hit = profiles.get(did);
	const live = fresh(hit);
	if (live) return live.value;

	try {
		const airspace = anonymous({ did: did as DidString, service: pds });
		const record = await within(airspace.resolve(`at://${did}/app.bsky.actor.profile/self`));
		const bsky = record?.value as { displayName?: string; avatar?: unknown } | undefined;
		const value = bsky
			? {
					display_name: bsky.displayName ?? '',
					avatar: (await airspace.blobs.url(bsky.avatar)) ?? ''
				}
			: null;
		profiles.set(did, { at: Date.now(), value });
		return value;
	} catch (e) {
		console.warn(`profile ${did}: ${(e as Error).message}`);
		// serve the last known profile rather than an empty one
		return hit?.value ?? null;
	}
}
