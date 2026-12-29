/* =====================================================================
   ORTAK YARDIMCILAR — tanıtım sayfası ve platform aynı kodu kullanır
   (veri.js'ten sonra yüklenir)
===================================================================== */
const $ = (s, k=document) => k.querySelector(s);
const $$ = (s, k=document) => [...k.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const trMi = y => y.kod === 'TR';
const renk = y => trMi(y) ? `hsl(${y.h} 42% 32%)` : `hsl(${y.h} 46% 40%)`;
/* 3D salonun beklediği YEG biçimi (three.js virgüllü hsl ister) */
const salonYeg = y => y ? ({ id:y.id, ad:y.ad, kisa:y.kisa, kod:y.kod, ulke:y.ulke, renkHex:`hsl(${y.h}, 58%, 46%)`, emoji:URUN_EMOJI[y.urun[0]] }) : null;

const sayiYaz = n => n.toLocaleString('tr-TR');
/* Sayıyı 0'dan hedefe doğru saydırır: <b data-say="26"> */
function sayac(el){
  const hedef = +el.dataset.say, sure = 1300, t0 = performance.now();
  const f = t => { if (+el.dataset.say !== hedef) return; // bu arada değer değişti
    const p = Math.min(1,(t-t0)/sure), e = 1-Math.pow(1-p,3);
    el.textContent = sayiYaz(Math.round(hedef*e)); if(p<1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

/* ---------- Eşleştirme puanı (0–100) ----------
   %48 ortak ürün + %30 ortak öncelik + %14 sınır ötesi + %8 ortak dil */
function puan(a, b, urun=a.urun, onc=a.onc){
  const ou = b.urun.filter(u=>urun.includes(u)), oo = b.onc.filter(o=>onc.includes(o));
  const pu = urun.length ? Math.min(1, ou.length/Math.min(urun.length,b.urun.length)) : 0;
  const po = onc.length ? Math.min(1, oo.length/Math.min(onc.length,b.onc.length)) : 0;
  const sinir = a.kod!==b.kod, ortakDil = b.dil.filter(d=>a.dil.includes(d));
  let p = Math.round(100*(0.48*pu + 0.3*po + 0.14*(sinir?1:0) + 0.08*(ortakDil.length?1:0)));
  p = Math.max(18, Math.min(98, p));
  const neden = [];
  if (ou.length) neden.push('Ortak ürün: '+ou.join(', '));
  if (oo.length) neden.push('Ortak öncelik: '+oo.join(', '));
  if (sinir) neden.push('Sınır ötesi işbirliği');
  if (ortakDil.length) neden.push('Ortak dil: '+ortakDil.join(', '));
  return {p, ou, oo, neden};
}

