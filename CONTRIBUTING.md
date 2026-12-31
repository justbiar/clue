# Contributing to Clue

Thanks for helping. Small pull requests are the easiest to review and merge.

## Set up

```bash
git clone https://github.com/<you>/clue.git
cd clue
npm test
node server.mjs
```

There is nothing to install: Clue has no npm dependencies. You need Node.js 22+ on macOS, Linux or Windows. The tests run on all three for every pull request.

`npm test` works in a temporary folder and never touches your real files. To try the app on sample data instead of your own Desktop, point it somewhere else:

```bash
mkdir -p /tmp/clue-demo/my-agent && echo "# Rules" > /tmp/clue-demo/my-agent/AGENTS.md
DEFTER_KOK=/tmp/clue-demo DEFTER_VERI=/tmp/clue-data DEFTER_PORT=8800 node server.mjs
```

| Variable | Meaning | Default |
|---|---|---|
| `DEFTER_KOK` | folder that is scanned for agents | `~/Desktop` |
| `DEFTER_VERI` | history and settings | see `VERI_YERI` in `sistem.mjs` |
| `DEFTER_CLAUDE_DIR` | Claude Code folder | `~/.claude` |
| `DEFTER_PORT` | port | `8791` |

## Where things are

| File | Job |
|---|---|
| `server.mjs` | files, history, live watching, chat through `claude -p` |
| `cekirdek.mjs` | finds links, works out what each agent sees |
| `bin/clue.mjs` | the `npx` command: folder, free port, browser |
| `yol.mjs` | use this instead of `node:path`, so paths have `/` on Windows too |
| `calisan.mjs` | who is working right now: Gemini and ChatGPT started outside Clue (their logo is on the pot of their folder), the ones Clue started, and background commands |
| `sistem.mjs` | what differs per system: folders, Trash, opening links, starting commands |
| `devir.mjs` | hands a chat and its files to Codex or Gemini |
| `oturum.mjs`, `onbellek.mjs` | Code sessions and normal chats from the Claude app |
| `sohbetkayit.mjs` | saves Clue's own chat panel and map chats in Clue's data folder until deleted |
| `araclar.mjs` | skills, hooks and MCP servers of an agent, read-only. Removing one is in `server.mjs`: skills go to the Trash, plugins and MCP servers through Claude Code's own command |
| `terminal.mjs` | the built-in terminal: a real shell through the system `script` command, on Windows through `win.mjs` |
| `win.mjs`, `win/yardimci.cs` | what Node cannot do alone on Windows: a pseudo terminal (ConPTY), and the folder and parent of a running program. The PowerShell that ships with Windows compiles and runs the C# file |
| `ses.mjs` | voice input: opens Claude Code's own `/voice` in a hidden terminal and returns the text |
| `modeller.mjs` | asks Claude Code for its models, versions, effort levels and plan limits |
| `kullanim.mjs`, `public/kullanim.js` | Usage page: tokens, estimated cost, which skills and tools really ran. Reads chat records, never writes to them |
| `arkaplan.mjs`, `public/arkaplan.js` | Background page: commands Claude started in the background, their state and output. Read-only |
| `kurallar.mjs`, `public/kurallar.js` | Check my rules page: splits files into rules, finds repeats without a model, checks the contradictions Claude reports |
| `fiyatlar.json` | API list prices and the day they were checked. Add new models here |
| `public/app.js` | pages, commands, dialogs |
| `public/canli.js` | live map |
| `public/ayarlar.js` | Settings page. Settings are kept in the browser's local storage on this computer |
| `hareket.mjs`, `public/hareket.js` | Computer mode of the map: which site, app or tool Claude is using |
| `detay.mjs`, `public/detay.js` | the map of one agent: files, code, terminal, sites and apps it used in the last 24 hours, with filters |
| `public/stiller/` | map styles: one `.js` and one `.css` file per style |
| `public/stilli.js` | what all map styles share: walkers, decorations, the style picker |
| `public/logo.js` | logos of known sites, add yours here |
| `public/sohbet.js`, `public/sohbetler.js` | chat panel, chat list |
| `public/terminal.js` | terminal panel and its small VT100/xterm screen |
| `public/diller/` | interface text, one file per language |
| `public/sablonlar/` | starter templates for a new folder, one Markdown file per template and language |
| `public/dil.js`, `public/ceviri.js` | picks the language, finds the text |
| `public/tema.js` | light or dark: the choice, or the system theme |
| `public/stil.css` | all colors and styles, theme variables at the top |
| `mac/` | Swift window, icon, installer |
| `olcum/kisa.mjs` | measures whether Short mode saves output tokens. Calls the real Claude, so it uses your plan |
| `test.mjs` | tests |

