<div align="center">

<img src="docs/logo.png" width="240" alt="Clue logo: an amber ball of yarn on midnight blue">

# Clue - Nervous System for AI

**See what your Claude agents know. Then change it.**

One live map of every Markdown file your agents read. On macOS, Linux and Windows.

```bash
npx @justbiar/clue
```
<sub>Requires Node.js 22+.</sub>

[![npm](https://img.shields.io/npm/v/@justbiar/clue.svg)](https://www.npmjs.com/package/@justbiar/clue)
[![Tests](https://github.com/justbiar/clue/actions/workflows/test.yml/badge.svg)](https://github.com/justbiar/clue/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-f0a030.svg)](LICENSE)
![macOS, Linux, Windows](https://img.shields.io/badge/macOS%20%7C%20Linux%20%7C%20Windows-23273a.svg)
![Zero dependencies](https://img.shields.io/badge/npm_dependencies-0-23273a.svg)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-4caf7d.svg)](CONTRIBUTING.md)
[![Sponsor](https://img.shields.io/badge/Sponsor-❤-ea4aaa.svg)](https://github.com/sponsors/justbiar)

[Install](#install) · [Features](#what-you-can-do) · [Privacy](#privacy) · [Contribute](#contribute) · [Sponsor](https://github.com/sponsors/justbiar) · [Türkçe](README.tr.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/demo-dark.webp">
  <img src="docs/demo-light.webp" width="100%" alt="Short demo: Claude reads, writes and erases files on the map, then a file is dragged from Always loaded to Hidden and the token estimate drops">
</picture>

</div>

## Why

It starts with one `CLAUDE.md`. Then come `AGENTS.md`, rules, notes and a memory folder. A few weeks later nobody can say:

- which files Claude loads when a session starts
- which ones it opens only when it needs them
- which ones no rule mentions at all

Clue shows all three and lets you change the answer by dragging a file. The name comes from *clew*, the ball of thread that led Theseus out of the labyrinth.

## What you can do

### See what is where

Every folder that contains Markdown is an agent. The Overview shows what each one loads, and points out trouble: agents that start without rules, broken links, files over the line limit you set.

<img src="docs/overview.webp" width="100%" alt="Overview page: four agents, each with a bar of always loaded, read when needed and not mentioned files">

### Decide what an agent sees

Drag a file between **Always loaded**, **Read when needed** and **Hidden**. Set which one Claude should consider first. Each always-loaded file shows its lines and an estimated token count, so you know what a session costs before you type a word.

<img src="docs/agent.webp" width="100%" alt="Agent page with three columns: Always loaded, Read when needed, Hidden">

The same page lists the agent's skills, hooks and MCP servers, and whether each comes from the project or from your global setup.

<img src="docs/tools.webp" width="100%" alt="Skills, hooks and MCP servers of an agent, each marked Project, Only you or Global">

### Watch Claude work

The map follows your open Claude Code sessions. When an agent touches a file, the thread between them glows and a small sign above the file says what is happening:

- **Reading**: a magnifying glass moves over the lines
- **Writing**: a pencil, with the number of lines added and removed
- **Erasing**: an eraser, when the file is deleted or lines are only taken out

<img src="docs/map-actions.webp" width="100%" alt="The same moment in the Classic, Cute and Military styles: the agent reads PLAN, writes in NOTES and erases OLD-IDEAS">

Drag the dot on a file to an agent to load it, or cut the thread to hide it.

The pot shows who is working and with which model. Its logo is whoever is there: Claude, or Gemini (CLI or Antigravity desktop) or ChatGPT that you started in that folder, or both side by side. In a folder that is not on the map they get a pot of their own. Commands Claude left running in the background are counted on the pot too.

Switch the map to **Computer** to see where Claude is right now: files, Terminal and apps on one side, websites like X, YouTube, GitHub or Gemini on the other. The place it is using lights up. Click a place to see its last actions. It covers the last 24 hours of your Claude Code sessions. You see site names, file names, search words and Claude's own short notes, never full addresses or commands.

Prefer a different look? Open the map, press **Map style** at the top right and pick one:

- **Classic**: plain cauldrons and glowing threads
- **Cute**: a meadow with little bots
- **Military**: a pixel art camp with couriers
- **Underwater**: a lagoon with small divers, and the deep sea in the dark theme

In Cute, Military and Underwater they go to the file, read it and carry a page back. The light and dark theme is a separate setting, at the top right of the Overview. You can [add your own style](CONTRIBUTING.md#add-a-map-style).

<img src="docs/map-styles.webp" width="100%" alt="Two map styles side by side: cute bots around a smiling pot, and pixel art couriers around a field kitchen">

### Hand off when Claude hits its limit

On the map every agent is a cauldron that fills up with the context of its latest chat. Drag it onto **Gemini** or **ChatGPT** and the work goes on there, with the chat so far and the files Claude always loads. Open **See the exact text** to read everything that will be sent. You can leave out files, or the whole chat.

The other tool works in the same folder, so it can still open a file you left out.

It can also happen by itself, without a preview: pick a tool and a limit, 99% for example. When Claude gets there, the other tool takes over in the same chat. Automatic is off until you turn it on, and works for chats inside Clue. For chats in the Claude app or a terminal, Clue offers the hand off when the limit is hit.

You need [Codex CLI](https://github.com/openai/codex) for ChatGPT, and Antigravity CLI (`agy`) or [Gemini CLI](https://github.com/google-gemini/gemini-cli) for Gemini, signed in with your own account. Google closed Gemini CLI for personal accounts, so use Antigravity unless you have an API key or a work account.

<img src="docs/handoff.webp" width="100%" alt="Hand off window: Gemini is selected, with the list of files that go along and the automatic setting">

### Swarm mode

Set one goal and run up to 24 agents in rounds (parallel or sequential) until the goal is met or you stop them.

- Pick an engine and model per agent: Claude, Gemini (via Antigravity, including Claude models exposed by Antigravity), or ChatGPT (via Codex)
- Assign optional roles, run each agent on its own Git branch, and steer upcoming rounds with notes
- Agents coordinate through a shared board (with common secret patterns masked out) while live tool actions stream in the feed
- Add or remove agents mid-run, or restart a finished swarm with the same team
- **Automatic rate-limit handoff:** if one engine hits a rate limit mid-round, Clue hands that agent off to another installed engine and keeps the swarm moving

### Edit files where they live

Click a paragraph and write. Nothing is imported or copied into a database. Type `[[` to link to another file. Move a file and the links to it are updated. Go back to an older version from History.

<img src="docs/editor.webp" width="100%" alt="Editing a CLAUDE.md file, with the files it links to listed below">

### Keep your chats in order

Your Claude chats and Code sessions in one list. Search, archive, move a session to another folder, or continue a copy of it inside Clue.

<img src="docs/chats.webp" width="100%" alt="Chat list with the Move to folder menu open">

### And also

- Load one rule in several agents. Edit the original and every copy follows
- Ask Claude about your rules in a read-only chat, or let it edit them
- Check my rules: see rules written twice, and let Claude look for two rules that contradict each other, with file and line. It can miss some
- Pick the exact model and effort level, attach files, or speak instead of typing
- Let Claude work in the agent's folder, on a new Git branch in a separate copy, or in the cloud.
- See the commands Claude runs in the background: what is still running, what failed, and the output
- Open one agent's own map: its Markdown files, code, terminal, websites and apps from the last 24 hours, with filters and a history for each
- See what Claude does to a file: a pencil writes, an eraser erases, with the number of lines
- Give agents, folders and files their own icons
- Light and dark theme, language, map style and shortcuts in the Settings page
- Command palette (<kbd>⌘</kbd> <kbd>K</kbd>) to jump between files, agents, pages and actions
- Saved Clue chats and image attachments, Short answer mode, and an in-app Update button
- English and Turkish. Clue follows your system language, or the one you pick on the Overview or Settings page

## Usage

See how much of your 5-hour and weekly limit is gone, how many tokens you used each day, and which model, agent and chat used them. Clue also shows what the same work would cost at API list prices. That is an estimate: with a subscription you do not pay it.

**Did Claude really use it?** lists the skills, plugins, MCP servers and hooks that ran, how often, and which installed ones never did. You can remove an unused one there: Clue asks first, moves a skill folder to the Trash, and removes a plugin or MCP server with Claude Code's own command. It also compares tokens per reply in the 14 days before and after the first run. Treat it as a hint, not proof, because the model or your work may have changed too.

Everything is counted on your computer from the records Claude Code and Codex keep. Codex tokens are shown without a cost.

## Install

### Try it in the browser

Works on macOS, Linux and Windows. You need [Node.js 22+](https://nodejs.org).

```bash
npx @justbiar/clue           # the folder you are in
npx @justbiar/clue ~/code    # every project in a folder
```

Your browser opens with the map. Stop it with <kbd>Ctrl</kbd> <kbd>C</kbd>. Add `--help` to see the options. Chatting with Claude inside Clue also needs [Claude Code](https://code.claude.com/docs).

Linux and Windows support is new. If something looks wrong, please [open an issue](https://github.com/justbiar/clue/issues). On Linux, deleting a file needs `gio` or `trash-cli`.

### Mac app

For a window of its own that shows the folders on your Desktop. You need macOS 13 or later, Node.js 22+, Claude Code and the Xcode command line tools (`xcode-select --install`).

```bash
git clone https://github.com/justbiar/clue.git
cd clue
./mac/kur.sh
```

This builds a self-contained `Clue.app` into `~/Applications` and puts a shortcut on your Desktop. You can move or delete the cloned folder afterward. Contributors who want code changes to take effect on restart without rebuilding can run `./mac/kur.sh --dev` instead.

**Update:** run `git pull` and `./mac/kur.sh`, then quit Clue and open it again.

### Shortcuts

In the browser on Linux and Windows, use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd> (and <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>S</kbd> for the sidebar).

| Keys | Action |
|---|---|
| <kbd>⌘</kbd> <kbd>K</kbd> | Command palette (files, agents, pages, actions) |
| <kbd>⌘</kbd> <kbd>N</kbd> | New file |
| <kbd>⌘</kbd> <kbd>S</kbd> | Save current file |
| <kbd>⌘</kbd> <kbd>1</kbd> – <kbd>⌘</kbd> <kbd>5</kbd> | Overview / Map / Usage / Background / Settings |
| <kbd>⌘</kbd> <kbd>[</kbd> / <kbd>⌘</kbd> <kbd>]</kbd> | Back / Forward |
| <kbd>⌃</kbd> <kbd>⌘</kbd> <kbd>S</kbd> | Show or hide the sidebar |
| <kbd>⌥</kbd> <kbd>⌘</kbd> <kbd>C</kbd> | Ask Claude |
| <kbd>⌃</kbd> <kbd>`</kbd> | Show or hide the terminal |
| <kbd>⌘</kbd> <kbd>B</kbd> / <kbd>I</kbd> / <kbd>E</kbd>, <kbd>Tab</kbd> | Bold, italic, inline code, indent in editor |
| <kbd>?</kbd> | List the shortcuts, outside a text field |

## How it works

Clue has no format of its own. It writes the settings Claude Code already understands:

| You choose | Clue writes |
|---|---|
| Always loaded | an `@path` line in the folder's `.claude/rules/defter.md` |
| Read when needed | removes that line, or adds an auto-loaded file to `claudeMdExcludes` |
| Hidden | a `Read` deny rule and `claudeMdExcludes` in `.claude/settings.local.json` |
| A rule from another folder | a synced copy in `.claude/rules/defter-ortak/` |

Good to know:

- Changes apply from the next Claude session.
- These settings are for Claude Code only. Other tools do not read them.
- **Hidden is not a safe.** If Claude searches a whole folder with a terminal command, it may still see parts of a hidden file. Do not keep passwords in Markdown.
- Token counts are a rough estimate (characters divided by four).

Under the hood: plain Node.js on the server, plain ES modules in the page, and on the Mac a thin Swift window around them. The code map is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

- The server listens on `127.0.0.1` only. There is no account and no telemetry.
- Your files stay in place. History and settings live in `~/Library/Application Support/Clue` on macOS, `~/.local/share/clue` on Linux and `%APPDATA%\Clue` on Windows.
- The chat panel runs your own `claude` command, so those messages go to Anthropic like any Claude Code session.
- Voice input uses Claude Code's own `/voice`. The microphone is on only while the button is red, the audio goes to Anthropic, and Clue never stores it. A cloud task runs on Anthropic's servers from the GitHub repository of that folder.
- A hand off sends the text you see in the preview, with the chat and the files you picked, to OpenAI or Google, through your own account there. Common key formats are blanked out first, but check for private details. Hidden files are left out, and the other tool is told not to open them.
- Chat lists come from files the Claude desktop app keeps on your Mac. Clue only reads them. "Archive in Claude too" adds a small marker next to the transcript.
- Those formats are undocumented, so a Claude update can break the chat lists until Clue catches up.

## Contribute

Clue is young and there is plenty to build: [your language](CONTRIBUTING.md#add-a-language), other agents such as Codex and Gemini, local models with Ollama, subagent management.

1. Pick an [open issue](https://github.com/justbiar/clue/issues). The ones labelled [`good first issue`](https://github.com/justbiar/clue/labels/good%20first%20issue) are small and self-contained.
2. Leave a comment so nobody else starts the same work.
3. Read [CONTRIBUTING.md](CONTRIBUTING.md) and open a pull request.

Bug reports and ideas count too. Names in the code are Turkish, but you do not need to know the language: the guide has a short glossary.

Thanks to [everyone who has contributed](https://github.com/justbiar/clue/graphs/contributors):

<!-- CONTRIBUTORS:START -->
<table>
  <tr>
    <td align="center" width="110"><a href="https://github.com/justbiar"><img src="https://avatars.githubusercontent.com/u/160464890?v=4&amp;s=96" width="48" height="48" alt="justbiar" /><br /><sub><b>justbiar</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/ernre"><img src="https://avatars.githubusercontent.com/u/143992711?v=4&amp;s=96" width="48" height="48" alt="ernre" /><br /><sub><b>ernre</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/PhysBY"><img src="https://avatars.githubusercontent.com/u/94881048?v=4&amp;s=96" width="48" height="48" alt="PhysBY" /><br /><sub><b>PhysBY</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/clsknsamet"><img src="https://avatars.githubusercontent.com/u/75090627?v=4&amp;s=96" width="48" height="48" alt="clsknsamet" /><br /><sub><b>clsknsamet</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/altunbaymirac"><img src="https://avatars.githubusercontent.com/u/261342478?v=4&amp;s=96" width="48" height="48" alt="altunbaymirac" /><br /><sub><b>altunbaymirac</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/gitchw"><img src="https://avatars.githubusercontent.com/u/61961591?v=4&amp;s=96" width="48" height="48" alt="gitchw" /><br /><sub><b>gitchw</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/Aeztrest"><img src="https://avatars.githubusercontent.com/u/157440515?v=4&amp;s=96" width="48" height="48" alt="Aeztrest" /><br /><sub><b>Aeztrest</b></sub></a></td>
  </tr>
  <tr>
    <td align="center" width="110"><a href="https://github.com/u230709007"><img src="https://avatars.githubusercontent.com/u/151500611?v=4&amp;s=96" width="48" height="48" alt="u230709007" /><br /><sub><b>u230709007</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/yunusbuber"><img src="https://avatars.githubusercontent.com/u/303987770?v=4&amp;s=96" width="48" height="48" alt="yunusbuber" /><br /><sub><b>yunusbuber</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/HardtekkX"><img src="https://avatars.githubusercontent.com/u/127385178?v=4&amp;s=96" width="48" height="48" alt="HardtekkX" /><br /><sub><b>HardtekkX</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/mustafagng"><img src="https://avatars.githubusercontent.com/u/347438462?v=4&amp;s=96" width="48" height="48" alt="mustafagng" /><br /><sub><b>mustafagng</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/Omeraydognn"><img src="https://avatars.githubusercontent.com/u/170268287?v=4&amp;s=96" width="48" height="48" alt="Omeraydognn" /><br /><sub><b>Omeraydognn</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/shiwng"><img src="https://avatars.githubusercontent.com/u/134282951?v=4&amp;s=96" width="48" height="48" alt="shiwng" /><br /><sub><b>shiwng</b></sub></a></td>
    <td align="center" width="110"><a href="https://github.com/taha39238"><img src="https://avatars.githubusercontent.com/u/359472247?v=4&amp;s=96" width="48" height="48" alt="taha39238" /><br /><sub><b>taha39238</b></sub></a></td>
  </tr>
</table>
<!-- CONTRIBUTORS:END -->

## License

[MIT](LICENSE). Bundles [marked](https://github.com/markedjs/marked), under [its own license](public/vendor/marked-LICENSE).

Clue is an independent project. It is not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic.
