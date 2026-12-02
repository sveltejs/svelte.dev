<!--@component
a section of the list under its heading, which links land on. once the heading has scrolled away
its name stays at the top of the window, in small, for as long as the section is being read
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		id: string;
		title: string;
		children: Snippet;
	}

	let { id, title, children }: Props = $props();
</script>

<section class="category" aria-labelledby={id}>
	<h2 {id}>{title}</h2>

	<!-- the heading again for the eye only, so it is not read out twice -->
	<p class="marker" aria-hidden="true"><span>{title}</span></p>

	{@render children()}
</section>

<style>
	.category {
		margin: 9.6rem 0 0 0;

		@media (min-width: 64em) {
			margin-top: 14.4rem;
		}
	}

	h2 {
		margin: 0 0 3.2rem 0;
		font: 400 clamp(3.6rem, 2.4rem + 2vw, 5.6rem) / 1.05 var(--sk-font-family-heading);
		color: var(--sk-fg-1);
		text-wrap: balance;
		scroll-margin-top: var(--anchor-offset);
	}

	/* nothing where the browser cannot tie an animation to scrolling, since it would otherwise sit
	   there over the heading it repeats */
	.marker {
		display: none;
	}

	@supports (animation-timeline: view()) {
		/* so the marker, which is beside the heading and not in it, can go by where the heading is */
		.category {
			timeline-scope: --heading;
		}

		/* through the part of the window under the nav */
		h2 {
			view-timeline: --heading block;
			view-timeline-inset: calc(var(--anchor-offset) - 3.2rem) 0;
		}

		/* held at the top of the window while its section goes by under it, and carried off by the
		   end of the section as that reaches it. takes no room in the page, so nothing moves to
		   make way for it */
		.marker {
			position: sticky;
			top: calc(var(--anchor-offset) - 1.6rem);
			z-index: 3;
			display: block;
			height: 0;
			margin: 0;
			pointer-events: none;

			/* there as the heading goes off the top, by how far it has gone rather than over any
			   time, so it is never there with the heading it repeats */
			animation: marker linear both;
			animation-timeline: --heading;
			animation-range: exit 0% exit 100%;

			span {
				display: inline-block;
				padding: 0.5rem 1.2rem;
				font: var(--sk-font-ui-small);
				color: var(--sk-fg-1);
				background: var(--sk-bg-2);
				border: 1px solid var(--sk-border);
				border-radius: 10rem;
			}
		}
	}

	@keyframes marker {
		from {
			opacity: 0;
			translate: 0 -0.8rem;
		}

		to {
			opacity: 1;
			translate: 0;
		}
	}

	/* fades without moving where motion is unwanted */
	@media (prefers-reduced-motion: reduce) {
		.marker {
			translate: none !important;
		}
	}
</style>
