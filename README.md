# Product UI Design

**为网页、微信小程序和 App 做界面设计、素材、原型与实现验收。**

原项目名为 Banana2UI，现统一使用 Product UI Design。

[English](README.en.md) · [最新版安装包](https://github.com/yybscjh123/product-ui-design/releases/latest) · [Skill 源码](skills/product-ui-design/SKILL.md) · [网页三稿](https://yybscjh123.github.io/product-ui-design/review.html) · [小程序三稿](https://yybscjh123.github.io/product-ui-design/market.html)

> **你**　给社区菜市场做个微信小程序首页。用户晚上选菜，第二天早上自提。
>
> **Agent**　我做了三个方向。A 适合看图挑菜，B 适合照清单快速加购，C 适合想一次配齐晚餐的家庭。你想保留哪一种？

![社区菜市场的三种手机界面，分别采用大图双列、分类清单和套餐勾选](docs/wechat.png)

> **你**　选 B，保留 A 的食材插画，把明早自提时间再放大一点。
>
> **Agent**　沿用 B 的分类和清单，只替换食材图、调整时间层级。确认过的方向会保存在这个项目里。

你可以一直留在聊天窗口。选稿前，Agent 只处理草稿。选定后，它会根据你的委托精修，或进入现有项目写代码、检查实际渲染。浏览图片不会自动批准方案。

## v0.3.1 · Codex 默认使用 Images 2.6

- **首选 Codex 内置生图。** 三稿、透明素材和局部改图均可在 Codex 内完成。反重力仍可显式选择。 [实跑记录](docs/codex-images-validation.md)
- **方向待定时先想六种，只画三种。** Agent 先读真实任务、业务差异和上轮选择。已有方向或只需局部修改时直接进入对应工作。
- **共用品牌和素材，各端落地。** 网页检查响应式与键盘，小程序检查微信入口和导航，App 检查系统栏、返回、键盘和设备运行。可按任意组合出稿并选定同一个方向。
- **素材可分层、对位和复用。** 先定母版，再提取可编辑的独立资产。按任务选择现有素材、本地原型或图像工具；本地检查能读取 Alpha、尺寸与偏移。

[试试透明素材换底与加购](https://yybscjh123.github.io/product-ui-design/produce/) · [素材工作流](skills/product-ui-design/references/assets.md) · [设计方法与参考取舍](docs/design-sources.md)

![青禾菜场可交互商品示例，番茄是独立透明图，名称、价格、数量和操作由网页实现](docs/produce.png)

Nano Banana 3 可用多张参考锁定主体和构图，并按需生成透明图、做蒙版编辑、导出分层活字 SVG。图层叠回母版后能查实际偏移，图源不同也可用本地工具检查。 [Nano Banana 3 工作流与实测来源](docs/banana-3-research.md)

这张示例图由 Codex 内置生图工具生成。示例只在本页模拟加购，不提交订单。打开页面，可以切换番茄背后的三种底色。

## 安装一个 Skill

把下面这句话发给能操作本地文件的 Agent。

> 把本仓库的 skills/product-ui-design 安装为我的 Agent Skill，保留其中的 scripts、references 和 agents 目录。检查 Node.js 22+ 是否可用。

手动安装时，把整个 [product-ui-design 文件夹](skills/product-ui-design) 复制到对应位置。重新打开 Agent 会话以刷新技能列表。

| 使用位置 | 文件路径 |
| --- | --- |
| Codex 用户级 | `~/.agents/skills/product-ui-design/SKILL.md` |
| Antigravity App 与 CLI 用户级 | `~/.gemini/config/skills/product-ui-design/SKILL.md` |
| 支持 Agent Skills 的项目 | `.agents/skills/product-ui-design/SKILL.md` |

辅助脚本需要 Node.js 22+，没有 npm 运行时依赖。纯对话模式可使用 Agent 已有的生图和预览工具。无需启动网页服务或配置 MCP。

原 `banana2ui` 安装可迁移到新目录 `product-ui-design`，并更新指向旧目录的链接。已保存的 `brief.json`、选稿和复核记录继续可读。运行 `node skills/product-ui-design/scripts/workflow.mjs doctor` 可检查本机工具。

## 和 Agent 怎么说

- **单独做素材**　“用 Codex 内置生图给这页做一个透明商品主图，检查深浅底边缘，价格和加购按钮用真实组件。”
- **做网站**　“用 $product-ui-design 为一家渡轮公司设计查班次的首页。先让我看三稿。”
- **做 App**　“用 $product-ui-design 设计预约 App。保留现有底栏，重点做时间选择、确认和改期。给我看手势返回和键盘弹起的状态。”
- **同时做多个端**　“官网、微信小程序和 App 共用品牌与文案。分别优化网页的查找、小程序的分享落地和 App 的回访。”
- **保留已有品牌**　“不要换品牌色。三稿分别探索不同的信息结构和入口。”
- **接着上次做**　“接着昨天选的 C，把预约按钮上移，其他内容不动。给我前后对比。”
- **需要交付代码**　“按定稿接入现有 Vue 项目，检查手机端、键盘操作和空态。”

![同一个查船任务的三套网页稿，插画、班次优先、照片与票窗分栏](docs/web.png)

## 三稿有什么区别

[选稿方法](skills/product-ui-design/references/art-direction.md)会从专业构思、实际参考与跨界尝试各探索两个方向。按信息组织、视觉主次和主要操作筛掉雷同构思。Agent 固定同一组用户任务、内容和视口，改变信息顺序、构图、视觉素材和操作路径。只换颜色的方案会被要求重新构思。脚本能检查明显重复、缺图和比例，最终的可读性与差异仍需 Agent 看图判断。

| 环境 | 可以怎样出图 |
| --- | --- |
| Codex | 默认在会话中使用内置 Images 2.6，生成后查看实际文件 |
| Antigravity | 在反重力中使用现有工具，Codex 中可显式选择反重力 CLI |
| 已配置 Google API | 使用 `gemini-nano-banana-3` 生成初稿，选稿后可带参考图局部精修 |
| 已登录 Antigravity CLI | 通过 `agy` 调用内置生图工具，具体模型由运行环境决定 |
| 无密钥或额度不足 | 分别编写本地 HTML/CSS 原型，用 Chromium 截图，继续同一选稿流程 |

只在允许的服务与预算内调用模型。按逐张整屏出图时，每端每稿各是一张。单独制作一个物件再用代码排版，可以跨稿和跨端复用。单张补稿和基于原稿的精修可分别执行。云端会收到提示词，精修还会发送所用图片。密钥由本机环境变量提供。

## 工作原理

`DESIGN.md` 先写约束，`exploration.json` 放六张候选卡，`brief.json` 记录任务与入选三稿。`compare` 提醒检查结构相近的画面，`check` 绑定复查笔记与截图。Agent 运行 `present` 取得可直接附在对话中的图片路径。你明确选择后，`approve` 才会写入 `decision.json`。换一个 Agent 时，`context` 能读回所选设计、意见和参考图。脚本会核对文件指纹，避免误用已被替换的草稿。它不具备人类身份认证能力，Agent 仍须遵守用户的实际选择。

想看看内部流程，可以在仓库根目录用已有示例做一次不联网的演练。

```sh
B=skills/product-ui-design/scripts/workflow.mjs
node "$B" present examples/market
node "$B" context examples/market
node "$B" board examples/market
```

第三条命令生成可选的离线选稿板。点击图片放大，按 1、2、3 切换，Esc 回到总览。新轮次用 `init 轮次目录 web`、`wechat`、`app`、`all` 或 `web,app` 等组合。客户项目的选稿材料请保存在私有位置。

[出图工具](skills/product-ui-design/references/providers.md) · [网页落地](skills/product-ui-design/references/web.md) · [小程序落地](skills/product-ui-design/references/wechat.md) · [App 落地](skills/product-ui-design/references/app.md) · [精修与验收](skills/product-ui-design/references/finish.md)

## 可选工具和验证范围

[Studio](https://yybscjh123.github.io/product-ui-design/) 用于手动检查切片、图层、截图误差和代码导出。它独立于 Skill，日常对话无需打开。[运行说明与限制](docs/studio.md)

- 网页示例 A 和 C 为 Antigravity 实际生成的原图，未返回确切图像模型。B 和三份小程序示例均为原创 HTML/CSS 渲染。示例时刻、菜价与服务均为虚构。
- 已验证真实透明 PNG 合成、三种背景切换、数量与价格联动、六选三及复核记录。另验证了真实 Chromium 预览、选稿与跨进程恢复、代码导出和本地差异分析。Google API 使用模拟回复做契约测试，未用付费密钥验证。微信示例为浏览器视觉原型，未经过微信真机验收。
- 运行 `node --test tests/*.test.mjs` 执行离线测试。可选的 `node tests/assets-browser.mjs` 和 `node tests/browser.mjs` 需要 Playwright、本机 Chrome 和 unzip。

## 许可

代码与原创示例源码使用 [MIT](LICENSE)。IBM Plex 字体遵循 [SIL OFL 1.1](studio/OFL.txt)。生成图的使用仍需遵循对应服务条款。项目独立开发，与 Google、腾讯无隶属关系。
