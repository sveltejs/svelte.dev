<script lang="ts">
	import { finish_login, remember_private, sign_out } from '#lib/atproto/browser.js';
	import { storage_key } from '../../_config.js';
	import { remember_account } from '../remote.js';

	async function finish() {
		const login = await finish_login();
		const handle = await remember_account(login).catch(async (e) => {
			// no tokens without the cookie: it is what sandboxes the previews
			await sign_out(login.did).catch(() => {});
			throw e;
		});
		remember_private(handle, login.private_apps);
		// an authorization page with COOP severs the opener: localStorage is the side channel
		localStorage.setItem(storage_key, String(Date.now()));
		window.close();
	}
</script>

<div class="callback">
	{#await finish()}
		<p>Logging in...</p>
	{:then}
		<p>Logged in. You can close this window.</p>
	{:catch e}
		<h1>Login failed</h1>
		<p>{e.message}</p>
		<p><a href="/auth/login/atproto">Try again</a></p>
	{/await}
</div>

<style>
	.callback {
		max-width: 40rem;
		height: 100vh;
		margin: 0 auto;
		padding: 2rem;
		display: flex;
		flex-direction: column;
		justify-content: center;
		font: var(--sk-font-ui-medium);
	}
</style>
