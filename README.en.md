# Product UI Design

Formerly Banana2UI.

Design websites, WeChat Mini Programs, and iOS or Android apps in chat. Start with an existing direction or compare three drafts when you need to choose. Your decisions, assets, and review evidence travel with the project.

[中文](README.md) · [Latest release](https://github.com/yybscjh123/product-ui-design/releases/latest) · [Skill source](skills/product-ui-design/SKILL.md) · [Web examples](https://yybscjh123.github.io/product-ui-design/review.html) · [Mini Program examples](https://yybscjh123.github.io/product-ui-design/market.html)

![Three design directions for a fictional ferry service](docs/web.png)

## v0.3.1 · Images 2.6 by default in Codex

Codex uses its native image tool for draft screens, transparent PNGs, and edits. Antigravity remains available as an explicit choice. [Live verification](docs/codex-images-validation.md)

Share the product task, content, and visual identity across platforms. Adapt navigation, layout, and verification to each device. Use [the asset workflow](skills/product-ui-design/references/assets.md) to preserve the canvas and alignment when extracting objects, editing a region, or reusing a finished visual. Existing assets, local prototypes, and permitted image tools all fit the workflow.

[Try the interactive example](https://yybscjh123.github.io/product-ui-design/produce/) · [Asset workflow](skills/product-ui-design/references/assets.md) · [Design sources and decisions](docs/design-sources.md)

![A transparent product illustration with live web controls](docs/produce.png)

The tomato was generated with the native Codex image tool. Change its background or quantity in the demo. The asset helper decodes actual alpha values in Chromium and produces a manifest and light, dark and warm background previews. The optional Gemini API route adds multi-reference scene composition, masks, and layered SVG. Local checks flag drift between a composite and its source and detect changes outside an edit mask. [Research notes](docs/banana-3-research.md) The Antigravity CLI bridge requests an image once and checks the result. Its backend model may be undisclosed.

## Install

Copy [skills/product-ui-design](skills/product-ui-design) into `~/.agents/skills/` for Codex or `~/.gemini/config/skills/` for Antigravity. Update any symlink from the previous `banana2ui` installation. Start a new conversation to load the name. The local helpers use Node 22+ and run without npm dependencies or an API key.

> Use $product-ui-design to redesign booking on our website, WeChat Mini Program, and Android app. Show three directions with the same route, date, and primary action. Wait for my choice before changing production code.

The agent can use the Google Gemini API with Nano Banana 3, the Antigravity CLI, its own permitted tools or local HTML prototypes rendered with Chromium. The cloud routes can consume quota. Send only approved content. The CLI checks basic file properties, rejects identical drafts, hashes reviewed inputs and records the user's selection. A separate agent can read the decision and reference images later. Visual quality and actual consent remain the agent's responsibility.

## Try a local example

```sh
node skills/product-ui-design/scripts/workflow.mjs present examples/nami
node skills/product-ui-design/scripts/workflow.mjs context examples/nami
node skills/product-ui-design/scripts/workflow.mjs doctor
node skills/product-ui-design/scripts/assets.mjs verify examples/produce/tomato.png
node --test tests/*.test.mjs
```

Start a new round with `init DIR app` for an app, `all` for all three platforms, or a target list such as `web,app`. Existing rounds that use `both` still mean web and WeChat.

[Web](skills/product-ui-design/references/web.md) · [WeChat Mini Programs](skills/product-ui-design/references/wechat.md) · [Apps](skills/product-ui-design/references/app.md) · [Review and handoff](skills/product-ui-design/references/finish.md)

The [optional Studio](docs/studio.md) adds screenshot comparison and static design exports. Run it with `node server.mjs`. The included agent instructions are written in Chinese and direct the agent to reply in the user's language.

The web examples use two images generated with Antigravity (underlying model unconfirmed) and one local HTML render. WeChat examples are browser previews, not device-tested builds. Google API calls were tested with fixtures, not a live API key.

Code is [MIT licensed](LICENSE). Bundled IBM Plex fonts use [SIL OFL](studio/OFL.txt). Generated images remain subject to applicable provider terms.
