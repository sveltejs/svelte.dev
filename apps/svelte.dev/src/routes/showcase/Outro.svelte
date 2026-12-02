<!--@component
the closing lines of the page, with the command to start a project of your own
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { paused_class } from './player.svelte.ts';

	const command = 'npx sv create';

	/**
	 * the command is typed out once, the first time the whole of it is in the window: waiting to
	 * be, or being. neither where it is simply there, which is how it starts, so it is there
	 * without a script, and how it stays where motion is paused or unwanted
	 */
	let typed = $state<'waiting' | 'typing'>();

	const type: Attachment<HTMLElement> = (node) => {
		if (
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			document.documentElement.classList.contains(paused_class)
		) {
			return;
		}

		typed = 'waiting';

		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				typed = 'typing';
				observer.disconnect();
			},
			{ threshold: 1 }
		);

		observer.observe(node);
		return () => observer.disconnect();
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
		<span class={['line', typed]} style:--chars={command.length}><code>{command}</code></span>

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
	   by writing it, so it takes up the room it will from the start and nothing moves to fit it.
	   a cursor goes along with it, then blinks a few times and is gone */
	.line.waiting code {
		clip-path: inset(0 100% 0 0);
	}

	.line.typing code {
		animation: type 1.1s steps(var(--chars)) 0.3s both;
	}

	.line::after {
		content: '';
		position: absolute;
		inset: 0.15em auto 0.15em 0;
		width: 1ch;
		background: currentColor;
		opacity: 0;
	}

	.line.waiting::after {
		opacity: 0.6;
	}

	.line.typing::after {
		animation:
			cursor 1.1s steps(var(--chars)) 0.3s both,
			blink 0.9s steps(1) 1.4s 3 both;
	}

	@keyframes type {
		from {
			clip-path: inset(0 100% 0 0);
		}

		to {
			clip-path: inset(0);
		}
	}

	@keyframes cursor {
		from {
			translate: 0;
		}

		to {
			translate: calc(var(--chars) * 1ch);
		}
	}

	@keyframes blink {
		0% {
			opacity: 0.6;
		}

		50%,
		100% {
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
