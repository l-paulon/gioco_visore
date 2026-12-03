// MISSIONE "ACCHIAPPA LE NOTE" (Bosco dei circuiti, con EMO) – gioco di movimento.
// Note, stelle e cuori colorati volano intorno a chi gioca: nel visore si toccano con le mani (o i controller),
// sul PC con il clic. Si toccano solo quelle che rispettano la REGOLA, e la regola cambia durante il gioco
// (come un robot che segue le istruzioni "se è blu, allora..."). Le regole cambiano a ogni partita.
import * as THREE from 'three';
import { pannello, COLORI } from '../ui3d.js';
import { sfx } from '../pezzi.js';
import { caso, scegli, pescaNuovi } from '../casuale.js';
import { REGOLE_NOTE } from '../contenuti.js';

const COLORI_NOTE = { rosso: '#ff4d5e', blu: '#3d8bff', verde: '#2fbf71', giallo: '#ffc21a' };
const FORME = { nota: '♪', stella: '★', cuore: '♥' };
const texCache = {};
function texture(forma, colore) {
  const k = forma + colore;
  if (texCache[k]) return texCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.lineWidth = 8; g.strokeStyle = COLORI_NOTE[colore]; g.stroke();
  g.fillStyle = COLORI_NOTE[colore]; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(FORME[forma], 64, forma === 'nota' ? 70 : 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[k] = t);
}

export function crea(ctx) {
  const { palco, livello, zona } = ctx;
  const vicino = ctx.modalita !== 'pc'; // nel visore le cose arrivano a portata di mano
  const regole = pescaNuovi('regoleNote', REGOLE_NOTE.filter((r) => (r.livello || 1) <= livello), 3, (r) => r.id);
  const PER_REGOLA = 4 + Math.min(2, Math.floor(livello / 2));
  const OBIETTIVO = PER_REGOLA * regole.length;
  const durata = Math.max(3, 5.2 - livello * 0.4);
  const ogni = Math.max(0.45, 1.0 - livello * 0.1);
  let nRegola = 0, presi = 0, presiRegola = 0, errori = 0, prossimo = 0.8, pausa = 0, finito = false;
  const cose = [];

  const cartello = new THREE.Group(); cartello.position.set(0, 2.05, -1.5); palco.add(cartello);
  function mostraRegola(nuova) {
    cartello.clear();
    const r = regole[nRegola];
    const p = pannello({ titolo: r.testo, testo: `🎵 ${presi} / ${OBIETTIVO}   ·   regola ${nRegola + 1} di ${regole.length}`, larghezza: 1.25, colore: zona.colore, dim: 0.9 });
    cartello.add(p);
    if (nuova) { ctx.dici((nRegola ? 'Attenzione, nuova regola! ' : '') + r.testo + '!'); pausa = 1.6; sfx.whoosh?.(); }
  }
  mostraRegola(true);

  function nuova() {
    const r = regole[nRegola];
    // almeno 4 cose su 10 rispettano la regola
    let colore, forma;
    for (let k = 0; k < 30; k++) {
      colore = scegli(Object.keys(COLORI_NOTE)); forma = scegli(Object.keys(FORME));
      if ((Math.random() < 0.45) === r.ok({ colore, forma })) break;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(forma, colore), transparent: true, depthWrite: false }));
    const dim = vicino ? 0.16 : 0.22;
    s.scale.setScalar(0.01);
    const ang = (Math.random() - 0.5) * (vicino ? 1.9 : 1.5);
    const dist = vicino ? 0.42 + Math.random() * 0.3 : 1.3 + Math.random() * 0.5;
    const alto = vicino ? 0.85 + Math.random() * 0.75 : 1.0 + Math.random() * 0.9;
    const meta = new THREE.Vector3(Math.sin(ang) * dist, alto, -Math.cos(ang) * dist);
    // parte da EMO e vola verso il suo posto
    const da = new THREE.Vector3(1.0, 0.7, -1.15);
    s.position.copy(da);
    const cosa = { s, colore, forma, t: 0, da, meta, dim, fase: Math.random() * 6, via: false };
    s.userData.clic = () => tocca(cosa);
    palco.add(s); cose.push(cosa);
  }

  function tocca(cosa) {
    if (cosa.via || finito || pausa > 0) return;
    cosa.via = true;
    const giusta = regole[nRegola].ok(cosa);
    const pos = cosa.s.position.clone();
    if (giusta) {
      presi++; presiRegola++;
      sfx.place();
      ctx.scritta('+1', pos, COLORI.verde);
      if (presi % 3 === 0 && ctx.guida) ctx.guida.fai(scegli(['balla', 'salta', 'gira']));
    } else {
      errori++;
      sfx.bump();
      ctx.scritta('✖', pos, '#ff4d5e');
      if (errori % 3 === 1) ctx.dici('Quella no! ' + regole[nRegola].testo);
    }
    if (presiRegola >= PER_REGOLA) {
      presiRegola = 0; nRegola++;
      if (nRegola >= regole.length) {
        finito = true;
        cose.forEach((c) => (c.via = true));
        setTimeout(() => ctx.fine({ stelle: errori <= 2 ? 3 : errori <= 6 ? 2 : 1 }), 1200);
        return;
      }
      cose.forEach((c) => (c.via = true)); // via tutto: si ricomincia con la regola nuova
      mostraRegola(true);
    } else mostraRegola(false);
  }

  const tmp = new THREE.Vector3();
  return {
    prova: { cose, regola: () => regole[nRegola], tocca },
    update(dt, now) {
      pausa = Math.max(0, pausa - dt);
      if (!finito && pausa <= 0) {
        prossimo -= dt;
        if (prossimo <= 0) { prossimo = ogni * (0.7 + Math.random() * 0.6); if (cose.length < 9) nuova(); }
      }
      const mani = ctx.mani();
      for (let i = cose.length - 1; i >= 0; i--) {
        const c = cose[i];
        c.t += dt;
        if (c.via) {
          c.s.material.opacity -= dt * 3; c.s.scale.multiplyScalar(1 + dt * 2);
          if (c.s.material.opacity <= 0) { palco.remove(c.s); c.s.material.dispose(); cose.splice(i, 1); }
          continue;
        }
        // vola dal robot al suo posto, poi galleggia e alla fine svanisce
        const arrivo = Math.min(1, c.t / 0.8);
        c.s.position.lerpVectors(c.da, c.meta, 1 - Math.pow(1 - arrivo, 3));
        c.s.position.y += Math.sin(now * 2 + c.fase) * 0.04 * arrivo;
        c.s.position.x += Math.sin(now * 1.3 + c.fase) * 0.03 * arrivo;
        c.s.scale.setScalar(c.dim * Math.min(1, c.t * 3));
        if (c.t > durata) { c.via = true; continue; }
        if (c.t > durata - 0.8) c.s.material.opacity = (durata - c.t) / 0.8;
        // tocco con le mani (nel visore): basta avvicinarsi
        if (arrivo > 0.5) for (const mano of mani) {
          c.s.getWorldPosition(tmp);
          if (tmp.distanceTo(mano) < c.dim * 0.75) { tocca(c); break; }
        }
      }
    },
  };
}
