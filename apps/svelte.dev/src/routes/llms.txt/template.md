# Svelte Documentation for LLMs

> Svelte is a UI framework that uses a compiler to let you write breathtakingly concise components that do minimal work in the browser, using languages you already know — HTML, CSS and JavaScript.


## How agents should use this site

- Fetch documentation as Markdown instead of scraping HTML: append `.md` to any documentation page, for example https://svelte.dev/docs/svelte/$state.md, or pick one of the documentation sets below
- Connect to the Svelte MCP server at https://mcp.svelte.dev/mcp when writing Svelte code. Its `list-sections` and `get-documentation` tools retrieve the relevant documentation, and `svelte-autofixer` checks generated components with static analysis. See [Svelte AI documentation](https://svelte.dev/docs/ai/overview) for setup
- Search the documentation with the index at https://svelte.dev/content.json

## Documentation Sets

- [Abridged documentation](https://svelte.dev/llms-medium.txt): A shorter version of the Svelte and SvelteKit documentation, with examples and non-essential content removed
- [Compressed documentation](https://svelte.dev/llms-small.txt): A minimal version of the Svelte and SvelteKit documentation, with many examples and non-essential content removed
- [Complete documentation](https://svelte.dev/llms-full.txt): The complete Svelte and SvelteKit documentation including all examples and additional content

## Individual Package Documentation

%PACKAGE_DOCS%

## Notes

- The abridged and compressed documentation excludes legacy compatibility notes, detailed examples, and supplementary information
- The complete documentation includes all content from the official documentation
- Package-specific documentation files contain only the content relevant to that package
- The content is automatically generated from the same source as the official documentation
