import { error } from '@sveltejs/kit';
import { docs } from '#lib/server/content.ts';
import { remove_llm_ignore_blocks, remove_playground_links } from '#lib/server/llms.ts';

export const prerender = true;

export function entries() {
	return Object.keys(docs.pages).map((doc) => {
		const full = doc.slice(5); // removes 'docs/' prefix
		const [topic, ...path] = full.split('/');
		return {
			topic,
			path: path.join('/')
		};
	});
}

export function GET({ params }) {
	const page = docs.pages[`docs/${params.topic}/${params.path}`];

	if (!page) {
		error(404, 'Not Found');
	}

	return new Response(remove_playground_links(remove_llm_ignore_blocks(page.body)), {
		status: 200,
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
			Link: `<https://svelte.dev/docs/${params.topic}/${params.path}>; rel="canonical"`
		}
	});
}
