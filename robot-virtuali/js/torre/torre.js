// LA TORRE: piani chiusi uno sopra l'altro, con le finestre sul paesaggio e un ascensore di vetro.
// Chi gioca sta sempre sull'ascensore all'origine (0,0,0): quando si "sale" è la torre a scendere.
// Così nel visore e nella realtà mista il pavimento vero resta fermo e non gira la testa.
import * as THREE from 'three';
import { animate } from '../esterni.js';

export const ALTEZZA_PIANO = 6;
export const CENTRO = new THREE.Vector3(0, 0, -3.4);   // centro di ogni stanza (l'ascensore è all'origine, vicino al muro)
export const RAGGIO = 5;
const BUCO = 0.9;                                       // il buco dell'ascensore nei pavimenti

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
function forma(raggio, buco) {
  const s = new THREE.Shape();
  s.absarc(CENTRO.x, -CENTRO.z, raggio, 0, Math.PI * 2, false); // (x, -z) perché la forma si gira sul pavimento
  if (buco) { const h = new THREE.Path(); h.absarc(0, 0, buco, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}

export class Torre {
  constructor(scena, nPiani) {
    this.scena = scena;
    this.gruppo = new THREE.Group(); scena.add(this.gruppo);
    this.piani = [];
    this.attuale = 0;
    this.creaCielo();
    this.creaPaesaggio();
    for (let k = 0; k < nPiani; k++) this.piani.push(this.creaPiano(k, k === nPiani - 1));
    this.creaPozzo(nPiani);
    this.creaAscensore();
    this.mostraPiani(0);
  }

  creaCielo() {
    this.cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { alto: { value: new THREE.Color('#4f9dff') }, basso: { value: new THREE.Color('#dff1ff') } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 alto; uniform vec3 basso; varying float h; void main(){ gl_FragColor = vec4(mix(basso, alto, smoothstep(-0.1, 0.6, h)), 1.0); }',
    });
    this.cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), this.cieloMat);
    this.scena.add(this.cielo);
    this.scena.fog = new THREE.Fog(0xdff1ff, 60, 260);
    this.emi = new THREE.HemisphereLight(0xffffff, 0xb9c7a0, 1.5);
    this.sole = new THREE.DirectionalLight(0xffffff, 1.2);
    this.sole.position.set(6, 12, 4);
    this.sole.castShadow = true;
    this.sole.shadow.mapSize.set(1024, 1024);
    this.sole.shadow.bias = -0.0005; this.sole.shadow.normalBias = 0.03;
    Object.assign(this.sole.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    this.sole.target.position.copy(CENTRO);
    this.scena.add(this.emi, this.sole, this.sole.target);
  }

  // il paesaggio intorno: si vede dalle finestre, e salendo si allontana
  creaPaesaggio() {
    const p = new THREE.Group(); this.paesaggio = p; this.gruppo.add(p);
    const prato = new THREE.Mesh(new THREE.CircleGeometry(260, 48), mat(0x9ed480, { roughness: 1 }));
    prato.rotation.x = -Math.PI / 2; prato.position.y = -0.31; p.add(prato);
    const strada = new THREE.Mesh(new THREE.PlaneGeometry(6, 400), mat(0x8c8f99));
    strada.rotation.x = -Math.PI / 2; strada.position.set(16, -0.3, 0); p.add(strada);
    const strada2 = strada.clone(); strada2.rotation.z = Math.PI / 2; strada2.position.set(0, -0.3, 22); p.add(strada2);
    // casette e la scuola
    const colori = [0xffb4a2, 0xffd6a5, 0xcaffbf, 0x9bf6ff, 0xbdb2ff, 0xffc6ff];
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, r = 24 + (i % 9) * 9 + Math.sin(i) * 3;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (Math.abs(x - 16) < 6 || Math.abs(z - 22) < 6) continue;
      const w = 4 + (i % 3) * 2, h = 3 + (i % 4) * 2.5;
      const casa = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat(colori[i % colori.length]));
      casa.position.set(x, h / 2 - 0.3, z); casa.rotation.y = a; p.add(casa);
      const tetto = new THREE.Mesh(new THREE.ConeGeometry(w * 0.75, 2, 4), mat(0xc0583f));
      tetto.position.set(x, h - 0.3 + 1, z); tetto.rotation.y = a + Math.PI / 4; p.add(tetto);
    }
    // alberi
    const verde = [mat(0x5fb35f), mat(0x4a9f5a), mat(0x7cc46f)], tronco = mat(0x8a5a3c);
    for (let i = 0; i < 80; i++) {
      const a = i * 1.7 + 0.3, r = 12 + (i % 13) * 7;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (Math.abs(x - 16) < 5 || Math.abs(z - 22) < 5) continue;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 2, 6), tronco); t.position.set(x, 0.7, z);
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + (i % 3) * 0.4, 0), verde[i % 3]); c.position.set(x, 2.8, z);
      p.add(t, c);
    }
    // colline lontane
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, r = 190;
      const h = new THREE.Mesh(new THREE.SphereGeometry(40 + (i % 3) * 15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x86c06c, { roughness: 1 }));
      h.position.set(Math.sin(a) * r, -0.3, Math.cos(a) * r); h.scale.y = 0.45; p.add(h);
    }
    // nuvole a varie altezze: salendo ci si passa vicino
    const bianco = mat(0xffffff, { roughness: 1 });
    this.nuvole = [];
    for (let i = 0; i < 16; i++) {
      const n = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(2.5 + (k % 2), 10, 8), bianco);
        b.position.set(k * 2.6 - 4, Math.sin(k * 2) * 0.8, 0); n.add(b);
      }
      const a = i * 0.9, r = 30 + (i % 4) * 15;
      n.position.set(Math.sin(a) * r, 12 + (i % 6) * 7, Math.cos(a) * r);
      n.userData = { a, r, v: 0.005 + (i % 3) * 0.003 };
      p.add(n); this.nuvole.push(n);
    }
  }

  // un piano: pavimento, muri con le finestre, soffitto (il tetto non ha muri ma una ringhiera)
  creaPiano(k, tetto) {
    const g = new THREE.Group(); g.position.y = k * ALTEZZA_PIANO; this.gruppo.add(g);
    const solaio = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(RAGGIO + 0.35, BUCO), { depth: 0.3, bevelEnabled: false, curveSegments: 40 }), mat(0xe9e4da));
    solaio.rotation.x = -Math.PI / 2; solaio.position.y = -0.3; solaio.receiveShadow = true; g.add(solaio);
    const pavimento = new THREE.Mesh(new THREE.ShapeGeometry(forma(RAGGIO - 0.15, BUCO), 40), mat(0xf3efe6, { roughness: 0.9 }));
    pavimento.rotation.x = -Math.PI / 2; pavimento.position.y = 0.005; pavimento.receiveShadow = true;
    pavimento.userData.terreno = true; g.add(pavimento);
    const muri = new THREE.Group(); g.add(muri);
    const n = 12, hMuro = tetto ? 1.0 : ALTEZZA_PIANO - 0.3;
    const matMuro = mat(0xf7f3ec), matVetro = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
      const p1 = new THREE.Vector3(Math.sin(a) * RAGGIO, 0, Math.cos(a) * RAGGIO).add(CENTRO);
      const p2 = new THREE.Vector3(Math.sin(a2) * RAGGIO, 0, Math.cos(a2) * RAGGIO).add(CENTRO);
      const mezzo = p1.clone().add(p2).multiplyScalar(0.5), largo = p1.distanceTo(p2);
      const lato = new THREE.Group(); lato.position.copy(mezzo); lato.lookAt(CENTRO.x, 0, CENTRO.z); muri.add(lato);
      // il pezzo dietro l'ascensore è sempre muro pieno (lì c'è la porta dell'ascensore)
      const dietro = mezzo.z > 0.6 && Math.abs(mezzo.x) < 1.5;
      if (tetto) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.08, 0.08), mat(0xffd23f)); r.position.y = 1.0; lato.add(r);
        for (const s of [-0.5, 0.5]) { const pal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), mat(0xffffff)); pal.position.set(s * largo, 0.5, 0); lato.add(pal); }
        const vetro = new THREE.Mesh(new THREE.PlaneGeometry(largo, 0.9), matVetro); vetro.position.y = 0.5; lato.add(vetro);
        continue;
      }
      const pezzo = (y0, y1, m = matMuro) => { const b = new THREE.Mesh(new THREE.BoxGeometry(largo + 0.02, y1 - y0, 0.2), m); b.position.y = (y0 + y1) / 2; b.receiveShadow = true; lato.add(b); return b; };
      if (dietro) { pezzo(0, hMuro); continue; }
      pezzo(0, 0.85); pezzo(2.6, hMuro);
      const vetro = new THREE.Mesh(new THREE.PlaneGeometry(largo, 1.75), matVetro); vetro.position.y = 1.725; lato.add(vetro);
      const montante = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.22), mat(0xd9d2c4)); montante.position.set(largo / 2, 1.725, 0); lato.add(montante);
    }
    const arredi = new THREE.Group(); g.add(arredi); // qui ogni piano mette le sue cose
    // fascia luminosa vista da fuori (si vede dal filmato e racconta lo stato del piano)
    let fascia = null;
    if (!tetto) {
      fascia = new THREE.Mesh(new THREE.CylinderGeometry(RAGGIO + 0.16, RAGGIO + 0.16, 1.7, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.55, side: THREE.FrontSide, depthWrite: false }));
      fascia.position.set(CENTRO.x, 1.725, CENTRO.z); fascia.userData.stato = 'acceso'; g.add(fascia);
    } else {
      // antenna sul tetto (da qui parte il glitch)
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 4, 8), mat(0xcfd6e4, { metalness: 0.6 })); asta.position.set(2.6, 2, -6.4); g.add(asta);
      const piatto = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3), mat(0xe8ecf4, { metalness: 0.5, side: THREE.DoubleSide }));
      piatto.position.set(2.6, 3.6, -6.4); piatto.rotation.x = -0.9; g.add(piatto);
      this.punta = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3045 })); this.punta.position.set(2.6, 4.1, -6.4); g.add(this.punta);
    }
    return { k, gruppo: g, pavimento, muri, arredi, tetto, fascia };
  }

  creaPozzo(nPiani) {
    // tubo di vetro dell'ascensore, per tutta l'altezza della torre (tranne sopra il tetto)
    const h = (nPiani - 1) * ALTEZZA_PIANO;
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(BUCO - 0.05, BUCO - 0.05, h, 32, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    tubo.position.y = h / 2; this.gruppo.add(tubo);
    const anello = mat(0xd9d2c4, { metalness: 0.3 });
    for (let k = 0; k < nPiani; k++) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(BUCO - 0.02, 0.04, 8, 40), anello);
      a.rotation.x = Math.PI / 2; a.position.y = k * ALTEZZA_PIANO + 0.01; this.gruppo.add(a);
    }
  }

  // LA CABINA DELL'ASCENSORE: resta ferma con chi gioca (è nella scena, non nella torre).
  // Vetro dietro, porte davanti che si aprono sul piano, display sopra le porte, pulsantiera a destra a portata di mano.
  creaAscensore() {
    const c = (this.ascensore = new THREE.Group()); this.scena.add(c);
    const R = BUCO - 0.04, H = 2.35;
    const metallo = mat(0x3d4560, { metalness: 0.5, roughness: 0.35 });
    const pedana = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.06, 40), metallo);
    pedana.position.y = -0.03; pedana.receiveShadow = true; c.add(pedana); this.pedana = pedana;
    const bordo = new THREE.Mesh(new THREE.TorusGeometry(R - 0.06, 0.02, 8, 48), new THREE.MeshBasicMaterial({ color: 0x7df9ff }));
    bordo.rotation.x = Math.PI / 2; bordo.position.y = 0.01; c.add(bordo);
    this.lucePedana = bordo.material;
    // vetro sul retro (lascia aperto il davanti, verso la stanza)
    const vetro = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true, Math.PI + 1.0, Math.PI * 2 - 2.0),
      new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    vetro.position.y = H / 2; c.add(vetro);
    for (const y of [0.02, H]) { const a = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 8, 48), metallo); a.rotation.x = Math.PI / 2; a.position.y = y; c.add(a); }
    const tetto = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }));
    tetto.rotation.x = Math.PI / 2; tetto.position.y = H; c.add(tetto);
    // stipiti e architrave
    const xs = Math.sin(1.0) * R, zs = -Math.cos(1.0) * R;
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, 0.1), metallo); st.position.set(s * xs, H / 2, zs); c.add(st); }
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(xs * 2 + 0.08, 0.32, 0.1), metallo); architrave.position.set(0, H - 0.16, zs); c.add(architrave);
    // porte scorrevoli
    this.porteGruppo = new THREE.Group(); c.add(this.porteGruppo);
    this.ante = [-1, 1].map((s) => {
      const a = new THREE.Mesh(new THREE.BoxGeometry(xs, H - 0.34, 0.035), mat(0xc9d2e3, { metalness: 0.6, roughness: 0.3 }));
      a.position.set(s * xs / 2, (H - 0.34) / 2, zs - 0.03); a.userData.chiusa = s * xs / 2; a.userData.aperta = s * (xs * 1.5 + 0.05);
      const oblo = new THREE.Mesh(new THREE.PlaneGeometry(xs * 0.5, 0.7), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.35 }));
      oblo.position.set(0, 0.35, 0.02); a.add(oblo);
      this.porteGruppo.add(a); return a;
    });
    this.porteAperte = true;
    this.ante.forEach((a) => (a.position.x = a.userData.aperta));
    // display sopra le porte (si legge da dentro)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    this.displayCanvas = cv; this.displayTex = new THREE.CanvasTexture(cv); this.displayTex.colorSpace = THREE.SRGBColorSpace;
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshBasicMaterial({ map: this.displayTex }));
    disp.position.set(0, H - 0.16, zs + 0.055); c.add(disp);
    this.display('PIANO TERRA');
    // pulsantiera: a destra, girata verso il centro, a 60–70 cm dagli occhi (la riempie main.js)
    this.pulsantiera = new THREE.Group();
    const px = 0.56, pz = -0.42;
    this.pulsantiera.position.set(px, 0, pz); this.pulsantiera.rotation.y = Math.atan2(-px, -pz);
    const piastra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.03), metallo); piastra.position.set(0, 1.27, -0.02);
    this.pulsantiera.add(piastra);
    // alone che si accende quando si entra in cabina: "scegli qui il piano"
    this.alone = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 1.05), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0, depthWrite: false }));
    this.alone.position.set(0, 1.27, -0.04); this.alone.userData.ignora = true; this.pulsantiera.add(this.alone);
    c.add(this.pulsantiera);
    // luce della cabina
    const luce = new THREE.PointLight(0xfff1d6, 2.5, 4); luce.position.set(0, H - 0.1, 0); c.add(luce);
  }
  display(testo, freccia = '') {
    const g = this.displayCanvas.getContext('2d');
    g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#ffb347'; g.font = 'bold 54px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((freccia ? freccia + ' ' : '') + testo, 256, 50);
    this.displayTex.needsUpdate = true;
  }
  async porte(aperte, sec = 0.8) {
    if (this.porteAperte === aperte) return;
    this.porteAperte = aperte;
    const da = this.ante.map((a) => a.position.x);
    await animate(sec, (t) => this.ante.forEach((a, i) => (a.position.x = da[i] + ((aperte ? a.userData.aperta : a.userData.chiusa) - da[i]) * t)));
  }
  // finestre viste da fuori: rosse e tremolanti (glitch), spente o accese
  illumina(k, stato) { const b = this.piani[k]?.fascia; if (b) b.userData.stato = stato; }

  mostraPiani(k) {
    this.piani.forEach((p, i) => (p.gruppo.visible = Math.abs(i - k) <= 1));
  }
  yDi(k) { return -k * ALTEZZA_PIANO; }
  // sale (o scende) al piano k: la torre si sposta, chi gioca resta fermo
  async vaiAlPiano(k, durataPerPiano = 2.4) {
    const da = this.gruppo.position.y, a = this.yDi(k);
    const piani = Math.abs(k - this.attuale);
    if (!piani) return;
    await animate(Math.min(6, durataPerPiano * piani), (t) => {
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.gruppo.position.y = da + (a - da) * e;
      // durante la corsa si disegnano solo i piani vicini alla cabina (meno lavoro per il visore)
      const qui = -this.gruppo.position.y / ALTEZZA_PIANO;
      this.piani.forEach((p, i) => (p.gruppo.visible = Math.abs(i - qui) <= 1.2));
    });
    this.attuale = k;
    this.mostraPiani(k);
  }
  vaiSubito(k) { this.gruppo.position.y = this.yDi(k); this.attuale = k; this.mostraPiani(k); }
  update(dt, now) {
    for (const p of this.piani) {
      const f = p.fascia; if (!f) continue;
      const st = f.userData.stato;
      if (st === 'glitch') { f.material.color.setHex(0xff3045); f.material.opacity = Math.random() < 0.15 ? 0.15 : 0.6; }
      else if (st === 'spento') { f.material.color.setHex(0x1d2433); f.material.opacity = 0.5; }
      else { f.material.color.setHex(0xffd98a); f.material.opacity = 0.55; }
    }
    if (this.punta) this.punta.material.color.setHex(Math.sin(now * 6) > 0 ? 0xff3045 : 0x550010);
    for (const n of this.nuvole) { const u = n.userData; u.a += u.v * dt; n.position.x = Math.sin(u.a) * u.r; n.position.z = Math.cos(u.a) * u.r; }
  }
}
