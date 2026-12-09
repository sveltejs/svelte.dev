<!--@component
the categories told one at a time as the page scrolls: their names stay where they are, held in the
window, with the one the page has got to picked out, beside the screenshot of its first site, which
gives way to the next as the page goes on. in place of the contents where the window is tall
enough and the browser can tie an animation to scrolling, and nowhere else, where the contents are
there as they were. all in css, so there is nothing to wait for
-->
<script lang="ts">
	import { placeholders } from './media.ts';
	import { morph, prime } from './morph.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';

	interface Props {
		/** each with the first site shown in it, whose screenshot stands for it */
		sections: Array<{ id: string; title: string; lead: Site }>;
	}

	let { sections }: Props = $props();

	/**
	 * the page has scrolled since the pointer last moved. a pointer left resting on a category
	 * stays on it as the page scrolls, since the categories stay where they are, and would keep
	 * the story on that one. scrolling is the later word, so the story goes by the page again
	 * until the pointer next moves. without a script it stays on the one pointed at
	 */
	let scrolled = $state(false);
	let pointer = { x: -1, y: -1 };

	/** only for a pointer that has really moved, which some browsers also say after a scroll */
	function moved(event: PointerEvent) {
		if (event.clientX === pointer.x && event.clientY === pointer.y) return;
		pointer = { x: event.clientX, y: event.clientY };
		scrolled = false;
	}

	/**
	 * takes the page to the part of the story the keyboard has got to, so that scrolling goes on
	 * from there and not from wherever the page was left. at once, as the keyboard moves. the one
	 * thing here css cannot do, and without it the category is still shown, only the page stays put
	 */
	function follow(event: FocusEvent & { currentTarget: HTMLElement }, index: number) {
		const link = event.currentTarget;
		const story = link.closest<HTMLElement>('.story');
		if (!story) return;

		const length = story.offsetHeight - innerHeight;

		// not where the story is not told, nor for a click, which goes to the category itself
		if (length <= 0 || !link.matches(':focus-visible')) return;

		const top = story.getBoundingClientRect().top + scrollY;
		scrollTo({ top: top + ((index + 0.5) / sections.length) * length, behavior: 'instant' });
	}
</script>

<svelte:window onscroll={() => (scrolled = true)} />

