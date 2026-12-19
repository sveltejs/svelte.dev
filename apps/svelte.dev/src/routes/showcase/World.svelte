<!--@component
the many more, by where in the world they are from. a globe, each site a dot on it, and behind it
a wall that curves round it, with the sites' screenshots in rows from west to east. the wall
pans slowly and without end, and the globe turns with it, so the part of the world facing you is
where the sites behind it are from. the globe can be turned by hand or with the arrow keys, which
moves the wall with it, east and west only. the wall curves over and under the globe too, its
northern sites in the top rows. where motion is paused or reduced it moves only by hand
-->
<script lang="ts">
	import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
	import { untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import * as topojson from 'topojson-client';
	import topology from '../edge.svg/land-110m.json';
	import { on_screen } from './on-screen.ts';
	import { places } from './places.ts';
	import { get_player } from './player.svelte.ts';
	import type { Site } from './sites.ts';
	import Tile from './Tile.svelte';

	interface Props {
		sites: Site[];
	}

	let { sites }: Props = $props();

	const player = get_player();
	const land = topojson.feature(topology, topology.objects.land);

	/** the globe is drawn this many units across, whatever size it is shown at */
	const SIZE = 200;

	/** how far the globe is pulled from turning evenly towards where the wall's sites are, of 1 */
	const PULL = 0.2;

	/** how long each column of screenshots takes to pass, in milliseconds, slow enough to read */
	const PACE = 14_000;

	/** the lines of latitude and longitude drawn faintly on the globe */
	const GRID = geoGraticule10();

	/** how many rows of screenshots the wall has, from north to south, all of them in view */
	const ROWS = 5;
	const mid = (ROWS - 1) / 2;

	/**
	 * how far north the globe faces, towards where most of the sites are, without the south
	 * squeezed out of sight. it turns east and west only, never tipped
	 */
	const NORTH = 20;

	/**
	 * the sites that have somewhere to be, from west to east in columns down the wall, the most
	 * northerly of each column at the top. each column is as far east as its sites are, about
	 */
	const columns = $derived.by(() => {
		const placed = sites
			.flatMap((site) => (places[site.id] ? [{ site, at: places[site.id] }] : []))
			.sort((a, b) => a.at[0] - b.at[0]);

		return Array.from({ length: Math.ceil(placed.length / ROWS) }, (_, c) => {
			const items = placed.slice(c * ROWS, (c + 1) * ROWS).sort((a, b) => b.at[1] - a.at[1]);
			// a hair further east than the one before, so no two are in the same place
			const east = items.reduce((sum, item) => sum + item.at[0], 0) / items.length + c * 1e-3;
			const north = items.reduce((sum, item) => sum + item.at[1], 0) / items.length;

			return { items, east, north };
		});
	});

	/** how wide the whole of it is, which says how much of the wall there is room for */
	let width = $state(1200);
	const narrow = $derived(width < 640);

	/** how far round the wall one column is from the next, in degrees, and how many show either side */
	const step = $derived(narrow ? 33 : 16.2);
	const reach = $derived(narrow ? 2 : 3.6);

	/**
	 * how far over or under the globe one row is from the next, in degrees: the wall curves that
	 * way too, as the inside of a ball. what the height of a row is of how far away the wall is,
	 * as the styles below have them
	 */
	const lean = $derived(narrow ? 20.8 : 10.7);

	/**
	 * which column is straight behind the globe, and how far on to the next. the wall goes round
	 * and round, so it is any number, and the column is that many round from the first
	 */
	let pos = $state(0);

	const wrap = (value: number, size: number) => ((value % size) + size) % size;

	/**
	 * how far east each column's sites are, each no further west than the one before, with a
	 * last one a whole turn on from the first. and where a globe turning evenly with the wall
	 * would start from to be as near to them all as it can
	 */
	const easts = $derived.by(() => {
		const out = [columns[0].east];
		for (const column of columns.slice(1))
			out.push(out.at(-1)! + wrap(column.east - out.at(-1)!, 360));

		const count = columns.length;
		const base = out.reduce((sum, east, c) => sum + east - (360 * c) / count, 0) / count;

		const at = [...out, out[0] + 360];

		// how fast it is going east at each, eased between a slow stretch and a quick one, so
		// the wall does not change speed with a jolt as the globe is turned past each column
		const pace = at.slice(0, count).map((_, c) => {
			const before = at[c === 0 ? count : c] - at[c === 0 ? count - 1 : c - 1];
			const after = at[c + 1] - at[c];
			return before && after ? (2 * before * after) / (before + after) : 0;
		});

		return { at, pace: [...pace, pace[0]], base };
	});

	/**
	 * how far east the globe faces with the wall there, not brought back within one turn: mostly
	 * where turning evenly with the wall would have it, and pulled a little towards where the
	 * sites behind it are. evenly, since following the sites alone has the wall race past the
	 * many from one city and crawl across an ocean under a hand turning the globe steadily
	 */
	function east_at(pos: number) {
		const count = columns.length;
		const lap = Math.floor(pos / count);
		const at = pos - lap * count;
		const c = Math.min(count - 1, Math.floor(at));
		const t = at - c;
		const sites =
			(2 * t ** 3 - 3 * t ** 2 + 1) * easts.at[c] +
			(t ** 3 - 2 * t ** 2 + t) * easts.pace[c] +
			(-2 * t ** 3 + 3 * t ** 2) * easts.at[c + 1] +
			(t ** 3 - t ** 2) * easts.pace[c + 1];
		const even = easts.base + (360 * at) / count;

		return sites * PULL + even * (1 - PULL) + 360 * lap;
	}

	/** where the wall is with the globe turned that many degrees east of where it faces now */
	function pos_turned(by: number, from = pos) {
		const to = east_at(from) + by;
		let low = from - columns.length;
		let high = from + columns.length;

		// it only ever faces further east as the wall goes on, so halving finds it
		for (let i = 0; i < 40; i++) {
			const middle = (low + high) / 2;
			if (east_at(middle) < to) low = middle;
			else high = middle;
		}

		return (low + high) / 2;
	}

	/** where on the globe is in the middle of the side facing you: degrees east, and north */
	const lon = $derived(wrap(east_at(pos) + 180, 360) - 180);

	/**
	 * the same to the nearest quarter of a degree, which is what the globe is drawn at, so it is
	 * only drawn again once it has turned far enough to see, and not every frame the wall moves
	 */
	const drawn = $derived(Math.round(lon * 4) / 4);

	const projection = $derived(
		geoOrthographic()
			.scale(SIZE / 2 - 1)
			.translate([SIZE / 2, SIZE / 2])
			.clipAngle(90)
			.precision(0.5)
			.rotate([-drawn, -NORTH])
	);

	const outline = $derived(geoPath(projection)(land) ?? '');
	const lines = $derived(geoPath(projection)(GRID) ?? '');

	/**
	 * every screenshot on the wall: which column it is in, counted round from where the wall is
	 * so it is the nearest way round, its row, and whether it is far enough round to be out of sight
	 */
	const tiles = $derived(
		columns.flatMap((column, c) =>
			column.items.map((item, row) => {
				const count = columns.length;
				// every other row half of one along, so they do not line up in columns
				const along = c + (row % 2) / 2;
				const round = Math.round((pos - along) / count);
				const column_at = along + round * count;

				// the rows above and below the middle are smaller circles round the ball, so their
				// screenshots are that much further round from each other to be as far apart
				const tip = (row - mid) * lean;
				const stretch = 1 / Math.cos((tip * Math.PI) / 180);

				return {
					...item,
					row,
					c,
					tip,
					stretch,
					at_column: column_at,
					off: Math.abs(column_at - pos) * stretch > reach + 0.5
				};
			})
		)
	);

	/** each row's screenshots, which go round together, further for the smaller circles */
	const rings = $derived(
		Array.from({ length: ROWS }, (_, row) => {
			const of_row = tiles.filter((tile) => tile.row === row);
			return { row, tip: of_row[0].tip, stretch: of_row[0].stretch, tiles: of_row };
		})
	);

	const on_wall = $derived(new Set(tiles.filter((tile) => !tile.off).map((tile) => tile.site.id)));

	/** every site's dot, where it is on the side facing you */
	const dots = $derived(
		columns.flatMap((column) =>
			column.items.flatMap(({ site, at }) => {
				if (geoDistance(at, [drawn, NORTH]) > Math.PI / 2 - 0.02) return [];
				const [x, y] = projection(at)!;
				return [{ id: site.id, x, y }];
			})
		)
	);

	/** the site whose screenshot is pointed at or has focus, whose dot is picked out */
	let picked = $state<string>();

	/** in the window, outside of which it does not move */
	let seen = $state(false);

	/** held where it is: by the keyboard in it, or a hand turning it. not by the mouse over it */
	let held = $state(false);
	let dragging = $state(false);

	const panning = $derived(
		player.autoplay && !prefersReducedMotion.current && seen && !held && !dragging
	);

	$effect(() => {
		if (!panning) return;

		let then = performance.now();
		let frame = requestAnimationFrame(function step(now) {
			pos += (now - then) / PACE;
			then = now;
			frame = requestAnimationFrame(step);
		});

		return () => cancelAnimationFrame(frame);
	});

	let gliding = 0;

	/**
	 * takes the wall to there, quickly and easing to a stop, or at once where motion is reduced
	 * or no time is given for it
	 */
	function glide(to: number, length = 400) {
		cancelAnimationFrame(gliding);
		cancelAnimationFrame(thrown);

		if (prefersReducedMotion.current || !length) {
			pos = to;
			return;
		}

		const from = pos;
		const start = performance.now();

		gliding = requestAnimationFrame(function step(now) {
			const t = Math.min(1, (now - start) / length);
			pos = from + (to - from) * (1 - (1 - t) ** 4);
			if (t < 1) gliding = requestAnimationFrame(step);
		});
	}

	/** turned by hand, across only: up and down is left to the page with a finger, and does nothing with a mouse */
	let drag:
		| {
				id: number;
				x: number;
				pos: number;
				samples: Array<{ t: number; pos: number }>;
		  }
		| undefined;

	let thrown = 0;

	function down(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!event.isPrimary || event.button !== 0) return;
		cancelAnimationFrame(gliding);
		cancelAnimationFrame(thrown);
		drag = { id: event.pointerId, x: event.clientX, pos, samples: [] };
		dragging = true;
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!drag || event.pointerId !== drag.id) return;

		// let go where the page never heard of it, outside the window say, without which it
		// would go on turning with the mouse once that came back over it with no button held
		if (event.pointerType === 'mouse' && !(event.buttons & 1)) return drop();

		// the place under the pointer stays under it, near enough
		const per_pixel = 180 / Math.PI / (event.currentTarget.clientWidth / 2);
		pos = pos_turned(-(event.clientX - drag.x) * per_pixel, drag.pos);

		drag.samples.push({ t: event.timeStamp, pos });
		if (drag.samples.length > 5) drag.samples.shift();
	}

	function drop() {
		drag = undefined;
		dragging = false;
	}

	function up(event: PointerEvent) {
		if (drag?.id !== event.pointerId) return;

		const first = drag.samples[0];
		const last = drag.samples.at(-1);
		drop();

		// carries on as fast as it was going when let go, easing off, or stays where it is if the
		// hand had stopped first, or motion is reduced
		if (!last || event.timeStamp - last.t > 80 || prefersReducedMotion.current) return;

		toss((last.pos - first.pos) / Math.max(last.t - first.t, 1));
	}

	/**
	 * sends it on at that speed, in columns of the wall a millisecond, easing off until it is
	 * going no faster than the wall goes by itself
	 */
	function toss(speed: number) {
		cancelAnimationFrame(thrown);
		let then = performance.now();

		thrown = requestAnimationFrame(function step(now) {
			pos += speed * (now - then);
			speed *= Math.exp((then - now) / 325);
			then = now;
			if (Math.abs(speed) > 1 / PACE) thrown = requestAnimationFrame(step);
		});
	}

	/** spun once as it is first seen, which shows it turns with the wall and can be thrown */
	let spun = false;

	function spin(entry: IntersectionObserverEntry) {
		if (spun || !entry.isIntersecting) return;
		spun = true;
		// not where it would not be moving anyway, nor over a link that has just brought a site round
		if (!player.autoplay || prefersReducedMotion.current || location.hash) return;
		toss(0.004);
	}

	/**
	 * two fingers across a trackpad turn it with them, as does a mouse wheel with shift held,
	 * which some browsers still report as up and down. up and down is left to the page
	 */
	function wheel(node: HTMLElement) {
		function turn(event: WheelEvent) {
			let { deltaX: x, deltaY: y } = event;
			if (event.shiftKey && !x) [x, y] = [y, 0];
			if (Math.abs(x) <= Math.abs(y)) return;

			event.preventDefault();
			cancelAnimationFrame(gliding);
			cancelAnimationFrame(thrown);

			// in lines rather than pixels in some browsers with a mouse wheel
			const pixels = event.deltaMode === 1 ? x * 16 : x;
			pos = pos_turned((pixels * 180) / Math.PI / (globe.clientWidth / 2));
		}

		node.addEventListener('wheel', turn, { passive: false });
		return () => node.removeEventListener('wheel', turn);
	}

	let globe: HTMLElement;

	/**
	 * left and right go a column along the wall. quickly, and at once for a key held down, which
	 * easing would only leave the wall trailing behind
	 */
	function keys(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

		const along = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (along === undefined) return;

		event.preventDefault();
		glide(Math.round(pos) + along, event.repeat ? 0 : 150);
	}

	/** brings a site's column out from behind the globe to beside it, if it is not there already */
	function reveal(id: string, always = false) {
		const tile = tiles.find((tile) => tile.site.id === id);
		if (!tile) return;

		const from = tile.at_column - pos;
		const clear = narrow ? 0 : 1.6;
		if (!always && Math.abs(from) >= clear && Math.abs(from) <= reach - 1) return;

		glide(tile.at_column - (from < 0 ? -1 : 1) * Math.max(clear, 0));
	}

	/** a link to one of its sites brings the wall and the globe round to it */
	function arrive() {
		const id = location.hash.slice(1);
		const tile = tiles.find((tile) => tile.site.id === id);
		if (!tile) return;

		reveal(id, true);
	}

	$effect(() => {
		// only as the page opens, not each time the wall moves
		columns;
		untrack(arrive);
	});

	const uid = $props.id();
