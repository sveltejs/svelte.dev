---
title: createContext
---

The context API provides a mechanism for components to 'talk' to each other without passing around data and functions as props, or dispatching lots of events. It's an advanced feature, but a useful one. In this exercise, we're going to recreate [Schotter](https://collections.vam.ac.uk/item/O221321/schotter-print-nees-georg/) by George Nees — one of the pioneers of generative art — using the context API.

Inside `Canvas.svelte`, there's an `addItem` function that adds an item to the canvas. We can make it available to components inside `<Canvas>`, like `<Square>`, with `createContext`.

First, create a context module that exports a typed getter and setter:

```ts
/// file: context.ts
import { createContext } from 'svelte';

interface CanvasContext {
	addItem(fn: (ctx: CanvasRenderingContext2D) => void): void;
}

export const [getCanvas, setCanvas] = createContext<CanvasContext>();
```

Then the parent component sets the context during initialization:

```js
/// file: Canvas.svelte
+++import { setCanvas } from './context';+++
import { SvelteSet } from 'svelte/reactivity';

let { width = 100, height = 100, children } = $props();

let canvas;
let items = new SvelteSet();

+++setCanvas({ addItem });+++

function addItem(fn) {
	$effect(() => {
		items.add(fn);
		return () => items.delete(fn);
	});
}
```

Inside child components, we can now get the context with the matching getter:

```js
/// file: Square.svelte
+++import { getCanvas } from './context';+++

let { x, y, size, rotate } = $props();

+++getCanvas().addItem(draw);+++
```

So far, so... boring. Let's add some randomness to the grid:

```svelte
/// file: App.svelte
<div class="container">
	<Canvas width={800} height={1200}>
		{#each Array(12) as _, c}
			{#each Array(22) as _, r}
				<Square
					x={180 + c * 40+++ + jitter(r * 2)+++}
					y={180 + r * 40+++ + jitter(r * 2)+++}
					size={40}
					+++rotate={jitter(r * 0.05)}+++
				/>
			{/each}
		{/each}
	</Canvas>
</div>
```

Call the getter and setter during component initialization so the context is available to descendants. Since they are created once in `context.ts`, they share the same context without needing a separate key.

> [!NOTE] Context values can include reactive state. Define a matching context in `context.ts` and pass the state object to its setter; descendants can read the same reactive object through the context getter.
