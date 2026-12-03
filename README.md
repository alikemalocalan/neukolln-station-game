# SCHAS-ALARM 💨 – S-Bahnhof Neukölln

Tarayıcıda çalışan pixel art refleks oyunu (Almanca, Viyana sokak ağzı).
Neukölln peronunda bekleyen kadın gazını çıkarmak zorunda:

- **LAUT (sesli):** hızlı boşaltır, kokusu az ve kısa menzilli. Ama çemberde biri varsa anında **DAWISCHT!**
  Asıl yeri tren geçerken.
- **LEISE (sessiz, „Schleicha"):** yavaş boşaltır, sessiz ama kokusu **uzak** menzile yayılır (yeşil bulut).
  Tren yokken alternatif. Bulutun içindekiler kokladıkça şüphe dolar.
- **Tren geçerken** ikisi de serbest, koku neredeyse hiç oluşmaz, puan ×2.
- **Sandler (Sündenbock):** Yakında şişe topladığı alışveriş arabasıyla gezen evsiz amca varsa sesli ya da sessiz bir kaçamak bir defalığına ona yıkılır (**SÜNDENBOCK +500**).
- **ZÜG SCHAU'N (Ekran Koruyucu Modu):** Ana menüdeki `GEMMA!` yanındaki butonla HUD olmadan peronu ve geçen S-Bahn trenlerini izleyebilirsin (karakter saçıyla oynar, telefonuna bakar, trenleri izler).
- Tiyatro sahnesi gibi yan görünüm S-Bahnhof Neukölln peronu: önden görünen Berlin sokak stili ana karakter, detaylı yan görünüm yolcular (Berlin sokak stilleri ve Neukölln sakinleri), çizgi roman konuşma balonları ve geniş perspektifli S-Bahn.
- Hafif koku alanlar Avusturyalı nine ve annelerin çocuğa dediklerini söyler („Pfui Gacki!",
  „Wos ka Miet' zoit, muass ausse!"). Koku artınca uyarırlar, şüphe %100 olunca oyun biter.

Tasarım, kurallar, sabitler ve test yöntemi (İngilizce, AI için detaylı): [PLAN.md](PLAN.md)
Claude Code yeni oturumda `CLAUDE.md`'yi otomatik okur.

## Çalıştırma
Kurulum ya da build gerekmez.

- **En kolayı:** `index.html`'e çift tıkla.
- **Yerel sunucu ile:**
  ```bash
  cd game
  python3 -m http.server 8080
  # → http://localhost:8080
  ```

## Web sitesine koyma
`index.html`, `css/` ve `js/` klasörlerini sunucuna yükle (örneğin `/schas-alarm/`; `tools/` klasörü gerekmez).

Başka bir sayfaya gömmek için:
```html
<iframe src="/schas-alarm/index.html"
        style="width:100%; max-width:960px; aspect-ratio:16/9; border:0"
        allow="fullscreen" title="SCHAS-ALARM"></iframe>
```
(`allow="fullscreen"`, mobilde iframe içinden tam ekran için gerekli.)
Oyun kendini kapsayıcısına 16:9 olarak sığdırır. Mobilde dokunmatik çalışır.
Harici bir kaynak (font, CDN, analitik) yüklenmez.

## Kontroller
| Masaüstü | Mobil | İşlev |
|---|---|---|
| Leertaste / ↑ | ekranın sağ yarısını basılı tut | **LAUT**: sesli gaz |
| L / Shift / ↓ | ekranın sol yarısını basılı tut | **LEISE**: sessiz gaz (Schleicher) |
| P / Esc | PAUSE butonu | duraklat |
| M | TON butonu | ses aç/kapa |
| Enter | | başla / tekrar |

## Test
```bash
for f in js/*.js; do node --check "$f"; done   # sözdizimi
node tools/sim.js                              # botlarla denge simülasyonu
```
