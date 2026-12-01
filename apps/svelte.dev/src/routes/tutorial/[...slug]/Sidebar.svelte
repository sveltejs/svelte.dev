<script>
	import { createEventDispatcher } from 'svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Text from '@sveltejs/site-kit/components/Text.svelte';
	import PageControls from '#lib/components/PageControls.svelte';
	import RelatedLinks from '#lib/components/RelatedLinks.svelte';
	import { session_storage } from '#lib/storage.js';

	/** @type {import('#lib/tutorial/index.d.ts').Exercise} */
	export let exercise;

	/** @type {HTMLElement} */
	export let sidebar;

	/** @type {Array<{ breadcrumbs: string[], path: string }> | undefined} */
	export let related;

	const dispatch = createEventDispatcher();

	const namespace = 'svelte.dev/tutorial';
	const copy_enabled = `${namespace}:copy_enabled`;

	let show_modal = false;
</script>

<section bind:this={sidebar}>
	<div
		class="text"
		on:copy={(e) => {
			if (session_storage.get(copy_enabled)) return;

			/** @type {HTMLElement | null} */
			let node = /** @type {HTMLElement} */ (e.target);

			while (node && node !== e.currentTarget) {
				if (node.nodeName === 'PRE') {
					show_modal = true;

					e.preventDefault();
					return;
				}

				node = /** @type {HTMLElement | null} */ (node.parentNode);
			}
		}}
	>
		{#if related}
			<RelatedLinks links={related} />
		{/if}

		<!-- svelte-ignore a11y-click-events-have-key-events -->
		<!-- svelte-ignore a11y-no-static-element-interactions -->
		<div
			on:click={(e) => {
				const target = /** @type {HTMLElement} */ (e.target);

				/** @type {HTMLElement | null} */
				const link = target.closest('[data-file]');

				if (link?.dataset.file) {
					dispatch('select', { file: link.dataset.file });
				}

				/** @type {HTMLElement | null} */
				const node = target.closest('.filename');

				if (node) {
					const ext = node.dataset.ext || '';
					const file = exercise.scope.prefix + node.textContent + ext;

					dispatch('select', { file });
				}
			}}
		>
			<Text>
				{@html exercise.html}
			</Text>
		</div>

		<PageControls
			repo="https://github.com/sveltejs/svelte.dev/edit/main/apps/svelte.dev/content/{exercise.dir}"
			prev={exercise.prev && {
				title: exercise.prev.title,
				path: `/tutorial/${exercise.prev.slug}`
			}}
			next={exercise.next && {
				title: exercise.next.title,
				path: `/tutorial/${exercise.next.slug}`
			}}
		/>
	</div>
</section>

{#if show_modal}
	<Modal on:close={() => (show_modal = false)}>
		<div class="modal-contents">
			<h2>Copy and paste is currently disabled!</h2>

			<p>
				We recommend typing the code into the editor to complete the exercise, as this results in
				better retention and understanding.
			</p>
			<label>
				<input
					type="checkbox"
					on:change={(e) => {
						session_storage.set(copy_enabled, e.currentTarget.checked ? 'true' : '');
					}}
				/>
				enable copy-and-paste for the duration of this session
			</label>

			<button class="raised primary" on:click={() => (show_modal = false)}>OK</button>
		</div>
	</Modal>
{/if}

<style>
	section {
		display: flex;
		flex-direction: column;
		flex: 1 1 auto;

		overflow-y: auto;
	}

	.text {
		flex: 1 1 auto;
		padding: 2.2rem var(--sk-page-padding-side);
		background: var(--sk-bg-1);

		:global {
			[data-file],
			.filename {
				cursor: pointer;
				text-align: left;

				&::before {
					position: relative;
					content: '';
					display: inline-block;
					width: 1rem;
					height: 1rem;
					top: 0.1rem;
					margin-right: 0.5rem;
					background: currentColor;
					mask: url(icons/file) 50% 50% no-repeat;
					mask-size: 100%;
				}
			}

			.desktop {
				display: none;
			}

			.copy-to-clipboard {
				display: none;
			}
		}
	}

	.modal-contents {
		label {
			user-select: none;
			font: var(--sk-font-ui-medium);
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}
	}

	@media (max-width: 49.9375em) {
		.text {
			border-right: none;
		}
	}

	@media (min-width: 50em) {
		.text :global(.mobile) {
			display: none;
		}

		.text :global(.desktop) {
			display: inline;
		}
	}
</style>
