/* =====================================================================
   HARİTA MOTORU (MapLibre GL) — gerçek arazi haritası, 3D küre ve 2D düz görünüm
   - Tüm veriler data/harita/ içindedir; internet bağlantısı gerekmez
   - Tek örnek (HARITA) sayfalar arasında taşınır: ağ haritası, profil, proje
   - Konumlar veri.js içindeki KOORD'dan gelir
===================================================================== */
let HARITA = null, ML_SOZ = null;
const HV = new URL('data/harita/', document.baseURI).href;
const YAZI = ['Plus Jakarta Sans'];
const mlYukle = () => ML_SOZ ??= Promise.all([
  import(new URL('vendor/maplibre/maplibre-gl.mjs', document.baseURI).href),
  document.fonts.load('700 16px "Plus Jakarta Sans"', 'Aığşİ').catch(() => {})
]).then(([m]) => m).catch(e => { ML_SOZ = null; throw e; });

const bosGJ = () => ({ type:'FeatureCollection', features:[] });
/* İki nokta arasında hafif kavisli yol (Mercator düzleminde) */
function haritaEgri(a, b, n = 48){
  const X = lo => lo/360, Yk = la => Math.log(Math.tan(Math.PI/4 + la*Math.PI/360))/(2*Math.PI), enl = v => Math.atan(Math.sinh(v*2*Math.PI))*180/Math.PI;
  const x1=X(a.lon), y1=Yk(a.lat), x2=X(b.lon), y2=Yk(b.lat), dx=x2-x1, dy=y2-y1, yon = dx>=0?1:-1;
  const cx=(x1+x2)/2 - dy*.2*yon, cy=(y1+y2)/2 + dx*.2*yon, l=[];
  for (let i=0;i<=n;i++){ const t=i/n, u=1-t; l.push([(u*u*x1+2*u*t*cx+t*t*x2)*360, enl(u*u*y1+2*u*t*cy+t*t*y2)]); }
  return l;
}

