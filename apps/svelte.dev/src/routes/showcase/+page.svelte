<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { arrange } from './arrange.ts';
	import Category from './Category.svelte';
	import World from './World.svelte';
	import Hero from './Hero.svelte';
	import Mosaic from './Mosaic.svelte';
	import Outro from './Outro.svelte';
	import PauseButton from './PauseButton.svelte';
	import { Player, paused_class, paused_key, set_player } from './player.svelte.ts';
	import { categories, hero, members, more } from './sites.ts';

	const sections = categories.flatMap((category, n) => {
		// the large ones go to those that move, on the left in one category and the right in the next
		const tiles = arrange(members(category.id), (site) => site.clip !== undefined, n % 2 === 1);

		// one with nothing in it is left out, which the tests catch first
		return tiles.length ? [{ ...category, tiles }] : [];
	});

	/** plays the clips in the list, and says whether anything moves on its own */
	const player = set_player(new Player());

	onMount(() => player.restore());

	/** marks the page as paused before it is first painted, so it does not change to it after */
	const mark_paused = `try {
		if (localStorage.getItem('${paused_key}')) document.documentElement.classList.add('${paused_class}');
	} catch {}`;

	/**
	 * the hero is on screen, where on phones the floating button would cover the carousel's own
	 * buttons, so it gives way to one under the carousel
	 */
	let hero_seen = $state(true);

	/**
	 * holds the first category back while the hero's sites are where it will be, and lets it in
	 * as the last of them goes. back again if the page scrolls back up to them, so the two are
	 * never over each other. only ever hidden by this, so it is there without scripts
	 */
	function arrive(index: HTMLElement) {
		const mark = index.previousElementSibling!;
		const pin = mark.previousElementSibling?.querySelector<HTMLElement>('.pin');
		let done: ReturnType<typeof setTimeout>;
		let observer: IntersectionObserver | undefined;
		/** it has come in once, which is the only time it makes an entrance of it */
		let arrived = false;

		function watch() {
			observer?.disconnect();

			// where the hero's end is in the window as it lets go: the bottom of what it holds
			// there, which is above the nav where that is at the bottom
			const top = pin ? parseFloat(getComputedStyle(pin).top) : NaN;
			const held = Number.isNaN(top) ? innerHeight : top + pin!.offsetHeight;
			// and a little way up from there, which is as the last of the hero's sites fade out
			// where it will be, so it comes in as they go and the window is never left empty
			const line = Math.round(innerHeight - held + innerHeight * 0.1);

			observer = new IntersectionObserver(
				([entry]) => {
					clearTimeout(done);

					// the hero's end is above that, or off the top of the window
					if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
						if (!index.classList.contains('waiting')) return;
						// one after another the first time, and after that just back as it went
						const how = arrived ? 'returning' : 'arriving';
						arrived = true;
						index.classList.replace('waiting', how);
						// and nothing of it left on them after, so nothing else they do waits on it
						done = setTimeout(() => index.classList.remove(how), 1000);
					} else {
						index.classList.remove('arriving', 'returning');
						index.classList.add('waiting');
					}
				},
				// everything above that too, however far, so a jump straight past the hero, by a link
				// or the end key, is seen as well as scrolling through it, and the list is not left hidden
				{ rootMargin: `1000000px 0px -${line}px 0px` }
			);
			observer.observe(mark);
		}

		watch();
		addEventListener('resize', watch);

		return () => {
			observer?.disconnect();
			removeEventListener('resize', watch);
			clearTimeout(done);
			index.classList.remove('waiting', 'arriving', 'returning');
		};
	}
</script>

<svelte:head>
	<title>Showcase • Svelte</title>

	<meta name="twitter:title" content="Showcase • Svelte" />
	<meta name="twitter:description" content="Websites built with Svelte and SvelteKit" />
	<meta name="description" content="Websites built with Svelte and SvelteKit" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content="{page.url.origin}/showcase/card.png" />
	<meta name="og:image" content="{page.url.origin}/showcase/card.png" />

	{@html `<script>${mark_paused}<` + `/script>`}
