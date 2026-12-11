import { negotiate } from './src/lib/server/negotiate.ts';

// docs pages are prerendered so no other code runs before Vercel serves them
export const config = {
	matcher: '/docs/:topic/:page([^/.]+)'
};

// sets the headers that `rewrite` and `next` from `@vercel/functions` would
export default function middleware(request: Request): Response {
	const headers = new Headers({ Vary: 'Accept' });

	if (negotiate(request.headers.get('accept')) === 'markdown') {
		const url = new URL(request.url);
		url.pathname += '.md';
		headers.set('x-middleware-rewrite', url.href);
	} else {
		// also taken when nothing is acceptable so that a missing page stays a 404
		headers.set('x-middleware-next', '1');
	}

	return new Response(null, { headers });
}
