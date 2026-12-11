import { GET as llms } from '../llms.txt/+server.ts';

export const prerender = true;

/** The site has no Markdown source for the home page, so `/index.md` serves the `llms.txt` index */
export async function GET() {
	return new Response(await llms().text(), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
}
