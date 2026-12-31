# AIE · 互动作品引擎

让创作者把一个问题变成读者能操作、观察和复验的作品。这里独立维护产品设计、作品格式、运行时和测试。AIE 可作为 AIP Capability v1 插件运行，博客和教学平台可以直接使用导出的文件。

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

先读[创作与运行时设计](docs/design.md)和[AIP 安装与制作流程](docs/aip.md)。当前只提供三个内置模型，新增模型仍需工程实现。在支持文档提案的 AIP 中，模型可根据对话提出作品方案。AIE 只校验和渲染，不直接调用模型或发布。

## CI 打包

[Package AIE](.github/workflows/package.yml) 在向 main 提交或发起合并请求、推送 v 开头的标签及手动触发时运行。标签须与 capability.toml 的版本一致，例如 v0.1.0。工作流只上传 Actions 构建产物，不自动创建 Release。

Linux 和 macOS 产出 tar.gz，Windows 产出 ZIP。每份归档附带同名 .sha256 校验文件。解压后将含 capability.toml 的目录交给 AIP 安装。插件运行需要 Node.js 20+，包内不含 Node.js 和 AIP。

本地复现需要 Python 3.12+ 和 Node.js。CI 使用 Node.js 22。

```sh
npm test
npm run build
npm run package
python3 ci/archive.py
```

[归档脚本](ci/archive.py) 将插件写入 dist/archives，随后解包到临时目录，调用清单入口校验、预览和导出平抛作品，核对制品路径、摘要和内容。宿主联调需另行设置 [AIP_BIN 和 AIE_DIR](docs/aip.md#回归测试)。