function haritaStili(mod){
  const karo = (min, max, bounds) => ({ type:'raster', tiles:[HV+'karo/{z}/{x}/{y}.webp'], tileSize:512, minzoom:min, maxzoom:max, ...(bounds?{bounds}:{}) });
  const boya = { 'raster-saturation':-.18, 'raster-brightness-max':.93, 'raster-fade-duration':200 };
  const gj = (ad, ek) => ({ type:'geojson', data:HV+ad+'.json', ...ek });
  const z = (...d) => ['interpolate',['linear'],['zoom'],...d];
  return {
    version:8, projection:{ type: mod==='3d'?'globe':'mercator' },
    light:{ anchor:'map', position:[1.5, 20, 45] },
    sky:{ 'sky-color':'#0F1E33', 'horizon-color':'#6FA6DC', 'fog-color':'#14263F', 'sky-horizon-blend':.6, 'horizon-fog-blend':.6, 'fog-ground-blend':.9, 'atmosphere-blend':z(0,.55,3,.3,6,0) },
    sources:{
      dunya:karo(0,3), avrupa:karo(4,4,[-44.99,21.95,67.49,74.01]), yakin:karo(5,5,[-11.24,31.96,44.99,66.51]),
      ulke:gj('ulkeler',{attribution:'Natural Earth'}), ulkeAd:gj('ulke-ad'), il:gj('iller'), bolge:gj('bolgeler',{promoteId:'yid'}), sehir:gj('sehirler'),
      bag:{type:'geojson',data:bosGJ()}, akis:{type:'geojson',data:bosGJ()}
    },
    layers:[
      { id:'zemin', type:'background', paint:{'background-color':'#24496F'} },
      { id:'r0', type:'raster', source:'dunya', paint:boya },
      { id:'r1', type:'raster', source:'avrupa', minzoom:3.5, paint:boya },
      { id:'r2', type:'raster', source:'yakin', minzoom:4.5, paint:boya },
      // Ağın dışındaki ülkeler geri planda kalsın, ağdakiler öne çıksın
      { id:'dis', type:'fill', source:'ulke', filter:['==',['get','ag'],0], paint:{'fill-color':'#1B3050','fill-opacity':.46,'fill-antialias':false} },
      { id:'tr', type:'fill', source:'ulke', filter:['==',['get','ag'],2], paint:{'fill-color':'#E3A81F','fill-opacity':.2,'fill-antialias':false} },
      { id:'il', type:'line', source:'il', minzoom:4, paint:{'line-color':'#4A5568','line-opacity':z(4,0,5,.35,7,.55),'line-width':.7} },
      { id:'bolge', type:'fill', source:'bolge', paint:{'fill-color':['case',['==',['get','tr'],1],'#D9920A','#2468B4'],'fill-opacity':['case',['boolean',['feature-state','sec'],false],.62,.34]} },
      { id:'bolgeC', type:'line', source:'bolge', paint:{'line-color':['case',['==',['get','tr'],1],'#A86C00','#174F8F'],'line-width':z(3,.6,6,1.8),'line-opacity':.85} },
      { id:'ulkeC', type:'line', source:'ulke', paint:{'line-color':['case',['==',['get','ag'],0],'#8FA3BF','#26364F'],'line-opacity':['case',['==',['get','ag'],0],.35,.75],'line-width':z(2,.5,6,1.5)} },
      { id:'sehirN', type:'circle', source:'sehir', minzoom:4.6, filter:['<=',['get','r'],['step',['zoom'],2,5.2,4,6,6,6.8,8]], paint:{'circle-radius':2.2,'circle-color':'#fff','circle-stroke-color':'#14263F','circle-stroke-width':1.2} },
      { id:'bagAlt', type:'line', source:'bag', layout:{'line-cap':'round'}, paint:{'line-color':'#0F1E33','line-width':4,'line-opacity':.3} },
      { id:'bag', type:'line', source:'bag', filter:['!=',['get','tip'],'proje'], layout:{'line-cap':'round'}, paint:{'line-color':['case',['get','benim'],'#FFC933','#8CC4FF'],'line-width':2,'line-opacity':1} },
      { id:'bagP', type:'line', source:'bag', filter:['==',['get','tip'],'proje'], paint:{'line-color':'#8FE07A','line-width':1.8,'line-dasharray':[3,2],'line-opacity':.9} },
      { id:'akis', type:'circle', source:'akis', paint:{'circle-radius':3,'circle-color':'#fff','circle-stroke-width':1.6,'circle-stroke-color':['match',['get','t'],'proje','#4FAE3A','benim','#E09A00','#2E78C7']} },
      { id:'sehirA', type:'symbol', source:'sehir', minzoom:4.6, filter:['<=',['get','r'],['step',['zoom'],2,5.2,4,6,6,6.8,8]],
        layout:{'text-field':['get','ad'],'text-font':YAZI,'text-size':z(4.6,10.5,7,13),'text-variable-anchor':['left','right','top','bottom'],'text-radial-offset':.55,'symbol-sort-key':['get','r']},
        paint:{'text-color':'#22314A','text-halo-color':'rgba(255,252,240,.85)','text-halo-width':1.3} },
      { id:'ulkeA', type:'symbol', source:'ulkeAd', maxzoom:6.5, filter:['any',['>',['get','ag'],0],['<=',['get','r'],['step',['zoom'],2,3,3,4,5,5,6]]],
        layout:{'text-field':['get','ad'],'text-font':YAZI,'text-size':z(2,8.5,4,11.5,6,15),'text-letter-spacing':.1,'text-max-width':7,'symbol-sort-key':['-',['get','r'],['*',3,['get','ag']]]},
        paint:{'text-color':['case',['==',['get','ag'],0],'#C3D0E2','#1B2B45'],'text-halo-color':['case',['==',['get','ag'],0],'rgba(20,38,63,.75)','rgba(255,252,240,.8)'],'text-halo-width':1.4} }
    ]
  };
}

