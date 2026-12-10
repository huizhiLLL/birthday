# LJJ 开发说明

## 本地预览

从工作区根目录运行 `pnpm dev:ljj`，打开 `http://localhost:5174/`。手机和电脑连到同一局域网时，可以用开发服务打印的 Network 地址在手机上预览。

```sh
pnpm --filter birthday-ljj build
pnpm --filter birthday-ljj preview
```

## 内容配置

在 [src/config.js](src/config.js) 的 `gift` 中编辑名字、缩写、年份、感谢、经文、祝福、贺卡祝语、落款和二维码地址。祝福中可使用 `{name}`。填入整数 `age` 后，章节标题、路边标志和纪念卡都会使用该数字。保留 `null` 时，站点显示「新的一岁」，路标显示星号。

`url` 填公开 HTTPS 地址后，卡片右下角会生成实码。纪念卡和下载文件是同一份 1440 × 1920 PNG。微信里可以长按页面上的原图保存。印明信片前，用最终部署的版本在手机上走完整段旅程，再用微信扫一次保存下来的原尺寸 PNG。

`openingName` 控制序幕显示的名字。`Jiajin Lin` 使用逐笔动画，其他名字用衬线字形淡入。

## 开发调试

开发模式支持组合 URL 参数。打开 `http://localhost:5174/?debug&stage=3&age=22&speed=.5` 就能预览 22 岁的路标站，并看到调试面板。这个年龄仅用于演示。使用 `stage` 直达某站时跳过名字序幕。

- `debug` 展开调试面板，支持跳站、前进一站、调速和预览贺卡。
- `stage` 直达 `0` 到 `5`。顺序是出发、感谢、经文、新一岁、祝福、纪念卡。
- `speed` 支持 `.25`、`.5`、`1`、`1.5`、`2`、`4`，对下一次动画生效。
- `age` 临时覆盖年龄。改名字、文案或网址时直接编辑 `src/config.js`，开发页面会刷新。

静态构建不包含开发调试入口。

## 实现位置

- `opening.js` 维护名字的手写路径和入场时序。
- `illustration.js` 维护道路与分层景物，`bicycle-3d.js` 维护 Three.js 单车模型。没有 WebGL 时显示 SVG 单车，纪念卡使用可用的车型。
- `scene.js` 保持单车比例一致，按行驶距离推动路面和分层风景。`main.js` 负责站点披露、输入锁与后台收帧。开启减少动态效果时，输入后直接停在下一站。
- `card.js` 在打开纪念卡时按需加载，负责排版、二维码和 Canvas PNG 导出。

## 正式站点

Cloudflare Pages 项目为 `birthday-jiajin`，公开地址为 `https://jiajin.huizhi.ink/`。推送 `main` 时由 Pages 按路径触发构建。
