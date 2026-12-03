// L'ISOLA DEI ROBOT: il mondo da esplorare. Ogni zona ha il suo ambiente (cielo, luci, cose che volano)
// che cambia piano piano mentre ti avvicini. Qui si costruisce tutto e si anima.
import * as THREE from 'three';
import { pannello, pulsante, COLORI, guardaVerso } from './ui3d.js';
import { ZONE, SALA } from './contenuti.js';

const RAGGIO_ISOLA = 22;
// dove stanno le zone sull'isola (la piazza è al centro, la Sala dei ricordi in mezzo alle altre)
export const POSIZIONI = {
  piazza: [0, 0], bosco: [-9, -5], prato: [-7, -16], officina: [7, -16], fortezza: [9, -5], sala: [0, -11],
};
// l'ambiente di ogni zona: colore del cielo in alto e in basso, intensità della luce
const AMBIENTI = {
  piazza: { alto: '#5aa8ff', basso: '#e4f3ff', luce: 1.6 },
  bosco: { alto: '#2c1f6b', basso: '#c3b0ff', luce: 1.0 },
  prato: { alto: '#ff9a5a', basso: '#ffeccc', luce: 1.5 },
  officina: { alto: '#1747c9', basso: '#cfe6ff', luce: 1.7 },
  fortezza: { alto: '#22252e', basso: '#868b99', luce: 0.8 },
  fortezzaLibera: { alto: '#ff7ac6', basso: '#ffe3f3', luce: 1.6 },
  sala: { alto: '#e6a800', basso: '#fff6d6', luce: 1.7 },
};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
function m(geo, materiale, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, materiale); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }

export class Mondo {
  constructor({ scena, camera }) {
    this.scena = scena; this.camera = camera;
    this.isola = new THREE.Group(); scena.add(this.isola);
    this.animazioni = [];   // funzioni (dt, now) chiamate a ogni fotogramma
    this.zone = {};
    this.fortezzaLibera = false;
    this.creaCielo();
    this.creaTerra();
    this.creaPiazza();
    this.creaBosco();
    this.creaPrato();
    this.creaOfficina();
    this.creaFortezza();
    this.creaSala();
    this.creaCoseCheVolano();
    this.creaFaro();
    this.colAlto = new THREE.Color(); this.colBasso = new THREE.Color();
  }

