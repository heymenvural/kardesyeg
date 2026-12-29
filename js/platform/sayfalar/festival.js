/* ---------- Festival ---------- */
const STANT_INT = 12;
function festDurum(){
  if (!D.fest) D.fest = {lavande:3, evia:3, langhe:2, rosevalley:2, salento:1, transilvania:1, castanheiro:0, miodu:0, zagora:0, higueras:2, stant:{lavande:0, evia:1}};
  return D.fest;
}
const KOLON = ['Davet edilecek','Davet gönderildi','Katılım onaylandı','Stant atandı'];
const KOLON_IK = ['ekip','gonder','tik','bina'];
const SALON_YER = [['genel','Genel'],['sahne','Ana sahne'],['int','Uluslararası alan'],['tadim','Tadım'],['gorusme','Görüşmeler'],['panel','Panel']];
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)');
let fGunNo = 0, festOyun = null; // seçili program günü · oynatılan gün {g, i, t}

/* Başlıktaki süsler: flamalar, ışıklar, çadırlar, halay ekibi, uçuşan ürünler */
function festSusHTML(){
  const f = festDurum(), pal = ['#E3B341','#C4564A','#4C93DC','#7FB267','#F4F1E8'];
  const ip = (n, sark, sinif, ic) => Array.from({length:n},(_,i)=>{ const x=(i+.5)/n; return `<i class="${sinif}" style="left:${(x*100).toFixed(1)}%;top:${(Math.sin(x*Math.PI*3%Math.PI)*sark).toFixed(1)}px;${ic(i)}"></i>`; }).join('');
  const urun = [...new Set(Object.keys(f).filter(k=>k!=='stant' && f[k]>=2).map(k=>URUN_EMOJI[yeg(k).urun[0]]).filter(Boolean))].slice(0,6);
  const cadir = (x,g,r) => `<g transform="translate(${x} 0)"><path d="M6 150v-62h${g-12}v62z" fill="#F4F1E8" opacity=".95"/><path d="M14 150v-26h${g-28}v26z" fill="${r}" opacity=".85"/>${Array.from({length:6},(_,i)=>`<path d="M${i*g/6} 90l${(g/2-i*g/6)*.35} -34h${g/6*.65}l${(i*g/6+g/6-g/2)*.35} 34a${g/12} 8 0 0 1 -${g/6} 0z" fill="${i%2?'#fff':r}"/>`).join('')}</g>`;
  return `<div class="fh-ip" aria-hidden="true">${ip(33,26,'fl',i=>`background:${pal[i%5]};animation-delay:${-(i*.23).toFixed(2)}s`)}</div>
    <div class="fh-sahne" aria-hidden="true"><svg viewBox="0 0 420 170"><ellipse cx="210" cy="152" rx="205" ry="14" fill="#0F1E33" opacity=".45"/>${cadir(18,104,'#C4564A')}${cadir(158,104,'#E3B341')}${cadir(298,104,'#4C93DC')}
      ${Array.from({length:7},(_,i)=>`<g class="fh-kisi" style="animation-delay:${-(i%2)*.36}s"><path d="M${92+i*38} 138l19 -6 19 6" stroke="#F1D4B5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${87+i*38} 164v-10h10v10" stroke="#0F1E33" stroke-width="4" fill="none"/><rect x="${84+i*38}" y="133" width="16" height="22" rx="7" fill="${pal[(i+1)%4]}"/><circle cx="${92+i*38}" cy="125" r="7" fill="#F1D4B5"/><path d="M${85+i*38} 124a7 7 0 0 1 14 0z" fill="#2B211B"/></g>`).join('')}</svg>
      ${urun.map((e,i)=>`<span class="fh-urun" style="left:${8+i*15}%;animation-delay:${-(i*1.35).toFixed(2)}s">${e}</span>`).join('')}</div>`;
}
SAYFALAR.festival = () => {
  const f = festDurum(), ids = Object.keys(f).filter(k=>k!=='stant');
  const say = i => ids.filter(k=>f[k]>=i).length;
  return `<div class="sayfa">
    <div class="fest-hero rise">
      ${festSusHTML()}
      <div class="fh-yazi"><div class="ust-etiket" style="color:var(--altin-a)">${ik('festival',14)} Festivale davet ve koordinasyon</div>
        <h1>YEGFEST · <em>Türkiye–AB</em> Yerel Ürün Festivali</h1>
        <p>Kardeş YEG'ler festivale buradan davet edilir; yanıt, katılım, stant ve program tek ekrandan izlenir.</p>
        <div class="bilgi"><span>${ik('pin',16)} Ankara</span><span>${ik('takvim',16)} 2027 · tarih taslak</span><span>${ik('dunya',16)} <b style="color:#fff" id="fOnay" data-say="${say(2)}">0</b> uluslararası YEG onayladı</span></div>
        <div class="satir sar" style="margin-top:20px;gap:10px"><button class="btn altin" id="fGez">${ik('oynat',16)} Festival gününü oynat</button><button class="btn fh-btn" id="fPano">${ik('zarf',16)} Davet panosuna git</button></div>
      </div>
    </div>
    <div class="fest-yol" id="fKpi">${KOLON.map((k,i)=>`<div class="kart kpi rise" style="--i:${i}"><span class="fy-ik">${ik(KOLON_IK[i],20)}</span><div><div class="s" data-say="${ids.filter(x=>f[x]===i).length}">0</div><div class="l">${k}</div></div></div>`).join('')}</div>
    <div class="kart rise salon-kart" style="--i:2;margin-bottom:16px">
      <div class="salon-kap" id="salon3d">
        <div class="salon-ust">
          <div class="segment koyu" id="salonGor">${SALON_YER.map(([g,a])=>`<button data-g="${g}" class="${g==='genel'?'on':''}">${a}</button>`).join('')}<button data-g="tur">${ik('parilti',13)} Sinematik tur</button></div>
          <div class="segment koyu"><button id="salonGece" aria-pressed="false">${ik('ay',14)} Akşam gösterisi</button></div>
        </div>
        <div class="salon-alt" id="salonAlt"></div>
        <div class="salon-pop" id="salonPop"></div>
      </div>
    </div>
    <div class="kart pad rise" style="--i:2;margin-bottom:16px"><div class="satir arasi sar" style="margin-bottom:14px"><div><h2>Davet panosu</h2><div class="soluk k12" style="margin-top:3px">Kartı düğmesiyle ilerletin ya da başka sütuna sürükleyin</div></div>
      <div class="satir sar" style="min-width:0"><select class="f" id="fEkle" style="width:auto;max-width:min(260px,100%);min-width:0">${Y.filter(y=>!trMi(y)&&!(y.id in f)).map(y=>`<option value="${y.id}">${esc(y.ad)}${kardesMi(y.id)?' · kardeş':''}</option>`).join('')}</select><button class="btn ana k" id="fEkleBtn">${ik('arti',14)} Panoya ekle</button></div></div>
      <div class="kanban" id="kanban">${kanbanHTML()}</div></div>
    <div class="grid" id="fIzgara">
      <div class="kart pad rise" style="--i:3"><div class="satir arasi" style="margin-bottom:12px"><h2>Uluslararası stantlar</h2><span class="soluk k12">${STANT_INT} stant · tıklayınca salonda gösterilir</span></div><div class="soluk k12 sp-sahne">Ana sahne yönü</div><div class="stant-plan" id="stantListe">${stantListeHTML()}</div></div>
      <div class="kart pad rise" style="--i:4"><div class="satir arasi" style="margin-bottom:12px"><h2>Program taslağı</h2><span class="soluk k12">oturuma tıklayın, salonda yerini görün</span></div>
        <div class="sekmeler" id="fGun">${['1. gün','2. gün','3. gün'].map((g,i)=>`<button data-g="${i}" class="${i===fGunNo?'on':''}">${g}</button>`).join('')}</div><div id="fProg" class="fprog">${programHTML(fGunNo)}</div></div>
    </div>
  </div>`;
};
function kanbanHTML(){
  const f=festDurum(); const ids=Object.keys(f).filter(k=>k!=='stant');
  const eylem=['Davet gönder','Yanıt geldi (demo)','Stant ata'];
  return KOLON.map((k,i)=>`<div class="kolon" data-k="${i}"><div class="kb">${k}<span>${ids.filter(x=>f[x]===i).length}</span></div>
    ${ids.filter(x=>f[x]===i).map(id=>{const y=yeg(id); return `<div class="kk" id="kk-${id}" data-id="${id}" draggable="true"><div class="satir">${avS(y)}<div style="min-width:0;flex:1"><b style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(y.ad)}</b><span class="soluk" style="font-size:11.5px">${esc(y.ulke)}${kardesMi(id)?' · kardeş':''}</span></div></div>
      ${i===3?`<div class="satir arasi" style="margin-top:10px"><span class="cip u" style="margin:0">Stant U-${(f.stant[id]??0)+1}</span><button class="btn cizgi k" onclick="davetMektubu('${id}')">${ik('belge',14)} Mektup</button></div>`:`<div class="satir" style="margin-top:10px;gap:6px">${i===1?`<button class="btn cizgi k" onclick="davetMektubu('${id}')" title="Davet mektubu">${ik('belge',14)}</button>`:''}<button class="btn ${i===2?'altin':'ana'} k" style="flex:1" onclick="festIlerle('${id}')">${eylem[i]}</button></div>`}</div>`;}).join('')}
    ${ids.some(x=>f[x]===i)?'':`<div class="kolon-bos">${ik(KOLON_IK[i],20)}<span>Henüz kimse yok</span></div>`}
  </div>`).join('');
}
/* WebGL yoksa gösterilen 2D salon planı */
function salonSVG(){
  const f=festDurum(), atanan=Object.entries(f.stant); let s='';
  s+=`<rect x="2" y="2" width="596" height="356" rx="14" fill="#FDFCF8" stroke="#CFC5A8" stroke-width="2"/>`;
  s+=`<rect x="20" y="20" width="250" height="34" rx="8" fill="#14263F"/><text x="145" y="41" text-anchor="middle" style="fill:#fff;font-size:11px">Türkiye YEG'leri · ilçe stantları</text>`;
  for(let r=0;r<4;r++) for(let c=0;c<7;c++) s+=`<rect class="stant dolu" x="${22+c*36}" y="${66+r*36}" width="27" height="30" rx="4"/>`;
  s+=`<rect x="300" y="20" width="280" height="34" rx="8" fill="#2E78C7"/><text x="440" y="41" text-anchor="middle" style="fill:#fff;font-size:11px">Uluslararası YEG alanı</text>`;
  for(let i=0;i<STANT_INT;i++){ const r=Math.floor(i/4), c=i%4, x=300+c*71, y=66+r*48; const a=atanan.find(([,v])=>v===i);
    s+=`<rect class="stant int ${a?'atandi':''}" x="${x}" y="${y}" width="64" height="40" rx="6"/><text x="${x+32}" y="${y+18}" text-anchor="middle">${a?yeg(a[0]).kisa+' · '+yeg(a[0]).kod:'U-'+(i+1)}</text><text x="${x+32}" y="${y+31}" text-anchor="middle" style="font-weight:600;font-size:8px;fill:#5F6B7A">${a?'U-'+(i+1):'boş'}</text>`; }
  s+=`<rect x="20" y="222" width="250" height="60" rx="10" fill="#E8F0E3" stroke="#BCD2B0"/><text x="145" y="256" text-anchor="middle">Tadım ve ortak sofra alanı</text>`;
  s+=`<rect x="300" y="222" width="135" height="60" rx="10" fill="#FBF3D9" stroke="#EBD9A0"/><text x="367" y="250" text-anchor="middle">Kardeş YEG</text><text x="367" y="262" text-anchor="middle">görüşme alanı</text>`;
  s+=`<rect x="445" y="222" width="135" height="60" rx="10" fill="#E6EFFA" stroke="#C7DBF0"/><text x="512" y="256" text-anchor="middle">Panel salonu</text>`;
  s+=`<rect x="160" y="300" width="280" height="40" rx="10" fill="#14263F"/><text x="300" y="324" text-anchor="middle" style="fill:#E3B341;font-size:11px">ANA SAHNE</text>`;
  return `<svg viewBox="0 0 600 360">${s}</svg>`;
}
const PROGRAM = [
  [['10:00','Açılış ve uluslararası YEG karşılaması','Ana sahne'],['11:30','Uluslararası stant alanı açılışı','Uluslararası alan'],['14:00','Panel: Coğrafi işaretli ürünlerde Türkiye–AB işbirliği','Panel salonu'],['17:00','Ortak sofra: yöresel lezzetler','Tadım alanı']],
  [['10:00','Kardeş YEG tanışma oturumları (eşleştirmeli)','Görüşme alanı'],['13:30','Atölye: Ortak proje nasıl kurulur?','Panel salonu'],['15:30','Üretici pazarı ve B2B görüşmeler','Stant alanları'],['19:00','Halk oyunları ve müzik','Ana sahne']],
  [['10:00','Gençlik buluşması: Erasmus+ ve Avrupa Dayanışma Programı','Panel salonu'],['12:00','Kardeşlik protokollerinin imzası','Ana sahne'],['14:00','Kapanış ve 2028 ev sahibi duyurusu','Ana sahne']]
];
const PROGRAM_YER = {'Ana sahne':['sahne','yildiz'],'Uluslararası alan':['int','dunya'],'Panel salonu':['panel','ekip'],'Tadım alanı':['tadim','urun'],'Görüşme alanı':['gorusme','bag'],'Stant alanları':['tr','bina']};
const aksamMi = s => +s.slice(0,2) >= 17;
function programHTML(g){ return PROGRAM[g].map(([s,a,y],i)=>`<button class="po rise ${festOyun?.g===g&&festOyun.i===i?'on':''}" data-i="${i}" style="--i:${i}"><b>${s}</b><span class="nk">${ik(PROGRAM_YER[y][1]==='urun'?'kalp':PROGRAM_YER[y][1],14)}</span><span style="min-width:0"><span class="ba">${esc(a)}</span><span class="soluk k12">${esc(y)}${aksamMi(s)?' · akşam':''}</span></span></button>`).join(''); }
/* Bir oturumu 3D salonda gösterir */
function oturumGoster(g, i){
  const [s,,y] = PROGRAM[g][i]; salonSec(PROGRAM_YER[y][0]);
  if (aktifSalon) { geceAyarla(aksamMi(s)); aktifSalon.yer(PROGRAM_YER[y][0]); }
  $$('#fProg .po').forEach((b,k)=>b.classList.toggle('on', g===fGunNo && k===i));
}
const OTURUM_MS = 6500;
function festOynat(){
  festDur(); festOyun = {g:fGunNo, i:-1, t:0}; $('#salonPop')?.classList.remove('on');
  $('#salon3d')?.scrollIntoView({behavior:AZ_HAREKET.matches?'auto':'smooth', block:'center'});
  const adim = () => {
    if (!festOyun) return; if (!$('#salon3d')) return festDur();
    if (++festOyun.i >= PROGRAM[festOyun.g].length) { festDur(); geceAyarla(false); aktifSalon?.genel(); salonSec('genel'); return; }
    oturumGoster(festOyun.g, festOyun.i); salonAltCiz(); festOyun.t = setTimeout(adim, OTURUM_MS);
  };
  adim();
}
function festDur(){ if (!festOyun) return; clearTimeout(festOyun.t); festOyun = null; $$('#fProg .po').forEach(b=>b.classList.remove('on')); salonAltCiz(); }
function salonAltCiz(){
  const k = $('#salonAlt'); if (!k) return;
  if (!festOyun) { k.innerHTML = `<div class="sa-ipucu">Sürükle: döndür · Ctrl + tekerlek: yakınlaştır · mavi alandaki bir standa tıklayın</div>`; return; }
  const {g,i} = festOyun, [s,a,y] = PROGRAM[g][i];
  k.innerHTML = `<div class="sa-kart"><div class="sa-saat">${s}<small>${g+1}. gün</small></div><div style="min-width:0;flex:1"><b>${esc(a)}</b><span>${esc(y)}</span><div class="sa-iz">${PROGRAM[g].map((_,n)=>`<i class="${n<i?'bitti':n===i?'on':''}"><u></u></i>`).join('')}</div></div><button class="sa-dur" aria-label="Oynatmayı durdur" onclick="festDur()">${ik('dur',16)}</button></div>`;
}
const salonSec = g => $$('#salonGor button').forEach(x=>x.classList.toggle('on',x.dataset.g===g));
function geceAyarla(acik){
  if (aktifSalon && !!aktifSalon.geceHedef !== acik) aktifSalon.geceYap(acik);
  $('#salon3d')?.classList.toggle('gece', acik); const b = $('#salonGece'); if (b) { b.classList.toggle('on', acik); b.setAttribute('aria-pressed', acik); }
}
/* Panoyu ve sayaçları güncel duruma göre yeniler */
function festCiz(id){
  if (!$('#kanban')) return; const f = festDurum(), ids = Object.keys(f).filter(k=>k!=='stant');
  const yaz = (e, n) => { e.dataset.say = n; e.textContent = n; };
  const eski = new Map($$('#kanban .kk').map(e => [e.dataset.id, e.getBoundingClientRect()]));
  $('#kanban').innerHTML = kanbanHTML();
  if (!AZ_HAREKET.matches) $$('#kanban .kk').forEach(e => { // kartlar eski yerlerinden yenisine kayar, ilerleyen kart uçar
    const o = eski.get(e.dataset.id); if (!o) return e.classList.add('gel');
    const n = e.getBoundingClientRect(), x = o.left-n.left, y = o.top-n.top; if (!x && !y) return;
    if (e.dataset.id !== id) return e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}], {duration:420, easing:'cubic-bezier(.2,.8,.2,1)'});
    e.classList.add('ucuyor'); e.insertAdjacentHTML('beforeend', `<span class="kk-rozet">${ik(KOLON_IK[f[id]],16)}</span>`);
    e.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${x*.45}px,${y*.45-14}px) rotate(${x<0?4:-4}deg) scale(1.06)`,offset:.5},{transform:'none'}], {duration:760, easing:'cubic-bezier(.4,.1,.2,1)'}).onfinish = () => { e.classList.remove('ucuyor'); };
  });
  $$('#fKpi .s').forEach((e,i) => { const n = ids.filter(k=>f[k]===i).length, art = n > +e.textContent; yaz(e, n); if (art) { const k = e.closest('.kpi'); k.classList.remove('arti'); void k.offsetWidth; k.classList.add('arti'); } });
  yaz($('#fOnay'), ids.filter(k=>f[k]>=2).length);
}
function festIlerle(id){
  const f=festDurum(), y=yeg(id);
  let bosStant = null;
  if (f[id]===2) {
    const dolu=new Set(Object.values(f.stant)); bosStant = Array.from({length:STANT_INT},(_,i)=>i).find(i=>!dolu.has(i));
    if (bosStant===undefined) return toast(`${STANT_INT} uluslararası stantın tamamı dolu`,'bina');
  }
  f[id]=Math.min(3,f[id]+1); if (bosStant!==null) f.stant[id]=bosStant; kaydet();
  const adim = f[id];
  if (adim===2) { AKIS.unshift({tip:'fest',metin:`<b data-y="${id}">${esc(y.ad)}</b> YEGFEST davetini kabul etti`,z:Date.now()}); bildirimEkle(`<b>${esc(y.ad)}</b> YEGFEST katılımını onayladı`,'festival','festival'); }
  toast(['',`Davet gönderildi: <b>${esc(y.ad)}</b>`,`<b>${esc(y.ad)}</b> katılımını onayladı`,`<b>${esc(y.ad)}</b> U-${f.stant[id]+1} numaralı standa yerleştirildi`][adim], ['','gonder','tik','bina'][adim]);
  festCiz(id); if (adim===3 && $('#kanban')) stantGoster(id);
}
/* Sürükleyip bırakma: ileri adımlar sırayla işlenir, geri alınınca stant boşalır */
function festTasi(id, k){
  const f = festDurum(); if (!(id in f) || f[id]===k) return;
  if (k > f[id]) { while (f[id] < k) { const o = f[id]; festIlerle(id); if (f[id]===o) break; } return; }
  const y = yeg(id); f[id] = k; delete f.stant[id]; kaydet(); festCiz(id);
  $('#stantListe').innerHTML = stantListeHTML(); stantListeBagla(); aktifSalon?.stantlariGuncelle(salonStantlari(), false);
  toast(`<b>${esc(y.ad)}</b> “${KOLON[k]}” sütununa alındı`, KOLON_IK[k]);
}
function kanbanBagla(){
  const kb = $('#kanban'); let id = null; const temizle = () => $$('.kolon',kb).forEach(c=>c.classList.remove('hedef'));
  kb.addEventListener('dragstart', e => { const k = e.target.closest('.kk'); if (!k) return; id = k.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); requestAnimationFrame(()=>k.classList.add('surukle')); });
  kb.addEventListener('dragover', e => { const c = e.target.closest('.kolon'); if (!c || !id) return; e.preventDefault(); if (!c.classList.contains('hedef')) { temizle(); c.classList.add('hedef'); } });
  kb.addEventListener('drop', e => { const c = e.target.closest('.kolon'), x = id; if (!c || !x) return; e.preventDefault(); temizle(); id = null; $('#kk-'+x)?.classList.remove('surukle'); festTasi(x, +c.dataset.k); });
  kb.addEventListener('dragend', () => { temizle(); $$('.surukle',kb).forEach(k=>k.classList.remove('surukle')); id = null; });
}
function festivaleDavet(id){ const f=festDurum(); if(trMi(yeg(id))){ toast('Türkiye YEG\'leri ilçe stantlarıyla katılır; davet panosu uluslararası YEG\'ler içindir','festival'); return; }
  if(!(id in f)) f[id]=0; kaydet(); git('festival'); setTimeout(()=>{ const el=$('#kk-'+id); el?.scrollIntoView({behavior:'smooth',block:'center'}); el?.classList.add('gel'); },500); }
function davetMektubu(id){
  const y=yeg(id), b=ben();
  const metin = `Sayın ${y.kisi[0]},\n${y.ad}\n\n${b.ad} olarak, kardeş YEG ağımız aracılığıyla sizi Ankara'da düzenlenecek YEGFEST · Türkiye–AB Yerel Ürün Festivali'ne davet etmekten mutluluk duyarız.\n\nFestivalde uluslararası YEG alanında size bir stant ayrılacak; ${y.urun.slice(0,2).join(' ve ')} ürünlerinizi tanıtma, Türk YEG'leriyle tanışma oturumlarına katılma ve ortak proje atölyelerinde yer alma imkânı bulacaksınız.\n\nUlaşım ve konaklama giderleri katılımcı YEG'in kendi bütçesinden; stant, ortak program ve yerel koordinasyon ev sahibi tarafından karşılanacaktır.\n\nSaygılarımızla,\n${b.kisi[0]}\n${b.kisi[1]}, ${b.ad}`;
  const en = `Dear ${y.kisi[0]},\n\nOn behalf of ${b.ad}, we are pleased to invite ${y.ad} to YEGFEST – Türkiye–EU Local Products Festival in Ankara. A stand in the international LAG area, matchmaking sessions and joint project workshops await you. Travel and accommodation are covered by participating LAGs; the stand and programme are provided by the host.\n\nKind regards,\n${b.kisi[0]}`;
  const m = modal({baslik:'Davet mektubu', genis:true, govde:`<div class="sekmeler" id="mSek"><button class="on" data-d="tr">Türkçe</button><button data-d="en">English</button></div><div class="mektup" id="mMetin">${esc(metin)}</div><p class="soluk k12" style="margin:10px 0 0">Vize başvurularında kullanılabilecek resmî davet yazısı festival sekretaryasınca ayrıca düzenlenir.</p>`,
    eylem:`<button class="btn cizgi" id="mKop">${ik('belge',16)} Kopyala</button><button class="btn altin" id="mGon">${ik('zarf',16)} Mektubu gönder</button>`});
  let d='tr'; $$('#mSek button',m.el).forEach(b=>b.onclick=()=>{ d=b.dataset.d; $$('#mSek button',m.el).forEach(x=>x.classList.toggle('on',x===b)); $('#mMetin',m.el).textContent = d==='tr'?metin:en; });
  $('#mKop',m.el).onclick=()=>{ navigator.clipboard?.writeText(d==='tr'?metin:en).catch(()=>{}); toast('Mektup panoya kopyalandı','belge'); };
  $('#mGon',m.el).onclick=()=>{ m.kapat(); const f=festDurum(); if(f[id]===0) festIlerle(id); else toast(`Mektup iletildi: <b>${esc(y.ad)}</b>`,'zarf'); };
}
function stantListeHTML(){
  const f = festDurum(), es = Object.fromEntries(Object.entries(f.stant).map(([id,i])=>[i,id]));
  return Array.from({length:STANT_INT},(_,i)=>{ const id=es[i], y=id&&yeg(id);
    return `<button class="stant-s ${y?'dolu':''}" data-i="${i}"><span class="no">U-${i+1}</span>${y?`<span class="se">${URUN_EMOJI[y.urun[0]]||''}</span><span class="ad">${esc(y.ad)}</span>`:`<span class="se yok">${ik('arti',16)}</span><span class="ad soluk">Boş</span>`}</button>`; }).join('');
}
function stantGoster(id){
  const f = festDurum(), i = f.stant[id]; $('#stantListe') && ($('#stantListe').innerHTML = stantListeHTML(), stantListeBagla());
  if (aktifSalon?.kok.isConnected) { festDur(); salonSec(null); aktifSalon.stantAta(i, salonYeg(yeg(id))); $('#salon3d')?.scrollIntoView({behavior:'smooth', block:'center'}); }
}
function stantListeBagla(){ $$('#stantListe .stant-s').forEach(b => b.onclick = () => { festDur(); aktifSalon?.odakla(+b.dataset.i); $('#salon3d')?.scrollIntoView({behavior:'smooth', block:'center'}); stantPop({i:+b.dataset.i, yeg: (()=>{ const e=Object.entries(festDurum().stant).find(([,v])=>v===+b.dataset.i); return e?{id:e[0]}:null; })()}); }); }
function stantPop(st){
  const pop = $('#salonPop'); if (!pop) return; festDur(); salonSec(null);
  const f = festDurum();
  if (st.yeg) {
    const y = yeg(st.yeg.id);
    pop.innerHTML = `<div class="satir" style="gap:12px">${av(y)}<div style="min-width:0"><b>${esc(y.ad)}</b><div class="soluk k12">${esc(y.yer)} · Stant U-${st.i+1}</div></div><button class="kapat" onclick="$('#salonPop').classList.remove('on')">${ik('x',16)}</button></div>
      <div style="margin:10px 0">${y.urun.map(u=>`<span class="cip u">${URUN_EMOJI[u]||''} ${esc(u)}</span>`).join('')}</div>
      <div class="satir"><button class="btn altin k" onclick="git('yeg/${y.id}')">Profili aç</button><button class="btn cizgi k" onclick="mesajBaslat('${y.id}')">${ik('mesaj',14)} Mesaj</button></div>`;
  } else {
    const aday = Object.keys(f).filter(k=>k!=='stant' && f[k]===2);
    pop.innerHTML = `<div class="satir arasi"><b>Stant U-${st.i+1} · boş</b><button class="kapat" onclick="$('#salonPop').classList.remove('on')">${ik('x',16)}</button></div>
      <p class="soluk k12" style="margin:6px 0 10px">Katılımını onaylamış bir YEG'i bu standa yerleştirin.</p>
      ${aday.length ? aday.map(id=>{const y=yeg(id);return `<button class="stant-s" style="width:100%;margin-bottom:6px" onclick="stantAtaManuel('${id}',${st.i})">${avS(y)}<span class="ad">${esc(y.ad)}</span><span class="no" style="margin-left:auto">Yerleştir →</span></button>`;}).join('') : '<div class="soluk k12">Stant bekleyen onaylı YEG yok. Önce davet panosunda bir YEG\'i “Katılım onaylandı” sütununa taşıyın.</div>'}`;
  }
  pop.classList.add('on');
}
function stantAtaManuel(id, i){
  const f = festDurum(); f[id] = 3; f.stant[id] = i; kaydet();
  festCiz(id);
  $('#salonPop').classList.remove('on'); stantGoster(id);
  toast(`<b>${esc(yeg(id).ad)}</b> U-${i+1} numaralı standa yerleştirildi`, 'bina');
}
SAYFALAR.festival.sonra = () => {
  if (!YUMUSAK) festDur();
  stantListeBagla(); kanbanBagla(); salonAltCiz();
  const programBagla = () => $$('#fProg .po').forEach(b => b.onclick = () => { festDur(); oturumGoster(fGunNo, +b.dataset.i); $('#salon3d').scrollIntoView({behavior:'smooth', block:'center'}); });
  programBagla(); $('#fGez').onclick = festOynat;
  $('#fPano').onclick = () => $('#kanban').scrollIntoView({behavior:'smooth', block:'center'});
  salonKur($('#salon3d'), { onStant: st => stantPop(st), onDokun: () => { festDur(); salonSec(null); } }).then(s => {
    if (!s) return; if (!YUMUSAK) { s.genel(); geceAyarla(false); } else { geceAyarla(!!s.geceHedef); if (festOyun) salonSec(PROGRAM_YER[PROGRAM[festOyun.g][festOyun.i][2]][0]); }
    $$('#salonGor button').forEach(b => b.onclick = () => { const g = b.dataset.g; festDur(); salonSec(g); $('#salonPop').classList.remove('on');
      if (g==='genel') s.genel(); else if (g==='tur') s.tur(); else s.yer(g); });
    $('#salonGece').onclick = () => { festDur(); geceAyarla(!s.geceHedef); };
  });
  $('#fEkleBtn').onclick = () => { const v=$('#fEkle').value; if(!v) return; festDurum()[v]=0; kaydet(); yenile(true); setTimeout(()=>$('#kk-'+v)?.classList.add('gel'),30); toast(`<b>${esc(yeg(v).ad)}</b> davet panosuna eklendi`,'arti'); };
  $$('#fGun button').forEach(b=>b.onclick=()=>{ $$('#fGun button').forEach(x=>x.classList.toggle('on',x===b)); festDur(); fGunNo=+b.dataset.g; $('#fProg').innerHTML=programHTML(fGunNo); programBagla(); });
};

