const DOMAIN = 'https://svelte.dev';

export type Format = 'html' | 'markdown' | 'json';

/** The format a client prefers, which is HTML unless it lists Markdown or JSON */
export function negotiate(accept: string | null | undefined): Format {
	if (!accept) return 'html';

	const qualities = new Map<string, number>();

	for (const part of accept.split(',')) {
		const [type, ...params] = part.split(';').map((value) => value.trim().toLowerCase());
		let quality = 1;

		for (const param of params) {
			const [key, value] = param.split('=');
			if (key.trim() === 'q') quality = Number(value);
		}

		if (type && !Number.isNaN(quality)) qualities.set(type, quality);
	}

	const html = Math.max(
		qualities.get('text/html') ?? 0,
		qualities.get('application/xhtml+xml') ?? 0
	);
	const markdown = qualities.get('text/markdown') ?? 0;
	const json = qualities.get('application/json') ?? 0;

	if (markdown > 0 && markdown >= html && markdown >= json) return 'markdown';
	if (json > 0 && json >= html) return 'json';
	return 'html';
}

const links = {
	docs: `${DOMAIN}/docs`,
	llms: `${DOMAIN}/llms.txt`,
	search: `${DOMAIN}/content.json`
};

function describe(status: number, pathname: string) {
	if (status === 404) {
		return {
			code: 'not_found',
			title: 'Not found',
			message: `There is no page at ${pathname}.`,
			hint: 'Check the path against llms.txt, or search the documentation index.'
		};
	}

	if (status >= 500) {
		return {
			code: 'internal_error',
			title: 'Something went wrong',
			message: `The server failed to render ${pathname}.`,
			hint: 'Retry the request. If the error persists, report it at https://github.com/sveltejs/svelte.dev/issues.'
		};
	}

	return {
		code: 'request_failed',
		title: 'Request failed',
		message: `The request for ${pathname} could not be completed.`,
		hint: 'Check the request against the documentation or llms.txt.'
	};
}

export function create_error_markdown(status: number, pathname: string): string {
	const { title, message, hint } = describe(status, pathname);

	return `# ${status}: ${title}

${message} ${hint}

- [Documentation](${links.docs})
- [Documentation for LLMs](${links.llms})
- [Search index](${links.search})
`;
}

export function create_error_json(status: number, pathname: string) {
	const { code, message, hint } = describe(status, pathname);

	return { error: { status, code, message, hint, links } };
}

/** Swaps an HTML error page for Markdown or JSON when the client prefers one */
export function create_error_response(
	response: Response,
	request: Request,
	pathname: string
): Response {
	if (response.status < 400) return response;
	if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

	const format = negotiate(request.headers.get('accept'));
	const headers = new Headers(response.headers);
	headers.append('Vary', 'Accept');
	headers.delete('content-length');
	headers.delete('etag');

	if (format === 'html') {
		return new Response(response.body, { status: response.status, headers });
	}

	if (format === 'markdown') {
		headers.set('Content-Type', 'text/markdown; charset=utf-8');
		return new Response(create_error_markdown(response.status, pathname), {
			status: response.status,
			headers
		});
	}

	headers.set('Content-Type', 'application/json');
	return new Response(JSON.stringify(create_error_json(response.status, pathname)), {
		status: response.status,
		headers
	});
}
