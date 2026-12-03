// PEZZI COMUNI dei minigiochi: robottini per il tavolo, attese, coriandoli.
import * as THREE from 'three';
import { Emo } from '../../../robot-vr/js/robots/emo.js';
import { Loona } from '../../../robot-vr/js/robots/loona.js';
import { Aibi } from '../../../robot-vr/js/robots/aibi.js';
import { animate, wait } from '../../../robot-vr/js/util/tween.js';
import { confetti } from '../../../robot-vr/js/effects.js';
export { sfx, music } from '../../../robot-vr/js/audio.js';
export { updateEffects } from '../../../robot-vr/js/effects.js';

const CLASSI = { emo: Emo, loona: Loona, aibi: Aibi };

// Un robot in miniatura (per la griglia sul tavolo), alto "altezza" metri.
export function robotino(tipo, altezza = 0.1) {
  const r = new CLASSI[tipo]();
  const esterno = new THREE.Group(), interno = new THREE.Group();
  interno.add(r.group); esterno.add(interno);
  r.group.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(r.group);
  const h = Math.max(0.01, box.max.y - box.min.y), s = altezza / h;
  interno.scale.setScalar(s); interno.position.y = -box.min.y * s;
  return { group: esterno, robot: r, update: (dt, now) => r.update(dt, now) };
}

// aspetta "sec" secondi; se c'è "fn" la chiama con l'avanzamento da 0 a 1
export const attesa = (sec, fn) => (fn ? animate(sec, (p) => fn(p)) : wait(sec));

export function coriandoli(oggetto, pos = new THREE.Vector3(0, 1.6, -1), quanti = 80) {
  try { confetti(oggetto, pos, quanti, 1.2); } catch (e) { console.warn(e); }
}
