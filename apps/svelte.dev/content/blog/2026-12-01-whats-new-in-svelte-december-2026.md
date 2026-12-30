---
title: "What's new in Svelte: December and November 2026"
description: 'Custom renderers, Svelte DevTools, adapter-bun and a Svelte Summit recap'
author: Dani Sandoval
authorURL: https://dreamindani.com
---

I was busy and totally forgot to write November's newsletter! But don't you worry... This month's post will cover two months' worth of updates 😎 The biggest news came out of Svelte Summit in Ljubljana, where the community celebrated Svelte's 10th birthday. Rich wrote up the highlights in [Celebrating ten years of Svelte](https://svelte.dev/blog/ten-years-of-svelte) - check it out for a cruise through custom renderers, async Svelte, the new DevTools, `rsvelte`, Storybook and mdsvex 1.0.

Below you'll find everything that shipped since SvelteKit 3: an experimental custom renderer API, a new Bun adapter, a big Cloudflare adapter update and Svelte DevTools as an official `sv` add-on.

There's two months worth of community showcase too... so let's get to it!

## What's new in Svelte

- Dev-time component metadata now includes snippet names and the component instance an element was rendered in, so Svelte devtools can track them (**5.58.0**, [#19283](https://github.com/sveltejs/svelte/pull/19283), [#19286](https://github.com/sveltejs/svelte/pull/19286))
- Async mode got a big reliability upgrade: each pending batch now keeps its own view of reactive values, fixing a long list of bugs with stale values, infinite loops and lost updates when multiple async updates are in flight. As part of this, `getAbortSignal()` must now be called before any `await` (**breaking** in experimental async mode) (**5.58.1**, [Docs](https://svelte.dev/docs/svelte/svelte#getAbortSignal), [#19030](https://github.com/sveltejs/svelte/pull/19030))
- The custom renderer API is now available behind an `experimental` flag. You can use it to render Svelte components to native apps, terminal UIs, PDFs and more (**5.59.0**, [Docs](https://svelte.dev/docs/svelte/custom-renderers), [#18042](https://github.com/sveltejs/svelte/pull/18042))

For all the bug fixes and performance improvements that went into these releases, check out the Svelte [CHANGELOG](https://github.com/sveltejs/svelte/blob/main/packages/svelte/CHANGELOG.md).

## What's new in SvelteKit

- `@sveltejs/adapter-bun` is a new official adapter that builds your app into a standalone Bun server, with static file serving and single-executable support (**adapter-bun@1.0.0**, [Docs](https://svelte.dev/docs/kit/adapter-bun), [#16695](https://github.com/sveltejs/kit/pull/16695))
- CSP now supports the `report-sha256`, `report-sha384` and `report-sha512` hash-reporting keywords (**3.1.0**, [Docs](https://svelte.dev/docs/kit/@sveltejs-kit-vite#csp), [#17398](https://github.com/sveltejs/kit/pull/17398))
- Server tracing now emits a `sveltekit.endpoint` span for `+server` handlers, and remote function spans include a `sveltekit.remote.call.file` attribute (**3.1.0**, **3.4.0**, [Docs](https://svelte.dev/docs/kit/observability), [#17325](https://github.com/sveltejs/kit/pull/17325), [#17760](https://github.com/sveltejs/kit/pull/17760))
- Remote function invocations in the dev server logs are now clickable links to their source (**3.2.0**, [#17547](https://github.com/sveltejs/kit/pull/17547))
- SvelteKit now supports the Vite DevTools dock during development (**3.3.0**, [Docs](https://svelte.dev/docs/cli/devtools), [#17787](https://github.com/sveltejs/kit/pull/17787))
- Adapters that ship their own preview implementation can disable SvelteKit's Node preview server with `vite.customPreview: true` (**3.4.0**, [Docs](https://svelte.dev/docs/kit/writing-adapters), [#17750](https://github.com/sveltejs/kit/pull/17750))
- `@sveltejs/adapter-server` provides the building blocks shared by adapters that generate a standalone server (**adapter-server@0.1.0**, [#17308](https://github.com/sveltejs/kit/pull/17308))
- Cloudflare: unbundled deployments are now supported (**adapter-cloudflare@9.0.0**, [#17520](https://github.com/sveltejs/kit/pull/17520))
- **Cloudflare Breaking Changes (adapter-cloudflare@9.0.0, adapter-auto@9.0.0)**
  - Cloudflare Pages support has been removed, and `adapter-auto` now builds for Cloudflare Workers instead ([Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Migrating-from-Cloudflare-Pages), [#17479](https://github.com/sveltejs/kit/pull/17479))
  - The new `worker` option controls whether a Worker is built, the Wrangler `main` setting is set automatically and the `fallback` option has been removed in favor of Wrangler's `assets.not_found_handling` ([Docs](https://svelte.dev/docs/kit/adapter-cloudflare#Options-worker), [#17520](https://github.com/sveltejs/kit/pull/17520))
  - `paths.assets` is now rejected, since it can't be served when previewing in workerd ([#17751](https://github.com/sveltejs/kit/pull/17751))

Looking for more details on the many bug fixes and performance optimizations from the last two months? Check out the SvelteKit / Adapter [CHANGELOGs](https://github.com/sveltejs/kit/tree/main/packages).

## What's new in the Svelte CLI, DevTools and AI tools

- Add-on authors can now declare typed options with `defineAddonOptions<Values>()`, and the options of official add-ons are typed too (**sv@1.1.0**, [Docs](https://svelte.dev/docs/cli/sv#defineAddonOptions), [#1335](https://github.com/sveltejs/cli/pull/1335))
- The `playwright` add-on has a new `demo` option, so the `/demo/playwright` page is only created when you ask for it (**sv@1.1.0**, [Docs](https://svelte.dev/docs/cli/playwright#Options-demo), [#1360](https://github.com/sveltejs/cli/pull/1360))
- The `sveltekit-adapter` add-on can now set up `adapter-bun` (**sv@1.2.0**, [Docs](https://svelte.dev/docs/kit/adapter-bun), [#1414](https://github.com/sveltejs/cli/pull/1414))
- Pi is now supported by the `ai-tools` add-on, using the new `@sveltejs/pi` package (**sv@1.3.0**, **pi@0.1.0**, [Docs](https://svelte.dev/docs/ai/pi-plugin), [cli#1446](https://github.com/sveltejs/cli/pull/1446), [ai-tools#286](https://github.com/sveltejs/ai-tools/pull/286))
- The `ai-tools` add-on now asks about opt-in skills like `svelte-mcp-feedback` and asks about `AGENTS.md` as a separate question (**sv@1.3.0**, **sv@1.4.0**, [Docs](https://svelte.dev/docs/cli/ai-tools#Options-optInSkills), [#1448](https://github.com/sveltejs/cli/pull/1448), [#1454](https://github.com/sveltejs/cli/pull/1454))
- Multiselect prompts and the `sv migrate` list are now searchable (**sv@1.5.0**, **sv@1.6.0**, [#1477](https://github.com/sveltejs/cli/pull/1477), [#1490](https://github.com/sveltejs/cli/pull/1490))
- `sv create` and `sv add` accept `--package-manager <pm>`, which you can combine with `--no-install` to skip installing (**sv@1.6.0**, [Docs](https://svelte.dev/docs/cli/sv-create#Options-package-manager-package-manager), [#1480](https://github.com/sveltejs/cli/pull/1480))
- The `mdsvex` add-on now installs mdsvex 1.0 (**sv@1.6.0**, **sv@1.7.0**, [Docs](https://svelte.dev/docs/cli/mdsvex), [#1472](https://github.com/sveltejs/cli/pull/1472), [#1496](https://github.com/sveltejs/cli/pull/1496))
- DevTools is now an official add-on. Run `sv add devtools` to get Vite DevTools with Svelte's component, reactivity, routing and performance panels (**sv@1.7.0**, [Docs](https://svelte.dev/docs/cli/devtools), [#1471](https://github.com/sveltejs/cli/pull/1471))
- Svelte DevTools moved into the Svelte org and is now published as `@sveltejs/vite-devtools-svelte` (**vite-devtools-svelte@0.8.0**, [#155](https://github.com/sveltejs/vite-devtools-svelte/pull/155))
- The Svelte Inspector now lives in the Vite DevTools dock. Hold `alt-x` and click an element to open its source (**vite-devtools-svelte@0.10.0**, [#168](https://github.com/sveltejs/vite-devtools-svelte/pull/168))
- The DevTools MCP server can be registered once with `npx @sveltejs/vite-devtools-svelte mcp` and finds your project's running dev server by itself (**vite-devtools-svelte@0.10.0**, [#224](https://github.com/sveltejs/vite-devtools-svelte/pull/224))
- A new Add panel in the Vite DevTools dock installs official `sv` add-ons in one click, plus community add-ons from npm (experimental) (**vite-devtools-svelte@0.11.0**, [#231](https://github.com/sveltejs/vite-devtools-svelte/pull/231))
- The `inspector` option in `vite-plugin-svelte` is deprecated in favor of `@sveltejs/vite-devtools-svelte`, which includes the Svelte Inspector (**vite-plugin-svelte@7.3.2**, [#1438](https://github.com/sveltejs/vite-plugin-svelte/pull/1438))
- The MCP autofixer can now suggest replacing `class:` directives with `clsx`-style `class` attributes and `$app/stores` with `$app/state` (**mcp@0.1.27**, **mcp@0.1.28**, [#269](https://github.com/sveltejs/ai-tools/pull/269), [#266](https://github.com/sveltejs/ai-tools/pull/266))

All the CLI, DevTools and AI tools updates can be found in the [Svelte CLI](https://github.com/sveltejs/cli/releases), [vite-devtools-svelte](https://github.com/sveltejs/vite-devtools-svelte/releases) and [ai-tools](https://github.com/sveltejs/ai-tools/releases) releases.

---

## Community Showcase

### Apps & Sites built with Svelte

_Music & Media_

- [mewsik](https://github.com/RemingtonWilcox/mewsik) is a music player for Windows, Mac and iPhone that plays your local library, 50,000+ live radio stations and has a WebGPU visualizer
- [Libras](https://libras-music.app/) is a music player for Navidrome
- [Drift](https://wblix.github.io/drift-releases/) is a desktop and Android media app built with Svelte and Tauri

_Productivity_

- [Strata](https://github.com/khromov/strata-gpuix-svelte) is a personal knowledge base desktop app with local, on-device AI search and chat, built on gpuix-svelte by Stanislav Khromov
- [Spisko](https://spisko.com) is a shopping list app that works in stores with zero signal, thanks to an offline write queue
- [Tomu](https://tomu.foo/en) lets you create encrypted, real-time shared lists without an account, and works offline
- [Just Six](https://justsix.app) is a time and productivity app with PocketBase offline sync
- [Publiz](https://publiz.app) is a social media scheduler for 10 platforms with an API and MCP server
- [Scanicle](https://scanicle.com) scans documents to PDF in the browser, all on-device

_Tools & Utilities_

- [Davish](https://davish.app) is a desktop app for managing Linux servers over plain SSH, with a macOS-style window manager
- [NiceDB](https://nicedb.app) is an open-source database client with a virtualized grid that scrolls over a million rows and four visual styles
- [NiceVault](https://maxib0n.github.io/NiceVault/) is an encrypted-volume app with a file manager, file viewers and a password manager
- [NeoHtop 1.3](https://abdenasser.github.io/neohtop/) is a system monitor that was recently rebuilt with shadcn-svelte without losing all 24 of its themes
- [pipescan](https://pipescan.shipit.dev) analyzes GitHub Actions pipelines for performance, reliability and usage, with live run views powered by `query.live`
- [Star History](https://starhistory.link) generates animated star history charts you can paste into a README, server-rendered with `svelte/server`
- [my-pi](https://my-pi.dev) is Scott Spence's Pi coding agent setup, with secret redaction, LSP, searchable context and team mode
- [Mailer](https://gitlab.com/lz-workshop/web/mailer/) is a tiny single-user app for sending email from your own domain via Cloudflare Email Sending

_Everything Else_

- [OpenGuessr](https://openguessr.com) is a geography guessing game with (reportedly) 1-2M monthly users that is now [source-available](https://github.com/therealPaulPlay/OpenGuessr)
- [Chronos](https://chronos.gander.computer/) is an interactive timeline of humanity you can drag or zoom through
- [stockchart](https://stockchart.dev/) tracks stocks, world markets and crypto alongside congressional and executive branch trade disclosures
- [status](https://status.me) lets you post an emoji and a few words for your people to react to, with iPhone and Android apps wrapping the SvelteKit site via Capacitor (you can read how and why it was built [here](https://feedmypixel.com/status#how-and-why-i-built-status-with-claude-on-sveltekit))
- [LYWSD02 Clock Sync](https://khromov.github.io/mi-LYWSD02-clock-sync-ui/) syncs the time on Xiaomi Bluetooth e-ink clocks straight from your browser using Web Bluetooth

### Learning Resources

_Svelte Summit 2026_

- [Unfinished Business](https://www.youtube.com/watch?v=v83Nh7EYJZg) by Rich Harris
- [Breaking the Boundary: Reactive Shared Memory in Svelte](https://www.youtube.com/watch?v=w4z3OckV_14) by Stephane Vanraes
- [Dreams of Streams](https://www.youtube.com/watch?v=Fs0KHK95Q0Y) by Elliott Johnson
- [Page, unbound: Tools for writing beyond text](https://www.youtube.com/watch?v=9WKZdcQfN1E) by pngwn
- [Fragment, a modern toolkit for creative coding](https://www.youtube.com/watch?v=s0CsUcuZM1s) by Raphaël Améaume
- [Svelte and oxc](https://www.youtube.com/watch?v=MBTuJVnOtM8) by Yuichiro Yamashita
- [Building an OS in the browser, the Svelte Way](https://www.youtube.com/watch?v=FTF2G4_J0Rw) by Carlos Ivanchuk
- [Computer, build me an App (v2026)](https://www.youtube.com/watch?v=_q9YnqXqtdY) by Paolo Ricciuti
- [Svelte without the DOM](https://www.youtube.com/watch?v=oV6orVOGL68) by Stanislav Khromov
- [One Document, Many Projections](https://www.youtube.com/watch?v=VpjR-a7kdeE) by David Peng

All talks from the summit (and other Svelte events) are being edited and uploaded for everyone, so [subscribe to Svelte Society on YouTube](https://www.youtube.com/@SvelteSociety) to catch them as they land!

_This Week in Svelte_

- [Ep. 154](https://www.youtube.com/watch?v=B8A4FoW2xB4) - Migrate a SvelteKit app to v3
- [Ep. 155](https://www.youtube.com/watch?v=LVOsBXOA__k) - createSubscriber from scratch
- [Ep. 156](https://www.youtube.com/watch?v=pIgf0m6TS7w) - Node Loader for Svelte
- [Ep. 157](https://www.youtube.com/watch?v=q4tbt-BqPN0) - svelte-docinfo
- [Ep. 158](https://www.youtube.com/watch?v=5K_VNENhWhE) - Changelog
- [Ep. 159](https://www.youtube.com/watch?v=GvjlR90cJOo) - gpuix-svelte
- [Ep. 160](https://www.youtube.com/watch?v=YJzd-fufZtk) - Changelog

### Libraries, Tools & Components

_Design Systems_

- [Sina UI](https://ebnsina.github.io/sinaui) provides 95+ accessible components, blocks and widgets with RTL support and dark mode
- [bref-ui v3](https://feuersteiner.github.io/bref-ui/) is a scoped-CSS component library you can import or copy into your project, now with demo apps and new themes
- [astryx-svelte](https://astryx.crqch.dev) is a port of Meta's Astryx design system
- [Material Svelte](https://material-svelte.flenze.com) is a Material Design 3 Expressive UI library based on shadcn-svelte

_UI Components_

- [Svelte Efferd](https://sv-efferd.pages.dev) provides 64 free marketing blocks and UI components, now updated for SvelteKit 3
- [Svelte Chan Components](https://sv-chan.vercel.app/) ports components like Slide to Unlock and a GitHub contribution graph from Chanhdai's portfolio
- [Opaline](https://inlaylab.github.io/Opaline/playground/) turns any string into a consistent avatar face, SSR-safe via `$props.id()`
- [svelte-detent](https://orefalo.github.io/svelte-detent/examples/) is a wheel picker with real physics, ported from Detent
- [Frimousse for Svelte](https://frimousse.gyen.dev) is an unstyled, composable emoji picker ported from Liveblocks' Frimousse
- [Ding](https://ding.yusufcengiz.dev) is a toast library where a single toast morphs in place instead of stacking
- [Motion Components](https://motion-components.dev/) is a framework-agnostic web component library for physics-based UI animations
- [Hasta](https://hasta.madebyhex.com) predicts cursor movement so you can prefetch data before a hover

_Markdown, Charts and Editors_

- [mdsvex](https://mdsvex.pngwn.at/) - markdown with Svelte in it - has finally hit 1.0 🎉 Congrats to pngwn! The release brings a brand new parser, custom components for any markdown element, directives, runnable code fences, a Prettier plugin and editor tooling ([Release notes](https://github.com/pngwn/MDsveX/releases/tag/mdsvex%401.0.0), last featured in August 2023 for its Svelte 4 support)
- [@layerchart/webgl](https://layerchart.com/docs/guides/webgl) adds fast 2D and true 3D rendering with lighting, shadows and 3D surfaces to LayerChart
- [bo-grid](https://bonguynvan.github.io/bo-grid) is a fast, lightweight data grid for fintech screens
- [Nabu](https://nabu.aion.builders/) (last featured in May 2026) is now in public beta with markdown shortcuts, import/export and an extension API for your own blocks
- [markdown-svelte](https://markdown-svelte.pages.dev/) is a markdown renderer with streaming rendering

_i18n and Privacy_

- [Paraglide JS v3](https://inlang.com/m/gerre34r/library-inlang-paraglideJs) is now up to 21x faster in dev and prod builds and now supports locale splitting (previously mentioned in April 2025)
- [diglossia](https://github.com/cailenfisher/diglossia) unifies interface and dynamic locale-selected content
- [c15t](https://c15t.com) is an open source cookie consent manager that now supports Svelte and SvelteKit

_Desktop, Mobile and Runtimes_

- [gpuix-svelte](https://gpuix-svelte.stanislav.garden/) is now on npm, letting you build native desktop apps for macOS, Windows and Linux with Svelte
- [Valence](https://getvalence.dev) ships a SvelteKit app as the UI of an Android app with signed over-the-air updates
- [OpenWorkers Embed](https://github.com/openworkers/openworkers-embed) runs SvelteKit SSR inside your Rust app's process, with load functions that call Rust directly
- [hitSlop](https://hitslop.com/) lets you write local-first mini-apps in Svelte that live on your desktop as a single file

_Dev Tools_

- [svelte-zukan](https://oekazuma.github.io/svelte-zukan/) is a component catalog that lives on your dev server, with no story format to learn
- [svelte-check-reporter](https://github.com/faissalrez/svelte-check-reporter) turns `svelte-check` errors into GitLab Code Quality reports, GitHub annotations and SARIF
- [sphere-plugin](https://github.com/rodgco/sphere) turns an element you pick in your running app into a prompt your coding agent can act on
- [svelte-language-server-rs](https://github.com/hanielu/svelte-language-server-rs) is a Svelte language server written in Rust
- [zed-svelte-rs](https://github.com/hanielu/zed-svelte-rs) is an improved Svelte extension for the Zed IDE
- [Inside the Lines](https://github.com/simon-lund/inside-the-lines) is a local generative UI builder that has a model write Svelte files and checks them against your design system

That's it for this month (and last month)! Let us know if we missed anything on [Reddit](https://www.reddit.com/r/sveltejs/) or [Discord](https://discord.gg/svelte).

Until next time 👋🏼!