  // ---------- cielo e luci ----------
  creaCielo() {
    this.cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { alto: { value: new THREE.Color(AMBIENTI.piazza.alto) }, basso: { value: new THREE.Color(AMBIENTI.piazza.basso) } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 alto; uniform vec3 basso; varying float h; void main(){ gl_FragColor = vec4(mix(basso, alto, smoothstep(-0.05, 0.55, h)), 1.0); }',
    });
    this.cielo = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), this.cieloMat);
    this.scena.add(this.cielo);
    this.scena.fog = new THREE.Fog(0xe4f3ff, 25, 85);
    this.emi = new THREE.HemisphereLight(0xffffff, 0x9fc98a, 1.6);
    this.scena.add(this.emi);
    this.sole = new THREE.DirectionalLight(0xffffff, 1.5);
    this.sole.castShadow = true;
    this.sole.shadow.mapSize.set(1024, 1024);
    this.sole.shadow.bias = -0.0005; this.sole.shadow.normalBias = 0.03;
    Object.assign(this.sole.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 40 });
    this.scena.add(this.sole, this.sole.target);
    // i lampi della fortezza
    this.lampo = new THREE.PointLight(0xcfd8ff, 0, 30);
    this.lampo.position.set(...this.pos('fortezza', 0, 8));
    this.isola.add(this.lampo);
  }
  pos(zona, dx = 0, y = 0, dz = 0) { const [x, z] = POSIZIONI[zona]; return [x + dx, y, z + dz]; }

  // ---------- terra, acqua, sentieri, alberi ----------
  creaTerra() {
    this.acqua = new THREE.Mesh(new THREE.CircleGeometry(85, 48), new THREE.MeshStandardMaterial({ color: 0x4fb3e8, roughness: 0.3, metalness: 0.1 }));
    this.acqua.rotation.x = -Math.PI / 2; this.acqua.position.y = -0.8;
    this.isola.add(this.acqua);
    const roccia = m(new THREE.CylinderGeometry(RAGGIO_ISOLA, RAGGIO_ISOLA - 3, 3, 64, 1), mat(0xc49a6c), 0, -1.52, 0);
    roccia.receiveShadow = false; this.isola.add(roccia);
    this.prato = new THREE.Mesh(new THREE.CircleGeometry(RAGGIO_ISOLA, 64), mat(0xa6dc84, { roughness: 1 }));
    this.prato.rotation.x = -Math.PI / 2; this.prato.receiveShadow = true;
    this.prato.userData.terreno = true;
    this.isola.add(this.prato);
    // sentieri di pietre dalla piazza a ogni zona
    const pietra = mat(0xf1e4c8, { roughness: 1 });
    const geoPietra = new THREE.CylinderGeometry(0.42, 0.46, 0.04, 10);
    for (const z of ['bosco', 'prato', 'officina', 'fortezza', 'sala']) {
      const [x1, z1] = POSIZIONI[z];
      const dist = Math.hypot(x1, z1), n = Math.floor(dist / 1.1);
      for (let i = 2; i < n - 2; i++) {
        const t = i / n, s = new THREE.Mesh(geoPietra, pietra);
        s.position.set(x1 * t + Math.sin(i * 1.7) * 0.15, 0.02, z1 * t + Math.cos(i * 2.3) * 0.15);
        s.rotation.y = i; s.receiveShadow = true; this.isola.add(s);
      }
    }
    // alberi tondi lungo il bordo dell'isola
    const tronco = mat(0x9a6b45), chiome = [mat(0x6cc36c), mat(0x4fae63), mat(0x86d17a)];
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + Math.sin(i * 3.1) * 0.08, r = RAGGIO_ISOLA - 2.2 - (i % 3) * 1.2;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (z > 2 && Math.abs(x) < 4) continue; // lascia libera la vista dalla partenza
      if (Object.values(POSIZIONI).some(([zx, zz]) => Math.hypot(x - zx, z - zz) < 6.5)) continue; // e le zone
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const h = 1.2 + (i % 4) * 0.35;
      g.add(m(new THREE.CylinderGeometry(0.12, 0.16, h, 8), tronco, 0, h / 2, 0));
      g.add(m(new THREE.IcosahedronGeometry(0.9 + (i % 3) * 0.2, 1), chiome[i % 3], 0, h + 0.5, 0));
      this.isola.add(g);
    }
  }

  // ---------- zone: piattaforma colorata, cartello con il pulsante della missione, casa del personaggio ----------
  creaZona(def, raggio = 3.4) {
    const [x, z] = POSIZIONI[def.id];
    const centro = new THREE.Vector3(x, 0, z);
    // chi gioca arriva dalla piazza: si ferma 1,8 m prima del centro e guarda verso il centro
    const versoPiazza = new THREE.Vector3(-x, 0, -z).normalize();
    const stazione = centro.clone().addScaledVector(versoPiazza, 1.8);
    const yaw = Math.atan2(-(centro.x - stazione.x), -(centro.z - stazione.z));
    const gruppo = new THREE.Group(); gruppo.position.copy(centro); this.isola.add(gruppo);
    const base = new THREE.Mesh(new THREE.CircleGeometry(raggio, 48), mat(new THREE.Color(def.colore).lerp(new THREE.Color('#ffffff'), 0.55), { roughness: 1 }));
    base.rotation.x = -Math.PI / 2; base.position.y = 0.012; base.receiveShadow = true; base.userData.terreno = true;
    gruppo.add(base);
    const bordo = new THREE.Mesh(new THREE.RingGeometry(raggio, raggio + 0.18, 48), new THREE.MeshBasicMaterial({ color: def.colore }));
    bordo.rotation.x = -Math.PI / 2; bordo.position.y = 0.014; gruppo.add(bordo);
    // cartello: nome della zona e pulsante (a sinistra di chi arriva)
    const lato = new THREE.Vector3(versoPiazza.z, 0, -versoPiazza.x); // perpendicolare
    const cartello = new THREE.Group();
    cartello.position.copy(stazione).addScaledVector(lato, -1.0).sub(centro).addScaledVector(versoPiazza, -1.25);
    gruppo.add(cartello);
    cartello.add(m(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 8), mat(0xffffff), 0, 0.65, 0));
    const nome = pannello({ titolo: `${def.emoji} ${def.nome}`, larghezza: 0.95, colore: def.colore, dim: 0.95 });
    nome.position.set(0, 1.62, 0.07); cartello.add(nome);
    const bottone = pulsante('▶ Missione', null, { larghezza: 0.5, colore: def.colore });
    bottone.position.set(0, 1.22, 0.07); cartello.add(bottone);
    const stato = pannello({ testo: ' ', larghezza: 0.6, colore: '#ffffff', sfondo: 'rgba(255,255,255,0.0)', dim: 0.8 });
    stato.visible = false;
    cartello.lookAt(stazione.x, cartello.position.y, stazione.z);
    // dove sta il personaggio della zona (a destra di chi arriva, girato verso di lui)
    const casa = stazione.clone().addScaledVector(lato, 1.0).addScaledVector(versoPiazza, -1.1).sub(centro);
    const zona = { def, centro, stazione, yaw, gruppo, base, cartello, nome, bottone, casa, lato, versoPiazza, raggio };
    this.zone[def.id] = zona;
    return zona;
  }
  // mette un personaggio nella sua casa, girato verso la stazione
  sistema(zona, p, dove = zona.casa) {
    zona.gruppo.add(p.gruppo);
    p.gruppo.position.copy(dove);
    p.gruppo.scale.setScalar(1);
    const s = zona.stazione.clone().sub(zona.centro);
    p.gruppo.rotation.set(0, Math.atan2(s.x - dove.x, s.z - dove.z), 0);
  }

  creaPiazza() {
    const piazza = { id: 'piazza', nome: 'Piazza', colore: COLORI.verde, emoji: '⛲' };
    const zona = this.creaZona(piazza, 3.6);
    zona.cartello.visible = false;
    zona.stazione = new THREE.Vector3(0, 0, 3.4); zona.yaw = 0;
    zona.casa = new THREE.Vector3(0, 0, 1.2);
    // fontana
    const g = new THREE.Group(); g.position.set(2.2, 0, -1.0); zona.gruppo.add(g);
    g.add(m(new THREE.CylinderGeometry(0.9, 1, 0.35, 24), mat(0xffffff), 0, 0.17, 0));
    const acqua = m(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0x6fd0ff, emissive: 0x2a8fd0, emissiveIntensity: 0.3 }), 0, 0.33, 0);
    g.add(acqua, m(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 12), mat(0xffffff), 0, 0.6, 0));
    const zampillo = m(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.8 }), 0, 1.1, 0);
    g.add(zampillo);
    this.animazioni.push((dt, now) => { zampillo.scale.y = 1 + Math.sin(now * 5) * 0.25; zampillo.position.y = 1.1 + Math.sin(now * 5) * 0.05; });
    // cartello con le frecce verso le zone (si toccano per viaggiare): lo riempie main.js
    this.mappa = new THREE.Group(); this.mappa.position.set(-2.0, 0, 0.6); this.mappa.rotation.y = 0.55; zona.gruppo.add(this.mappa);
    this.mappa.add(m(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 8), mat(0xffffff), 0, 0.5, 0));
  }

  creaBosco() {
    const zona = this.creaZona(ZONE[0]);
    // alberi a circuito: tronco viola e chiome luminose con i "led"
    const tronco = mat(0x5b3fa8), chioma = new THREE.MeshStandardMaterial({ color: 0x9d7bff, emissive: 0x6a3cff, emissiveIntensity: 0.35, roughness: 0.5 });
    const led = new THREE.MeshBasicMaterial({ color: 0x7dffcf });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, r = 3.1 + (i % 2) * 1.1;
      const p = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
      if (p.clone().add(zona.centro).distanceTo(zona.stazione) < 2) continue;
      const h = 1.6 + (i % 3) * 0.5, g = new THREE.Group(); g.position.copy(p); zona.gruppo.add(g);
      g.add(m(new THREE.BoxGeometry(0.18, h, 0.18), tronco, 0, h / 2, 0));
      g.add(m(new THREE.OctahedronGeometry(0.7, 0), chioma, 0, h + 0.4, 0));
      for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), led); l.position.set(Math.sin(k * 2.4) * 0.55, h + 0.2 + (k % 3) * 0.25, Math.cos(k * 2.4) * 0.55); g.add(l); }
    }
    // lucciole
    const n = 70, geo = new THREE.BufferGeometry(), base = [];
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) base.push([(Math.random() - 0.5) * 8, 0.4 + Math.random() * 2.6, (Math.random() - 0.5) * 8, Math.random() * 6]);
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const gc = c.getContext('2d'), grad = gc.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,0.6)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    gc.fillStyle = grad; gc.fillRect(0, 0, 64, 64);
    this.matLucciole = new THREE.PointsMaterial({ color: 0xd8ff6a, size: 0.12, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const punti = new THREE.Points(geo, this.matLucciole);
    zona.gruppo.add(punti);
    this.animazioni.push((dt, now) => {
      base.forEach(([x, y, z, f], i) => { arr[i * 3] = x + Math.sin(now * 0.7 + f) * 0.4; arr[i * 3 + 1] = y + Math.sin(now * 1.3 + f * 2) * 0.2; arr[i * 3 + 2] = z + Math.cos(now * 0.6 + f) * 0.4; });
      geo.attributes.position.needsUpdate = true;
    });
    // note musicali che girano sopra il bosco
    this.noteVolanti(zona);
  }
  noteVolanti(zona) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.font = '100px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('♪', 64, 70);
    const tex = new THREE.CanvasTexture(c);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: ['#ff6b9d', '#7dffcf', '#ffd23f'][i % 3], transparent: true }));
      s.scale.setScalar(0.5); zona.gruppo.add(s);
      this.animazioni.push((dt, now) => { const a = now * 0.4 + i; s.position.set(Math.sin(a) * 2.6, 3 + Math.sin(now + i) * 0.5, Math.cos(a) * 2.6); });
    }
  }

  creaPrato() {
    const zona = this.creaZona(ZONE[1]);
    // fiori e staccionata
    const colori = [0xff6b9d, 0xffd23f, 0xffffff, 0xff9a3d];
    const gambo = mat(0x4f9e4f);
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 2.5;
      const p = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
      if (p.clone().add(zona.centro).distanceTo(zona.stazione) < 1.6) continue;
      const f = new THREE.Group(); f.position.copy(p); zona.gruppo.add(f);
      f.add(m(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 4), gambo, 0, 0.125, 0));
      f.add(m(new THREE.SphereGeometry(0.06, 8, 6), mat(colori[i % 4]), 0, 0.27, 0));
    }
    const legno = mat(0xe8c592);
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * 0.15 + (i / 15) * Math.PI * 1.1, r = 4.4;
      const p = new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-zona.versoPiazza.x, -zona.versoPiazza.z) - Math.PI * 0.7);
      zona.gruppo.add(m(new THREE.BoxGeometry(0.08, 0.6, 0.08), legno, p.x, 0.3, p.z));
    }
    // cuccia di Loona
    const cuccia = new THREE.Group(); cuccia.position.set(...zona.versoPiazza.clone().multiplyScalar(-2.6).toArray()); zona.gruppo.add(cuccia);
    cuccia.add(m(new THREE.BoxGeometry(1, 0.7, 0.9), mat(0xff9a3d), 0, 0.35, 0));
    const tetto = m(new THREE.ConeGeometry(0.85, 0.5, 4), mat(0xb34d1a), 0, 0.95, 0); tetto.rotation.y = Math.PI / 4; cuccia.add(tetto);
    cuccia.lookAt(zona.stazione);
    // farfalle
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Group(); zona.gruppo.add(f);
      const ali = new THREE.MeshBasicMaterial({ color: colori[i % 4], side: THREE.DoubleSide });
      const a1 = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), ali), a2 = a1.clone();
      a1.position.x = 0.08; a2.position.x = -0.08; f.add(a1, a2);
      this.animazioni.push((dt, now) => {
        const t = now * 0.5 + i * 0.9;
        f.position.set(Math.sin(t) * (2 + i * 0.2), 0.8 + Math.sin(t * 3) * 0.3 + (i % 3) * 0.3, Math.cos(t * 1.3) * (2 + i * 0.2));
        f.rotation.y = t; a1.rotation.y = Math.sin(now * 14 + i) * 0.9; a2.rotation.y = -a1.rotation.y;
      });
    }
  }

  creaOfficina() {
    const zona = this.creaZona(ZONE[2]);
    const metallo = mat(0x9fb4d6, { metalness: 0.5, roughness: 0.4 }), blu = mat(0x3d6dff, { metalness: 0.3, roughness: 0.4 });
    // banco da lavoro e attrezzi
    const banco = new THREE.Group(); banco.position.copy(zona.versoPiazza.clone().multiplyScalar(-2.8)); zona.gruppo.add(banco);
    banco.add(m(new THREE.BoxGeometry(1.8, 0.08, 0.7), metallo, 0, 0.8, 0));
    for (const [x, z] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) banco.add(m(new THREE.BoxGeometry(0.06, 0.8, 0.06), blu, x, 0.4, z));
    banco.lookAt(zona.stazione);
    // ingranaggi che girano e piattaforme che volano
    const ingranaggio = (r) => {
      const g = new THREE.Group();
      g.add(m(new THREE.CylinderGeometry(r, r, 0.12, 20), mat(0xffc94d, { metalness: 0.6, roughness: 0.3 })));
      for (let k = 0; k < 10; k++) { const d = m(new THREE.BoxGeometry(r * 0.3, 0.12, r * 0.3), mat(0xffc94d, { metalness: 0.6, roughness: 0.3 })); const a = (k / 10) * Math.PI * 2; d.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); d.rotation.y = -a; g.add(d); }
      g.rotation.x = Math.PI / 2; return g;
    };
    for (let i = 0; i < 3; i++) {
      const piatt = new THREE.Group(); zona.gruppo.add(piatt);
      const a = -0.9 + i * 0.9 + Math.atan2(-zona.versoPiazza.x, -zona.versoPiazza.z);
      piatt.position.set(Math.sin(a) * 3.6, 2.2 + i * 0.7, Math.cos(a) * 3.6);
      piatt.add(m(new THREE.CylinderGeometry(0.8, 0.5, 0.25, 6), blu));
      const ing = ingranaggio(0.45); ing.position.y = 0.75; piatt.add(ing);
      const y0 = piatt.position.y;
      this.animazioni.push((dt, now) => { piatt.position.y = y0 + Math.sin(now * 0.8 + i * 2) * 0.25; ing.rotation.y = now * (i % 2 ? 1 : -1); });
    }
    // droni che girano
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group(); zona.gruppo.add(d);
      d.add(m(new THREE.BoxGeometry(0.35, 0.1, 0.35), mat(0xffffff)));
      const eliche = [];
      for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) { const e = m(new THREE.BoxGeometry(0.22, 0.01, 0.03), mat(0x1d2433), x, 0.07, z); eliche.push(e); d.add(e); }
      d.add(m(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff5f5f, 0x5fff9a, 0x5fb0ff][i] }), 0, -0.07, 0.15));
      this.animazioni.push((dt, now) => {
        const t = now * (0.5 + i * 0.15) + i * 2;
        d.position.set(Math.sin(t) * (2.5 + i), 3.2 + i * 0.6 + Math.sin(now * 2 + i) * 0.15, Math.cos(t) * (2.5 + i));
        d.rotation.y = -t; eliche.forEach((e) => (e.rotation.y = now * 40));
      });
    }
  }

  creaFortezza() {
    const zona = this.creaZona(ZONE[3]);
    const pietra = mat(0x6b6f7d), scura = mat(0x41444f);
    const dietro = zona.versoPiazza.clone().multiplyScalar(-3.4), lato = zona.lato;
    const torri = new THREE.Group(); zona.gruppo.add(torri);
    for (const s of [-1, 1]) {
      const p = dietro.clone().addScaledVector(lato, s * 2.4);
      torri.add(m(new THREE.CylinderGeometry(0.7, 0.8, 3.4, 12), pietra, p.x, 1.7, p.z));
      torri.add(m(new THREE.ConeGeometry(0.95, 1.2, 12), scura, p.x, 4.0, p.z));
    }
    const muro = m(new THREE.BoxGeometry(4.6, 2.2, 0.5), pietra, dietro.x, 1.1, dietro.z);
    torri.add(muro);
    muro.rotation.y = Math.atan2(zona.versoPiazza.x, zona.versoPiazza.z);
    for (let k = -2; k <= 2; k++) { const c = m(new THREE.BoxGeometry(0.5, 0.4, 0.55), pietra); c.position.copy(dietro).addScaledVector(lato, k * 0.95); c.position.y = 2.4; c.rotation.y = muro.rotation.y; torri.add(c); }
    // bandiere: grigie con Tintan, colorate quando diventa amico
    this.bandiere = [];
    for (const s of [-1, 1]) {
      const p = dietro.clone().addScaledVector(lato, s * 2.4);
      torri.add(m(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), mat(0x333333), p.x, 5.1, p.z));
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: 0x2b2d35, side: THREE.DoubleSide }));
      b.position.set(p.x + 0.36, 5.45, p.z); torri.add(b); this.bandiere.push(b);
    }
    // la nuvola del temporale, con i lampi
    this.nuvolaScura = new THREE.Group(); this.nuvolaScura.position.set(0, 7, 0); zona.gruppo.add(this.nuvolaScura);
    const grigio = new THREE.MeshStandardMaterial({ color: 0x4a4e5c, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0 });
    this.matNuvolaScura = grigio;
    for (let i = 0; i < 9; i++) this.nuvolaScura.add(m(new THREE.SphereGeometry(1.2 + (i % 3) * 0.4, 12, 8), grigio, Math.sin(i * 1.9) * 2.6, Math.cos(i * 2.7) * 0.4, Math.cos(i * 1.3) * 2.0));
    let prossimo = 3;
    this.animazioni.push((dt, now) => {
      this.nuvolaScura.rotation.y = now * 0.05;
      if (this.fortezzaLibera) { this.lampo.intensity = 0; grigio.emissiveIntensity = 0; return; }
      prossimo -= dt;
      if (prossimo < 0) { prossimo = 2.5 + Math.random() * 4; this.lampoT = 0.25; }
      this.lampoT = Math.max(0, (this.lampoT || 0) - dt);
      const f = this.lampoT > 0 ? (Math.sin(this.lampoT * 60) > 0 ? 1 : 0.2) : 0;
      this.lampo.intensity = f * 40; grigio.emissiveIntensity = f * 0.6;
    });
  }
  liberaFortezza() {
    this.fortezzaLibera = true;
    const colori = [0xff5fa8, 0xffd23f];
    this.bandiere.forEach((b, i) => b.material.color.setHex(colori[i]));
    // la nuvola si allontana e si schiarisce
    let t = 0;
    const turno = (this.turnoNuvola = (this.turnoNuvola || 0) + 1);
    this.animazioni.push((dt) => {
      if (turno !== this.turnoNuvola) return true;
      t += dt; this.nuvolaScura.position.y = 7 + t * 3; this.matNuvolaScura.color.lerp(new THREE.Color(0xffffff), Math.min(1, dt));
      if (t > 5) { this.nuvolaScura.visible = false; return true; }
      return false;
    });
  }
  // per una nuova avventura: torna il temporale sulla fortezza
  chiudiFortezza() {
    this.fortezzaLibera = false;
    this.turnoNuvola = (this.turnoNuvola || 0) + 1;
    this.bandiere.forEach((b) => b.material.color.setHex(0x2b2d35));
    this.nuvolaScura.visible = true; this.nuvolaScura.position.y = 7;
    this.matNuvolaScura.color.setHex(0x4a4e5c);
  }

  creaSala() {
    const zona = this.creaZona(SALA, 4.2);
    zona.cartello.visible = false;
    zona.stazione = zona.centro.clone(); // nella sala si sta al centro e i ricordi sono tutto intorno
    const oro = mat(0xffd23f, { metalness: 0.5, roughness: 0.35 }), bianco = mat(0xffffff);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      zona.gruppo.add(m(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 10), bianco, Math.sin(a) * 4.4, 1.6, Math.cos(a) * 4.4));
    }
    const anello = m(new THREE.TorusGeometry(4.4, 0.16, 8, 48), oro, 0, 3.25, 0); anello.rotation.x = Math.PI / 2; zona.gruppo.add(anello);
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffe9a8, wireframe: true, transparent: true, opacity: 0.35 }));
    cupola.position.y = 3.2; zona.gruppo.add(cupola);
    // barriera finché non si recuperano tutte le scintille
    this.barriera = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 3.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    this.barriera.position.y = 1.6; zona.gruppo.add(this.barriera);
    this.cartelloSala = pannello({ titolo: '🔒 Sala dei ricordi', testo: 'Si apre quando avrete recuperato tutte le scintille', larghezza: 1.4, colore: SALA.colore, dim: 0.9 });
    this.cartelloSala.position.set(0, 2.3, 4.75); zona.gruppo.add(this.cartelloSala);
    // le scintille recuperate girano sopra la sala
    this.scintille = new THREE.Group(); this.scintille.position.y = 4.4; zona.gruppo.add(this.scintille);
    this.animazioni.push((dt, now) => { this.barriera.material.opacity = 0.18 + Math.sin(now * 2) * 0.05; this.scintille.rotation.y = now * 0.6; });
    this.ricordi = new THREE.Group(); zona.gruppo.add(this.ricordi);
  }
  apriSala(aperta) {
    this.barriera.visible = !aperta;
    this.cartelloSala.visible = !aperta;
  }
  mostraScintille(zoneFatte) {
    this.scintille.clear();
    ZONE.forEach((z, i) => {
      if (!zoneFatte.includes(z.id)) return;
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshStandardMaterial({ color: z.colore, emissive: z.colore, emissiveIntensity: 0.8 }));
      const a = (i / ZONE.length) * Math.PI * 2; s.position.set(Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4);
      this.scintille.add(s);
    });
  }

  // ---------- nuvole, mongolfiera, uccellini ----------
  creaCoseCheVolano() {
    // nuvole, mongolfiera e uccellini stanno in un gruppo: nella realtà mista si nascondono
    const isola = this.isola;
    this.volanti = new THREE.Group(); isola.add(this.volanti);
    this.isola = this.volanti;
    try { this._creaVolanti(); } finally { this.isola = isola; }
  }
  _creaVolanti() {
    const bianco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const n = new THREE.Group(); this.isola.add(n);
      for (let k = 0; k < 4; k++) { const b = m(new THREE.SphereGeometry(1 + (k % 2) * 0.5, 10, 8), bianco, k * 1.1 - 1.6, Math.sin(k) * 0.3, 0); b.castShadow = false; n.add(b); }
      const r = 14 + (i % 3) * 6, y = 11 + (i % 4) * 2, v = 0.02 + (i % 3) * 0.008;
      this.animazioni.push((dt, now) => { const a = now * v + i * 0.7; n.position.set(Math.sin(a) * r, y, Math.cos(a) * r); n.rotation.y = a; });
    }
    // mongolfiera
    const mongolfiera = new THREE.Group(); this.isola.add(mongolfiera);
    const pallone = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff5fa8 }));
    pallone.scale.y = 1.2; mongolfiera.add(pallone);
    mongolfiera.add(m(new THREE.BoxGeometry(0.6, 0.45, 0.6), mat(0xb98a5e), 0, -2.0, 0));
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.32, 16, 12, (k / 6) * Math.PI * 2, 0.25), new THREE.MeshStandardMaterial({ color: 0xffd23f })); s.scale.y = 1.2; mongolfiera.add(s); }
    this.animazioni.push((dt, now) => { const a = now * 0.03; mongolfiera.position.set(Math.sin(a) * 17, 9 + Math.sin(now * 0.3) * 0.8, Math.cos(a) * 17 - 6); });
    // uccellini
    const ala = new THREE.MeshBasicMaterial({ color: 0x1d2433, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const u = new THREE.Group(); this.isola.add(u);
      const a1 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.1), ala), a2 = a1.clone();
      a1.position.x = 0.17; a2.position.x = -0.17; u.add(a1, a2);
      this.animazioni.push((dt, now) => {
        const t = now * 0.25 + i;
        u.position.set(Math.sin(t) * (8 + i), 6 + (i % 3), Math.cos(t) * (8 + i) - 6);
        u.rotation.y = t + Math.PI / 2; a1.rotation.z = Math.sin(now * 8 + i) * 0.6; a2.rotation.z = -a1.rotation.z;
      });
    }
  }

  // ---------- il faro: indica dove andare ----------
  creaFaro() {
    this.faro = new THREE.Group(); this.isola.add(this.faro);
    const colonna = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    colonna.position.y = 8; this.faro.add(colonna);
    this.colonnaFaro = colonna;
    const freccia = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.6 }));
    freccia.rotation.x = Math.PI; this.faro.add(freccia);
    this.animazioni.push((dt, now) => { freccia.position.y = 2.9 + Math.sin(now * 3) * 0.2; freccia.rotation.y = now * 2; });
    this.faro.visible = false;
  }
  indica(idZona) {
    const z = this.zone[idZona];
    this.faro.visible = !!z;
    if (z) this.faro.position.copy(z.centro);
  }

  // ---------- a ogni fotogramma ----------
  update(dt, now, piedi) {
    for (let i = this.animazioni.length - 1; i >= 0; i--) if (this.animazioni[i](dt, now) === true) this.animazioni.splice(i, 1);
    // ambiente: si mescola quello della piazza con quello della zona più vicina
    let vicina = 'piazza', dmin = Infinity;
    for (const id of Object.keys(POSIZIONI)) {
      const [x, z] = POSIZIONI[id], d = Math.hypot(piedi.x - x, piedi.z - z);
      if (d < dmin) { dmin = d; vicina = id; }
    }
    const nome = vicina === 'fortezza' && this.fortezzaLibera ? 'fortezzaLibera' : vicina;
    const f = THREE.MathUtils.clamp((8 - dmin) / 4, 0, 1);
    const a = AMBIENTI.piazza, b = AMBIENTI[nome];
    const k = 1 - Math.exp(-dt * 2); // passaggio morbido
    this.colAlto.set(a.alto).lerp(new THREE.Color(b.alto), f);
    this.colBasso.set(a.basso).lerp(new THREE.Color(b.basso), f);
    this.cieloMat.uniforms.alto.value.lerp(this.colAlto, k);
    this.cieloMat.uniforms.basso.value.lerp(this.colBasso, k);
    if (this.scena.fog) this.scena.fog.color.copy(this.cieloMat.uniforms.basso.value);
    const luce = a.luce + (b.luce - a.luce) * f;
    this.emi.intensity += (luce - this.emi.intensity) * k;
    this.sole.intensity += (luce * 0.95 - this.sole.intensity) * k;
    this.zonaVicina = dmin < 5 ? vicina : null;
    // la luce del faro sparisce quando ci sei arrivato
    if (this.faro.visible) this.colonnaFaro.material.opacity = 0.25 * THREE.MathUtils.clamp((Math.hypot(piedi.x - this.faro.position.x, piedi.z - this.faro.position.z) - 3) / 5, 0, 1);
    // l'ombra del sole segue il giocatore
    this.sole.position.set(piedi.x + 4, 9, piedi.z + 3);
    this.sole.target.position.set(piedi.x, 0, piedi.z);
  }
}
export { guardaVerso };
