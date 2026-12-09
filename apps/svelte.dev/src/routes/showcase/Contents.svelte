<!--@component
the categories like the contents of a magazine: their names large, one to a line, each with
the screenshot of its first site beside it, lying the way the hero's do, which moves to it in the
list as you jump there. where the page's scrolling can
move them each line comes up as it comes into the window, its screenshot lying back and
standing up as it comes. all in css, and laid out as they end up wherever that cannot be done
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
					<span class="title">{section.title}</span>

					<!-- a leaf, as the hero's are, so it sets off for the list as it lies -->
					<span class="lying leaf" aria-hidden="true">
						<span
							class="sheet frame"
							style:--position={section.lead.screenshot?.position}
							style:--placeholder={placeholders[section.lead.id]}
						>
							<Screenshot id={section.lead.id} sizes="(min-width: 64em) 300px, 34vw" />
						</span>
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
		border-top: 1px solid var(--sk-border);
	}

	a {
		position: relative;
		display: grid;
		/* the screenshot has more room than it is wide, and stands to the one side of it in one
		   line and to the other in the next, so they do not make a column */
		grid-template-columns: minmax(0, 1fr) calc(var(--sheet) * 1.2);
		align-items: center;
		column-gap: 1.6rem;
		/* no taller than the name needs, which the screenshot reaches over the top and bottom of */
		min-height: calc(var(--sheet) * 0.5);
		padding: 2.4rem 0;
		color: var(--sk-fg-1);
		text-decoration: none;

		@media (min-width: 64em) {
			grid-template-columns: minmax(0, 1fr) calc(var(--sheet) * 1.5);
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

	a:hover .title {
		color: var(--sk-fg-accent);
	}

	/* how far the line has come up into the window: all the way, unless the page's scrolling says
	   otherwise below */
	@property --risen {
		syntax: '<number>';
		inherits: true;
		initial-value: 1;
	}

	/* it lies as the hero's site in front does, turned a little to the right, over the
	   rules above and below its line */
	.lying {
		position: relative;
		z-index: 1;
		justify-self: end;
		width: var(--sheet);
		aspect-ratio: 16 / 10;
		margin: calc(var(--sheet) * -0.06) 0;
		transform: perspective(90rem) rotate(4deg) rotateY(-16deg) rotateX(8deg);
		transition: scale 0.25s var(--quad-out);
	}

	li:nth-child(even) .lying {
		justify-self: start;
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
		a:hover .lying {
			scale: 1.05;
		}
	}

	a:active .lying {
		scale: 0.97;
	}

	@keyframes risen {
		from {
			--risen: 0;
		}

		to {
			--risen: 1;
		}
	}

	/* and how far the page has scrolled on from where the hero lets go and its sites fly off, which is when the first lines come up into the room they leave */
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

			/* by how far into the window the line is, so it goes back down as the page does, and
			   for the first few, which are in the window from the start, by how far the page has
			   scrolled since the hero let go, one after another */
			:global(html:not(.showcase-paused)) li {
				animation:
					landing linear both,
					risen linear both;
				animation-timeline: scroll(root block), view();
				animation-range:
					var(--hero-flown) calc(var(--hero-flown) + 40vh),
					entry 0% cover 32%;
				/* the first few a little after one another, and every one of them all the way once
				   the page has scrolled that far */
				--landed: clamp(0, var(--landing) * 2.2 - min(var(--i), 3) * 0.3, 1);
				--up: min(var(--landed), var(--risen));
				/* from the bottom of the window, under the hero's sites as they go off over the top
				   of it, so the two are never in the same place */
				transform: translateY(calc(pow(1 - var(--landed), 2) * 50vh));
				/* slowing as it gets there: how far it has still to go */
				--to-go: pow(1 - var(--up), 2);
				/* and out of the way, rule and all, while the hero's sites still have the window */
				translate: calc(clamp(0, (0.001 - var(--landing)) * 100000, 1) * 300vw);
				/* its rule with it */
				opacity: clamp(0, var(--up) * 2.5, 1);
			}

			:global(html:not(.showcase-paused)) .title {
				display: block;
				transform: translateY(calc(var(--to-go) * 0.35em));
			}

			/* lying back, and standing up as it comes */
			:global(html:not(.showcase-paused)) .lying {
				transform: translateY(calc(var(--to-go) * 40%)) perspective(90rem) rotate(4deg)
					rotateY(-16deg) rotateX(calc(8deg + var(--to-go) * 50deg))
					scale(calc(1 - 0.2 * var(--to-go)));
			}
		}
	}
</style>
