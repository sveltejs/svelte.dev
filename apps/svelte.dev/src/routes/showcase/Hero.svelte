<!--@component
the heading of the page and its sites under it, which fly through one after another as the page
scrolls where the browser can do that, and stand in a carousel where it cannot. sets `seen` while
it is on screen
-->
<script lang="ts">
	import Carousel from './Carousel.svelte';
	import Flight from './Flight.svelte';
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
	style:--n={sites.length}
	{@attach on_screen((entry) => (seen = entry.isIntersecting))}
	{@attach morph_history}
>
	<!-- held in the window while the sites fly through, where they do -->
	<div class="pin">
		<div class="intro">
			<h1>Built with <span>Svelte</span></h1>
			<p>From newsrooms to public services, popular brands and leading industries</p>
		</div>

		<!-- the one or the other, the flight where the page's scrolling can move it -->
		<div class="flown">
			<Flight {sites} sizes="(min-width: 48.75em) 560px, 72vw" />
		</div>

		<div class="turned">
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
	</div>
</div>

<style>
	.hero {
		/* how wide a site is in the flight, and how far the page scrolls to bring on the next */
		/* no wider than leaves the heading, the tail and its name room in the window with it */
		--card: clamp(22rem, min(72vw, 100svh - 38rem), 52rem);
		--step: 28vh;

		position: relative;
		/* a stacking context of its own, or safari drops frames as the ring turns */
		isolation: isolate;
		overflow: clip;
	}

	/* as tall as the window under the nav, with the heading and the sites in the middle of
	   it, so a tall window does not leave them at the top with nothing under them. the room
	   over and under them is shared out evenly, but never less over them than the page
	   leaves at the top of any other, which is all there is in a window too short to share */
	.pin {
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

	.flown {
		display: none;
	}

	/* not where motion has been paused, which stops this too: the carousel stands still in its
	   place there, to be turned by hand.

	   the flight in place of the carousel wherever it can be told, which is where the story
	   further down is too: the hero is a step taller for each site after the first, and a step and
	   a half more for them all to fly off in, and what is in it is held in the window while
	   the page scrolls through that */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			:global(html:not(.showcase-paused)) .hero {
				height: calc(
					100svh - var(--sk-nav-height) - var(--sk-banner-height) + (var(--n) + 0.5) * var(--step)
				);
			}

			:global(html:not(.showcase-paused)) .pin {
				position: sticky;
				/* under the banner, and under the nav where that is at the top */
				top: var(--sk-banner-height);
				height: calc(100svh - var(--sk-nav-height) - var(--sk-banner-height));
				min-height: 0;

				@media (min-width: 52em) {
					top: var(--sk-nav-height);
				}
			}

			:global(html:not(.showcase-paused)) .flown {
				display: block;
			}

			:global(html:not(.showcase-paused)) .turned {
				display: none;
			}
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
