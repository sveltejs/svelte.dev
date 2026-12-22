import { isExpectedSessionError } from '@atproto/oauth-client-browser';
import { createAirspace, ScopeError, type DidString } from 'airspace';
import { createBrowserOAuth, type OAuthSession } from 'airspace/oauth/browser';
import { HttpError } from '#lib/apps.js';
import type { AtprotoSessionUser } from '#lib/db/types.d.ts';
import { list_page, valid } from './list.js';
import { collections, scopes_for, spaces } from './model.js';
import { client_options } from './oauth.js';
import { to_gist, to_value, type Input } from './record.js';

// Browser-only, import it dynamically. Tokens stay here (IndexedDB, DPoP-bound), writes and
// private apps go straight to the PDS: the server never sees any of it.

type User = Pick<AtprotoSessionUser, 'did' | 'handle'>;

export { ScopeError };

let client: ReturnType<typeof createBrowserOAuth> | undefined;

function oauth() {
	return (client ??= createBrowserOAuth(client_options(location.origin)));
}

function connect(did: string, session: OAuthSession) {
	return createAirspace({ identity: { did: did as DidString }, collections, spaces, session });
}

type Airspace = ReturnType<typeof connect>;

// outlives the login, so the next one asks for the space again
const private_key = (handle: string) => `atproto-private:${handle.toLowerCase()}`;

// the one account whose tokens are kept here
const DID_KEY = 'atproto-did';

export function remember_private(handle: string, enabled: boolean) {
	if (enabled) localStorage.setItem(private_key(handle), '1');
	else localStorage.removeItem(private_key(handle));
}

/** Leaves for the PDS. */
export async function sign_in(actor: string, { with_private = false, can_delete = false } = {}) {
	const private_apps = with_private || !!localStorage.getItem(private_key(actor));
	const { signIn } = await oauth();
	await signIn(actor, {
		scopes: scopes_for(private_apps, can_delete),
		state: JSON.stringify({ private_apps })
	});
}

export async function finish_login() {
	const result = await (await oauth()).init();
	if (!result) throw new Error('Nothing to log in');
	const { did, session, state } = result;

	// tokens the cookie no longer names would outlive its log out
	const previous = localStorage.getItem(DID_KEY);
	if (previous && previous !== did) await sign_out(previous).catch(() => {});
	localStorage.setItem(DID_KEY, did);

	const space = connect(did, session).private_apps;
	const spaces_supported = await space.supported().catch(() => false);
	let private_apps = false;
	if (spaces_supported && state && JSON.parse(state).private_apps === true) {
		try {
			// idempotent. A personal space: only the owner reads it
			await space.manage.ensure({ policy: { type: 'personal' } });
			private_apps = true;
		} catch (e) {
			// the grant came back without the space scope: log in without private apps
			console.warn('private apps', e);
		}
	}
	return { did, spaces_supported, private_apps };
}

export async function sign_out(did: string) {
	await (await oauth()).revoke(did);
}

/** A dead session is a 401, so the caller logs in again and retries. */
async function own<T>(did: string, fn: (airspace: Airspace) => Promise<T>) {
	try {
		return await fn(connect(did, await (await oauth()).restore(did)));
	} catch (e) {
		// a login revoked on the PDS first shows as a plain 401 response
		if (isExpectedSessionError(e) || (e as { status?: number }).status === 401) {
			throw new HttpError(401, 'Session expired');
		}
		throw e;
	}
}

function rkey_of(id: string) {
	return id.slice(id.indexOf('/') + 1);
}

export function create(user: User, input: Input, is_private: boolean) {
	return own(user.did, async (airspace) => {
		const { playgrounds } = is_private ? airspace.private_apps : airspace;
		const value = to_value(input);
		const { rkey } = await playgrounds.create(value);
		return to_gist(user, rkey, value, is_private);
	});
}

export function update(user: User, id: string, input: Input, is_private: boolean) {
	return own(user.did, async (airspace) => {
		const { playgrounds } = is_private ? airspace.private_apps : airspace;
		const rkey = rkey_of(id);
		const existing = await playgrounds.get(rkey);
		if (!existing) throw new HttpError(404);
		// the origin of an app is set once, when it is forked
		const kept = { ...input, forked_from: existing.value.forkedFrom };
		await playgrounds.put(rkey, to_value(kept, existing.value.createdAt));
	});
}

export function destroy(user: User, ids: string[], is_private: boolean) {
	return own(user.did, async (airspace) => {
		const home = is_private ? airspace.private_apps : airspace;
		await home.batch((b) => {
			for (const id of ids) b.playgrounds.delete(rkey_of(id));
		});
	});
}

export function read_private(user: User, id: string) {
	return own(user.did, async ({ private_apps }) => {
		const rkey = rkey_of(id);
		const record = await valid(private_apps.playgrounds.get(rkey));
		return record && to_gist(user, rkey, record.value, true);
	});
}

export function list_private(user: User, search: string | null, offset: number) {
	return own(user.did, ({ private_apps }) =>
		list_page(private_apps.playgrounds, user, search, offset)
	);
}

/** Deletes the space and every private app in it. */
export async function delete_private(user: User) {
	await own(user.did, async ({ private_apps }) => {
		await private_apps.manage.delete();
	});
	remember_private(user.handle, false);
}
