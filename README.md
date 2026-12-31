# AIE · 互动作品引擎

让创作者把一个问题变成读者能操作、观察和复验的作品。这里独立维护产品设计、作品格式、运行时和测试。AIP 是计划接入的创作入口，博客和教学平台可以直接使用导出的文件。

## 运行原型

使用 Node.js 20 或更高版本，无需安装第三方依赖。在仓库根目录运行以下命令。

```sh
npm test
npm run build
```

打开 dist 下任意 HTML 即可离线使用。试着复制一个 [JSON 样例](examples/)，改名并修改问题、初值和解释，再构建。文件名决定输出名。同名页面会更新，已移除作品的旧文件不会自动清理。

| 作品 | 操作 | 产物 |
|---|---|---|
| [二次函数](examples/parabola.json) | 让 a 穿过零，找出图像变化的分界 | dist/parabola.html |
| [平抛运动](examples/flight.json) | 改变水平速度并播放，对比落地时间 | dist/flight.html |
| [写时复制](examples/pages.json) | 改变页数与共享方式，核对物理页总数 | dist/pages.html |

先读[创作与运行时设计](docs/design.md)和[AIP 接入草案](docs/aip.md)。当前只提供三个内置模型，新增模型仍需工程实现。自然语言生成和发布尚未接入。
