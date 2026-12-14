function describe(status: number, pathname: string) {
	if (status === 404) {
		return { title: 'Not found', message: `There is no page at ${pathname}.` };
	}

	if (status >= 500) {
		return {
			title: 'Something went wrong',
			message: `The server failed to render ${pathname}. Retry the request, and if the error persists, report it at https://github.com/sveltejs/svelte.dev/issues.`
		};
	}

	return {
		title: 'Request failed',
		message: `The request for ${pathname} could not be completed.`
	};
}

/** Returns an HTML error page as Markdown when the client asks for it */
export function negotiate_error_content_type(
	response: Response,
	request: Request,
	pathname: string
): Response {
	const { status } = response;
	if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

	response.headers.append('Vary', 'Accept');

	// browsers don't list Markdown, so they keep the HTML page
	if (!request.headers.get('accept')?.toLowerCase().includes('text/markdown')) return response;

	const { title, message } = describe(status, pathname);
	const headers = new Headers(response.headers);
	headers.delete('content-length');
	headers.delete('etag');
	headers.set('Content-Type', 'text/markdown; charset=utf-8');

	const body = `# ${status}: ${title}

${message}

- [Documentation](https://svelte.dev/docs)
- [Documentation for LLMs](https://svelte.dev/llms.txt)
- [Search index](https://svelte.dev/content.json)
`;

	return new Response(body, { status, headers });
}