</svelte:head>

<div class="showcase">
	<!-- first, so the keyboard reaches it before anything that moves, and always there, so clips
	     can be stopped before they start -->
	<PauseButton where="float" tucked={hero_seen} />

	<Hero sites={hero} bind:seen={hero_seen} />

	<!-- where the hero ends, which the first category waits on -->
	<div class="mark" aria-hidden="true"></div>

	<div class="index" {@attach arrive}>
		{#each sections as section (section.id)}
			<Category id={section.id} title={section.title}>
				<Mosaic tiles={section.tiles} />
			</Category>
		{/each}

		<Category id="also" title="And many more">
			<World sites={more} />
		</Category>

		<Outro />
	</div>
</div>

<style>
	.showcase {
		/* links land below the banner on small screens, where the site nav is at the bottom,
		   otherwise below the nav */
		--anchor-offset: calc(var(--sk-banner-height) + 3.2rem);

		/* the opening lines and the closing ones */
		--display-font: 400 clamp(5.6rem, 1.6rem + 7.6vw, 13.6rem) / 0.95 var(--sk-font-family-heading);
		--lede-font: 400 clamp(2rem, 1.5rem + 0.8vw, 2.8rem) / 1.4 var(--sk-font-family-body);

		/* how far the page scrolls to bring on each of the hero's sites */
		--hero-step: 28vh;

		/* for what is pressed in a little as it is clicked */
		--quad-out: cubic-bezier(0.25, 0.46, 0.45, 0.94);

		@media (min-width: 52em) {
			--anchor-offset: calc(var(--sk-nav-height) + 3.2rem);
		}
	}

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			/* and the button that floats stays, on phones too, since the hero then has no buttons
			   of its own for it to be over, nor one of its own in its place */
			.showcase :global(.autoplay.float.tucked:not(:focus-within)) {
				opacity: 1;
				transform: none;
				visibility: visible;
			}

			/* up into the hero, to where its sites were, so that once the last of them has gone
			   little of the window is left empty above the first category */
			:global(html:not(.showcase-paused)) .index {
				margin-top: -53vh;

				/* further where the window is wide, and the hero's heading takes less of it */
				@media (min-width: 40em) {
					margin-top: -64vh;
				}
			}
		}
	}

	/* the first category comes in as the hero's last site leaves: its heading, then its first few
	   sites one after another, up a little way out of nothing. by a set time rather than by how
	   far the page has scrolled, so it is all there however fast that is */
	.index:global(.waiting)
		> :global(.category:first-child)
		:global(:is(h2, .site:nth-child(-n + 4))) {
		opacity: 0;
		translate: 0 1.6rem;
		/* out quicker than it comes in, as the page goes back up to the hero */
		transition:
			opacity 0.15s,
			translate 0s 0.15s;
	}

	/* the heading and the large one come the furthest, the next two half as far, and the last
	   only fades in, so they do not all move as one */
	.index:global(.waiting) > :global(.category:first-child) :global(.site:nth-child(2)),
	.index:global(.waiting) > :global(.category:first-child) :global(.site:nth-child(3)) {
		translate: 0 0.8rem;
	}

	.index:global(.waiting) > :global(.category:first-child) :global(.site:nth-child(4)) {
		translate: none;
	}

	/* the rest of the sites and all after them are held back too, without which the bottom of
	   the window shows them under the hero while its sites are still flying */
	.index:global(.waiting) > :global(.category:first-child) :global(.site:nth-child(n + 5)),
	.index:global(.waiting) > :global(:not(.category:first-child)) {
		opacity: 0;
		transition: opacity 0.15s;
	}

	/* and are back at once, all together, so nothing further down is waited for by anyone
	   scrolling straight past the hero */
	.index:global(.arriving) > :global(.category:first-child) :global(.site:nth-child(n + 5)),
	.index:global(.arriving) > :global(:not(.category:first-child)),
	.index:global(.returning) > :global(.category:first-child) :global(.site:nth-child(n + 5)),
	.index:global(.returning) > :global(:not(.category:first-child)) {
		transition: opacity 0.15s;
	}

	:global(html.showcase-paused)
		.index:global(.waiting)
		> :global(.category:first-child)
		:global(.site:nth-child(n + 5)),
	:global(html.showcase-paused) .index:global(.waiting) > :global(:not(.category:first-child)) {
		opacity: 1;
	}

	/* nothing flies where motion is paused, so there is nothing for it to keep clear of */
	:global(html.showcase-paused)
		.index:global(.waiting)
		> :global(.category:first-child)
		:global(:is(h2, .site:nth-child(-n + 4))) {
		opacity: 1;
		translate: none;
	}

	.index:global(.arriving)
		> :global(.category:first-child)
		:global(:is(h2, .site:nth-child(-n + 4))) {
		transition:
			opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1),
			translate 0.5s cubic-bezier(0.22, 1, 0.36, 1);
	}

	/* that is the first time only. after it has been seen once it comes back as it went, at
	   once and all together, when the page goes up to the hero and down again */
	.index:global(.returning)
		> :global(.category:first-child)
		:global(:is(h2, .site:nth-child(-n + 4))) {
		transition: opacity 0.15s;
	}

	/* the large one first after the heading, the smaller ones closer together after it */
	.index:global(.arriving) > :global(.category:first-child) :global(.site:nth-child(1)) {
		transition-delay: 0.09s;
	}

	.index:global(.arriving) > :global(.category:first-child) :global(.site:nth-child(2)) {
		transition-delay: 0.19s;
	}

	.index:global(.arriving) > :global(.category:first-child) :global(.site:nth-child(3)) {
		transition-delay: 0.26s;
	}

	.index:global(.arriving) > :global(.category:first-child) :global(.site:nth-child(4)) {
		transition-delay: 0.32s;
	}

	/* the fade without the move for anyone who has asked for less motion */
	@media (prefers-reduced-motion: reduce) {
		.index:global(.waiting)
			> :global(.category:first-child)
			:global(:is(h2, .site:nth-child(-n + 4))) {
			translate: none;
		}
	}

	.index {
		max-width: 140rem;
		margin: 0 auto;
		padding: 0 var(--sk-page-padding-side) var(--sk-page-padding-bottom);
	}

	/* what holds a screenshot shows the tiny one behind it, scaled up and so blurred, until the
	   screenshot fades in over it */
	.showcase :global(.frame) {
		background: var(--placeholder, none) var(--position, left top) / cover no-repeat var(--sk-bg-3);
	}

	/* the screenshot clicked in the hero or the contents travels to its place in the list, while
	   the page it is in comes up under it over the one it left, as morph.ts sets off. the copy of the screenshot in
	   the list is taller where it is a large one, so it shows only as much as the travelling
	   screenshot has grown to */
	:global(html.picking::view-transition-group(picked)) {
		overflow: clip;
		border-radius: var(--sk-border-radius);
	}

	/* the one in the list stays whole underneath, showing below the picked one where it is taller,
	   while the picked one fades from over it. without the blend the browser adds, which brightens
	   the two where they overlap */
	:global(html.picking::view-transition-old(picked)),
	:global(html.picking::view-transition-new(picked)) {
		animation: none;
		mix-blend-mode: normal;
	}

	:global(html.picking::view-transition-old(picked)) {
		z-index: 1;
	}

	:global(html.picking::view-transition-old(root)),
	:global(html.picking::view-transition-new(root)) {
		animation: none;
		mix-blend-mode: normal;
	}

	/* pausing or playing fades the page from the one layout to the other, briefly, and not the
	   button pressed, which changes at once */
	:global(html.showcase-toggling::view-transition-old(root)),
	:global(html.showcase-toggling::view-transition-new(root)) {
		animation-duration: 0.15s;
	}

	:global(html.showcase-toggling .autoplay.float) {
		view-transition-name: autoplay;
	}

	:global(html.showcase-toggling::view-transition-old(autoplay)) {
		display: none;
	}

	:global(html.showcase-toggling::view-transition-new(autoplay)) {
		animation: none;
	}
</style>
