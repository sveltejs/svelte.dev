import type { RequestEvent } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { docs } from '#lib/server/content.ts';

export const prerender = false;

export function GET({ params }: RequestEvent): Response | Promise<Response> {
	if (!params.path || !docs.pages[`docs/${params.topic}/${params.path}`]) {
		error(404, 'Not Found');
	}

	redirect(308, `/docs/${params.topic}/${params.path}.md`);
}
