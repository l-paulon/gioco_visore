// ROBOT DEL LABORATORIO (Binot, Galaxine, Fred, Tintan): pagine html di robot-vr/lab, prese così come sono.
// Qui si legge la pagina, si prende la classe del robot e la si mette nella scena.
// Parlano con il fumetto e i versi di questa sezione (niente voce sintetica).
import * as THREE from 'three';
import { Fumetto } from '../motore/ui3d.js';
import { voce } from '../motore/suoni.js';
import { ROBOT_LABORATORIO, MODULI_PRONTI, AZIONI_PERMESSE } from '../config.js';

let contatore = 0, coda = Promise.resolve();
const cache = new Map();
function carica(id) {
  if (cache.has(id)) return cache.get(id);
  const modulo = MODULI_PRONTI && MODULI_PRONTI[id];
  const p = modulo ? caricaModulo(modulo) : caricaPagina(ROBOT_LABORATORIO[id].file);
  cache.set(id, p);
  return p;
}
function caricaModulo(modulo) {
  const lavoro = coda.then(async () => {
    const r = new Promise((res) => (globalThis.__registraRobot = (Classe) => res(Classe)));
    await import(new URL(modulo, document.baseURI).href);
    return r;
  });
  coda = lavoro.catch(() => {});
  return lavoro;
}
async function caricaPagina(file) {
  const url = new URL(file, document.baseURI).href;
  const risposta = await fetch(url);
  if (!risposta.ok) throw new Error('File non trovato: ' + file);
  const m = (await risposta.text()).match(/<script type="module">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Nel file ' + file + ' non trovo il robot');
  const gancio = '__robotVirtuale' + ++contatore;
  const codice = m[1]
    .replace(/from\s+['"]\.\/([^'"]+)['"]/g, (s, p) => `from '${new URL(p, url).href}'`)
    .replace(/^startLab\(/m, `globalThis.${gancio}(`);
  const r = new Promise((res) => (globalThis[gancio] = (Classe) => res(Classe)));
  const blob = URL.createObjectURL(new Blob([codice], { type: 'text/javascript' }));
  try { await import(blob); } finally { URL.revokeObjectURL(blob); }
  return r;
}

export class RobotLaboratorio {
  constructor(id, { scena, camera, altezza = 0.9 }) {
    this.id = id; this.info = ROBOT_LABORATORIO[id];
    this.gruppo = new THREE.Group();
    this.scalatore = new THREE.Group(); this.gruppo.add(this.scalatore);
    this.fumetto = new Fumetto(this.gruppo, altezza + 0.3, this.info.colore);
    this.altezza = altezza;
    this.pronto = carica(id).then((Classe) => {
      const base = new THREE.Group();
      this.scalatore.add(base);
      this.robot = new Classe(base, { scene: scena, viewerPosition: (o = new THREE.Vector3()) => camera.getWorldPosition(o) });
      // il robot del laboratorio parla con il SUO fumetto e la voce del browser: qui usiamo i nostri
      this.robot.say = (testo, s) => this.dici(testo, s);
      if (this.robot.bubble && this.robot.bubble.sprite) this.robot.bubble.sprite.visible = false;
      const permesse = AZIONI_PERMESSE[id];
      this.azioni = (this.robot.actions || []).map((a) => a[0]).filter((a) => !permesse || permesse.includes(a));
      base.updateWorldMatrix(true, true);
      const box = new THREE.Box3();
      base.traverseVisible((o) => { if (o.isMesh && !o.isSprite) box.expandByObject(o); });
      const h = Math.max(0.05, box.max.y - box.min.y), s = altezza / h;
      this.scalatore.scale.setScalar(s); this.scalatore.position.y = -box.min.y * s;
      this.gruppo.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    }).catch((e) => { console.warn(e); this.dici('Non riesco a caricare ' + this.info.nome); });
  }
  dici(testo, secondi) {
    const s = secondi ?? Math.max(2.5, testo.length * 0.065);
    this.fumetto.dici(testo, s);
    voce(this.id, testo);
    if (this.alParlare) this.alParlare(this.info.nome, testo);
  }
  // azione del robot (es. 'vola', 'amico'): il testo che dice lo si può cambiare con "frase"
  fai(azione, frase) {
    if (!this.robot || !this.azioni.includes(azione)) return;
    const say = this.robot.say;
    if (frase !== undefined) this.robot.say = () => {};
    this.robot.do(azione);
    this.robot.say = say;
    if (frase) this.dici(frase);
  }
  guarda(punto) {
    const p = this.gruppo.parent ? this.gruppo.parent.worldToLocal(punto.clone()) : punto;
    this.gruppo.rotation.y = Math.atan2(p.x - this.gruppo.position.x, p.z - this.gruppo.position.z);
  }
  update(dt, now) {
    if (this.robot) {
      this.robot.update(dt, now);
      if (this.robot.bubble && this.robot.bubble.sprite) this.robot.bubble.sprite.visible = false;
    }
    this.fumetto.update(dt);
  }
}
