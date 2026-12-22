import { refreshAll } from '$app/navigation';
import type { Accounts, AtprotoSessionUser } from '#lib/db/types.d.ts';
import { storage_key } from '../auth/_config';
import { forget_account, remember_account } from '../auth/atproto/remote.js';

// Browser-only: these run from clicks, so module state is never shared between requests.

type Provider = 'github' | 'atproto';

const LOGIN_TIMEOUT_MS = 2 * 60 * 1000;

let landed: Array<() => void> = [];

/** Resolves once the login lands, rejects when the popup is blocked or nothing comes back. */
function popup(path: string) {
	localStorage.removeItem(storage_key);
	const win = window.open(`${window.location.origin}${path}`, 'login', 'width=600,height=500');
	if (!win) return Promise.reject(new Error('The login popup was blocked'));

	return new Promise<void>((resolve, reject) => {
		const timeout = setTimeout(() => {
			landed = landed.filter((fn) => fn !== done);
			reject(new Error('Login timed out'));
		}, LOGIN_TIMEOUT_MS);

		function done() {
			clearTimeout(timeout);
			resolve();
		}

		landed.push(done);
	});
}

// The only signal a login landed: an authorization page with COOP severs the popup, so
// `win.closed` reads true as soon as it leaves our origin.
export async function on_storage(event: StorageEvent) {
	if (event.key !== storage_key || !event.newValue) return;
	localStorage.removeItem(storage_key);
	await refreshAll();
	for (const resolve of landed.splice(0)) resolve();
}

/** `actor` prefills the handle. */
export function login_path(provider: Provider, actor?: string) {
	if (provider === 'github') return '/auth/login';
	return actor ? `/auth/login/atproto?${new URLSearchParams({ actor })}` : '/auth/login/atproto';
}

export function login(provider: Provider, actor?: string) {
	return popup(login_path(provider, actor));
}

export async function logout(accounts: Accounts, provider: Provider) {
	if (provider === 'github') {
		const r = await fetch('/auth/logout', { method: 'POST' });
		if (!r.ok) return;
	} else if (accounts.atproto) {
		const { sign_out } = await import('#lib/atproto/browser.js');
		// the PDS may already have dropped the tokens
		await sign_out(accounts.atproto.did).catch(() => {});
		await forget_account();
	}
	await refreshAll();
}

function consent(user: AtprotoSessionUser, extra: Record<string, string> = {}) {
	const params = new URLSearchParams({ actor: user.handle, private: '1', ...extra });
	return popup(`/auth/login/atproto?${params}`);
}

export function enable_private_apps(user: AtprotoSessionUser) {
	return consent(user).catch(() => {});
}

export async function delete_private_apps(user: AtprotoSessionUser) {
	const { delete_private, ScopeError } = await import('#lib/atproto/browser.js');
	try {
		await delete_private(user).catch(async (e) => {
			// deleting the space is its own consent, asked when first needed
			if (!(e instanceof ScopeError)) throw e;
			await consent(user, { delete: '1' });
			await delete_private(user);
		});
	} catch (e) {
		alert(`Could not delete the space: ${(e as Error).message}`);
		return;
	}
	await remember_account({ did: user.did, spaces_supported: true, private_apps: false });
	await refreshAll();
}
