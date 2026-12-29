# YEG Kardeş · Türkiye–Avrupa YEG Ağı (prototip)

Türkiye ve Avrupa'daki Yerel Eylem Gruplarının (YEG) tanıştığı, kardeş YEG olduğu, ortak proje kurduğu ve YEGFEST'te buluştuğu platformun tıklanabilir prototipi.

> **Prototip · resmî site değildir.** YEG'ler, kişiler, projeler ve mesajlar kurgusaldır. Değişiklikler yalnızca tarayıcıda (`localStorage`) tutulur.

## Sayfalar

| Adres | İçerik |
|---|---|
| `/` (`index.html`) | Tanıtım: sabit 3D dünya küresi, kaydırdıkça değişen sahneler, 3D festival salonu turu |
| `/platform` (`platform.html`) | Platform: genel bakış, ağ küresi/haritası, YEG profilleri, kardeş eşleştirme, ortak projeler ve proje oluşturma, festival daveti (3D salon), mesajlar, fon rehberi |

Platformda doğrudan bir bölüme bağlantı verilebilir, örn. `platform.html#eslesme`, `platform.html#festival`, `platform.html#yeg/evia`.

## Klasör yapısı

```
index.html            tanıtım sayfası
platform.html         platform kabuğu
css/
  fontlar.css         yazı tipleri (yerel kopya)
  app.css             platform arayüzü
  uc3.css             3D görünümler, segment düğmeleri, kart eğme efekti
  landing.css         tanıtım sayfası
js/
  data/veri.js        YEG'ler, projeler, mesajlar, koordinatlar  ← içerik buradan düzenlenir
  ortak.js            iki sayfanın ortak yardımcıları (eşleştirme puanı, sayaç, renk)
  3d/kure.js          Three.js dünya küresi (gerçek arazi yüzeyi, ışık sütunları, akan yaylar)
  3d/salon.js         Three.js YEGFEST salonu (stantlar, sahne ve halay ekibi, ziyaretçiler, akşam gösterisi, kamera turu)
  3d/kalite.js        cihaz yavaşlarsa 3D çözünürlüğünü kendiliğinden düşürür
  3d/index.js         3D modüllerini platforma açar (window.YEG3D)
  platform/           platform mantığı (durum, arayüz, akış, 3D köprüsü)
  platform/harita-motoru.js  ağ haritası: 3D küre + 2D düz görünüm (MapLibre GL)
  platform/sayfalar/  her sayfa ayrı dosya
  landing.js          tanıtım sahneleri (GSAP ScrollTrigger)
data/harita/          gerçek harita verisi: arazi karoları (karo/), ülke, il ve şehirler, YEG bölgeleri, küre dokuları
data/kure.json        küredeki ülke sınırları (world-atlas'tan üretildi)
vendor/               three.js 0.160, MapLibre GL 6.23, OrbitControls, GSAP 3.12, yazı tipleri (yerel kopya, CDN gerekmez)
```

## Yeni YEG veya proje eklemek

- **YEG:** `js/data/veri.js` içinde `Y` dizisine bir kayıt, `KOORD` nesnesine `[enlem, boylam]` ekleyin. Harita ve küre bu koordinatı doğrudan kullanır. (İsteğe bağlı: il/bölge alanının da boyanması için `data/harita/bolgeler.json` dosyasına `yid` alanı YEG kimliği olan bir çokgen ekleyin.)
- **Kardeş bağı:** `BAGLAR` dizisine `['yeg1','yeg2']`.
- **Proje:** `PR` dizisine mevcut kayıtlardan birini örnek alarak ekleyin.

## Sunum öncesi

- **Sunum turu:** Sol menüdeki “Sunum turu” platformu 10 adımda gezdirir. ← → tuşları veya sunum kumandasıyla ilerler, Esc kapatır. Metinler `js/platform/sunum.js` içindedir.
- **Temiz başlangıç:** Platformun en altındaki "Başa dön" tüm denemeleri siler.
- **İnternet:** Sayfalar dış bağlantı kullanmaz; yerel sunucuyla internetsiz de çalışır.
- **Simüle edilenler:** Teklif, başvuru ve mesaj yanıtları birkaç saniye içinde kendiliğinden gelir. Canlı akış, otomatik çeviri ve festival yanıtları da örnektir.
- **Tarihler:** "Yaklaşan" etkinlikler ve son başvuru günleri açılış gününe göre hesaplanır (`veri.js`: `gun`, `tarihYaz`).
- **Hesap değiştirme:** Örnek mesaj ve bildirimler yalnızca Menderes Vadisi YEG hesabındadır.
- **Festival gösterisi:** “Festival gününü oynat” seçili günün programını salonda sırayla gezer; 17:00 ve sonrasındaki oturumlarda akşam ışıkları açılır. Davet kartları sütunlar arasında sürüklenebilir.
- **3D salon:** Tekerlek sayfayı kaydırır; yakınlaştırmak için Ctrl + tekerlek.

## Harita verisi

Harita, [Natural Earth](https://www.naturalearthdata.com) verisinden (kamu malı) hazırlanmıştır ve tümü depodadır; harita servisi, API anahtarı veya internet gerekmez. Arazi karoları dünya için 0–3, Avrupa–Türkiye için 4–5 yakınlık düzeylerini kapsar.

## Yerelde çalıştırma

ES modülleri ve `fetch` kullanıldığı için dosyayı çift tıklayarak değil, küçük bir sunucuyla açın:

```bash
npx serve .
# veya
python -m http.server 8000
```

## Yayın

Vercel'de "Other" çerçevesiyle, build adımı olmadan statik olarak yayınlanır. `main` dalına her push otomatik yayınlanır.
