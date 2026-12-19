<script lang="ts">
	import { tick, untrack, type Snippet } from 'svelte';
	import { quintOut } from 'svelte/easing';
	import type { HTMLVideoAttributes } from 'svelte/elements';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { clips, placeholders } from './media.ts';
	import { on_screen } from './on-screen.ts';
	import { BY_HAND, DWELL, ON_ITS_OWN, fly, offset, wrap } from './ring.ts';
	import Screenshot from './Screenshot.svelte';
	import type { Site } from './sites.ts';
	import { Swipe } from './swipe.svelte.ts';

	interface Props {
		sites: Site[];
		/** whether anything moves on its own, which the button at the start of the page turns off */
		autoplay: boolean;
		sizes: string;
		/** a click on the card in front, which goes to the site in the list */
		onpick: (event: MouseEvent, id: string) => void;
		/** a pointer or the keyboard reaching the card in front, before it may be picked */
		onprime: (id: string) => void;
		/** more controls under the marks, such as one that pauses everything where there is no room */
		controls?: Snippet;
	}

	let { sites, autoplay, sizes, onpick, onprime, controls }: Props = $props();

	const count = $derived(sites.length);

	/**
	 * where the ring has turned to, in cards rather than degrees, and never wrapped, so it can keep
	 * turning either way for ever. a whole number when one card is in front
	 */
	const turn = new Tween(0, { duration: 700, easing: quintOut });

	/** the card in front, or nearest to it while turning */
	const current = $derived(wrap(Math.round(turn.current), count));

	/** where the ring is turning to, which decides the card named below it */
	const target = $derived(wrap(Math.round(turn.target), count));

	/** the ring has come to rest on the one in front */
	const settled = $derived(turn.current === turn.target);

	/** how far through its time in front a card is, from 0 to 1, for its mark below */
	let progress = $state.raw({ i: -1, value: 0 });

	/** the one in front's progress, or none for one only just come to the front */
	const shown_progress = $derived(progress.i === target ? progress.value : 0);

	/** how long each with no clip has been in front so far, kept while it is held */
	const elapsed = new Map<number, number>();

	/** the clip that has started to move, so it can show over its screenshot */
	let playing = $state(-1);

	/** turned by a hand on it, so it says where it lands */
	let touched = $state(false);

	let named = false;

	/**
	 * brings each name in as the carousel turns to it, where it moves at all. not the first, which
	 * is there as the page loads, and only as the name changes, so pausing and playing do not
	 * bring the same name in again
	 */
	function arrive(node: HTMLElement) {
		// each time another comes to the front
		target;

		const first = !named;
		named = true;

		if (first || untrack(() => !moving)) return;

		node.animate([{ opacity: 0, translate: '0 0.4rem' }, {}], {
			duration: 250,
			easing: getComputedStyle(node).getPropertyValue('--quint-out')
		});
	}

	/**
	 * the keyboard is in it, or a hand is holding it, which stops it turning on its own. not a
	 * mouse resting on it or a click on its buttons, after which it carries on
	 */
	let focused = $state(false);

	let stage: HTMLElement;

	/**
	 * whether it moves at all: turning and playing on its own, and sliding from one card to the
	 * next when turned by hand. where motion is paused or reduced the cards change places at once
	 */
	const moving = $derived(autoplay && !prefersReducedMotion.current);

	/** turned by a hand on it */
	const swipe = new Swipe(
		turn,
		() => stage.querySelector<HTMLElement>('.card')?.offsetWidth || 400,
		() => moving,
		() => (touched = true)
	);

	/** the ring is on screen, and the page is the tab showing */
	let seen = $state(true);
	let shown = $state(true);

	/** whether it should be turning on its own right now */
	const running = $derived(moving && seen && shown && !focused && !swipe.dragging);

	/** turns to the card a given number away, by the shortest way round */
	function go(by: number, duration = BY_HAND) {
		const to = Math.round(turn.target) + by;
		turn.set(to, { duration: moving ? duration : 0, easing: quintOut });
	}

	/** turns to a given card by the shortest way round */
	function show(i: number) {
		const by = offset(i, Math.round(turn.target), count);
		if (by !== 0) {
			touched = true;
			go(by);
		}
	}

	/** the arc the cards stand in, and the cards, in the order of their sites */
	let space: HTMLElement;
	const cards = $state<HTMLElement[]>([]);

	/**
	 * where nothing moves the cards change places at once, so the arc dims for a moment as they do,
	 * to show that they have
	 */
	let placed = false;

	function flash() {
		space.animate({ opacity: [1, 0.6, 1] }, { duration: 200, easing: 'ease' });
	}

	$effect(() => {
		// each time another comes to the front, after the first
		target;

		if (placed && untrack(() => !moving)) flash();

		placed = true;
	});

	/** a card that leaves the front stops its clip, back to its start */
	$effect(() => {
		const i = target;

		return () => {
			elapsed.delete(i);

			const video = cards[i]?.querySelector('video');
			if (video) {
				video.pause();
				video.currentTime = 0;
			}
		};
	});

	/**
	 * the card in front plays its clip once the ring has stopped on it, and the ring moves on once
	 * the clip ends, or after a while for one with none
	 */
	$effect(() => {
		const i = target;
		const video = cards[i].querySelector('video');
		const clip = clips[sites[i].id];

		if (!settled || !moving) {
			video?.pause();
			return;
		}

		// held where it is, still playing if it was, until let go
		if (!running) return;

		const next = () => go(1, ON_ITS_OWN);

		if (video && clip) {
			if (!video.src) video.src = clip;

			// on after a while anyway if it will not play, or is too slow to start
			let fallback = setTimeout(next, DWELL);
			const started = () => {
				clearTimeout(fallback);
				const left = (video.duration - video.currentTime) * 1000;
				fallback = setTimeout(next, Math.max(left, 0) + 1000);
			};

			video.addEventListener('ended', next, { once: true });
			// already going, if it was held while playing and has just been let go
			if (!video.paused && video.duration) started();
			else video.addEventListener('playing', started, { once: true });
			video.play().catch(() => {});

			return () => {
				clearTimeout(fallback);
				video.removeEventListener('ended', next);
				video.removeEventListener('playing', started);
			};
		}

		// on from where it was, if it was held
		const start = performance.now() - (elapsed.get(i) ?? 0);
		const timer = setInterval(() => {
			const so_far = performance.now() - start;
			elapsed.set(i, so_far);
			progress = { i, value: Math.min(so_far / DWELL, 1) };
			if (so_far >= DWELL) next();
		}, 100);

		return () => clearInterval(timer);
	});

	/** shows a clip over its screenshot once it moves, and how far through it is on its mark */
	function watch(i: number): HTMLVideoAttributes {
		return {
			// on to the next card as it ends, rather than round again
			loop: false,
			onplaying: (event) => {
				if (!event.currentTarget.paused && i === target) playing = i;
			},
			onpause: () => {
				if (playing === i) playing = -1;
			},
			ontimeupdate: (event) => {
				const { currentTime, duration } = event.currentTarget;
				if (i === target && duration) progress = { i, value: currentTime / duration };
			}
		};
	}

	/**
	 * the arrow keys turn it from anywhere in it, at once rather than sliding, so a key held down
	 * keeps up. on the marks, which are one stop in the tab order, the focus follows to the mark of
	 * the one coming to the front
	 */
	async function key(event: KeyboardEvent) {
		// with another key they are the browser's, to go back and forward
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

		const by = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
		if (by === 0) return;

		event.preventDefault();
		touched = true;
		go(by, 0);
		// the effect below does this where nothing moves
		if (moving) flash();

		const steps = (event.target as HTMLElement).closest('.steps');
		if (steps) {
			await tick();
			steps.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
		}
	}

	function click(event: MouseEvent, i: number) {
		if (swipe.ends_drag()) {
			event.preventDefault();
			return;
		}

		// one to the side comes to the front, rather than opening, unless it is the one the ring is
		// already turning to, so a click as it moves on by itself still opens what is in front
		if (i !== current && i !== target) {
			event.preventDefault();
			show(i);
			return;
		}

		onpick(event, sites[i].id);
	}
