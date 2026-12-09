# Banana2UI

One conversational Agent Skill for websites and WeChat Mini Programs. The agent shows three visual directions in chat and waits. Your decision, including feedback such as “B’s layout with A’s artwork”, travels with the project.

[中文](README.md) · [Download the skill](https://github.com/yybscjh123/Banana2UI/releases/latest) · [Web examples](https://yybscjh123.github.io/Banana2UI/review.html) · [Mini Program examples](https://yybscjh123.github.io/Banana2UI/market.html)

![Three design directions for a fictional ferry service](docs/web.png)

## Install

```sh
npx skills add yybscjh123/Banana2UI --skill banana2ui
```

Or copy [skills/banana2ui](skills/banana2ui) into `~/.agents/skills/` for Codex or `~/.gemini/config/skills/` for Antigravity. Start a new conversation. The included helpers use Node 22+ without npm dependencies. No dashboard, MCP server or API key is required for the local prototype route.

> Use $banana2ui to redesign the booking flow in our web app and WeChat Mini Program. Show me three directions with the same route, date and primary action. Wait for my choice before changing production code.

The agent can use the Google Gemini API with Nano Banana 3, the Antigravity CLI, its own permitted tools or local HTML prototypes rendered with Chromium. The cloud routes can consume quota. Send only approved content. The CLI checks basic file properties, rejects identical drafts, hashes reviewed inputs and records the user's selection. A separate agent can read the decision and reference images later. Visual quality and actual consent remain the agent's responsibility.

## Try a local example

```sh
node skills/banana2ui/scripts/banana.mjs present examples/nami
node skills/banana2ui/scripts/banana.mjs context examples/nami
node --test tests/*.test.mjs
```

The [optional Studio](docs/studio.md) adds screenshot comparison and static design exports. Run it with `node server.mjs`. The included agent instructions are written in Chinese and direct the agent to reply in the user's language.

The web examples use two images generated with Antigravity (underlying model unconfirmed) and one local HTML render. WeChat examples are browser previews, not device-tested builds. Google API calls were tested with fixtures, not a live API key.

Code is [MIT licensed](LICENSE). Bundled IBM Plex fonts use [SIL OFL](studio/OFL.txt). Generated images remain subject to applicable provider terms.
