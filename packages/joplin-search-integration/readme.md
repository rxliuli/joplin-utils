# Joplin Search Integration

<a href="https://chrome.google.com/webstore/detail/joplin-search-integration/mcjkdcifkhjenpfjacnbhpdcnjknjkhj"><img src="https://user-images.githubusercontent.com/585534/107280622-91a8ea80-6a26-11eb-8d07-77c548b28665.png" alt="Get uBlock Origin for Chromium"></a> <a href="https://addons.mozilla.org/zh-CN/firefox/addon/joplin-search-integration/"><img src="https://user-images.githubusercontent.com/585534/107280546-7b9b2a00-6a26-11eb-8f9f-f95932f4bfec.png" alt="Get uBlock Origin for Firefox"></a>

## Introduction

When using search, related Joplin notes are also displayed in the search results.

![search result](https://joplin-utils.rxliuli.com/images/joplin-search-integration-search.png)
![note preview](https://joplin-utils.rxliuli.com/images/joplin-search-integration-detail.png)

Currently supported search engines include

- Google
- Bing
- Baidu
- DuckDuckGo
- Brave
- Kagi
- Ecosia

## FAQ

### What does token/port refer to and where can I find it?

You can usually see it in **Tools > Options > Web Clipper**

![joplin web clipper](https://img.rxliuli.com/20210316092547.png)

### No search results in Brave browser

In fact, Brave will block resources from other domains by default, so you can
turn it off on the Google search site.

![joplin web clipper](https://img.rxliuli.com/20210320142144.png)

## Development

### Prerequisites

- **Node.js** `>= 22`
- **pnpm** `12` (this is a pnpm monorepo; `npm` / `yarn` cannot resolve `workspace:^` dependencies)
- **Joplin Desktop** with the Web Clipper service enabled (**Tools > Options > Web Clipper**) for local end-to-end testing

### Setup

From the **repository root**, install dependencies and initialize workspace packages:

```bash
pnpm install
pnpm init-all
```

`pnpm init-all` builds upstream workspace packages (`joplin-plugin-api`, `joplin-api`) and runs `wxt prepare` to generate `.wxt/` type declarations.

### Running Locally

From `packages/joplin-search-integration` (or via `pnpm -F joplin-search-integration <script>`):

```bash
pnpm dev           # Chrome (outputs to .output/chrome-mv3-dev)
pnpm dev:firefox   # Firefox (outputs to .output/firefox-mv2-dev)
pnpm check         # TypeScript type check
pnpm build         # Production build for Chrome
pnpm build:firefox # Production build for Firefox
```

> Auto-launching a browser (`webExt`) is disabled in `wxt.config.ts`. After running `pnpm dev` / `pnpm dev:firefox`, load the generated extension manually:
>
> - **Chrome / Edge / Brave**: open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `packages/joplin-search-integration/.output/chrome-mv3-dev`.
> - **Firefox**: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `packages/joplin-search-integration/.output/firefox-mv2-dev/manifest.json`.
>
> Then click the extension icon to open Settings and configure your Joplin Web Clipper Base URL (default `http://localhost:41184`, or port `27583` for Joplin Dev) and authorization token.

## Contribute

If you want to add support for a new search engine, you can open an issue or fork the repository and submit a PR:

1. Create a new plugin in `src/entrypoints/content/plugins/<engine>.ts` implementing the `SearchPlugin` interface from `src/entrypoints/content/plugins/plugin.ts` (see `duckduckgo.ts` or `kagi.ts` for reference).
2. Add the search engine URL match pattern(s) to `matches` and register your plugin in the `plugins` array in `src/entrypoints/content/index.tsx`.
3. Add the search engine display name to `SUPPORTED_ENGINES` in `src/entrypoints/options/views/Settings.tsx`.
4. Update the supported search engines list in `readme.md`, `readme.zh-cn.md`, and `packages/website/docs/*/joplin-search-integration/index.md`.
5. Run `pnpm check` and `pnpm build` (and `pnpm exec oxfmt --check packages/joplin-search-integration` from the repo root) before submitting your PR.