class Harita {
  constructor(ML, kap, o){
    this.ML = ML; this.o = {}; this.isaret = new Map(); this.yollar = []; this.secili = null; this.suz = null; this.acik = { kardes:true, proje:true };
    this.kok = document.createElement('div'); this.kok.className = 'hm-kok'; kap.appendChild(this.kok);
    this.tuval = document.createElement('div'); this.tuval.className = 'hm-tuval'; this.kok.appendChild(this.tuval);
    this.mod = o.mod || '2d';
    this.map = new ML.Map({ container:this.tuval, style:haritaStili(this.mod), center:[16,45], zoom:2.6, minZoom:1.4, maxZoom:8, maxPitch:60, attributionControl:false, renderWorldCopies:false, dragRotate:true, fadeDuration:150, pixelRatio:Math.min(devicePixelRatio||1, 2) });
    this.map.touchZoomRotate.disableRotation();
    this.map.on('load', () => { this.hazir = true; this.kok.classList.add('hazir'); this.baglariCiz(); this.vurgula(); });
    this.map.on('error', e => console.warn('Harita:', e.error?.message || e));
    this.map.on('click', () => { if (this.secili) { this.sec(null); this.o.onBos?.(); } });
    let bekle = 0; const yerles = () => { bekle ||= requestAnimationFrame(() => { bekle = 0; this.yerlestir(); }); };
    this.map.on('move', yerles); this.map.on('resize', yerles); this.yerles = yerles;
    this.kontroller(); this.ayarla(o);
  }
  kontroller(){
    const d = document.createElement('div'); d.className = 'harita-kontrol';
    d.innerHTML = `<button data-z="1" aria-label="Yakınlaştır" title="Yakınlaştır">${ik('arti',16)}</button><button data-z="-1" aria-label="Uzaklaştır" title="Uzaklaştır">${ik('eksi',16)}</button><button data-z="0" aria-label="Tüm ağı göster" title="Tüm ağı göster">${ik('hedef',16)}</button>`;
    $$('button', d).forEach(b => b.onclick = () => { const z = +b.dataset.z; if (z) this.map.zoomTo(this.map.getZoom()+z*.8, {duration:350}); else { this.sec(null); this.o.onBos?.(); this.tumu(); } });
    this.lejant = document.createElement('div'); this.lejant.className = 'harita-lejant';
    this.lejant.innerHTML = '<span><b style="background:#E3B341"></b>Türkiye YEG</span><span><b style="background:#4C93DC"></b>Avrupa YEG</span><span><i style="background:#FFC933"></i>Sizin kardeşleriniz</span><span><i style="background:#8CC4FF"></i>Kardeş bağı</span><span><i class="kesik"></i>Proje ortaklığı</span>';
    this.kok.append(d, this.lejant); this.kontrol = d;
  }
  /* Sayfaya özel ayarlar. sadece: gösterilecek YEG'ler · mini: küçük, sabit önizleme */
  ayarla(o){
    this.o = Object.assign({ kardes:true, proje:true, sadece:null, mini:false, ankara:false, onSec:null, onBos:null, mod:'2d' }, o);
    const m = this.o.mini, el = this.map;
    this.kok.classList.toggle('mini', m);
    ['scrollZoom','dragPan','dragRotate','doubleClickZoom','touchZoomRotate','keyboard'].forEach(k => m ? el[k].disable() : el[k].enable());
    if (!m) el.touchZoomRotate.disableRotation();
    this.acik = { kardes:this.o.kardes, proje:this.o.proje }; this.suz = null; this.secili = null;
    this.isaretler(); this.baglariCiz(); this.modSec(this.o.mod, false); this.vurgula();
  }
  tasi(kap, o){ if (this.kok.parentNode !== kap) kap.appendChild(this.kok); this.ayarla(o); this.map.resize(); }
  gor(id){ return !this.o.sadece || this.o.sadece.includes(id); }