Names in the code are Turkish. The ones you will meet most:

| Turkish | English | Turkish | English |
|---|---|---|---|
| `alan` | agent folder | `dosya` | file |
| `sohbet` | chat | `oturum` | session |
| `kok` | root | `yol` | path |
| `bastan` | always loaded | `gizli` | hidden |
| `bagla` | link | `tasi` | move |
| `ara` | search | `ciz` | render |

New code may use English names. Please do not mix a rename into a feature.

## Add a language

1. Copy `public/diller/en.json` to `public/diller/<code>.json`, for example `de.json` or `pt-BR.json`.
2. Translate the values. Leave the keys and anything in `{braces}` as they are. A text that changes with a number is written as `{ "one": "...", "other": "..." }`, using the [plural categories](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html) of your language.
3. Run `npm test`, restart Clue and choose the language at the top right of the Overview page. The Mac menus use the same file.

Keys you have not translated yet appear in English. No other file needs a change.

New interface text goes into `en.json` and `tr.json`, and the code calls `cevir('key')`. If you do not know Turkish, put the English text in `tr.json` too and say so in the pull request.

## Add a starter template

The **New folder** window can start `AGENTS.md` from a template. To add one, add `public/sablonlar/<id>.en.md`, for example `support.en.md`, and run `npm test`. No other file needs a change.

- The first line is the name people see in the list: `<!-- Customer support -->`. It is not copied into the new file.
- Clue writes the folder name as the `# heading`, so start your own headings at `##`.
- For another language, add `<id>.<code>.md`, for example `support.tr.md`. Without it, people see the English file.
- Keep it short, because the agent reads it in every chat. Do not name files that a new folder does not have: Clue would show them as broken links.

## Add a map style

The map can look completely different: other agents, files, walkers and ground. Clue comes with three, `sirin` (cute, soft vector shapes), `askeri` (military, pixel art) and `deniz` (underwater, vector shapes with an ink outline). Yours can use any look, as long as all of its parts match.

1. Copy the pair that is closer to your idea: `public/stiller/sirin.js` and `sirin.css`, `askeri.js` and `askeri.css`, or `deniz.js` and `deniz.css`. Rename both files to your style's id, for example `space.js` and `space.css`.
2. Change `id` and `ad` in the `.js` file. `ad` is a text key, so add it to `en.json` and `tr.json`.
3. Draw your parts as SVG text in the `.js` file:

| Field | What it is | Must contain |
|---|---|---|
| `gezgin` | the one who walks to a file and back, facing right, feet at the bottom | `class="ust"` (upper body), `class="kagit"` (the paper it carries) |
| `kazan` | the agent's context pot, `viewBox="-50 -50 100 100"` | `class="sivi"` (the liquid), `class="yuzde"` (the percent text), `{id}` in the `clipPath` id |
| `dolum` | how far the liquid moves: `[empty, full]` | two numbers, full is the smaller one |
| `susler` | things on the ground: `ciz` (drawing) or `gezgin` (`bekliyor` waits, `uyuyor` sleeps), `en` (width), `pay` (how often) | |

4. Color it in the `.css` file. Start every rule with `[data-stil=<id>]`, so it does not change other styles. Use `var(--sivi)` for the color of the AI tool (Claude, ChatGPT or Gemini).
5. Animate with these classes on `.gezgin`: `yuruyor` walks, `oku` reads, `yaz` writes, `sil` erases, `tasiyor` carries paper, `bekliyor` waits, `uyuyor` sleeps. Put animations inside `@media (prefers-reduced-motion:no-preference)`.
6. Add your style to the list in `public/stiller/index.js`, run `npm test` and choose it with **Map style** on the Map page.

For pixel art, `piksel()` in `public/stiller/piksel.js` turns rows of letters into a drawing: one letter is one pixel, a dot is empty.

Draw everything yourself. Characters, logos or art from games, films and brands cannot be merged. No image files, fonts or links to other sites. In the pull request, add a screenshot in light and dark with sample data.

## Before you open a pull request

- One topic per pull request.
- `npm test` passes. New server behaviour comes with a test.
- No new npm dependency without an issue first.
- Never write to the Claude app's own files. Clue reads them.
- Interface changes: add a screenshot, and check light and dark. Use sample data, not your own chats.
- AI-assisted code is fine if you understand it and have tried it.

## Reporting a bug

Tell us what you did, what you expected and what happened, plus your macOS, Node and Claude Code versions. Remove private file names and chat titles from screenshots and logs first.

For a security problem, do not open an issue. Use **Security → Report a vulnerability** on GitHub.
