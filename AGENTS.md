# 仓库开发与部署

GHJ 和 LJJ 分别位于 `apps/ghj` 和 `apps/ljj`，共用根目录的 pnpm 锁文件，各自构建和部署。

## 本地开发

在工作区根目录使用 Node.js 20.19+（20.x）或 22.12+，以及 pnpm 12.6.0。

```sh
pnpm install --frozen-lockfile
```

| 站点 | 启动命令 | 本地地址 |
| --- | --- | --- |
| GHJ | `pnpm dev:ghj` | `http://localhost:5173/` |
| LJJ | `pnpm dev:ljj` | `http://localhost:5174/` |

在两个终端分别启动即可同时调试。运行 `pnpm test` 执行工作区测试，运行 `pnpm build` 构建两站的静态预览。GHJ 的内容配置和调试方式见 [GHJ 开发说明](apps/ghj/AGENTS.md)。LJJ 的内容配置、旅程预览和贺卡导出见 [LJJ 开发说明](apps/ljj/AGENTS.md)。

## Cloudflare Pages

两个 Pages 项目连接 `huizhiLLL/birthday`，生产分支为 `main`。自定义域名在各自项目的 Custom domains 设置中管理。两项目的 **Root directory** 都留空，让依赖安装从仓库根目录读取工作区锁文件。在构建环境中将 `PNPM_VERSION` 设置为 `12.6.0`。

| Pages 项目 | 自定义域名 | Build command | Build output directory |
| --- | --- | --- | --- |
| `birthday-huijie` | `huijie.huizhi.ink` | `pnpm --filter birthday-ghj build:release` | `apps/ghj/dist` |
| `birthday-jiajin` | `jiajin.huizhi.ink` | `pnpm --filter birthday-ljj build` | `apps/ljj/dist` |

GHJ 的正式构建需要先在 `apps/ghj/src/config.js` 填写年龄和该站的公开 HTTPS 地址。LJJ 的贺卡二维码读取 `apps/ljj/src/config.js` 中的公开 HTTPS 地址。

两个项目的 Build watch paths 分别包含 `apps/ghj/**` 或 `apps/ljj/**`，两站都监听根目录的 `package.json`、`pnpm-lock.yaml` 和 `pnpm-workspace.yaml`。

参考 [Cloudflare Pages monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/) 与 [Build image](https://developers.cloudflare.com/pages/configuration/build-image/)。
