// Sesle yazma: konuşmayı Claude Code'un kendi `/voice` özelliği yazıya çevirir. Clue sesi almaz, saklamaz, anahtara dokunmaz.
// Claude görünmeyen bir terminalde açılır, boşluk tuşu kaydı başlatır ve bitirir. Yazı modele gitmeden bir kancayla (hook) alınır.
import fs from 'node:fs';
import os from 'node:os';
import path from './yol.mjs';
import { ptyAc, ptyKapat, duzYazi, TERMINAL_VAR } from './terminal.mjs';

export const SES_VAR = TERMINAL_VAR;
const DILLER = new Set('cs da nl en fr de el hi id it ja ko no pl pt ru es sv tr uk'.split(' '));
const BASLA = 'stty cols 200 rows 40 2>/dev/null; exec "$CLUE_CLAUDE" --setting-sources "" --strict-mcp-config --tools "" --settings "$CLUE_AYAR"';
const bekle = (ms) => new Promise((ok) => setTimeout(ok, ms));
// Terminal yazısında boşluklar imleç hareketiyle geçilebiliyor, o yüzden boşluksuz aranır
const HATALAR = [[/trustthisfolder/i, 'errVoiceTrust'], [/microphoneaccessisdenied/i, 'errVoiceMic'], [/needsaclaude|isn'tavailablewith|disabledbyyourorganization/i, 'errVoiceAccount'],
  [/noaudiodetected|nospeechdetected/i, 'errVoiceNothing'], [/voiceconnectionfailed|voicestreamerror|dictationerror/i, 'errVoiceConnection'], [/needssox|needsamicrophone|voiceinputisfailing/i, 'errVoiceMic']];

// Claude yalnız kişinin daha önce onayladığı bir klasörde açılır, onay sorusu Clue tarafından yanıtlanmaz
export function guvenliKlasor(claudeJson, tercih) {
  let l = []; try { l = Object.entries(JSON.parse(fs.readFileSync(claudeJson, 'utf8')).projects || {}).filter(([, v]) => v?.hasTrustDialogAccepted).map(([k]) => k); } catch {}
  if (l.some((k) => tercih === k || tercih.startsWith(k + '/'))) return tercih;
  return l.find((k) => fs.existsSync(k)) || tercih;
}

export function sesler() {
  let s = null;   // aynı anda tek kayıt
  const kapat = (x = s) => { if (!x) return; clearTimeout(x.sinir); if (s === x) s = null; x.bitti = true; ptyKapat(x.p); fs.rmSync(x.dizin, { recursive: true, force: true }); };
  const hataAl = (x) => { const d = duzYazi(x.ham).replace(/\s+/g, ''); return HATALAR.find(([re]) => re.test(d))?.[1] || null; };
  const kontrol = (x) => { if (x.bitti) throw new Error('errVoiceStopped'); const e = hataAl(x); if (e) { kapat(x); throw new Error(e); } if (x.cikti) { kapat(x); throw new Error('errVoiceStart'); } };
  return {
    // Kayıt başlayınca döner
    async basla({ bin, env, kok, dil }) {
      kapat();
      const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'clue-ses-')), dosya = path.join(dizin, 'yazi.json');
      const ayar = { language: DILLER.has(dil) ? dil : 'en', voice: { enabled: true, mode: 'tap' }, hooks: { UserPromptSubmit: [{ hooks: [{ type: 'command', command: 'cat > "$CLUE_SES.tmp" && mv "$CLUE_SES.tmp" "$CLUE_SES"; exit 2' }] }] } };
      const p = ptyAc(BASLA, { kok, env: { ...env, TERM: 'xterm-256color', CLUE_CLAUDE: bin, CLUE_AYAR: JSON.stringify(ayar), CLUE_SES: dosya, CLAUDE_CODE_SKIP_PROMPT_HISTORY: '1', DISABLE_AUTOUPDATER: '1' } });
      const x = s = { p, dizin, dosya, ham: '', cikti: false, bitti: false, id: path.basename(dizin) };
      x.sinir = setTimeout(() => kapat(x), 5 * 60e3); x.sinir.unref();   // sayfa çökse bile mikrofon açık kalmaz
      const al = (d) => { x.ham = (x.ham + d).slice(-64e3); };
      p.stdout.on('data', al); p.stderr.on('data', al); p.stdin.on('error', () => {}); p.on('error', () => { x.cikti = true; }); p.on('close', () => { x.cikti = true; });
      let son = Date.now() + 20e3, basildi = 0;
      for (;;) {
        await bekle(80); kontrol(x);
        const d = duzYazi(x.ham).replace(/\s+/g, '');
        if (basildi && /●?REC/.test(d)) return { id: x.id };
        if (!basildi && /❯/.test(d) && /tospeak|\/effort|shift\+tab|\?forshortcuts/.test(d)) { await bekle(150); x.ham = ''; p.stdin.write(' '); basildi = Date.now(); son = basildi + 60e3; }   // ilk seferde sistem mikrofon izni sorabilir
        if (Date.now() > son) { kapat(x); throw new Error('errVoiceStart'); }
      }
    },
    // Kaydı bitirir, yazıyı döndürür
    async bitir(id) {
      const x = s; if (!x || x.id !== id) throw new Error('errVoiceStopped');
      // Claude kaydı kendi durdurduysa boşluk yeni kayıt açar, o zaman yalnız Return gönderilir
      const durmus = /dictationstopped|textkept/i.test(duzYazi(x.ham).replace(/\s+/g, ''));
      x.p.stdin.write(durmus ? '\r' : ' ');
      const son = Date.now() + 15e3; let enter = Date.now() + 2500;
      while (!fs.existsSync(x.dosya)) {
        await bekle(80); if (fs.existsSync(x.dosya)) break; kontrol(x);
        if (Date.now() > enter) { x.p.stdin.write('\r'); enter = Date.now() + 2500; }   // üç kelimeden kısa söz kendiliğinden gitmez
        if (Date.now() > son) { kapat(x); throw new Error('errVoiceNothing'); }
      }
      let metin = ''; try { metin = String(JSON.parse(fs.readFileSync(x.dosya, 'utf8')).prompt || '').trim(); } catch {}
      kapat(x); if (!metin) throw new Error('errVoiceNothing');
      return { metin };
    },
    iptal(id) { if (s?.id === id) kapat(); },
    kapat: () => kapat(),
  };
}