</script>

<svelte:document onvisibilitychange={() => (shown = document.visibilityState === 'visible')} />

<!-- the arrow keys, from the links and buttons inside it, which is where they come from -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
	class={['carousel', { still: !moving }]}
	aria-roledescription="carousel"
	aria-label="Sites built with Svelte"
	onkeydown={key}
	onfocusin={(event) => (focused = (event.target as HTMLElement).matches(':focus-visible'))}
	onfocusout={(event) => {
		if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node)) {
			focused = false;
		}
	}}
>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="stage"
		bind:this={stage}
		{@attach on_screen((entry) => (seen = entry.isIntersecting))}
		onpointerdown={swipe.down}
		onpointermove={swipe.move}
		onpointerup={swipe.up}
		onpointercancel={swipe.up}
		onwheel={swipe.wheel}
	>
		<div class="space" bind:this={space}>
			{#each sites as site, i (site.id)}
				{@const o = offset(i, turn.current, count)}
				{@const d = Math.abs(o)}
				{@const front = i === current}
				{@const at = fly(o, count)}
				<!-- out of the tab order and hidden from screen readers, since the name below links to the
				     same place and the buttons turn it. placed and faded by its style, set directly
				     rather than by properties its contents would inherit and work out again on every
				     frame -->
				<a
					class={['card', { front, away: i !== target }]}
					href="#{site.id}"
					draggable="false"
					tabindex="-1"
					aria-hidden="true"
					style:transform="translate(-50%, -50%) translate({at.x}%, {at.y}%) perspective(90rem)
					rotate({at.roll}deg) rotateY({at.yaw}deg) rotateX({at.pitch}deg) scale({at.scale})"
					style:opacity={at.shows < 1 ? at.shows : undefined}
					style:visibility={at.shows === 0 ? 'hidden' : undefined}
					style:z-index={at.over}
					style:--position={site.screenshot?.position}
					style:--placeholder={placeholders[site.id]}
					onclick={(event) => click(event, i)}
					bind:this={cards[i]}
					onpointerenter={() => front && onprime(site.id)}
				>
					<span class={['face', 'frame', { playing: settled && playing === i }]}>
						<!-- its clip loaded only once it comes to the front -->
						<Screenshot
							id={site.id}
							{sizes}
							loading={d < 2.5 ? 'eager' : 'lazy'}
							clip
							video={watch(i)}
						/>
					</span>
					<!-- only where the browser runs no scripts, and the name below cannot keep up -->
					<span class="label">{site.name}</span>
				</a>
			{/each}
		</div>
	</div>

	<div class="caption">
		{@render controls?.()}

		<button class="turn" aria-label="Previous site" onclick={() => ((touched = true), go(-1))}>
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
				<path d="M10 3 5 8l5 5" />
			</svg>
		</button>

		<!-- read out only when turned by hand, rather than every few seconds -->
		<p class="name" aria-live={touched ? 'polite' : 'off'}>
			<a
				{@attach arrive}
				href="#{sites[target].id}"
				onclick={(event) => onpick(event, sites[target].id)}
				onpointerenter={() => onprime(sites[target].id)}
				onfocus={() => onprime(sites[target].id)}
			>
				{sites[target].name}
			</a>
		</p>

		<button class="turn" aria-label="Next site" onclick={() => ((touched = true), go(1))}>
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
				<path d="m6 3 5 5-5 5" />
			</svg>
		</button>

		<!-- one mark for each, the one in front filling as it plays, like the pages of a story -->
		<ol class="steps">
			{#each sites as site, i (site.id)}
				<li>
					<button
						class="step"
						aria-label={site.name}
						aria-current={i === target}
						tabindex={i === target ? 0 : -1}
						style:--progress={i !== target ? 0 : moving ? shown_progress : 1}
						onclick={() => show(i)}
					></button>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.carousel {
		position: relative;
		margin-top: 2.4rem;
	}

	/* the arc of cards, kept together in wide windows, its sides running off narrow ones */
	.stage {
		/* how wide a card is, which the room for them goes by: no wider than leaves the heading,
		   the tail, and what is under it room in the window with it */
		--card: clamp(22rem, min(72vw, 100svh - 46rem), 52rem);

		position: relative;
		/* under the heading, whatever order the cards are in among themselves */
		isolation: isolate;
		/* as tall as the one in front and the tail that curls up over it */
		height: calc(var(--card) * 0.905);
		max-width: 120rem;
		margin-inline: auto;
		/* the width the cards are placed across, in cqw */
		container-type: inline-size;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
		cursor: grab;

		&:active {
			cursor: grabbing;
		}
	}

	/* passed through to the cards, since the cards to the side are further back than it and it
	   would otherwise take their clicks */
	.space {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* each in its place in the arc, losing its colour and dimming a little away from the front, and
	   fading out as it goes round the back */
	.card {
		position: absolute;
		left: 50%;
		/* the one in front at the bottom, under the tail */
		top: calc(100% - var(--card) * 0.3125);
		display: block;
		width: var(--card);
		aspect-ratio: 16 / 10;
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
		pointer-events: auto;
		-webkit-tap-highlight-color: transparent;
		/* by a transition the browser runs itself, rather than a filter worked out on every frame
		   of the turn. none at all on the one in front, which safari would otherwise stop drawing
		   its clip under */
		transition: filter 0.45s var(--quint-out);

		&.away {
			filter: brightness(0.94);
		}

		.still & {
			transition: none;
		}

		/* the one in front opens, which the hand over the rest of the ring would not say */
		&.front {
			cursor: pointer;
		}
	}

	.face {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: var(--sk-border-radius);
		box-shadow: 0.2rem 0.6rem 2.4rem rgb(0 0 0 / 0.22);
		/* clicks and drags go to the card, never the screenshot in it */
		pointer-events: none;
		transition: scale 0.15s var(--quad-out);

		/* pressed in a little as the one in front is clicked, felt before it moves to the list. the
		   face rather than the card, so the card stays put under the pointer */
		.card.front:active & {
			scale: 0.97;
		}
	}

	/* its clip over the screenshot once it moves, which it starts on, so the two meet without a
	   jump */
	.face.playing {
		--clip-opacity: 1;
		--clip-fade: 0.2s;
	}

	/* the name of the one in front, between the buttons that turn the carousel */
	.caption {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 1.6rem;
		width: min(100% - 2 * var(--sk-page-padding-side), 48rem);
		margin: 0.8rem auto 0;
	}

	.name {
		display: grid;
		margin: 0;
		text-align: center;
		font: 400 clamp(2rem, 1.6rem + 0.8vw, 2.8rem) / 1.2 var(--sk-font-family-heading);

		a {
			grid-area: 1 / 1;
			color: var(--sk-fg-1);
			text-decoration: none;

			&:hover {
				text-decoration: underline;
			}
		}
	}

	.turn {
		display: grid;
		place-items: center;
		width: 4.4rem;
		height: 4.4rem;
		padding: 0;
		color: var(--sk-fg-2);
		background: none;
		border: 1px solid var(--sk-border);
		border-radius: 50%;
		transition:
			color 0.15s ease,
			border-color 0.15s ease,
			scale 0.15s var(--quad-out);

		svg {
			fill: none;
			stroke: currentColor;
			stroke-width: 1.5;
			stroke-linecap: round;
			stroke-linejoin: round;
		}

		&:hover {
			color: var(--sk-fg-1);
			border-color: var(--sk-fg-3);
		}

		&:active {
			scale: 0.97;
		}

		&:focus-visible {
			outline: 2px solid var(--sk-fg-accent);
			outline-offset: 2px;
		}
	}

	.steps {
		grid-column: 1 / -1;
		display: flex;
		justify-content: center;
		/* wide enough apart to count them, rather than read as one dashed line */
		gap: 0.8rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.step {
		position: relative;
		display: block;
		width: 2rem;
		/* taller than it looks, so it is easier to tap, without taking up more room */
		height: 4.4rem;
		margin-block: -1.2rem;
		padding: 0;
		background: none;
		border: none;
		cursor: pointer;

		&::before,
		&::after {
			content: '';
			position: absolute;
			left: 0;
			right: 0;
			top: calc(50% - 0.15rem);
			height: 0.3rem;
			border-radius: 0.15rem;
			/* as faint as it can be and still be seen against the page, at just over 3:1 */
			background: light-dark(#949494, #696969);
		}

		/* in the accent, as whatever is current is elsewhere on the site, so it differs from the
		   rest by its colour and not only by how dark it is */
		&::after {
			background: var(--sk-fg-accent);
			transform-origin: left;
			scale: var(--progress) 1;
			/* between the few times a second the time it has played is known, so it fills evenly */
			transition: scale 0.25s linear;
		}

		/* emptied at once as the next one starts, rather than running backwards */
		&[aria-current='false']::after {
			transition: none;
		}

		/* the one in front wider, with a darker track, so it shows which it is before it fills. a
		   width rather than a scale, so the rest make room, which with so few is cheap */
		@media (prefers-reduced-motion: no-preference) {
			transition: width 0.3s var(--quint-out);
		}

		.still & {
			transition: none;

			&::after {
				transition: none;
			}
		}

		/* full from the first paint where it was left paused, before the page knows it is */
		:global(html.showcase-paused) &[aria-current='true']::after {
			scale: 1;
		}

		&[aria-current='true'] {
			width: 4rem;

			/* a tint of the fill, so the fill stands out against it as it grows */
			&::before {
				background: color-mix(in srgb, var(--sk-fg-accent) 30%, var(--sk-bg-1));
			}

			/* never quite empty, so it shows which it is from the moment it comes to the front, and
			   filling the rest from there, so it moves as soon as there is anything to show */
			&::after {
				scale: calc(0.12 + 0.88 * var(--progress)) 1;
			}
		}

		&[aria-current='false']:hover::before {
			background: var(--sk-fg-3);
		}

		&:focus-visible {
			outline: 2px solid var(--sk-fg-accent);
			outline-offset: -1rem;
		}
	}

	.label {
		display: none;
	}

	/* where the browser runs no scripts nothing turns the ring, so the sites are laid out flat in
	   a line to be scrolled by hand, each with its name under it and still going to where it is
	   on the page, and what turns it or says which is in front is left out. over how each is
	   placed and faded for the ring, which is set on it directly */
	@media (scripting: none) {
		.stage {
			height: auto;
			max-width: none;
			perspective: none;
			overflow-x: auto;
			scroll-snap-type: x proximity;
			scroll-padding-inline: var(--sk-page-padding-side);
			touch-action: auto;
			user-select: auto;
			-webkit-user-select: auto;
			cursor: auto;
		}

		.space {
			position: static;
			display: flex;
			gap: 2.4rem;
			width: max-content;
			padding: 2.4rem var(--sk-page-padding-side);
			transform-style: flat;
			pointer-events: auto;
		}

		.card {
			position: static;
			flex: none;
			aspect-ratio: auto;
			transform: none !important;
			opacity: 1 !important;
			visibility: visible !important;
			/* each in its own colours, with none in front for the rest to stand back from */
			filter: none !important;
			scroll-snap-align: start;
			color: var(--sk-fg-1);
			text-decoration: none;
			cursor: pointer;

			&:hover .label {
				text-decoration: underline;
			}
		}

		.face {
			position: relative;
			display: block;
			aspect-ratio: 16 / 10;
		}

		.label {
			display: block;
			margin-top: 1.6rem;
			text-align: center;
			font: 400 clamp(2rem, 1.6rem + 0.8vw, 2.8rem) / 1.2 var(--sk-font-family-heading);
		}

		.caption {
			display: none;
		}
	}
</style>
