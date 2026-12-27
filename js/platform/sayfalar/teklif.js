/* ---------- Kardeşlik teklifi ---------- */
function teklifModal(id){
  const y = yeg(id), b = ben(), s = puan(b,y);
  const m = modal({baslik:'Kardeş YEG teklifi', govde:`
    <div class="satir" style="gap:14px;margin-bottom:16px">${av(b)}<div style="flex:1;height:2px;background:repeating-linear-gradient(90deg,var(--altin) 0 6px,transparent 6px 12px)"></div>${halka(s.p,52,5)}<div style="flex:1;height:2px;background:repeating-linear-gradient(90deg,var(--altin) 0 6px,transparent 6px 12px)"></div>${av(y)}</div>
    <label class="alan">Mesajınız <small>${y.dk!=='tr'?`${dile(y.dk)} otomatik çevrilerek iletilir`:''}</small>
      <textarea id="tMetin">Merhaba ${y.kisi[0].split(' ')[0]},\n\n${esc(b.ad)} olarak ${s.ou.length?s.ou.join(', ')+' üretimi':'kırsal kalkınma'} ve ${s.oo[0]||'ortak önceliklerimiz'} konusunda sizinle kardeş YEG olmak istiyoruz. Deneyim paylaşımı, karşılıklı ziyaret ve ortak proje fikirlerini konuşmak için bir tanışma görüşmesi öneriyoruz.\n\nSevgiyle,\n${b.kisi[0]}</textarea></label>
    <div class="satir sar" style="margin-top:12px">${['Deneyim paylaşımı','Karşılıklı ziyaret','Ortak proje','Festival'].map((x,i)=>`<label class="cip" style="cursor:pointer"><input type="checkbox" ${i<3?'checked':''} style="margin:0"> ${x}</label>`).join('')}</div>`,
    eylem:`<button class="btn cizgi" data-kapat>Vazgeç</button><button class="btn altin" id="tGonder">${ik('gonder',16)} Teklifi gönder</button>`});
  $('#tGonder', m.el).onclick = () => { m.kapat(); teklifGonder(id); };
}
function teklifGonder(id){
  const y = yeg(id), kim = D.aktif; D.teklif[anahtarBag(kim,id)]='bekliyor'; kaydet(); yenile(true);
  toast(`Kardeşlik teklifi gönderildi: <b>${esc(y.ad)}</b>`, 'gonder');
  sonra(1600, () => toast(`<b>${esc(y.ad)}</b> teklifinizi görüntüledi`, 'zarf'));
  sonra(3600, () => kardesOl(kim, id, `<b>${esc(y.ad)}</b> kardeşlik teklifinizi kabul etti`));
}
/* Bize gelen teklifi kabul etme */
function kardesKabul(id){ kardesOl(D.aktif, id, `<b>${esc(yeg(id).ad)}</b> ile kardeş YEG oldunuz`); }
function kardesOl(kim, id, bildirim){
  const k = anahtarBag(kim,id), y = yeg(id); delete D.teklif[k];
  if (!kardesleri(kim).includes(id)) { D.bagSil = D.bagSil.filter(x=>x!==k); D.bagEk.push([kim,id]); }
  kaydet(); bildirimEkle(bildirim, 'yeg/'+id, 'bag', kim);
  AKIS.unshift({tip:'kardes', metin:`<b data-y="${kim}">${esc(yeg(kim).ad)}</b> ile <b data-y="${id}">${esc(y.ad)}</b> kardeş YEG oldu`, z:Date.now()});
  if (kim !== D.aktif) return; // bu arada başka hesaba geçildi
  konfeti(); toast(`🎉 <b>${esc(y.ad)}</b> ile artık kardeş YEG'siniz!`, 'bag');
  if (aktifKure?.kok.isConnected) {
    const g = aktifKure, a = ben(); g.yayKaldir(k+'|aday');
    g.yayEkle(kim, id, 'kardes', { anim:true, sure:2 }); g.benimYaylar(); g.ping(id, 0xF2C14E); g.ping(kim, 0xF2C14E);
    g.ucus((a.lat+y.lat)/2 - 3, (a.lon+y.lon)/2, 3.0);
  }
  yenileSessiz();
}