</script>

<svelte:window onhashchange={arrive} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class={['world', { narrow }]}
	style:--step="{step}deg"
	style:--rows={ROWS}
	bind:clientWidth={width}
	{@attach wheel}
	onfocusin={(event) => (held = (event.target as HTMLElement).matches(':focus-visible'))}
	onfocusout={(event) =>
		!event.currentTarget.contains(event.relatedTarget as Node | null) && (held = false)}
	{@attach on_screen((entry) => (seen = entry.isIntersecting), { rootMargin: '10%' })}
>
	<div class="wall">
		{#each rings as ring (ring.row)}
			<ul
				style:--tip="{ring.tip}deg"
				style:--stretch={ring.stretch}
				style:transform="rotateY({pos * step * ring.stretch}deg)"
			>
				{#each ring.tiles as { site, at_column, off } (site.id)}
					<li
						id={site.id}
						class={{ off }}
						inert={off}
						style:--column={at_column}
						onpointerenter={() => (picked = site.id)}
						onpointerleave={() => picked === site.id && (picked = undefined)}
						onfocusin={(event) => {
							picked = site.id;
							if ((event.target as HTMLElement).matches(':focus-visible')) reveal(site.id);
						}}
						onfocusout={() => picked === site.id && (picked = undefined)}
					>
						<Tile {site} sizes="(min-width: 40em) 14vw, 30vw" compact still />
					</li>
				{/each}
			</ul>
		{/each}
	</div>

	<div
		class={['globe', { dragging }]}
		bind:this={globe}
		{@attach on_screen(spin, { threshold: 0.6 })}
		role="slider"
		tabindex="0"
		aria-label="Turn the globe"
		aria-describedby="{uid}-keys"
		aria-valuemin={-180}
		aria-valuemax={180}
		aria-valuenow={Math.round(lon)}
		aria-valuetext={columns[wrap(Math.round(pos), columns.length)].items
			.map((item) => item.site.name)
			.join(', ')}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={drop}
		onlostpointercapture={drop}
		onkeydown={keys}
	>
		<svg viewBox="0 0 {SIZE} {SIZE}" aria-hidden="true">
			<defs>
				<radialGradient id="{uid}-lit" cx="34%" cy="28%" r="78%">
					<stop offset="0" stop-color="#fff" stop-opacity="0.3" />
					<stop offset="0.45" stop-color="#fff" stop-opacity="0" />
					<stop offset="1" stop-color="#000" stop-opacity="0.28" />
				</radialGradient>
			</defs>

			<circle class="ocean" cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 1} />
			<path class="lines" d={lines} />
			<path class="land" d={outline} />
			<!-- lit from the upper left and dark round the far edge, so it reads as a ball -->
			<circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 1} fill="url(#{uid}-lit)" />

			{#each dots as dot (dot.id)}
				<circle
					class={['dot', { shown: on_wall.has(dot.id), picked: picked === dot.id }]}
					cx={dot.x}
					cy={dot.y}
					r="1.6"
				/>
			{/each}
		</svg>
	</div>

	<p id="{uid}-keys" class="visually-hidden">Arrow keys turn the globe</p>
</div>

<style>
	/* as wide as the window, the globe in the middle of it and the wall of screenshots curving
	   round behind */
	.world {
		--tile: 13vw;
		--gap: 1.4vw;
		--globe: min(24vw, 56vh);
		/* how far away the wall is, behind the globe */
		--far: 51vw;

		position: relative;
		display: grid;
		place-items: center;
		--pitch: calc(var(--tile) * 0.625 + var(--gap));
		/* a little taller than its rows are, which look larger towards either end for being nearer */
		height: calc(var(--rows) * var(--pitch) * 1.14);
		/* faded out towards either end only, and sooner in the corners, which are furthest round
		   the ball its inside is, so the fade curves as the wall does */
		mask-image: radial-gradient(ellipse 50% 160%, black 72%, transparent);
		overflow-y: clip;
		margin-inline: calc(50% - 50vw);
		overflow-x: clip;
		perspective: 130vw;

		&.narrow {
			--tile: 30vw;
			--gap: 3vw;
			--globe: 40vw;
			--far: 60vw;
		}
	}

	.wall,
	ul {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		transform-style: preserve-3d;
		/* it is nearer than what is on it, and would otherwise take every click meant for them */
		pointer-events: none;
	}

	.wall {
		transform: translateZ(var(--far));
	}

	/* each on the wall facing the globe, the wall's middle straight behind it, so those towards
	   either end, and above and below, are nearer and turned in towards you. each row goes round
	   by itself to pan them */
	li {
		position: absolute;
		left: calc(50% - var(--tile) / 2);
		top: calc(50% - var(--tile) * 0.3125);
		width: var(--tile);
		container-type: inline-size;
		pointer-events: auto;
		transform: rotateY(calc(var(--column) * var(--step) * var(--stretch) * -1)) rotateX(var(--tip))
			translateZ(calc(var(--far) * -1));
		scroll-margin-top: var(--anchor-offset);

		/* round the far side of the wall, out of sight */
		&.off {
			visibility: hidden;
		}
	}

	.globe {
		position: relative;
		width: var(--globe);
		aspect-ratio: 1;
		border-radius: 50%;
		cursor: grab;
		/* a finger turns it across, and still scrolls the page up and down */
		touch-action: pan-y pinch-zoom;
		user-select: none;
		-webkit-user-select: none;

		&.dragging {
			cursor: grabbing;
		}

		/* lifted off the wall behind it by a soft shadow */
		box-shadow: 0 calc(var(--globe) * 0.06) calc(var(--globe) * 0.22) rgb(0 0 0 / 0.28);

		&:focus-visible {
			outline-offset: 0.4rem;
		}
	}

	svg {
		display: block;
		width: 100%;
		overflow: visible;
	}

	/* as the globe on the home page, with faint lines of latitude and longitude */
	.ocean {
		fill: rgb(185 183 172);
	}

	.lines {
		fill: none;
		stroke: rgb(255 255 255 / 0.28);
		stroke-width: 0.4;
	}

	.land {
		fill: #fff;
	}

	:global(.dark) {
		.ocean {
			fill: rgb(120 120 120);
		}

		.lines {
			stroke: rgb(0 0 0 / 0.18);
		}

		.land {
			fill: #222;
		}
	}

	/* fainter where its site is not among those on the wall */
	.dot {
		fill: var(--sk-fg-accent);
		stroke: #fff;
		stroke-width: 0.5;
		opacity: 0.45;
		transition:
			r 0.15s var(--quad-out),
			opacity 0.2s ease;

		&.shown {
			opacity: 1;
		}

		&.picked {
			r: 3.2;
		}
	}
</style>
