import { command, getRequestEvent } from '$app/server';
import * as v from 'valibot';
import * as account from '#lib/atproto/account.js';
import { profile, resolve } from '#lib/atproto/identity.js';

const DID_REGEX = /^did:(plc|web):[a-zA-Z0-9.:%_-]+$/;

const Login = v.object({
	did: v.pipe(v.string(), v.regex(DID_REGEX)),
	spaces_supported: v.boolean(),
	private_apps: v.boolean()
});

/** Returns the handle. */
export const remember_account = command(Login, async ({ did, spaces_supported, private_apps }) => {
	const { cookies, url } = getRequestEvent();
	const identity = await resolve(did);
	const bsky = await profile(identity);

	account.write(
		cookies,
		{
			provider: 'atproto',
			id: did,
			did,
			handle: identity.handle,
			display_name: bsky?.display_name ?? '',
			avatar: bsky?.avatar ?? '',
			spaces_supported,
			private_apps
		},
		url.protocol === 'https:'
	);

	return identity.handle;
});

export const forget_account = command(() => {
	account.clear(getRequestEvent().cookies);
});
