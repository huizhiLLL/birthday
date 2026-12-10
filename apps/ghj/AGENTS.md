# GHJ 开发说明

## 本地预览

在工作区根目录使用 Node.js 20.19+（20.x）或 22.12+，以及 pnpm 12.6.0。

```sh
pnpm install --frozen-lockfile
pnpm dev:ghj
```

打开 `http://localhost:5173/`。手机联调时，让手机和电脑连接同一网络，打开 Vite 输出的 WLAN 地址。首次打开会保留约 3.4 秒的涨潮演出。灯塔出场后可以手动点亮，5 秒后开始自动变亮。经文之后，每一段阅读都由访问者手动继续。

## 调试和配置

开发页面右下角的 **调试** 支持跳转阶段、重播当前阶段、调整演出速度、锁定光照与恢复自动推进、直接预览贺卡。修改年龄后离开输入框即可应用。也可以编辑 **完整配置** 的 JSON 并点击应用。调试值只保留在当前页面，正式内容在 [`src/config.js`](src/config.js) 修改。

暂未填写的年龄会在阅读时用光点表示，在贺卡中留空。没有正式地址时，贺卡会省去二维码并标明预览。正式地址请使用最终投入访问的公开 HTTPS 页面地址。

## 构建与贺卡保存

```sh
pnpm --filter birthday-ghj test
pnpm --filter birthday-ghj build
pnpm --filter birthday-ghj preview
```

`pnpm --filter birthday-ghj build` 可以生成静态预览，构建目录是 `apps/ghj/dist/`，其中没有调试面板。正式上线前确认所有文字、年龄、落款和最终 HTTPS 地址，再运行 `pnpm --filter birthday-ghj build:release`，它会检查正式配置是否齐全。

贺卡提供 1440 × 2160 PNG 下载。微信内可点 **查看原图**，在全屏图片上长按保存。上线验收时，应使用目标微信版本实测长按保存，并扫描保存后的 PNG，确认回到正式页面。

## 正式站点

Cloudflare Pages 项目为 `birthday-huijie`，公开地址为 `https://huijie.huizhi.ink/`。推送 `main` 时由 Pages 按路径触发构建。
