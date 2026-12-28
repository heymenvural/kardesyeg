/* =====================================================================
   SUNUM TURU — platformu adım adım anlatan bant
   ←/→ veya sunum kumandası (PageUp/PageDown) ile ilerler, Esc kapatır.
   Turda veri değiştirilmez: teklif, davet veya mesaj gönderilmez.
===================================================================== */
const SUNUM = [
  { h:'genel', b:'Ağa genel bakış', m:() => `${Y.length} YEG, ${new Set(Y.map(y=>y.ulke)).size} ülke ve ${tumBaglar().length} kardeş bağı tek ekranda. Canlı akış ağdaki hareketleri gösterir.` },
  { h:'harita', b:'Gerçek harita üzerinde ağ', m:() => 'Her işaret bir YEG, her çizgi bir kardeş bağı veya ortak proje.', once:() => Object.assign(hDurum, { mod:'3d', u:'', g:'', q:'', sec:null, kardes:true, proje:true }) },
  { h:'harita', b:'Bir YEG’in bağlantıları', m:() => `${esc(ben().ad)} seçili: ${kardesleri(D.aktif).length} kardeş YEG ve ${yegProjeleri(D.aktif).length} ortak proje.`, once:() => Object.assign(hDurum, { mod:'3d', u:'', g:'', q:'', sec:D.aktif }) },
  { h:'harita', b:'Türkiye’deki YEG’ler', m:() => '2D görünüm ve süzgeç: ülkeye, ürüne veya ada göre arama yapılır.', once:() => Object.assign(hDurum, { mod:'2d', u:'', g:'tr', q:'', sec:null }) },
  { h:'yeg/evia', b:'YEG profili', m:() => 'Ürünler, öncelikler, aranan iş birliği ve sizinle uyum puanı tek sayfada.' },
  { h:'eslesme', b:'Kardeş YEG eşleştirme', m:() => 'Ürün, öncelik ve dil uyumuna göre bütün ağ taranır, en uygun adaylar sıralanır.', kay:'#eKure', sonra:() => $('#eBasla')?.click() },
  { h:'proje/genc2027', b:'Ortak proje', m:() => 'İş planı, ortaklar, açık yerler ve bütçe dağılımı herkes için görünür.' },
  { h:'festival', b:'YEGFEST’te buluşma', m:() => 'Davetler ve stantlar buradan yönetilir, salon üç boyutlu gezilir.', kay:'#salon3d', sonra:() => $('#salonGor [data-g=tur]')?.click() },
  { h:'mesajlar', b:'Dil engeli olmadan yazışma', m:() => 'Her YEG kendi dilinde yazar, mesaj karşı tarafın dilinde görünür (prototipte örnek çeviri).' },
  { h:'fon', b:'Finansman', m:() => 'Kullanılabilecek kaynaklar ve festival için örnek maliyet hesabı.' }
];
let sunumNo = -1, sunumZ = 0;
const sunumEl = document.createElement('div');
sunumEl.id = 'sunum'; sunumEl.hidden = true;
sunumEl.setAttribute('role', 'region'); sunumEl.setAttribute('aria-label', 'Sunum turu');
document.body.append(sunumEl);

function sunumGit(n){
  if (n < 0) return;
  if (n >= SUNUM.length) return sunumBitir();
  clearTimeout(sunumZ); sunumNo = n;
  const a = SUNUM[n]; a.once?.(); git(a.h);
  sunumEl.hidden = false; document.body.classList.add('sunumda');
  sunumEl.innerHTML = `<div class="sn-c">${SUNUM.map((_,i) => `<i class="${i<=n?'on':''}"></i>`).join('')}</div>
    <div class="sn-y" aria-live="polite"><b>${a.b}</b><span>${a.m()}</span></div>
    <div class="sn-d"><small>${n+1} / ${SUNUM.length}</small><button type="button" class="btn k cam-btn" data-s="-1" ${n?'':'disabled'}>${ik('geri',14)} Geri</button><button type="button" class="btn altin k" data-s="1">${n===SUNUM.length-1?'Bitir':`İleri ${ik('ok',14)}`}</button><button type="button" class="btn k cam-btn" data-s="0" aria-label="Turu kapat" title="Turu kapat (Esc)">${ik('x',14)}</button></div>`;
  $$('[data-s]', sunumEl).forEach(b => b.onclick = () => +b.dataset.s ? sunumGit(sunumNo + +b.dataset.s) : sunumBitir());
  sunumZ = setTimeout(() => {
    const k = a.kay && $(a.kay);
    if (k) scrollTo({ top:k.getBoundingClientRect().top+scrollY-84, behavior:'smooth' });
    a.sonra?.();
  }, 900);
}
function sunumBitir(){ clearTimeout(sunumZ); sunumNo = -1; sunumEl.hidden = true; document.body.classList.remove('sunumda'); }

/* Yakalama aşamasında dinlenir: harita odaktayken de oklar turu ilerletir */
document.addEventListener('keydown', e => {
  if (sunumNo < 0 || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return;
  const y = { ArrowRight:1, PageDown:1, ArrowLeft:-1, PageUp:-1 }[e.key];
  if (y) { e.preventDefault(); e.stopPropagation(); sunumGit(sunumNo+y); }
  else if (e.key === 'Escape' && !$('.modal-perde') && !$('#palet.on')) sunumBitir();
}, true);

$('#sunumBtn').innerHTML = ik('ok',16) + ' Sunum turu';
$('#sunumBtn').onclick = () => { $('#side').classList.remove('acik'); $('#perde').classList.remove('acik'); sunumGit(0); };
