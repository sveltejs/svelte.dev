import type { DidString } from 'airspace';
import type { Gist } from '#lib/db/types.d.ts';
import { anonymous, uncached, within } from './client.js';
import { resolve, type Resolved } from './identity.js';
import { list_page, valid } from './list.js';
import { to_gist } from './record.js';

// Server-side, public reads only. `viewer` is the DID of the logged-in account.

function reader({ did, pds }: Resolved, viewer?: string) {
	const who = { did: did as DidString, service: pds };
	return (viewer === did ? uncached(who) : anonymous(who)).playgrounds;
}

export async function read(repo: string, rkey: string, viewer?: string): Promise<Gist | null> {
	// a handle that does not resolve owns nothing
	const identity = await resolve(repo).catch(() => null);
	if (!identity) return null;

	const record = await within(valid(reader(identity, viewer).get(rkey)));
	return record && to_gist(identity, rkey, record.value, false);
}

export async function list(repo: string, search: string | null, offset = 0, viewer?: string) {
	const identity = await resolve(repo);
	const page = await within(list_page(reader(identity, viewer), identity, search, offset));
	return { identity, ...page };
}
