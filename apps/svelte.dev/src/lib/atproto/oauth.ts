import { ALL_SCOPES } from './model.js';

/** Shared by the browser client and the metadata document: they must match. */
export function client_options(origin: string) {
	return {
		baseUrl: origin,
		redirectPath: '/auth/atproto/callback',
		metadataPath: '/auth/atproto/client-metadata.json',
		name: 'Svelte playground',
		scopes: ALL_SCOPES
	};
}
