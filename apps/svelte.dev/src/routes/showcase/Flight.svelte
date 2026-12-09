<!--@component
the sites of the hero flying through one after another as the page scrolls, like leaves on a
gust: each in from the right, close and large, to the front, and on up and round over it, under
the heading, in a tail that winds in on itself. all in css, by how far the page has scrolled, so it
blows back as the page does. where motion is paused they fade from one to the next in place
instead. only where the browser can tie an animation to scrolling
-->
<script lang="ts">
	import { placeholders } from './media.ts';
	import { morph, prime } from './morph.ts';
	import { get_player } from './player.svelte.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';

	interface Props {
		sites: Site[];
		sizes: string;
	}

	let { sites, sizes }: Props = $props();

	const player = get_player();

	/**
	 * plays the clip of the site in front once the page has come to rest on it, and stops the
	 * one before. the flight itself is all css, so which is in front is worked out here from how
	 * far the page has scrolled, the same way: a site for each step. only once the page stops, so
	 * nothing is loaded or worked out while it scrolls
	 */
	function clips_in_front(flight: HTMLElement) {
		const frames = [...flight.querySelectorAll<HTMLElement>('.frame')];
		let waiting: ReturnType<typeof setTimeout>;
		let front = -1;

		function settle() {
			// not shown where the carousel stands in for it
			const shown = flight.getClientRects().length > 0;
			const step = parseFloat(getComputedStyle(flight).getPropertyValue('--step')) / 100;
			const at = scrollY / (step * innerHeight);
			// none once they have all flown off, or while one is only part of the way to the front
			const next =
				shown && player.autoplay && at < sites.length - 0.7 && Math.abs(at - Math.round(at)) < 0.3
					? Math.round(at)
					: -1;

			if (next === front) return;
			if (front !== -1) player.stop(frames[front]);
			front = next;
			if (front !== -1) player.play(frames[front], sites[front].id);
		}

		function moved() {
			clearTimeout(waiting);
			waiting = setTimeout(settle, 250);
		}

		// again as motion is paused or played
		$effect(() => {
			player.autoplay;
			moved();
		});

		addEventListener('scroll', moved, { passive: true });
		addEventListener('resize', moved, { passive: true });

		return () => {
			clearTimeout(waiting);
			removeEventListener('scroll', moved);
			removeEventListener('resize', moved);
		};
	}
</script>

