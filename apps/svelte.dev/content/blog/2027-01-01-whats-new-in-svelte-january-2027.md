---
title: "What's new in Svelte: January 2027"
description: '$state.deep, TypeScript 7 support and a new adapter-cloudflare'
author: Dani Sandoval
authorURL: https://dreamindani.com
---

Happy New Year, y'all! TypeScript 7 support landed across SvelteKit, `svelte-check`, the VS Code extension and `@sveltejs/package`. December was also about cleaning house: Svelte 5.62 deprecates a bunch of legacy syntax (actions, `class:` directives and legacy mode, to name a few), and the CLI got new migrations to help you move your project forward:

```sh
npx sv migrate typescript-7
npx sv migrate class
npx sv migrate const
```

Library authors, take note: `sv add` now lets you pick community add-ons from a searchable list, so it's a great time to [create an add-on](https://svelte.dev/docs/cli/community) for your library.

Lots to showcase too... so let's dive in!

## What's new in Svelte

- `bind:this` now works in custom renderers and gives you the renderer's element node (**5.60.0**, [Docs](https://svelte.dev/docs/svelte/custom-renderers), [#19467](https://github.com/sveltejs/svelte/pull/19467))
- `$state.eager(...)` can be used in effect teardown functions to read the latest value instead of the value from the previous run (**5.61.0**, [Docs](https://svelte.dev/docs/svelte/$effect#Understanding-lifecycle), [#19500](https://github.com/sveltejs/svelte/pull/19500))
- The new `onAnimationFrame` lifecycle function calls your callback on every animation frame until the enclosing effect re-runs or is destroyed (**5.62.0**, [Docs](https://svelte.dev/docs/svelte/svelte#onAnimationFrame), [#14594](https://github.com/sveltejs/svelte/pull/14594))
- `$state` and `$derived` can now be used in computed class fields (**5.62.0**, [#19817](https://github.com/sveltejs/svelte/pull/19817))
- `$state.deep` and `$derived.deep` let you explicitly opt in to deeply reactive state. `$state.deep` can be used anywhere an expression is allowed, like returning a reactive proxy from a function (**5.63.0**, [Docs](https://svelte.dev/docs/svelte/$state#$state.deep), [#19750](https://github.com/sveltejs/svelte/pull/19750))
- A new a11y warning flags `<audio>` and `<video>` elements that autoplay without being muted (**5.63.0**, [Docs](https://svelte.dev/docs/svelte/compiler-warnings#a11y_autoplay), [#19871](https://github.com/sveltejs/svelte/pull/19871))
- `$derived.deep.by` is the deeply reactive counterpart to `$derived.by` (**5.64.0**, [Docs](https://svelte.dev/docs/svelte/$derived#$derived.deep), [#19947](https://github.com/sveltejs/svelte/pull/19947))
- **Deprecations (5.60.1 - 5.62.0)** - deprecated syntax now warns in both legacy and runes mode ([#19713](https://github.com/sveltejs/svelte/pull/19713))
  - Legacy mode is deprecated ([#19712](https://github.com/sveltejs/svelte/pull/19712))
  - Actions (`use:`) are deprecated in favor of attachments (`{@attach ...}`) ([Docs](https://svelte.dev/docs/svelte/use), [#19743](https://github.com/sveltejs/svelte/pull/19743))
  - `class:` directives are deprecated in favor of the `class` attribute ([Docs](https://svelte.dev/docs/svelte/class), [#19714](https://github.com/sveltejs/svelte/pull/19714))
  - `{@const ...}` tags are deprecated in favor of declaration tags (`{const x = $derived(y)}`) ([Docs](https://svelte.dev/docs/svelte/declaration-tags), [#19580](https://github.com/sveltejs/svelte/pull/19580))
  - `{@debug ...}` is deprecated in favor of `$inspect(...)` ([Docs](https://svelte.dev/docs/svelte/@debug), [#19524](https://github.com/sveltejs/svelte/pull/19524))
  - `{#await ...}` blocks are deprecated when `experimental.async` is enabled ([Docs](https://svelte.dev/docs/svelte/await), [#19710](https://github.com/sveltejs/svelte/pull/19710))
  - `compatibility.componentApi`, `SvelteComponent` and legacy component construction are deprecated ([#19716](https://github.com/sveltejs/svelte/pull/19716))
  - `EventDispatcher`, `hydrate`'s `events` option and `on:` properties in `svelte/elements` are marked as deprecated ([#19717](https://github.com/sveltejs/svelte/pull/19717))
  - The unused `filename` option of `parse` and explicit requests for the legacy AST are deprecated ([#19718](https://github.com/sveltejs/svelte/pull/19718))

For all the bug fixes and performance improvements that went into these releases, check out the Svelte [CHANGELOG](https://github.com/sveltejs/svelte/blob/main/packages/svelte/CHANGELOG.md).

## What's new in SvelteKit

- SvelteKit now supports TypeScript 7.1+ and `tsrs` for generating types and validating `tsconfig.json` (**3.5.0**, [#17728](https://github.com/sveltejs/kit/pull/17728))
- Netlify: the new `nodeVersion` option lets you pick the Node.js runtime version for your functions (**adapter-netlify@7.1.0**, [Docs](https://svelte.dev/docs/kit/adapter-netlify#Options-nodeVersion), [#17272](https://github.com/sveltejs/kit/pull/17272))
- Cloudflare: `vite preview` now runs in workerd using the Cloudflare Vite plugin (**adapter-cloudflare@9.1.0**, [Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Runtime-APIs-Testing-locally), [#17521](https://github.com/sveltejs/kit/pull/17521))
- Adapters can use the new `builder.root` (the Vite `root`) to resolve their output (**3.6.0**, [#17996](https://github.com/sveltejs/kit/pull/17996))
- `enhance` from `$app/forms` can now be used as an attachment: `<form method="POST" {@attach enhance()}>` (**3.7.0**, [Docs](https://svelte.dev/docs/kit/form-actions#Progressive-enhancement-enhance), [#18090](https://github.com/sveltejs/kit/pull/18090))
- Cloudflare: the new `inspectorPort` option is forwarded to Cloudflare's Vite plugin (**adapter-cloudflare@10.1.0**, [Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Options-inspectorPort), [#18103](https://github.com/sveltejs/kit/pull/18103))
- Bun: executables now embed precompressed assets when `precompress` is set, and `buildOptions` accepts any `Bun.build` option the adapter doesn't reserve, like `dropLabels` and `legalComments` (**adapter-bun@1.1.0**, [Docs](https://svelte.dev/docs/kit/adapter-bun#Options-buildOptions), [#18137](https://github.com/sveltejs/kit/pull/18137), [#18201](https://github.com/sveltejs/kit/pull/18201))
- **Cloudflare Breaking Changes (adapter-cloudflare@10.0.0, adapter-auto@10.0.0)**
  - Cloudflare Workers deployments are now configured with `cloudflare.config.ts` instead of a Wrangler configuration file, and the `config` option has been removed ([Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Migrating-from-Wrangler), [#17707](https://github.com/sveltejs/kit/pull/17707))
  - The `platformProxy` option has been replaced by `persistState` and `remoteBindings` ([Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Options), [#17707](https://github.com/sveltejs/kit/pull/17707))
  - Both adapters now require `@sveltejs/kit` 3.4.0 or later ([#17899](https://github.com/sveltejs/kit/pull/17899))
- **Packaging Breaking Changes (package@4.0.0)**
  - `svelte-package` now requires Node.js `^24.22.0 || >=26.9.0`, Svelte 5+ and TypeScript 7.1+, outputs runtime files to `dist/src` and declarations to `dist/types`, and no longer runs preprocessors or reads SvelteKit's `files.lib` and `alias` options ([Docs](https://svelte.dev/docs/kit/packaging#Migrating-from-version-3-to-4), [#18093](https://github.com/sveltejs/kit/pull/18093))

Looking for more details on the many bug fixes and performance optimizations from this month? Check out the SvelteKit / Adapter [CHANGELOGs](https://github.com/sveltejs/kit/tree/main/packages).

## What's new in the Svelte CLI & Language Tools

- The `sv add` prompt now lets you pick community add-ons from a searchable list (**sv@1.8.0**, [#1503](https://github.com/sveltejs/cli/pull/1503))
- Add-on authors get `pm.allowBuilds` and `pm.version` in `sv-utils` (replacing the `pnpm` namespace), and `json` transforms now allow comments (**sv-utils@1.2.0**, **sv-utils@1.3.0**, [#1488](https://github.com/sveltejs/cli/pull/1488), [#1381](https://github.com/sveltejs/cli/pull/1381))
- `sv migrate const` turns `{@const x = y}` into `{const x = $derived(y)}` (**sv@1.9.0**, [Docs](https://svelte.dev/docs/cli/sv-migrate#Task-based-migrations-const), [#1528](https://github.com/sveltejs/cli/pull/1528))
- `sv migrate class` replaces `class:` directives with a single `class` attribute (**sv@1.12.0**, [Docs](https://svelte.dev/docs/cli/sv-migrate#Task-based-migrations-class), [#1575](https://github.com/sveltejs/cli/pull/1575))
- `sv migrate typescript-7` adds the explicit annotations TypeScript 7 needs to your SvelteKit `.ts`/`.js` files (**sv@1.11.0**, [Docs](https://svelte.dev/docs/cli/sv-migrate#Task-based-migrations-typescript-7), [#1532](https://github.com/sveltejs/cli/pull/1532))
- `sv migrate package-4` upgrades a library from `@sveltejs/package` 3 to 4 (**sv@1.13.0**, [Docs](https://svelte.dev/docs/cli/sv-migrate#Task-based-migrations-package-4), [#1602](https://github.com/sveltejs/cli/pull/1602))
- The `sveltekit-adapter` add-on now uses `adapter-cloudflare` v10, and the `cfTarget` option has been removed (**sv@1.10.0**, [#1533](https://github.com/sveltejs/cli/pull/1533))
- `svelte-check` has experimental TypeScript 7.1 support, and picks up `tsrs` automatically when there's no TypeScript 5 or 6 in your project (**svelte-check@4.8.0**, [#3219](https://github.com/sveltejs/language-tools/pull/3219), [#3214](https://github.com/sveltejs/language-tools/pull/3214))
- The Svelte VS Code extension adds experimental TypeScript 7.1 support and understands SvelteKit's `QUERY` handler in `+server` files (**extensions@110.4.0**, [#3239](https://github.com/sveltejs/language-tools/pull/3239))
- breaking: `svelte` is now a peer dependency of `svelte-language-server` (**svelte-language-server@0.19.0**, [#3234](https://github.com/sveltejs/language-tools/pull/3234))
- The new `compiler` option in `vite-plugin-svelte` lets you use a different module in place of `svelte/compiler`, such as [a compiler written in Rust](https://baseballyama.github.io/rsvelte/guide#compiler) (**vite-plugin-svelte@7.4.0**, [#1476](https://github.com/sveltejs/vite-plugin-svelte/pull/1476))

All the CLI and Language Tools updates can be found in the [Svelte CLI](https://github.com/sveltejs/cli/releases), [language-tools](https://github.com/sveltejs/language-tools/releases) and [vite-plugin-svelte](https://github.com/sveltejs/vite-plugin-svelte/releases) releases.

---

## Community Showcase

### Apps & Sites built with Svelte

_Games, Music and Entertainment_

- [The Game Dev Atlas](https://www.spritefusion.com/game-dev-atlas) is an interactive, 16th-century style atlas of game dev techniques with examples and references
- [Planet-0 Drive](https://planet0drive.vercel.app/) is a low-poly driving game with procedural checkpoint races, leaderboards and hourly quests
- [Plectrify](https://plectrify.com) is a virtual guitar pedalboard and VST3 host for Windows, macOS and Linux
- [SirenMix](https://sirenmix.com/) is a set of in-browser audio tools for DJs that change tempo and key independently, without uploading your audio

_Science and History_

- [Orion's Belt](https://orions-belt.vercel.app/) is a scroll-driven 3D story about the three stars of Orion's Belt and their companions
- [Étymobio](https://etymobio.forge.apps.education.fr), [Insectes](https://insectes.forge.apps.education.fr) and [Fleurs](https://fleurs.forge.apps.education.fr) bring the roots of biology words and the natural history plates of Merian and Redouté to the web, written in Python with [Svelthon](https://github.com/svelthon/svelthon) (in French)
- [The Browser Iceberg](https://browsers.gamrevinu.com/) lays out 100 web browsers as an iceberg, and each one opens full screen the way it looked in its year

_Productivity and Everything Else_

- [Tiles](https://klementine.net/tiles) is a desktop app for documents, sheets and boards that you and your AI agents edit live over MCP
- [Phials](https://phials.phoundry.app/) combines file management, knowledge work and productivity tools in one desktop app
- [Ultra Explorer](https://ultra-explorer.app/) is a file manager for local and cloud storage that runs on the desktop (via Tauri) or in the browser
- [Slow Reader](https://slowreader.app/) is a local-first reader for Bluesky, Mastodon, RSS and Telegram feeds that coaches you away from doomscrolling
- [Webdesq Office](https://webdesq.net/) is an open source, privacy friendly office suite that runs entirely in your browser
- [Sling](https://slingfiles.vercel.app) sends photos, videos and files between your phone and laptop by scanning a QR code
- [hui](https://p-arndt.github.io/hui/) is an open source desktop SSH client with tabs, split panes and a remote file editor, built with Wails
- [Strata](https://frstudios.co.ke/applications/strata) is a visual architecture studio that maps your Drizzle schemas and Cloudflare resources on an interactive canvas
- [Pocket Print for Xiaomi](https://khromov.github.io/mi-photo-printer-studio-web/) prints pictures on the Xiaomi 1S Zink printer straight from your browser using Web Serial

### Learning Resources

_Svelte Summit 2026_

The last few talks from November's Svelte Summit are up:

- [AI round table](https://www.youtube.com/watch?v=9WK07E17_3o) by Svelte Society
- [What if your SvelteKit app didn't depend on SvelteKit?](https://www.youtube.com/watch?v=7e1izDDR2Ts) by Nils Röhrig
- [Your Agent Doesn't Know Your Components](https://www.youtube.com/watch?v=_eT6yFAR2ns) by Jeppe Reinhold

_This Week in Svelte_

- [Ep. 161](https://www.youtube.com/watch?v=VtqcNvDvuOw) - Changelog, mdsvex 1.0

_To Read_

- [Making a Fantasy Map Like a 16th-Century Atlas](https://www.spritefusion.com/blog/making-a-fantasy-map-like-a-16th-century-atlas) by Hugo Duprez
- [SvelteKit OG images from one template](https://jamframe.com/blog/sveltekit-og-images/) by JamFrame
- [Web Frameworks 2026: Year in Review](https://wasp.sh/blog/2026/12/11/web-frameworks-2026-year-in-review) by Vince Canger (Wasp)

### Libraries, Tools & Components

_UI Components and Design Systems_

- [human-kit/ui](https://ui.human-kit.com) is out of beta with 40+ headless, accessible components, including a virtualized data grid and headless charts
- [Sveltier](https://sveltier.com) provides 60+ accessible, zero-dependency components with docs shipped inside the package for coding agents
- [tailuxkit](https://tailuxkit.com) provides CSS-first components, page blocks and design kits for Svelte and Tailwind via the shadcn-svelte registry
- [Neoplasticism Svelte](https://neoplasticism-svelte.flenze.com) is a bold, heavy-bordered UI library based on shadcn-svelte
- [threeui-svelte](https://threeui-svelte.vercel.app) ports the open source part of the ThreeUI component library
- [@crqch/liquid-glass-svelte](https://glass.crqch.dev) ports the Liquid Glass UI, with WebGL2 refraction, spring physics and CSS fallbacks
- [svelte-liquid-glass](https://svelte-liquid-glass.erayackgoz.workers.dev/) is a zero-dependency Liquid Glass attachment
- [Svelte Sortable List v3](https://svelte-sortable-list.netlify.app) (last featured in September 2025) adds drag and drop between multiple lists

_Animation, Interaction and Sound_

- [Awesome Reveal for Svelte](https://awesome-reveal.dev/blog/svelte-1-0/) fades, slides and staggers elements into view, hidden in the server HTML so nothing flashes before hydration
- [Glowing Ice](https://glowing-ice.github.io/) provides rule-driven page transitions for SvelteKit apps
- [Frame-Portal](https://frame-portal.js.org) lets you drag and drop Svelte components between iframes
- [flappy-board](https://galtzo-floss.github.io/flappy-board/) renders split-flap boards, including as animated SVGs for READMEs
- [cuelume-svelte](https://github.com/andriytyurnikov/cuelume-svelte) wraps the Cuelume UI sound palette for Svelte apps
- [vlist](https://vlist.io) is a zero-dependency virtual list with plugins for sortable lists, carousels, grids and tables

_Charts, Sheets and Canvases_

- [FlareCharts 1.0](https://faintshadow.gitlab.io/flarecharts) (last featured in July 2026) goes from 7 charts to 33, each rendering to SVG or canvas
- [svelte-sheet](https://docs.klementine.net/svelte-sheet/demo/) is a small spreadsheet component with formulas, undo and file import
- [svelte-draw](https://docs.klementine.net/svelte-draw/) is an infinite canvas where every shape and tool is a plugin

_Data, State and i18n_

- [sveltekit-i18n 3.6](https://sveltekit-i18n.github.io) has been rewritten for Svelte 5 with typed keys, pluggable message formats and build-time or runtime loading
- [@svelte-drama/swr](https://svelte-drama.dev/docs/getting-started) implements stale-while-revalidate data fetching on top of async Svelte, with an IndexedDB cache shared across tabs
- [payload-live-preview 3.0](https://www.npmjs.com/package/payload-live-preview) shows editors' changes from Payload CMS on the real SvelteKit page as they work
- [web3state-svelte](https://github.com/MagosCryptos/web3state-svelte) provides live chain state and transactions for Svelte

_Custom Renderers and Email_

- [opentui-svelte](https://github.com/paoloricciuti/opentui-svelte) uses the new custom renderer API to build terminal UIs with opentui
- [svarness](https://svarness.com/) is an open source, extensible AI coding agent for the terminal, built on opentui-svelte
- [svelte-audio-renderer](https://yuki0418.github.io/svelte-audio-renderer/) lets you use the Web Audio API with element syntax
- [Mailemon](https://mailemon.senly.dev/docs/) builds HTML emails with Svelte components and plain CSS, with a live preview of how Gmail and Outlook render them

That's it for this month! Let us know if we missed anything on [Reddit](https://www.reddit.com/r/sveltejs/) or [Discord](https://discord.gg/svelte).

Until next time 👋🏼!