  /* ---------- İşaretler ---------- */
  isaretler(){
    this.isaret.forEach(m => m.mk.remove()); this.isaret.clear();
    Y.filter(y => this.gor(y.id)).forEach(y => {
      const el = document.createElement('div'); el.className = `hm ${trMi(y)?'tr':''} ${y.id===D.aktif?'ben':''}`; el.dataset.id = y.id;
      el.innerHTML = `<button type="button" class="hm-pin" aria-label="${esc(y.ad)}, ${esc(y.yer)}"><span>${URUN_EMOJI[y.urun[0]]||'📍'}</span></button><span class="hm-ad">${esc(y.ad)}</span>`;
      const mk = new this.ML.Marker({ element:el, opacityWhenCovered:'0' }).setLngLat([y.lon, y.lat]).addTo(this.map);
      const kayit = { y, el, mk, ad:el.lastElementChild, gen:0 };
      el.addEventListener('click', e => { e.stopPropagation(); this.o.onSec ? this.o.onSec(y.id) : git('yeg/'+y.id); });
      el.addEventListener('mouseenter', () => this.uzerine(y.id)); el.addEventListener('mouseleave', () => this.uzerine(null));
      this.isaret.set(y.id, kayit);
    });
    this.ankaraMk?.remove(); this.ankaraMk = null;
    if (this.o.ankara) { const el = document.createElement('div'); el.className = 'hm-ankara'; el.innerHTML = '<i></i><span>YEGFEST · Ankara</span>';
      this.ankaraMk = new this.ML.Marker({ element:el, opacityWhenCovered:'0' }).setLngLat([ANKARA[1], ANKARA[0]]).addTo(this.map); }
    this.yerles();
  }
  uzerine(id){ this.uzer = id; this.isaret.forEach((m,k) => m.el.classList.toggle('uzer', k===id)); this.vurgula(); }
  /* Üst üste binen işaretleri aralar, adları çakışmayacak biçimde yerleştirir */
  yerlestir(){
    if (!this.kok.isConnected) return;
    const mini = this.o.mini, R = mini ? 24 : 32, l = [...this.isaret.values()].filter(m => !m.gizli);
    l.forEach(m => { const p = this.map.project(m.mk.getLngLat()); m.x0 = m.x = p.x; m.y0 = m.yy = p.y; });
    for (let t=0;t<14;t++) { let oynadi = false;
      for (let i=0;i<l.length;i++) for (let j=i+1;j<l.length;j++) { const a=l[i], b=l[j]; let dx=b.x-a.x, dy=b.yy-a.yy, d=Math.hypot(dx,dy); if (d>=R) continue;
        if (d<.01) { dx=1; dy=0; d=1; } const k=(R-d)/2/d; a.x-=dx*k; a.yy-=dy*k; b.x+=dx*k; b.yy+=dy*k; oynadi = true; }
      if (!oynadi) break; }
    l.forEach(m => m.mk.setOffset([Math.round(m.x-m.x0), Math.round(m.yy-m.y0)]));
    // Adlar: önce seçili ve üzerinde durulan, sonra kendi YEG'iniz ve bağlantılılar
    const W = this.tuval.clientWidth, H = this.tuval.clientHeight, r = R/2, bagli = this.bagliler();
    const dolu = l.map(m => [m.x-r, m.yy-r, m.x+r, m.yy+r]);
    if (this.ankaraMk) { this.ankaraMk.getElement().classList.toggle('dar', W<700); const p = this.map.project(this.ankaraMk.getLngLat()); dolu.push([p.x-62, p.y-32, p.x+62, p.y+8]); }
    const onem = m => m.y.id===this.uzer||m.y.id===this.secili ? 0 : m.y.id===D.aktif ? 1 : bagli?.has(m.y.id) ? 2 : trMi(m.y) ? 3 : 4;
    [...l].sort((a,b) => onem(a)-onem(b)).forEach(m => {
      const o = onem(m), el = m.ad; m.gen ||= el.offsetWidth; const w = m.gen, h = 20;
      const goster = !(m.soluk && o>1) && m.x>-20 && m.x<W+20 && m.yy>-20 && m.yy<H+20;
      const yer = goster && [['sag',m.x+r+3,m.yy-h/2],['sol',m.x-r-3-w,m.yy-h/2],['alt',m.x-w/2,m.yy+r+2],['ust',m.x-w/2,m.yy-r-2-h]].find(([,x,y],i) => {
        const k=[x,y,x+w,y+h]; return x>4 && x+w<W-4 && !dolu.some(d => k[0]<d[2] && k[2]>d[0] && k[1]<d[3] && k[3]>d[1]); }) || (goster && o===0 ? (m.x>W/2 ? ['sol',m.x-r-3-w,m.yy-h/2] : ['sag',m.x+r+3,m.yy-h/2]) : null);
      if (yer) dolu.push([yer[1],yer[2],yer[1]+w,yer[2]+h]);
      m.el.dataset.ad = yer ? yer[0] : '';
    });
  }