<nav class="story" aria-label="Categories" style:--n={sections.length}>
	<div class={['stage', { scrolled }]}>
		<ol onpointermove={moved}>
			{#each sections as section, i (section.id)}
				<li>
					<a href="#{section.id}" style:--i={i} onfocus={(event) => follow(event, i)}>
						{section.title}
					</a>
				</li>
			{/each}
		</ol>

		<!-- for the eye only, since each is in the list below under its own name -->
		<div class="shown" aria-hidden="true">
			<div class="window">
				{#each sections as section, i (section.id)}
					<!-- to where the site is on the page, as a screenshot does anywhere else on it, the
					     screenshot travelling there. out of the tab order, since the category beside it
					     goes to the same part of the page -->
					<a
						class="sheet"
						href="#{section.lead.id}"
						tabindex="-1"
						draggable="false"
						style:--i={i}
						onclick={(event) => morph(event, section.lead.id)}
						onpointerenter={() => prime(section.lead.id)}
					>
						<span
							class="frame"
							style:--position={section.lead.screenshot?.position}
							style:--placeholder={placeholders[section.lead.id]}
						>
							<Screenshot id={section.lead.id} sizes="(min-width: 64em) 55vw, 100vw" />
						</span>
					</a>
				{/each}
			</div>

			<p class="names">
				<span class="reel">
					{#each sections as section (section.id)}
						<span>{section.lead.name}</span>
					{/each}
				</span>
			</p>
		</div>
	</div>
</nav>

<style>
	.story {
		display: none;
	}

	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 36em) {
			/* a window's height for the stage, and a part of one more to scroll through for each
			   category, which comes to under three windows in all so it is soon got past */
			.story {
				--step: 30vh;

				display: block;
				height: calc(100vh + var(--n) * var(--step));
				max-width: 140rem;
				margin: 0 auto;
				padding: 0 var(--sk-page-padding-side);
				view-timeline: --story block;
				/* what comes in from over the pile is never wider than the page */
				overflow-x: clip;
			}

			/* held in the window from when the top of the story reaches the top of it until the end
			   of the story reaches the bottom, which is the stretch the animations below go by */
			.stage {
				position: sticky;
				top: 0;
				display: grid;
				/* the screenshot over the names in a narrow window, which has the banner at the top
				   of it and the nav at the bottom */
				grid-template-columns: minmax(0, 1fr);
				align-content: center;
				row-gap: 3.2rem;
				height: 100svh;
				padding: var(--sk-banner-height) 0 var(--sk-nav-height);

				@media (min-width: 64em) {
					grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
					align-items: center;
					column-gap: 6.4rem;
					padding: var(--sk-nav-height) 0 0;
				}
			}
		}
	}

	/* in one column under the screenshot in a window the shape of a phone held upright, in two,
	   down the first and then the second, in one too short or too broad to fit them all under
	   it, and in one beside the screenshot in a wide window */
	ol {
		order: 1;
		column-gap: 1.6rem;
		margin: 0;
		padding: 0;
		list-style: none;

		@media (max-height: 44em), (min-aspect-ratio: 5 / 8) {
			columns: 2;
		}

		@media (min-width: 64em) {
			order: 0;
			columns: auto;
		}
	}

	/* how far through the story the page is, in parts of it: none at the start and one more for
	   each category, the whole number of it the category the story has got to. by how far the
	   page has scrolled rather than over any time, so it goes back as the page does.

	   each link and screenshot goes by it through the whole of the story and works out from it
		   what it shows, rather than going only through its own part of the scroll: safari left
		   screenshots whose part had not come yet showing through the one that had. on each of them
		   and not handed down from the stage, which would have everything in it worked out again
		   as the page scrolls */
	@property --part {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	li a,
	.sheet {
		animation: part linear both;
		animation-timeline: --story;
		animation-range: contain 0% contain 100%;
	}

	@keyframes part {
		from {
			--part: 0;
		}

		to {
			--part: var(--n);
		}
	}

	li a {
		display: block;
		padding: 0.6rem 0;
		font: 400 clamp(2rem, 1.2rem + 2vw, 4.8rem) / 1.1 var(--sk-font-family-heading);
		color: var(--sk-fg-1);
		text-decoration: none;
		/* picked out through its own part of the story, coming up at the start of it and going
		   back at the end */
		--in: calc((var(--part) - var(--i)) / 0.15);
		--out: calc((var(--i) + 1 - var(--part)) / 0.15);
		opacity: calc(0.3 + 0.7 * clamp(0, min(var(--in), var(--out)), 1));

		&:hover {
			text-decoration: underline;
		}
	}

	/* the first is picked out before the story starts and the last once it is over */
	li {
		break-inside: avoid;
	}

	li:first-child a {
		--in: 1;
	}

	li:last-child a {
		--out: 1;
	}

	/* no taller than leaves room for the names under it, in a window broad for its height */
	.shown {
		width: min(100%, 45svh * 1.6);

		@media (min-width: 64em) {
			width: auto;
		}
	}

	/* the place of the one shown, which the rest fly past. nothing here cuts them off, since
	   they come in from outside it and go off over the top of it. what is in it is placed by
	   its width, so the whole flight is the same shape in a window of any size */
	.window {
		position: relative;
		aspect-ratio: 16 / 10;
		container-type: inline-size;
	}

	/* each has how far past its turn it is, in screenshots: none for the one shown, one for the
	   one before it, less than none for one yet to come. still for the first half of the first
	   part and the last half of the last, and between them going up by one for each part, by
	   how far the page has scrolled, so each is the one shown half way through its own part.
	   worked out here, where the page's scrolling moves the part along, and handed down to what
	   it holds as the sum it comes to */
	.sheet {
		--age: calc(clamp(0, var(--part) - 0.5, var(--n) - 1) - var(--i));
		position: absolute;
		inset: 0;
		display: block;
		/* a click is for what it holds, which is only there to click once it shows */
		pointer-events: none;
	}

	/* they fly through like leaves on a gust, one after another along the one curl: in from the
	   right, large, round to the place of the one shown, and on up and over it in a tail that
	   winds in on itself, each smaller and more turned the further along, as far as a few past
	   the one shown, where they fade out. where each is on it goes by how far the page has
	   scrolled, so the whole tail blows back as the page does.

	   the curl is a spiral about a point up and to the right of the one shown: a step along it
	   is a sixth of a turn nearer in by a third, and smaller by rather more, flattened to half
	   its height so it lies over the one shown rather than towering over it */
	.frame {
		/* no further along either way than is ever seen, so none is ever many times its size */
		--along: clamp(-1.2, var(--age), 6);
		--reach: calc(70.6cqw * pow(0.68, var(--along)));
		--turn: calc(118deg + 62deg * var(--along));

		position: absolute;
		inset: 0;
		overflow: hidden;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		box-shadow: 0 0.4rem 2rem rgb(0 0 0 / 0.1);
		pointer-events: auto;
		/* there by the time it is well into the window, and gone a few past the one shown */
		opacity: calc(clamp(0, (var(--age) + 1) * 2.5, 1) * clamp(0, 5.2 - var(--age), 1));
		/* out of the way until then, so a click lands on what shows and not on one yet to come,
		   which is over it and only not seen */
		translate: calc(clamp(0, (-1 - var(--age)) * 1000, 1) * 300vw);
		transform: translate(
				calc(33cqw + cos(var(--turn)) * var(--reach)),
				calc(-25cqw + 0.5 * sin(var(--turn)) * var(--reach))
			)
			perspective(120rem) rotate(calc(var(--along) * -12deg)) rotateY(calc(var(--along) * 15deg))
			rotateX(calc(var(--along) * -9deg)) scale(calc(0.82 * pow(0.62, var(--along))));
		will-change: transform;
	}

	/* only the screenshot picked leaves the window as it travels to where its site is, and not
	   the ones under it, which would otherwise show in its place as it went */
	:global(html.picking) .sheet {
		visibility: hidden;

		.frame[style*='view-transition-name'] {
			visibility: visible;
		}
	}

	/* the name of the site shown: all of them one under the other, in a slot one line tall, moved
	   up a line as each part of the story starts. one thing moving rather than each name fading
	   in its turn, so there is never more than the one to be seen */
	.names {
		--line: 1.5em;

		height: var(--line);
		margin: 1.6rem 0 0;
		overflow: clip;
		font: var(--sk-font-ui-medium);
		line-height: var(--line);
		color: var(--sk-fg-3);
	}

	.reel {
		display: block;
		animation: reel steps(var(--n), jump-none) both;
		animation-timeline: --story;
		animation-range: contain 0% contain 100%;

		span {
			display: block;
			height: var(--line);
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
	}

	/* the one the pointer or the keyboard is on is the one shown, whatever the story has got to:
	   its screenshot, with those after it out of the way, its site's name, and the others dimmed.
	   which one that is can only be told the stage a category at a time, so there are more of
	   these than there are categories, and one must be added if there are ever more than twelve */
	.stage:has(li:nth-child(1) a:focus-visible) {
		--at: 0;
	}

	.stage:has(li:nth-child(2) a:focus-visible) {
		--at: 1;
	}

	.stage:has(li:nth-child(3) a:focus-visible) {
		--at: 2;
	}

	.stage:has(li:nth-child(4) a:focus-visible) {
		--at: 3;
	}

	.stage:has(li:nth-child(5) a:focus-visible) {
		--at: 4;
	}

	.stage:has(li:nth-child(6) a:focus-visible) {
		--at: 5;
	}

	.stage:has(li:nth-child(7) a:focus-visible) {
		--at: 6;
	}

	.stage:has(li:nth-child(8) a:focus-visible) {
		--at: 7;
	}

	.stage:has(li:nth-child(9) a:focus-visible) {
		--at: 8;
	}

	.stage:has(li:nth-child(10) a:focus-visible) {
		--at: 9;
	}

	.stage:has(li:nth-child(11) a:focus-visible) {
		--at: 10;
	}

	.stage:has(li:nth-child(12) a:focus-visible) {
		--at: 11;
	}

	.stage:has(li a:focus-visible) {
		/* the middle of its part, over wherever the page has scrolled to */
		:is(li a, .sheet) {
			--part: calc(var(--at) + 0.5) !important;
		}

		.reel {
			translate: 0 calc(var(--at) * -1 * var(--line)) !important;
		}
	}

	/* and not once the page has scrolled under a pointer at rest, until it moves again.
	   the pointer only where there is one to move off again: a finger leaves what it last touched
	   pointed at, and the story would stay on it */
	@media (hover: hover) and (pointer: fine) {
		.stage:not(.scrolled):has(li:nth-child(1) a:hover) {
			--at: 0;
		}

		.stage:not(.scrolled):has(li:nth-child(2) a:hover) {
			--at: 1;
		}

		.stage:not(.scrolled):has(li:nth-child(3) a:hover) {
			--at: 2;
		}

		.stage:not(.scrolled):has(li:nth-child(4) a:hover) {
			--at: 3;
		}

		.stage:not(.scrolled):has(li:nth-child(5) a:hover) {
			--at: 4;
		}

		.stage:not(.scrolled):has(li:nth-child(6) a:hover) {
			--at: 5;
		}

		.stage:not(.scrolled):has(li:nth-child(7) a:hover) {
			--at: 6;
		}

		.stage:not(.scrolled):has(li:nth-child(8) a:hover) {
			--at: 7;
		}

		.stage:not(.scrolled):has(li:nth-child(9) a:hover) {
			--at: 8;
		}

		.stage:not(.scrolled):has(li:nth-child(10) a:hover) {
			--at: 9;
		}

		.stage:not(.scrolled):has(li:nth-child(11) a:hover) {
			--at: 10;
		}

		.stage:not(.scrolled):has(li:nth-child(12) a:hover) {
			--at: 11;
		}

		.stage:not(.scrolled):has(li a:hover) {
			/* the middle of its part, over wherever the page has scrolled to */
			:is(li a, .sheet) {
				--part: calc(var(--at) + 0.5) !important;
			}

			.reel {
				translate: 0 calc(var(--at) * -1 * var(--line)) !important;
			}
		}
	}

	@keyframes reel {
		to {
			translate: 0 calc((var(--n) - 1) * -1 * var(--line));
		}
	}
</style>
