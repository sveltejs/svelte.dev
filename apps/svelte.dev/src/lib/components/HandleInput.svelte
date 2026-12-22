<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Avatar from './Avatar.svelte';

	interface Actor {
		did: string;
		handle: string;
		avatar?: string;
	}

	interface Props extends HTMLInputAttributes {
		/** where the suggestions open */
		placement?: 'above' | 'below';
	}

	let { placement = 'below', ...rest }: Props = $props();

	const SEARCH_URL = 'https://public.api.bsky.app/xrpc/app.bsky.actor.searchActorsTypeahead';
	const DEBOUNCE_MS = 150;
	const LEADING_AT_REGEX = /^@/;
	const SPACES_REGEX = /\s+/g;
	// a DID, an at:// URI or a pasted URL: nothing to suggest
	const NOT_A_HANDLE_REGEX = /[:/]/;

	const id = $props.id();

	let input: HTMLInputElement;
	let actors: Actor[] = $state.raw([]);
	let active = $state(-1);
	let request: AbortController | undefined;

	const open = $derived(actors.length > 0);

	function close() {
		request?.abort();
		actors = [];
		active = -1;
	}

	/** Only a help: when the search is down, the field is a plain input. */
	async function suggest(q: string) {
		request?.abort();
		const { signal } = (request = new AbortController());
		active = -1;
		if (q.length < 2 || NOT_A_HANDLE_REGEX.test(q)) return close();

		try {
			await new Promise((fulfil) => setTimeout(fulfil, DEBOUNCE_MS));
			if (signal.aborted) return;
			const params = new URLSearchParams({ q, limit: '5' });
			const response = await fetch(`${SEARCH_URL}?${params}`, { signal });
			if (!response.ok) throw new Error(`${response.status}`);
			const found: { actors: Actor[] } = await response.json();
			if (signal.aborted) return;
			actors = found.actors.filter(({ handle }) => handle !== 'handle.invalid');
			active = -1;
		} catch {
			if (!signal.aborted) close();
		}
	}

	function pick({ handle }: Actor) {
		input.value = handle;
		close();
	}

	function onkeydown(e: KeyboardEvent) {
		// Enter and arrows belong to the IME while it composes
		if (!open || e.isComposing) return;

		if (e.key === 'ArrowDown') {
			active = (active + 1) % actors.length;
		} else if (e.key === 'ArrowUp') {
			active = (active <= 0 ? actors.length : active) - 1;
		} else if (e.key === 'Enter' && active >= 0) {
			pick(actors[active]);
		} else if (e.key === 'Escape') {
			close();
		} else {
			return;
		}

		e.preventDefault();
	}
</script>

<div class="handle-input">
	<input
		placeholder="handle.atmosphere.social"
		autocomplete="off"
		autocapitalize="none"
		autocorrect="off"
		spellcheck="false"
		inputmode="url"
		{...rest}
		bind:this={input}
		role="combobox"
		aria-autocomplete="list"
		aria-expanded={open}
		aria-controls="{id}-list"
		aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
		oninput={() => {
			// phone keyboards add a space after a dot
			const value = input.value.replace(SPACES_REGEX, '');
			if (value !== input.value) input.value = value;
			suggest(value.replace(LEADING_AT_REGEX, ''));
		}}
		{onkeydown}
		onblur={close}
	/>

	<ul id="{id}-list" class={placement} role="listbox" aria-label="Suggestions" hidden={!open}>
		{#each actors as actor, i (actor.did)}
			<li
				id="{id}-{i}"
				role="option"
				tabindex="-1"
				aria-label={actor.handle}
				aria-selected={i === active}
				onmousedown={(e) => {
					// keeps the focus in the field
					e.preventDefault();
					pick(actor);
				}}
			>
				<!-- the thumbnail is much lighter -->
				<Avatar
					src={actor.avatar?.replace('/img/avatar/', '/img/avatar_thumbnail/')}
					name={actor.handle}
				/>
				<span class="handle">{actor.handle}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.handle-input {
		position: relative;
		flex: 1;
		min-width: var(--min-width, 0);
	}

	input {
		width: 100%;
		height: var(--height, 3.2rem);
		padding: 0 1rem;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		background: var(--sk-bg-1);
		color: inherit;
		font: inherit;

		&[aria-invalid] {
			border-color: var(--sk-fg-accent);
		}
	}

	ul {
		position: absolute;
		left: 0;
		right: 0;
		z-index: 3;
		margin: 0;
		padding: 0.4rem;
		list-style: none;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		background: var(--sk-bg-1);
		box-shadow: 0 0.4rem 1.2rem rgb(0 0 0 / 0.2);
		font: var(--sk-font-ui-small);

		&[hidden] {
			display: none;
		}

		&.below {
			top: calc(100% + 0.4rem);
		}

		&.above {
			bottom: calc(100% + 0.4rem);
		}
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.4rem 0.6rem;
		border-radius: var(--sk-border-radius);
		white-space: nowrap;
		cursor: pointer;

		&:hover,
		&[aria-selected='true'] {
			background: var(--sk-bg-3);
		}
	}

	.handle {
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--sk-fg-1);
	}
</style>
