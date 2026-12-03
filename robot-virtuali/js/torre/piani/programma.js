// GRIGLIA SUL PAVIMENTO e CONSOLE DELLE CARTE: per programmare un robot a grandezza di stanza
// (piano di Loona: arrivare alla cuccia; piano di Tintan: trovare il bug).
import * as THREE from 'three';
import { esegui } from '../../motore/griglia.js';
import { animate, pannello, pulsante, COLORI, v3, mat } from './comune.js';

export const SIMBOLI = { F: '⬆', L: '↶', R: '↷', REP2: '🔁2', REP3: '🔁3', END: '⏹' };
export const ETICHETTE = { F: '⬆ Avanti', L: '↶ Sinistra', R: '↷ Destra', REP2: '🔁 Ripeti 2', REP3: '🔁 Ripeti 3', END: '⏹ Fine ripeti' };
export const COLORI_CARTE = { F: '#2fbf71', L: '#3d8bff', R: '#ff7a3d', REP2: '#8b5cf6', REP3: '#8b5cf6', END: '#5a5f6e' };
const ROT = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]; // N E S W → rotazione del robot (che guarda verso +z)

export class GrigliaPavimento {
  constructor(genitore, { cella = 0.55, centro = v3(0, 0, -3.8), colore = 0xffffff, colore2 = 0xe8e2d4, muro = null } = {}) {
    this.g = new THREE.Group(); this.g.position.copy(centro); genitore.add(this.g);
    Object.assign(this, { cella, colore, colore2, muro });
  }
  pos(x, z) { return v3((x - (this.liv.W - 1) / 2) * this.cella, 0, (z - (this.liv.H - 1) / 2) * this.cella); }
  mostra(liv, attore, arrivo) {
    this.liv = liv; this.g.clear();
    const c1 = mat(this.colore, { roughness: 0.9 }), c2 = mat(this.colore2, { roughness: 0.9 });
    for (let z = 0; z < liv.H; z++) for (let x = 0; x < liv.W; x++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(this.cella * 0.95, 0.03, this.cella * 0.95), (x + z) % 2 ? c2 : c1);
      t.position.copy(this.pos(x, z)); t.position.y = 0.015; t.receiveShadow = true; this.g.add(t);
    }
    for (const [x, z] of liv.muri) {
      const m = this.muro ? this.muro() : new THREE.Mesh(new THREE.BoxGeometry(this.cella * 0.8, this.cella * 0.8, this.cella * 0.8), mat(0xb98a5e));
      m.position.copy(this.pos(x, z)); if (!this.muro) m.position.y = this.cella * 0.4; m.castShadow = true; this.g.add(m);
    }
    const segno = new THREE.Mesh(new THREE.RingGeometry(this.cella * 0.3, this.cella * 0.4, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    segno.rotation.x = -Math.PI / 2; segno.position.copy(this.pos(liv.partenza.x, liv.partenza.z)); segno.position.y = 0.035; this.g.add(segno);
    if (arrivo) { arrivo.position.copy(this.pos(liv.arrivo.x, liv.arrivo.z)); this.g.add(arrivo); }
    this.attore = attore;
    if (attore) {
      this.g.add(attore.gruppo); this.rimetti();
      // freccia luminosa sopra il robot: gira con lui e mostra dove andrà con "⬆ Avanti"
      if (!attore.gruppo.userData.frecciaDir) {
        // freccia fatta di due pezzi semplici (asta + punta), distesa sul pavimento verso +z (il "davanti")
        const c = this.cella, verde = new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.9 });
        // sta SOPRA il robot (a terra restava nascosta dietro di lui): si vede da qualunque punto
        const alto = new THREE.Box3().setFromObject(attore.gruppo).max.y - attore.gruppo.position.y - this.g.position.y;
        const m = new THREE.Group(); m.position.y = Math.max(0.2, alto) + 0.1; m.userData.ignora = true;
        const asta = new THREE.Mesh(new THREE.BoxGeometry(c * 0.18, 0.02, c * 0.4), verde); asta.position.z = c * 0.15; m.add(asta);
        const punta = new THREE.Mesh(new THREE.ConeGeometry(c * 0.32, c * 0.32, 3), verde); punta.rotation.x = Math.PI / 2; punta.scale.z = 0.08; punta.position.z = c * 0.45; m.add(punta);
        const griglia = this.g;
        asta.onBeforeRender = () => (verde.opacity = attore.gruppo.parent === griglia ? 0.9 : 0); // solo mentre è sulla griglia
        attore.gruppo.add(m); attore.gruppo.userData.frecciaDir = m;
      }
      attore.gruppo.userData.frecciaDir.visible = true;
    }
  }
  rimetti() {
    const { x, z, dir } = this.liv.partenza;
    this.attore.gruppo.position.copy(this.pos(x, z)); this.attore.gruppo.position.y = 0.03;
    this.attore.gruppo.rotation.set(0, ROT[dir], 0);
  }
  async anima(passi, esito) {
    const a = this.attore, r = a.robot;
    for (let i = 1; i < passi.length; i++) {
      const p0 = passi[i - 1], p1 = passi[i];
      const da = this.pos(p0.x, p0.z), aa = this.pos(p1.x, p1.z); da.y = aa.y = 0.03;
      const r0 = a.gruppo.rotation.y; let dr = ROT[p1.dir] - r0;
      while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI;
      const muove = da.distanceToSquared(aa) > 1e-6;
      if (r) r.moving = muove;
      await animate(muove ? 0.5 : 0.35, (t) => { a.gruppo.position.lerpVectors(da, aa, t); a.gruppo.rotation.y = r0 + dr * t; });
      if (r) r.moving = false;
    }
    if (esito !== 'ok') {
      const g = a.gruppo; await animate(0.5, (t) => (g.rotation.z = Math.sin(t * Math.PI * 6) * 0.2 * (1 - t))); g.rotation.z = 0;
    }
  }
  esegui(programma) { return esegui(this.liv, programma); }
  // anteprima del percorso (modulo "Fiuto di Loona"): pallini dove andrà il robot, rossi dove sbatterà
  anteprima(programma) {
    if (this.scia) this.g.remove(this.scia);
    this.scia = new THREE.Group(); this.g.add(this.scia);
    if (!programma || !programma.length) return;
    const { esito, passi } = esegui(this.liv, programma);
    passi.forEach((p, i) => {
      if (!i) return;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: i === passi.length - 1 && esito !== 'ok' ? 0xff3045 : 0xffb347, transparent: true, opacity: 0.85 }));
      m.position.copy(this.pos(p.x, p.z)); m.position.y = 0.08; this.scia.add(m);
    });
  }
}

