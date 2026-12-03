// IL TAVOLO A GRIGLIA: genera percorsi sempre nuovi (e controlla che si possano risolvere),
// esegue i programmi a carte e mostra tutto in 3D. Lo usano le missioni "Carte" e "Trova l'errore".
import * as THREE from 'three';
import { caso, scegli, mescola, giaRecente, ricordaRecente } from './casuale.js';

export const DIR = { N: 0, E: 1, S: 2, W: 3 };
const VET = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const NOMI_CARTE = { F: '⬆ Avanti', L: '↶ Sinistra', R: '↷ Destra', REP2: '🔁 Ripeti 2', REP3: '🔁 Ripeti 3', END: '⏹ Fine' };

// trasforma le carte in una lista di mosse semplici (espande i "Ripeti")
export function compila(carte) {
  let i = 0;
  const blocco = (dentro) => {
    const out = [];
    while (i < carte.length) {
      const c = carte[i++];
      if (c === 'END') { if (dentro) return out; continue; }
      if (c.startsWith('REP')) { const n = +c.slice(3), b = blocco(true); for (let k = 0; k < n; k++) out.push(...b); }
      else out.push(c);
    }
    return out;
  };
  return blocco(false);
}

// esegue il programma: restituisce i passi e com'è andata ('ok', 'muro', 'fuori', 'corto')
export function esegui(liv, carte) {
  const muri = new Set(liv.muri.map(([x, z]) => x + ',' + z));
  let { x, z, dir } = liv.partenza;
  const passi = [{ x, z, dir }];
  for (const c of compila(carte)) {
    if (c === 'F') {
      const nx = x + VET[dir][0], nz = z + VET[dir][1];
      if (nx < 0 || nz < 0 || nx >= liv.W || nz >= liv.H) return { esito: 'fuori', passi };
      if (muri.has(nx + ',' + nz)) return { esito: 'muro', passi };
      x = nx; z = nz;
    } else if (c === 'L') dir = (dir + 3) % 4;
    else if (c === 'R') dir = (dir + 1) % 4;
    passi.push({ x, z, dir });
  }
  return { esito: x === liv.arrivo.x && z === liv.arrivo.z ? 'ok' : 'corto', passi };
}

// percorso più breve con le carte indicate (ricerca in ampiezza)
export function risolvi(liv, carte = ['F', 'L', 'R']) {
  const muri = new Set(liv.muri.map(([x, z]) => x + ',' + z));
  const k = (s) => s.x + ',' + s.z + ',' + s.dir;
  const inizio = { ...liv.partenza }, prec = new Map([[k(inizio), null]]), coda = [inizio];
  while (coda.length) {
    const s = coda.shift();
    if (s.x === liv.arrivo.x && s.z === liv.arrivo.z) {
      const prog = []; let q = k(s);
      while (prec.get(q)) { const [p, c] = prec.get(q); prog.push(c); q = p; }
      return prog.reverse();
    }
    for (const c of carte) {
      let n;
      if (c === 'F') {
        const nx = s.x + VET[s.dir][0], nz = s.z + VET[s.dir][1];
        if (nx < 0 || nz < 0 || nx >= liv.W || nz >= liv.H || muri.has(nx + ',' + nz)) continue;
        n = { x: nx, z: nz, dir: s.dir };
      } else n = { x: s.x, z: s.z, dir: (s.dir + (c === 'R' ? 1 : 3)) % 4 };
      if (!prec.has(k(n))) { prec.set(k(n), [k(s), c]); coda.push(n); }
    }
  }
  return null;
}

// LIVELLO NUOVO: livello 1-2 solo curve, dal 3 servono i "Ripeti". Non ripete un livello già visto di recente.
export function generaLivello(difficolta = 1, chiaveRecenti = 'griglia') {
  for (let tentativo = 0; tentativo < 400; tentativo++) {
    const liv = difficolta >= 3 ? generaConRipeti(difficolta) : generaConCurve(difficolta);
    if (!liv) continue;
    const firma = JSON.stringify([liv.W, liv.partenza, liv.arrivo, liv.muri]);
    if (giaRecente(chiaveRecenti, firma)) continue;
    ricordaRecente(chiaveRecenti, firma, 30);
    return liv;
  }
  return generaConCurve(1);
}

