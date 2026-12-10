# 三维海岸资产

岩壁来自 Rob Tuytel 的 [Coastal Cliff 02](https://polyhaven.com/a/coastal_cliff_02)，按 [Poly Haven 许可](https://polyhaven.com/license)以 CC0 提供。项目在 Blender 中缩放并减面，将灯塔建模后和岩壁一起导出为 `src/assets/coast/headland.glb`。GLB 自带贴图，网页加载时只访问本地构建产物。`shore.png` 是沿岩壁露出水面部分计算的岸线距离图。

要重建资产，从 Poly Haven 获取 1K glTF 及其同目录的 `.bin` 和 `textures/`。从 `apps/ghj` 运行下面的命令，将输入路径换成下载的 `.gltf`。构建脚本使用 Blender 5.1.2 验证。

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/build-coast.py -- path/to/coastal_cliff_02_1k.gltf src/assets/coast
```

海平面位于世界坐标 `Y = 0`。如果修改灯塔高度，同步更新 `src/coast/index.js` 的灯点。修改岸线或者摆放岩壁后，重新生成 GLB 和岸线距离图。浏览器不需要 Blender。

贺卡封面使用同一个 `headland.glb`。重新生成海岸后，从 `apps/ghj` 运行下列命令更新竖版海岸插图。

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/render-postcard.py -- src/assets/coast
```

贺卡使用 `src/assets/coast/qr-huijie.png` 作为正式二维码。如果站点地址变化，替换该图片后重新导出并扫描一张贺卡确认。