// console inclinata davanti a chi gioca (all'altezza della vita): programma, carte, comandi
export class Console {
  constructor(genitore, colore, z = -0.62) {
    this.g = new THREE.Group(); this.g.position.set(0, 0.72, z); this.g.rotation.x = -0.85; genitore.add(this.g);
    this.colore = colore;
    const piano = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.62, 0.04), mat(0x2b3045, { roughness: 0.5 }));
    piano.position.z = -0.025; this.g.add(piano);
    this.contenuto = new THREE.Group(); this.g.add(this.contenuto);
    const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), mat(0x2b3045));
    gamba.position.set(0, 0.36, z - 0.13); genitore.add(gamba); this.gamba = gamba;
  }
  set visible(v) { this.g.visible = v; this.gamba.visible = v; }
  // { titolo, programma, max, palette, clicCarta, azioni: [[testo, fn, colore]], evidenzia }
  mostra({ titolo, programma, max = programma.length, palette = null, clicCarta = null, azioni = [], evidenzia = -1 }) {
    const c = this.contenuto; c.clear();
    const t = pannello({ testo: titolo, larghezza: 1.35, colore: 'rgba(0,0,0,0)', sfondo: 'rgba(0,0,0,0)', inchiostro: '#ffffff', dim: 0.8 });
    t.position.set(0, 0.235, 0.005); c.add(t);
    // le carte del programma
    const vista = [...programma]; while (vista.length < max) vista.push('·');
    const w = Math.min(0.1, 1.3 / vista.length);
    vista.forEach((k, i) => {
      const b = pulsante(SIMBOLI[k] || '·', clicCarta ? () => clicCarta(i) : null, { larghezza: w * 0.92, colore: i === evidenzia ? '#ff3045' : COLORI_CARTE[k] || '#596079', W: 200, dim: 1.6 });
      b.geometry.dispose(); b.geometry = new THREE.PlaneGeometry(w * 0.92, w * 0.92);
      if (!clicCarta) b.userData.clic = undefined;
      b.position.set((i - (vista.length - 1) / 2) * w, 0.1, 0.01); c.add(b);
    });
    if (palette) palette.forEach((k, i) => {
      const b = pulsante(ETICHETTE[k], () => this.alCarta && this.alCarta(k), { larghezza: 0.21, colore: COLORI_CARTE[k], dim: 1.0 });
      b.position.set((i - (palette.length - 1) / 2) * 0.225, -0.04, 0.01); c.add(b);
    });
    azioni.forEach(([testo, fn, col], i) => {
      const b = pulsante(testo, fn, { larghezza: 0.3, colore: col || COLORI.verde, dim: 1.0 });
      b.position.set((i - (azioni.length - 1) / 2) * 0.32, palette ? -0.19 : -0.08, 0.01); c.add(b);
    });
  }
}
