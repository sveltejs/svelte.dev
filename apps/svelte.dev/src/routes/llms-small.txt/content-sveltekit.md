## Project types

SvelteKit supports all rendering modes: SPA, SSR, SSG, and you can mix them within one project.

## Setup

Scaffold a new SvelteKit project using `npx sv create` then follow the instructions. Do NOT use `npm create svelte` anymore, this command is deprecated.

A SvelteKit 3 project needs a `package.json` with the following contents at minimum (requires Node v22.17+ and TypeScript v6+):

```json
{
	"type": "module",
	"devDependencies": {
		"@sveltejs/adapter-auto": "^9.0.0",
		"@sveltejs/kit": "^3.0.0",
		"@sveltejs/vite-plugin-svelte": "^7.0.0",
		"svelte": "^5.57.1",
		"vite": "^8.0.12"
	},
	"imports": {
		"#lib": "./src/lib/index.js",
		"#lib/*": "./src/lib/*"
	}
}
```

Do NOT put any of the `devDependencies` listed above into `dependencies`, keep them all in `devDependencies`.

It also needs a `vite.config.js` with the following at minimum (`svelte.config.js` is no longer supported in SvelteKit 3 — pass SvelteKit and Svelte options directly to `sveltekit(...)`):

```js
import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter()
		})
	]
});
```

## Project structure

- **`src/` directory:**
  - `lib/` for shared code (`#lib`, declared via `package.json` `imports`), any `server/` directory (outside `src/routes` and `static/`) or `*server.*` file for server-only modules, `params.js` for param matchers, `env.js` for environment variables, `routes/` for your pages/components, plus `app.html`, `error.html`, `hooks.client.js`, `hooks.server.js`, `hooks.js`, `instrumentation.server.js`, and `service-worker/index.js` (with `service-worker/tsconfig.json` extending `$app/tsconfig/service-worker`).
  - Do **NOT** import server-only code into client files
- **Top-level assets & configs:**
  - `static/` for public assets; `tests/` (if using Playwright); config files: `package.json` (with `@sveltejs/kit`, `svelte`, `vite` as devDeps), `tsconfig.json` (or `jsconfig.json`, extending `$app/tsconfig` with `include` and `exclude` arrays), and `vite.config.js` (do **NOT** create `svelte.config.js`).
  - Do **NOT** forget `"type": "module"` in `package.json` if using ESM.
- **Build artifacts:**
  - `.svelte-kit/` is auto-generated and safe to ignore or delete; it will be recreated on `dev`/`build`.
  - Do **NOT** commit `.svelte-kit/` to version control.

## Routing

- **Filesystem router:** `src/routes` maps directories to URL paths: Everything with a `+page.svelte` file inside it becomes a visitable URL, e.g. `src/routes/hello/+page.svelte` becomes `/hello`. `[param]` folders define dynamic segments. Do NOT use other file system router conventions, e.g. `src/routes/hello.svelte` does NOT become available as URL `/hello`
- **Route files:** Prefix with `+`: all run server-side; only non-`+server` run client-side; `+layout`/`+error` apply recursively.
- **Best practice:** Do **not** hard-code routes in code; instead rely on the filesystem convention.

### +page.svelte

- Defines UI for a route, SSR on first load and CSR thereafter
- Do **not** fetch data inside the component (unless using experimental remote functions); instead use a `+page.js` or `+page.server.js` `load` function; access its return value through `data` prop (plus route `params` prop) via `let { data, params } = $props()` (typed with `PageProps`).

```svelte
<script lang="ts">
  import type { PageProps } from './$types';
  let { data }: PageProps = $props();
</script>
<h1>{data.title}</h1>
```

### +page.js

- Load data for pages via `export function load({ params })` (typed `PageLoad`), return value is put into `data` prop in component
- Can export `prerender`, `ssr`, and `csr` consts here to influence how page is rendered.
- Do **not** include private logic (DB or env vars), can **not** export `actions` from here; if needed, use `+page.server.js`.

```ts
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	return {
		title: 'Hello world!'
	};
};
```

### +page.server.js

- `export async function load(...)` (typed `PageServerLoad`) to access databases or private env; return serializable data.
- Can also export `actions` for `<form>` handling on the server.

### +error.svelte

- Add `+error.svelte` in a route folder to render an error page; receive `let { error } = $props()` (with `error.status` and `error.message`) or use `page.status` and `page.error.message` from `$app/state`.
- SvelteKit walks up routes to find the closest boundary (including for rendering errors); falls back to `src/error.html` if none.

### +layout.svelte

- Place persistent elements (nav, footer) and include `{@render children()}` to render page content. Example:

```svelte
<script lang="ts">
  import type { LayoutProps } from './$types';
  let { children, data }: LayoutProps = $props();
</script>

<p>Some Content that is shared for all pages below this layout</p>
<!-- child layouts/page goes here -->
{@render children()}
```

- Create subdirectory `+layout.svelte` to scope UI to nested routes, inheriting parent layouts.
- Use layouts to avoid repeating common markup; do **not** duplicate UI in every `+page.svelte`.

### +layout.js / +layout.server.js

- In `+layout.js` or `+layout.server.js` export `load()` (typed `LayoutLoad`) to supply `data` to the layout and its children; set `prerender`, `ssr`, `csr`.
- Use `+layout.server.js` (typed `LayoutServerLoad`) for server-only things like DB or env access.
- Do **not** perform server-only operations in `+layout.js`; use the server variant.

