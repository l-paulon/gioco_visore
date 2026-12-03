// IL TETTO: finale e ripasso del percorso.
// Fred atterra dallo spazio, tutti fanno festa, e intorno al parapetto ci sono i "ricordi" (cosa abbiamo imparato).
// EMO, Loona e AIBI sono qui alla loro grandezza vera, come quelli che abbiamo in classe.
import * as THREE from 'three';
import { creaRobot, INFO } from '../../robot/simulato.js';
import { sfx, musicaFesta } from '../../motore/suoni.js';
import { FINALE, RICORDI, PIANI } from '../testi.js';
import { confetti } from '../../esterni.js';
import { animate, wait, pannello, pulsante, COLORI, v3, mat, piedistallo } from './comune.js';

export function crea(ctx) {
  const { stanza } = ctx;
  const p = ctx.personaggi;
  // pavimento a scacchi e luci della festa
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0xfff3d6, { roughness: 0.8 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); stanza.add(pav);
  const festoni = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 3), mat([0xff5fa8, 0xffd23f, 0x7df9ff, 0x8b5cf6][i % 4]));
    b.rotation.x = Math.PI; b.position.set(Math.sin(a) * 4.9, 2.4 + Math.sin(i) * 0.1, -3.4 + Math.cos(a) * 4.9); stanza.add(b); festoni.push(b);
  }
  // i tre robot veri, piccoli, sui piedistalli
  const veri = [];
  ['emo', 'loona', 'aibi'].forEach((tipo, i) => {
    const ped = piedistallo(INFO[tipo].colore); ped.position.set(-0.9 + i * 0.9, 0, -2.4); stanza.add(ped);
    const r = creaRobot(tipo); ctx.collega(r);
    r.gruppo.position.set(-0.9 + i * 0.9, ped.userData.altezza, -2.4); stanza.add(r.gruppo);
    const nome = pannello({ titolo: INFO[tipo].nome, larghezza: 0.32, colore: INFO[tipo].colore, dim: 0.9 });
    nome.position.set(-0.9 + i * 0.9, 0.55, -2.03); stanza.add(nome);
    r.gruppo.userData.clic = () => (Math.random() < 0.5 ? r.accarezzato() : r.balla(2.5));
    ctx.registra(r.gruppo);
    veri.push(r);
  });
  // i ricordi tutto intorno
  const ricordi = new THREE.Group(); stanza.add(ricordi);
  function costruisciRicordi() {
    ricordi.clear();
    const stato = ctx.stato();
    RICORDI.forEach((r, i) => {
      const a = Math.PI + (i - (RICORDI.length - 1) / 2) * 0.42;
      const acceso = !r.piano || stato.piani[r.piano];
      const pan = pannello({ titolo: r.titolo, testo: acceso ? r.testo : 'Si accende quando superate il piano ' + (PIANI.find((x) => x.id === r.piano)?.numero ?? ''), larghezza: 1.0, colore: acceso ? COLORI.giallo : COLORI.grigio, sfondo: acceso ? '#fffdf3' : '#e9ebf0', dim: 0.8 });
      const g = new THREE.Group(); g.position.set(Math.sin(a) * 4.1, 0, -3.4 + Math.cos(a) * 4.1); g.lookAt(0, 0, -3.4);
      pan.position.y = 1.55; g.add(pan);
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.55 - pan.userData.altezza / 2, 8), mat(0xffffff)); asta.position.y = (1.55 - pan.userData.altezza / 2) / 2; g.add(asta);
      pan.userData.clic = () => (p.fred && p.fred.robot ? p.fred.dici(r.titolo + ': ' + r.testo, 6) : null);
      pan.userData.sopra = (s) => pan.scale.setScalar(s ? 1.05 : 1);
      ricordi.add(g);
    });
    ctx.registra(ricordi);
  }
  // riepilogo e pulsanti
  const centro = new THREE.Group(); centro.position.set(0, 0, -1.3); stanza.add(centro);
  function costruisciRiepilogo() {
    centro.clear();
    const s = ctx.stato();
    const stelle = PIANI.reduce((n, x) => n + (s.piani[x.id]?.stelle || 0), 0);
    const fatti = PIANI.filter((x) => s.piani[x.id]).length;
    const pan = pannello({ titolo: `🏆 ${fatti} piani su ${PIANI.length} · ⭐ ${stelle}`, testo: 'Toccate un ricordo per riascoltarlo, o un robot per giocarci.', larghezza: 0.95, colore: COLORI.giallo, dim: 0.8 });
    pan.position.y = 1.75; centro.add(pan);
    ctx.registra(centro);
  }

  let festaFatta = false;
  async function festa() {
    festaFatta = true;
    musicaFesta(true);
    const fred = p.fred;
    if (fred) {
      await fred.pronto;
      stanza.add(fred.gruppo); fred.gruppo.position.set(1.4, 9, -3.2);
      fred.fai('vola', '');
      await animate(3.5, (t) => { fred.gruppo.position.y = 9 * (1 - t) * (1 - t); fred.gruppo.rotation.y += 0.04; });
      fred.gruppo.position.y = 0; fred.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
      fred.fai('ciao', '');
    }
    for (const [x, z, id] of [[-1.6, -3.4, 'tintan'], [-2.4, -2.2, 'galaxine'], [2.4, -2.2, 'binot']]) {
      const r = p[id]; if (!r) continue;
      stanza.add(r.gruppo); r.gruppo.position.set(x, 0, z); r.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    }
    confetti(stanza, v3(0, 2.6, -2.6), 200, 2); sfx.vittoria();
    for (const [chi, testo] of FINALE) { p[chi] && p[chi].dici(testo, 5); await wait(Math.max(3.5, testo.length * 0.07)); }
    veri.forEach((r) => r.balla(6));
    p.fred && p.fred.fai('danza', ''); p.tintan && p.tintan.fai('amico', '');
    await wait(8);
    musicaFesta(false);
  }

  return {
    nome: 'tetto',
    entra() {
      costruisciRicordi(); costruisciRiepilogo();
      if (!festaFatta) festa();
      else for (const id of ['fred', 'tintan', 'galaxine', 'binot']) if (p[id] && p[id].gruppo.parent !== stanza) stanza.add(p[id].gruppo);
    },
    esci() { musicaFesta(false); },
    aiuto() { return 'Ce l’avete fatta! Toccate i ricordi intorno al tetto per ripassare tutto.'; },
    update(dt, now) {
      veri.forEach((r) => r.update(dt, now));
      festoni.forEach((b, i) => (b.position.y = 2.4 + Math.sin(now * 2 + i) * 0.08));
    },
    prova: { festa },
  };
}
