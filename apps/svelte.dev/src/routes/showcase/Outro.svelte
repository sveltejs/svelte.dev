<!--@component
the closing lines of the page, with the command to start a project of your own
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { paused_class } from './player.svelte.ts';

	const command = 'npx sv create';

	/**
	 * the command is typed out once, the first time the whole of it is in the window: waiting to
	 * be, being, or done. none of them where it is simply there, which is how it starts, so it is
	 * there without a script, and how it stays where motion is paused or unwanted
	 */
	let stage = $state<'waiting' | 'typing' | 'done'>();

	/** how many of its letters are typed so far */
	let typed = $state(0);

	/**
	 * how long each letter waits after the one before, the way a hand types: a word in a quick run,
	 * no two letters of it quite alike, and a beat before starting the next. the same every time
	 */
	const rhythm = [0, 35, -10, 50, 15, -20, 30];
	const waits = [...command].map((_, i) =>
		i === 0 ? 400 : command[i - 1] === ' ' ? 190 : 60 + rhythm[i % rhythm.length]
	);

	const type: Attachment<HTMLElement> = (node) => {
		if (
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			document.documentElement.classList.contains(paused_class) ||
			// already in the window as the page loads, back where it was left, where it has been
			// there to read from the first, and taking it away to type it would be a flicker
			node.getBoundingClientRect().top < innerHeight
		) {
			return;
		}

		stage = 'waiting';

		let next: ReturnType<typeof setTimeout> | undefined;

		function press() {
			typed += 1;

			if (typed < command.length) next = setTimeout(press, waits[typed]);
			else stage = 'done';
		}

		function start() {
			clearTimeout(tired);
			observer.disconnect();
			stage = 'typing';
			next = setTimeout(press, waits[0]);
		}

		/** started regardless once any of it has been in the window a while without all of it */
		let tired: ReturnType<typeof setTimeout> | undefined;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.intersectionRatio >= 1) start();
				// in a window too short to ever hold all of it, so it is not left unseen for good
				else if (entry.isIntersecting) tired ??= setTimeout(start, 2500);
			},
			// all of it, and clear of the nav across the bottom of a narrow window, which is over
			// the page and would otherwise have it typed out behind it. as tall as the nav is,
			// which its style has for it worked out in pixels
			{
				threshold: [0, 1],
				rootMargin: `0px 0px -${parseFloat(getComputedStyle(node).scrollMarginBottom) || 0}px 0px`
			}
		);

		observer.observe(node);

		return () => {
			observer.disconnect();
			clearTimeout(next);
			clearTimeout(tired);
		};
	};

	/** shows a tick on the copy button for a moment after copying */
	let copied = $state(false);

	/** shows the tick as if pressed, for a press by the keyboard */
	let flash = $state(false);
	let uncopy: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		try {
			await navigator.clipboard.writeText(command);
		} catch {
			// not allowed to, so no tick
			return;
		}

		copied = true;
		clearTimeout(uncopy);
		uncopy = setTimeout(() => (copied = false), 2000);

		// shows the tick for a keyboard press too, which never makes the button :active, for a frame,
		// after which it fades back as it does once a pointer lets go
		flash = true;
		requestAnimationFrame(() => requestAnimationFrame(() => (flash = false)));
	}
</script>

<section class="next" aria-labelledby="your-turn">
	<h2 id="your-turn">It’s your turn</h2>

	<p>
		Use our CLI to create a new project, or try our
		<a href="/tutorial">interactive tutorial</a>.
	</p>

	<div class="command" {@attach type}>
		<!-- all of it there for a screen reader throughout, however much of it shows -->
		<span class={['line', stage]} style:--chars={command.length} style:--typed={typed}>
			<code>{command}</code>
		</span>

		<!-- the copy icon turning to a tick as it is pressed, and back a moment later, like the copy
		     buttons on the code in the docs -->
		<button
			class={['raised', 'icon', 'copy', { flash }]}
			title="Copy to clipboard"
			aria-label="Copy to clipboard"
			onclick={copy}
		></button>

		<span class="visually-hidden" aria-live="polite">{copied ? 'Copied' : ''}</span>
	</div>
</section>

