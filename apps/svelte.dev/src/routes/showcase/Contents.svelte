<!--@component
the categories like the contents of a magazine, each a card with the screenshot of its first site
over its name, which moves to it in the list as you jump there. where the page's scrolling can
move them they come in on the gust the hero's sites go off on: one after another, swirling down
from where those went, small and on their sides, to land in their places as the hero goes up out
of the window. all in css, and laid out in their places wherever that cannot be done
-->
<script lang="ts">
	import { placeholders } from './media.ts';
	import { morph, prime } from './morph.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';

	interface Props {
		/** each with the first site shown in it, whose screenshot is on the link to it */
		sections: Array<{ id: string; title: string; lead: Site }>;
	}

	let { sections }: Props = $props();
</script>

<nav class="categories" aria-label="Categories">
	<ul>
		{#each sections as section, i (section.id)}
			<li style:--i={i}>
				<a
					href="#{section.id}"
					onclick={(event) => morph(event, section.lead.id)}
					onpointerenter={() => prime(section.lead.id)}
					onfocus={() => prime(section.lead.id)}
				>
					<span
						class="sheet frame"
						aria-hidden="true"
						style:--position={section.lead.screenshot?.position}
						style:--placeholder={placeholders[section.lead.id]}
					>
						<Screenshot
							id={section.lead.id}
							sizes="(min-width: 64em) 320px, (min-width: 40em) 45vw, 90vw"
						/>
					</span>

					<span class="title">{section.title}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	/* as wide as the sites below so their edges line up */
	.categories {
		max-width: 140rem;
		margin: 0 auto;
		padding: 5.6rem var(--sk-page-padding-side) 0;
		/* what flies in comes from outside it, and is never wider than the page */
		overflow-x: clip;

		@media (min-width: 64em) {
			padding-top: 8rem;
		}
	}

	/* two across on a phone and four in a wide window, every other one set a little lower, so
	   the rows run like a line of washing rather than a table */
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 3.2rem 1.6rem;
		margin: 0;
		padding: 0 0 2.4rem;
		list-style: none;

		@media (min-width: 46.25em) {
			column-gap: 2.4rem;
		}

		@media (min-width: 64em) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			row-gap: 4.8rem;
		}

		@media (min-width: 80em) {
			column-gap: 3.2rem;
		}
	}

	li:nth-child(even) {
		translate: 0 2.4rem;
	}

	a {
		display: block;
		color: var(--sk-fg-1);
		text-decoration: none;

		/* underlined on hover like links elsewhere on the site, the name only */
		&:hover {
			text-decoration: none;

			.title {
				text-decoration: underline;
			}
		}

		&:focus-visible {
			outline: 2px solid var(--sk-fg-accent);
			outline-offset: 0.6rem;
			border-radius: var(--sk-border-radius);
		}
	}

	.sheet {
		position: relative;
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		box-shadow: 0.2rem 0.6rem 2.4rem rgb(0 0 0 / 0.12);
		transition:
			scale 0.2s var(--quad-out),
			rotate 0.2s var(--quad-out);
	}

	/* lifted a little towards the pointer, and pressed in as it is clicked */
	@media (hover: hover) and (pointer: fine) {
		a:hover .sheet {
			scale: 1.02;
			rotate: -1deg;
		}
	}

	a:active .sheet {
		scale: 0.97;
	}

	.title {
		display: block;
		margin-top: 1.6rem;
		font: 400 clamp(2rem, 1.4rem + 1.2vw, 3.2rem) / 1.1 var(--sk-font-family-heading);
		text-wrap: balance;
	}

	/* how far the landing has got: none as the last of the hero's sites has had its turn, which
	   is where the hero lets go and its sites start to fly off, and all of it most of a window's
	   scrolling later. by how far the page has scrolled, so they go back up as the page does */
	@property --landing {
		syntax: '<number>';
		inherits: false;
		initial-value: 1;
	}

	@keyframes landing {
		from {
			--landing: 0;
		}

		to {
			--landing: 1;
		}
	}

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			/* up into the room the hero's sites leave as they go, so the one lot lands where the
			   other took off */
			:global(html:not(.showcase-paused)) .categories {
				margin-top: -24vh;
			}

			:global(html:not(.showcase-paused)) li {
				animation: landing linear both;
				animation-timeline: scroll(root block);
				animation-range: var(--hero-flown) calc(var(--hero-flown) + 62vh);

				/* each sets off a little after the one before, and slows as it lands: how far in
				   it has come, and how far it has still to go */
				--t: clamp(0, var(--landing) * 1.6 - var(--i) * 0.085, 1);
				--to-go: pow(1 - var(--t), 3);
				/* round a curl as it comes, from over where it lands to up and to the right of it */
				--from: calc(40deg + 60deg * var(--to-go));
			}

			/* down from where the hero's sites went, small, on its side and turned over to the
			   right as they were, righting itself as it comes. not there to be seen or clicked
			   until it has set off */
			:global(html:not(.showcase-paused)) li a {
				opacity: clamp(0, (1 - var(--to-go)) * 5, 1);
				translate: calc(clamp(0, (0.001 - var(--t)) * 100000, 1) * 300vw);
				transform: translate(
						calc(var(--to-go) * cos(var(--from)) * 48vw),
						calc(var(--to-go) * sin(var(--from)) * -80vh)
					)
					perspective(90rem) rotate(calc(var(--to-go) * 75deg)) rotateY(calc(var(--to-go) * -60deg))
					rotateX(calc(var(--to-go) * 30deg)) scale(calc(1 - 0.65 * var(--to-go)));
				will-change: transform;
			}
		}
	}
</style>
