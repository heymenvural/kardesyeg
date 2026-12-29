/* =====================================================================
   YEG Kardeş · 3D YEGFEST Festival Salonu (Three.js)
   - Türkiye ilçe stantları, uluslararası YEG alanı (12 stant),
     tadım alanı, kardeş YEG görüşme alanı, panel salonu, ana sahne
   - Arkada LED ekranlı ana sahne ve halay ekibi, önde giriş takı
   - Yürüyen ziyaretçiler, flamalar, ışık dizileri, balonlar, tadım buharı
   - Gündüz / akşam gösterisi geçişi (gece)
   - Stant atama animasyonu, stant seçimi, alana uçuş (yer), sinematik tur
===================================================================== */
import * as THREE from 'three';
import { OrbitControls } from '../../vendor/addons/OrbitControls.js';
import { Kalite } from './kalite.js';

const DAR = matchMedia('(max-width:900px)').matches;
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';

function yaziDokusu(satirlar, { w = 512, h = 128, zemin = '#ffffff', renk = '#14263F', boy = 52, alt = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (zemin) { x.fillStyle = zemin; x.fillRect(0, 0, w, h); }
  x.fillStyle = renk; x.textAlign = 'center'; x.textBaseline = 'middle';
  const s = Array.isArray(satirlar) ? satirlar : [satirlar];
  if (s.length === 1) { x.font = `800 ${boy}px ${FONT}`; x.fillText(s[0], w / 2, h / 2, w - 24); }
  else { x.font = `800 ${boy}px ${FONT}`; x.fillText(s[0], w / 2, h * 0.38, w - 24); x.font = `600 ${boy * 0.5}px ${FONT}`; x.globalAlpha = .8; x.fillText(s[1], w / 2, h * 0.74, w - 24); x.globalAlpha = 1; }
  if (alt) { x.fillStyle = alt; x.fillRect(0, h - 10, w, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* Renk başına tek malzeme. Bu malzemeyi kullanan sabit parçalar birlestir() ile tek ağa indirgenir. */
const MALZEME = new Map();
function M(renk, { metalness = 0.02, roughness = 0.75 } = {}) {
  const c = new THREE.Color(renk), k = `${c.getHex()}|${metalness}|${roughness}`;
  if (!MALZEME.has(k)) { const m = new THREE.MeshStandardMaterial({ color: c, roughness, metalness }); m.userData.duz = true; MALZEME.set(k, m); }
  return MALZEME.get(k);
}
const TOPLU = new Map();
function topluMalzeme(m) {
  const k = `${m.metalness}|${m.roughness}`;
  if (!TOPLU.has(k)) TOPLU.set(k, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: m.metalness, roughness: m.roughness }));
  return TOPLU.get(k);
}
function geoBirlestir(parcalar) { // [{ geo, renk? }] — geo'lar kök uzayına taşınmış olmalı
  let nk = 0, ni = 0; parcalar.forEach(({ geo }) => { nk += geo.attributes.position.count; ni += geo.index.count; });
  const poz = new Float32Array(nk * 3), nor = new Float32Array(nk * 3), uv = new Float32Array(nk * 2), col = new Float32Array(nk * 3), idx = new Uint32Array(ni);
  let k = 0, j = 0;
  parcalar.forEach(({ geo, renk }) => {
    const n = geo.attributes.position.count;
    poz.set(geo.attributes.position.array, k * 3); nor.set(geo.attributes.normal.array, k * 3); uv.set(geo.attributes.uv.array, k * 2);
    if (renk) for (let i = 0; i < n; i++) { col[(k + i) * 3] = renk.r; col[(k + i) * 3 + 1] = renk.g; col[(k + i) * 3 + 2] = renk.b; }
    const ia = geo.index.array; for (let i = 0; i < ia.length; i++) idx[j + i] = ia[i] + k;
    k += n; j += ia.length; geo.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(poz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
/* Kökün altındaki M() malzemeli sabit parçaları birkaç ağda toplar: yüzlerce çizim çağrısı yerine birkaç tane. */
function birlestir(kok) {
  kok.updateMatrixWorld(true);
  const ters = kok.matrixWorld.clone().invert(), gruplar = new Map(), sil = [];
  kok.traverse(m => {
    if (!m.isMesh || !m.material.userData?.duz) return;
    const k = `${m.castShadow}|${m.receiveShadow}|${m.material.metalness}|${m.material.roughness}`;
    if (!gruplar.has(k)) gruplar.set(k, { ornek: m, parca: [] });
    gruplar.get(k).parca.push({ geo: m.geometry.clone().applyMatrix4(ters.clone().multiply(m.matrixWorld)), renk: m.material.color }); sil.push(m);
  });
  sil.forEach(m => { m.removeFromParent(); m.geometry.dispose(); });
  gruplar.forEach(({ ornek, parca }) => {
    const m = new THREE.Mesh(geoBirlestir(parca), topluMalzeme(ornek.material));
    m.castShadow = ornek.castShadow; m.receiveShadow = ornek.receiveShadow; kok.add(m);
  });
}

export class Salon {
  constructor(kap, o = {}) {
    this.o = Object.assign({ stantlar: [], onStant: null, otoTur: false, kontrol: true, insan: DAR ? 40 : 70 }, o);
    this.kok = document.createElement('div'); this.kok.className = 'salon-kok';
    this.kok.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    kap.appendChild(this.kok);
    this.saat = new THREE.Clock(); this.zaman = 0; this.animler = [];
    this.kur();
  }

  kur() {
    const rd = this.rd = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.kalite = new Kalite(rd, () => this.boyut()); rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap;
    rd.outputColorSpace = THREE.SRGBColorSpace; rd.toneMapping = THREE.NoToneMapping;
    rd.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:pan-y';
    this.kok.appendChild(rd.domElement);
    const s = this.sahne = new THREE.Scene();
    s.fog = new THREE.Fog(0xEFE9DA, 95, 190);
    this.kam = new THREE.PerspectiveCamera(38, 1, 0.5, 200); this.kam.position.set(-26, 34, 44);

    if (this.o.kontrol) {
      const k = this.kontrol = new OrbitControls(this.kam, rd.domElement);
      k.enableDamping = true; k.dampingFactor = 0.07; k.maxPolarAngle = 1.32; k.minPolarAngle = 0.25;
      k.minDistance = 7; k.maxDistance = 95; k.target.set(0, 0, -6); k.enablePan = true; k.screenSpacePanning = false;
      k.autoRotate = this.o.otoTur; k.autoRotateSpeed = 0.35; k.enableZoom = this.o.zoom !== false;
      rd.domElement.style.touchAction = 'pan-y'; // dokunmatikte dikey kaydırma sayfada kalsın
      // tekerlek sayfayı kaydırır; yakınlaştırmak için Ctrl gerekir
      this.kok.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true, passive: true });
      k.addEventListener('start', () => { this.turDur(); this.kamHedef = null; this.o.onDokun?.(); });
    }
    this.hedefBak = new THREE.Vector3(0, 0, -6);

    this.gece = 0; this.geceHedef = 0;
    this.gok = new THREE.HemisphereLight(0xffffff, 0xE6D9BC, 1.55); s.add(this.gok);
    const g = this.gunes = new THREE.DirectionalLight(0xFFF3DC, 1.75); g.position.set(15, 28, 12); g.target.position.set(0, 0, -5); g.castShadow = true;
    g.shadow.mapSize.setScalar(DAR ? 1024 : 2048); Object.assign(g.shadow.camera, { left: -28, right: 28, top: 24, bottom: -24, near: 1, far: 75 }); g.shadow.bias = -0.0004; g.shadow.normalBias = 0.02;
    s.add(g, g.target);
    // akşam ışıkları: baştan sahnededir, gündüz şiddetleri sıfırdır (geçişte gölgelendirici yeniden derlenmesin)
    this.lamba = [[0, 6, -14, 0x8FB8FF], [-11, 6, -1, 0xFFC36B], [11, 6, -1, 0xFFC36B]].map(([x, y, z, c]) => { const l = new THREE.PointLight(c, 0, 26, 1.6); l.position.set(x, y, z); s.add(l); return l; });

    this.zemin(); this.turkiyeAlani(); this.uluslararasiAlan(); this.tadimAlani(); this.gorusmeAlani(); this.panelSalonu(); this.sahneKur(); this.girisTaki(); this.bitkiler(); this.tabelalar(); birlestir(s); this.susler(); this.insanlar();
    this.stantlariGuncelle(this.o.stantlar, false);
    // açılış: uluslararası stantlar sırayla yükselir
    this.intStant.forEach(({ stant, i }) => { stant.scale.y = 0.001; this.animler.push({ t0: 0.5 + i * 0.13, sure: 0.8, f: p => { stant.scale.y = Math.max(0.001, 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2)); } }); });

    this.ray = new THREE.Raycaster(); this.fare = new THREE.Vector2();
    const el = rd.domElement; let bas = null;
    el.addEventListener('pointerdown', e => { bas = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 6) this.tikla(e); bas = null; });
    el.addEventListener('pointermove', e => { if (!bas) this.uzerinde(e); });

    this.ro = new ResizeObserver(() => this.boyut()); this.ro.observe(this.kok);
    this.io = new IntersectionObserver(e => { this.gorunur = e[0].isIntersecting; if (this.gorunur) this.baslat(); }); this.io.observe(this.kok);
    this.boyut(); this.genel(); this.baslat();
  }

  /* ---------- Yapı ---------- */
  zemin() { // salon: x -23…23, z -21…11
    const s = this.sahne;
    const z = new THREE.Mesh(new THREE.BoxGeometry(46, 0.4, 32), M(0xF6EFDF)); z.position.set(0, -0.2, -5); z.receiveShadow = true; s.add(z);
    const kenar = new THREE.Mesh(new THREE.BoxGeometry(47, 0.25, 33), M(0xD2B980)); kenar.position.set(0, -0.36, -5); s.add(kenar);
    const yol = (w, d, x, zz, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, zz === 1.6 ? 0.005 : 0.007, zz); m.receiveShadow = true; s.add(m); };
    yol(44, 2.4, 0, 1.6, 0xEADBB8); yol(3.2, 27.6, 0, -2.9, 0xB4433A); yol(2.7, 27.6, 0, -2.901, 0xC4564A); // kırmızı halı
    const duvar = (w, h, d, x, y, zz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(0xEFE4CB)); m.position.set(x, y, zz); m.receiveShadow = true; s.add(m); };
    duvar(46, 6.5, 0.4, 0, 3.25, -21); duvar(0.4, 4.2, 32, -23, 2.1, -5);
    const serit = new THREE.Mesh(new THREE.BoxGeometry(46, 0.35, 0.5), M(0x1F3A5F)); serit.position.set(0, 6.6, -21); const serit2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 32), M(0x1F3A5F)); serit2.position.set(-23, 4.3, -5); s.add(serit, serit2);
  }
  /* Çizgili tente */
  tente(g, w, d, renk) {
    const n = Math.max(4, Math.round(w / 0.42)), b = w / n;
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(b, 0.05, 1.25), M(i % 2 ? 0xffffff : renk)); m.position.set(-w / 2 + b * (i + .5), 2.55, d / 2 - 0.42); m.rotation.x = 0.3; m.castShadow = true; g.add(m); }
  }
  stantYap({ w, d, fascia, tezgah, etiket = null, alt, renkZemin = 0xEDE6D3, urunler = 3 }) {
    const g = new THREE.Group();
    const taban = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), M(renkZemin)); taban.position.y = 0.03; taban.receiveShadow = true;
    const beyaz = M(0xFFFFFF);
    const arka = new THREE.Mesh(new THREE.BoxGeometry(w, 1.9, 0.07), beyaz); arka.position.set(0, 0.95, -d / 2); arka.castShadow = arka.receiveShadow = true;
    const sol = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, d), beyaz); sol.position.set(-w / 2, 0.95, 0); sol.castShadow = sol.receiveShadow = true;
    const sag = sol.clone(); sag.position.x = w / 2;
    const fas = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.08), beyaz); fas.position.set(0, 2.1, d / 2 - 0.04); fas.castShadow = true;
    const ust = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, d), beyaz); ust.position.set(-w / 2, 1.9, 0); const ust2 = ust.clone(); ust2.position.x = w / 2;
    const tz = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.85, 0.45), M(tezgah)); tz.position.set(0, 0.43, d / 2 - 0.45); tz.castShadow = tz.receiveShadow = true;
    g.add(taban, arka, sol, sag, fas, ust, ust2, tz);
    const renkler = [0xC9A227, 0x7A5E3A, 0x5E8C4A, 0xB4543F, 0x8A6FB0];
    for (let i = 0; i < urunler; i++) {
      const u = new THREE.Mesh(i % 2 ? new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12) : new THREE.BoxGeometry(0.22, 0.18, 0.18), M(renkler[(i + Math.floor(w * 7)) % 5]));
      u.position.set(-w * 0.22 + i * (w * 0.44 / Math.max(1, urunler - 1)), 0.97, d / 2 - 0.45); u.castShadow = true; g.add(u);
    }
    // arka duvar posteri
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, 0.9), M(fascia === '#ffffff' ? 0xDCE8F5 : new THREE.Color(fascia).lerp(new THREE.Color(0xffffff), .35)));
    poster.position.set(0, 1.25, -d / 2 + 0.04); g.add(poster);
    if (!alt) this.tente(g, w + 0.1, d, fascia);
    birlestir(g);
    if (etiket) {
      const mat = new THREE.MeshStandardMaterial({ map: yaziDokusu(etiket, { zemin: fascia, renk: alt ? '#14263F' : '#ffffff', boy: 54 }), roughness: .6 });
      const yazi = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.42), mat); yazi.position.set(0, 2.1, d / 2 + 0.005); yazi.receiveShadow = false; g.add(yazi); g.userData.etiket = mat;
    }
    return g;
  }
  turkiyeAlani() {
    // 28 ilçe etiketi tek dokuda (7×4 hücre) ve tek ağda
    const HW = 280, HH = 56, doku = document.createElement('canvas'); doku.width = HW * 7; doku.height = HH * 4;
    const x = doku.getContext('2d'), etiketler = []; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 30px ${FONT}`;
    const ilceRenk = ['#1F3A5F', '#2B5280', '#5E8C4A', '#B8900F', '#7A3D3D', '#3D6B7A'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const st = this.stantYap({ w: 2.1, d: 1.9, fascia: ilceRenk[(r * 7 + c) % 6], tezgah: 0xD8CDB2, urunler: 2 + (c % 3) });
      st.position.set(-20 + c * 2.55, 0, -13.2 + r * 3.35 + (r % 2 ? -0.55 : 0));
      if (r % 2) st.rotation.y = Math.PI; this.sahne.add(st); st.updateMatrixWorld(true);
      x.fillStyle = ilceRenk[(r * 7 + c) % 6]; x.fillRect(c * HW, r * HH, HW, HH); x.fillStyle = '#fff'; x.fillText('İlçe ' + (r * 7 + c + 1), (c + .5) * HW, (r + .5) * HH);
      const geo = new THREE.PlaneGeometry(2.1, 0.42), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + uv.getX(i)) / 7, (3 - r + uv.getY(i)) / 4);
      geo.translate(0, 2.1, 1.9 / 2 + 0.005).applyMatrix4(st.matrixWorld); etiketler.push({ geo });
    }
    const t = new THREE.CanvasTexture(doku); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    this.sahne.add(new THREE.Mesh(geoBirlestir(etiketler), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })));
  }
  uluslararasiAlan() {
    this.intStant = [];
    const tab = new THREE.Mesh(new THREE.PlaneGeometry(19, 13.5), M(0xE4EDF7)); tab.rotation.x = -Math.PI / 2; tab.position.set(11.5, 0.008, -7.6); tab.receiveShadow = true; this.sahne.add(tab);
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / 4), c = i % 4;
      const kap = new THREE.Group(); kap.position.set(4.3 + c * 4.75, 0, -12.6 + r * 4.3); this.sahne.add(kap);
      const sec = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 3), new THREE.MeshBasicMaterial({ visible: false })); sec.position.y = 1.2; sec.userData.stant = i; kap.add(sec);
      const halka = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.3, 48), new THREE.MeshBasicMaterial({ color: 0xE3B341, transparent: true, opacity: 0, depthWrite: false }));
      halka.rotation.x = -Math.PI / 2; halka.position.y = 0.02; halka.visible = false; kap.add(halka);
      const isik = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFD45E, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      isik.position.y = 4.5; isik.visible = false; kap.add(isik);
      this.intStant.push({ i, kap, sec, halka, isik, stant: null, yeg: null });
    }
  }
  intStantKur(i, yeg, anim) {
    const s = this.intStant[i]; if (!s) return;
    if (s.stant) { s.kap.remove(s.stant); s.stant.traverse(m => { m.geometry?.dispose(); if (m.material?.map) { m.material.map.dispose(); m.material.dispose(); } }); }
    const st = yeg
      ? this.stantYap({ w: 3.4, d: 2.7, fascia: yeg.renkHex || '#2E78C7', tezgah: 0xE3B341, etiket: [yeg.ad.length > 24 ? yeg.ad.replace(/^(GAL|LAG|LGD|GDR|LEADER-Region) /, '') : yeg.ad, `${yeg.ulke} · U-${i + 1}`], urunler: 4, renkZemin: 0xF6E7B5 })
      : this.stantYap({ w: 3.4, d: 2.7, fascia: '#ffffff', tezgah: 0xE8E3D6, etiket: [`U-${i + 1}`, 'Boş stant'], alt: true, urunler: 0, renkZemin: 0xEAF1FA });
    s.kap.add(st); s.stant = st; s.yeg = yeg || null;
    if (yeg) {
      // bayrak direği
      const dir = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), M(0xBBBBBB, { metalness: .6, roughness: .3 })); dir.position.set(1.45, 1.6, 1.1); dir.castShadow = true;
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.48), new THREE.MeshStandardMaterial({ map: yaziDokusu(yeg.kod, { w: 128, h: 82, zemin: yeg.renkHex || '#2E78C7', renk: '#fff', boy: 44 }), side: THREE.DoubleSide }));
      bay.position.set(1.84, 2.9, 1.1); st.add(dir, bay); st.userData.bayrak = bay;
      if (yeg.emoji) { const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.emojiDokusu(yeg.emoji), transparent: true, depthWrite: false })); e.scale.setScalar(1.25); e.position.set(0, 3.9, 0.4); st.add(e); st.userData.emoji = e; }
    }
    if (anim) {
      st.scale.set(1, 0.001, 1);
      this.animler.push({ t0: this.zaman, sure: 1.1, f: p => { const e = p < 1 ? 1 - Math.pow(1 - p, 3) * Math.cos(p * 9) * (1 - p) : 1; st.scale.y = Math.max(0.001, e); } });
      this.animler.push({ t0: this.zaman, sure: 2.6, f: p => { s.isik.visible = s.halka.visible = p < 1; s.isik.material.opacity = Math.sin(Math.min(1, p) * Math.PI) * 0.35; s.halka.material.opacity = (1 - p) * 0.9; s.halka.scale.setScalar(0.6 + p * 0.8); } });
      this.konfeti(s.kap.position);
    }
  }
  emojiDokusu(e) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#E3B341'; x.stroke();
    x.font = '66px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  stantlariGuncelle(list, anim = true) {
    // list: [{i, yeg}] — atanmamış stantlar boş görünür
    const m = new Map(list.map(x => [x.i, x.yeg]));
    this.intStant.forEach(s => {
      const y = m.get(s.i) || null;
      if (!s.stant || (s.yeg?.id || null) !== (y?.id || null)) this.intStantKur(s.i, y, anim && !!y && !s.yeg);
    });
  }
  stantAta(i, yeg) { this.intStantKur(i, yeg, true); this.odakla(i); }
  tadimAlani() {
    const hal = new THREE.Mesh(new THREE.PlaneGeometry(17, 5.5), M(0xE3ECDB)); hal.rotation.x = -Math.PI / 2; hal.position.set(-11, 0.01, 5.6); hal.receiveShadow = true; this.sahne.add(hal);
    for (let i = 0; i < 4; i++) {
      const masa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1), M(0xA0784E)); masa.position.set(-17.5 + i * 4.3, 0.78, 5.6); masa.castShadow = masa.receiveShadow = true;
      const ayak = new THREE.Mesh(new THREE.BoxGeometry(3, 0.74, 0.8), M(0x8A6642)); ayak.position.set(-17.5 + i * 4.3, 0.37, 5.6); ayak.castShadow = true;
      this.sahne.add(masa, ayak);
      for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16), M([0xC9A227, 0x5E8C4A, 0xB4543F, 0xffffff, 0x7A3D8C][k])); t.position.set(-18.7 + i * 4.3 + k * 0.6, 0.85, 5.6); this.sahne.add(t); }
    }
  }
  gorusmeAlani() {
    const hal = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), M(0xF2DE9E)); hal.rotation.x = -Math.PI / 2; hal.position.set(5.6, 0.012, 5.6); hal.receiveShadow = true; this.sahne.add(hal);
    [[4.2, 4.6], [7, 4.6], [5.6, 6.9]].forEach(([x, z]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), M(0xffffff)); m.position.set(x, 0.75, z); m.castShadow = true;
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 8), M(0x777777)); a.position.set(x, 0.36, z);
      this.sahne.add(m, a);
      for (let k = 0; k < 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), M(0x1F3A5F)); c.position.set(x + (k ? 0.85 : -0.85), 0.23, z); c.castShadow = true; this.sahne.add(c); }
    });
  }
  panelSalonu() {
    const cam = new THREE.Mesh(new THREE.BoxGeometry(9, 3, 6), new THREE.MeshPhysicalMaterial({ color: 0xCFE2F5, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false }));
    cam.position.set(16.5, 1.5, 5.6); this.sahne.add(cam);
    const cerceve = new THREE.LineSegments(new THREE.EdgesGeometry(cam.geometry), new THREE.LineBasicMaterial({ color: 0x8DB0D3 })); cerceve.position.copy(cam.position); this.sahne.add(cerceve);
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.8), new THREE.MeshBasicMaterial({ map: yaziDokusu(['Panel', 'Türkiye–AB işbirliği'], { w: 512, h: 230, zemin: '#1F3A5F', renk: '#fff', boy: 64 }) }));
    ekran.position.set(16.5, 1.75, 2.72); this.sahne.add(ekran);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), M(0xC9A227)); k.position.set(13.8 + c * 1.1, 0.23, 5.2 + r * 1.1); k.castShadow = true; this.sahne.add(k); }
  }
  sahneKur() {
    const kutu = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.sahne.add(m); return m; };
    kutu(16, 0.9, 3.8, 0, 0.45, -18.7, 0x1F3A5F); kutu(16.1, 0.12, 0.12, 0, 0.88, -16.78, 0xE3B341); kutu(3, 0.45, 0.8, 0, 0.22, -16.4, 0x2B5280);
    this.ledKur();
    kutu(15.6, 4.3, 0.2, 0, 3.5, -20.72, 0x0F1E33);
    this.led = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.75), new THREE.MeshBasicMaterial({ map: this.ledDoku })); this.led.position.set(0, 3.5, -20.6); this.sahne.add(this.led);
    // ışık köprüsü ve hoparlörler
    [-8.1, 8.1].forEach(x => { kutu(0.3, 6.6, 0.3, x, 3.3, -17.2, 0x3E4C5E); kutu(0.9, 1.9, 0.8, x * 0.93, 1.85, -17.6, 0x14263F); });
    kutu(16.5, 0.3, 0.3, 0, 6.6, -17.2, 0x3E4C5E);
    const geo = new THREE.ConeGeometry(1.25, 6.4, 24, 1, true); geo.translate(0, -3.2, 0);
    // ışık tepeden aşağı doğru sönümlenir
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x2 = c.getContext('2d'), gr = x2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); x2.fillStyle = gr; x2.fillRect(0, 0, 4, 64); const sonum = new THREE.CanvasTexture(c);
    this.spotlar = [-6, -3, 0, 3, 6].map((x, i) => {
      const k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: [0xFFC94D, 0x6FB4FF, 0xFF8A6B, 0x6FB4FF, 0xFFC94D][i], alphaMap: sonum, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
      k.position.set(x, 6.5, -17.2); this.sahne.add(k); return k;
    });
  }
  girisTaki() {
    const kol = x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.7), M(0x1F3A5F)); m.position.set(x, 2.1, 10.2); m.castShadow = true; const a = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), M(0xE3B341)); a.position.set(x, 0.15, 10.2); this.sahne.add(m, a); };
    kol(-3.6); kol(3.6);
    const u = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.25, 0.7), M(0x1F3A5F)); u.position.set(0, 4.5, 10.2); u.castShadow = true; this.sahne.add(u);
    const y = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.1), new THREE.MeshBasicMaterial({ map: yaziDokusu('YEGFEST', { w: 1024, h: 138, zemin: '#1F3A5F', renk: '#F2C14E', boy: 104 }) })); y.position.set(0, 4.5, 10.56); this.sahne.add(y);
  }
  bitkiler() {
    [[-9.6, -16], [9.6, -16], [-21.8, 1.6], [21.6, 1.6], [-2.4, 3.6], [1.9, 9.4], [-1.9, 9.4], [10.6, 8.6], [10.6, 3.2], [-21.6, 9.6], [21.8, 9.8]].forEach(([x, z], i) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.5, 12), M(0xB8673C)); s.position.set(x, 0.25, z);
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), M(i % 2 ? 0x5E8C4A : 0x6FA058)); a.position.set(x, 1, z); a.scale.y = 1.25; const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), M(0x7FB267)); b.position.set(x + 0.12, 1.65, z);
      [s, a, b].forEach(m => { m.castShadow = true; this.sahne.add(m); });
    });
  }
  /* Hareketli süsler: flamalar, ışık dizileri, balonlar, tadım buharı */
  susler() {
    const o = new THREE.Object3D(), ip = [], flama = [], ampul = [];
    const hat = (a, b, sark, fn, adet) => { let on = null; for (let i = 0; i <= adet; i++) { const t = i / adet, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sark; if (on) ip.push(on.x, on.y, on.z, p.x, p.y, p.z); on = p; if (i && i < adet) fn(p, i); } };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // orta koridor boyunca karşılıklı flamalar
    for (let z = -4.6; z <= 8; z += 3.1) hat(V(-3, 4.6, z), V(3, 4.6, z), 0.7, p => flama.push(p), 11);
    // alanların üstünde ışık dizileri
    [[V(-22.6, 4.6, -14.8), V(-8.8, 5, -14.8)], [V(-22.6, 4.6, -1.2), V(-3, 5, -1.2)], [V(8.8, 5, -14.8), V(22.6, 4.6, -14.8)], [V(3, 5, -1.2), V(22.6, 4.6, -1.2)], [V(-22.6, 4.4, 8.6), V(-3.6, 4.4, 10.2)], [V(3.6, 4.4, 10.2), V(22.6, 4.4, 8.6)], [V(-22.6, 4.4, 3), V(-3, 4.8, 3)]].forEach(([a, b]) => hat(a, b, 1, p => ampul.push(p), 22));
    const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3)); this.sahne.add(new THREE.LineSegments(ig, new THREE.LineBasicMaterial({ color: 0x6B5B3E, transparent: true, opacity: .55 })));
    const direk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), M(0x8A6642), 8);
    [[-8.8, -14.8], [8.8, -14.8], [-3, -1.2], [3, -1.2], [-3, 3], [3, 3], [22.6, -14.8], [22.6, -1.2]].forEach(([x, z], i) => { o.position.set(x, 2.5, z); o.updateMatrix(); direk.setMatrixAt(i, o.matrix); }); this.sahne.add(direk);

    const ug = new THREE.BufferGeometry(); ug.setAttribute('position', new THREE.Float32BufferAttribute([-0.21, 0, 0, 0.21, 0, 0, 0, -0.52, 0], 3)); ug.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.flamaP = flama; this.flama = new THREE.InstancedMesh(ug, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), flama.length); this.flama.frustumCulled = false;
    const pal = [0xE3B341, 0xC4564A, 0x2E78C7, 0x5E8C4A, 0xffffff].map(c => new THREE.Color(c)); flama.forEach((_, i) => this.flama.setColorAt(i, pal[i % 5])); this.sahne.add(this.flama);
    // iki gruba ayrılan ampuller dönüşümlü parlar
    this.ampul = [0, 1].map(k => { const l = ampul.filter((_, i) => i % 2 === k), m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xFFE2A0 }), l.length); l.forEach((p, i) => { o.position.copy(p); o.position.y -= 0.1; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); this.sahne.add(m); return m; });
    this.ampulAcik = new THREE.Color(0xFFF1C4); this.ampulKisik = new THREE.Color(0xD9A441);

    this.balonP = []; [-3.6, 3.6].forEach(x => { for (let i = 0; i < 7; i++) this.balonP.push([x + Math.cos(i * 2.4) * 0.55, 5.6 + (i % 3) * 0.5, 10.2 + Math.sin(i * 2.4) * 0.45, i * 1.3 + x]); });
    this.balon = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 14, 12), new THREE.MeshStandardMaterial({ roughness: .3 }), this.balonP.length); this.balonP.forEach((_, i) => this.balon.setColorAt(i, pal[i % 5])); this.balon.castShadow = true; this.balon.frustumCulled = false; this.sahne.add(this.balon);

    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const bd = new THREE.CanvasTexture(c);
    this.buhar = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bd, transparent: true, opacity: 0, depthWrite: false })); s.userData = { x: -17.5 + (i % 4) * 4.3 + (Math.floor(i / 4) - 1) * 0.7, f: i * 0.37 }; this.sahne.add(s); return s; });
    // alana uçunca zeminde beliren halka
    this.yerHalka = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0xE3A81F, transparent: true, opacity: 0, depthWrite: false })); this.yerHalka.rotation.x = -Math.PI / 2; this.yerHalka.visible = false; this.sahne.add(this.yerHalka);
  }
  suslerKare(z) {
    const o = this.tmp; o.scale.setScalar(1);
    this.flamaP.forEach((p, i) => { o.position.copy(p); o.rotation.set(Math.sin(z * 2.4 + p.z + i * 0.5) * 0.45, 0, 0); o.updateMatrix(); this.flama.setMatrixAt(i, o.matrix); }); this.flama.instanceMatrix.needsUpdate = true;
    this.balonP.forEach(([x, y, zz, f], i) => { o.position.set(x + Math.sin(z * 0.9 + f) * 0.1, y + Math.sin(z * 1.4 + f) * 0.12, zz); o.rotation.set(0, 0, Math.sin(z + f) * 0.12); o.scale.set(1, 1.2, 1); o.updateMatrix(); this.balon.setMatrixAt(i, o.matrix); }); this.balon.instanceMatrix.needsUpdate = true;
    this.ampul.forEach((m, k) => m.material.color.lerpColors(this.ampulKisik, this.ampulAcik, 0.5 + 0.5 * Math.sin(z * 2.6 + k * Math.PI)));
    this.buhar.forEach(s => { const p = (z * 0.35 + s.userData.f) % 1; s.position.set(s.userData.x + Math.sin(p * 5 + s.userData.f) * 0.15, 1 + p * 1.7, 5.6); s.scale.setScalar(0.35 + p * 0.8); s.material.opacity = Math.sin(p * Math.PI) * 0.5; });
    this.spotlar.forEach((s, i) => { s.rotation.set(Math.sin(z * 0.7 + i) * 0.22 - 0.05, 0, Math.sin(z * 0.9 + i * 1.7) * 0.42); s.material.opacity = 0.16 + this.gece * (0.24 + 0.08 * Math.sin(z * 3 + i)); });
  }
  /* Akşam gösterisi: ışıklar söner, sahne ve ampuller öne çıkar */
  geceYap(acik) { this.geceHedef = acik ? 1 : 0; this.kok.classList.toggle('gece', acik); this.konfetiT = this.zaman + 1.6; }
  geceKare(dt) {
    if (this.gece !== this.geceHedef) {
      const f = this.geceHedef - this.gece; this.gece = Math.abs(f) < 0.004 ? this.geceHedef : this.gece + f * (1 - Math.exp(-dt * 2)); const g = this.gece;
      this.gok.intensity = 1.55 - g * 1.0; this.gok.color.setRGB(1 - g * .45, 1 - g * .32, 1); this.gunes.intensity = 1.75 - g * 1.5;
      this.lamba.forEach((l, i) => l.intensity = g * (i ? 42 : 46)); this.sahne.fog.color.setRGB(.87 - g * .85, .82 - g * .78, .7 - g * .6);
    }
    if (this.gece > 0.8 && this.zaman > this.konfetiT) { this.konfetiT = this.zaman + 5; [-7, 7].forEach(x => this.konfeti(new THREE.Vector3(x, 0, -17), 1.3)); }
  }
  /* Kayan yazı bir kez çizilir; hareket doku kaydırılarak sağlanır */
  ledKur() {
    const h = 256, c = document.createElement('canvas'), x = c.getContext('2d'), font = `800 92px ${FONT}`, metin = 'YEGFEST  ·  Türkiye–AB Yerel Ürün Festivali  ·  Ankara  ·  ';
    x.font = font; c.width = this.ledW = Math.ceil(x.measureText(metin).width); c.height = h;
    x.fillStyle = '#1A3152'; x.fillRect(0, 0, c.width, h);
    x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#E3B341'; x.fillText(metin, 0, h / 2);
    x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) x.fillRect(0, y, c.width, 1);
    const t = this.ledDoku = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 1024 / c.width;
  }
  tabelalar() {
    // duvar tabelaları
    const tab = (metin, x, y, z, w = 9, renk = '#14263F', yazi = '#ffffff', ry = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 5), new THREE.MeshBasicMaterial({ map: yaziDokusu(metin, { w: 640, h: 128, zemin: renk, renk: yazi, boy: 56 }), transparent: true }));
      m.position.set(x, y, z); m.rotation.y = ry; this.sahne.add(m);
    };
    tab("Türkiye YEG'leri · İlçe stantları", -15.4, 5, -20.77, 11);
    tab('Uluslararası YEG Alanı', 15.4, 5, -20.77, 11, '#2E78C7');
    tab('Tadım ve ortak sofra', -22.78, 2.8, 5.6, 6, '#5E8C4A', '#ffffff', Math.PI / 2);
    // görüşme alanı için zemin yazısı
    const zy = new THREE.Mesh(new THREE.PlaneGeometry(5, 1), new THREE.MeshBasicMaterial({ map: yaziDokusu('Kardeş YEG görüşmeleri', { w: 640, h: 128, zemin: null, renk: '#8A6D10', boy: 52 }), transparent: true }));
    zy.rotation.x = -Math.PI / 2; zy.position.set(5.6, 0.02, 2.55); this.sahne.add(zy);
  }
  insanlar() {
    this.kisiler = [];
    const alanlar = [[-1.2, 1.2, -13.5, 8.5], [-21, 21, 0.8, 2.4], [-19, -3.6, 3.6, 4.7], [-19, -3.6, 6.6, 8], [2.8, 8.4, 7.8, 8.8], [3, 20, -1.9, -0.9], [-5, 5, 8.4, 9.4]];
    this.alanlar = alanlar;
    const renk = [0x1F3A5F, 0xC9A227, 0x5E8C4A, 0xC4564A, 0x2E78C7, 0x7A3D8C, 0xE8E1D0, 0xE0915F, 0x6FA6D8], pant = [0x2A3444, 0x3E4C5E, 0x5A4632, 0x26364F], ten = [0xE8C5A0, 0xC99A72, 0x9C6B48, 0xF1D4B5];
    const kisi = (tur, o) => { const k = { i: this.kisiler.length, tur, p: new THREE.Vector3(), yon: 0, olcek: 0.92 + Math.random() * 0.22, zip: 0, y: 0, bacak: 0, kol: 0, kolZ: 0.12, faz: Math.random() * 6, ...o }; this.kisiler.push(k); return k; };
    for (let i = 0; i < this.o.insan; i++) { const a = Math.floor(Math.random() * alanlar.length); kisi('gezen', { p: this.rastNokta(a), alan: a, yol: [], yon: Math.random() * 6, hiz: 0.8 + Math.random() * 0.6, bekle: Math.random() * 3, renk: renk[i % renk.length] }); }
    for (let i = 0; i < 9; i++) kisi('halay', { sira: i, y: 0.9, olcek: 1.12, renk: i % 2 ? 0xC4564A : 0xE3B341 });
    for (let i = 0; i < 18; i++) kisi('seyirci', { p: new THREE.Vector3(-5.6 + (i % 9) * 1.4 + (i > 8 ? 0.5 : 0), 0, -15.7 + (i > 8 ? 0.8 : 0)), yon: Math.PI, renk: renk[(i * 5) % 9] });
    for (let i = 0; i < 12; i++) kisi('satici', { stant: i, p: new THREE.Vector3(4.3 + (i % 4) * 4.75 + 0.35, 0, -12.6 + Math.floor(i / 4) * 4.3 + 0.35), renk: 0xE3B341 });
    for (let i = 0; i < 13; i++) { const c = i % 6, r = Math.floor(i / 6); kisi('oturan', { p: new THREE.Vector3(13.8 + c * 1.1, 0, 5.2 + r * 1.1), y: 0.12, yon: Math.PI, renk: renk[(i * 4 + 1) % 9] }); }
    kisi('konusan', { p: new THREE.Vector3(14, 0, 3.5), renk: 0x1F3A5F });
    const n = this.kisiler.length, mat = new THREE.MeshLambertMaterial();
    const uzuv = (r, b) => { const g = new THREE.CapsuleGeometry(r, b, 2, 5); g.translate(0, -b / 2, 0); return g; };
    this.govdeler = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.3, 3, 8), mat, n); this.baslar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 7), mat, n);
    this.saclar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.52), mat, n);
    this.bacaklar = new THREE.InstancedMesh(uzuv(0.07, 0.32), mat, n * 2); this.kollar = new THREE.InstancedMesh(uzuv(0.05, 0.36), mat, n * 2);
    [this.govdeler, this.baslar, this.saclar, this.bacaklar, this.kollar].forEach((m, i) => { m.castShadow = i < 2; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.sahne.add(m); });
    const C = new THREE.Color(); this.tmp = new THREE.Object3D(); this.yonV = new THREE.Vector3(); this.kok4 = new THREE.Matrix4();
    this.kisiler.forEach((k, i) => {
      this.govdeler.setColorAt(i, C.set(k.renk)); this.kollar.setColorAt(i * 2, C); this.kollar.setColorAt(i * 2 + 1, C); this.baslar.setColorAt(i, C.set(ten[i % 4])); this.saclar.setColorAt(i, C.set([0x2B211B, 0x5A3E28, 0x14100E, 0x8A6A45, 0x9A9A9A][i % 5]));
      C.set(k.tur === 'halay' ? 0x26364F : pant[i % 4]); this.bacaklar.setColorAt(i * 2, C); this.bacaklar.setColorAt(i * 2 + 1, C); this.kisiYaz(k);
    });
  }
  kisiYaz(k) {
    const o = this.tmp, kok = this.kok4, i = k.i, koy = (ag, j, x, y, z, rx, rz) => { o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.scale.setScalar(1); o.updateMatrix(); ag.setMatrixAt(j, o.matrix.premultiply(kok)); };
    o.position.set(k.p.x, k.y + k.zip, k.p.z); o.rotation.set(0, k.yon, 0); o.scale.setScalar(k.gizli ? 0 : k.olcek); o.updateMatrix(); kok.copy(o.matrix);
    koy(this.govdeler, i, 0, 0.68, 0, 0, 0); koy(this.baslar, i, 0, 1.14, 0, 0, 0); koy(this.saclar, i, 0, 1.17, -0.015, -0.25, 0);
    const otur = k.tur === 'oturan' ? -1.35 : 0;
    koy(this.bacaklar, i * 2, -0.09, 0.42, 0, otur + k.bacak, 0); koy(this.bacaklar, i * 2 + 1, 0.09, 0.42, 0, otur - k.bacak, 0);
    koy(this.kollar, i * 2, -0.2, 0.88, 0, -(k.kolX ?? 0) - k.kol, -k.kolZ); koy(this.kollar, i * 2 + 1, 0.2, 0.88, 0, -(k.kolX ?? 0) + (k.kolX ? 0 : k.kol), k.kolZ);
  }
  kisiKare(k, z, dt) {
    if (k.tur === 'gezen') {
      if (k.bekle > 0) { k.bekle -= dt; if (k.bacak) { k.bacak = k.kol = k.zip = 0; this.kisiYaz(k); } return; }
      if (!k.yol.length) this.yolBul(k);
      const h = k.yol[0], d = this.yonV.copy(h).sub(k.p), L = d.length();
      if (L < 0.05) { k.yol.shift(); if (!k.yol.length) k.bekle = 1 + Math.random() * 4; return; }
      d.divideScalar(L); k.p.addScaledVector(d, Math.min(L, k.hiz * dt));
      let f = Math.atan2(d.x, d.z) - k.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); k.yon += f * Math.min(1, dt * 7);
      const a = Math.sin(z * 7.5 * k.hiz + k.faz); k.bacak = a * 0.6; k.kol = a * 0.5; k.zip = Math.abs(a) * 0.03;
    } else if (k.tur === 'halay') { // el ele, aynı adımda; sahnede sağa sola ilerler
      const v = z * 4.2, a = Math.sin(v); k.p.set((k.sira - 4) * 0.95 + Math.sin(z * 0.45) * 2.4, 0, -18.2 + Math.sin(k.sira * 0.5 + z * 0.9) * 0.35); k.zip = Math.abs(a) * 0.14;
      k.bacak = Math.sin(v * 0.5) * 0.75; k.kolZ = 1.75 + a * 0.18; k.kol = 0;
    } else if (k.tur === 'seyirci') { const a = Math.sin(z * 4.2 + k.faz * 0.25); k.zip = Math.max(0, a) * (0.05 + this.gece * 0.12); k.kolX = 1.5 + this.gece * 1.1; k.kolZ = -0.18 + Math.abs(a) * 0.3; }
    else if (k.tur === 'satici') { const v = !!this.intStant[k.stant]?.yeg; if (!v && k.gizli) return; k.gizli = !v; k.yon = Math.sin(z * 0.6 + k.faz) * 0.5; k.kolX = 0.7 + Math.sin(z * 2 + k.faz) * 0.35; }
    else if (k.tur === 'konusan') { k.yon = Math.sin(z * 0.5) * 0.6 + 0.4; k.kolX = 0.9 + Math.sin(z * 2.3) * 0.5; }
    else { if (k.yazildi) return; k.kolX = 0.7; k.yazildi = true; }
    this.kisiYaz(k);
  }
  rastNokta(a) { const [x0, x1, z0, z1] = this.alanlar[a]; return new THREE.Vector3(x0 + Math.random() * (x1 - x0), 0, z0 + Math.random() * (z1 - z0)); }
  yolBul(k) {
    const yeniA = Math.random() < 0.55 ? k.alan : Math.floor(Math.random() * this.alanlar.length), hedef = this.rastNokta(yeniA), yol = [];
    if (yeniA !== k.alan) { const pz = 1.6; yol.push(new THREE.Vector3(k.p.x, 0, pz), new THREE.Vector3(hedef.x, 0, pz)); }
    yol.push(hedef); k.yol = yol; k.alan = yeniA;
  }

  /* ---------- Etkileşim ---------- */
  isin(e) {
    const r = this.rd.domElement.getBoundingClientRect();
    this.fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.fare, this.kam);
    return this.ray.intersectObjects(this.intStant.map(s => s.sec), false)[0];
  }
  uzerinde(e) {
    const h = this.isin(e), i = h?.object.userData.stant;
    this.rd.domElement.style.cursor = i != null ? 'pointer' : 'grab';
    this.intStant.forEach(s => { if (s.stant) { s.stant.userData.etiket.emissive.setHex(s.i === i ? 0x332200 : 0); } });
  }
  tikla(e) {
    const h = this.isin(e); if (!h) return;
    const i = h.object.userData.stant, s = this.intStant[i];
    this.odakla(i);
    this.o.onStant?.({ i, yeg: s.yeg }, e);
  }
  odakla(i, uzak = 11) {
    const s = this.intStant[i]; if (!s) return;
    const p = s.kap.position; this.turDur();
    this.kamHedef = { poz: new THREE.Vector3(p.x - 2.5, uzak * 0.9, p.z + uzak * 0.95), bak: new THREE.Vector3(p.x, 0.6, p.z) };
  }
  /* Dar ekranda salon sığsın diye kamera geri çekilir */
  genelKonum() { const c = Math.max(1, Math.min(1.9, 1.75 / (this.kam.aspect || 1))); return [new THREE.Vector3(-8 * c, 21 * c, -7 + 33 * c), new THREE.Vector3(0, 0.5, -6.5)]; }
  genel() { this.turDur(); const [poz, bak] = this.genelKonum(); this.kamHedef = { poz, bak }; }
  /* Salondaki bir alana uçar: sahne, int, tr, tadim, gorusme, panel */
  yer(ad) {
    const Y = { sahne: [[-1, 4.4, -8], [0, 2.8, -19], 0], int: [[9, 11.5, 9], [11.5, 0.5, -8], 8.5, [11.5, -8]], tr: [[-10, 11.5, 9], [-12.5, 0.5, -8], 8.5, [-12.4, -8]], tadim: [[-9, 6.5, 16], [-11, 0.5, 5], 5, [-11, 5.6]], gorusme: [[4, 6, 14.5], [5.6, 0.5, 5.4], 3.8, [5.6, 5.6]], panel: [[13.5, 6.5, 16], [16.3, 0.8, 4.6], 5, [16.5, 5.6]] }[ad];
    if (!Y) return; this.turDur(); const [p, b, r, m] = Y; this.kamHedef = { poz: new THREE.Vector3(...p), bak: new THREE.Vector3(...b), yavas: true };
    if (r) { const h = this.yerHalka; h.position.set(m[0], 0.05, m[1]); h.visible = true; this.animler.push({ t0: this.zaman + 0.5, sure: 2.4, f: q => { const e = 1 - Math.pow(1 - Math.max(0, q), 3); h.scale.setScalar(Math.max(0.01, r * e)); h.material.opacity = Math.max(0, 1 - q) * 0.9; if (q >= 1) h.visible = false; } }); }
  }
  tur() {
    const d = [
      this.genelKonum(),
      [new THREE.Vector3(0, 3.4, 17), new THREE.Vector3(0, 3, 0)],
      [new THREE.Vector3(0, 6, 1), new THREE.Vector3(0, 3, -19)],
      [new THREE.Vector3(3.5, 7, 3), new THREE.Vector3(12, 0.5, -9)],
      [new THREE.Vector3(18, 7, 17), new THREE.Vector3(8, 0.5, 4)],
      [new THREE.Vector3(-20, 7.5, 13), new THREE.Vector3(-9, 0.5, 2)]
    ];
    this.turAdim = 0; this.turListe = d; this.turAcik = true; this.turT = this.zaman - 10;
  }
  turDur() { this.turAcik = false; }

  /* ---------- Efekt ---------- */
  konfeti(merkez, guc = 1) {
    const n = 90, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), hiz = [];
    const pal = [0xE3B341, 0x2E78C7, 0x5E8C4A, 0xffffff, 0xB4543F].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) { pos.set([merkez.x, 2.6, merkez.z], i * 3); const c = pal[i % 5]; col.set([c.r, c.g, c.b], i * 3); hiz.push(new THREE.Vector3((Math.random() - .5) * 6, (4 + Math.random() * 5) * guc, (Math.random() - .5) * 6)); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true })); this.sahne.add(p);
    this.animler.push({ t0: this.zaman, sure: 2.2, f: (q, dt) => {
      const a = g.attributes.position.array;
      for (let i = 0; i < n; i++) { hiz[i].y -= 9.8 * dt; a[i * 3] += hiz[i].x * dt; a[i * 3 + 1] = Math.max(0.05, a[i * 3 + 1] + hiz[i].y * dt); a[i * 3 + 2] += hiz[i].z * dt; }
      g.attributes.position.needsUpdate = true; p.material.opacity = 1 - q * q;
      if (q >= 1) { this.sahne.remove(p); g.dispose(); p.material.dispose(); }
    } });
  }

  /* ---------- Döngü ---------- */
  boyut() { const w = this.kok.clientWidth || 1, h = this.kok.clientHeight || 1; this.rd.setPixelRatio(this.kalite.oran(w, h)); this.rd.setSize(w, h, false); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); }
  baslat() { if (this.raf || this.yokEdildi) return; this.saat.getDelta(); const d = () => { this.raf = requestAnimationFrame(d); this.kare(); }; this.raf = requestAnimationFrame(d); }
  durdur() { cancelAnimationFrame(this.raf); this.raf = null; }
  tasi(kap) { if (this.kok.parentNode !== kap) kap.appendChild(this.kok); this.boyut(); this.io.unobserve(this.kok); this.io.observe(this.kok); this.baslat(); }
  kare() {
    if (!this.kok.isConnected) { this.durdur(); return; }
    if (this.gorunur === false) { this.durdur(); return; }
    if (document.hidden) return;
    this.kalite.olc();
    const dt = Math.min(this.saat.getDelta(), 0.05); this.zaman += dt; const z = this.zaman;

    // sinematik tur
    if (this.turAcik && z - this.turT > 5.5) { this.turT = z; const [p, b] = this.turListe[this.turAdim++ % this.turListe.length]; this.kamHedef = { poz: p.clone(), bak: b.clone(), tur: true }; }
    if (this.kamHedef) {
      const k = 1 - Math.exp(-dt * (this.kamHedef.tur ? 0.9 : this.kamHedef.yavas ? 1.7 : 2.2));
      this.kam.position.lerp(this.kamHedef.poz, k);
      (this.kontrol ? this.kontrol.target : this.hedefBak).lerp(this.kamHedef.bak, k);
      if (!this.kamHedef.tur && this.kam.position.distanceTo(this.kamHedef.poz) < 0.05) this.kamHedef = null;
    }
    if (this.kontrol) this.kontrol.update(); else this.kam.lookAt(this.hedefBak);

    // ziyaretçiler
    this.kisiler.forEach(k => this.kisiKare(k, z, dt));
    [this.govdeler, this.baslar, this.saclar, this.bacaklar, this.kollar].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    this.suslerKare(z); this.geceKare(dt);
    this.ledDoku.offset.x = (z * 120 / this.ledW) % 1;
    this.intStant.forEach(s => { if (s.stant?.userData.bayrak) s.stant.userData.bayrak.rotation.y = Math.sin(z * 2.2 + s.i) * 0.25; if (s.stant?.userData.emoji) s.stant.userData.emoji.position.y = 3.9 + Math.sin(z * 1.8 + s.i) * 0.15; });

    this.animler = this.animler.filter(a => { const p = Math.max(0, Math.min(1, (z - a.t0) / a.sure)); a.f(p, dt); return p < 1; });
    this.rd.render(this.sahne, this.kam);
  }
  yokEt() { this.yokEdildi = true; this.durdur(); this.ro.disconnect(); this.io.disconnect(); this.kontrol?.dispose(); this.rd.dispose(); this.kok.remove(); }
}
