// PEZZI COMUNI ai piani della torre.
import * as THREE from 'three';
import { animate, wait } from '../../esterni.js';
import { pannello, pulsante, COLORI } from '../../motore/ui3d.js';

export { animate, wait, pannello, pulsante, COLORI };
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

// piedistallo dove il robot guarito sta alla sua grandezza vera (all'altezza di un tavolo)
export function piedistallo(colore, h = 0.85) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, h, 32), mat(0xffffff));
  base.position.y = h / 2; base.castShadow = true; base.receiveShadow = true;
  const anello = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 8, 40), new THREE.MeshBasicMaterial({ color: colore }));
  anello.rotation.x = Math.PI / 2; anello.position.y = h + 0.005;
  g.add(base, anello); g.userData.altezza = h;
  return g;
}

// la scintilla recuperata: gira e luccica
export function scintilla(colore) {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshStandardMaterial({ color: colore, emissive: colore, emissiveIntensity: 0.9 }));
  m.userData.anima = (dt, now) => { m.rotation.y = now * 1.6; m.position.y = m.userData.y0 + Math.sin(now * 2) * 0.05; };
  return m;
}

// onde che partono dal robot in tilt (come un disturbo)
export class Onde {
  constructor(genitore, colore = 0xff3045) {
    this.g = new THREE.Group(); genitore.add(this.g); this.colore = colore; this.lista = [];
  }
  emetti(pos, raggio = 2.5) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: this.colore, transparent: true, opacity: 0.8, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.position.copy(pos); this.g.add(m);
    this.lista.push({ m, t: 0, raggio });
  }
  update(dt) {
    for (let i = this.lista.length - 1; i >= 0; i--) {
      const o = this.lista[i]; o.t += dt;
      const s = 1 + (o.t / 1.2) * (o.raggio / 0.3);
      o.m.scale.setScalar(s); o.m.material.opacity = Math.max(0, 0.8 * (1 - o.t / 1.2));
      if (o.t > 1.2) { this.g.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); this.lista.splice(i, 1); }
    }
  }
}

// piccolo stato a fasi, con aiuti diversi per ogni fase
export class Fasi {
  constructor() { this.fase = 'arrivo'; this.nAiuto = 0; }
  vai(f) { this.fase = f; this.nAiuto = 0; }
  aiuto(lista) { const t = lista[Math.min(this.nAiuto, lista.length - 1)]; this.nAiuto++; return t; }
}

// tocco con le mani nel visore: true se una mano è vicina all'oggetto
const tmp = new THREE.Vector3();
export function toccatoConMano(oggetto, mani, raggio = 0.18) {
  if (!mani.length || !oggetto.visible) return false;
  oggetto.getWorldPosition(tmp);
  return mani.some((m) => m.distanceTo(tmp) < raggio);
}