function generaConCurve(d) {
  const W = d === 1 ? 4 : 5, H = W;
  const partenza = { x: caso(W), z: H - 1, dir: DIR.N };
  const arrivo = { x: caso(W), z: caso(H - 2) };
  if (arrivo.x === partenza.x) return null;
  const muri = [];
  const nMuri = d === 1 ? 2 + caso(2) : 4 + caso(3);
  while (muri.length < nMuri) {
    const m = [caso(W), caso(H)];
    if ((m[0] === partenza.x && m[1] === partenza.z) || (m[0] === arrivo.x && m[1] === arrivo.z)) continue;
    if (!muri.some(([a, b]) => a === m[0] && b === m[1])) muri.push(m);
  }
  const liv = { W, H, partenza, arrivo, muri };
  const sol = risolvi(liv);
  if (!sol || !sol.includes('L') || !sol.includes('R')) return null;
  if (sol.length < (d === 1 ? 4 : 6) || sol.length > (d === 1 ? 8 : 11)) return null;
  liv.carte = ['F', 'L', 'R'];
  liv.soluzione = sol;
  liv.max = sol.length + 2;
  return liv;
}

function generaConRipeti(d) {
  const W = 6, H = 6;
  const schema = scegli([['F', 'R', 'F', 'L'], ['F', 'L', 'F', 'R'], ['F', 'F', 'R', 'F', 'F', 'L'], ['F', 'F', 'L', 'F', 'F', 'R']]);
  const volte = schema.length === 4 ? (d >= 4 ? 3 : 2 + caso(2)) : 2;
  const coda = scegli([['F'], ['F', 'F'], []]);
  const prog = [`REP${volte}`, ...schema, 'END', ...coda];
  // partenza in basso: si sceglie la colonna perché il percorso resti dentro la griglia
  for (let x0 = 0; x0 < W; x0++) {
    const partenza = { x: x0, z: H - 1, dir: DIR.N };
    const prova = esegui({ W, H, partenza, arrivo: { x: -1, z: -1 }, muri: [] }, prog);
    if (prova.esito === 'fuori' || prova.esito === 'muro') continue;
    const fine = prova.passi[prova.passi.length - 1];
    const strada = new Set(prova.passi.map((p) => p.x + ',' + p.z));
    const arrivo = { x: fine.x, z: fine.z };
    const muri = [];
    for (const [x, z] of mescola([...Array(W * H).keys()].map((i) => [i % W, Math.floor(i / W)]))) {
      if (muri.length >= 6 + d) break;
      if (!strada.has(x + ',' + z)) muri.push([x, z]);
    }
    const liv = { W, H, partenza, arrivo, muri, carte: ['F', 'L', 'R', 'REP2', 'REP3', 'END'] };
    if (esegui(liv, prog).esito !== 'ok') continue;
    const senza = risolvi(liv);
    liv.max = prog.length + 1;
    if (!senza || senza.length <= liv.max) continue; // deve convenire usare "Ripeti"
    liv.soluzione = prog;
    if (Math.random() < 0.5) return liv;
  }
  return null;
}

