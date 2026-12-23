<script lang="ts">
	import { page } from '$app/state';
	import { remember_private, wants_private } from '#lib/atproto/private-choice.js';
	import HandleInput from '#lib/components/HandleInput.svelte';

	const LEADING_AT_REGEX = /^@/;
	const AT_URI_REGEX = /^at:\/\//;
	const TRAILING_SLASH_REGEX = /\/+$/;

	let busy = $state(false);
	let message = $state('');

	// a known account changing its permissions: nothing to type
	const enabling = $derived(page.url.searchParams.has('private'));

	// Accepts a handle, a DID, an at:// URI, or a pasted profile / apps URL.
	function normalize(input: string) {
		let s = input.trim().replace(LEADING_AT_REGEX, '');
		// the authority of an at:// URI comes first; the account of a web URL comes last
		if (AT_URI_REGEX.test(s)) return s.replace(AT_URI_REGEX, '').split('/')[0];
		if (s.includes('/')) {
			s = s.replace(TRAILING_SLASH_REGEX, '');
			s = s.slice(s.lastIndexOf('/') + 1);
		}
		return s.split('?')[0].replace(LEADING_AT_REGEX, '');
	}

	async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const actor = String(form.get('actor'));
		const wanted = enabling || form.has('private');
		busy = true;
		message = '';
		try {
			const { sign_in, supports_private } = await import('#lib/atproto/browser.js');
			const who = normalize(actor);
			remember_private(wanted);
			await sign_in(who, {
				// enabled from /accounts: support is already known
				private_apps: enabling || (wanted && (await supports_private(who))),
				can_delete: page.url.searchParams.has('delete')
			});
		} catch (e) {
			console.warn(e);
			message = `Could not log in as “${actor}”. Check the handle and try again.`;
		}
		busy = false;
	}
</script>

<svelte:head>
	<title>Log in • Svelte</title>
</svelte:head>

<form
	class="login"
	onsubmit={submit}
	{@attach (form) => {
		if (enabling) form.requestSubmit();
	}}
>
	<label for="actor">
		<h1>Log in with your Atmosphere account</h1>
	</label>

	<div class="row">
		<HandleInput
			--height="3.6rem"
			id="actor"
			name="actor"
			required
			defaultValue={page.url.searchParams.get('actor') ?? ''}
			aria-invalid={message ? true : undefined}
			aria-describedby={message ? 'login-error' : undefined}
		/>
		<button class="raised primary" disabled={busy}>{busy ? '...' : 'Log in'}</button>
	</div>

	{#if !enabling}
		<label class="private">
			<input
				type="checkbox"
				name="private"
				defaultChecked={true}
				{@attach (input) => {
					input.checked = wants_private();
				}}
			/>
			Enable private apps (beta)
		</label>
	{/if}

	{#if message}
		<p id="login-error" class="error" role="alert">{message}</p>
	{/if}

	<details>
		<summary>What is an Atmosphere account?</summary>
		<p>
			It's an account on the <a href="https://atproto.com" target="_blank" rel="noreferrer">
				AT Protocol
			</a>: you own your data, and one account works in every compatible app, like
			<a href="https://bsky.app" target="_blank" rel="noreferrer">Bluesky</a>
			or <a href="https://tangled.org" target="_blank" rel="noreferrer">Tangled</a>. Your playground
			apps are saved to it.
		</p>
	</details>
</form>

<style>
	.login {
		max-width: 40rem;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 2rem 2rem 4rem 2rem;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 1rem;
		font: var(--sk-font-ui-medium);

		/* no viewport unit accounts for the on-screen keyboard: stay above it */
		@media (pointer: coarse) {
			min-height: 0;
			padding-top: 6rem;
		}
	}

	h1 {
		font: var(--sk-font-h3);
		margin-bottom: 1rem;
		text-wrap: balance;
	}

	.row {
		display: flex;
		gap: 0.6rem;
	}

	.private {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		font: var(--sk-font-ui-small);
	}

	button {
		width: 10rem;
	}

	.error {
		color: var(--sk-fg-accent);
		font: var(--sk-font-ui-small);
	}

	details {
		/* room for the answer: opening it must not move the centered form */
		min-height: 12.5rem;
		font: var(--sk-font-ui-small);

		p {
			margin-top: 0.6rem;
			font: var(--sk-font-body-small);
		}
	}

	summary {
		width: fit-content;
		color: var(--sk-fg-3);
		cursor: pointer;
	}
</style>
