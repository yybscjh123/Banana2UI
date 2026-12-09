# Banana2UI 的设计方法与取舍

这套工作流的起点是用户在聊天中看三稿，明确选定后再精修。它覆盖网站和微信小程序。以下列出影响设计的资料、采用的机制、发生冲突时的判断。辅助代码独立实现，安装包不捆绑其他 Skill、案例库、字体库或用户记忆。

## 研究范围

本次以 24 个与两端界面直接相关的 Skill 为范围，同时比对另一安装目录中的同名版本和别名。程序按内容去重，分段处理了 874 份文本、脚本、结构化数据及示例。其中包括 417 份 Markdown，未计入音频、字体、商标矢量图库及第三方运行库。按章节、函数、条件、测试、字段和数据行做索引，再重点读与 UI 决策、资源生产和验收相关的段落与实现。数量表示静态分析覆盖，不能理解为每份代码都已逐行人工审阅或执行。视频导出、配乐、演示文稿、后台部署及工具私有服务不属于这套 Skill。

| 参考 | 具体观察 | 在 Banana2UI 中的处理 |
| --- | --- | --- |
| 小程序design（花叔 Design 演化版） | directions、modules/miniprogram、modules/web、typography、polish-loop；learn.py 区分偏好与经验，design_lint.py 比较外观，ref_card.py 量化参考，mp_handoff.py 检查系统区域与包体 | 出稿前写业务约束，六选三，初稿一次复看，选后两轮。记忆按项目隔离，绘制与工程同看。55/45 实物构图按业务选用 |
| prototype | 命名差异轴、等尺度切换、独立试验、确认后整合 | 用真实首屏判断，交互差异决定选稿时做可点原型。保留草稿与选择，便于换 Agent |
| design-taste-frontend | draw.mjs 先检查素材可行性，区分操作界面与品牌页。inspect、probe、rules 将渲染测量和人工评图分开。库中有 202 条站点记录、58 种首屏和 185 个区段 | 按任务抽取合适的结构提示。没有真图时不把照片方案评为高分。用视觉边缘分布和浏览器探针查问题，保留人工判断 |
| ui-ux-pro-max | core.py 做领域检索，design_system.py 组合多域结果，reasoning_contract.py 限定条件和动作。产品与规则表各有 192 行 | 任务先于行业。以生鲜商店试查曾得到视频演示型页面，熟客采购更需要规格和连续加购。沿用共用规范与局部覆盖，放弃机械照搬首条推荐 |
| impeccable | new-work 区分新身份和延续，operate 允许密集数据，concept-seed 对候选引入外部变化，detector 区分静态与可见问题，asset-producer 分离素材与控件 | 在项目本地按轮次复现跨界构思。区分探索、局部调整、评审与实现。保留用户选稿权，不启动远程抽取、遥测、编辑器或钩子 |
| taste | extract.js 采集真实样式，四阶段由观察走到规律、取舍和反证 | 参考卡写出处、量值、机制、替代与成本。只借决策机制，截图不推断隐藏交互 |
| mobile-native、apple-design、emil-design-eng | 动态视口、精细指针与触屏、抓取点、释放速度、频率与中断 | 高频动作立即反馈，拖拽可逆，动画能被打断，缩放和非手势路径可用 |
| animate、animate-expo、animation-vocabulary | 动效目的、尺寸测量与中断、布局成本 | 沿用反馈与状态原则，平台代码分别实现，不将 Expo 依赖带入小程序 |
| find-animation-opportunities、improve-animations、review-animations | 区分建议、整改与复查，重看慢动作和取消路径 | 先评估动效是否必要，再按场景验收；纯评审不改代码 |
| ask-sonner、pick-ui-library | 通知生命周期和组件选型 | 错误就地可恢复，避免重复通知，现有组件优先 |
| logo-design、logo-studio-pro | identity-system、testing-checklist、svg_audit、logo_kit 强调轮廓、负空间、小尺寸与异色底 | 品牌真件优先，透明素材做明暗底和实际展示尺寸复核。不会把模型生成的位图标成矢量母版 |
| modern-web-guidance、vercel-react-best-practices | 浏览器原生语义、字体稳定性、资源加载和请求瀑布 | 关注对话框焦点、响应式图片、回退字形与并发，按既有技术栈验证 |
| CloudBase 的 ui-design、miniprogram-development、web-development | 先明确规范、真组件、路由、开发者工具和构建检查 | 保留业务与品牌约束，拒绝固定禁色或禁用系统字体的绝对规则，不引入云端依赖 |

## 模型能力如何改变交付

[Google 发布介绍](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)覆盖透明背景、对象级编辑、分层、参考一致性和画幅适配。技术实现按[图片 API](https://ai.google.dev/gemini-api/docs/image-generation)区分两类请求。透明单件明确要求透明输出，组合拆层保留不透明底。多次修订显式传入通过验收的素材，固定的文案、价格与交互仍由真实组件负责。当前不包含专门的矢量输出、点按遮罩和高倍放大接口。

[脚本入口](../skills/banana2ui/scripts/banana.mjs) · [设计卡筛选](../skills/banana2ui/scripts/design.mjs) · [图片检查](../skills/banana2ui/scripts/pixels.mjs) · [素材与分层](../skills/banana2ui/scripts/assets.mjs) · [对话工作流](../skills/banana2ui/SKILL.md)