  /* ---------- Bağlantılar ---------- */
  baglariCiz(){
    const f = [], ekle = (a,b,tip) => { if (!this.gor(a)||!this.gor(b)||!YM[a]||!YM[b]||!this.acik[tip]) return; const benim = tip==='kardes'&&(a===D.aktif||b===D.aktif);
      f.push({ a, b, tip, benim, yol:haritaEgri(YM[a], YM[b]), faz:(f.length*.37)%1 }); };
    projeler().forEach(p => projeOrtaklari(p).forEach(x => ekle(p.lider, x, 'proje')));
    tumBaglar().forEach(([a,b]) => ekle(a, b, 'kardes'));
    this.yollar = f; this.suzulmusYollar();
  }
  bagliler(){ const id = this.secili || (this.uzer && !this.o.mini ? this.uzer : null); if (!id) return null;
    const s = new Set([id]); this.yollar.forEach(y => { if (y.a===id) s.add(y.b); if (y.b===id) s.add(y.a); }); return s; }
  suzulmusYollar(){
    if (!this.hazir) return;
    this.gorunen = this.yollar.filter(y => !this.suz || (this.suz(YM[y.a]) && this.suz(YM[y.b])));
    this.map.getSource('bag').setData({ type:'FeatureCollection', features:this.gorunen.map(y => ({ type:'Feature', properties:{ a:y.a, b:y.b, tip:y.tip, benim:y.benim }, geometry:{ type:'LineString', coordinates:y.yol } })) });
    this.canlandir();
  }
  /* Bağlantıların üzerinde akan noktalar */
  canlandir(){
    if (this.raf || !this.hazir) return;
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches; let son = 0;
    const k = t => {
      if (!this.kok.isConnected || az) { this.raf = 0; return; }
      this.raf = requestAnimationFrame(k);
      if (document.hidden || t-son < 48) return; son = t;
      const id = this.secili || this.uzer;
      this.map.getSource('akis').setData({ type:'FeatureCollection', features:this.gorunen.filter(y => !id || y.a===id || y.b===id).map(y => { const p = ((t/1000*.16+y.faz)%1)*(y.yol.length-1), i = Math.floor(p), u = p-i, A = y.yol[i], B = y.yol[i+1]||A;
        return { type:'Feature', properties:{ t:y.benim?'benim':y.tip }, geometry:{ type:'Point', coordinates:[A[0]+(B[0]-A[0])*u, A[1]+(B[1]-A[1])*u] } }; }) });
    };
    this.raf = requestAnimationFrame(k);
  }
  vurgula(){
    const id = this.secili || (this.o.mini ? null : this.uzer), bagli = this.bagliler();
    this.isaret.forEach((m,k) => { m.soluk = !!((this.suz && !this.suz(m.y)) || (bagli && !bagli.has(k))); m.gizli = !!(this.suz && !this.suz(m.y)); m.el.classList.toggle('soluk', m.soluk); m.el.classList.toggle('gizli', m.gizli); m.el.classList.toggle('sec', k===this.secili); });
    if (this.hazir) {
      const s = (e, y) => id ? ['case',['any',['==',['get','a'],id],['==',['get','b'],id]],e,y] : null;
      this.map.setPaintProperty('bag','line-opacity', s(1,.08) || ['case',['get','benim'],1,.75]); this.map.setPaintProperty('bagP','line-opacity', s(1,.08) || .75); this.map.setPaintProperty('bagAlt','line-opacity', s(.4,.03) || .28);
      this.map.setPaintProperty('bag','line-width', ['case',['get','benim'],2.8,1.8]);
      if (this.boyali) this.map.setFeatureState({source:'bolge',id:this.boyali},{sec:false});
      if (id) this.map.setFeatureState({source:'bolge',id},{sec:true}); this.boyali = id;
      const f = this.suz || this.o.sadece ? ['in',['get','yid'],['literal',[...this.isaret.values()].filter(m => !m.gizli).map(m => m.y.id)]] : null;
      this.map.setFilter('bolge', f); this.map.setFilter('bolgeC', f);
    }
    this.yerles();
  }