// ---------- il tavolo in 3D ----------
const CELLA = 0.12;
export class Tavolo {
  constructor({ colore = 0x2fbf71, oggettoArrivo = 'stella' } = {}) {
    this.gruppo = new THREE.Group();
    this.colore = colore; this.tipoArrivo = oggettoArrivo;
    // gambe e piano del tavolo, alto 75 cm
    const legno = new THREE.MeshStandardMaterial({ color: 0xb98a5e, roughness: 0.8 });
    this.piano = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.95), legno);
    this.piano.position.y = 0.725; this.piano.receiveShadow = true; this.gruppo.add(this.piano);
    for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), legno);
      g.position.set(x, 0.36, z); this.gruppo.add(g);
    }
    this.scacchiera = new THREE.Group(); this.scacchiera.position.y = 0.752; this.gruppo.add(this.scacchiera);
    this.robot = null;
  }
  mostra(liv, robot) {
    this.liv = liv;
    this.scacchiera.clear();
    const ox = -((liv.W - 1) * CELLA) / 2, oz = -((liv.H - 1) * CELLA) / 2;
    this.pos = (x, z) => new THREE.Vector3(ox + x * CELLA, 0, oz + z * CELLA);
    const chiaro = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, roughness: 0.9 }), scuro = new THREE.MeshStandardMaterial({ color: 0xdde8d0, roughness: 0.9 });
    for (let z = 0; z < liv.H; z++) for (let x = 0; x < liv.W; x++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(CELLA * 0.96, 0.01, CELLA * 0.96), (x + z) % 2 ? scuro : chiaro);
      c.position.copy(this.pos(x, z)); c.receiveShadow = true; this.scacchiera.add(c);
    }
    const matMuro = new THREE.MeshStandardMaterial({ color: 0x6b3fa0, emissive: 0x6b3fa0, emissiveIntensity: 0.2 });
    for (const [x, z] of liv.muri) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(CELLA * 0.9, 0.07, CELLA * 0.9), matMuro);
      m.position.copy(this.pos(x, z)); m.position.y = 0.035; m.castShadow = true; this.scacchiera.add(m);
    }
    this.arrivo = this.creaArrivo();
    this.arrivo.position.copy(this.pos(liv.arrivo.x, liv.arrivo.z)); this.scacchiera.add(this.arrivo);
    // segno della partenza
    const seg = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.05, 24), new THREE.MeshBasicMaterial({ color: this.colore }));
    seg.rotation.x = -Math.PI / 2; seg.position.copy(this.pos(liv.partenza.x, liv.partenza.z)); seg.position.y = 0.012; this.scacchiera.add(seg);
    this.robot = robot;
    if (robot) { this.scacchiera.add(robot.group); this.rimetti(); }
  }
  creaArrivo() {
    const g = new THREE.Group();
    let m;
    if (this.tipoArrivo === 'osso') {
      const mat = new THREE.MeshStandardMaterial({ color: 0xfff6e0 });
      m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), mat); m.rotation.z = Math.PI / 2; g.add(m);
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat); b.position.set(s * 0.035, 0, t * 0.01); g.add(b); }
      g.position.y = 0.02;
    } else {
      m = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.5 }));
      m.position.y = 0.05; g.add(m);
    }
    g.userData.gira = m;
    return g;
  }
  rimetti() {
    const { x, z, dir } = this.liv.partenza;
    this.robot.group.position.copy(this.pos(x, z));
    this.robot.group.rotation.y = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][dir];
  }
  // fa muovere il robot lungo i passi; finisce con un saltello (ok) o uno scossone (errore)
  async anima(passi, esito, attesa) {
    for (let i = 1; i < passi.length; i++) {
      const a = passi[i - 1], b = passi[i];
      const da = this.pos(a.x, a.z), a2 = this.pos(b.x, b.z);
      const r0 = this.robot.group.rotation.y, r1 = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][b.dir];
      let dr = r1 - r0; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
      await attesa(0.35, (p) => { this.robot.group.position.lerpVectors(da, a2, p); this.robot.group.rotation.y = r0 + dr * p; });
    }
    if (esito === 'ok') await attesa(0.6, (p) => (this.robot.group.position.y = Math.sin(p * Math.PI) * 0.06));
    else await attesa(0.5, (p) => (this.robot.group.rotation.z = Math.sin(p * Math.PI * 6) * 0.25 * (1 - p)));
    this.robot.group.rotation.z = 0; this.robot.group.position.y = 0;
  }
  update(dt, now) {
    if (this.arrivo) { this.arrivo.userData.gira.rotation.y = now * 1.5; }
    if (this.robot && this.robot.update) this.robot.update(dt, now);
  }
}
