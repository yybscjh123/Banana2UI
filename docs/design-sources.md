# Product UI Design 的设计方法与取舍

这套工作流的起点是用户在聊天中看三稿，明确选定后再精修。它覆盖网页、微信小程序和 App。以下列出影响设计的资料、采用的机制、发生冲突时的判断。辅助代码独立实现，安装包不捆绑其他 Skill、案例库、字体库或用户记忆。

## 研究范围

以 24 个与界面直接相关的本机 Skill 为范围，另对勘同名版本与别名。分册审读了去重后的 874 份文档、脚本、参考数据与示例，共 335,652 行。重复派生记录做字段对勘，大表逐条核对或按等价字段分组。音频、字体二进制、商标原始图库及第三方运行库不在统计内。审读依据文本与代码，源脚本与对应应用未在本次审读中逐个运行。

| 参考 | 具体观察 | 在 Skill 中的处理 |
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

## 通读后加入的检查

| 发现 | 执行方式 |
| --- | --- |
| 三稿结构相同也能写出三套文案 | 每张候选填布局、首要内容和操作路径。任意两稿至少改变两个维度，再看原型。 |
| 静态长图和打勾标记难以证明真实操作 | 分别检查挂载、可见、可点和源码。小程序按真实入口、滚动和键盘复测。 |
| 前景 Alpha 会改变实际文字对比度，弹层可能挡住控件 | 浏览器探针合成简单纯色叠层，提示受遮挡的中心点。图片和渐变留给画面复查。 |
| 静态示例的时间标签与数据范围可能冲突 | 切时间范围后核对坐标轴、摘要和响应。 |
| 图标表可有码位重复。近方形可能是品牌主版，字体标签也不能保证字形或授权 | 按规范名称、变体字段和实际字体包核对，按目标尺寸、底色和语言验证。 |

## 模型能力如何改变交付

从批准的母版派生网页横图、微信竖图和多语物料。可选 API 增加多参考构图、精确蒙版与分层活字。复合对照可定位位图层偏移，蒙版对照可查保留区。文案、价格和交互由真实组件维护。 [Nano Banana 3 官方与社区案例](banana-3-research.md)

[脚本入口](../skills/product-ui-design/scripts/workflow.mjs) · [设计卡筛选](../skills/product-ui-design/scripts/design.mjs) · [图片检查](../skills/product-ui-design/scripts/pixels.mjs) · [素材与分层](../skills/product-ui-design/scripts/assets.mjs) · [对话工作流](../skills/product-ui-design/SKILL.md)
