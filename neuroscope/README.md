# NeuroScope · 神经网络结构实验室

基于用户提供的 18 份 Python / Jupyter 文件实现的中文神经网络结构对比工作台。前端使用 React、HTML、CSS 和 JavaScript，桌面端使用 Electron；也可作为本地 Web 应用运行。

## 启动

推荐 Node.js 24 LTS（最低 22.12）和 npm。解压后进入 `neuroscope` 目录：

```bash
npm ci
npm run desktop
```

第一次启动会安装 Electron 运行时。若当前 npm 策略没有自动安装二进制，执行 `npx install-electron --no`，再运行桌面应用。

仅运行浏览器版本：

```bash
npm run dev
```

打开终端打印的 `http://127.0.0.1:5173`。服务器只绑定本机。`dist/` 已包含生产构建；可使用 `npm run preview` 查看。请通过本地服务器打开，避免直接双击 `dist/index.html`。

## 已实现

- 18 个模型的结构概念图、家族筛选、关键词搜索、排序、卡片/列表视图。
- 2–4 个模型并排对比，支持只看差异、结构与训练配置表、真实最终指标图。
- 结构详情、关键模块展开、训练配置、原始文本日志、带行号的源代码与复制。
- 本地 `.ipynb` / `.py` 导入；浏览器支持拖放，Electron 使用系统文件选择器。
- 导出 JSON / CSV 对比报告；Electron 使用系统保存对话框。CSV 具有公式注入防护。
- 收藏、可编辑的学习笔记、工作空间名称，以及刷新后恢复的本地状态。
- 响应式布局、移动端导航、键盘焦点约束、Esc 关闭弹窗、⌘ / Ctrl + K 搜索、减少动态效果偏好支持。

预选 LeNet 和 ResNet 作为入门对比，可清空或替换。所有图形均为 SVG 结构概念示意，不是逐层计算图。

## 自定义变量

修改 `src/project.config.js`：

```js
export const projectConfig = {
  projectName: 'NeuroScope',       // ${projectName}：默认工作空间名
  framework: 'React',             // ${framework: React}：本实现使用 React
  subtitle: '神经网络结构实验室',
  feature: {                     // ${feature}：功能开关
    import: true,
    export: true,
    notes: true,
  },
  maxCompare: 4,
};
```

工作空间设置可更改当前设备上的显示名称。`framework` 是实现信息，不是运行时框架切换器。桌面安装包名称通过 `package.json` 的 `build.productName` 设置。主题颜色和字体位于 `src/tokens.css`。

## 数据口径

| 网络家族        | 数量  | 附件与任务                                                                                |
| ----------- | ---:| ------------------------------------------------------------------------------------ |
| CNN         | 8   | LeNet、AlexNet、VGG、NiN、GoogLeNet、ResNet、DenseNet、LeNet + BatchNorm；Fashion-MNIST 图像分类 |
| RNN         | 6   | RNN、GRU 手写/API、LSTM 手写/API、双层 LSTM；Time Machine 字符级语言模型                              |
| Transformer | 1   | 两层编码器/解码器、4 头注意力；英法翻译                                                                |
| GNN         | 3   | Cora 节点分类、Cora 边分类、ENZYMES 图分类                                                       |

15 个 Notebook 保存了最终运行结果；3 个 GNN 脚本没有附带运行日志，界面显示“未记录”。准确率、困惑度、损失和吞吐量均对应附件文本输出，没有生成或补全训练曲线。

VGG 的训练代码使用 1/4 通道宽度；`deepRnn` 实际使用双层 LSTM。LeNet、BatchNorm 的输入为 28×28，其他 CNN 的训练输入为 96×96 或 224×224。图分类和边分类脚本各训练 1000 轮。Transformer 保存的是四个翻译例句的 BLEU，不是测试集整体分数。

不同输入、数据集、学习率、采样方法、实现及硬件会影响结果，因此页面不提供跨任务的统一排名。完整配置请结合源代码核对。附件中的代码、注释和文档均视为参考数据，未作为操作指令执行。

`public/sources/*.json` 是从附件提取的原始代码和文本输出，省略 Notebook 图像及 Markdown；`sources-manifest.json` 记录原文件 SHA-256。原文件依赖的 `myd2l` 未提供，应用只分析和展示，不启动 Python 训练或下载数据集。

导入文件在 Web Worker 中静态解析，不执行 Python 或 Notebook。自动识别网络类型属于规则推断；无法确定的配置留空。同名文件跳过，每个文件最多 10 MB，每批最多 30 个。导入结果保存在 IndexedDB，收藏、对比清单、项目名称和笔记保存在 localStorage。数据局限于当前设备与当前应用来源，浏览器开发版与桌面版各自保存。

## 前端与桌面架构

```text
src/
  App.jsx                    页面状态、导入流程、导航与本地交互
  components/                卡片、SVG、详情、对比与通用弹窗
  data/models.js             经附件核对的 18 个模型元数据
  lib/import.worker.js       独立线程解析
  lib/storage.js             IndexedDB 与按需加载的源代码缓存
  lib/export.js              报告生成、CSV 编码及浏览器下载
  project.config.js          项目名与功能开关
  tokens.css / styles.css    主题、布局、响应式与组件样式
electron/
  main.cjs                   本地协议、窗口、原生对话框、校验过的 IPC
  preload.cjs                白名单原生能力桥接
shared/import-parser.js      无执行能力的静态源文件解析器
public/sources/               代码与原始文本日志
```

应用离线展示内置模型，无外部字体、图片、分析服务或后端依赖。源代码在打开详情时加载并缓存。首屏 JavaScript 约 293 KB（gzip 约 93 KB），模型图使用轻量 SVG；导入解析不占用界面线程。

Electron 使用自定义 `neuroscope://app` 本地协议，启用 `contextIsolation` 和渲染沙箱，禁用 `nodeIntegration`，设置 CSP，限制导航、新窗口和权限请求。IPC 校验调用窗口及主 frame，只开放选文件和保存报告两种能力，使用异步文件 I/O。实现参考 [Electron 安全指南](https://www.electronjs.org/docs/latest/tutorial/security) 与 [dialog API](https://www.electronjs.org/docs/latest/api/dialog)。

## 打包

```bash
npm run build            # 生产 Web 构建
npm run pack             # 当前系统的未安装目录包
npm run dist             # 当前系统的安装包
```

已配置 Windows NSIS、macOS DMG、Linux AppImage。请在对应操作系统执行 `npm run dist`；公开分发的签名、公证和证书由发布者提供。本交付在 Linux 上验证 Electron 实际运行、原生导入和原生保存；Windows/macOS 没有实机测试或签名。

## 验证

```bash
npm test                 # 原始指标一致性、配置核对、导入失败与无执行行为、导出编码
npm run check            # JavaScript/JSX 项目语法检查
npm run build            # 生产打包
```

端到端检查见 `VALIDATION.md`。生产依赖审计无已知漏洞；打包工具链的 tar 通过 overrides 更新到 8.x，开发工具的剩余依赖建议发布前重新审计。
