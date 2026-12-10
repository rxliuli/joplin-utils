# joplin-utils

吾辈创建的一些 joplin 周边工具，由于功能同属一类且有所关联，所以使用 monorepo 统一管理。

- [joplin-vscode-plugin ![install](https://img.shields.io/visual-studio-marketplace/i/rxliuli.joplin-vscode-plugin)](https://marketplace.visualstudio.com/items?itemName=rxliuli.joplin-vscode-plugin&ssr=false#overview): joplin 的 vscode 插件
- [joplin-blog](https://www.npmjs.com/package/joplin-blog): 将 Joplin 作为数据源导出 blog/wiki
- [joplin-search-integration](https://chrome.google.com/webstore/detail/joplin-search-integration/mcjkdcifkhjenpfjacnbhpdcnjknjkhj): 在 Google/Bing/Baidu 搜索中集成 joplin 笔记的搜索结果
- [joplin-batch-web](https://joplin-utils.rxliuli.com/joplin-batch-web/): 处理一些 Joplin 本身不支持的批量操作，以可视化界面的形式展现出来。
- [joplin-api](https://www.npmjs.com/package/joplin-api): Joplin 的 api 封装，适用于 web/nodejs，也是以上成果的基础

## 开发

### 环境要求

- **Node.js** `>= 22`
- **pnpm** `12`（版本锁定在根目录 `package.json` 的 `packageManager` 字段中）

### 初始化

在仓库根目录执行：

```bash
pnpm install
pnpm init-all
```

> `pnpm init-all` 会按依赖顺序初始化所有 workspace 包（包括先构建 `joplin-plugin-api`、`joplin-api` 等内部共享包，以及为 `joplin-search-integration` 生成 `.wxt/` 类型文件）。在子包中启动开发服务器、构建或运行类型检查前，请先执行该命令。

### 开发子包

各子包的具体开发与调试步骤请查看对应目录下的 README（例如 [`packages/joplin-search-integration/readme.zh-cn.md`](./packages/joplin-search-integration/readme.zh-cn.md)）。

### 代码格式化

```bash
pnpm format        # 使用 oxfmt 格式化代码
pnpm format:check  # 检查代码格式
```
