// PIANO 2 – IL GIARDINO DI LOONA (boss: Loona)
// Loona gigante corre impazzita per la stanza: inseguirla non serve (scappa).
//  A) GIOCO: Loona è una cucciola. Si prende la palla e la si lancia sul pavimento: Loona la insegue e la riporta.
//     A ogni lancio si calma un po' (3 lanci).
//  B) PROGRAMMA: stanca, deve tornare alla cuccia a ricaricarsi, ma il glitch ha sparso dei blocchi.
//     La si programma con le carte (percorso generato ogni volta; rigiocando servono anche le carte "Ripeti").
import * as THREE from 'three';
import { creaRobot } from '../../robot/simulato.js';
import { sfx } from '../../motore/suoni.js';
import { scegli } from '../../motore/casuale.js';
import { generaLivello } from '../../motore/griglia.js';
import { LOONA as T } from '../testi.js';
import { animate, wait, COLORI, v3, mat, piedistallo, scintilla, Fasi, toccatoConMano } from './comune.js';
import { GrigliaPavimento, Console } from './programma.js';

const CENTRO_CORSA = v3(0, 0, -3.8);

function creaCuccia(s = 1) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.6 * s, 0.8 * s), mat(0xff9a3d)); corpo.position.y = 0.3 * s; corpo.castShadow = true;
  const tetto = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 0.45 * s, 4), mat(0xb34d1a)); tetto.position.y = 0.82 * s; tetto.rotation.y = Math.PI / 4;
  const buco = new THREE.Mesh(new THREE.CircleGeometry(0.2 * s, 20), new THREE.MeshBasicMaterial({ color: 0x2a1a10 })); buco.position.set(0, 0.25 * s, 0.401 * s);
  g.add(corpo, tetto, buco);
  return g;
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  let errori = 0, lanci = 0, inseguendo = false, inMano = false, programma = [], liv = null, inCorsa = false;

  // ---------- il giardino ----------
  const erba = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0x9fdc7c, { roughness: 1 }));
  erba.rotation.x = -Math.PI / 2; erba.position.set(0, 0.008, -3.4); stanza.add(erba);
  const colori = [0xff6b9d, 0xffd23f, 0xffffff, 0xff9a3d];
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, r = 3.9 + (i % 3) * 0.3;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(colori[i % 4]));
    f.position.set(Math.sin(a) * r, 0.25, -3.4 + Math.cos(a) * r); stanza.add(f);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 4), mat(0x4f9e4f)); st.position.set(f.position.x, 0.125, f.position.z); stanza.add(st);
  }
  const cucciaGrande = creaCuccia(1.4); cucciaGrande.position.set(-2.8, 0, -6.4); cucciaGrande.rotation.y = 0.5; stanza.add(cucciaGrande);
  // giocattoli sparsi
  [[2.6, -5.8, 0x3d8bff], [-3.2, -2.6, 0xff5fa8], [3.0, -2.2, 0xffd23f]].forEach(([x, z, c]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 8, 20), mat(c)); t.rotation.x = Math.PI / 2; t.position.set(x, 0.06, z); stanza.add(t);
  });

  // ---------- Loona e la palla ----------
  const loona = creaRobot('loona', { altezza: 0.85 });
  ctx.collega(loona);
  loona.gruppo.position.copy(CENTRO_CORSA); stanza.add(loona.gruppo);
  const supporto = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 16), mat(0xffffff)); supporto.position.set(0.75, 0.45, -0.55); stanza.add(supporto);
  const palla = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), mat(0xff3b5c, { roughness: 0.4 }));
  const strisce = new THREE.Mesh(new THREE.TorusGeometry(0.111, 0.012, 6, 24), mat(0xffffff)); palla.add(strisce);
  const POSTO_PALLA = v3(0.75, 1.01, -0.55);
  palla.position.copy(POSTO_PALLA); stanza.add(palla);
  palla.userData.clic = () => prendiPalla();
  palla.userData.sopra = (s) => palla.scale.setScalar(s ? 1.15 : 1);

  function prendiPalla() {
    if (fasi.fase !== 'gioco' || inseguendo || inMano) return;
    inMano = true; sfx.clic();
    ctx.comandi.suTerreno = (punto) => lancia(punto);
    ctx.radio('Ora toccate un punto del pavimento per lanciare la palla!');
  }
  async function lancia(puntoMondo) {
    if (!inMano) return;
    const p = stanza.worldToLocal(puntoMondo.clone());
    // dentro la stanza, non troppo vicino
    const d = v3(p.x - CENTRO_CORSA.x, 0, p.z - CENTRO_CORSA.z);
    if (d.length() > 3.4) d.setLength(3.4);
    p.set(CENTRO_CORSA.x + d.x, 0.11, CENTRO_CORSA.z + d.z);
    if (Math.hypot(p.x, p.z) < 1.3) p.z = -1.3;
    inMano = false; ctx.comandi.suTerreno = null; inseguendo = true;
    const da = ctx.posizioneMano(stanza); sfx.lancio();
    await animate(0.9, (t) => { palla.position.lerpVectors(da, p, t); palla.position.y = da.y + (p.y - da.y) * t + Math.sin(t * Math.PI) * 1.2; });
    sfx.tonfo();
    // Loona la vede e la insegue (un po' di "tilt" la fa sbandare prima)
    loona.dici('WOOF!', 1.2);
    if (loona.tilt > 0.5) await loona.vaiA(v3(p.x + (Math.random() - 0.5) * 2, 0, p.z + (Math.random() - 0.5) * 2), 3);
    await loona.vaiA(v3(p.x, 0, p.z + 0.15), 3);
    // la prende in bocca e la riporta
    loona.gruppo.add(palla); palla.position.set(0, loona.altezza * 0.45, loona.altezza * 0.55);
    await loona.vaiA(v3(0.3, 0, -1.35), 2.4);
    loona.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    stanza.add(palla); palla.position.copy(POSTO_PALLA);
    lanci++; sfx.giusto();
    loona.setTilt(1 - lanci / 3);
    loona.espressione('happy', 2);
    loona.dici(T.riporta[Math.min(lanci - 1, 2)], 2.5);
    ctx.scritta('🎾 ' + lanci + '/3', v3(0.3, 1.3, -1.4), COLORI.arancio);
    await loona.salta();
    inseguendo = false;
    if (lanci >= 3) faseCarte(); else corri();
  }
  // corsa impazzita
  async function corri() {
    const mio = (corri.turno = (corri.turno || 0) + 1);
    while (fasi.fase === 'gioco' && !inseguendo && corri.turno === mio) {
      const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 1.8;
      if (Math.random() < 0.3) loona.dici(scegli(T.scappa), 1.5);
      await loona.vaiA(v3(CENTRO_CORSA.x + Math.sin(a) * r, 0, CENTRO_CORSA.z + Math.cos(a) * r), 2.2 + loona.tilt * 1.5);
      await wait(0.2 + Math.random() * 0.5);
    }
  }
  loona.gruppo.userData.clic = () => toccaLoona();
  function toccaLoona() {
    if (fasi.fase === 'gioco') { errori++; loona.scossa(); loona.dici(scegli(T.scappa), 1.8); }
    else if (fasi.fase === 'calma') loona.accarezzato();
  }

  // ---------- fase B: le carte ----------
  const griglia = new GrigliaPavimento(stanza, { cella: 0.55, centro: v3(0, 0, -4.0), colore: 0xfff4e0, colore2: 0xffe2b8 });
  const consolle = new Console(stanza, COLORI.arancio); consolle.visible = false;
  consolle.alCarta = (k) => { if (inCorsa) return; if (programma.length >= liv.max) { sfx.sbagliato(); return; } programma.push(k); sfx.clic(); disegna(); };
  const cucciaPiccola = creaCuccia(0.45);
  function disegna() {
    consolle.mostra({
      titolo: `Porta Loona alla cuccia · massimo ${liv.max} carte`, programma, max: liv.max, palette: liv.carte,
      azioni: [['▶ Via!', vai, COLORI.verde], ['⌫ Togli', () => { if (!inCorsa) { programma.pop(); sfx.clic(); disegna(); } }, COLORI.grigio],
        ['🗑 Svuota', () => { if (!inCorsa) { programma = []; disegna(); } }, COLORI.grigio], ['💡 Aiuto', aiutoCarte, COLORI.giallo]],
    });
  }
  function aiutoCarte() {
    if (inCorsa) return;
    let k = 0; while (k < programma.length && programma[k] === liv.soluzione[k]) k++;
    programma = liv.soluzione.slice(0, Math.min(liv.soluzione.length, k + 1)); errori++; disegna();
  }
  async function faseCarte() {
    fasi.vai('carte');
    loona.setTilt(0.2);
    loona.dici(T.faseCarte, 4.5);
    await wait(1.2);
    await loona.cresci(0.45, 1.2);
    liv = generaLivello(Math.min(5, ctx.livello('loona') + 1), 'torre-loona');
    programma = [];
    griglia.mostra(liv, loona, cucciaPiccola);
    consolle.visible = true; disegna();
    ctx.registra(consolle.g);
    ctx.sguardoPC(-0.62);
  }
  async function vai() {
    if (inCorsa || !programma.length) return;
    inCorsa = true;
    const { esito, passi } = griglia.esegui(programma);
    griglia.rimetti();
    await griglia.anima(passi, esito);
    if (esito === 'ok') { inCorsa = false; return guarita(); }
    errori++; sfx.sbagliato(); loona.scossa();
    loona.dici({ muro: 'Ahi, un blocco! BZZT!', fuori: 'Ops, sono uscita dalla griglia!', corto: 'Non sono ancora alla cuccia...' }[esito], 2.5);
    await wait(1); griglia.rimetti(); inCorsa = false;
  }

  // ---------- fine ----------
  const ped = piedistallo('#ff9a3d'); ped.position.set(-0.75, 0, -1.2); ped.visible = false; stanza.add(ped);
  const scint = scintilla('#ff9a3d'); scint.position.set(-0.75, 1.45, -1.2); scint.userData.y0 = 1.45; scint.visible = false; stanza.add(scint);
  async function guarita() {
    fasi.vai('guarendo');
    loona.setTilt(0); sfx.vittoria(); loona.espressione('love', 3);
    consolle.visible = false; ctx.sguardoPC(-0.15);
    await wait(0.8);
    calma();
    loona.setAltezza(0.85);
    await loona.cresci(0.12, 1.4);
    loona.dici(T.guarita, 5);
    sfx.scintilla();
    ctx.fine(errori <= 2 ? 3 : errori <= 5 ? 2 : 1);
  }
  function calma() {
    fasi.vai('calma');
    griglia.g.clear(); consolle.visible = false;
    ped.visible = true; scint.visible = true;
    stanza.add(loona.gruppo);
    loona.setTilt(0); loona.setAltezza(0.12);
    loona.gruppo.position.set(-0.75, ped.userData.altezza, -1.2); loona.gruppo.rotation.set(0, 0.4, 0);
    palla.visible = false; supporto.visible = false;
    ctx.registra(loona.gruppo);
  }

  return {
    nome: 'loona',
    entra() {
      if (ctx.superato) { calma(); return; }
      errori = 0; lanci = 0; inseguendo = false; inMano = false;
      ped.visible = false; scint.visible = false; palla.visible = true; supporto.visible = true;
      griglia.g.clear(); consolle.visible = false;
      stanza.add(loona.gruppo); loona.setAltezza(0.85); loona.gruppo.position.copy(CENTRO_CORSA);
      stanza.add(palla); palla.position.copy(POSTO_PALLA);
      loona.setTilt(1);
      ctx.registra(loona.gruppo); ctx.registra(palla);
      fasi.vai('gioco');
      loona.dici(T.arrivo[0], 2.5);
      corri();
    },
    esci() { ctx.comandi.suTerreno = null; inMano = false; },
    rigioca() { ctx.superato = false; this.entra(); },
    aiuto() { return fasi.fase === 'carte' ? fasi.aiuto(T.aiutiCarte) : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      loona.update(dt, now);
      if (scint.visible) scint.userData.anima(dt, now);
      if (inMano) { const p = ctx.posizioneMano(stanza); palla.position.copy(p); }
      if (fasi.fase === 'calma' && toccatoConMano(loona.testa, ctx.mani(), 0.12)) loona.accarezzato();
    },
    prova: { fasi, prendiPalla, lancia, loona, vai, soluzione: () => liv && liv.soluzione, metti: (p) => { programma = [...p]; disegna(); } },
  };
}
