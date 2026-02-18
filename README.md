# Claude Translator — Firefox Extension

A Firefox browser extension that provides instant AI-powered translation and text explanation using the Claude API. Select any text on a webpage, and get high-quality translations between English, Chinese, Japanese, and Korean — powered by Claude's advanced language understanding.

## ✨ Features

- **Context Menu Translation** — Right-click any selected text to translate to Chinese, English, or get a detailed explanation
- **Keyboard Shortcuts** — `Alt+C` to translate, `Alt+E` to explain — no mouse needed
- **Draggable & Resizable Popup** — Results appear in a floating panel you can move and resize freely
- **Dark Mode Support** — Automatically adapts to your system's color scheme
- **Multi-Model Support** — Choose between Claude Sonnet, Opus, or Haiku based on your speed/quality preference
- **Local Proxy Architecture** — Routes API calls through a local LiteLLM proxy server, keeping your API key secure and off the browser
- **Configurable** — Settings popup lets you change the proxy URL, model, and target language on the fly

## 🏗️ Architecture

```
┌──────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Firefox Browser  │────▶│  LiteLLM Proxy   │────▶│  Claude API     │
│  (Extension)      │◀────│  (localhost:8000) │◀────│  (Anthropic)    │
└──────────────────┘     └──────────────────┘     └─────────────────┘
       │
       ├── background.js   — Context menus, API calls, keyboard commands
       ├── content.js      — Popup UI rendering, drag/resize logic
       ├── popup.html/js   — Settings panel (model, proxy URL, language)
       └── styles.css      — Popup styling with dark mode support
```

**Why a local proxy?** The extension communicates with a local [LiteLLM](https://github.com/BerriAI/litellm) proxy server instead of calling the Anthropic API directly. This keeps API keys out of the browser, enables model routing, and allows rate limiting — a security best practice for browser extensions.

## 📸 Screenshots


| Feature | Preview |
|---------|---------|
| Context menu | *Right-click to translate or explain selected text* |
| Translation popup | *Floating, draggable result panel with copy button* |
| Settings panel | *Configure proxy, model, and target language* |

> 💡 **Tip:** Add actual screenshots to a `/screenshots` directory and update the links above.

## 🚀 Quick Start

### Prerequisites

- Firefox 109+ (Manifest V2)
- A local LiteLLM proxy server running (see [Setup Guide](#proxy-setup))
- An Anthropic API key configured in LiteLLM

### Installation

**Option 1: Temporary (for development)**

1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
2. Click **"Load Temporary Add-on"**
3. Select the `manifest.json` file from this directory

**Option 2: Permanent**

```bash
# Package as .xpi
cd claude-translator-firefox
zip -r ../claude-translator.xpi *
```

Then in Firefox: `about:addons` → ⚙️ → **"Install Add-on From File"** → select the `.xpi`

> **Note:** Unsigned extensions require Firefox Developer Edition or Nightly with `xpinstall.signatures.required` set to `false` in `about:config`.

### Proxy Setup

This extension requires a [LiteLLM](https://github.com/BerriAI/litellm) proxy server:

```bash
# Install LiteLLM
pip install litellm[proxy]

# Start the proxy with Claude models
litellm --model claude-3-5-sonnet-20241022 --port 8000
```

Make sure your `ANTHROPIC_API_KEY` environment variable is set before starting the proxy.

## ⌨️ Usage

| Action | Method |
|--------|--------|
| Translate to Chinese | Right-click → "翻译成中文" **or** `Alt+C` |
| Translate to English | Right-click → "Translate to English" |
| Explain text | Right-click → "解释这段文字" **or** `Alt+E` |

Keyboard shortcuts can be customized in Firefox: `about:addons` → ⚙️ → **"Manage Extension Shortcuts"**

## 🔧 Configuration

Click the extension icon in the toolbar to open settings:

| Setting | Default | Description |
|---------|---------|-------------|
| Proxy Server URL | `http://localhost:8000` | LiteLLM proxy address |
| Model | Claude 3.5 Sonnet | Choose Sonnet (balanced), Opus (best), or Haiku (fastest) |
| Target Language | Simplified Chinese | Supports: 简体中文, 繁體中文, English, 日本語, 한국어 |

## 📁 Project Structure

```
claude-translator-firefox/
├── manifest.json    # Extension manifest (Manifest V2, Gecko-specific)
├── background.js    # Service worker: context menus, API calls, command handling
├── content.js       # Content script: popup creation, drag/resize, message handling
├── popup.html       # Settings popup UI
├── popup.js         # Settings logic: load/save/test connection
├── styles.css       # Popup styles with dark mode and animations
├── icon.svg         # Extension icon
└── README.md
```

## 🛠️ Technical Details

- **Manifest V2** with Gecko-specific `browser_specific_settings` for Firefox compatibility
- **Message passing** between background script and content script for async translation flow
- **DOM-only rendering** — no frameworks, pure vanilla JavaScript
- **CSS animations** for smooth popup entrance (`slideIn`)
- **Drag & resize** implemented with mousedown/mousemove event listeners and boundary checking
- **Dark mode** via `prefers-color-scheme` media query
- **Clipboard API** for one-click copy of translation results

## 🤝 Contributing

Contributions welcome! Some ideas for enhancement:

- [ ] Streaming response support for long translations
- [ ] Translation history/cache
- [ ] Manifest V3 migration for Chrome compatibility
- [ ] Inline translation (replace selected text directly)
- [ ] Auto-detect source language

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
