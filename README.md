# Banana2UI

**只和 AI 对话，就能为网站和微信小程序看三稿、选方向、做精修。**

One Agent Skill for websites and WeChat Mini Programs. Compare three visual directions in chat, pick one, then refine and build.

[English](README.en.md) · [安装包](https://github.com/yybscjh123/Banana2UI/releases/latest) · [网页三稿](https://yybscjh123.github.io/Banana2UI/review.html) · [小程序三稿](https://yybscjh123.github.io/Banana2UI/market.html) · [Skill 源码](skills/banana2ui/SKILL.md)

> **你**　给社区菜市场做个微信小程序首页。用户晚上选菜，第二天早上自提。
>
> **Agent**　我做了三个方向。A 适合看图挑菜，B 适合照清单快速加购，C 适合想一次配齐晚餐的家庭。你想保留哪一种？

![社区菜市场的三种手机界面，分别采用大图双列、分类清单和套餐勾选](docs/wechat.png)

> **你**　选 B，保留 A 的食材插画，把明早自提时间再放大一点。
>
> **Agent**　沿用 B 的分类和清单，只替换食材图、调整时间层级。确认过的方向会保存在这个项目里。

你可以一直留在聊天窗口。选稿前，Agent 只处理草稿。选定后，它会根据你的委托精修，或进入现有项目写代码、检查实际渲染。浏览图片不会自动批准方案。

## v0.2 · Codex 和 Antigravity 共用

- **先想六种，只画三种。** Agent 先读业务、已有品牌与上轮选择，构思六张卡，选三张做成真实初稿。每稿看图检查，等你决定后再精修两轮。跨项目不共享客户反馈。
- **默认使用当前 Agent 的内置生图。** Codex 也能通过本机 `agy` 调用 Antigravity 生成整稿或透明素材。需要精确指定模型、透明参数或分层时，可显式启用 Google API。普通使用无需单独购买 API 密钥。
- **把插画做成可复用的素材。** 单个商品可独立换底、换排版，文字与按钮仍然能改、能点。脚本实际解码像素，检查透明度、裁切边界与体积，输出三种底色的预览和素材清单。

[试试透明素材换底与加购](https://yybscjh123.github.io/Banana2UI/produce/) · [素材工作流](skills/banana2ui/references/assets.md) · [设计方法与参考取舍](docs/design-sources.md)

![青禾菜场可交互商品示例，番茄是独立透明图，名称、价格、数量和操作由网页实现](docs/produce.png)

这张示例图由 Codex 内置生图工具生成。示例只在本页模拟加购，不提交订单。打开页面，可以切换番茄背后的三种底色。

## 安装一个 Skill

把下面这句话发给能操作本地文件的 Agent。

> 请从 https://github.com/yybscjh123/Banana2UI 安装 skills/banana2ui，保留其中的 scripts、references 和 agents 目录。检查 Node.js 22+ 是否可用，不修改我已有的其他技能。

也可以使用 Skills CLI。

```sh
npx skills add yybscjh123/Banana2UI --skill banana2ui
```

手动安装时，解压 [Release 中的独立 Skill 包](https://github.com/yybscjh123/Banana2UI/releases/latest)，将整个 `banana2ui` 文件夹放入对应位置。重新打开 Agent 会话以刷新技能列表。

| 使用位置 | 文件路径 |
| --- | --- |
| Codex 用户级 | `~/.agents/skills/banana2ui/SKILL.md` |
| Antigravity App 与 CLI 用户级 | `~/.gemini/config/skills/banana2ui/SKILL.md` |
| 支持 Agent Skills 的项目 | `.agents/skills/banana2ui/SKILL.md` |

辅助脚本需要 Node.js 22+，没有 npm 运行时依赖。纯对话模式可使用 Agent 已有的生图和预览工具。无需启动网页服务或配置 MCP。

升级时用同一份新版本替换原安装目录中的 Skill 文件。两个客户端可共享同一路径，也可以分别安装。运行 `node skills/banana2ui/scripts/banana.mjs doctor` 可检查本机工具。内置生图是否可用取决于当前会话和账号，CLI 可用也不保证还有生成额度。

## 和 Agent 怎么说

- **单独做素材**　“用反重力给这页做一个透明商品主图，检查深浅底边缘，价格和加购按钮用真实组件。”
- **做网站**　“用 $banana2ui 为一家渡轮公司设计查班次的首页。先让我看三稿。”
- **同时做两端**　“官网和微信小程序一起做。内容一致，分别考虑桌面操作和单手使用。”
- **保留已有品牌**　“不要换品牌色。三稿分别探索不同的信息结构和入口。”
- **接着上次做**　“接着昨天选的 C，把预约按钮上移，其他内容不动。给我前后对比。”
- **需要交付代码**　“按定稿接入现有 Vue 项目，检查手机端、键盘操作和空态。”

![同一个查船任务的三套网页稿，插画、班次优先、照片与票窗分栏](docs/web.png)

## 三稿有什么区别

[选稿方法](skills/banana2ui/references/art-direction.md)会从专业构思、实际参考与跨界尝试各探索两个方向。Agent 固定同一组用户任务、内容和视口，改变信息顺序、构图、视觉素材和操作路径。只换颜色的方案会被要求重新构思。脚本能检查明显重复、缺图和比例，最终的可读性与差异仍需 Agent 看图判断。

| 环境 | 可以怎样出图 |
| --- | --- |
| Codex 或 Antigravity | 优先调用会话内置生图工具，按实际能力出图与验收 |
| 已配置 Google API | 使用 `gemini-nano-banana-3` 生成初稿，选稿后可带参考图局部精修 |
| 已登录 Antigravity CLI | 通过 `agy` 调用内置生图工具，具体模型由运行环境决定 |
| 无密钥或额度不足 | 分别编写本地 HTML/CSS 原型，用 Chromium 截图，继续同一选稿流程 |

只在允许的服务与预算内调用模型。使用逐张整屏 render 时单端三次，双端六次。单独生成一个物件再用代码排版，可以跨稿和跨端复用。单张补稿和基于原稿的精修可分别执行。云端会收到提示词，精修还会发送选中图片。请先移除敏感信息。密钥由本机环境变量提供，切勿写入项目。

## 工作原理

`DESIGN.md` 先写约束，`exploration.json` 放六张候选卡，`brief.json` 记录任务与入选三稿。`compare` 提醒检查结构相近的画面，`check` 绑定复查笔记与截图。Agent 运行 `present` 取得可直接附在对话中的图片路径。你明确选择后，`approve` 才会写入 `decision.json`。换一个 Agent 时，`context` 能读回所选设计、意见和参考图。脚本会核对文件指纹，避免误用已被替换的草稿。它不具备人类身份认证能力，Agent 仍须遵守用户的实际选择。

想看看内部流程，可以在仓库根目录用已有示例做一次不联网的演练。

```sh
B=skills/banana2ui/scripts/banana.mjs
node "$B" present examples/market
node "$B" context examples/market
node "$B" board examples/market
```

第三条命令生成可选的离线选稿板。点击图片放大，按 1、2、3 切换，Esc 回到总览。交付材料含原始图片，客户项目请保存在私有位置。

[出图配置](skills/banana2ui/references/providers.md) · [网页落地](skills/banana2ui/references/web.md) · [小程序落地](skills/banana2ui/references/wechat.md) · [精修与验收](skills/banana2ui/references/finish.md)

## 可选工具和验证范围

[Studio](https://yybscjh123.github.io/Banana2UI/) 用于手动检查切片、图层、截图误差和代码导出。它独立于 Skill，日常对话无需打开。[运行说明与限制](docs/studio.md)

- 网页示例 A 和 C 为 Antigravity 实际生成的原图，未返回确切图像模型。B 和三份小程序示例均为原创 HTML/CSS 渲染。示例时刻、菜价与服务均为虚构。
- 已验证真实透明 PNG 合成、三种背景切换、数量与价格联动、六选三及复核记录。另验证了真实 Chromium 预览、选稿与跨进程恢复、代码导出和本地差异分析。Google API 使用模拟回复做契约测试，未用付费密钥验证。微信示例为浏览器视觉原型，未经过微信真机验收。
- 运行 `node --test tests/*.test.mjs` 执行离线测试。可选的 `node tests/assets-browser.mjs` 和 `node tests/browser.mjs` 需要 Playwright、本机 Chrome 和 unzip。

## 许可

代码与原创示例源码使用 [MIT](LICENSE)。IBM Plex 字体遵循 [SIL OFL 1.1](studio/OFL.txt)。生成图的使用仍需遵循对应服务条款。项目独立开发，与 Google、腾讯无隶属关系。
