---
title: Svelte <3 TypeScript, again
description: You can finally enjoy the Go rewrite
author: Simon Holthausen
authorURL: https://bsky.app/profile/dummdidumm.bsky.social
---

`svelte-check` and the VS Code extension now support TypeScript 7, the Go rewrite of the language that powers the web. For you this means faster type checking of your applications.

To update your app:

```bash
npx sv migrate typescript-7
```

This will update your dependencies ...

```json
{
    "devDependencies": {
        "@sveltejs/kit": +++"^3.5"+++,
+++        "@sveltejs/ts-content-mapper": "^0.2",+++
        "svelte": "^5.60",
        "svelte-check": +++"^4.8"+++,
        "typescript": ---"^6.0"---+++"^7.1"+++
    }
}
```

... and set up the content mapper in your `tsconfig.json`:

```json
{
    "compilerOptions": {
        // ...
    },
+++    "contentMappers": [
            {
                "package": "@sveltejs/ts-content-mapper",
                "include": ["./src/**/*"]
            }
        ]+++
    }
```

(The `include: [...]` part is necessary so that the content mapper does not trigger for `.svelte` files inside your `node_modules`.)

It will also annotate SvelteKit's routing files ([more on that later](#Tradeoffs)).

If you fancy a Rust port of TypeScript for even more speed - we also support running `svelte-check` through `tsrs`, which you can install instead of `typescript`.

If you're using VS Code, update the Svelte extension and install Microsoft's [TypeScript 7 extension](https://marketplace.visualstudio.com/items?itemName=TypeScriptTeam.native-preview). Then add the following to your `.vscode/settings.json` to opt in and use your project's TypeScript 7.1 installation:

```json
{
    "js/ts.experimental.useTsgo": true,
    "js/ts.tsdk.path": "./node_modules/typescript"
}
```

## A bit of history

Almost exactly six and a half years ago, Orta Therox wrote the [original blog post](svelte-and-typescript) that announced TypeScript support for Svelte. A lot has changed since then, but our dedication to support TypeScript has only grown - since Svelte 5 you can even use type-only syntax within Svelte components everywhere, without a preprocessor!

This all went pretty smoothly, until the TypeScript team announced their Go rewrite, promising much faster type checking. We were excited, but also a bit anxious, since support of integrating with other languages such as `.svelte` files was likely not on their list of top priorities. And sure enough, TypeScript 7.0 was released without a way to hook into TypeScript's type checking process. Frameworks like Svelte had to watch the release party from the sidelines.

Luckily, for version 7.1 the TypeScript team started collaborating with framework authors across the ecosystem to close that gap. They did not just recreate the API we've come to love/hate though - instead they asked, now that we start from scratch, what does an ideal integration look like? What can we do differently to take away much of the friction and plumbing required to integrate a language like `.svelte`? The answer is content mappers: a way to tell TypeScript about our file format, and hand them back a virtual TypeScript representation of our code along with position and feature mappings.

## How it works

To give an example, this is what you see:

```svelte
<script lang="ts">
    let count = $state(0);
</script>

<button onclick={() => count++}>{count}</button>
```

And this is what TypeScript sees:

```ts
///<reference types="svelte" />
function $$render() {
    let count = $state(0);
    async () => {
        {
            svelteHTML.createElement('button', { onclick: () => count++ });
            count;
        }
    };
    return {
        props: {} as Record<string, never>,
        exports: {},
        bindings: __sveltets_$$bindings(''),
        slots: {},
        events: {}
    };
}
const Counter: import('svelte').Component<Record<string, never>, {}, ''> =
    __sveltets_2_fn_component($$render());
export default Counter;
```

...along with the span mappings that tie positions in this generated code back to the original `.svelte` file (shortened slightly for readability):

```ts
// Each tuple is:
// [virtualStart, virtualLength, originalStart, originalLength, kind, features]
// - kind:     0 = Verbatim (1:1 copy of user code), 1 = Atom (generated/transformed span)
// - features: bitmask of enabled editor features
//             1046527 = all features except Formatting (handled by Svelte/Prettier)
//             8       = Definition only
[
    // ...
    // Maps the <script> body verbatim so diagnostics, hover, completions, etc. work directly
    [53, 28, 18, 28, 0, 1046527], // "\n    let count = $state(0);\n"
    // ...
    // Maps template elements, attributes, and expressions inside svelteHTML.createElement(...)
    [147, 6, 58, 6, 0, 1046527], // "button"
    [158, 7, 65, 7, 0, 1046527], // "onclick"
    [167, 13, 74, 13, 0, 1046527], // "() => count++"
    [197, 5, 90, 5, 0, 1046527], // "count"
    // ...
    // Maps the generated component declaration to the start of the file for Go to Definition only,
    // without leaking hover/rename/completions for internal wrapper code
    [392, 7, 0, 0, 1, 8] // "const Counter" -> file start
];
```

Equipped with this information TypeScript knows which diagnostics in the generated code map to which original positions. 90% of your Svelte code can be handled like this without any further adjustments, which means you could often get away with just running `tsc --noEmit --runExternalCode` (the latter flag is necessary to execute content mappers). `svelte-check` is still necessary to massage the remaining 10%, for example providing a better error message for incorrect `bind:` directives, and for additionally providing the warnings of the Svelte compiler itself.

Our VS Code extension also makes use of content mappers - here, we additionally benefit from _feature mapping_: The span maps we create along with the generated code not only provide TypeScript with positional information, they also tell it which features should be active for which parts of the code. That means we can for example disable hover info for internal helper methods while still surfacing diagnostic errors at these positions.

## Tradeoffs

There is one caveat to the new approach: We will no longer be able to provide SvelteKit's [zero types feature](zero-config-type-safety) within `.ts` and `.js` files, as the TypeScript team deliberately does not allow transforming the contents of these file formats in a way that works across CI and editor. Run `sv migrate typescript-7` to annotate your `+page`, `+layout`, hook files, and so on (`.svelte` files will stay untouched, we continue to provide the feature for them).

While this is certainly not ideal, we think giving up on zero types for faster type checking is a good tradeoff for two reasons: First, we are already moving SvelteKit past loaders - [remote functions](/docs/kit/remote-functions) are the future. We will also reassess hooks to provide helper methods to create them in an ergonomic, type-safe way. This combined makes typing SvelteKit's `.ts/.js` files largely obsolete. And second, agents increasingly write more parts of our code - and they like things more explicit, so for them this will be a welcome change.

We also took the opportunity to align further with `tsc`, which means slightly different behavior in edge cases. In case you use project references, you may now need to build your referenced project's type definitions first.

## Closing thoughts

Content mappers give Svelte a much cleaner integration with TypeScript - and give you noticeably faster type checking in both your editor and CI. A huge thank you to the TypeScript team for their close collaboration with the framework authors. If you hit any edge cases along the way, please [open an issue](https://github.com/sveltejs/language-tools/issues) on GitHub.

Here's to a faster future.
