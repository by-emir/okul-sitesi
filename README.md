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

## Giriş kapısı (isteğe bağlı)
Site **varsayılan olarak herkese açıktır**. Ziyaretçi girişi zorunlu olsun isterseniz:
- Bir kez `index.html?giris=1` adresini açın → kapı o tarayıcıda açılır ve kaydedilir
- Kapatmak için: `index.html?giris=0`
- Bu ayar tarayıcı başına olduğu için gerçek ziyaretçi kilidi için sunucu tarafı
  kimlik doğrulama (PHP/Node + veritabanı) gerekir.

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
contact.html  privacy.html  giris.html  account.html  404.html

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

## Gizlilik
Çerez yok, analitik yok, form verisi sunucuya gitmez (yalnızca `mailto:` hazırlar).
Emir yalnızca kamuya açık bilgiyle çalışır ve kişisel veri kabul etmez.
Detaylar: `privacy.html` (KVKK).
