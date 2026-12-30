import type { EntryGenerator, RequestEvent } from './$types';
import { error } from '@sveltejs/kit';
import { docs } from '#lib/server/content.ts';
import { remove_llm_ignore_blocks, remove_playground_links } from '#lib/server/llms.ts';

export const prerender = true;

export function entries(): ReturnType<EntryGenerator> {
	return Object.keys(docs.pages).map((doc) => {
		const full = doc.slice(5); // removes 'docs/' prefix
		const [topic, ...path] = full.split('/');
		return {
			topic,
			path: path.join('/')
		};
	});
}

export function GET({ params }: RequestEvent): Response | Promise<Response> {
	const page = docs.pages[`docs/${params.topic}/${params.path}`];

	if (!page) {
		error(404, 'Not Found');
	}

	// the title lives in the frontmatter rather than the body, so add it back as a heading,
	// wrapping <tags> in backticks so that they aren't treated as HTML
	const title = page.metadata.title.replace(/(?<!`)<[a-zA-Z0-9:]+>(?!`)/g, (m) => `\`${m}\``);
	const body = remove_playground_links(remove_llm_ignore_blocks(page.body)).trim();

	return new Response(`# ${title}\n\n${body}\n`, {
		status: 200,
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, max-age=3600',
			Link: `<https://svelte.dev/docs/${params.topic}/${params.path}>; rel="canonical"`
		}
	});
}