```ts
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = () => {
	return {
		sections: [
			{ slug: 'profile', title: 'Profile' },
			{ slug: 'notifications', title: 'Notifications' }
		]
	};
};
```

### +server.js (Endpoints)

- Export HTTP handlers (`GET`, `POST`, etc.) in `+server.js` under `src/routes`; receive `RequestEvent`, return `Response` / `Response.json()` (prefer over deprecated `json()`/`text()`) or use `error()`, `redirect()` (exported from `@sveltejs/kit`).
- Export `fallback` to catch all other methods.

```ts
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	return new Response('hello world');
};
```

### $types

- SvelteKit creates `$types.d.ts` with `PageProps`, `LayoutProps`, `RequestHandler`, `PageLoad`, etc., for type-safe props and loaders.
- Use them inside `+page.svelte`/`+page.server.js`/`+page.js`/`+layout.svelte`/`+layout.server.js`/`+layout.js` by importing from `./$types`

### Other files

- Any non-`+` files in route folders are ignored by the router, use this to your advantage to colocate utilities or components.
- For cross-route imports, place modules under `src/lib` and import via `#lib` (standard Node subpath imports defined in `package.json`; include file extensions like `#lib/foo.js`).

## Loading data

### Page data

- `+page.js` exports a `load` (`PageLoad`) whose returned object is available in `+page.svelte` via `let { data } = $props()` (e.g. when you do `return { foo }` from `load` it is available within `let { data } = $props()` in `+page.svelte` as `data.foo`)
- Universal loads run on SSR and CSR; private or DB‑backed loads belong in `+page.server.js` (`PageServerLoad`) and must return devalue‑serializable data.

Example:

```js
// file: src/routes/foo/+page.js
export async function load({ fetch }) {
	const result = await fetch('/data/from/somewhere').then((r) => r.json());
	return { result }; // return property "result"
}
```

```svelte
<!-- file: src/routes/foo/+page.svelte -->
<script>
  // "data" prop contains property "result"
  let { data } = $props();
</script>
{data.result}
```

### Layout data

- `+layout.js` or `+layout.server.js` exports a `load` (`LayoutLoad`/`LayoutServerLoad`)
- Layout data flows downward: child layouts and pages see parent data in their `data` prop.
- Data loading flow (interaction of load function and props) works the same as for `+page(.server).js/svelte`

### page.data

- The `page` object from `$app/state` gives access to all data from `load` functions via `page.data`, usable in any layout or page.
- Ideal for things like `<svelte:head><title>{page.data.title}</title></svelte:head>`.
- Types come from `App.PageData`
- Do **NOT** use `$app/stores` — it was removed in SvelteKit 3; use `$app/state` instead.

### Universal vs. server loads

- Universal (`+*.js`) run on server first, then in browser; server (`+*.server.js`) always run server‑side and can use secrets, cookies, DB, etc.
- Both receive `params`, `route`, `url`, `fetch`, `setHeaders`, `parent`, `depends`; server loads additionally get `cookies`, `locals`, `platform`, `request`.
- Use server loads for private data or non‑serializable items; universal loads for public APIs or returning complex values (like constructors).

### Load function arguments

- `url` is a `URL` object (no `hash` server‑side); `route.id` shows the route pattern; `params` map path segments to values.
- Query parameters via `url.searchParams` trigger reruns when they change.
- Use these to branch logic and fetch appropriate data in `load`.

## Making Fetch Requests

Use the provided `fetch` function for enhanced features:

```js
// src/routes/items/[id]/+page.js
export async function load({ fetch, params }) {
	const res = await fetch(`/api/items/${params.id}`);
	const item = await res.json();
	return { item };
}
```

## Headers and Cookies

Set response headers using `setHeaders`:

```js
export async function load({ fetch, setHeaders }) {
	const response = await fetch(url);

	setHeaders({
		age: response.headers.get('age'),
		'cache-control': response.headers.get('cache-control')
	});

	return response.json();
}
```

Access cookies in server load functions using `cookies`:

```js
export async function load({ cookies }) {
	const sessionid = cookies.get('sessionid');
	return {
		user: await db.getUser(sessionid)
	};
}
```

Do not set `set-cookie` via `setHeaders`; use `cookies.set()` instead.

## Using Parent Data

Access data from parent load functions:

```js
export async function load({ parent }) {
	const { a } = await parent();
	return { b: a + 1 };
}
```

## Errors and Redirects

Redirect users using `redirect` (external URLs require `{ external: true }` or an array of allowed origins):

```js
import { redirect } from '@sveltejs/kit';

export function load({ locals }) {
	if (!locals.user) {
		redirect(307, '/login');
	}
}
```

Throw app errors using `error` (pass extra `App.Error` properties as a 3rd argument):

```js
import { error } from '@sveltejs/kit';

export function load({ locals }) {
	if (!locals.user) {
		error(401, 'not logged in');
	}
}
```

All errors (app, framework, validation, and unknown) pass through `handleError`; unknown exceptions default to a 500 response.

## Streaming with Promises

Server load functions can stream promises as they resolve:

```js
export async function load({ params }) {
	return {
		comments: loadComments(params.slug),
		post: await loadPost(params.slug)
	};
}
```