  /* ---------- Dışarıdan kullanılan işlevler ---------- */
  sec(id){ this.secili = id; this.vurgula(); }
  katman(ad, acik){ this.acik[ad] = acik; this.baglariCiz(); this.vurgula(); }
  filtre(f){ this.suz = f; this.suzulmusYollar(); this.vurgula(); }
  modSec(mod, anim=true){
    if (mod === this.mod) return; this.mod = mod;
    const uygula = () => this.map.setProjection({ type: mod==='3d'?'globe':'mercator' });
    this.map.isStyleLoaded() || this.hazir ? uygula() : this.map.once('style.load', uygula);
    if (anim) this.secili ? this.odak(this.secili) : this.tumu();
  }
  sigdir(ids, { anim=true, enYakin=5.6 } = {}){
    const l = ids.map(i => YM[i]).filter(Boolean); if (!l.length) return;
    const b = new this.ML.LngLatBounds(); l.forEach(y => b.extend([y.lon, y.lat]));
    const uc = this.mod==='3d' && !this.o.mini, w = this.tuval.clientWidth, h = this.tuval.clientHeight, dar = w < 700;
    const pad = this.o.mini ? 40 : { left:dar?36:60, right:dar?36:76, top:46, bottom:dar?(this.secili?Math.min(270,h*.52):40):76 };
    const c = this.map.cameraForBounds(b, { padding:pad, maxZoom:enYakin }); if (!c) return;
    const son = { center:c.center, zoom:Math.max(1.4, c.zoom-(uc?.2:0)), pitch:uc?(dar?18:32):0, bearing:0 };
    if (anim) this.map.flyTo({ ...son, duration:1500, essential:false }); else this.map.jumpTo(son);
  }
  tumu(anim=true){ this.sigdir([...this.isaret.values()].filter(m => !m.gizli).map(m => m.y.id), { anim }); }
  odak(id, anim=true){ this.sigdir([id, ...kardesleri(id).filter(k => this.isaret.has(k))], { anim }); }
  ping(id){ const el = this.isaret.get(id)?.el; if (!el) return; el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); setTimeout(() => el.classList.remove('ping'), 1600); }
}

/* Haritayı verilen kutuya yerleştirir; hazır olunca HARITA'yı döndürür */
async function haritaKur(kap, o={}){
  if (!kap) return null;
  try {
    const ML = await mlYukle(); if (!kap.isConnected) return null;
    if (!HARITA) HARITA = new Harita(ML, kap, o); else HARITA.tasi(kap, o);
    return aktifHarita = HARITA;
  } catch (e) {
    console.warn(e); HARITA = null;
    kap.innerHTML = `<div class="webgl-yok">${ik('harita',28)}<b>Harita bu cihazda açılamadı</b><span>YEG'lere listeden ulaşabilirsiniz.</span><a class="btn cizgi k" href="#yegler">YEG listesini aç</a></div>`;
    return null;
  }
}
