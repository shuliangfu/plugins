# 变更日志

本项目的所有重要变更均记录于此文件。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)， 版本遵循
[语义化版本](https://semver.org/lang/zh-CN/)。

---

## [Unreleased]

## [1.3.0] - 2026-12-14

### 新增

- 插件语言改为优先读取容器 `config.language`：取值为 `zh-CN` 或 `en-US`
  时直接使用，其他取值回退 `en-US`；未配置时再按系统语言判断（依次读取
  `LANGUAGE`、`LC_ALL`、`LANG`），仍无法判断时使用 `en-US`。新增
  `resolvePluginsLocale`、`applyPluginsLocaleFromContainer` 和
  `getPluginsLocale`。
- rbac 管理页（角色、权限、分配、路由、菜单）补齐 zh-CN / en-US 文案，新增
  浏览器端可用的 `page-i18n` 辅助模块。页面语言由服务端从容器 `config.language`
  解析后随 `load` 数据传给浏览器；页面数据中没有语言时沿用原来的中文。

### 变更

- i18n 插件的 `defaultLocale` 不再固定默认为 `zh-CN`；未传入时按上述顺序从容器
  `config.language`、系统语言读取，最后回退 `en-US`。
- 各插件面向用户的日志、错误提示和接口文案补齐 zh-CN / en-US，随插件语言输出。
- 插件运行时日志改为通过 `@dreamer/logger` 输出（容器中有 logger 时使用容器的
  logger，否则使用默认 logger），不再直接调用 `console`。
- rbac 去掉已从 `@dreamer/ui-view` 删除的 `caps` 属性。
- CI 测试环境将 `LANGUAGE`、`LC_ALL`、`LANG` 设为
  `zh_CN.UTF-8`，测试按中文运行。
- 升级依赖：`@dreamer/runtime-adapter` ^1.2.3 → ^1.2.4，`@dreamer/view` ^3.1.3 →
  ^3.1.5，`@dreamer/ui-view` ^1.4.2 → ^1.4.5，`postcss` ^8.5.33 →
  ^8.5.35，`@unocss/core`、`@unocss/preset-wind3`、`@unocss/preset-icons`
  ^66.13.0 → ^66.14.0，`tsx` ^4.23.15 → ^4.23.16。

## [1.2.12] - 2026-12-04

### 移除

- 撤销 1.2.11 为五个 RBAC 管理页加上的 package exports
  （`./src/rbac/routes/roles/index.tsx`、
  `./src/rbac/routes/permissions/index.tsx`、
  `./src/rbac/routes/assign/index.tsx`、 `./src/rbac/routes/routes/index.tsx`、
  `./src/rbac/routes/menus/index.tsx`）。这些路径一经导出，就会把服务端依赖图
  打进客户端包。公开导出面重新与 1.2.10 一致。

## [1.2.11] - 2026-12-04

### 新增

- 在 `deno.json` 和 `package.json` 中为 RBAC 管理页补上正式 package
  exports，宿主可以用包名加子路径导入（例如
  `@dreamer/plugins/src/rbac/routes/roles/index.tsx`），不必再写死
  `https://jsr.io/...` 地址。新增的导出键为：
  `./src/rbac/routes/roles/index.tsx`、
  `./src/rbac/routes/permissions/index.tsx`、
  `./src/rbac/routes/assign/index.tsx`、 `./src/rbac/routes/routes/index.tsx`、
  `./src/rbac/routes/menus/index.tsx`。

### 变更

- 五个 RBAC 管理页的 `load` 函数补上显式返回类型，作为公开导出时满足 JSR
  `no-slow-types` 要求。

## [1.2.8] - 2026-11-23

### 安全

- **静态文件插件使用 realpath 笼子**：在词法 `..` 检查之后，会对解析后的路径
  （含尚未存在的末段）做规范化，必须落在配置的根目录内，符号链接无法逃出目录。
  含 NUL、反斜杠或 Windows 绝对路径的请求会被拒绝。目录列表会对文件名和标题做
  HTML 转义。

### 性能

- CORS 插件对 origin 数组预建 `Set`，并预计算 Allow-Methods / Headers
  等响应头字符串。

### 变更

- 使用 `deno update --min-dep-age 0` 升级依赖（同步更新 `package.json`）：
  `@dreamer/plugin` ^1.1.0 → ^1.1.1， `@dreamer/runtime-adapter` ^1.2.2 →
  ^1.2.3， `@dreamer/database` ^1.2.0 → ^1.3.0， `@dreamer/i18n` ^1.1.2 →
  ^1.1.3， `@dreamer/view` ^3.1.2 → ^3.1.3， `@dreamer/ui-view` ^1.3.18 →
  ^1.4.1， `@dreamer/test` ^1.2.4 → ^1.2.5。
  `@dreamer/auth`、`@dreamer/service`、`@dreamer/theme`、`@dreamer/queue`、
  `@dreamer/logger` 和 `tsx` 已是范围内最新，未再升。

### 修复

- RBAC 的 SQL 模型为 schema 补上显式 `ModelSchema` 类型和 `override schema`，
  以通过 `@dreamer/database` 的类型检查，并满足 JSR 慢类型要求。
- RBAC 角色／权限详情里的 `Descriptions` 改为传入 `rows`（`@dreamer/ui-view`
  已去掉 `items`）。

### 测试

- 静态插件用例覆盖目录列表 HTML 转义，以及指向根外的符号链接返回 403。

## [1.2.7] - 2026-11-17

### 修复

- **RBAC**：未挂载 `rbacPlugin` 时，`boundRolesForAdmin` / `loadRolesForAdmin`
  返回空角色，不再抛错。API 进程等未挂 RBAC 的场景（例如后台客服 WebSocket
  鉴权）可以正常完成握手。

## [1.2.6] - 2026-11-17

### 变更

- **RBAC**：自动挂载的管理页增加 `metadata`，用于生成 `<title>` / `<meta>`。
- **RBAC**：菜单页提示改为用 Alert 的 `closeKey`（cookie）记住关闭状态，
  不再使用 localStorage。
- **RBAC**：菜单行内编辑走 `/set-field` 接口。
- **依赖**：`@dreamer/view` `^3.1.1` → `^3.1.2`；`@dreamer/ui-view` `^1.3.17` →
  `^1.3.18`。

## [1.2.5] - 2026-11-17

### 变更

- **RBAC**：`getUser` 可写在 `hooks` 下（仍兼容顶层 `getUser`）。
- **RBAC**：菜单页默认挂载为 `{basePath}/menus`（默认
  `/rbac/menus`）；`menus.pagePath` 可省略。
- **RBAC**：管理页改为 `routes/<slug>/index.tsx` 布局。
- **RBAC**：菜单管理页增加可关闭提示，关闭状态记在 localStorage。

## [1.2.4] - 2026-11-17

### 变更

- **RBAC**：MongoDB 文档字段改为驼峰命名（`userId`、`roleIds` 等）。SQL
  表结构仍使用下划线。读取时兼容尚未迁移的下划线字段。
- **RBAC**：管理页改为在页面文件中直接导出 `load`，由插件自动挂载；移除
  `entries`、`pages/load` 以及 `@dreamer/plugins/rbac/pages` 导出。

## [1.2.3] - 2026-11-17

### 新增

- **RBAC 插件**（`@dreamer/plugins/rbac`）：可配置存储（MongoDB、MySQL、
  PostgreSQL、SQLite 或内存），页面和 API 走统一 `checkRoute`；自动挂载角色、
  权限、分配、路由四个管理页，以及通用菜单管理页（默认 `/developer/menus`）。
  同时提供当前权限查询（`/access`）和侧栏过滤（`filterMenus` / `/menus`）。
  有页面权限即可调用对应管理
  API；删除角色或权限会清掉引用。管理员账号仍由宿主负责，菜单种子和可选的语言／可见性
  hook 也由宿主传入。菜单种子不会在启动时写入，需要时再调用
  `service.menu.seed()`。
- **宿主服务插件**（`@dreamer/plugins/services`）：按明确的 name → factory
  映射，把宿主业务服务注册为容器单例（例如
  `AuthService`）。不扫描目录，也不接管其他插件已经注册的服务。

### 修复

- **RBAC**：角色／权限／分配的 `view` 接口改为返回 `{ ok, data }`，对齐
  DataPanel 详情所需格式（此前用
  `item`，弹窗会先闪后空）。详情会带上子项目录，穿梭框不再一直停在「加载中」。
- **RBAC**：路由列表改回「新增 + 左右穿梭框」（待添加／已管理），与原先 senvis
  页面一致。扫描到的后台路由只出现在左侧，添加到右侧后才写入数据库。
- **测试**：Bun 和 Node 可以解析 JSX 与 Deno import map 产生的 `jsr:` / `npm:`
  地址，RBAC 页面测试可在三个运行时上运行。

## [1.2.2] - 2026-11-16

### 变更

- **theme 插件**：生产环境（`RUNTIME_ENV` 不是
  `dev`）下压缩内联防闪烁脚本，去掉注释和多余空白；开发环境仍保留原文。
- 升级 `@dreamer/logger` 至 ^1.1.1。

## [1.2.1] - 2026-11-15

### 修复

- **theme 插件**：服务端从 dweb 的
  `ctx.cookies`（`Record<string, string>`）读取主题 cookie；此前只调用不存在的
  `cookies.get()`，SSR 永远落回默认模式。防闪脚本改为 先读 cookie、再回退
  localStorage，避免过期的 localStorage 在刷新时先加上 `class="dark"`，再被
  cookie 里的 light 去掉。

### 变更

- 升级 `@dreamer/test` 至 ^1.2.4，`postcss` ^8.5.33，`tailwindcss` /
  `@tailwindcss/postcss` ^4.3.5，`@unocss/*` ^66.13.0，`tsx` ^4.23.15。
  `package.json` 的 npm 依赖版本与 `deno.json` 对齐。

## [1.2.0] - 2026-07-23

### 新增

- **Node.js 22+ 兼容**：完整插件集合（tailwindcss、unocss、i18n、seo、pwa、
  analytics、theme、compression、cors、ratelimit、security、auth、static、
  social、scheduled、queue）现可在 Node.js 22+ 上运行。源码无 `Deno.*` API、 无
  `IS_NODE` 分支——所有运行时差异经 `@dreamer/runtime-adapter` 抽象（`cron()`
  辅助函数使用 `node-cron` npm 包，三端通用）。

### 变更

- 升级 `@dreamer/runtime-adapter` 至 ^1.2.2（IS_NODE 支持）。
- 升级 `@dreamer/i18n` ^1.1.2，`@dreamer/auth`/`logger`/`plugin`/`queue`/
  `service`/`theme` ^1.1.0，`@dreamer/test` ^1.2.3。
- 同步 `package.json` 的 npm 依赖版本与 `deno.json`
  对齐（关键：`nodeModulesDir:
  "auto"` 时 Deno 用 deno.json 的 `jsr:`
  解析、Bun 用 package.json 的 `npm:`
  解析，版本不一致会导致运行时差异）。补上此前缺失的 `@dreamer/queue` 依赖
  （deno.json imports 中有但 package.json 中遗漏）。

### 修复

- **`tests/i18n.test.ts` mock logger 回归**（v1.1.5 引入）：v1.1.5 将 i18n
  初始化日志从 `info` 改为 `debug` 并更新了 `scheduled.test.ts`，但漏改
  `i18n.test.ts`（其 mock 仍只提供 `info`）→
  `TypeError: logger.debug is not a
  function`。已将 mock 改为提供
  `debug`。此前因包无 CI 从未暴露。

### 基础设施

- 9-job CI 矩阵：3 Deno v2.9 + 3 Bun + 3 Node 22（Linux/macOS/Windows），无
  Chromium、无 Playwright、无外部服务。
- `tsconfig.json`（Bundler 模式，Preact JSX 与 deno.json 一致）。
- `test-node.mjs`——Node 测试运行器，主进程内执行（不带 `--test` 标志→无
  fork/IPC， 避免 logger 输出污染 stdout TAP 通道）。
- `deno.json` `minimumDependencyAge: "0"`（全局生效所有 Deno 命令含 pre-commit
  hook 的 `deno check`）。
- `package.json` `engines.node >= 22` + `test:node` 脚本；`.gitignore` 忽略
  `package-lock.json`。

---

## [1.1.5] - 2026-04-27

### 变更

- **i18n 插件**（`./i18n`）：初始化时「已支持语言」等输出改为
  **`debug`**，避免默认 **info** 下刷屏。
- **scheduled 插件**（`./scheduled`）：注册完 Cron 后的
  `registered N cron job(s)` 改为 **`debug`**（对无 `debug` 的 duck logger
  用可选调用）。
- **queue 插件**（`./queue`）：`onStart` 时「queue manager started」改为
  **`debug`**。

### 测试

- **`scheduled.test.ts`**：调整 mock 与子 Logger 的 `level`，以在 **debug**
  下断言 上述注册消息。

## [1.1.4] - 2026-04-22

### 变更

- **运行环境**：TailwindCSS、UnoCSS、**static**、**analytics** 插件改为仅当
  **`RUNTIME_ENV=dev`** 时视为开发态（与 @dreamer/dweb 一致），**不再**读取
  `DENO_ENV`、`BUN_ENV`、`NODE_ENV`。
- **`src/internal/runtime-env.ts`**：新增共享辅助函数 **`isRuntimeEnvDev()`**。

### 测试

- **`tailwindcss.test.ts`**、**`unocss.test.ts`**、**`analytics.test.ts`**：场景变量改为
  **`RUNTIME_ENV`**（生产类场景使用 **`start`**）。

---

## [1.1.3] - 2026-04-22

### 新增

- **`rateLimitContainerKeys(pluginName?)`**：从 `@dreamer/plugins` 与
  `@dreamer/plugins/ratelimit` 导出；返回 **`configKey`** /
  **`serviceKey`**，对应 容器内
  **`rateLimitConfig:<name>`**、**`rateLimitService:<name>`**。

### 修复

- **`@dreamer/plugins/ratelimit`**：多个限流实例 **`onInit`** 不再失败 ——
  每个实例按 解析后的插件名单独注册容器键（此前均占用 **`rateLimitConfig`** /
  **`rateLimitService`**，触发重复注册错误）。

### 变更

- **测试**：`ratelimit.test.ts` 通过 **`rateLimitContainerKeys()`**
  解析服务；新增两个不同 **`pluginName`** 时 **`onInit`** 用例。

---

## [1.1.2] - 2026-04-22

### 新增

- **`@dreamer/plugins/ratelimit`**：选项 **`include`** — 路径前缀或正则白名单，
  **仅**匹配的路径计入限流（不匹配的路径不计次、不限流）。
- **`@dreamer/plugins/ratelimit`**：选项 **`pluginName`** — 覆盖插件默认 `name`
  （`@dreamer/plugins-ratelimit`），同一应用注册多个限流实例时与 dweb
  **`AppConfig.plugins`** 深度合并互不覆盖。

### 变更

- **`@dreamer/plugins/ratelimit`**：`validateConfig` 的配置参数类型为
  `Record<string, unknown>`。

### 修复

- **文档**：修正 README 示例（使用 **`skip`** 而非 `skipPaths`；
  **`keyGenerator`** 接收 **`RequestContext`**）；补充 **`include`**、
  **`pluginName`** 说明。

---

## [1.1.1] - 2026-04-21

### 变更

- **JSR 依赖**：`@dreamer/theme` 升至稳定版 `^1.0.1`，`@dreamer/auth` 升至
  `^1.0.1`，开发依赖 `@dreamer/test` 升至 `^1.1.8`。
- **`package.json`**：`@dreamer/runtime-adapter` 对齐至 `^1.0.18`，`postcss`
  对齐至 `8.5.10`。
- **`deno.json` imports**：PostCSS `^8.5.10`；Tailwind CSS /
  `@tailwindcss/postcss` `^4.1.18`；UnoCSS 相关包使用 `^66.0.0` 语义范围。

---

## [1.1.0] - 2026-04-17

### 新增

- **队列插件**（`@dreamer/plugins/queue`）：`queuePlugin(options, logger?)` 在
  `onStart` 集成 `@dreamer/queue` 的 `QueueManager`
  并注册到服务容器（`queueManager` 或
  `queueManager:{name}`），按配置创建队列及可选 `process` 消费，在 `onStop` 关闭
  管理器。第二参与 `APP_CONFIG.logger`
  同形（`LoggerConfig`），支持独立日志文件与 轮转，与 `scheduledPlugin` 一致。
- **`plugins/src/internal/plugin-logger.ts`**：抽取 `buildPluginTaskLogger`，供
  计划任务与队列插件共用（`child()` 合并或独立 `createLogger`）。
- **`package.json` exports**：为 npm 使用者增加 `./queue` 子路径导出。

### 变更

- **计划任务插件**：改为使用共用 Logger 构建逻辑（对外行为不变）。

---

## [1.0.9] - 2026-03-12

### 新增

- **UnoCSS 预设实例**：`unocssPlugin` 的 `presets` 现支持传入预设实例（对象），
  除模块名字符串外可使用 `@unocss/preset-wind4`、`unocss-preset-daisy`（如
  ameinhardt/unocss-preset-daisy）在 main.ts 中 import 后传入：
  `presets: [presetWind4(), presetDaisy()]`。
- **UnoCSSPresetItem 类型**：从 `@dreamer/plugins` 与 `@dreamer/plugins/unocss`
  导出，用于预设数组类型标注。
- **测试**：预设实例配置校验及插件/编译器使用预设实例的单元测试（对应 README
  presetWind4/presetDaisy 用法）。

### 变更

- **UnoCSS 编译器**：仅解析已知预设字符串（wind3/wind）；自定义预设（wind4、
  daisy）须以实例传入。未提供预设时仍默认使用 wind3。

---

## [1.0.8] - 2026-02-25

### 新增

- **主模块导出**：所有插件现从主入口 `@dreamer/plugins`
  统一再导出。compression、 cors、ratelimit、security、auth、static、social
  等插件及其选项类型除子路径 （如
  `@dreamer/plugins/compression`）外，也可从包根直接导入。

### 变更

- **PostCSS**：imports 中将 `postcss` 固定为 `8.5.6`，与 `@tailwindcss/postcss`
  依赖一致，解决类型检查冲突。

---

## [1.0.7] - 2026-02-24

### 新增

- **Static 插件**（`@dreamer/plugins/static`）：前缀 `"/*"` 表示匹配所有路由。当
  前缀为 `"/*"` 且请求路径无文件后缀（纯 SPA 路由）时，插件从配置的 root 返回
  `index.html`，由前端路由接管；带后缀的路径仅按静态文件解析，不回退到 index。

### 变更

- **Static 插件**：`StaticDirectory.prefix` 支持 `"/*"`；JSDoc 注明 `"/*"` 表示
  匹配所有路由且纯路由返回 index。

---

## [1.0.6] - 2026-02-19

### 新增

- **包级 i18n**（`src/i18n.ts`）：social（OAuth/分享）、ratelimit、auth、static
  的服务端文案提供 en-US 与 zh-CN，语言由 `LANGUAGE` / `LC_ALL` / `LANG` 决定。
  导出 `$tr`、`setPluginsLocale`、`detectLocale`、`Locale`、`DEFAULT_LOCALE`。
  文案位于 `src/locales/en-US.json` 与 `src/locales/zh-CN.json`。

### 变更

- **Social 插件**：OAuth 与分享错误文案改为 `$tr("plugins.social.*")`。
- **Ratelimit 插件**：默认限流文案改为
  `$tr("plugins.ratelimit.defaultMessage")`。
- **Auth 插件**：默认未授权/禁止访问文案改为 `$tr("plugins.auth.*")`。
- **Static 插件**：403 响应正文改为 `$tr("plugins.static.forbidden")`。

---

## [1.0.5] - 2026-02-19

### 新增

- **文档**：文档整理至 `docs/zh-CN` 与 `docs/en-US`（与 @dreamer/render
  结构一致）。 中文 README、CHANGELOG、TEST_REPORT 位于 `docs/zh-CN`；英文
  CHANGELOG、TEST_REPORT 位于 `docs/en-US`，并为英文版提供完整翻译。

### 变更

- **README**：根目录 README 及文档链接改为指向 `docs/zh-CN/README.md`、
  `docs/en-US/TEST_REPORT.md`、`docs/en-US/CHANGELOG.md`。移除对已删除的根目录
  重复文档的引用。
- **全局 $t / $i18n**：移除对不存在的 `src/i18n/global.d.ts`
  的无效链接，改为说明 在项目中添加全局类型声明文件（如 `global.d.ts`），根目录
  README 与 `docs/zh-CN/README.md` 均已更新。

---

## [1.0.4] - 2026-02-08

### 修复

- **Static**（`@dreamer/plugins/static`）：使用 runtime-adapter 的 `join()`
  构建文件路径，确保 Windows 路径兼容
- **TailwindCSS**（`@dreamer/plugins/tailwindcss`）：dev/prod CSS
  服务路径构建使用 `join()`，确保 Windows 兼容
- **UnoCSS**（`@dreamer/plugins/unocss`）：同上—路径构建使用 `join()`，确保
  Windows 兼容

---

## [1.0.3] - 2026-02-08

### Added

- **TailwindCSS**（`@dreamer/plugins/tailwindcss`）：onBuild 中推送 link 标签到
  `pluginBuildCssLinks`，供 dweb SSG 模板注入

### Changed

- **TailwindCSS**（`@dreamer/plugins/tailwindcss`）：生产环境 onResponse
  若检测到 link 已存在（如 SSG 模板已注入）则跳过，避免重复注入
- **UnoCSS**（`@dreamer/plugins/unocss`）：同上—SSG 通过 pluginBuildCssLinks
  注入 link，生产环境已注入时跳过

---

## [1.0.2] - 2026-02-08

### Added

- **UnoCSS**（`@dreamer/plugins/unocss`）：新增 `safelist` 配置项，用于动态
  class 名（如条件 badge 颜色）无法被静态提取时强制包含

### Fixed

- **UnoCSS**（`@dreamer/plugins/unocss`）：content glob 扫描现正确按 pattern
  目录扫描（如 `./src/backend/**/*.{ts,tsx}` 仅扫描 `src/backend/`
  而非项目根目录）

---

## [1.0.1] - 2026-02-07

### Added

- CHANGELOG-zh.md（中文变更日志）
- README.md 与 README-zh.md 中新增变更日志章节，链接至变更日志文件

### Changed

- **TailwindCSS**（`@dreamer/plugins/tailwindcss`）：开发模式改为注入 `<link>`
  而非 `<style>`，与生产模式一致，修复 Hybrid 模式下客户端导航后样式丢失
- **UnoCSS**（`@dreamer/plugins/unocss`）：同上，开发模式使用 `<link>` 避免
  Hybrid SPA 导航后样式丢失
- **依赖升级**：
  - `@dreamer/plugin`：^1.0.0-beta.6 → ^1.0.0
  - `@dreamer/service`：^1.0.0-beta.4 → ^1.0.0
  - `@dreamer/i18n`：^1.0.0-beta.4 → ^1.0.0

---

## [1.0.0] - 2026-02-06

### Added

首个稳定版本。适用于 Deno 和 Bun 的官方插件集合，与 dweb 框架兼容。

#### CSS 插件

- **TailwindCSS v4**（`@dreamer/plugins/tailwindcss`）
  - 自动编译、热重载、生产优化
  - PostCSS + @tailwindcss/postcss
  - 可选 `content` 参数，CSS 中支持 `@source` 指令
- **UnoCSS**（`@dreamer/plugins/unocss`）
  - 预设系统、图标、高效构建
  - @unocss/core + preset-wind
  - 构建系统集成带 hash 输出

#### i18n 插件（`@dreamer/plugins/i18n`）

- 语言检测与切换
- 翻译文件管理
- 路由本地化
- 日期与数字格式化
- 服务端全局 `$t` 和 `$i18n`
- 与 `@dreamer/i18n` 客户端集成

#### SEO 插件（`@dreamer/plugins/seo`）

- 自动 meta 标签（title、description、keywords）
- Sitemap 与 Robots.txt 生成
- Open Graph 与 Twitter Card
- 结构化数据（JSON-LD）
- `onBuildComplete` 钩子用于构建时生成

#### PWA 插件（`@dreamer/plugins/pwa`）

- Service Worker 注册
- Web App Manifest 生成
- 离线支持
- 推送通知
- 主题色与移动端 meta 标签

#### Auth 插件（`@dreamer/plugins/auth`）

- JWT 认证
- Bearer Token 认证
- Basic 认证
- 角色与权限校验
- 公开与受保护路径配置
- `getUser`、`hasRole`、`hasPermission` 方法

#### 安全插件

- **Security**（`@dreamer/plugins/security`）：CSP、HSTS、X-Frame-Options、Permissions-Policy
- **CORS**（`@dreamer/plugins/cors`）：跨域配置、预检、凭证
- **RateLimit**（`@dreamer/plugins/ratelimit`）：请求速率限制、跳过路径、自定义
  key 生成器

#### 其他插件

- **Analytics**（`@dreamer/plugins/analytics`）：Google Analytics 4、Universal
  Analytics、Plausible
- **Theme**（`@dreamer/plugins/theme`）：亮/暗/系统模式，class/attribute 策略
- **Compression**（`@dreamer/plugins/compression`）：gzip、deflate 响应压缩
- **Static**（`@dreamer/plugins/static`）：多目录、MIME
  类型、ETag、缓存控制、路径遍历防护
- **Social**（`@dreamer/plugins/social`）：分享链接（Twitter、Facebook、Weibo、LinkedIn、WeChat）、OAuth（GitHub、Google）

#### 插件系统

- 事件钩子：`onInit`、`onRequest`、`onResponse`、`onBuildComplete`
- 通过 `validateConfig` 进行配置校验
- 服务注册到容器
- 依赖 `@dreamer/plugin` 管理生命周期

#### 环境兼容

- Deno 2.5+
- Bun 1.0+
- 服务端：全部插件
- 客户端：Theme 通过 `@dreamer/theme`，i18n 通过 `@dreamer/i18n`

#### 测试

- 322 个单元测试，全部通过
- 覆盖 15 个插件
- 配置校验、钩子、服务、边界情况
