# Pups-Alarm — Cloudflare Ücretsiz Top-10 Bestenliste Kurulumu

Bu klasör ve proje kökündeki [`functions/api/scores.js`](../functions/api/scores.js) dosyası, oyuna **0 € / ücretsiz Cloudflare kotasıyla** kalıcı global skor tablosu ekler.

---

## Seçenek A — Cloudflare Pages Functions (Önerilen, en kolay)

Oyunun hâlihazırda **Cloudflare Pages** üzerinde GitHub'a bağlıysa ekstra bir Worker deploy etmene gerek yoktur. Proje kökündeki `functions/api/scores.js` otomatik olarak **`/api/scores`** endpoint'ini ayağa kaldırır.

### 1. Ücretsiz D1 Veritabanı Oluştur
1. Cloudflare Dashboard → **Storage & Databases → D1 SQL Database → Create**.
2. İsim ver (ör. `pups-alarm-scores`) ve **Create** de.
   > İlk API isteğinde tablo (`scores`) ve indeks otomatik oluşturulur. İstersen D1 Console üzerinden [`schema.sql`](./schema.sql) dosyasını da çalıştırabilirsin.

### 2. Pages Projene Veritabanını Bağla (Binding)
1. Cloudflare Dashboard → **Workers & Pages** → oyunun Pages projesini aç.
2. **Settings → Bindings** (veya **Functions → D1 database bindings**) bölümüne gir.
3. **Add binding → D1 database** seç:
   - **Variable name:** `DB`
   - **D1 database:** `pups-alarm-scores`
4. Kaydet ve bir deployment tetikle (`git push` veya Dashboard'dan **Retry deployment**).

> **Alternatif (KV):** D1 yerine KV Namespace kullanmak istersen **Variable name** olarak `SCORES_KV` bağlaman yeterlidir; API otomatik algılar.

---

## Seçenek B — Bağımsız Cloudflare Worker (`cloudflare/` klasörü)

Pages Functions yerine API'yi ayrı bir Worker olarak dağıtmak istersen:

```bash
cd cloudflare
npx wrangler login
npx wrangler d1 create pups-alarm-scores
```

Çıktıdaki `database_id` değerini [`wrangler.toml`](./wrangler.toml) içine yaz, şemayı yükle ve deploy et:

```bash
npx wrangler d1 execute pups-alarm-scores --remote --file=./schema.sql
npx wrangler deploy
```

> Bağımsız Worker URL'si farklı bir alan adındaysa `index.html` içinde `scores.js` yüklenmeden önce `window.PUPS_SCORE_API = 'https://...workers.dev/api/scores';` tanımlayabilirsin (aynı domain altında Custom Route kullanıyorsan gerekmez).

---

## API Özeti & Güvenlik
- `GET /api/scores?limit=10`: En yüksek skorları döndürür (`ok`, `storage`, `scores`).
- `POST /api/scores`: `{ name, score, level, trains, time }` JSON gövdesini doğrular, adı temizler (2–12 karakter), süre/tren sayısına göre sahte skorları eler ve Top 200 (D1) / Top 50 (KV) içinde saklar.
- Veritabanı henüz bağlanmadıysa `503 NO_STORAGE_BINDING` döner; oyun bu durumda bozulmaz ve otomatik olarak tarayıcıdaki yerel Top-10 (`localStorage`) ile çalışmaya devam eder.