```svelte
<h1>{data.post.title}</h1>
<div>{@html data.post.content}</div>

{#await data.comments}
  Loading comments...
{:then comments}
  {#each comments as comment}
    <p>{comment.content}</p>
  {/each}
{:catch error}
  <p>error loading comments: {error.message}</p>
{/await}
```

## Rerunning Load Functions

Load functions rerun when:

- Referenced params or URL properties change
- A parent load function reran and `await parent()` was called
- A dependency was invalidated with `invalidate(url)` or all loads/queries were refreshed with `refreshAll()` (prefer `refreshAll()` over deprecated `invalidateAll()`, as `refreshAll()` preserves `page.state`)

Manually invalidate load functions:

```js
// In load function
export async function load({ fetch, depends }) {
	depends('app:random');
	// ...
}

// In component
import { invalidate } from '$app/navigation';
function rerunLoadFunction() {
	invalidate('app:random');
}
```

## Dependency Tracking

Exclude from dependency tracking with `untrack`:

```js
export async function load({ untrack, url }) {
	if (untrack(() => url.pathname === '/')) {
		return { message: 'Welcome!' };
	}
}
```

### Implications for authentication

- Layout loads don't automatically rerun on CSR; guards in `+layout.server.js` require child pages to await the parent.
- To avoid missed auth checks and waterfalls, use hooks like `handle` for global protection or per-page server loads.

### Using getRequestEvent

- `getRequestEvent()` from `$app/server` retrieves the current server `RequestEvent`, letting shared functions (e.g. `requireLogin()`) access `locals`, `url`, etc., without parameter passing.

## Using forms

### Form actions

- A `+page.server.js` can export `export const actions: Actions = { default: async (event) => {…} }`; `<form method="POST">` in `+page.svelte` posts to the default action without any JS. `+page.js` or `+layout.js` or `+layout.server.js` can NOT export `actions`
- Name multiple actions (`login`, `register`) in `actions`, invoke with `action="?/register"` or `button formaction="?/register"`; do NOT use `default` name in this case.
- Each action gets `{ request, cookies, params }`, uses `await request.formData()`, sets cookies or DB state, and returns an object that appears on the page as `form` (typed via `PageProps`).

Example: Define a default action in `+page.server.ts`:

```ts
// file: src/routes/login/+page.server.ts
import type { Actions } from './$types';

export const actions: Actions = {
	default: async (event) => {
		// TODO log the user in
	}
};
```

Use it with a simple form:

```svelte
<!-- file: src/routes/login/+page.svelte -->
<form method="POST">
	<label>
		Email
		<input name="email" type="email">
	</label>
	<label>
		Password
		<input name="password" type="password">
	</label>
	<button>Log in</button>
</form>
```

### Validation errors

- Return `fail(400, { field, error: true })` from an action to send back status and data; display via `form?.field` and repopulate inputs with `value={form?.field ?? ''}`.
- Use `fail` instead of throwing so the nearest `+error.svelte` isn't invoked and the user can correct their input.
- `fail` payload must be JSON-serializable.

### Redirects

- In an action, call `redirect(status, location)` to send a 3xx redirect; this throws and bypasses form re-render.
- Client-side, use `goto()` from `$app/navigation` for programmatic redirects.

### Loading data after actions

- After an action completes (unless redirected), SvelteKit reruns `load` functions and re-renders the page, merging the action's return value into `form`.
- The `handle` hook runs once before the action; if you modify cookies in your action, you must also update `event.locals` there to keep `load` in sync.
- Do NOT assume `locals` persists automatically; set `event.locals` inside your action when auth state changes.

### Progressive enhancement

- Apply `{@attach enhance()}` from `$app/forms` to `<form>` to intercept submissions, prevent full reloads, update `form`, `page.form`, `page.status`, reset the form, refresh all data (`refreshAll`), navigate when `action` targets another page (matching native browser behavior), handle redirects, render errors, and restore focus. Do NOT use `onsubmit` event for progressive enhancement.
- To customize, pass `enhance` a callback that runs before submit and returns a handler; use `update({ reset?, refreshAll?, navigate? })` for default logic or `applyAction(result)` to apply form data without full refresh.
- You can also write your own `onsubmit` listener using `fetch`, then `deserialize` the response and `applyAction`/`refreshAll`; do NOT use `JSON.parse` for action responses.

```svelte
<script lang="ts">
	import type { PageProps } from './$types';
	import { enhance } from '$app/forms';
	let { form }: PageProps = $props();
</script>

<form method="POST" {@attach enhance()}>
	<!-- form content -->
</form>
```

## Remote functions (experimental)

- **What they are**: Type-safe server-only functions you call from the client. They always execute on the server, so they can access server-only modules (env, DB).
- If you choose to use them you can replace load functions and form actions with them.
- Works best in combination with asynchronous Svelte, i.e. using `await` expressions in `$derived` and template
- **Opt-in**: Enable in `vite.config.js`:

```js
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			experimental: {
				remoteFunctions: true
			},
			compilerOptions: {
				experimental: {
					async: true
				}
			}
		})
	]
});
```

- **Where and how**:
  - Place remote modules (files with a `remote` segment, e.g. `data.remote.ts` or `remote.ts`) anywhere in `src/` (except inside a `server` directory).
  - Export functions using `query` (also `query.batch`, `query.live`), `form`, `command`, `prerender` from `$app/server`.
  - Client imports become fetch-wrappers to generated HTTP endpoints.
  - Arguments/returns are serialized with devalue (supports Date, Map, custom transport).

