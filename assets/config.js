/* ==========================================================================
   Firebase ayarları — Bulut kayıt için bu alanları doldurun.
   Firebase Console → Proje ayarları → Web uygulaması → config
   (apiKey gizli değildir; güvenlik Firestore kurallarıyla sağlanır.)
   Boş bırakılırsa site "yerel mod"da çalışır: kayıtlar yalnızca o tarayıcıda.
   ========================================================================== */
window.THAL_CONFIG = {
  /* Site kapısı: doluysa site, şifre girilene kadar görünmez.
     Boşaltırsan site herkese açık olur. */
  siteLock: "emir2026",
  apiKey: "BURAYA_FIREBASE_API_KEY",
  authDomain: "BURAYA.firebaseapp.com",
  projectId: "BURAYA_FIREBASE_PROJECT_ID",
  storageBucket: "BURAYA.appspot.com",
  messagingSenderId: "",
  appId: ""
};

/* --------------------------------------------------------------------------
   Emir'in bulut yanıtı (isteğe bağlı ama ÖNERİLİR — internet varken çok hızlı)
   OpenAI uyumlu herhangi bir uç nokta çalışır (OpenAI, Groq, OpenRouter...).
   Anahtar tarayıcıda görünür; bu yüzden SADECE kısıtlı/salt-okunur bir anahtar
   kullanın ve sağlayıcıda kullanım limiti koyun. Boş bırakılırsa Emir,
   bilgi tabanından anında yanıt verir (yavaş model indirme yok).
   -------------------------------------------------------------------------- */
/* Yönetici şifresi — kayıt listesinde silme ve galeri yükleme için */
window.THAL_CONFIG.adminPass = "thal2026";

/* Öğretmen şifresi — öğretmen paneli (not, ödev, duyuru) için */
window.THAL_CONFIG.teacherPass = "ogretmen2026";

/* Öğretmen KAYIT kodu — öğretmen hesabı açarken sorulur (öğrenciler göremez).
   Bunu değiştirip yalnızca okul yönetimine iletin. */
window.THAL_CONFIG.teacherCode = "THAL-2026-YONETIM";

window.THAL_CONFIG.ai = {
  provider: "gemini",                       // "gemini" | "openai"
  enabled: true,                             // Emir Gemini ile yanıtlar (anahtar assets/ai-key.js)
  endpoint: "https://generativelanguage.googleapis.com/v1beta/models/",
  model: "gemini-3.1-flash-lite",            // hızlı + yüksek kota (yedek: gemini-3.5-flash-lite)
  key: ""                                   // anahtar assets/ai-key.js dosyasından okunur
};
