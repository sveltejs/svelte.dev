import { docs, get_related_links } from '#lib/server/content.ts';
import { render_content } from '#lib/server/renderer.ts';
import { error } from '@sveltejs/kit';

/**
 * @param {import('./$types').PageServerLoadEvent} arg0
 */
export async function load({ url, params }) {
	const document = docs.pages[`docs/${params.topic}/${params.path}`];

	if (!document) {
		error(404);
	}

	const { references, referenceModules } = docs;

	return {
		document: {
			...document,
			body: await render_content(document.file, document.body, {
				origin: url.origin,
				references,
				referenceModule: referenceModules[document.file]
			})
		},
		related: get_related_links(url.pathname)
	};
}