### query: read dynamic data

Define:

```js
// src/routes/blog/data.remote.js
import { query } from '$app/server';
import * as db from '#lib/server/database.js';

export const getPosts = query(async () => {
	return db.posts();
});
```

Use in component (recommended with `await`):

```svelte
<script>
	import { getPosts } from './data.remote';
</script>

<ul>
	{#each await getPosts() as { title, slug } (slug)}
		<li><a href="/blog/{slug}">{title}</a></li>
	{/each}
</ul>
```

- **Args + validation**: Pass a Standard Schema (e.g. Valibot/Zod) as first param.

```js
import * as v from 'valibot';
export const getPost = query(v.string(), async (slug) => {
	/* ... */
});
```

- **Refresh/caching**: Calls are deduped and cached while active (`getPosts() === getPosts()`). Refresh via:

```svelte
<button onclick={() => getPosts().refresh()}>Check for new posts</button>
```

- Alternative props exist (`loading`, `error` typed `App.Error | undefined`, `current`) if you don't use `await`.
- **`query.batch(schema, async (args) => (arg, idx) => result)`**: Batches concurrent calls within the same macrotask to avoid N+1 queries.
- **`query.live(schema?, async function* (arg) { yield ... })`**: Real-time streaming query returning an `AsyncIterable`; exposes `connected`, `reconnect()`, and is itself async-iterable (`for await`).

### form: mutation via forms

Define with a Standard Schema:

```js
import * as v from 'valibot';
import { form } from '$app/server';
import * as db from '#lib/server/database.js';
import * as auth from '#lib/server/auth.js';
import { error, invalid, redirect } from '@sveltejs/kit';

export const createPost = form(
	v.object({
		title: v.pipe(v.string(), v.nonEmpty()),
		content: v.pipe(v.string(), v.nonEmpty())
	}),
	async ({ title, content }, issue) => {
		const user = await auth.getUser();
		if (!user) error(401, 'Unauthorized');

		if (await db.exists(title)) {
			invalid(issue.title('Title already taken'));
		}

		await db.insertPost(title, content);
		redirect(303, `/blog/${title}`);
	}
);
```

Use (form controls **MUST** use `fields.<name>.as(type, value?)` — manually specifying `name="..."` is rejected):

```svelte
<script>
	import { createPost } from '../data.remote';
</script>

<form {...createPost}>
	{#each createPost.fields.title.issues() as issue}
		<p>{issue.message}</p>
	{/each}
	<input {...createPost.fields.title.as('text')} />
	<textarea {...createPost.fields.content.as('text')}></textarea>
	<button>Publish</button>
</form>
```

- **Progressive enhancement**: Works without JS via `method`/`action`; with JS it submits via an attachment without full reload.
- **Fields & validation**:
  - Use `fields.<name>.as(type, value?)` (e.g. `'text'`, `'number'`, `'checkbox'`, `'radio'`, `'select'`, `'submit'`). Prefix sensitive field names with `_` (e.g. `_password`) so values are not sent back on non-JS validation errors.
  - Read/set values with `.fields.<name>.value()` / `.set(...)`; check issues with `.issues()` or `.fields.allIssues()`.
  - Call `createPost.validate()` on input/change or use `createPost.preflight(schema)` for client-side validation.
  - Use `myForm.for(id)` for multiple isolated instances of a form in a list.
  - For multiple submit buttons, add an action field to the schema and spread `myForm.fields.action.as('submit', 'register')` onto the button.
- **Returns**: Instead of redirect, return data; read at `createPost.result`.
- **Custom enhance**: Callback receives a `form` instance with `form.submit()` and `form.element`:

```svelte
<form {...createPost.enhance(async (form) => {
	if (await form.submit()) form.element.reset();
})}>
```

### command: programmatic writes

Define:

```js
import { command, query } from '$app/server';
import * as v from 'valibot';
import * as db from '#lib/server/database.js';

export const getLikes = query(v.string(), async (id) => {
	return db.likes.get(id);
});

export const addLike = command(v.string(), async (id) => {
	await db.likes.add(id);
	void getLikes(id).refresh();
});
```

Use:

```svelte
<script>
	import { getLikes, addLike } from './likes.remote';
	let { item } = $props();
</script>

<button onclick={() => addLike(item.id)}>add like</button>
<p>likes: {await getLikes(item.id)}</p>
```

- **Note**: Cannot be called during render. Prefer `form` when progressive enhancement without JS is desired.

### Single-flight mutations

- **Server-driven refreshes**: Call `void getPosts().refresh()`, `getPost(id).set(result)`, or `getLive(id).reconnect()` inside a `form` or `command` handler to send updated query data in the same response (in `form`, this replaces default invalidation of all loads/queries).
- **Client-requested refreshes**: Client requests updates with `form.submit().updates(...)` or `addLike(id).updates(...)` (supports `withOverride` for optimistic UI):

```js
await addLike(item.id).updates(getLikes(item.id).withOverride((n) => n + 1));
```

- The server handler **MUST** explicitly accept client-requested updates using `requested(queryFn, limit)` from `$app/server` (otherwise the client query enters an error state):

