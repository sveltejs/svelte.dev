// docs pages are prerendered so no other code runs before Vercel serves them
export const config = {
	matcher: '/docs/:topic/:page([^/.]+)'
};

interface Match {
	q: number;
	/** 2 for `type/subtype`, 1 for `type/*`, 0 for the wildcard, -1 for no match */
	specificity: number;
}

function parse(accept: string) {
	return accept
		.split(',')
		.map((part) => {
			const [range, ...params] = part.split(';').map((s) => s.trim().toLowerCase());
			const q_param = params.find((param) => /^q\s*=/.test(param));
			const q = q_param ? Number(q_param.slice(q_param.indexOf('=') + 1)) : 1;

			return { range, q: Number.isNaN(q) ? 1 : Math.min(1, Math.max(0, q)) };
		})
		.filter(({ range }) => range.includes('/'));
}

/** the q-value of the most specific range that covers `type/subtype` */
function quality(ranges: ReturnType<typeof parse>, type: string, subtype: string): Match {
	let best: Match = { q: 0, specificity: -1 };

	for (const { range, q } of ranges) {
		const specificity =
			range === `${type}/${subtype}` ? 2 : range === `${type}/*` ? 1 : range === '*/*' ? 0 : -1;

		if (specificity > best.specificity) best = { q, specificity };
	}

	return best;
}

/** `/docs/kit/modules` is a page of links to moved docs and a trailing slash redirects */
function has_markdown(pathname: string) {
	return pathname !== '/docs/kit/modules' && !pathname.endsWith('/');
}

/** HTML wins a tie unless `text/markdown` was named explicitly */
function prefers_markdown(accept: string | null) {
	if (!accept) return false;

	const ranges = parse(accept);
	const html = quality(ranges, 'text', 'html');
	const markdown = quality(ranges, 'text', 'markdown');

	if (markdown.q === html.q) return markdown.q > 0 && markdown.specificity === 2;
	return markdown.q > html.q;
}

// sets the headers that `rewrite` and `next` from `@vercel/functions` would
export default function middleware(request: Request): Response {
	const headers = new Headers({ Vary: 'Accept' });

	const url = new URL(request.url);

	if (has_markdown(url.pathname) && prefers_markdown(request.headers.get('accept'))) {
		url.pathname += '.md';
		headers.set('x-middleware-rewrite', url.href);
	} else {
		// also taken when nothing is acceptable so that a missing page stays a 404
		headers.set('x-middleware-next', '1');
	}

	return new Response(null, { headers });
}
