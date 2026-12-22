import { createAirspace, type Identity } from 'airspace';
import flru from 'flru';
import { collections } from './model.js';

type Anonymous = ReturnType<typeof createAirspace<typeof collections>>;

// kept for their read cache (whole records, so few)
const clients = flru<{ service: string; client: Anonymous }>(25);

export function anonymous(who: Identity) {
	const hit = clients.get(who.did);
	// a client pins its PDS: an account that moved gets a new one
	if (hit?.service === who.service) return hit.client;
	const client = createAirspace({ identity: who, collections, cache: { ttl: 10_000 } });
	clients.set(who.did, { service: who.service, client });
	return client;
}

/** The browser writes straight to the PDS: owners skip the cache to see their own saves. */
export function uncached(who: Identity): Anonymous {
	return createAirspace({ identity: who, collections });
}

/** Never cached: a client resolves its identity once. */
export function lookup(actor: string) {
	return createAirspace({ identity: actor }).identity();
}
