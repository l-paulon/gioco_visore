// PIANO 4 – LA SALA DEI SERVER (boss: Tintan)
// Qui c'è il computer da cui Tintan manda il glitch. Tintan corre e ride.
//  A) DEBUG: sul pavimento c'è il percorso del "pacchetto di pace" verso l'antenna. Tintan ha messo un bug
//     nel programma (una carta cambiata): si prova, si guarda dove sbaglia, si tocca la carta per cambiarla.
//     Due bug, generati ogni volta.
//  B) EMPATIA: Tintan si arrabbia. Cosa gli si dice? Le risposte cattive lo fanno stare peggio;
//     quella gentile lo fa diventare amico.
import * as THREE from 'three';
import { sfx } from '../../motore/suoni.js';
import { caso, scegli, mescola } from '../../motore/casuale.js';
import { generaLivello, esegui } from '../../motore/griglia.js';
import { TINTAN as T } from '../testi.js';
import { animate, wait, pannello, pulsante, COLORI, v3, mat, Fasi } from './comune.js';
import { GrigliaPavimento, Console } from './programma.js';

const GIRO = { F: 'L', L: 'R', R: 'F' };
function conBug(liv) {
  const posti = mescola(liv.soluzione.map((c, i) => i).filter((i) => 'FLR'.includes(liv.soluzione[i])));
  for (const i of posti) for (const alt of mescola(['F', 'L', 'R'].filter((c) => c !== liv.soluzione[i]))) {
    const p = [...liv.soluzione]; p[i] = alt;
    if (esegui(liv, p).esito !== 'ok') return { programma: p, posto: i };
  }
  return null;
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  let errori = 0, nBug = 0, liv, bug, programma, inCorsa = false, evidenzia = -1;

  // ---------- la sala: armadi pieni di lucine, cavi, schermo gigante ----------
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0x1c1f2b, { roughness: 0.5, metalness: 0.3 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); stanza.add(pav);
  const ledMat = [0xff3045, 0x7dffb0, 0x3d8bff].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const leds = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI + (i - 3.5) * 0.36;
    const armadio = new THREE.Group(); armadio.position.set(Math.sin(a) * 4.3, 0, -3.4 + Math.cos(a) * 4.3); armadio.lookAt(0, 0, -3.4); stanza.add(armadio);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.6), mat(0x2b2f40, { metalness: 0.5 })); c.position.y = 1.1; c.castShadow = true; armadio.add(c);
    for (let k = 0; k < 14; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), ledMat[k % 3]); l.position.set(-0.25 + (k % 4) * 0.16, 0.4 + Math.floor(k / 4) * 0.4, 0.31); armadio.add(l); leds.push(l); }
  }
  const schermo = new THREE.Group(); schermo.position.set(0, 2.9, -7.6); stanza.add(schermo);
  function scriviSchermo(titolo, testo, colore = '#ff3045') { schermo.clear(); const p = pannello({ titolo, testo, larghezza: 2.6, colore, sfondo: '#0d0f18', inchiostro: '#ffffff', dim: 1.0 }); p.scale.setScalar(1.3); schermo.add(p); }
  const antenna = new THREE.Group();
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 8), mat(0xcfd6e4, { metalness: 0.6 })); asta.position.y = 0.3;
  const sfera = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x2fbf71, emissiveIntensity: 1 })); sfera.position.y = 0.65;
  antenna.add(asta, sfera);
  // il pacchetto di pace (va portato all'antenna)
  const pacchetto = { gruppo: new THREE.Group() };
  const cubo = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.5 }));
  cubo.position.y = 0.2; const freccia = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 12), mat(0x1d2433)); freccia.rotation.x = Math.PI / 2; freccia.position.set(0, 0.2, 0.2);
  pacchetto.gruppo.add(cubo, freccia);

  // ---------- Tintan ----------
  const tintan = ctx.personaggi.tintan;
  ctx.collega(tintan);
  tintan.gruppo.position.set(1.8, 0, -5.2); stanza.add(tintan.gruppo);
  tintan.gruppo.userData.clic = () => { if (fasi.fase === 'debug') { tintan.fai('ride'); } else if (fasi.fase === 'amico') tintan.fai('amico', 'Ih ih! Ora siamo amici!'); };
  async function corsetta() {
    const mio = (corsetta.t = (corsetta.t || 0) + 1);
    while (fasi.fase === 'debug' && corsetta.t === mio) {
      const x = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 0.8), z = -4.2 - Math.random() * 2;
      const da = tintan.gruppo.position.clone(), a = v3(x, 0, z);
      tintan.gruppo.rotation.y = Math.atan2(a.x - da.x, a.z - da.z);
      tintan.fai('corre', Math.random() < 0.3 ? scegli(['Ih ih ih!', 'Non mi prendete!', 'Il mio programma è perfetto!']) : '');
      await animate(da.distanceTo(a) / 2.2, (t) => tintan.gruppo.position.lerpVectors(da, a, t));
      tintan.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
      await wait(1.5 + Math.random() * 2);
    }
  }

  // ---------- fase A: il debug ----------
  const griglia = new GrigliaPavimento(stanza, { cella: 0.5, centro: v3(-0.2, 0, -3.6), colore: 0x2b3045, colore2: 0x353b55,
    muro: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), new THREE.MeshStandardMaterial({ color: 0xff3045, emissive: 0x7a0010, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); m.position.y = 0.25; return m; } });
  const consolle = new Console(stanza, COLORI.rosa); consolle.visible = false;
  function nuovoBug() {
    bug = null;
    const d = Math.min(5, ctx.livello('tintan') + nBug);
    for (let k = 0; k < 20 && !bug; k++) { liv = generaLivello(d, 'torre-tintan'); bug = conBug(liv); }
    programma = [...bug.programma]; evidenzia = -1;
    griglia.mostra(liv, pacchetto, antenna);
    disegna();
    scriviSchermo('programma_dispetti.exe', `BUG ${nBug + 1} di 2 · una carta è sbagliata!`);
  }
  function disegna() {
    consolle.mostra({
      titolo: 'Il programma di Tintan · tocca una carta per cambiarla', programma, clicCarta: cambia, evidenzia,
      azioni: [['▶ Prova', prova, COLORI.verde], ['↺ Rimetti', () => { if (!inCorsa) { programma = [...bug.programma]; disegna(); } }, COLORI.grigio], ['💡 Aiuto', () => { if (!inCorsa) { evidenzia = bug.posto; errori++; disegna(); } }, COLORI.giallo]],
    });
  }
  function cambia(i) { if (inCorsa || !GIRO[programma[i]]) return; programma[i] = GIRO[programma[i]]; sfx.clic(); disegna(); }
  async function prova() {
    if (inCorsa) return;
    inCorsa = true;
    const { esito, passi } = griglia.esegui(programma);
    griglia.rimetti();
    await griglia.anima(passi, esito);
    const cambiato = programma.join() !== bug.programma.join();
    if (esito === 'ok' && cambiato) {
      sfx.vittoria(); nBug++;
      sfera.material.emissiveIntensity = 3;
      tintan.dici(T.bugTrovato[Math.min(nBug - 1, 1)]); tintan.fai('arrabbiato', '');
      ctx.scritta('🐞 ' + nBug + '/2', v3(0, 1.6, -3.6), COLORI.verde);
      await wait(1.6); sfera.material.emissiveIntensity = 1; inCorsa = false;
      if (nBug >= 2) return faseEmpatia();
      return nuovoBug();
    }
    if (cambiato) errori++;
    sfx.sbagliato(); tintan.fai('ride', cambiato ? 'Ih ih! Ancora sbagliato!' : 'Visto? Il mio programma sbaglia strada, ih ih!');
    await wait(0.8); griglia.rimetti(); inCorsa = false;
  }

  // ---------- fase B: cosa diciamo a Tintan? ----------
  const scelte = new THREE.Group(); scelte.position.set(0, 0, -1.4); stanza.add(scelte);
  function faseEmpatia() {
    fasi.vai('empatia');
    griglia.g.clear(); consolle.visible = false; ctx.sguardoPC(-0.15);
    scriviSchermo('programma_dispetti.exe', 'ERRORE: nessun dispetto possibile', '#5a5f6e');
    tintan.gruppo.position.set(0, 0, -2.8); tintan.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    tintan.fai('arrabbiato', T.arrabbiato);
    setTimeout(mostraScelte, 2500);
  }
  function mostraScelte() {
    scelte.clear();
    const gentili = T.risposte.filter((r) => r.giusta), cattive = T.risposte.filter((r) => !r.giusta);
    const tre = mescola([scegli(gentili), ...mescola(cattive).slice(0, 2)]);
    const p = pannello({ titolo: T.domanda, larghezza: 1.2, colore: COLORI.rosa, dim: 0.9 }); p.position.y = 1.85; scelte.add(p);
    tre.forEach((r, i) => {
      const b = pulsante(r.testo, () => rispondi(r, b), { larghezza: 1.15, colore: [COLORI.viola, COLORI.blu, COLORI.arancio][i], W: 1024, dim: 0.95 });
      b.userData.giusta = r.giusta; b.position.y = 1.6 - i * 0.2; scelte.add(b);
    });
    ctx.registra(scelte);
  }
  async function rispondi(r, b) {
    if (b.userData.disattivo || fasi.fase !== 'empatia') return;
    if (!r.giusta) {
      errori++; b.userData.attivo(false); sfx.sbagliato();
      tintan.fai(r.testo.includes('perso') ? 'arrabbiato' : 'ride', r.reazione);
      return;
    }
    scelte.clear(); fasi.vai('amico'); sfx.vittoria();
    tintan.dici(r.reazione, 3.5);
    await wait(3.2);
    tintan.fai('amico', T.amico);
    scriviSchermo('programma_amicizia.exe', 'Tutto a posto! ♥', '#2fbf71');
    ctx.fine(errori <= 2 ? 3 : errori <= 5 ? 2 : 1);
  }
  function amico() {
    fasi.vai('amico'); griglia.g.clear(); consolle.visible = false; scelte.clear();
    scriviSchermo('programma_amicizia.exe', 'Tutto a posto! ♥', '#2fbf71');
    tintan.gruppo.position.set(1.0, 0, -2.6); tintan.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
  }

  return {
    nome: 'tintan',
    tintan,
    entra() {
      if (ctx.superato) { amico(); return; }
      errori = 0; nBug = 0; inCorsa = false; scelte.clear();
      tintan.gruppo.position.set(1.8, 0, -5.2);
      fasi.vai('debug');
      nuovoBug();
      consolle.visible = true;
      ctx.registra(consolle.g); ctx.registra(tintan.gruppo);
      ctx.sguardoPC(-0.55);
      tintan.pronto.then(() => { tintan.guarda(ctx.camera.getWorldPosition(new THREE.Vector3())); tintan.dici(T.arrivo[0], 4); });
      setTimeout(corsetta, 4000);
    },
    rigioca() { ctx.superato = false; this.entra(); },
    aiuto() { return fasi.fase === 'empatia' ? 'Pensate a come vi sentireste voi al posto di Tintan. Cosa vorreste sentirvi dire?' : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      // (Tintan lo aggiorna main.js, perché alla fine sale anche sul tetto)
      if (Math.random() < 0.3) { const l = leds[Math.floor(Math.random() * leds.length)]; l.visible = !l.visible; }
      if (bug && fasi.fase === 'debug') cubo.rotation.y = now;
    },
    prova: { fasi, aggiusta: () => { programma = [...liv.soluzione]; disegna(); }, prova, scelte },
  };
}
