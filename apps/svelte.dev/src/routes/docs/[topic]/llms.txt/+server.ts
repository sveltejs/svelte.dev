import type { EntryGenerator, RequestEvent } from './$types';
import { error } from '@sveltejs/kit';
import {
	generate_llm_content,
	get_documentation_title,
	remove_llm_ignore_blocks,
	remove_playground_links
} from '#lib/server/llms.ts';
import { topics } from '#lib/topics.ts';

export const prerender = true;

export function entries(): ReturnType<EntryGenerator> {
	return topics.map((topic) => {
		return { topic: topic.slug };
	});
}

export function GET({ params }: RequestEvent): Response | Promise<Response> {
	const topic = topics.find((s) => s.slug === params.topic);

	if (!topic) {
		error(404, 'Not Found');
	}

	const prefix = `<SYSTEM>${get_documentation_title(topic)}</SYSTEM>`;
	const content = `${prefix}\n\n${remove_playground_links(remove_llm_ignore_blocks(generate_llm_content({ topics: [topic] })))}`;

	return new Response(content, {
		status: 200,
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
}