```js
import { requested } from '$app/server';
await requested(getLikes, 5).refreshAll();
// or iterate: for (const { arg, query, ignore } of requested(getLikes, 5)) { ... }
```

### prerender: build-time reads for static-ish data

Define:

```js
import { prerender } from '$app/server';
import * as db from '#lib/server/database.js';

export const getPosts = prerender(async () => {
	return db.sql`SELECT title, slug FROM post ORDER BY published_at DESC`;
});
```

- **Use anywhere** (including dynamic pages) to partially prerender data.
- **Args + validation**: Same schema approach as `query`.
- **Seed inputs**: Enumerate values for crawling during prerender:

```js
export const getPost = prerender(
	v.string(),
	async (slug) => {
		/* ... */
	},
	{
		inputs: () => ['first-post', 'second-post']
	}
);
```

- **Dynamic**: By default excluded from server bundle; set `{ dynamic: true }` if you must call with non-prerendered args.
- **Note**: If a page has `export const prerender = true` page option, you cannot use dynamic `query`s.

### Validation and security

- Use Standard Schema for `query`, `form`, `command`, `prerender` args to protect endpoints.
- Validation failures return 400 and pass through `handleError` in `src/hooks.server.ts` with `kind: 'validation'` and `issues` (`handleValidationError` was removed in SvelteKit 3):

```ts
// src/hooks.server.ts
import type { HandleServerError } from '@sveltejs/kit/hooks';

export const handleError: HandleServerError = ({ kind, issues }) => {
	if (kind === 'validation') {
		console.error(issues);
		return { message: 'Nice try, hacker!' };
	}
};
```

### getRequestEvent inside remote functions

- Access the current `RequestEvent`:

```ts
import { getRequestEvent, query } from '$app/server';

export const getProfile = query(async () => {
	const { cookies, locals } = getRequestEvent();
	// read cookies, reuse per-request work via locals, etc.
});
```

- Differences: cannot set headers (except cookies, only in `form`/`command`). Inside `query` (including `query.batch`/`query.live`), accessing `url`, `params`, or `route` throws an error — pass needed values as arguments instead. In `form`/`command`, `url`/`params`/`route` reflect the calling page (do not trust them for auth; check `locals`/cookies directly inside remote functions).

### Redirects

- Allowed in `query`, `form`, `prerender` via `redirect(...)`.
- Not allowed in `command` (use `error(...)`, or return `{ redirect }` and handle on client if absolutely necessary).

## Page options

#### prerender

- Set `export const prerender = true|false|'auto'` in page or layout modules; `true` generates static HTML, `false` skips, `'auto'` includes in SSR manifest.
- Applies to pages **and** `+server.js` routes (inherit parent flags); dynamic routes need `entries()` or `prerender.entries` (in `sveltekit(...)` options in `vite.config.js`) to tell the crawler which parameter values to use.
- Do NOT prerender pages that use form actions or rely on `url.searchParams` server-side.

#### entries

- In a dynamic route's `+page(.server).js` or `+server.js`, export `export function entries(): Array<Record<string,string>>` (can be async) to list parameter sets for prerendering.
- Overrides default crawling to ensure dynamic pages (e.g. `/blog/[slug]`) are generated.
- Do NOT forget to pair `entries()` with `export const prerender = true`.

### ssr

- `export const ssr = false` disables server-side rendering, sending only an HTML shell and turning the page into a client-only SPA.
- Use sparingly (e.g. when using browser-only globals); do NOT set both `ssr` and `csr` to `false` or nothing will render.

#### csr

- `export const csr = false` prevents hydration, omits JS bundle, disables `<script>`s, form enhancements, client routing, and HMR.
- Ideal for purely static pages (e.g. marketing or blog posts); do NOT disable CSR on pages requiring interactivity.

## State management

- Avoid shared server variables—servers are stateless and shared across users. Authenticate via cookies and persist to a database instead of writing to in-memory globals.
- Keep `load` functions pure: no side-effects or global store writes. Return data from `load` and pass it via `data` or `page.data`.
- For shared state across components without leaking across SSR requests, use Svelte's context API (`createContext`, or `setContext`/`getContext`), URL parameters for persistent filters, and `snapshot` from `$app/navigation` for ephemeral UI state tied to navigation history.

## Building your app

- Build runs in two phases: Vite compiles and prerenders (if enabled), then an adapter tailors output for your deployment target.
- Guard any code that should not execute at build time with `import { building } from '$app/env'; if (!building) { … }`.
- Preview your production build locally with `npm run preview` (Node-only unless the adapter provides its own preview implementation).

## Adapters

- Adapters transform the built app into deployable assets for various platforms (Cloudflare, Netlify, Node, Bun, static, Vercel, plus community adapters).
- Configure in `vite.config.js` via `sveltekit({ adapter: adapter(opts) })`, importing the adapter module and passing its options.
- Some adapters expose platform-specific context via `event.platform` in hooks and server routes.

## Single-page apps

- Turn your app into a fully CSR SPA by setting `export const ssr = false;` in the root `+layout.js`.
- For static hosting, use `@sveltejs/adapter-static` with a `fallback` HTML (e.g. `200.html`) in `vite.config.js` so client routing can handle unknown paths.
- You can still prerender select pages by enabling `prerender = true` and `ssr = true` in their individual `+page.js` or `+layout.js` modules.

