# Codex Images 2.6 实跑记录

2026-12-11 在 Codex 会话调用内置 `image_gen`，实跑虚构陶艺工作室 Kiln House。没有调用 Antigravity CLI、Gemini 或外部图片 API。工具返回实际文件，未公布 Sunburst 或 Flare 的具体变体。 [OpenAI 发布说明](https://openai.com/index/introducing-images-2-6/)

| 测试 | 实际结果 |
| --- | --- |
| 同题三稿 | 六张构思卡筛成三稿，分别突出工坊照片、场次对照、先选时段。三张 PNG 均为 1586×992，哈希不同。关键内容都在首屏。逐稿复核后通过 `check`、`present`、`context` 和离线选稿板。稿为静态概念，尚无预订功能。 |
| 透明商品素材 | 1254×1254 的蓝釉杯 PNG。实际解码检测到 1,100,671 个 Alpha 小于 16 的像素，约占 70.0%。画布外角及杯柄孔中均抽查到 Alpha 0，杯身中央一个采样点为 253，全图最大 Alpha 为 255。 |
| 基于原图局部改色 | 原图直接输入内置编辑。杯柄变为赭黄，蓝色杯身和砂色杯足仍可辨识，画布尺寸和透明通道保留。以覆盖杯柄的矩形作诊断区，区外 1,400,212 个像素中有 61,475 个的最大通道差大于 10，约占 4.4%。杯身纹理和边缘发生变化，要求逐像素锁定时要另选编辑方式和重新验收。 |

出稿在真实用户选择之前停止。这次验证覆盖 Codex 网页概念、独立透明素材和常规编辑，未调用 Antigravity 或 Google API，也未测微信和 App 真机。

[下载三稿、改图前后、提示词与诊断结果](https://github.com/yybscjh123/product-ui-design/releases/download/v0.3.1/codex-images-validation.zip)
