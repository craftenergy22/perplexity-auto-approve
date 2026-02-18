# Perplexity Auto-Approve GitHub Actions

⚡ Chrome extension that automatically approves Perplexity AI agent actions when working with GitHub repositories.

## What it does

When Perplexity AI agent performs GitHub operations (create files, push commits, create PRs, etc.), it asks for user confirmation before each action. This extension automatically clicks the "Approve" / "Allow" button, so you don't have to manually confirm every step.

## Features

- 🔄 **Auto-approve** — Automatically clicks approve/allow buttons on Perplexity AI
- 🎯 **GitHub-aware** — Only approves actions related to GitHub operations
- 📊 **Activity log** — Tracks all auto-approved actions with timestamps
- 🔔 **Notifications** — Shows a brief toast when an action is auto-approved
- ⏸️ **Toggle on/off** — Easily enable/disable from the popup
- 🧹 **Reset counter** — Clear statistics when needed

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/craftenergy22/perplexity-auto-approve.git
   ```

2. Open Chrome and go to `chrome://extensions/`

3. Enable **Developer mode** (toggle in top-right corner)

4. Click **Load unpacked** and select the cloned folder

5. The extension icon will appear in your toolbar

## Usage

1. Navigate to [perplexity.ai](https://perplexity.ai)
2. Start a conversation that involves GitHub operations
3. The extension will automatically approve agent actions
4. Click the extension icon to see stats and toggle on/off

## How it works

- Uses a `MutationObserver` to watch for new DOM elements on perplexity.ai
- Identifies approval buttons by `data-testid`, `aria-label`, and text content
- Validates the action context contains GitHub-related keywords
- Simulates a natural click event on the approve button
- Logs all actions for transparency

## Permissions

- `storage` — Save extension state and logs
- `host_permissions: perplexity.ai` — Inject content script only on Perplexity

## Icons

Add your own icon files to the `icons/` folder:
- `icon16.png` (16×16)
- `icon48.png` (48×48)
- `icon128.png` (128×128)

Or remove the icon references from `manifest.json` to use default Chrome icon.

## ⚠️ Disclaimer

This extension auto-approves actions without manual review. Use at your own risk. Make sure you trust the operations being performed before enabling auto-approve.

## License

MIT
