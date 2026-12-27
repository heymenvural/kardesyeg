/* =====================================================================
   3D ÇİZİM KALİTESİ
   Başlangıç çözünürlüğünü ekrana göre seçer; kare hızı düşerse
   çözünürlüğü kademeli azaltır (zayıf ekran kartı, projektör, 4K ekran).
===================================================================== */
const EN_COK_PIKSEL = 5e6, YAVAS_KARE = 36, ORNEK = 45, EN_AZ = 0.75;

export class Kalite {
  constructor(rd, degisti) { this.rd = rd; this.degisti = degisti; this.sinir = Math.min(devicePixelRatio, 2); this.sifirla(); }
  sifirla() { this.toplam = 0; this.sayi = 0; this.son = 0; }
  /* Kap boyutu değişince çağrılır */
  oran(w, h) { return Math.min(this.sinir, Math.max(1, Math.sqrt(EN_COK_PIKSEL / (w * h)))); }
  /* Her karede çağrılır */
  olc() {
    const t = performance.now(), dt = t - this.son; this.son = t;
    if (dt > 400) return; // sekme değişimi veya ilk kare
    this.toplam += dt;
    if (++this.sayi < ORNEK) return;
    const ort = this.toplam / this.sayi; this.toplam = this.sayi = 0;
    const simdi = this.rd.getPixelRatio();
    if (ort > YAVAS_KARE && simdi > EN_AZ) { this.sinir = Math.max(EN_AZ, simdi * 0.8); this.degisti(); }
  }
}
