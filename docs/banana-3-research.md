# Nano Banana 3 怎么用于网页和微信小程序

2026 年 12 月 9–11 日核对。下表记录文档和他人实验的证据强度。仓库测试用合成像素和模拟服务响应验证工具，不能证明某个账号已经开放了模型。

## 官方资料能确认什么

| 资料 | 影响设计的决定 |
| --- | --- |
| [Antigravity 发布说明](https://antigravity.google/blog/nano-banana-3/) | 正在逐步开放内置出图。可用品牌图、产品截图、色值和字体名约束风格。宿主能调用出图工具不代表每次都可选择型号或覆盖完整 API。 |
| [Google Cloud 开发示例](https://cloud.google.com/blog/topics/developers-practitioners/devs-guide-to-nano-banana-3) | 多图可以各管一个变量。视频可提供镜头和步骤线索，网页或图片搜索可补充现实地点依据。只有实际接口支持、资料允许外发时才用。 |
| [Google Cloud 提示词指南](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana) | 先用获准的源图固定主体和机位，续改只提一个对象及要保留的区域。用参考图生成变体，定稿后才按交付需要放大。 |
| [Google Cloud 最佳实践](https://docs.cloud.google.com/gemini/platform/models/capabilities/gemini-image-generation-best-practices?hl=en) | 先约束光线、镜头、空间层次。逐图说明用途，轻改时只写变化和保留项。大幅改构图才重新定画幅。草稿先低分辨率，密集文字和拆层再用较高规格。 |
| [Gemini API 示例](https://ai.google.dev/gemini-api/docs/image-generation) | 脚本按 Interactions 接口组装，蒙版分底图与遮罩两个角色。分层 SVG 是独立单轮操作，不能在该步混入搜索或会话续接。 |
| [分层 SVG](https://docs.cloud.google.com/gemini/platform/models/capabilities/svg-layering) 与 [透明图和位图拆层](https://docs.cloud.google.com/gemini/platform/models/capabilities/transparent-images) | 编辑标题用带文字节点的混合 SVG。挪动实物用透明前景和补全背景。保留真实控件和原始品牌件。 |

## 社区教程与反例

- [EditableImage 的海报与 SaaS 实测](https://editableimage.com/guides/nano-banana-3-layered-svg)是服务商自测。其海报得到六个活文字节点，同时嵌入两张位图，拆层后画布大小也变了。验收要查实际字形、文件大小和画布，不能从后缀推断纯矢量。
- [Gaurav Tiwari 的逐轮改稿](https://gauravtiwari.org/nano-banana-3/)展示同一画面换词、换色和本地化，同时记录拆层重叠后杯子偏移。由此加了 stack 和 diff 两种对照。像素差只定位风险，插值、压缩和色彩管理也会产生差异。
- [雷科技中文实验](https://www.leikeji.com/article/81043)里标题和日期基本可读，但指定底色存在偏差，图解需要事实校对。要求前端按数据和精确色值渲染，先校文案再判断风格。
- [Nate Herk 教程的文字整理](https://aihow.tv/en/use-cases/build-layered-scroll-animated-websites-with-nano-banana-3-and-claude-c/)用商品照片分层，令文字从主体后面穿过。这里借鉴景深构图，先静态复合，再检查移动端裁切、滚动中间帧和关闭动效后的阅读顺序。此处参考二手文字整理，未核验完整视频。教程声称可以像素对齐，另一位作者的复合实验说明需要逐图验证。
- [Hugging Face 社区教程](https://huggingface.co/blog/AIStudiooooo/how-to-use-nano-banana-3-to-create-native-transpar)值得借鉴的是同系列商品复用光向、机位和边缘留量。其第三方服务参数不作为 Google 接口约定。
- [一位用户的透明图测试](https://www.reddit.com/r/GeminiAI/comments/1yg6uzb/nano_banana_3s_8k_transparent_png_was_55_mb_so_i/)报告透明区域可能带冗余色彩数据，深底可见白边。[另一位用户的 Antigravity 反馈](https://www.reddit.com/r/google_antigravity/comments/1ygs7nd/nanobanana3_in_antigravity/)提到后处理去底。两者都是个案。分别检查交付体积、半透明边缘与工具来源，不据此推断普遍故障。

- [Adrian 的咖啡海报横测与茶饮品牌案例](https://x.com/i/article/2130916338944372736)报告同位三层导出及遮挡背景补全。复用母版、产品原件和画面准则，使活动图、周边图与界面一致。Alpha 相同比例不能证明轮廓或坐标相同。前端会对齐母版并核对产品标签。
- [知识猫的拆件实验](https://x.com/i/article/2130700199471517697)记录角色部件相对原稿缩放不一致，另收集网页重打光与 Flow 点选编辑。取透图锚点和静态复合办法。法线、深度与 2.5D 动画可用于特定页面，先测配准、首屏和设备开销。
- [Google Gemini 的 parallax Skill](https://github.com/google-gemini/demolab/tree/27dc19876c1fef740fbb01ca9b58ac01a5c2c75f/skills/nano-banana-parallax)提供可以查阅的实现。借用同画布三层、主体和文字分层、过渡边界截图、末行文字与短屏复查。Product UI Design 只在叙事需要时使用，分辨率和章节数随项目取舍。
- [AYi 的提示词整理](https://x.com/i/article/2130546846644744192)可作为中文速查。属于对官方指南的转述，具体参数仍按 Google API 核对。
- [Tobi 的品牌设计过程](https://x.com/i/article/2130403526232997888)从业务差异推出品牌规则和场景应用。可将批准的视觉母版、标记原件、字体与留白规则作为一份项目内品牌参考，再在网页、微信和 App 的实际插槽验证。

## 实现范围

[素材流程](../skills/product-ui-design/references/assets.md)列出本地命令，[可选 Gemini 接口](../skills/product-ui-design/references/gemini-assets.md)列出 API 命令。scene、mask、svg 走可选 API。stack 和 diff 只读本地像素。视频、联网检索、保存多轮会话与高倍放大仅给出选择条件，不由脚本自动发起。无密钥依然可以在宿主中描述构图、使用获准素材、制作可交互的三稿并在本地检查。
