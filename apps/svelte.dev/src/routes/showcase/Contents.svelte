<!--@component
the categories like the contents of a magazine: their names large, one to a line, each with
the screenshots of its first few sites beside it, lying the way the hero's do and standing in a
row one behind the other, the first in front on the left, which moves to it in the list as you
jump there. where the page's scrolling can
move them each line comes up as it comes into the window, its screenshot lying back and
standing up as it comes. all in css, and laid out as they end up wherever that cannot be done
-->
<script lang="ts">
	import { placeholders } from './media.ts';
	import { morph, prime } from './morph.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';

	interface Props {
		/**
		 * each with the first site shown in it, which moves to it in the list, and the few whose
		 * screenshots are on the link to it, that one first
		 */
		sections: Array<{ id: string; title: string; lead: Site; stack: Site[] }>;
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
					<span class="title">{section.title}</span>

					<span class="row" aria-hidden="true" style:--n={section.stack.length}>
						<!-- each a leaf, as the hero's are, so the first sets off for the list as it lies -->
						{#each section.stack as site, k (site.id)}
							<span class="lying leaf" style:--k={k}>
								<span
									class="sheet frame"
									style:--position={site.screenshot?.position}
									style:--placeholder={placeholders[site.id]}
								>
									<Screenshot id={site.id} sizes="(min-width: 64em) 300px, 34vw" />
								</span>
							</span>
						{/each}
					</span>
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
		/* a screenshot reaches out of its line, and never wider than the page */
		overflow-x: clip;

		@media (min-width: 64em) {
			padding-top: 8rem;
		}
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-bottom: 1px solid var(--sk-border);
	}

	li {
		/* how wide its screenshot is */
		--sheet: clamp(10rem, 5rem + 14vw, 25rem);
		/* how many stand behind it, fewer where there is less room, and how far over each is
		   from the one in front of it */
		--behind: 2;
		--over: 0.3;

		@media (min-width: 48em) {
			--behind: 3;
		}
		border-top: 1px solid var(--sk-border);
	}

	a {
		position: relative;
		display: grid;
		/* the screenshots have a little more room than they are wide */
		grid-template-columns: minmax(0, 1fr) calc(var(--sheet) * (1.1 + var(--behind) * var(--over)));
		align-items: center;
		column-gap: 1.6rem;
		/* no taller than the name needs, which the screenshot reaches over the top and bottom of */
		min-height: calc(var(--sheet) * 0.5);
		padding: 2.4rem 0;
		color: var(--sk-fg-1);
		text-decoration: none;

		@media (min-width: 64em) {
			padding: 4rem 0;
		}

		&:hover {
			text-decoration: none;
		}

		&:focus-visible {
			outline: 2px solid var(--sk-fg-accent);
			outline-offset: -2px;
			border-radius: var(--sk-border-radius);
		}
	}

	.title {
		font: 400 clamp(2.8rem, 0.8rem + 5.6vw, 9.6rem) / 0.95 var(--sk-font-family-heading);
		text-wrap: balance;
		transition: color 0.15s;
	}

	/* a row of them from the left, over the rules above and below the line */
	.row {
		position: relative;
		z-index: 1;
		justify-self: end;
		width: calc(var(--sheet) * (1 + var(--behind) * var(--over)));
		aspect-ratio: calc(16 * (1 + var(--behind) * var(--over))) / 10;
		margin: calc(var(--sheet) * -0.06) 0;
		transition: scale 0.2s cubic-bezier(0.23, 1, 0.32, 1);
	}

	/* each lies as the hero's site in front does, turned a little to the right, all the one way
	   so none is fanned out from another. the first in front on the left, and each after it
	   behind that, further to the right and a little smaller */
	.lying {
		position: absolute;
		top: 0;
		left: calc(var(--k) * var(--over) * var(--sheet));
		z-index: calc(9 - var(--k));
		width: var(--sheet);
		aspect-ratio: 16 / 10;
		transform: perspective(90rem) rotate(4deg) rotateY(-16deg) rotateX(8deg)
			scale(calc(1 - 0.09 * var(--k)));

		/* no more of them than there is room for */
		&:nth-child(n + 4) {
			display: none;

			@media (min-width: 48em) {
				display: block;
			}
		}
	}

	.sheet {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		box-shadow: 0.2rem 0.6rem 2rem rgb(0 0 0 / 0.16);
	}

	/* lifted a little towards the pointer, and pressed in as it is clicked */
	@media (hover: hover) and (pointer: fine) {
		a:hover .title {
			color: var(--sk-fg-accent);
		}

		a:hover .row {
			scale: 1.02;
		}
	}

	/* in quicker than it comes back out */
	a:active .row {
		scale: 0.97;
		transition-duration: 0.16s;
	}

	/* and how far the page has scrolled on from where the hero lets go and its sites fly off, which is when the first lines come up into the room they leave */
	@property --landing {
		syntax: '<number>';
		inherits: false;
		initial-value: 1;
	}

	@keyframes parked {
		from,
		to {
			visibility: hidden;
		}
	}

	@keyframes landing {
		from {
			--landing: 0;
		}

		to {
			--landing: 1;
		}
	}

	@supports (animation-timeline: scroll()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			/* up into the hero, under its opening lines, where its sites are until they fly off:
			   the first lines take their place as they go, so the window is never left empty */
			:global(html:not(.showcase-paused)) .categories {
				position: relative;
				z-index: 1;
				margin-top: -52vh;
				padding-top: 0;
				/* over the hero's sites until they have gone, which a click is still for */
				pointer-events: none;
			}

			:global(html:not(.showcase-paused)) a {
				pointer-events: auto;
			}

			/* the first few, which are in the window as the hero lets go, come up from the bottom
			   of it one after another by how far the page has scrolled since, under the hero's
			   sites as they go off over the top, so the two are never in the same place. the rest
			   are there by the time the page reaches them, and do not move. the line moves as
			   one, its rule with it */
			:global(html:not(.showcase-paused)) li {
				/* only from when the hero lets go: before that it does nothing to them, so they
				   cost nothing while the hero's sites fly */
				animation: landing linear forwards;
				animation-timeline: scroll(root block);
				animation-range: var(--hero-flown) calc(var(--hero-flown) + 46vh);
				/* each a little after the one before, as far as fit in a window, and every one of
				   them all the way once the page has scrolled that far */
				--landed: clamp(0, var(--landing) * 2.2 - min(var(--i) * 0.2, 1.2), 1);
				/* slowing as it gets there: how far it has still to go */
				--to-land: pow(1 - var(--landed), 2);
				transform: translateY(calc(var(--to-land) * 50vh));
				opacity: clamp(0, var(--landed) * 2.5, 1);
			}

			/* and not there at all while the hero's sites still have the window */
			:global(html:not(.showcase-paused)) ul {
				animation: parked linear;
				animation-timeline: scroll(root block);
				animation-range: 0px var(--hero-flown);
			}

			/* the one in front lies back as its line comes up, and stands up as it lands. only
			   that one: those behind it come as they are */
			:global(html:not(.showcase-paused)) .lying:first-child {
				transform: perspective(90rem) rotate(4deg) rotateY(-16deg)
					rotateX(calc(8deg + var(--to-land) * 50deg)) scale(calc(1 - 0.2 * var(--to-land)));
			}
		}
	}
</style>
