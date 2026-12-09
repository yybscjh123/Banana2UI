# Nano Banana 3 的前端素材流程

[Google 官方功能介绍](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/) · [透明 PNG](https://ai.google.dev/gemini-api/docs/image-generation#generate-transparent-asset) · [分层](https://ai.google.dev/gemini-api/docs/image-generation#layer-decomposition) · [透明边缘建议](https://ai.google.dev/gemini-api/docs/image-generation#transparency-prompting-tips)

## 先分清哪些像素值得生成

- 商品、活动插画、空态物件、叙事前景适合透明素材。先定插槽尺寸、锚点、四周留白、光向和明暗底。能用一张独立主体配三种真实排版时，不必让模型重复画三遍同一件货。三稿仍需改变任务组织。
- 文案、按钮、状态、价格和读屏名称归组件。真实商品、认证和品牌标志优先使用有权使用的原件。不能用生成图冒充准确的实物证据。简单功能图标和折线图用项目矢量或代码。官方支持的 SVG、点选编辑等能力因产品而异，本脚本只请求栅格结果，不执行模型生成的 SVG 或脚本。
- 选中后想沿用 A 的插画配 B 的布局，先从 A 提取主体，再用 B 的约束重排。只改材质就传上一轮验收通过的透明图，保持镜头和轮廓。需要系列一致时，第一张传主体，第二张传获准的风格参照。指定色值做目标，关键品牌色仍由代码精确设置。
- 需要更换背景或做轻微景深时才拆层。背景、产品、前景按相同画布叠加。移动端各层共用一个裁切与缩放矩阵。必须逐层确认遮挡补全、次序、文字残留、轮廓及组合回放。无动效时仍能读完整信息。窄屏文案需要留白时重新安排主体和文字，不能拉伸对象。

## 默认先用内置生图

按[宿主选择](providers.md)在 Codex 或 Antigravity 中直接生成。下面的 S 是 scripts/assets.mjs 绝对路径。只要有现成图片，import 就能验证并产出同样的素材包，无需 API 密钥。Codex 调用反重力生成全新主体时，可直接用 agy 子命令，调用一次，成功后自动做像素检查。若用户只要求改现有图，不要通过文字重新生成整张。

```sh
node "$S" agy "$D/fruit" "单颗带萼片的红番茄，左上光，水粉笔触，四周透明留白"
node "$S" import "$D/checked" "$D/native-output.png"
```

## Google API 与本地检查

Node 22+，像素检查需要 Chromium，可设 CHROME_PATH。以下为独立示例，按需选一条。preview 只打印脱敏请求结构，**描述和本地路径仍可见**。先检查输入与授权，再把 preview 换成 send 使用 GEMINI_API_KEY，每次一个可能计费的请求，不自动重试。只能传明确批准的源图，最多两张，合计不超过 14 MiB。输入 PNG 或 JPEG，编辑透明图需 PNG。输出目录必须不存在。

```sh
node "$S" preview asset "$D/tomato" 1:1 1K "一颗沙瓤番茄，水粉笔触，左上光，四边留出十分之一透明空间"
node "$S" preview cutout "$D/fruit" 1:1 1K "仅取左侧的番茄，保留细茎" "$D/A-wechat.png"
node "$S" preview edit "$D/fruit-v2" 1:1 2K "仅将果实改为 #C83922，保留叶片和边缘" "$D/fruit/asset.png"
node "$S" preview layers "$D/scene" 16:9 2K "底层是摊位，主体是果篮，最前层是两片叶子" "$D/scene.png"
node "$S" inspect "$D/A-web.jpg" "$D/B-web.png"
node "$S" verify "$D/fruit/asset.png"
node "$S" import "$D/local-fruit" "$D/original.png"
```

- asset 新建，cutout 提取，edit 局改，均明确设置 response_format.background 为 transparent。为玻璃和柔影说明半透明区域，不给白底或纯色背景指令。不要要求模型画棋盘格。精细折射依赖原场景，换底后需检查。
- layers 只传一张图，选择匹配原图的画幅。保留默认背景策略，开启高思考等级，按 API 返回顺序收取 3–6 张同尺寸 PNG。第一张应完全不透明，后面每张需要实际透明区域。它们彼此对齐仍需肉眼确认，不能假定和输入分辨率一样。
- 支持画幅 1:1、16:9、9:16、3:4、4:3、2:3、3:2、4:5、5:4。脚本限 1K 或 2K。Antigravity 或其他渠道出图可用 import 原样打包。JPEG、全不透明的假透明图、全空图、缺失图层或尺寸不一致会被拒绝。收到 429 或权限失败时保留工作，不循环请求，不宣称已经生成。
- 查看 manifest.json 的尺寸、字节、SHA-256、透明度和主体范围。按 Google 建议把 alpha 小于 16 视为背景，bounds 是左上包含、右下不含。工具要求透明区域至少占 0.1%，这是工程筛查，靠边、极淡、特殊遮罩需结合实际用途复查。打开 proof.html 对比浅、深、暖底与叠层，放大看毛边、光晕、截断和内部破洞。未通过时改提示或来源，别把不透明底图当切片交付。
- 生产交付前给出来源、授权范围、实际用途、原始和展示尺寸、焦点、体积与失败占位。原图保留在草稿。网页使用带固有宽高的 img 和 object-fit:contain，装饰图 alt 为空。小程序用 image 和 mode="aspectFit"，实测包体后再决定尺寸与托管。缩放、转码或放入 CDN 后重新核对透明度。不要为展示素材强行新增 UI。
