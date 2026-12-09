<!--@component
the heading of the page and the carousel of sites under it. sets `seen` while it is on screen
-->
<script lang="ts">
	import Carousel from './Carousel.svelte';
	import { morph, morph_history, prime } from './morph.ts';
	import { on_screen } from './on-screen.ts';
	import PauseButton from './PauseButton.svelte';
	import { get_player } from './player.svelte.ts';
	import type { Site } from './sites.ts';

	interface Props {
		/** round the carousel, in turn */
		sites: Site[];
		/** the hero is on screen */
		seen?: boolean;
	}

	let { sites, seen = $bindable(true) }: Props = $props();

	const player = get_player();
</script>

<div
	class="hero"
	{@attach on_screen((entry) => (seen = entry.isIntersecting))}
	{@attach morph_history}
>
	<div class="intro">
		<h1>Built with <span>Svelte</span></h1>
		<p>From newsrooms to public services, popular brands and leading industries</p>
	</div>

	<Carousel
		{sites}
		autoplay={player.autoplay}
		sizes="(min-width: 48.75em) 560px, 72vw"
		onpick={morph}
		onprime={prime}
	>
		{#snippet controls()}
			<PauseButton where="inline" />
		{/snippet}
	</Carousel>
</div>

<style>
	.hero {
		position: relative;
		/* a stacking context of its own, or safari drops frames as the ring turns */
		isolation: isolate;
		overflow: clip;

		/* as tall as the window under the nav, with the heading and the carousel in the middle of
		   it, so a tall window does not leave them at the top with nothing under them. the room
		   over and under them is shared out evenly, but never less over them than the page
		   leaves at the top of any other, which is all there is in a window too short to share */
		display: flex;
		flex-direction: column;
		min-height: calc(100svh - var(--sk-nav-height) - var(--sk-banner-height));

		&::before,
		&::after {
			content: '';
			flex: 1 1 0;
		}

		&::before {
			min-height: var(--sk-page-padding-top);
		}
	}

	.intro {
		position: relative;
		z-index: 1;
		padding: 0 var(--sk-page-padding-side);
		text-align: center;

		/* keeps the text clear of the screenshots, like the headings on the home page */
		h1,
		p {
			filter: drop-shadow(0 0 1rem var(--sk-bg-1)) drop-shadow(0 0 1rem var(--sk-bg-1));
		}
	}

	h1 {
		margin: 0;
		font: var(--display-font);
		letter-spacing: -0.02em;
		color: var(--sk-fg-1);

		span {
			color: var(--sk-fg-accent);
		}
	}

	p {
		max-width: 20em;
		margin: 2.4rem auto 0;
		font: var(--lede-font);
		color: var(--sk-fg-3);
		text-wrap: balance;
	}
</style>
