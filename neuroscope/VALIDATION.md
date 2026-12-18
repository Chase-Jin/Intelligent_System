# 验证记录

验证环境：Linux x64、Node.js 24.21.0、React 19.3.1、Vite 8.4.2、Electron 45.7.0、Playwright 1.63.0。验证日期：2026-12-14。

## 已通过

- `npm test`：18 个模型与提取源文件一一对应；保存的准确率、困惑度、损失与吞吐量一致；GNN 训练轮数和批量大小与代码一致；损坏、空白、超大及不支持的导入文件被拒绝；导入不执行代码；导出保留 CSV 引号与公式转义，省略导入模型的原始代码。
- `npm run check` 与 `npm run build`：通过。生产主 JavaScript 约 293 KB，gzip 约 93 KB；无远程字体和资源。
- 浏览器：家族筛选、搜索与空状态、详情、原始日志、源代码、Esc 关闭、四模型选择上限、指标图、只看差异、JSON/CSV 下载。
- 本地状态：收藏、对比清单、项目名称、笔记刷新后保留；Worker 导入成功，IndexedDB 导入结果刷新后恢复；损坏的 Notebook 显示错误。
- 布局：1440、1024、768、390px 宽度；列表和卡片切换；移动导航；页面无横向溢出。宽表格在自身容器滚动。
- Electron 实际运行：自定义本地协议、18 个内置模型、按需源代码、原生选择文件到 Worker 导入、原生保存报告。自动化使用替代的系统对话框返回值，真实 IPC、文件读取与写入均执行。
- Electron 隔离：`sandbox=true`、`contextIsolation=true`、`nodeIntegration=false`；渲染层无 `window.require`。
- Linux 目录打包：electron-builder 26.18.0 构建成功；实际启动打包后的应用，重复验证源代码加载、Worker 导入和原生报告保存。
- 浏览器与 Electron 验证均未发现页面 JavaScript 错误。
- `npm audit --omit=dev`：0 个已知生产依赖漏洞。打包依赖 tar 已更新至 8.x；开发工具链仍有 11 个 moderate 审计项，涉及 electron-builder 的传递依赖，未强制替换其不兼容的主版本。

## 复现

```bash
npm ci
npm test
npm run check
npm run build
npx playwright install chromium
npm run test:ui
```

UI 测试会启动并关闭仅监听 127.0.0.1 的 Vite 服务器；请先关闭占用 5173 端口的开发服务器。测试截图与下载文件写入项目的 `work/`。

在带图形桌面的 Linux 上运行 `npm run test:electron`；无桌面的 Linux 可执行：

```bash
xvfb-run -a npm run test:electron
```

Electron 自动化测试为容器运行添加 `--no-sandbox`，仅用于此测试脚本；正常的 `npm run desktop` 不添加该启动参数，窗口配置的渲染沙箱保持启用。测试使用独立的 XDG 配置/缓存目录。

## 验证范围

Windows NSIS 和 macOS DMG 的打包配置已提供，但未在 Windows/macOS 实机运行或签名。没有重训 Python 模型、测量 GPU 性能或计算新的精度。结构图为关键思想示意，不宣称覆盖每一层的计算图。
