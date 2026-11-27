# Chatly

Start anything in [Chatly](https://chatlyai.app) from Raycast: ask a question, turn selected text into slides, generate an image or a video, run deep research, find a past chat and keep an eye on long agent runs.

## Requirements

- The **Chatly desktop app** for macOS or Windows, signed in. The extension never talks to Chatly's servers: it hands every request to the app, which runs it with your plan and limits.
- No Raycast Pro needed.

Without the desktop app, the extension opens [Chatly on the web](https://chatlyai.app) instead (turn off **Web Fallback** in the preferences to disable that).

## Setup

1. Install and sign in to the Chatly desktop app.
2. In Chatly, open **Settings > Preferences > Desktop app** and turn on:
   - **Let other apps send messages**, so prompts are sent right away (otherwise Chatly fills the prompt box and you press send). Inline answers need it.
   - **Let launcher apps see my recent chats**, for Search Chats, Browse Artifacts, Search Projects, Run Skill, Search Prompt Library, Show Runs, the menu bar item and Copy/Paste Last Answer. Chatly then shares titles, ids and dates with launchers, never your messages (except the last reply, for Copy/Paste Last Answer).
3. The first time Raycast starts a chat, Chatly asks once whether to allow it.
4. Run **Check Chatly Status** to see what's working and fix the rest.

## Commands

| Group  | Commands                                                                                                                                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ask    | Ask Chatly, Ask Chatly Inline, Quick Ask, Ask About Selection, Ask About Clipboard, Ask About Files                                                                                                                                |
| Create | Create Slides, Generate Image, Generate Video, Write Doc, Build Sheet, Deep Research, Build Site, Make Music, Create Explainer Video, Create Chart, New Whiteboard, Create Resume, Draft Contract, Plan Trip, Create Ad, Run Skill |
| Find   | Search Chats, Browse Artifacts, Search Projects, Search Prompt Library, Open Chatly Page                                                                                                                                           |
| Follow | Show Runs, Menu Bar Runs (macOS), Copy Last Answer, Paste Last Answer                                                                                                                                                              |
| Set up | Manage Prompt Presets, Check Chatly Status                                                                                                                                                                                         |

Create commands take a prompt and options as arguments. Run one without a prompt to get a form with every option, including file attachments. Options such as models and aspect ratios come from your Chatly app, so they stay current.

Older Chatly versions still work: commands that need something the app doesn't support yet fall back to a new chat with the request spelled out, to Quick Ask, or to opening the right page.

### Prompt presets

Save prompts you use often in **Manage Prompt Presets**. Placeholders:

- `{selection}`: the text selected in the front app
- `{clipboard}`: the clipboard text
- `{argument}`: asked when you run the preset

Use **Create Quicklink** on a preset, a chat or a project to give it its own name and hotkey in Raycast.

## Suggested setup

- Add **Ask Chatly** to your fallback commands (Raycast Settings > Extensions, or **Add to Fallbacks** in its action panel), so anything you type in root search can go to Chatly.
- Hotkeys: **Ask About Selection** `⌥⇧A`, **Ask Chatly Inline** `⌥⇧Space`, **Search Chats** `⌥⇧C`.
- Aliases: `ca` for Ask Chatly, `cs` for Create Slides, `ci` for Generate Image.

## Preferences

- **Default Mode**: Flash, Pro, Ultra, or Chatly's own default.
- **When Starting a Chat**: send immediately, or only fill the prompt box. Every form has an action for the other choice.
- **Windows**: open chats in a new Chatly window.
- **Web Fallback**: use Chatly on the web when the app isn't installed.
- **Chatly Data Folder**: only for custom installs.

## For Chatly developers

`CONTRACT.md` describes the `chatly://` links and the files the desktop app shares with launchers.