## Advanced routing

- Rest parameters (`[...file]`) capture an unknown number of segments (e.g. `src/routes/hello/[...path]` catches all routes under `/hello`) and expose them as a single string; use a catch-all route `+error.svelte` to render nested custom 404 pages.
- Optional parameters (`[[lang]]`) make a segment optional, e.g. for `[[lang]]/home` both `/home` and `/en/home` map to the same route; cannot follow a rest parameter.
- Matchers are declared in a single `src/params.js` (or `src/params.ts`) using `defineParams` from `@sveltejs/kit/params` (NOT a `src/params/` directory) to constrain and optionally parse `[param=type]` with a function (returning the parsed value or `undefined`) or a Standard Schema, falling back to other routes or a 404 if matching fails.

### Advanced layouts

- Group directories `(app)` or `(marketing)` apply a shared layout without affecting URLs.
- Break out of the inherited layout chain per page with `+page@segment.svelte` (e.g. `+page@(app).svelte`) or per layout with `+layout@.svelte`.
- Use grouping judiciously: overuse can complicate nesting; sometimes simple composition or wrapper components suffice.

## Hooks

### Server hooks (`src/hooks.server.js`)

- `handle({ event, resolve })`: runs on every request; mutate `event.locals`, bypass routing, or call `await resolve(event, { transformPageChunk, filterSerializedResponseHeaders, preload })` to customize HTML, headers, and asset preloading.
- `handleFetch({ event, request, fetch })`: intercepts server-side `fetch` calls to rewrite URLs, forward cookies on cross-origin, or route internal requests directly to handlers.

### Shared hooks (`src/hooks.server.js` & `src/hooks.client.js`)

- `handleError({ kind, error, event, issues? })`: called for **all** errors (including rendering errors) on server or client; `kind` is `'app' | 'framework' | 'validation' | 'unknown'` (`'validation'` is server-only and includes `issues`). Log unknown errors and return an `App.Error` object (optional `status`/`message` override defaults) for `page.error` / `+error.svelte` / `<svelte:boundary>`.
- `init()`: runs once at server startup or browser app start for async setup (e.g. database connections).

### Universal hooks (`src/hooks.js`)

- `reroute({ url, fetch })`: map incoming `url.pathname` to a different route ID (without changing the address bar), optionally async and using `fetch`.
- `transport`: define `encode`/`decode` for custom types (e.g. class instances) to serialize them across server/client boundaries in loads, actions, snapshots, and remote functions.

## Errors

- App errors thrown with `error(status, message, extraProps?)` set the response code and render the nearest `+error.svelte` (or `<svelte:boundary>`) with `App.Error`, which always includes `status: number` and `message: string` (augment `App.Error` in `src/app.d.ts` for extra properties).
- Every error passes through `handleError` with a `kind` discriminant (`'app'`, `'framework'`, `'validation'`, `'unknown'`). Unknown exceptions default to `{ status: 500, message: 'Internal Error' }`.
- Errors in server handlers or `handle` return JSON or your `src/error.html` fallback based on `Accept` headers; errors during `load` or rendering bubble to `+error.svelte` / `<svelte:boundary>`.

## Link options

The following are HTML attributes you can put on any HTML element (or parent element).

- `data-sveltekit-preload-data="hover"|"tap"` preloads `load` on link hover (`touchstart`) or immediate tap; use `"tap"` for fast-changing data.
- `data-sveltekit-preload-code="eager"|"viewport"|"hover"|"tap"` preloads JS/CSS aggressively or on scroll/hover/tap to improve load times.
- `data-sveltekit-reload` forces full-page reload; `data-sveltekit-replacestate` replaces the current history entry; `data-sveltekit-reset="false"` preserves scroll position and focus (replaces `data-sveltekit-keepfocus` and `data-sveltekit-noscroll`); disable any option by setting its value to `"false"` (not `"off"`).

## Server-only modules

- `$app/env/private` and `$app/server` can only be imported into server-only files (`hooks.server.js`, `+page.server.js`, etc.); prevents leaking secrets to the client.
- Make your own modules server-only by including a `server` segment in the filename (e.g. `server.js`, `secrets.server.ts`) or placing them in any `server/` directory in your project (except inside `src/routes` or `static/`); any public-facing import chain to these files triggers a build error.

## Shallow routing

- Use `goto(path, { shallow: true, state, replace?, persistState?, reset? })` from `$app/navigation` to create or replace history entries without full navigation (do **NOT** use deprecated `pushState`/`replaceState`); read `page.state` and `page.shallow` (`{ url, params, route } | null`) from `$app/state`.
- Shallow navigations trigger navigation hooks with `navigation.shallow === true`. Ideal for UI like modals: `if (page.state.showModal) <Modal/>` and dismiss with `history.back()`.
- To embed a route's page component without navigation, preload data with `preloadData(href)` then `goto(href, { shallow: true, state: { ... } })`, falling back to `goto(href)`; note SSR and initial load have empty `page.state`, and shallow routing requires JS.

## Images

