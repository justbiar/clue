<div align="center">

<img src="docs/logo.png" width="240" alt="Clue logosu: gece mavisi üstünde kehribar ip yumağı">

# Clue - Yapay Zekanın Sinir Sistemi

**Claude ajanlarının ne bildiğini gör. Sonra değiştir.**

[![npm](https://img.shields.io/npm/v/@justbiar/clue.svg)](https://www.npmjs.com/package/@justbiar/clue)
[![Sponsor](https://img.shields.io/badge/Sponsor-❤-ea4aaa.svg)](https://github.com/sponsors/justbiar)

[English](README.md) · [Katkı](CONTRIBUTING.md) · [Sponsor](https://github.com/sponsors/justbiar) · [Lisans: MIT](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/demo-dark.webp">
  <img src="docs/demo-light.webp" width="100%" alt="Kısa demo: Claude haritada dosya okur, yazar ve siler, sonra bir dosya “Baştan bilir” sütunundan “Göremez” sütununa sürüklenir ve token tahmini düşer">
</picture>

</div>

MD dosyalarını tek yerden gösterir, düzenletir, birbirine bağlar ve Claude'un neyi göreceğini yönetir.

## Kur

Tek komutla, tarayıcıda (macOS, Linux ve Windows). [Node.js 22+](https://nodejs.org) gerekir:

```bash
npx @justbiar/clue           # bulunduğun klasör
npx @justbiar/clue ~/code    # bir klasördeki bütün projeler
```

Linux ve Windows desteği yeni. Sorun görürsen [issue aç](https://github.com/justbiar/clue/issues).

### Mac uygulaması

macOS 13+, [Node.js 22+](https://nodejs.org) ve [Claude Code](https://code.claude.com/docs) gerekir. Uygulamayı derlemek için `xcode-select --install`.

```bash
git clone https://github.com/justbiar/clue.git
cd clue
./mac/kur.sh
```

`Clue.app`, sunucu ve sayfa dosyalarını içinde taşıyarak `~/Applications` içine kurulur; klonladığın klasöre artık bağımlı değildir. Klonlanan klasörden doğrudan çalıştırmak isteyen geliştiriciler `./mac/kur.sh --dev` kullanabilir.

Arayüz Türkçe ve İngilizce. Sistem dilini izler, Genel bakış sayfasının sağ üstünden değişir.

Kısayollar: ⌘K komut paleti, ⌘N yeni dosya, ⌘S kaydet, ⌘1–⌘5 sayfalar (Genel bakış, Harita, Kullanım, Arka plan, Ayarlar), ⌘[/⌘] geri/ileri, ⌃⌘S kenar çubuğu, ⌥⌘C Claude, ⌃` terminal, ⌘B/⌘I/⌘E/Tab düzenleyici biçimlendirme, ? kısayol listesi (yazı alanı dışında).

## Nasıl çalışır

İçinde MD olan her klasör bir ajandır. Dosyalar kopyalanmaz, yerlerinde düzenlenir.

| Seçenek | Ne yazar |
|---|---|
| Baştan bilsin | klasörün `.claude/rules/defter.md` dosyasına `@yol` satırı |
| Gerekince okusun | yukarıdaki satırı siler. AGENTS.md gibi kendiliğinden yüklenen dosyayı `claudeMdExcludes` listesine koyar |
| Göremesin | `.claude/settings.local.json` içine `Read` yasağı ve `claudeMdExcludes` |
| Başka klasörün dosyasını baştan okusun | aslının eşlenen kopyasını `.claude/rules/defter-ortak/` içine koyar. Asıl değişince kopya yenilenir, ip kesilince silinir |

## Canlı harita

Claude'a tıkla: küçük sohbet. Dosyanın kenarındaki noktayı Claude'a çek: baştan okur. İpin üstünde "Kes": okumaz. Soldaki listeden ajan veya sohbet sürüklenir.

Işıklar `~/.claude/projects` altındaki sohbet kayıtlarından gelir, yani uygulama dışında açılan sohbetler de görünür. İpler klasöre aittir, tek sohbete değil. Değişiklik yeni açılan sohbette geçerlidir. Eski sohbet haritadan açılınca kopyası sürer, aslı değişmez.

**Bilgisayar** sekmesi Claude'un o an nerede olduğunu gösterir: solda dosyalar, Terminal ve uygulamalar, sağda X, YouTube, GitHub gibi siteler. Çalıştığı yer yanar, tıklayınca son hareketleri açılır. Son 24 saati kapsar. Tam adres ve komut gösterilmez.

Claude bir dosyaya dokununca ip yanar, dosyanın üstünde ne yaptığı yazar:

- **Okuyor**: büyüteç satırların üstünde gezer
- **Yazıyor**: kalem, yanında eklenen ve silinen satır sayısı
- **Siliyor**: silgi, dosya silinince veya yalnız satır çıkarılınca

<img src="docs/map-actions.webp" width="100%" alt="Aynı an Klasik, Şirin ve Askeri stilde: ajan PLAN dosyasını okuyor, NOTES dosyasına yazıyor, OLD-IDEAS dosyasını siliyor">

Kazandaki logo o an kim çalışıyorsa odur: Claude, o klasörde açtığın Gemini (CLI veya Antigravity masaüstü uygulaması) ya da ChatGPT, birlikteyse yan yana. Klasörü haritada olmayan ajan kendi kazanını alır.

### Harita stilleri

Haritayı aç, sağ üstte **Harita stili** düğmesine bas ve seç:

- **Klasik**: sade kazanlar, ışıklı ipler
- **Şirin**: küçük robotların gezdiği bir çayır
- **Askeri**: kuryelerin koştuğu piksel bir kamp
- **Deniz altı**: küçük dalgıçların yüzdüğü bir lagün, koyu temada derin deniz

Şirin, Askeri ve Deniz altı stillerinde karakterler dosyaya gider, okur ve elinde kâğıtla döner. Açık ve koyu tema ayrı bir ayardır, Genel bakış sayfasının sağ üstündedir. [Kendi stilini ekleyebilirsin](CONTRIBUTING.md#add-a-map-style).

<img src="docs/map-styles.webp" width="100%" alt="İki harita stili yan yana: gülen kazanın çevresinde şirin robotlar, sahra mutfağının çevresinde piksel kuryeler">

Eski sürümler `~/Library/Application Support/Clue/gecmis` içindedir, dosya başına en çok 100. Yalnız uygulama açıkken olan değişiklikler tutulur.

## Kullanım

5 saatlik ve haftalık limitin ne kadarının gittiğini, gün gün kaç token harcadığını ve bunu hangi modelin, ajanın ve sohbetin yediğini gösterir. Aynı işin API liste fiyatıyla ne tutacağını da yazar. Bu bir tahmindir, abonelikte bu parayı ödemezsin.

**Claude bunu gerçekten kullandı mı?** bölümü çalışan skill, eklenti, MCP sunucusu ve hook'ları, kaç kez çalıştıklarını ve kurulu olup hiç çalışmayanları listeler. Kullanılmayanı oradan kaldırabilirsin: Clue önce sorar, skill klasörünü Çöp Sepeti'ne taşır, eklenti ve MCP sunucusunu Claude Code'un kendi komutuyla kaldırır. İlk çalıştığı günden önceki ve sonraki 14 günde cevap başına token'ı da karşılaştırır. Bu bir ipucudur, kanıt değildir.

Her şey bu bilgisayarda, Claude Code ve Codex'in tuttuğu kayıtlardan sayılır. Codex token'ları fiyatsız gösterilir.

## Devret

Haritada her ajan bir kazandır, son sohbetin bağlamı arttıkça dolar. Kazanı sağdaki Gemini veya ChatGPT'ye sürükle: iş, sohbet ve baştan bilinen dosyalarla birlikte orada sürer. **Gidecek metni gör** ile gönderilecek her şeyi önceden okursun. İstemediğin dosyayı veya sohbetin tamamını çıkarabilirsin. Öteki araç aynı klasörde çalışır, çıkardığın dosyayı yine de açabilir. Otomatik devirde önizleme yoktur.

Otomatik de olur: aracı ve sınırı seç (örneğin %99). Claude o sınıra gelince aynı sohbeti öteki araç sürdürür. Sen açana kadar kapalıdır ve yalnız Clue içindeki sohbetlerde çalışır. Claude uygulamasındaki veya terminaldeki sohbetlerde sınır dolunca Clue devretmeyi önerir.

ChatGPT için [Codex CLI](https://github.com/openai/codex), Gemini için Antigravity CLI (`agy`) veya [Gemini CLI](https://github.com/google-gemini/gemini-cli) kurulu ve kendi hesabınla giriş yapılmış olmalı. Google kişisel hesaplarda Gemini CLI'yi kapattı, API anahtarın veya iş hesabın yoksa Antigravity kullan. Seçtiğin dosyalar ve sohbet OpenAI'a veya Google'a gider. Bilinen anahtar biçimleri önce silinir, yine de özel bilgi var mı bak. Gizli dosyalar gönderilmez ve öteki araca bunları açmaması söylenir.

## Kızıl Elma (Sürü modu)

Tek bir hedef koy, 24'e kadar ajanı paralel veya sıralı olarak hedefe ulaşana kadar tur tur çalıştır.

- Her ajana ayrı motor ve model seçebilirsin: Claude, Gemini (Antigravity üzerinden Gemini ve Claude modelleri dahil) veya ChatGPT (Codex).
- Ajanlara rol verebilir, her birini ayrı Git dalında çalıştırabilir, çalışma sırasında yeni ajan ekleyip çıkarabilir veya sonraki turlar için yönlendirme notu bırakabilirsin.
- Ajanlar ortak pano üzerinden birbirinin özetini görür (bilinen anahtar biçimleri otomatik maskelenir). Tamamlanan sürüyü aynı kadroyla tek tıkla yeniden başlatabilirsin.
- **Limitte otomatik devir:** Bir motor çalışma sırasında limite takılırsa sürü durmaz, o ajan işi kurulu başka bir motora otomatik devredip aynı turda devam eder.

## Okuma sırası ve simgeler

"Ne görüyor?" sayfasında "Baştan bilir" kartlarını sürükle veya ↑ düğmesine bas. Baştan okunan dosyaların hepsi birlikte yüklenir; sıra, Claude'a hangisini önce dikkate alacağını söyler. Sıra ajanın `.claude/rules/defter.md` dosyasına yazılır.

Dosya, klasör veya ajan simgesi: solda sağ tıkla ya da sayfadaki simgeye bas. Çizim, emoji veya kendi resmin olabilir.

## Sohbetler

Claude'daki gibi iki bölüm: "Sohbet" normal sohbetler, "Code" klasörlü sohbetler.

"Sohbet" listesi Claude uygulamasının bu bilgisayardaki önbelleğinden okunur (`onbellek.mjs`): yalnız son sohbetler, yalnız ad, tarih, yıldız, proje. Belgelenmemiş biçimdir, bir güncellemeyle değişirse liste boş kalır. Tıklayınca Claude'da açılır, taşıma ve arşiv yalnız Code'dadır.

"Code" bölümü Claude uygulamasının Code listesini gösterir: sabitlenenler, tarihe göre açık olanlar, Arşiv. Kaynak `~/Library/Application Support/Claude/claude-code-sessions`, yalnız okunur. Tıklayınca Claude'da açılır, sohbet simgesi kopyasını burada sürdürür.

- "Yalnız burada arşivle": Claude'a dokunmaz, `arsiv.json` içinde durur.
- "Claude'da da arşivle": dökümün yanına Claude Code'un arşiv işaretini (`<oturum>/archived.json`) yazar. Claude uygulaması uygulayana kadar "Claude bekleniyor" görünür. İşaret Claude'un belgelenmemiş iç biçimidir, bir güncellemeyle değişebilir.

- "Klasöre taşı" (arşivin solundaki tuş veya sağ tık): sohbet seçilen ajanın altına geçer ve burada sürdürülünce o klasörde çalışır. "Yeni klasör…" masaüstünde klasör ve AGENTS.md açar. Seçim `tasima.json` içinde durur. Claude uygulamasındaki klasörü değişmez.

## Dosyalar

- `cekirdek.mjs`: bağlantı bulma ve görünürlük hesabı
- `server.mjs`: dosya, geçmiş, canlı izleme, Claude sohbeti (`claude -p`)
- `mac/main.swift`: pencere, araç çubuğu, menüler. Düğmeler sayfadaki `window.defter(...)` komutlarını çağırır (`app.js` içindeki `KOMUT`)
- `public/stil.css`: bütün renkler ve görünüm, açık ve koyu tema baştaki değişkenlerde. Tema seçimi `public/tema.js` içinde: sistem, açık veya koyu
- `kurallar.mjs`: kural kontrolü (tekrarlar ve Claude'un bulduğu çelişkiler), `public/kurallar.js`: sayfası
- `detay.mjs`: bir ajanın son 24 saatte dokunduğu kutular, `public/detay.js`: ajan detay haritası
- `arkaplan.mjs`: Claude'un arka planda çalıştırdığı komutlar, `public/arkaplan.js`: Arka plan sayfası
- `oturum.mjs`: Claude uygulamasının sohbet listesi ve arşiv, `public/sohbetler.js`: soldaki liste
- `devir.mjs`: işi Codex'e veya Gemini'ye devretme, `public/devir.js`: kazan ve devretme penceresi
- `suru.mjs`: Kızıl Elma / sürü orkestrasyonu ve limitte otomatik devir, `public/suru.js`: sürü sahnesi ve kurulum paneli
- `sohbetkayit.mjs`: Clue sohbetlerinin yerel kaydı, `public/ayarlar.js`: Ayarlar sayfası
- `public/canli.js`: canlı harita, `public/sohbet.js`: sohbet kutusu
- `public/`: arayüz. `vendor/marked.esm.js` dışında bağımlılık yok

## Katkı

[Açık işlerden](https://github.com/justbiar/clue/issues) birini seç, yorum bırak, [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyup pull request aç. Türkçe veya İngilizce yazabilirsin.

[Katkıda bulunan herkese](https://github.com/justbiar/clue/graphs/contributors) teşekkürler:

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

Clue bağımsız bir projedir, Anthropic ile bağlantısı yoktur.
