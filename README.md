# Joplin Utils

Some Joplin-related tools are managed using a monorepo due to their similar functions and connections.

- [Joplin VSCode Plugin ![install](https://img.shields.io/visual-studio-marketplace/i/rxliuli.joplin-vscode-plugin)](https://marketplace.visualstudio.com/items?itemName=rxliuli.joplin-vscode-plugin&ssr=false#overview): Joplin's VSCode integration
- [Joplin Publisher](https://joplin-utils.rxliuli.com/en-US/joplin-publisher/): Publish blog to GitHub from Joplin note.
- [Joplin Search Integration](https://chromewebstore.google.com/detail/mcjkdcifkhjenpfjacnbhpdcnjknjkhj): Integrate Joplin note search results in Google/Bing/Baidu searches.
- [Joplin Batch](https://joplinapp.org/plugins/plugin/rxliuli.joplin-batch/): Handles some batch operations that Joplin itself does not support, presented in a visual interface.
- [Joplin Data API](https://www.npmjs.com/package/joplin-api): Joplin's API wrapper, suitable for browser/nodejs, and also the basis for the above results.

If the above tools are helpful to you, you can give me a star

## Development

### Prerequisites

- **Node.js** `>= 22`
- **pnpm** `12` (pinned via `packageManager` in `package.json`)

### Setup

Run the following commands from the repository root:

```bash
pnpm install
pnpm init-all
```

> `pnpm init-all` initializes all workspace packages in dependency order (building shared internal packages such as `joplin-plugin-api` and `joplin-api`, and generating framework types such as `.wxt/` for `joplin-search-integration`). Make sure to run it before starting dev servers, building, or running type checks in individual packages.

### Working on a Package

See each package's README for package-specific development instructions (for example, [`packages/joplin-search-integration/readme.md`](./packages/joplin-search-integration/readme.md)).

### Formatting

```bash
pnpm format        # format files with oxfmt
pnpm format:check  # check formatting
```
