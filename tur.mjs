import { createHash } from 'node:crypto';
import { modelGecerli } from './modeller.mjs';

const HATA_ESIGI = 3;
const KABUKLAR = new Set(['Bash', 'PowerShell']);

// Bazı sağlayıcılar aynı modelin adına bölge, tarih veya bağlam boyutu ekler.
function modelAdi(ad) {
  return ad.toLowerCase()
    .replace(/\[1m\]$/, '')
    .replace(/^(?:.*[./])?anthropic\./, '')
    .replace(/-v\d+(:\d+)?$/, '')
    .replace(/[-@]\d{8}$/, '')
    .replace(/-latest$/, '');
}

function ayniModel(a, b) {
  const x = modelAdi(a), y = modelAdi(b);
  const takma = (kisa, uzun) => /^(opus|sonnet|haiku|fable)$/.test(kisa) && uzun.split('-').includes(kisa);
  return x === y || takma(x, y) || takma(y, x);
}

// Bir istek boyunca yalnızca ilk ad farkını göster. Sunucudaki modeli doğrulayamayız.
function modelIzle(secilen, bildir) {
  let once, kaynak, izlemeBitti = false;
  function kaydet(ad, yeniKaynak) {
    if (izlemeBitti || !modelGecerli(ad)) return;
    // opusplan, planlama ve uygulama için farklı modeller kullanır.
    if (ad.toLowerCase() === 'opusplan') {
      izlemeBitti = true;
      return;
    }
    if (/^(default|best|unknown)$/i.test(ad)) return;
    if (once && !ayniModel(once, ad)) {
      bildir({ t: 'uyari', neden: 'model', once, sonra: ad, kaynak, yeniKaynak });
      izlemeBitti = true;
    }
    once = ad;
    kaynak = yeniKaynak;
  }
  kaydet(secilen, 'secim');
  return kaydet;
}

// Aynı metin farklı kabuklarda farklı komutlar olabilir. Yalnızca bellekte karşılaştır.
function komutIzi(arac) {
  const komut = arac.input?.command;
  if (!KABUKLAR.has(arac.name) || typeof komut !== 'string' || !komut.trim()) return null;
  return createHash('sha256').update(arac.name).update('\0').update(komut).digest('hex');
}

function tekrarIzle(bildir) {
  const gorulen = new Set();
  const bekleyen = new Set();
  let aktifKomut = null;
  let sonHataliKomut = null;
  let hataSayisi = 0;

  function sifirla() {
    aktifKomut = null;
    sonHataliKomut = null;
    hataSayisi = 0;
  }

  function baslat(arac) {
    if (!arac.id || gorulen.has(arac.id)) return;
    gorulen.add(arac.id);
    bekleyen.add(arac.id);

    // Eşzamanlı çağrıları sıralı deneme sayma. Araya başka araç girerse de baştan say.
    if (bekleyen.size > 1) return sifirla();
    aktifKomut = komutIzi(arac);
    if (!aktifKomut) sifirla();
  }

  function bitir(sonuc) {
    if (!bekleyen.delete(sonuc.tool_use_id) || !aktifKomut) return;
    if (sonuc.is_error !== true) return sifirla();

    hataSayisi = aktifKomut === sonHataliKomut ? hataSayisi + 1 : 1;
    sonHataliKomut = aktifKomut;
    aktifKomut = null;
    if (hataSayisi === HATA_ESIGI) bildir({ t: 'uyari', neden: 'tekrar' });
  }

  // Claude, izin reddini de hatalı sonuç olarak bildirebilir.
  return { baslat, bitir, izinReddedildi: sifirla };
}

export function turIzle(secilen, bildir) {
  const model = modelIzle(secilen, bildir);
  const tekrar = tekrarIzle(bildir);

  function izle(o) {
    if (o.parent_tool_use_id) return;
    if (o.type === 'system' && o.subtype === 'init') model(o.model, 'oturum');
    if (o.type === 'assistant') model(o.message?.model, 'yanit');
    if (!Array.isArray(o.message?.content)) return;
    for (const b of o.message.content) {
      if (o.type === 'assistant' && b?.type === 'tool_use') tekrar.baslat(b);
      if (o.type === 'user' && b?.type === 'tool_result') tekrar.bitir(b);
    }
  }
  izle.izinReddedildi = tekrar.izinReddedildi;
  return izle;
}
