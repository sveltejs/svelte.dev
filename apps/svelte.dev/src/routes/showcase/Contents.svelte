<!--@component
the categories like the contents of a magazine: their names large, one to a line, each with a
few of its sites in a pile beside it, lying the way the hero's do. the screenshot on top is of
its first site, and moves to it in the list as you jump there. where the page's scrolling can
move them each line comes up as it comes into the window, its pile lying back in one and
fanning out as it stands. all in css, and laid out as they end up wherever that cannot be done
-->
<script lang="ts">
	import type { Tile } from './arrange.ts';
	import { placeholders } from './media.ts';
	import { morph, prime } from './morph.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';

	interface Props {
		/** each with the first site shown in it, whose screenshot is on top of its pile */
		sections: Array<{ id: string; title: string; lead: Site; tiles: Tile[] }>;
	}

	let { sections }: Props = $props();

	/** the first on top, and the next two shown in the category under it */
	function pile(section: Props['sections'][number]) {
		const rest = section.tiles.map((tile) => tile.site).filter((site) => site !== section.lead);
		return [section.lead, ...rest.slice(0, 2)];
	}
</script>

<nav class="categories" aria-label="Categories">
	<ul>
		{#each sections as section (section.id)}
			<li>
				<a
					href="#{section.id}"
					onclick={(event) => morph(event, section.lead.id)}
					onpointerenter={() => prime(section.lead.id)}
					onfocus={() => prime(section.lead.id)}
				>
					<span class="title">{section.title}</span>

					<!-- a leaf, as the hero's are, so the one on top sets off for the list as it lies -->
					<span class="pile leaf" aria-hidden="true">
						{#each pile(section) as site, n (site.id)}
							<span
								class="sheet frame"
								style:--n={n}
								style:--position={site.screenshot?.position}
								style:--placeholder={placeholders[site.id]}
							>
								<Screenshot id={site.id} sizes="(min-width: 64em) 300px, 34vw" />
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
		/* a pile reaches out of its line, and never wider than the page */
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
		/* how wide a screenshot in its pile is */
		--sheet: clamp(10rem, 5rem + 14vw, 25rem);
		border-top: 1px solid var(--sk-border);
	}

	a {
		position: relative;
		display: grid;
		/* the pile has half as much room again as it is wide, and stands to the one side of it in
		   one line and to the other in the next, so one pile is never right over another */
		grid-template-columns: minmax(0, 1fr) calc(var(--sheet) * 1.2);
		align-items: center;
		column-gap: 1.6rem;
		/* no taller than the name needs, which the pile reaches over the top and bottom of */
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

	/* the pile lies as the hero's site in front does, turned a little to the right, over the
	   rules above and below its line */
	.pile {
		position: relative;
		z-index: 1;
		justify-self: end;
		width: var(--sheet);
		aspect-ratio: 16 / 10;
		margin: calc(var(--sheet) * -0.06) 0;
		transform: perspective(90rem) rotate(4deg) rotateY(-16deg) rotateX(8deg);
		transition: scale 0.25s var(--quad-out);
	}

	li:nth-child(even) .pile {
		justify-self: start;
	}

	.sheet {
		/* how far out of the pile it is fanned: all the way once the line is up, and further as
		   the pointer comes over it */
		--fan: var(--risen);
		position: absolute;
		inset: 0;
		overflow: hidden;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		box-shadow: 0.2rem 0.6rem 2rem rgb(0 0 0 / 0.16);
		transition:
			translate 0.25s var(--quad-out),
			rotate 0.25s var(--quad-out);
		/* the first on top */
		z-index: calc(3 - var(--n));
	}

	/* one out to the left and up behind the one on top, and one out to the right and down */
	.sheet:nth-child(2) {
		translate: calc(var(--fan) * -30%) calc(var(--fan) * -9%);
		rotate: calc(var(--fan) * -10deg);
		scale: 0.9;
	}

	.sheet:nth-child(3) {
		translate: calc(var(--fan) * 28%) calc(var(--fan) * 10%);
		rotate: calc(var(--fan) * 9deg);
		scale: 0.84;
	}

	@media (hover: hover) and (pointer: fine) {
		a:hover .sheet {
			--fan: 1.35;
		}

		a:hover .pile {
			scale: 1.04;
		}
	}

	a:active .pile {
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

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			/* straight on from the hero, whose sites are on their way off as the first line comes
			   up into the window */
			:global(html:not(.showcase-paused)) .categories {
				padding-top: 0;
			}

			/* by how far into the window the line is, so it goes back down as the page does */
			:global(html:not(.showcase-paused)) li {
				animation: risen linear both;
				animation-timeline: view();
				animation-range: entry 0% cover 32%;
				/* slowing as it gets there: how far it has still to go */
				--to-go: pow(1 - var(--risen), 2);
			}

			:global(html:not(.showcase-paused)) .title {
				display: block;
				opacity: clamp(0, var(--risen) * 2.5, 1);
				transform: translateY(calc(var(--to-go) * 0.5em));
			}

			/* lying back and all in one, and standing up as it fans out */
			:global(html:not(.showcase-paused)) .pile {
				opacity: clamp(0, var(--risen) * 3, 1);
				transform: translateY(calc(var(--to-go) * 40%)) perspective(90rem) rotate(4deg)
					rotateY(-16deg) rotateX(calc(8deg + var(--to-go) * 50deg))
					scale(calc(1 - 0.2 * var(--to-go)));
			}
		}
	}
</style>