- Vite's asset handling inlines small files, adds hashes, and lets you `import logo from '...png'` for use in `<img src={logo}>`.
- Install `@sveltejs/enhanced-img` and add `enhancedImages()` (before `sveltekit()`) to your `vite.config.js`; use `<enhanced:img src="...jpg" alt="…"/>` to auto-generate `<picture>` tags with AVIF/WebP, responsive `srcset`/`sizes`, and intrinsic dimensions.
- For CMS or dynamic images, leverage a CDN with Svelte libraries like `@unpic/svelte`; always supply high-resolution originals (2×), specify `sizes` for LCP images, set `fetchpriority="high"`, constrain layout via CSS to avoid CLS, and include meaningful `alt` text.

## Reference docs

### Imports from `@sveltejs/kit`

- **error**: throw an HTTP error and halt request processing (pass extra `App.Error` properties as 3rd argument)

  ```js
  import { error } from '@sveltejs/kit';
  export function load() {
  	error(404, 'Not found');
  }
  ```

- **fail**: return a form action failure without throwing

  ```js
  import { fail } from '@sveltejs/kit';
  export const actions = {
  	default: async ({ request }) => {
  		const data = await request.formData();
  		if (!data.get('name')) return fail(400, { missing: true });
  	}
  };
  ```

- **invalid**: throw a validation error imperatively inside a remote `form` handler

  ```js
  import { invalid } from '@sveltejs/kit';
  invalid(issue.title('Already exists'));
  ```

- **isActionFailure**: type-guard for failures from `fail`

  ```js
  import { isActionFailure } from '@sveltejs/kit';
  if (isActionFailure(result)) {
  	/* handle invalid form */
  }
  ```

- **isHttpError**: type-guard for errors from `error`

  ```js
  import { isHttpError } from '@sveltejs/kit';
  try {
  	/* … */
  } catch (e) {
  	if (isHttpError(e, 404)) console.log('Not found');
  }
  ```

- **isRedirect**: type-guard for redirects from `redirect`

  ```js
  import { redirect, isRedirect } from '@sveltejs/kit';
  try {
  	redirect(302, '/login');
  } catch (e) {
  	if (isRedirect(e)) console.log('Redirecting');
  }
  ```

- **isValidationError**: type-guard for validation errors from `invalid`

- **normalizeUrl**: strip internal suffixes/trailing slashes

  ```js
  import { normalizeUrl } from '@sveltejs/kit';
  const { url, denormalize } = normalizeUrl('/foo/__data.json');
  url.pathname; // /foo
  ```

- **redirect**: throw a redirect response (pass `{ external: true }` or `{ external: ['https://...'] }` for external URLs)

  ```js
  import { redirect } from '@sveltejs/kit';
  export function load() {
  	redirect(303, '/dashboard');
  }
  ```

- Do **NOT** use `json()` or `text()` (deprecated in SvelteKit 3); use standard `Response.json(...)` and `new Response(...)` instead.

### Imports from `@sveltejs/kit/hooks`

- **sequence**: compose multiple `handle` hooks into one, merging their options

  ```js
  import { sequence } from '@sveltejs/kit/hooks';
  export const handle = sequence(handleOne, handleTwo);
  ```

### Imports from `@sveltejs/kit/env`

- **defineEnvVars**: declare typed/validated environment variables in `src/env.ts` (made available via `$app/env/private` and `$app/env/public`)

  ```ts
  // src/env.ts
  import { defineEnvVars } from '@sveltejs/kit/env';
  export const variables = defineEnvVars({
  	API_KEY: {},
  	PUBLIC_URL: { public: true, static: true }
  });
  ```

### Imports from `@sveltejs/kit/params`

- **defineParams**: declare parameter matchers in `src/params.ts` (function returning parsed value or `undefined`, or Standard Schema)

  ```ts
  // src/params.ts
  import { defineParams } from '@sveltejs/kit/params';
  import * as v from 'valibot';
  export const params = defineParams({
  	integer: v.pipe(v.string(), v.toNumber())
  });
  ```

### Imports from `$app/forms`

- **applyAction**: apply an `ActionResult` to update `page.form` and `page.status`

  ```js
  import { applyAction } from '$app/forms';
  // inside enhance callback:
  await applyAction(result);
  ```

- **deserialize**: parse a serialized form action response back into `ActionResult`

  ```js
  import { deserialize } from '$app/forms';
  const result = deserialize(await response.text());
  ```

- **enhance**: progressively enhance a `<form>` for AJAX submissions

  ```svelte
  <script>
    import { enhance } from '$app/forms';
  </script>
  <form method="POST" {@attach enhance()}>
  ```

### Imports from `$app/navigation`

- **afterNavigate**: run code after every client-side navigation. Needs to be called at component initialization

  ```js
  import { afterNavigate } from '$app/navigation';
  afterNavigate(({ type, to }) => console.log('navigated via', type));
  ```

- **beforeNavigate**: intercept and optionally cancel upcoming navigations. Needs to be called at component initialization

  ```js
  import { beforeNavigate } from '$app/navigation';
  beforeNavigate(({ cancel }) => {
  	if (!confirm('Leave?')) cancel();
  });
  ```

- **disableScrollHandling**: disable automatic scroll resetting after navigation

  ```js
  import { disableScrollHandling } from '$app/navigation';
  disableScrollHandling();
  ```

- **goto**: programmatically navigate within the app (rejects for non-app URLs; supports `{ replace?, reset?, refreshAll?, shallow?, state?, persistState? }`)

  ```svelte
  <script>
    import { goto } from '$app/navigation';
    function navigate() {
      goto('/dashboard', { replace: true });
    }
  </script>
  <button onclick={navigate}>navigate</button>
  ```

