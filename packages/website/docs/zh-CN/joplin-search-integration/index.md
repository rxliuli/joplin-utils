# Joplin Search Integration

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

### 不能在这个网站上读取或修改数据

有时候安装完插件并且配置好后没有效果，查看插件显示为灰色的，提示无法在这个网站上读取或修改数据。

这时候需要手动配置为允许。

![error](/images/read-and-change-data-error.jpg)

Chrome

![chrome](/images/read-and-change-data-on-firefox.jpg)

Firefox

![firefox](/images/read-and-change-data-on-firefox.jpg)

## 贡献

如果你希望添加新的搜索引擎支持，可以提出 issue，或者 fork 仓库后修改提 PR：

### 开发环境搭建

需要 **Node.js `>= 22`** 与 **pnpm `12`**。在仓库根目录执行：

```bash
pnpm install
pnpm init-all
```

随后进入 `packages/joplin-search-integration` 启动开发服务器：

```bash
pnpm dev         # Chrome -> 在 chrome://extensions 手动加载 .output/chrome-mv3-dev
pnpm dev:firefox # Firefox -> 在 about:debugging 临时载入 .output/firefox-mv2-dev/manifest.json
```

### 添加新搜索引擎

1. 在 `src/entrypoints/content/plugins/<engine>.ts` 中实现 `SearchPlugin` 接口（定义见 `src/entrypoints/content/plugins/plugin.ts`）。
2. 在 `src/entrypoints/content/index.tsx` 中添加匹配 URL 规则到 `matches`，并注册新插件到 `plugins` 数组。
3. 在 `src/entrypoints/options/views/Settings.tsx` 的 `SUPPORTED_ENGINES` 中添加该搜索引擎名称。
4. 更新文档中的支持列表，并运行 `pnpm check` 和 `pnpm build` 验证。

完整的本地开发与 Joplin Web Clipper 联调说明请参见 [`packages/joplin-search-integration/readme.zh-cn.md`](https://github.com/rxliuli/joplin-utils/blob/master/packages/joplin-search-integration/readme.zh-cn.md#%E5%BC%80%E5%8F%91)。
