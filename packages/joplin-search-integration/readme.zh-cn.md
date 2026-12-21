# joplin 搜索集成

<a href="https://chrome.google.com/webstore/detail/joplin-search-integration/mcjkdcifkhjenpfjacnbhpdcnjknjkhj"><img src="https://user-images.githubusercontent.com/585534/107280622-91a8ea80-6a26-11eb-8d07-77c548b28665.png" alt="Get uBlock Origin for Chromium"></a> <a href="https://addons.mozilla.org/zh-CN/firefox/addon/joplin-search-integration/"><img src="https://user-images.githubusercontent.com/585534/107280546-7b9b2a00-6a26-11eb-8f9f-f95932f4bfec.png" alt="Get uBlock Origin for Firefox"></a>

## 简介

使用搜索时，相关的乔普林笔记也会显示在搜索结果中。

![search result](https://joplin-utils.rxliuli.com/images/joplin-search-integration-search.png)
![note preview](https://joplin-utils.rxliuli.com/images/joplin-search-integration-detail.png)

目前支持的搜索引擎包括

- Google
- Bing
- Baidu
- DuckDuckGo
- Brave
- Kagi
- Ecosia

## 常见问题

### token/port 指的是什么，在哪儿可以找到？

一般可以在 **工具 > 选项 > 网页剪辑器** 中看到

![joplin web clipper](https://img.rxliuli.com/20210316092547.png)

### 在 Brave 浏览器中没有搜索结果

实际上是 Brave 会默认阻止其他域的资源，所以在 Google 搜索网站关闭它即可。

![joplin web clipper](https://img.rxliuli.com/20210320142144.png)

## 开发

### 环境要求

- **Node.js** `>= 22`
- **pnpm** `12`（本项目为 pnpm monorepo，`npm` / `yarn` 无法解析 `workspace:^` 依赖）
- 本地联调需要运行 **Joplin Desktop** 并启用 Web Clipper 服务（**工具 > 选项 > 网页剪辑器**）

### 初始化环境

在**仓库根目录**执行：

```bash
pnpm install
pnpm init-all
```

`pnpm init-all` 会先构建上游 workspace 依赖（`joplin-plugin-api`、`joplin-api`），并执行 `wxt prepare` 生成 `.wxt/` 类型声明文件。

### 本地运行与构建

进入 `packages/joplin-search-integration` 目录执行（或在根目录通过 `pnpm -F joplin-search-integration <script>` 执行）：

```bash
pnpm dev           # Chrome 开发模式（输出到 .output/chrome-mv3-dev）
pnpm dev:firefox   # Firefox 开发模式（输出到 .output/firefox-mv2-dev）
pnpm check         # TypeScript 类型检查
pnpm build         # Chrome 生产构建
pnpm build:firefox # Firefox 生产构建
```

> `wxt.config.ts` 中禁用了自动启动浏览器（`webExt.disabled = true`）。运行 `pnpm dev` / `pnpm dev:firefox` 后，请手动加载构建产物：
>
> - **Chrome / Edge / Brave**：打开 `chrome://extensions`，启用**开发者模式**，点击**加载已解压的扩展程序**，选择 `packages/joplin-search-integration/.output/chrome-mv3-dev`。
> - **Firefox**：打开 `about:debugging#/runtime/this-firefox`，点击**临时载入附加组件**，选择 `packages/joplin-search-integration/.output/firefox-mv2-dev/manifest.json`。
>
> 加载后点击扩展图标打开设置页，填写 Joplin Web Clipper 的 Base URL（默认 `http://localhost:41184`，Joplin Dev 为 `27583`）与授权 Token 即可联调。

## 贡献

如果你希望添加新的搜索引擎支持，可以提出 issue，或者 fork 后修改提 PR：

1. 在 `src/entrypoints/content/plugins/<engine>.ts` 中实现 `src/entrypoints/content/plugins/plugin.ts` 定义的 `SearchPlugin` 接口（可参考 `duckduckgo.ts` 或 `kagi.ts`）。
2. 在 `src/entrypoints/content/index.tsx` 中，将目标搜索引擎的 URL 匹配规则加入 `matches`，并将新插件注册到 `plugins` 数组。
3. 在 `src/entrypoints/options/views/Settings.tsx` 的 `SUPPORTED_ENGINES` 中添加该搜索引擎名称。
4. 同步更新 `readme.md`、`readme.zh-cn.md` 及 `packages/website/docs/*/joplin-search-integration/index.md` 中的支持列表。
5. 提交 PR 前请运行 `pnpm check` 和 `pnpm build`（以及在仓库根目录运行 `pnpm exec oxfmt --check packages/joplin-search-integration`）。