- **invalidate**: re-run `load` functions that depend on a given URL or custom key

  ```js
  import { invalidate } from '$app/navigation';
  await invalidate('/api/posts');
  ```

- **refreshAll**: re-run all `load` functions and refresh all active remote queries for the current page without resetting `page.state` (replaces deprecated `invalidateAll`)

  ```js
  import { refreshAll } from '$app/navigation';
  await refreshAll();
  ```

- **onNavigate**: hook invoked immediately before client-side navigations. Needs to be called at component initialization

  ```js
  import { onNavigate } from '$app/navigation';
  onNavigate(({ to }) => console.log('about to go to', to.url));
  ```

- **preloadCode**: import route modules ahead of navigation by route ID (e.g. `'/blog/[slug]'`; use `match` from `$app/paths` to convert a pathname)

  ```js
  import { preloadCode } from '$app/navigation';
  await preloadCode('/about');
  ```

- **preloadData**: load both code and data for a route ahead of navigation (returns `{ type: 'loaded' | 'redirect' | 'error', ... }`)

  ```js
  import { preloadData } from '$app/navigation';
  const result = await preloadData('/posts/1');
  ```

- **snapshot**: capture and restore ephemeral state across history navigations (replaces deprecated `export const snapshot`; call during component initialization)

  ```js
  import { snapshot } from '$app/navigation';
  snapshot({
  	capture: () => comment,
  	restore: (value) => (comment = value)
  });
  ```

- Do **NOT** use `pushState`, `replaceState`, or `invalidateAll` (deprecated in SvelteKit 3); use `goto(..., { shallow: true, state, replace? })` and `refreshAll()` instead.

### Imports from `$app/paths`

Do **NOT** use `base`, `assets`, or `resolveRoute` (removed in SvelteKit 3). Use:

- **asset**: resolve a file in `static/` (no leading `/`)

  ```svelte
  <script>
    import { asset } from '$app/paths';
  </script>
  <img src={asset('logo.png')} alt="Logo" />
  ```

- **resolve**: resolve a pathname (no leading `/`) or a route ID (starts with `/`) with parameters, prefixing the base path

  ```js
  import { resolve } from '$app/paths';
  resolve('about');
  resolve('/blog/[slug]', { slug: 'hello' });
  ```

- **match**: match a pathname or URL to `{ id, params } | null`

  ```js
  import { match } from '$app/paths';
  const route = await match('blog/hello');
  ```

### Imports from `$app/server`

- **getRequestEvent**: retrieve the current server `RequestEvent`

  ```js
  import { getRequestEvent } from '$app/server';
  export function load() {
  	const event = getRequestEvent();
  	console.log(event.url);
  }
  ```

- **read**: read a static asset imported by Vite as a `Response`

  ```js
  import { read } from '$app/server';
  import fileUrl from './data.txt';
  const res = read(fileUrl);
  console.log(await res.text());
  ```

- Also exports remote function APIs and types: `query`, `form`, `command`, `prerender`, `requested`.

### Imports from `$app/state`

- **navigating**: read-only object describing any in-flight navigation (properties are `null` when idle)

  ```svelte
  <script>
    import { navigating } from '$app/state';
    console.log(navigating.from, navigating.to);
  </script>
  ```

- **page**: read-only reactive info about the current page (`url` as `ReadonlyURL`, `params`, `route`, `status`, `error`, `data`, `state`, `shallow`, `form`)

  ```svelte
  <script>
    import { page } from '$app/state';
    const path = $derived(page.url.pathname);
  </script>
  {path}
  ```

- **updated**: reactive flag for new app versions (`updated.current` updates automatically on data/remote/form responses, tab visibility/focus, and a 1-hour default poll interval; call `updated.check()` to poll immediately)

  ```svelte
  <script>
    import { updated } from '$app/state';
    $effect(() => {
      if (updated.current) {
        alert('A new version is available. Refresh?');
      }
    });
  </script>
  ```

### Imports from `$app/env`, `$app/env/private`, `$app/env/public`

- **`$app/env`** (replaces removed `$app/environment`): `browser`, `building`, `dev`, `version` (also available in service workers).
- **`$app/env/private`**: private environment variables declared in `src/env.ts` (server-only; dynamic by default or compile-time inlined with `static: true`).

  ```js
  import { API_KEY } from '$app/env/private';
  ```

- **`$app/env/public`**: public environment variables declared with `public: true` in `src/env.ts` (safe on client; also available in `src/app.html` as `%sveltekit.env.NAME%`).

  ```js
  import { PUBLIC_URL } from '$app/env/public';
  ```

- Do **NOT** use `$env/dynamic/*` or `$env/static/*` (deprecated in SvelteKit 3).

### Imports from `$app/manifest`

- Exports `assets`, `immutable`, `prerendered`, and `routes` (available anywhere, including service workers; replaces removed `$service-worker`).

### `#lib` alias

Subpath import alias for `src/lib` declared in `package.json` `imports` (`"#lib": "./src/lib/index.js"`, `"#lib/*": "./src/lib/*"`; replaces `$lib` from SvelteKit 2; include file extensions):

```svelte
<script>
  import Button from '#lib/Button.svelte';
</script>
<Button>Click me</Button>
```

means that there's a component at `src/lib/Button.svelte`.
