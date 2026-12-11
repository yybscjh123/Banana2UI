# Studio 使用说明

[Product UI Design](../skills/product-ui-design/SKILL.md) 是对话设计入口。Product UI Design Studio 用于手工检查布局、管理图层或导出代码。

![拖动设计稿图层、修改文字、选择导出格式](studio.png)

## 本地运行

在仓库根目录执行 `node server.mjs`，打开 http://127.0.0.1:4173 。本地服务只监听回环地址。可用 PORT 更换端口。

- 免密钥模式可以导入 PNG、JPEG 或 WebP，按留白识别图片区域并裁切为位图层。照片或满版背景可能只得到一层。可手动将切片改成文字、矩形或按钮。它不做本地 OCR。
- 使用 AI 时先在当前 shell 的环境变量中设置 GEMINI_API_KEY，再启动本地服务。切勿将密钥写入浏览器脚本、仓库或截图。公开静态演示不提供模型代理。
- “生成设计稿”发出一次 Nano Banana 3 请求。“识别组件”会把当前参考图发给 Gemini 3.8 Flash，识别为文字、按钮、位图和矩形。“拆分透明图层”会把参考图发给 Nano Banana 3，尝试获取多张带透明通道的位图。结果可能有偏差，请目测。关闭等待窗口不保证免除已发起请求的费用。
- 图片输入上限为 16 MB，长边超过 2400 像素时缩小。原稿导入时透明区域以白底合成。编辑历史保存在当前页面内存，刷新后不保留，请及时导出。

## 对比与导出

“对比”在浏览器内栅格化当前图层，或接受同尺寸实现截图。热图显示归一化 RGB 绝对误差。自动对齐尝试让各图层在横纵各 8 像素以内平移，只有重绘后总体误差变小时才应用。上传外部截图时只比较，不改外部代码。复杂文字、材质和布局无法靠平移纠正。建议在近期 Chrome 中操作。

导出 ZIP 包含图片、tokens.json 和选定格式。HTML 可直接打开，React 和 Vue 文件可放入相应项目，微信目录提供 app.json、WXML、WXSS、JS 和预览工程配置。设计按单屏比例缩放，主要用于还原视觉与交接。正式产品仍需实现响应式重排、可访问性、业务数据与按钮行为，并在真实设备验证。

## 本地验证

```sh
node --test tests/*.test.mjs
node scripts/demos.mjs
```

浏览器集成测试需要单独安装 Playwright、Chrome 与 unzip。执行 `node tests/browser.mjs`，也可将 PLAYWRIGHT_MODULE 设为本地 Playwright ESM 入口的绝对路径。测试会启动临时服务，清空该子进程的 Gemini 密钥，并在结束时移除测试下载。
