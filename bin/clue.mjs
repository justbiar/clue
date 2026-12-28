#!/usr/bin/env node
// Tek komutla açılış: npx github:justbiar/clue [klasör]
import fs from 'node:fs';
import net from 'node:net';
import { parseArgs } from 'node:util';
import path, { duz } from '../yol.mjs';
import { EV, baglantiAc } from '../sistem.mjs';

const bitir = (m, kod = 1) => { (kod ? console.error : console.log)(m); process.exit(kod); };
const YARDIM = `Clue: see which Markdown files your Claude agents read.

Usage: clue [folder] [options]

  folder        A project, or a folder that contains projects.
                Default: the folder you are in.

  --port <n>    Use this port (default: the first free one from 8791)
  --no-open     Do not open the browser
  -h, --help    Show this help
  -v, --version Show the version`;

let a;
try { a = parseArgs({ allowPositionals: true, options: { port: { type: 'string' }, 'no-open': { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } }); } catch (e) { bitir(`${e.message}\n\n${YARDIM}`); }
if (a.values.help) bitir(YARDIM, 0);
if (a.values.version) bitir(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, 0);
if (a.positionals.length > 1) bitir(`Give one folder.\n\n${YARDIM}`);

const klasorMu = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isDirectory();
let kok = path.resolve(a.positionals[0] || process.cwd());
if (!klasorMu(kok)) bitir(`Folder not found: ${kok}`);
kok = duz(fs.realpathSync(kok));
// Ev klasörünün tamamı taranmaz: çok büyüktür ve proje klasörü değildir
if (kok === duz(fs.realpathSync(EV)) || path.dirname(kok) === kok) {
  const masa = path.join(kok, 'Desktop');
  if (a.positionals.length || !klasorMu(masa)) bitir('That folder is too large to scan. Give a project folder, for example: clue ~/code');
  kok = masa;
}
const proje = ['CLAUDE.md', 'AGENTS.md', '.git'].some((x) => fs.existsSync(path.join(kok, x)));

const bosMu = (port) => new Promise((ok) => { const s = net.createServer(); s.once('error', () => ok(false)); s.listen(port, '127.0.0.1', () => s.close(() => ok(true))); });
let port;
if (a.values.port !== undefined) {
  port = Number(a.values.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) bitir('The port must be a number from 1 to 65535.');
  if (!(await bosMu(port))) bitir(`Port ${port} is in use. Leave --port out and Clue picks a free one.`);
} else {
  for (port = 8791; port < 8891; port++) if (await bosMu(port)) break;
  if (port === 8891) bitir('No free port between 8791 and 8890. Choose one with --port.');
}

Object.assign(process.env, { DEFTER_KOK: kok, DEFTER_TEK: proje ? '1' : '', DEFTER_PORT: String(port) });
const { hazir } = await import('../server.mjs');
await hazir;
console.log(`${proje ? 'Project' : 'Projects in'}: ${kok}\nPress Ctrl+C to stop.`);
if (!a.values['no-open']) baglantiAc(`http://localhost:${port}`).catch(() => console.log('Open the address above in your browser.'));
