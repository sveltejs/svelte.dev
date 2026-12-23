import type { AtprotoSessionUser, Gist } from '#lib/db/types.d.ts';
import type { Input } from './atproto/record.js';
import { is_atproto, type Destination } from '#lib/destination.js';

// Browser-side. atproto ids are `<handle-or-did>/<rkey>`

// no `.`/`..` segment: page loads fetch these server-side with the viewer's cookies
const AT_ID_REGEX = /^[a-z0-9][a-z0-9.:_%-]*\/[a-z0-9_:~-][a-z0-9._:~-]*$/i;

export class HttpError extends Error {
	status: number;
	constructor(status: number, detail?: string) {
		super(`Received an HTTP ${status} response${detail ? `: ${detail}` : ''}`);
		this.status = status;
	}
}

// loaded on first use: only people saving to the Atmosphere pay for the OAuth client
const atproto = () => import('./atproto/browser.js');

type Account = AtprotoSessionUser | null;

function logged_in(account: Account) {
	if (!account) throw new HttpError(401);
	return account;
}

/** Expired atproto session: log in again (popup) and retry once. */
export async function with_reauth<T>(fn: () => Promise<T>, login: () => Promise<void>) {
	try {
		return await fn();
	} catch (e) {
		if (!(e instanceof HttpError) || e.status !== 401) throw e;
		await login();
		return fn();
	}
}

async function send(url: string, method: string, body?: unknown) {
	const r = await fetch(url, {
		method,
		credentials: 'include',
		headers: body ? { 'content-type': 'application/json' } : {},
		body: body ? JSON.stringify(body) : undefined
	});
	if (!r.ok) {
		const detail = await r
			.json()
			.then((j) => j?.error ?? j?.message)
			.catch(() => undefined);
		throw new HttpError(r.status, detail);
	}
	return r;
}

function at_path(id: string) {
	if (!AT_ID_REGEX.test(id)) return null;
	const slash = id.indexOf('/');
	return `${encodeURIComponent(id.slice(0, slash))}/${encodeURIComponent(id.slice(slash + 1))}`;
}

/** Null for an id that cannot be one. */
export function api_url(id: string) {
	if (!is_atproto(id)) return `/playground/api/${encodeURIComponent(id)}.json`;
	const path = at_path(id);
	return path && `/playground/api/at/${path}`;
}

// a private source is not linked from a copy that may be public
export function fork_source(source: Pick<Gist, 'id' | 'owner' | 'private'>) {
	if (source.id === 'untitled' || source.private) return undefined;
	if (!is_atproto(source.id)) return `https://svelte.dev/playground/${source.id}`;
	const rkey = source.id.slice(source.id.indexOf('/') + 1);
	return `at://${source.owner}/dev.svelte.playground/${rkey}`;
}

async function read(
	id: string,
	account: Account
): Promise<Input & Pick<Gist, 'id' | 'owner' | 'private'>> {
	const url = api_url(id);
	if (!url) throw new HttpError(404);
	const r = await send(url, 'GET').catch(async (e) => {
		// the server only sees public apps
		if (e.status !== 404 || !is_atproto(id) || !account?.private_apps) throw e;
		return (await atproto()).read_private(account, id);
	});
	if (!r) throw new HttpError(404);
	if (!(r instanceof Response)) return r;
	const app = await r.json();
	return {
		id: app.id,
		owner: app.owner,
		name: app.name,
		tailwind: app.tailwind,
		svelte_version: app.svelte_version,
		async: app.async,
		forked_from: app.forked_from,
		files: app.components.map((c: { name: string; type: string; source: string }) => ({
			name: c.type ? `${c.name}.${c.type}` : c.name,
			type: c.type,
			source: c.source
		}))
	};
}

function body({ name, tailwind, svelte_version, async, forked_from, files }: Input) {
	return {
		name,
		tailwind,
		svelte_version,
		async,
		forked_from,
		files: files.map((f) => ({ name: f.name, source: f.source }))
	};
}

export async function create(
	input: Input,
	destination: Destination,
	account: Account
): Promise<Gist> {
	if (destination === 'github') {
		return (await send('/playground/create.json', 'POST', body(input))).json();
	}
	const user = logged_in(account);
	return (await atproto()).create(user, input, destination === 'atproto-private');
}

export async function update(gist: Gist, input: Input, account: Account) {
	if (is_atproto(gist.id)) {
		const user = logged_in(account);
		return (await atproto()).update(user, gist.id, input, !!gist.private);
	}
	await send(`/playground/save/${encodeURIComponent(gist.id)}`, 'PUT', body(input));
}

// reauth per app, so a retry after an expired session never copies one twice
export async function copy(
	ids: string[],
	home: Destination,
	destination: Destination,
	account: Account,
	login: (where: Destination) => Promise<void>,
	done: (id: string) => void
) {
	for (const id of ids) {
		const app = await with_reauth(
			() => read(id, account),
			() => login(home)
		);
		const input = { ...app, tailwind: app.tailwind ?? false, forked_from: fork_source(app) };
		await with_reauth(
			() => create(input, destination, account),
			() => login(destination)
		);
		done(id);
	}
}

/** `home`: where all of them live. */
export async function destroy(ids: string[], home: Destination, account: Account) {
	if (home === 'github') await send('/apps/destroy', 'POST', { ids });
	else await (await atproto()).destroy(logged_in(account), ids, home === 'atproto-private');
}
