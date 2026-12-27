/* =====================================================================
   YARDIMCILAR
===================================================================== */
const para = n => '€' + sayiYaz(Math.round(n));
let YUMUSAK = false; // true: sayfa yerinde yenileniyor, giriş animasyonları oynatılmaz
const av = (y, cls='') => `<div class="av ${cls}" style="background:${renk(y)}" title="${esc(y.ad)}">${y.kisa}<span class="ulke">${y.kod}</span></div>`;
const avS = y => `<div class="av s" style="background:${renk(y)}" title="${esc(y.ad)}">${y.kisa}</div>`;
const bas = ad => ad.split(' ').map(s=>s[0]).slice(0,2).join('');
const DURUM_AD = {ortak:'Ortak aranıyor',hazirlik:'Başvuru hazırlığında',yurutuluyor:'Yürütülüyor',taslak:'Taslak'};
/* Seçim çipleri. <label> içine koymayın: boşluğa tıklamak ilk çipi seçer. */
const sec = (ad, dizi, secili=[], tip='checkbox') => `<div class="secimler">${dizi.map(d=>`<label><input type="${tip}" name="${ad}" value="${esc(d)}" ${secili.includes(d)?'checked':''}><span>${esc(d)}</span></label>`).join('')}</div>`;
const TUM_URUN = [...new Set(Y.flatMap(y=>y.urun))].sort((a,b)=>a.localeCompare(b,'tr'));
const TUM_ONC = [...new Set(Y.flatMap(y=>y.onc))].sort((a,b)=>a.localeCompare(b,'tr'));
const ULKELER = [...new Set(Y.map(y=>y.ulke))];

function toast(html, ikon='tik'){
  const t = document.createElement('div'); t.className='toast'; t.innerHTML = ik(ikon,16) + `<span>${html}</span>`;
  $('#toastKap').appendChild(t);
  setTimeout(()=>{ t.classList.add('git'); setTimeout(()=>t.remove(),320); }, 3400);
}
function halka(p, boy=64, kal=6){
  const r=(boy-kal)/2, c=2*Math.PI*r, renk = p>=75?'#5E8C4A':p>=55?'#C9A227':'#2E78C7';
  return `<div class="halka-s" style="width:${boy}px;height:${boy}px"><svg width="${boy}" height="${boy}"><circle cx="${boy/2}" cy="${boy/2}" r="${r}" stroke="#ECE7D8" stroke-width="${kal}" fill="none"/><circle class="yay" cx="${boy/2}" cy="${boy/2}" r="${r}" stroke="${renk}" stroke-width="${kal}" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-hedef="${c*(1-p/100)}"/></svg><span style="font-size:${boy>56?16:13}px">%${p}</span></div>`;
}
function canlandir(kok=document){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $$('.yay[data-hedef]',kok).forEach(c=>c.style.strokeDashoffset=c.dataset.hedef);
    $$('[data-say]',kok).forEach(e => { if (YUMUSAK) e.textContent = sayiYaz(+e.dataset.say); else sayac(e); });
    $$('.ilerleme i[data-w]',kok).forEach(i=>i.style.width=i.dataset.w+'%');
    $$('.cubuk',kok).forEach((c,i)=>setTimeout(()=>c.classList.add('on'),i*120));
    $$('.bar i[data-w]',kok).forEach(i=>i.style.width=i.dataset.w+'%');
  }));
}
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn'); if(!b) return;
  const r = b.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width,r.height);
  s.className='dalga'; s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.appendChild(s); setTimeout(()=>s.remove(),600);
});

/* Konfeti */
function konfeti(){
  const cv = $('#konfeti'), cx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const renkler = ['#E3B341','#C9A227','#2E78C7','#5E8C4A','#1F3A5F','#9CC3EE'];
  const P = Array.from({length:150},()=>({x:innerWidth/2+(Math.random()-.5)*200,y:innerHeight*.45,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,r:Math.random()*6+3,c:renkler[Math.random()*6|0],a:Math.random()*6,va:(Math.random()-.5)*.3}));
  let t=0; (function k(){ cx.clearRect(0,0,cv.width,cv.height); t++;
    P.forEach(p=>{ p.vy+=.35; p.vx*=.99; p.x+=p.vx; p.y+=p.vy; p.a+=p.va; cx.save(); cx.translate(p.x,p.y); cx.rotate(p.a); cx.fillStyle=p.c; cx.globalAlpha=Math.max(0,1-t/130); cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2); cx.restore(); });
    if(t<130) requestAnimationFrame(k); else cx.clearRect(0,0,cv.width,cv.height); })();
}

/* Modal */
function modal({baslik, govde, eylem='', genis}){
  const p = document.createElement('div'); p.className='modal-perde';
  p.innerHTML = `<div class="modal" style="${genis?'width:min(720px,100%)':''}"><div class="mb"><h2>${baslik}</h2><button class="kapat" data-kapat>${ik('x',20)}</button></div><div class="mg">${govde}</div>${eylem?`<div class="ma">${eylem}</div>`:''}</div>`;
  document.body.appendChild(p); requestAnimationFrame(()=>p.classList.add('on'));
  const kapat = () => { p.classList.remove('on'); setTimeout(()=>p.remove(),250); };
  p.addEventListener('click', e => { if (e.target===p || e.target.closest('[data-kapat]')) kapat(); });
  return {el:p, kapat};
}
