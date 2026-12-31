# AIP 能力插件

AIE 使用 Capability v1，依赖 PATH 中的 Node.js 20+。AIP 管理人物、授权、任务和审核。AIE 读取单份作品 JSON，在任务目录生成源文件和离线 HTML，不要求联网或账号权限。

## 安装和制作

在 AIE 仓库运行以下命令。示例使用支持清单流水线的 AIP 0.2.0-alpha.2，WS 指向已有工作区，Teacher 是其中已有的人物。Windows 使用 dist/aie-windows。安装后保留插件目录，AIP 按路径调用。

```sh
npm run package
aip --workspace "$WS" capability discover dist/aie
aip --workspace "$WS" capability install dist/aie
aip --workspace "$WS" capability enable aie
aip --workspace "$WS" capability person Teacher load aie
aip --workspace "$WS" --json production create --person Teacher --pipeline aie:interactive --source examples/flight.json
```

记下返回的 production_id 和 task_id，分别赋给 PRODUCTION 和 TASK。用以下命令查看待审 JSON。预览任务的 interactive_html 制品可离线打开，审核对象是对应的 interactive_source。请核对教学内容和可公开范围。

```sh
aip --workspace "$WS" --json task script-review "$TASK"
```

确认后将本次审核的 sha256 赋给 SHA。修改作品需重新生成并审核。导出时选择不存在的文件。

```sh
aip --workspace "$WS" task accept "$TASK" --script-sha256 "$SHA"
aip --workspace "$WS" production resume --person Teacher "$PRODUCTION"
aip --workspace "$WS" production export --person Teacher "$PRODUCTION" --output flight.html
```

## 调用契约

[清单](../capability.toml)声明四个操作。直接调用使用 `aip --workspace "$WS" capability invoke dist/aie TASK_DIR REQUEST_JSON_FILE`。请求文件示例见[联调测试](../test/adapter.test.js)。输入与输出路径相对任务目录，使用正斜杠。

| 操作 | 输入 | 返回 |
| --- | --- | --- |
| interactive.validate | 一份 document，含 path 和 sha256 | 校验后的原始 JSON |
| interactive.preview | 同上 | JSON 和预览 HTML |
| interactive.export | 同上 | JSON 和独立 HTML |
| interactive.deliver | AIP 注入的 context.artifact | 已接受的 JSON 和独立 HTML |

前三项是本地操作，直接调用不会创建审核记录。制作流程使用 preview 和 deliver 两阶段。后者核对上游任务号、审核状态、类型和正文摘要，人物及版本归属由宿主检查。每次调用新建输出子目录，返回任务相对路径和 SHA-256。失败返回 error.code、message、retryable 和空制品列表。

## 回归测试

```sh
npm test
npm run package
AIP_BIN=aip AIE_DIR=dist/aie npm test
```

不设置 AIP_BIN 时跳过宿主测试。alpha.1 可设置 AIP_INVOKE_ONLY=1 验证发现、安装、启用和前三个操作。宿主测试创建独立临时工作区。Windows 包可用 `npm run package -- win32` 生成，设置 AIE_DIR=dist/aie-windows 在 Windows 上运行联调。

## 后续对话创作设计

当前入口要求已有作品 JSON。以下是自然语言创作的目标流程。

1. 教师提出“让学生研究水平速度是否影响落地时间”。AIP 固定人物版本、授权教材版本和运行配置，生成教学目标、控制变量、观察任务和解释。缺少必要信息时先澄清。
2. 由 AIP 生成候选 JSON，AIE 校验模型、参数和结果。超出已有模型时返回缺少的能力，允许教师调整目标。生成内容不得携带程序代码。
3. 教师检查预览，要求“把高度改成 5 米”。基于上一候选修订，展示输入与文案差异，重新运行测试。旧版本保留，过期确认不能用于新候选。
4. 教师接受后导出源文件和独立 HTML。外发或覆盖另行审批。学生端无需模型、账号和私有资料。

## 对话文档提案

0.2 的 interactive.preview 显式声明 chat_document。模型生成的文档在 AIP 中先作为待确认任务保存。点击执行才调用插件，交付前依旧需要核对作品。copy 可附带 1 至 20 个 shots，每项包含 title、text 和 inputs。后续配音按分镜顺序取 text，渲染按每项 inputs 计算，不从网页当前滑块位置推断。examples/narrated.json 仅作格式示例。旧版不带分镜的作品仍可预览和导出。

### 对话中的能力边界

0.2.1 在 interactive.preview 的 chat_document 中声明可操作项与可观察结果。copy 展示写入后的物理页数和修改可见性，projectile 仅模拟平抛。题目文字不会改变控件。宿主传递能力说明，模型判断是否满足用户目标。更新说明后需重新打包并在宿主中核对新版本，旧提案仍绑定原能力摘要。
