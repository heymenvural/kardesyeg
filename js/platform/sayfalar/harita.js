/* ---------- Harita ---------- */
/* Görünüm, süzgeç ve seçim, sayfa arka planda yenilense de korunur */
const hDurum = { mod:'3d', u:'', g:'', q:'', kardes:true, proje:true, sec:null };
SAYFALAR.harita = () => `
  <div class="sayfa">
    <div class="kafa"><div><div class="ust-etiket">${ik('harita',14)} Ağ haritası</div><h1>Avrupa ve Türkiye'de <em>${Y.length} YEG</em>, ${tumBaglar().length} kardeş bağı</h1></div>
      <div class="segment acik" id="hMod"><button data-m="3d" class="${hDurum.mod==='3d'?'on':''}">${ik('dunya',15)} 3D küre</button><button data-m="2d" class="${hDurum.mod==='2d'?'on':''}">${ik('harita',15)} 2D harita</button></div></div>
    <div class="hs">
      <aside class="kart hs-yan">
        <div class="hs-suz">
          <input class="f" type="search" id="hQ" placeholder="YEG veya bölge ara…" aria-label="YEG veya bölge ara" value="${esc(hDurum.q)}" autocomplete="off">
          <div class="segment acik" id="hG">${[['','Hepsi'],['tr','Türkiye'],['ab','Avrupa']].map(([k,l])=>`<button data-g="${k}" class="${hDurum.g===k?'on':''}">${l}</button>`).join('')}</div>
          <select class="f" id="hU" aria-label="Ürün"><option value="">Tüm ürünler</option>${TUM_URUN.map(u=>`<option ${hDurum.u===u?'selected':''}>${esc(u)}</option>`).join('')}</select>
          <div class="hs-kat"><label><input type="checkbox" id="kK" ${hDurum.kardes?'checked':''}> Kardeş bağları</label><label><input type="checkbox" id="kP" ${hDurum.proje?'checked':''}> Projeler</label></div>
        </div>
        <div class="hs-say" id="hSay"></div>
        <div class="hs-liste" id="hListe"></div>
      </aside>
      <div class="harita-kap" id="tamHarita"></div>
      <div class="cam" id="hDetay"></div>
    </div>
  </div>`;
SAYFALAR.harita.sonra = () => {
  const s = hDurum; let H = null;
  const uyar = y => { const q = s.q.trim().toLocaleLowerCase('tr'); return (!s.u||y.urun.includes(s.u)) && (!s.g||(s.g==='tr')===trMi(y)) && (!q||[y.ad,y.yer,y.ulke].join(' ').toLocaleLowerCase('tr').includes(q)); };
  const listele = () => {
    const l = Y.filter(uyar).sort((a,b) => (b.id===D.aktif)-(a.id===D.aktif) || trMi(b)-trMi(a) || a.ad.localeCompare(b.ad,'tr'));
    $('#hSay').textContent = l.length ? `${l.length} YEG` : '';
    $('#hListe').innerHTML = l.map(y => `<button type="button" class="hs-o ${y.id===s.sec?'on':''}" data-id="${y.id}">${avS(y)}<span><b>${esc(y.ad)}</b><small>${esc(y.yer)}</small></span>${y.id===D.aktif?'<i class="hs-rz siz">Siz</i>':kardesMi(y.id)?'<i class="hs-rz">Kardeş</i>':''}</button>`).join('') || '<div class="bos">Bu süzgece uyan YEG yok</div>';
    $$('#hListe .hs-o').forEach(b => { b.onclick = () => ac(b.dataset.id); b.onmouseenter = () => H?.uzerine(b.dataset.id); b.onmouseleave = () => H?.uzerine(null); });
  };
  const suz = () => { if (s.sec && !uyar(yeg(s.sec))) kapat(); listele(); H?.filtre(Y.every(uyar) ? null : uyar); if (H && !s.sec) H.tumu(); };
  function detay(){
    const d = $('#hDetay'), y = s.sec && yeg(s.sec); d.classList.toggle('on', !!y); if (!y) return;
    const k = kardesleri(y.id), p = yegProjeleri(y.id);
    d.innerHTML = `<button type="button" class="hd-kapat">${ik('geri',15)} Tüm liste</button>
      <div class="hd-kafa">${av(y)}<div><b>${esc(y.ad)}</b><span>${esc(y.yer)}</span></div></div>
      <div class="hd-urun">${y.urun.map(u=>`<span>${URUN_EMOJI[u]||''} ${esc(u)}</span>`).join('')}</div>
      <p class="hd-ozet">${esc(y.hak)}</p>
      <div class="hd-b">Kardeş YEG'leri</div><div class="hd-k">${k.map(x=>`<button type="button" data-id="${x}">${esc(yeg(x).ad)}</button>`).join('')||'<span class="hd-yok">Henüz kardeşi yok</span>'}</div>
      ${p.length?`<div class="hd-b hd-p-b">Projeleri</div><div class="hd-p">${p.slice(0,3).map(x=>`<a href="#proje/${x.id}">${esc(x.ad)}</a>`).join('')}</div>`:''}
      <div class="satir hd-e"><a class="btn altin k" href="#yeg/${y.id}">Profili aç</a>${y.id!==D.aktif&&!kardesMi(y.id)?`<button type="button" class="btn k cam-btn" id="hdTeklif">Kardeş teklifi</button>`:''}</div>`;
    $('.hd-kapat',d).onclick = () => { kapat(); H?.tumu(); };
    $$('.hd-k button',d).forEach(b => b.onclick = () => ac(b.dataset.id));
    if ($('#hdTeklif')) $('#hdTeklif').onclick = () => teklifModal(y.id);
  }
  function ac(id){
    if (!uyar(yeg(id))) { s.u = s.g = s.q = ''; $('#hQ').value = $('#hU').value = ''; $$('#hG button').forEach(b => b.classList.toggle('on', !b.dataset.g)); H?.filtre(null); }
    s.sec = id; listele(); detay(); const l = $('#hListe'), o = $('#hListe .on'); if (o) l.scrollTop = o.offsetTop-l.clientHeight/2;
    H?.sec(id); H?.odak(id);
  }
  function kapat(){ s.sec = null; detay(); $$('#hListe .on').forEach(x => x.classList.remove('on')); H?.sec(null); }

  $$('#hMod button').forEach(b => b.onclick = () => { s.mod = b.dataset.m; $$('#hMod button').forEach(x => x.classList.toggle('on', x===b)); H?.modSec(s.mod); });
  $$('#hG button').forEach(b => b.onclick = () => { s.g = b.dataset.g; $$('#hG button').forEach(x => x.classList.toggle('on', x===b)); suz(); });
  $('#hU').onchange = e => { s.u = e.target.value; suz(); };
  $('#hQ').oninput = e => { s.q = e.target.value; suz(); };
  $('#kK').onchange = e => { s.kardes = e.target.checked; H?.katman('kardes', s.kardes); };
  $('#kP').onchange = e => { s.proje = e.target.checked; H?.katman('proje', s.proje); };
  listele(); detay();
  const yumusak = YUMUSAK && HARITA;
  haritaKur($('#tamHarita'), { mod:s.mod, kardes:s.kardes, proje:s.proje, ankara:true, onSec:ac, onBos:kapat }).then(h => {
    if (!h) return; H = h; if (!Y.every(uyar)) h.filtre(uyar); if (s.sec) h.sec(s.sec);
    if (!yumusak) s.sec ? h.odak(s.sec, false) : h.tumu(false);
  });
};
