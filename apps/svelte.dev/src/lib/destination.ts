import type { Accounts, UserID } from './db/types.d.ts';

export type Destination = 'github' | 'atproto-public' | 'atproto-private';

export const DESTINATION_COOKIE = 'save_to';

export const DESTINATIONS: Destination[] = ['atproto-public', 'atproto-private', 'github'];

/** "Atmosphere" is only said when GitHub is linked too. */
export function label_of(destination: Destination, accounts: Accounts) {
	if (destination === 'github') return 'GitHub';
	const is_private = destination === 'atproto-private';
	if (accounts.github) return is_private ? 'Atmosphere private' : 'Atmosphere public';
	return is_private ? 'Private' : 'Public';
}

export function is_destination(s: unknown): s is Destination {
	return DESTINATIONS.some((d) => d === s);
}

export function available(destination: Destination, accounts: Accounts) {
	if (destination === 'github') return !!accounts.github;
	if (destination === 'atproto-public') return !!accounts.atproto;
	return !!accounts.atproto?.private_apps;
}

/** The stored choice if usable, else the first usable one. */
export function resolve_destination(stored: unknown, accounts: Accounts): Destination | null {
	if (is_destination(stored) && available(stored, accounts)) return stored;
	return DESTINATIONS.find((d) => available(d, accounts)) ?? null;
}

export function provider_of(destination: Destination): 'github' | 'atproto' {
	return destination === 'github' ? 'github' : 'atproto';
}

export function account_for(destination: Destination, accounts: Accounts) {
	return accounts[provider_of(destination)];
}

/** atproto ids are `<handle-or-did>/<rkey>`, gist ids have no slash. */
export function is_atproto(id: string) {
	return id.includes('/');
}

type App = { id: string; owner: UserID | null; private?: boolean };

export function home_of(gist: Pick<App, 'id' | 'private'>): Destination {
	if (!is_atproto(gist.id)) return 'github';
	return gist.private ? 'atproto-private' : 'atproto-public';
}

export function is_owner(accounts: Accounts, gist: App) {
	return account_for(home_of(gist), accounts)?.id === gist.owner;
}
