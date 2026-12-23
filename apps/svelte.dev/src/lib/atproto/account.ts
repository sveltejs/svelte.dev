import type { Cookies } from '@sveltejs/kit';
import * as v from 'valibot';
import type { AtprotoSessionUser } from '#lib/db/types.d.ts';

// Who the browser says is logged in, so the first paint is right. Display only, it grants
// nothing: writes need the tokens, which only the browser has.

const COOKIE = 'at_account';
// a public client's session ends after 2 weeks
const MAX_AGE_S = 60 * 60 * 24 * 14;

const Account = v.object({
	provider: v.literal('atproto'),
	id: v.string(),
	did: v.string(),
	handle: v.string(),
	display_name: v.string(),
	avatar: v.string(),
	spaces_supported: v.boolean(),
	private_apps: v.boolean()
});

export function read(cookies: Cookies): AtprotoSessionUser | null {
	try {
		return v.parse(Account, JSON.parse(cookies.get(COOKIE) ?? 'null'));
	} catch {
		return null;
	}
}

export function write(cookies: Cookies, account: AtprotoSessionUser, secure: boolean) {
	cookies.set(COOKIE, JSON.stringify(account), { path: '/', maxAge: MAX_AGE_S, secure });
}

export function clear(cookies: Cookies) {
	cookies.delete(COOKIE, { path: '/' });
}
