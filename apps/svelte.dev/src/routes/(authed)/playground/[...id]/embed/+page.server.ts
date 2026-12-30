import type { PageServerLoadEvent } from './$types';
import { error } from '@sveltejs/kit';

export async function load({ fetch, params, url }: PageServerLoadEvent) {
	const res = await fetch(`/playground/api/${params.id}.json`);

	if (!res.ok) {
		throw error(res.status);
	}

	const gist = await res.json();

	return {
		gist,
		version: url.searchParams.get('version') || 'next'
	};
}
