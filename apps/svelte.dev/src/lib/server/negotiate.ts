export type Representation = 'html' | 'markdown';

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

/**
 * the representation an `Accept` header prefers, or `null` if neither is acceptable,
 * where HTML wins a tie unless `text/markdown` was named explicitly
 */
export function negotiate(accept: string | null): Representation | null {
	if (!accept?.trim()) return 'html';

	const ranges = parse(accept);
	const html = quality(ranges, 'text', 'html');
	const markdown = quality(ranges, 'text', 'markdown');

	if (html.q === 0 && markdown.q === 0) return null;
	if (markdown.q > html.q) return 'markdown';
	if (markdown.q === html.q && markdown.specificity === 2) return 'markdown';
	return 'html';
}