<style>
	.next {
		margin: 16rem 0 0 0;
		padding-bottom: 8rem;
		text-align: center;

		@media (min-width: 64em) {
			margin-top: 24rem;
			padding-bottom: 12rem;
		}
	}

	h2 {
		margin: 0;
		/* room for the descenders, which hang below the tight line height */
		padding-bottom: 0.08em;
		font: var(--display-font);
		letter-spacing: -0.02em;
		color: var(--sk-fg-1);
	}

	p {
		max-width: 20em;
		margin: 3.5rem auto 0;
		font: var(--lede-font);
		color: var(--sk-fg-3);
		text-wrap: balance;

		/* underlined like links in text elsewhere on the site, since it sits among words that are
		   not */
		a {
			text-decoration: underline;
		}
	}

	.command {
		display: inline-flex;
		align-items: center;
		gap: 2rem;
		margin: 3.6rem 0 0 0;
		padding: 1rem 1rem 1rem 2.4rem;
		border: 1px solid var(--sk-border);
		border-radius: var(--sk-border-radius);
		background: var(--sk-bg-2);
		/* the height of the nav, which is over the bottom of a narrow window: for anything that
		   scrolls to it, and read by the script that waits for it to be clear of the nav */
		scroll-margin-bottom: var(--sk-nav-height);

		/* the font is on what holds the command, so the cursor beside it is as wide as a letter */
		.line {
			position: relative;
			font: var(--sk-font-mono);
			font-size: clamp(1.8rem, 1.4rem + 0.6vw, 2.4rem);
			color: var(--sk-fg-1);
		}

		code {
			display: block;
			padding: 0;
			background: none;
			font: inherit;
			color: inherit;
		}

		@media (pointer: coarse) {
			button {
				width: 4.4rem;
				height: 4.4rem;
			}
		}
	}

	/* as the copy buttons on the code in the docs do it: the tick in place of the copy icon at once
	   as it is pressed, fading back to the copy icon a moment after it is let go */
	.copy {
		&::before,
		&::after {
			content: '';
			position: absolute;
			inset: 0;
			background: currentColor;
			mask: no-repeat 50% 50% / 1.6rem 1.6rem;
			transition: opacity 0.2s;
			transition-delay: 0.6s;
		}

		&::before {
			mask-image: url(icons/copy-to-clipboard);
		}

		&::after {
			mask-image: url(icons/check);
			opacity: 0;
		}

		&:is(:active, .flash)::before {
			opacity: 0;
			transition: none;
		}

		&:is(:active, .flash)::after {
			opacity: 1;
			transition: none;
		}
	}

	/* the command is typed out as the page reaches it, further down, and that is how it arrives.
	   the closing lines over it come up into place one after the other as the page reaches them, by how far
	   it has scrolled rather than over any time, and are all there by the time the last of them is
	   in the window. only where the window is tall enough to hold them all at once, so the page
	   never ends before they have arrived, and not where motion is unwanted or the browser cannot
	   tie an animation to scrolling, where they are simply there */
	@supports (animation-timeline: view()) {
		@media (prefers-reduced-motion: no-preference) and (min-height: 40em) {
			.next {
				view-timeline: --next block;
			}

			h2,
			p {
				animation: arrive linear both;
				animation-timeline: --next;
			}

			h2 {
				animation-range: entry 0% entry 60%;
			}

			p {
				animation-range: entry 30% entry 80%;
			}
		}
	}

	@keyframes arrive {
		from {
			opacity: 0;
			translate: 0 0.4em;
		}

		to {
			opacity: 1;
			translate: 0;
		}
	}

	/* typed out a letter at a time, like a command at a prompt, by showing more of it rather than
	   by writing it, so it takes up the room it will from the start and nothing moves to fit it */
	.line:is(.waiting, .typing) code {
		clip-path: inset(0 calc((var(--chars) - var(--typed)) * 1ch) 0 0);
	}

	/* a cursor goes along with it: a hair's width in the colour of svelte, just clear of the last
	   letter and a little over the letters at the head and the foot, as a terminal's is. steady
	   while there is typing, as a cursor is, blinking only once the typing stops, a few times,
	   and then fading away */
	.line::after {
		content: '';
		position: absolute;
		inset: calc((1lh - 1em) / 2 - 0.08em) auto;
		left: 2px;
		width: 1px;
		background: var(--sk-fg-accent);
		translate: calc(var(--typed) * 1ch);
		opacity: 0;
	}

	.line:is(.waiting, .typing)::after {
		opacity: 1;
	}

	/* the button to copy it comes in as the typing stops, and not before there is anything to
	   copy. its room is kept for it, so nothing moves, and it is out of reach until it shows */
	.line:is(.waiting, .typing) ~ .copy {
		opacity: 0;
		visibility: hidden;
	}

	.line.done ~ .copy {
		animation: appear 0.25s cubic-bezier(0.23, 1, 0.32, 1) both;
	}

	/* from a little smaller, so it comes from somewhere */
	@keyframes appear {
		from {
			opacity: 0;
			scale: 0.95;
		}
	}

	/* the blink over the fade while it lasts, and the fade from where the blink leaves off */
	.line.done::after {
		animation:
			leave 0.2s cubic-bezier(0.23, 1, 0.32, 1) 3.18s both,
			blink 1.06s steps(1) 3;
	}

	@keyframes blink {
		0% {
			opacity: 1;
		}

		50% {
			opacity: 0;
		}
	}

	@keyframes leave {
		from {
			opacity: 1;
		}

		to {
			opacity: 0;
		}
	}

	/* the command is there to be read and selected where the browser runs no scripts to copy it */
	@media (scripting: none) {
		.copy {
			display: none;
		}

		/* as much room after the command as before it, with no button there to make it up */
		.command {
			padding-inline: 2.4rem;
		}
	}
</style>
