// PANNELLI E PULSANTI 3D: si leggono e si toccano sia nel visore sia sul PC.
// Un oggetto con userData.clic = funzione diventa cliccabile (input.js lo trova con il raggio).
import * as THREE from 'three';
import { canvasTex, roundRect, FONT } from '../esterni.js';

export const COLORI = { viola: '#8b5cf6', arancio: '#ff7a3d', verde: '#2fbf71', blu: '#3d8bff', rosa: '#ff5fa8', giallo: '#f5b800', grigio: '#5a5f6e', scuro: '#1d2433' };

// testo che va a capo da solo
function aCapo(g, testo, largh) {
  const righe = [];
  for (const par of String(testo).split('\n')) {
    let riga = '';
    for (const parola of par.split(' ')) {
      const prova = riga ? riga + ' ' + parola : parola;
      if (g.measureText(prova).width > largh && riga) { righe.push(riga); riga = parola; } else riga = prova;
    }
    righe.push(riga);
  }
  return righe;
}

// Pannello con titolo e testo. larghezza in metri; l'altezza si adatta al testo.
export function pannello({ titolo = '', testo = '', larghezza = 1, colore = COLORI.viola, sfondo = '#ffffff', inchiostro = '#1d2433', dim = 1, emoji = '' } = {}) {
  const W = 1024, pad = 56;
  const misura = canvasTex(8, 8).g; // solo per misurare
  misura.font = `600 ${Math.round(46 * dim)}px ${FONT}`;
  const righe = testo ? aCapo(misura, testo, W - pad * 2) : [];
  const hTitolo = titolo ? Math.round(84 * dim) : 0, hRiga = Math.round(58 * dim), hEmoji = emoji ? 150 : 0;
  const H = Math.max(160, pad * 2 + hEmoji + hTitolo + righe.length * hRiga + (titolo && righe.length ? 16 : 0));
  const { g, tex } = canvasTex(W, H);
  g.fillStyle = sfondo; roundRect(g, 6, 6, W - 12, H - 12, 56); g.fill();
  g.lineWidth = 12; g.strokeStyle = colore; roundRect(g, 6, 6, W - 12, H - 12, 56); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = inchiostro;
  let y = pad;
  if (emoji) { g.font = `120px ${FONT}`; g.fillText(emoji, W / 2, y); y += hEmoji; }
  if (titolo) { g.font = `800 ${Math.round(72 * dim)}px ${FONT}`; g.fillStyle = colore === '#ffffff' ? inchiostro : colore; g.fillText(titolo, W / 2, y); y += hTitolo + 16; g.fillStyle = inchiostro; }
  g.font = `600 ${Math.round(46 * dim)}px ${FONT}`;
  righe.forEach((r, i) => g.fillText(r, W / 2, y + i * hRiga));
  tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, (larghezza * H) / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  m.userData.altezza = (larghezza * H) / W;
  return m;
}

// Pulsante: un pannello piccolo, cliccabile, che si illumina quando ci passi sopra
export function pulsante(testo, clic, { larghezza = 0.42, colore = COLORI.viola, chiaro = false, dim = 1.25, W = 512 } = {}) {
  const H = 160;
  const { g, tex } = canvasTex(W, H);
  const disegna = (acceso) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = acceso ? '#ffffff' : (chiaro ? '#ffffff' : colore); roundRect(g, 6, 6, W - 12, H - 12, 70); g.fill();
    g.lineWidth = 10; g.strokeStyle = colore; roundRect(g, 6, 6, W - 12, H - 12, 70); g.stroke();
    g.fillStyle = acceso || chiaro ? colore : '#ffffff';
    let px = Math.round(52 * dim);
    g.font = `800 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    while (px > 18 && g.measureText(testo).width > W - 50) { px -= 2; g.font = `800 ${px}px ${FONT}`; } // il testo lungo si rimpicciolisce
    g.fillText(testo, W / 2, H / 2 + 4);
    tex.needsUpdate = true;
  };
  disegna(false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, (larghezza * H) / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  m.userData.clic = clic;
  m.userData.sopra = (s) => { if (!m.userData.disattivo) disegna(s); };
  m.userData.ridisegna = (t, c) => { testo = t; if (c) colore = c; disegna(false); };
  m.userData.attivo = (si) => { m.userData.disattivo = !si; m.material.opacity = si ? 1 : 0.4; };
  return m;
}

// Scritta che fluttua e svanisce (punti, "Bravo!", "Riprova")
export function scrittaVolante(scena, testo, pos, colore = COLORI.verde) {
  const p = pannello({ titolo: testo, larghezza: 0.5, colore, dim: 1.2 });
  p.position.copy(pos);
  scena.add(p);
  let t = 0;
  p.userData.anima = (dt) => {
    t += dt; p.position.y += dt * 0.35; p.material.opacity = Math.max(0, 1 - t / 1.4);
    if (t > 1.4) { p.parent && p.parent.remove(p); return true; }
    return false;
  };
  return p;
}

// Guarda sempre verso chi gioca, ruotando solo intorno all'asse verticale
const v = new THREE.Vector3();
export function guardaVerso(obj, punto) {
  obj.getWorldPosition(v);
  obj.rotation.y = Math.atan2(punto.x - v.x, punto.z - v.z);
}

// Un'icona quadrata con un'emoji (lucchetti, distintivi...)
export function icona(emoji, lato = 0.15, sfondo = '#ffffff', bordo = COLORI.giallo) {
  const { g, tex } = canvasTex(256, 256);
  g.fillStyle = sfondo; roundRect(g, 8, 8, 240, 240, 48); g.fill();
  g.lineWidth = 12; g.strokeStyle = bordo; roundRect(g, 8, 8, 240, 240, 48); g.stroke();
  g.font = `170px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 128, 140);
  tex.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(lato, lato), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
}

// FUMETTO sopra la testa di un personaggio: un'immagine che guarda sempre chi gioca.
export class Fumetto {
  constructor(genitore, altezza, colore = COLORI.viola, scala = 1) {
    this.c = document.createElement('canvas'); this.c.width = 640; this.c.height = 300;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, depthTest: false }));
    this.sprite.renderOrder = 10;
    this.sprite.userData.ignora = true;
    this.sprite.position.y = altezza;
    this.base = 0.62 * scala;
    this.sprite.scale.set(this.base, this.base * 300 / 640, 1);
    this.sprite.visible = false;
    this.colore = colore; this.t = 0;
    genitore.add(this.sprite);
  }
  dici(testo, secondi = 3.5) {
    const g = this.c.getContext('2d'), W = 640;
    g.clearRect(0, 0, W, 300);
    g.font = `700 46px ${FONT}`;
    const righe = aCapo(g, testo, W - 80).slice(0, 4);
    const h = Math.min(250, 40 + righe.length * 52);
    g.fillStyle = '#ffffff'; g.strokeStyle = this.colore; g.lineWidth = 8;
    roundRect(g, 8, 8, W - 16, h, 36); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 24, h + 4); g.lineTo(W / 2, h + 40); g.lineTo(W / 2 + 24, h + 4); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 26, h + 8); g.lineTo(W / 2, h + 42); g.lineTo(W / 2 + 26, h + 8); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(W / 2 - 22, h - 2, 44, 10);
    g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const y0 = 8 + (h - righe.length * 52) / 2 + 28;
    righe.forEach((r, i) => g.fillText(r, W / 2, y0 + i * 52));
    this.tex.needsUpdate = true;
    this.sprite.visible = true; this.t = secondi;
  }
  update(dt) {
    if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.sprite.visible = false; }
  }
}
