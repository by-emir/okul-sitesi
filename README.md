# Türkan Halit Aykılıç Fen Lisesi — Web Sitesi

Statik site (HTML + CSS + JS). Derleme, veritabanı veya sunucu tarafı kod yok.

## Kurulum (3 adım)

**1) Bilgisayarında dene**
```bash
cd okul
python -m http.server 8000
# Tarayıcı: http://localhost:8000
```
> `index.html`'e çift tıklayarak (`file://`) açmayın: duyurular ve şifre özetleme
> yalnızca http(s) üzerinden çalışır.

**2) Sunucuya yükle**
`okul` klasörünün **içeriğini** hosting'inin kök dizinine (`public_html`, `www`, `htdocs`)
kopyala. `index.html` en dışta olmalı. `assets/` ve `data/` klasörleri de yüklenmeli.
- cPanel/Plesk: File Manager → Upload (ZIP) → Extract
- FTP: FileZilla ile aynı klasör yapısını kopyala
- GitHub Pages / Netlify / Vercel: klasörü sürükle-bırak

**3) HTTPS'i aç**
Hosting panelinde ücretsiz Let's Encrypt sertifikasını etkinleştir.
Şifre özetleme (`crypto.subtle`) yalnızca https veya localhost'ta çalışır.

## Giriş zorunlu + kayıt listesi
Site **giriş yapılmadan açılmaz**. Yalnızca `giris.html` ve `privacy.html` herkese açıktır.

- **Kayıt:** `giris.html` → "Kayıt ol" (ad soyad, sınıf, öğrenci no, e-posta, telefon, şifre)
- **Liste:** `kayitlar.html` — kayıtlı üyeler tablo hâlinde (arama + yenile)
- **Hesabım:** `hesabim.html` — profil, arka plan rengi, çıkış

### Kayıtlar tüm cihazlarda görünsün (bulut)
1. https://console.firebase.google.com → yeni proje
2. **Firestore Database** → Create database → *Production mode* → bölge seç
3. **Project settings → Your apps → Web** → config değerlerini kopyala
4. `assets/config.js` dosyasındaki `BURAYA...` alanlarına yapıştır
5. Firestore **Rules** sekmesine şunu yaz ve Publish et:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /members/{doc} {
      allow read: if true;
      allow create: if true;
      allow update, delete: if false;
    }
  }
}
```
> `config.js` doldurulmazsa site **yerel mod**da çalışır: kayıtlar yalnızca o tarayıcıda
> tutulur, `kayitlar.html` bunu uyarı olarak gösterir.

## İçerik güncelleme
- **Duyuru ekle:** `data/announcements.json` → `items` dizisine ekleyin:
  `id`, `date` (YYYY-MM-DD), `category`, `title`, `excerpt`, `body[]`, `image`
- **Emir'in cevapları:** `data/faq.json` → `topics`. `keys` = aranan kelimeler,
  `a` = cevap. **Kişisel veri asla eklenmemeli.**
- **İletişim bilgileri:** `assets/site.js` içindeki `window.OKUL` nesnesi
  (ad, telefon, e-posta, adres) ve `assets/partials.js` (üst/alt bilgi).

## Dosya yapısı
```
index.html  about.html  academics.html  staff.html  announcements.html
announcement.html  student-affairs.html  guidance.html  gallery.html
contact.html  privacy.html  giris.html  hesabim.html  404.html

assets/
  styles.css  touch.css    görünüm
  partials.js              üst/alt bilgi
  gate.js                  (opsiyonel) giriş kapısı + üyelik
  account-chip.js          hesap düğmesi
  theme.js                 arka plan rengi / koyu tema
  ai.js  chat.js  search.js  Emir, akıllı arama, duyuru özeti
  site.js  news-store.js   yardımcılar, yerel duyurular
  share.js  extras.js      paylaşım, sayaçlar, başa dön
  img/                     6 illüstrasyon + favicon

data/
  announcements.json       duyurular
  faq.json                 Emir'in bilgi tabanı (24 konu)
```

## Emir (yapay zekâ asistanı)
- Anahtar: `assets/ai-key.js` (base64) — Google AI Studio anahtarı.
- Ayar: `assets/config.js` → `THAL_CONFIG.ai` (`provider`, `model`, `enabled`).
- Model: `gemini-3.1-flash-lite`; 429/503'te otomatik olarak `gemini-3.5-flash-lite` → `gemini-flash-latest`
  yedeğine geçer, hepsi başarısız olursa bilgi tabanı cevabı gösterilir.
- Bilgi kaynağı: `data/faq.json` + `data/menu.json` + `data/exams.json` + `data/clubs.json` + `data/alumni.json`.
- **Güvenlik:** anahtar tarayıcıya iner. Google AI Studio → API anahtarı kısıtlaması → HTTP referrer
  olarak `by-emir.github.io/*` ekleyin ve kotayı sınırlayın.

## Sayfalar
`index · about · academics · staff · announcements · announcement · student-affairs · guidance ·
gallery · contact · privacy · giris · hesabim · kayitlar · program · sinav-takvimi · yemekhane ·
kulupler · mezunlar · randevu · belge-talebi · mesajlar · admin · galeri-yonetim · 404`

## Gizlilik
Çerez yok, analitik yok, form verisi sunucuya gitmez (yalnızca `mailto:` hazırlar).
Emir yalnızca kamuya açık bilgiyle çalışır ve kişisel veri kabul etmez.
Detaylar: `privacy.html` (KVKK).