<!-- for the eye and the pointer only, since each is in the list below under its own name -->
<div class="flight" aria-hidden="true" {@attach clips_in_front}>
	<div class="window">
		{#each sites as site, i (site.id)}
			<a
				class="sheet"
				href="#{site.id}"
				tabindex="-1"
				draggable="false"
				style:--i={i}
				onclick={(event) => morph(event, site.id)}
				onpointerenter={() => prime(site.id)}
			>
				<!-- the screenshot and the name of its site under it, which go together -->
				<span class="leaf">
					<span
						class="frame"
						style:--position={site.screenshot?.position}
						style:--placeholder={placeholders[site.id]}
					>
						<Screenshot id={site.id} {sizes} loading={i < 2 ? 'eager' : 'lazy'} clip />
					</span>
					<span class="name">{site.name}</span>
				</span>
			</a>
		{/each}
	</div>
</div>

<style>
	/* the place of the one in front, with room under it for its name. nothing here cuts the rest
	   off, since they come in from outside it and go off over the top of it. what is in it is
	   placed by its width, so the whole flight is the same shape in a window of any size */
	.window {
		position: relative;
		width: var(--card);
		aspect-ratio: 16 / 10;
		/* with room over it for the tail, which keeps it clear of the heading, and under it for
		   the name of the one in front */
		margin: calc(var(--card) * 0.28) auto 6.4rem;
		container-type: inline-size;
		/* in as the page opens, once, up a little way out of nothing */
		animation: arrive 0.6s cubic-bezier(0.22, 1, 0.36, 1) backwards;
	}

	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(2.4rem) scale(0.97);
		}
	}

	/* how far through the flight the page is, in sites: none at the top of the page and one more
	   for each step scrolled, as far as the last. on each of them and not handed down from above,
	   which would have everything in it worked out again as the page scrolls */
	@property --flown {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	/* each has how far past its turn it is, in sites: none for the one in front, one for the one
	   before it, less than none for one yet to come. worked out here, where the page's scrolling
	   moves it along, and handed down to what it holds as the sum it comes to */
	/* and how far on they have all gone after the last has had its turn in front, which takes
	   them all on up the tail and away, the last with them, so nothing is left standing. quicker than they
	   came, though not so quick as to be gone at a touch of the wheel, over most of a step of
	   scrolling, which is as the hero lets go and goes up
	   out of the window, so the page is on its way to what is next while they go */
	@property --gone {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}

	.sheet {
		--age: calc(var(--flown) + var(--gone) - var(--i));
		/* and how far the page is from having started on them: all the way at the top of it, and
		   not at all once the second is in front */
		--opening: clamp(0, 1 - var(--flown), 1);
		/* and how much of it is left to see as they all go off: they fade as they fly, so they
		   are out of the way of what comes up under them before they have gone far */
		--leaving: clamp(0, 1 - var(--gone) / 2.2, 1);
		position: absolute;
		inset: 0;
		display: block;
		color: inherit;
		text-decoration: none;
		/* a click is for what it holds, which is only there to click once it shows */
		pointer-events: none;
		animation:
			flown linear both,
			gone linear both;
		animation-timeline: scroll(root block), scroll(root block);
		animation-range:
			0px calc((var(--n) - 1) * var(--step)),
			calc((var(--n) - 1) * var(--step)) calc((var(--n) - 0.2) * var(--step));
	}

	@keyframes flown {
		to {
			--flown: calc(var(--n) - 1);
		}
	}

	@keyframes gone {
		to {
			--gone: 4.6;
		}
	}

	/* the curl is a spiral about a point up and to the right of the one in front, which they
	   swirl round the way a clock's hands go: a step along it is a sixth of a turn and nearer in
	   by a third, so it winds in on itself, and well under half as tall as it is wide, so the
	   whole tail lies in the room over the one in front and none of it reaches the heading. each
	   tips over to the right as it goes, with the turn of the spiral, the one in front only a
	   little and one coming in the other way, so they all turn the one way. smaller and further
	   over on its side the further along, and never square on */
	.leaf {
		/* no further along either way than is ever seen, so none is ever many times its size */
		--along: clamp(-1.2, var(--age), 6);
		--reach: calc(70.6cqw * pow(0.68, var(--along)));
		--turn: calc(118deg + 62deg * var(--along));
		/* as the page opens the one in front is alone and larger, up into the room the tail will
		   take, and comes down to its size as the page starts to scroll and it goes on up the
		   tail */
		--large: calc(var(--opening) * clamp(0, 1 + var(--age), 1));
		/* and the next is held at the right of the window, only its edge in it, to show there
		   are more to come. that one only, and none after it */
		--held: calc(
			var(--opening) * clamp(0, -1 * var(--age), 1) * clamp(0, (var(--age) + 1.5) * 1000, 1)
		);

		/* one yet to come is off past the right of the window, and comes in from there whole
		   rather than fading in over the others. all but the one held at its edge */
		--away: calc(pow(clamp(0, -1 * var(--age), 1), 2) * clamp(0, var(--i) - 1, 1));

		position: absolute;
		inset: 0;
		pointer-events: auto;
		/* there by the time it is well into the window, and gone a few past the one in front.
		   never part of the way there in between, or the one behind would show through it */
		opacity: calc(
			clamp(0, (var(--age) + 1.05) * 1000, 1) * clamp(0, 4.4 - var(--age), 1) * var(--leaving)
		);
		/* out of the way until then, so a click lands on what shows and not on one yet to come,
		   which is over it and only not seen */
		translate: calc(clamp(0, (-1.05 - var(--age)) * 1000, 1) * 300vw);
		transform: translate(
				calc(
					49.7cqw + cos(var(--turn)) * var(--reach) * 1.5 + var(--held) * (46vw - 56.3cqw) +
						var(--away) * 90vw
				),
				calc(-24.9cqw + 0.4 * sin(var(--turn)) * var(--reach) - var(--large) * 14cqw)
			)
			perspective(90rem) rotate(calc(4deg + 20deg * var(--along)))
			rotateY(max(-66deg, -16deg - 19deg * var(--along))) rotateX(calc(8deg + 9deg * var(--along)))
			scale(calc(pow(0.62, var(--along)) * (1 + 0.24 * var(--large))));
		will-change: transform;
	}

	/* where motion is paused nothing flies: each stands in the one place, square on and as large
	   as the room the tail would take lets it be, and they give way to one another as the page
	   scrolls, the one going fading out as the next fades in. by a set time rather than by how
	   far the page has scrolled, so the page never comes to rest on two at once, and so none of
	   it moves with the page. the last stays, and goes up with the hero as the page scrolls on */
	:global(html.showcase-paused) .window {
		width: min(var(--card) * 1.2, 100% - 2 * var(--sk-page-padding-side));
		margin-top: clamp(4rem, 6vh, 5.6rem);
		animation: none;
	}

	:global(html.showcase-paused) .sheet {
		--age: calc(var(--flown) - var(--i));
	}

	:global(html.showcase-paused) .frame::after {
		content: none;
	}

	:global(html.showcase-paused) .leaf {
		/* the one whose turn it is, and no other */
		opacity: calc(clamp(0, (var(--age) + 0.5) * 1000, 1) * clamp(0, (0.5 - var(--age)) * 1000, 1));
		translate: calc(clamp(0, (-0.5 - var(--age)) * 1000, 1) * 300vw);
		transform: none;
		transition: opacity 0.25s cubic-bezier(0.23, 1, 0.32, 1);
		will-change: opacity;
	}

	.frame {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: var(--sk-border-radius);
		box-shadow: 0.2rem 0.6rem 2.4rem rgb(0 0 0 / 0.22);

		/* a little fainter the further gone by, with the page's colour over it rather than by
		   letting what is behind it through */
		&::after {
			content: '';
			position: absolute;
			inset: 0;
			background: var(--sk-bg-1);
			opacity: calc(0.14 * clamp(0, var(--age), 3));
			pointer-events: none;
		}

		/* its clip over the screenshot once it moves, which it starts on, so the two meet without
		   a jump */
		&:global([data-playing]) {
			--clip-opacity: 1;
			--clip-fade: 0.2s;
		}
	}

	/* the name of its site goes with it, under it, in and away along the tail */
	.name {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		margin-top: 1.6rem;
		text-align: center;
		font: 400 clamp(2rem, 1.6rem + 0.8vw, 2.8rem) / 1.2 var(--sk-font-family-heading);
		color: var(--sk-fg-1);
		white-space: nowrap;
	}

	.sheet:hover .name {
		text-decoration: underline;
	}
</style>
