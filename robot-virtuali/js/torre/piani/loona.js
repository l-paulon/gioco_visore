// PIANO 2 – IL PARCO DI LOONA (boss: Loona) · gioco e pianificazione
// Un parco per cani-robot in stile cyberpunk: pavimento a griglia al neon, fiori-LED, farfalle-drone.
// Con il glitch è tutto spento, rosso e impazzito; quando Loona guarisce si riaccende di colori.
//  A) GIOCO (attenzione sostenuta, attesa del turno): inseguirla non serve. Si prende la palla, la si lancia,
//     Loona la riporta. 3 lanci.
//  B) PROGRAMMA (pianificazione, come la Torre di Londra): con le carte la si riporta alla cuccia di ricarica,
//     evitando i blocchi del glitch. Percorso nuovo ogni volta; rigiocando servono anche le carte "Ripeti".
import * as THREE from 'three';
import { creaRobot } from '../../robot/simulato.js';
import { sfx } from '../../motore/suoni.js';
import { scegli } from '../../motore/casuale.js';
import { generaLivello } from '../../motore/griglia.js';
import { LOONA as T } from '../testi.js';
import { animate, wait, COLORI, v3, mat, piedistallo, scintilla, Fasi, toccatoConMano } from './comune.js';
import { GrigliaPavimento, Console } from './programma.js';

const CENTRO_CORSA = v3(0, 0, -3.8);
const NEON = [0xff3df2, 0x3de0ff, 0x58e06f, 0xffd23f, 0xff8a3d];

// cuccia di ricarica futuristica
function creaCuccia(s = 1) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.6 * s, 0.8 * s), mat(0x2b3045, { metalness: 0.4, roughness: 0.4 })); corpo.position.y = 0.3 * s; corpo.castShadow = true;
  const tetto = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 0.45 * s, 4), mat(0x1d2433, { metalness: 0.5 })); tetto.position.y = 0.82 * s; tetto.rotation.y = Math.PI / 4;
  const buco = new THREE.Mesh(new THREE.CircleGeometry(0.2 * s, 20), new THREE.MeshBasicMaterial({ color: 0x3de0ff })); buco.position.set(0, 0.25 * s, 0.401 * s);
  const striscia = new THREE.Mesh(new THREE.BoxGeometry(0.92 * s, 0.03 * s, 0.82 * s), new THREE.MeshBasicMaterial({ color: 0xff3df2 })); striscia.position.y = 0.6 * s;
  g.add(corpo, tetto, buco, striscia); g.userData.luci = [buco.material, striscia.material];
  return g;
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  let errori = 0, lanci = 0, inseguendo = false, inMano = false, programma = [], liv = null, inCorsa = false, guarita = false;
  let tPiano = 0;

  // ---------- il parco cyberpunk ----------
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), mat(0x12141f, { roughness: 0.4, metalness: 0.3 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); stanza.add(pav);
  const reticolo = new THREE.GridHelper(9.6, 24, 0x3de0ff, 0x3de0ff); reticolo.position.set(0, 0.012, -3.4);
  reticolo.material.transparent = true; reticolo.material.opacity = 0.25; stanza.add(reticolo);
  // fiori-LED: gambo di metallo e testa luminosa
  const fiori = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.PI + (i - 7.5) * 0.36, r = 4.1 + (i % 2) * 0.35;
    const g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, -3.4 + Math.cos(a) * r); stanza.add(g);
    const gambo = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.7, 6), mat(0x9aa3b5, { metalness: 0.7 })); gambo.position.y = 0.35; g.add(gambo);
    const colore = NEON[i % NEON.length];
    const testa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: colore, emissive: colore, emissiveIntensity: 0.8, flatShading: true }));
    testa.position.y = 0.76; g.add(testa);
    const petali = [];
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.01), new THREE.MeshStandardMaterial({ color: colore, emissive: colore, emissiveIntensity: 0.5 })); p.position.y = 0.76; p.rotation.z = (k / 5) * Math.PI * 2; p.translateY(0.12); g.add(p); petali.push(p); }
    const f = { g, testa, petali, colore, sboccia: 0 };
    fiori.push(f);
    ctx.oggettoVivo(g, () => {
      if (!guarita) { sfx.glitch(); testa.material.emissive.setHex(0xff3045); ctx.misura('ambiente', { oggetto: 'fiore', stato: 'glitch' }); return; }
      f.sboccia = 1; sfx.cuore();
    }, 1.0);
  }
  // farfalle-drone
  const farfalle = [];
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Group(); stanza.add(d);
    d.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.12), mat(0x2b3045, { metalness: 0.6 })));
    const ali = [-1, 1].map((s) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.1), new THREE.MeshBasicMaterial({ color: NEON[i % NEON.length], side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); a.position.x = s * 0.08; d.add(a); return a; });
    const fd = { d, ali, fase: i * 1.1, inseguita: false };
    farfalle.push(fd);
    ctx.oggettoVivo(d, () => {
      if (!guarita) { sfx.glitch(); return; }
      if (fasi.fase === 'calma') { fd.inseguita = true; loona.dici('Woof! Una farfalla-drone!', 2); setTimeout(() => (fd.inseguita = false), 4000); }
    }, 0.15);
  }
  const cucciaGrande = creaCuccia(1.4); cucciaGrande.position.set(-2.8, 0, -6.4); cucciaGrande.rotation.y = 0.5; stanza.add(cucciaGrande);
  // indizio: una seconda ciotola con scritto "T."
  const ciotola = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 20), mat(0x5a5f6e, { metalness: 0.6 })); ciotola.position.set(-1.9, 0.04, -6.6); stanza.add(ciotola);
  // arredi del parco; l'indizio (la ciotola) è tra i cespugli-LED in fondo a destra
  ctx.arreda([
    { tipo: 'panchina', x: -3.3, z: -2.2 },
    { tipo: 'lampione', x: 3.3, z: -1.7, colore: 0xff5fa8 },
    { tipo: 'lampione', x: -3.0, z: -5.2 },
    { tipo: 'distributore', x: 3.2, z: -4.6 },
    { tipo: 'cespuglio', x: -3.4, z: -3.9, led: true, colore: 0x3de0ff },
    { tipo: 'cespuglio', x: 2.6, z: -6.3, led: true, colore: 0xff5fa8, indizio: true },
    { tipo: 'cespuglio', x: 1.2, z: -6.9, led: true, colore: 0x7dffb0 },
    { tipo: 'osso', x: -1.8, z: -1.0 },
    { tipo: 'idrante', x: 2.6, z: -0.9 },
    { tipo: 'bidone', x: -2.6, z: -0.9, colore: 0x8b5cf6 },
    { tipo: 'frisbee', x: 1.6, z: -5.4 },
    { tipo: 'scatola', x: -1.2, z: -7.0, colore: 0x5a5f6e },
  ]);

  // ---------- Loona e la palla ----------
  const loona = creaRobot('loona', { altezza: 0.85 });
  ctx.collega(loona);
  loona.gruppo.position.copy(CENTRO_CORSA); stanza.add(loona.gruppo);
  const supporto = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 16), mat(0x2b3045, { metalness: 0.5 })); supporto.position.set(0.6, 0.45, -1.35); stanza.add(supporto);
  const anello = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 30), new THREE.MeshBasicMaterial({ color: 0x3de0ff })); anello.rotation.x = Math.PI / 2; anello.position.set(0.6, 0.9, -1.35); stanza.add(anello);
  const palla = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshStandardMaterial({ color: 0xff3df2, emissive: 0xff3df2, emissiveIntensity: 0.4, roughness: 0.4 }));
  const strisce = new THREE.Mesh(new THREE.TorusGeometry(0.111, 0.012, 6, 24), new THREE.MeshBasicMaterial({ color: 0x3de0ff })); palla.add(strisce);
  const POSTO_PALLA = v3(0.6, 1.01, -1.35);
  palla.position.copy(POSTO_PALLA); stanza.add(palla);
  palla.userData.clic = () => prendiPalla();
  palla.userData.sopra = (s) => palla.scale.setScalar(s ? 1.15 : 1);
  ctx.segnala(palla, 0.25);

  function prendiPalla() {
    if (fasi.fase !== 'gioco' || inseguendo || inMano) return;
    inMano = true; sfx.clic();
    ctx.comandi.suTerreno = (punto) => lancia(punto);
    ctx.radio('Ora toccate un punto del pavimento per lanciare la palla!');
  }
  async function lancia(puntoMondo) {
    if (!inMano) return;
    const p = stanza.worldToLocal(puntoMondo.clone());
    const d = v3(p.x - CENTRO_CORSA.x, 0, p.z - CENTRO_CORSA.z);
    if (d.length() > 3.4) d.setLength(3.4);
    p.set(CENTRO_CORSA.x + d.x, 0.11, CENTRO_CORSA.z + d.z);
    if (Math.hypot(p.x, p.z) < 1.6) p.z = -1.8;
    inMano = false; ctx.comandi.suTerreno = null; inseguendo = true;
    const da = ctx.posizioneMano(stanza); sfx.lancio();
    await animate(0.9, (t) => { palla.position.lerpVectors(da, p, t); palla.position.y = da.y + (p.y - da.y) * t + Math.sin(t * Math.PI) * 1.2; });
    sfx.tonfo();
    loona.dici('WOOF!', 1.2);
    if (loona.tilt > 0.5) await loona.vaiA(v3(p.x + (Math.random() - 0.5) * 2, 0, p.z + (Math.random() - 0.5) * 2), 3);
    await loona.vaiA(v3(p.x, 0, p.z + 0.15), 3);
    loona.gruppo.add(palla); palla.position.set(0, loona.altezza * 0.45, loona.altezza * 0.55);
    await loona.vaiA(v3(0.3, 0, -1.9), 2.4);
    loona.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    stanza.add(palla); palla.position.copy(POSTO_PALLA);
    lanci++; sfx.giusto(); ctx.giusto();
    ctx.misura('lancio', { esito: 'ok', numero: lanci });
    loona.setTilt(1 - lanci / 3);
    loona.espressione('happy', 2);
    loona.dici(T.riporta[Math.min(lanci - 1, 2)], 2.5);
    ctx.scritta('🎾 ' + lanci + '/3', v3(0.3, 1.3, -1.9), COLORI.arancio);
    await loona.salta();
    inseguendo = false;
    if (lanci >= 3) faseCarte(); else corri();
  }
  async function corri() {
    const mio = (corri.turno = (corri.turno || 0) + 1);
    while (fasi.fase === 'gioco' && !inseguendo && corri.turno === mio) {
      const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 1.6;
      if (Math.random() < 0.2) loona.dici(scegli(T.scappa), 1.8);
      await loona.vaiA(v3(CENTRO_CORSA.x + Math.sin(a) * r, 0, CENTRO_CORSA.z + Math.cos(a) * r), 1.6 + loona.tilt * 0.6);
      await wait(0.9 + Math.random() * 0.9); // si ferma un attimo: si capisce dove va
    }
  }
  loona.gruppo.userData.clic = () => toccaLoona();
  function toccaLoona() {
    if (fasi.fase === 'gioco') { errori++; ctx.errore(); loona.scossa(); loona.dici(scegli(T.scappa), 1.8); ctx.misura('insegue', { esito: 'sbagliato' }); }
    else if (fasi.fase === 'calma') loona.accarezzato();
  }

  // ---------- fase B: le carte (la consolle è subito davanti alla griglia) ----------
  const griglia = new GrigliaPavimento(stanza, { cella: 0.42, centro: v3(0, 0, -3.05), colore: 0x262a3d, colore2: 0x2f3550,
    muro: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshStandardMaterial({ color: 0xff3045, emissive: 0x7a0010, emissiveIntensity: 0.5 })); m.position.y = 0.17; return m; } });
  const consolle = new Console(stanza, COLORI.arancio, -1.15); consolle.visible = false;
  consolle.alCarta = (k) => { if (inCorsa) return; if (programma.length >= liv.max) { sfx.sbagliato(); return; } programma.push(k); sfx.clic(); disegna(); };
  const cucciaPiccola = creaCuccia(0.4);
  function disegna() {
    consolle.mostra({
      titolo: `Riporta Loona alla cuccia · massimo ${liv.max} carte`, programma, max: liv.max, palette: liv.carte,
      azioni: [['▶ Via!', vai, COLORI.verde], ['⌫ Togli', () => { if (!inCorsa) { programma.pop(); sfx.clic(); disegna(); } }, COLORI.grigio],
        ['🗑 Svuota', () => { if (!inCorsa) { programma = []; disegna(); } }, COLORI.grigio], ['💡 Aiuto', aiutoCarte, COLORI.giallo]],
    });
  }
  function aiutoCarte() {
    if (inCorsa) return;
    let k = 0; while (k < programma.length && programma[k] === liv.soluzione[k]) k++;
    programma = liv.soluzione.slice(0, Math.min(liv.soluzione.length, k + 1)); errori++; disegna();
    ctx.misura('programma', { esito: 'aiuto' });
  }
  async function faseCarte() {
    fasi.vai('carte');
    loona.setTilt(0.2);
    loona.dici(T.faseCarte, 4.5);
    await wait(1.2);
    await loona.cresci(0.38, 1.2);
    liv = generaLivello(Math.min(5, ctx.livello('loona') + 1), 'torre-loona');
    programma = [];
    griglia.mostra(liv, loona, cucciaPiccola);
    palla.visible = false; supporto.visible = false; anello.visible = false; // la palla non serve più: non deve coprire la consolle
    consolle.visible = true; disegna();
    ctx.registra(consolle.g); ctx.segnala(consolle.g, 0.45);
    // vista dall'alto sul PC: si vedono insieme consolle e griglia
    await ctx.posiziona(0, -0.5, 0, { pitchPC: -0.78, altezzaPC: 2.3 });
    ctx.fermo(true);
    tPiano = performance.now();
  }
  async function vai() {
    if (inCorsa || !programma.length) return;
    inCorsa = true;
    const rt = performance.now() - tPiano;
    const { esito, passi } = griglia.esegui(programma);
    griglia.rimetti();
    await griglia.anima(passi, esito);
    ctx.misura('programma', { esito: esito === 'ok' ? 'giusto' : 'sbagliato', rt: Math.round(rt), carte: programma.length, minimo: liv.soluzione.length, motivo: esito });
    if (esito === 'ok') { inCorsa = false; ctx.giusto(); return guarita_(); }
    errori++; ctx.errore(); sfx.sbagliato(); loona.scossa();
    loona.dici({ muro: 'Ahi, un blocco! BZZT!', fuori: 'Ops, sono uscita dalla griglia!', corto: 'Non sono ancora alla cuccia...' }[esito], 2.5);
    await wait(1); griglia.rimetti(); inCorsa = false; tPiano = performance.now();
  }

  // ---------- fine ----------
  const ped = piedistallo('#ff9a3d'); ped.position.set(-0.8, 0, -1.9); ped.visible = false; stanza.add(ped);
  const scint = scintilla('#ff9a3d'); scint.position.set(-0.8, 1.45, -1.9); scint.userData.y0 = 1.45; scint.visible = false; stanza.add(scint);
  async function guarita_() {
    fasi.vai('guarendo');
    loona.setTilt(0); sfx.vittoria(); loona.espressione('love', 3);
    consolle.visible = false;
    await wait(0.8);
    calma();
    loona.setAltezza(0.85);
    await loona.cresci(0.12, 1.4);
    loona.dici(T.guarita, 5);
    sfx.scintilla();
    await ctx.posiziona(0, -1.0, 0, { pitchPC: -0.3 });
    ctx.fine(errori <= 2 ? 3 : errori <= 5 ? 2 : 1);
  }
  function calma() {
    fasi.vai('calma'); guarita = true; ctx.fermo(false);
    griglia.g.clear(); consolle.visible = false;
    ped.visible = true; scint.visible = true;
    stanza.add(loona.gruppo);
    loona.setTilt(0); loona.setAltezza(0.12);
    loona.gruppo.position.set(-0.8, ped.userData.altezza, -1.9); loona.gruppo.rotation.set(0, 0.4, 0);
    palla.visible = false; supporto.visible = false; anello.visible = false;
    ctx.registra(loona.gruppo);
  }

  return {
    strumento: () => palla,
    nome: 'loona',
    boss: loona,
    entra() {
      if (ctx.superato) { calma(); return; }
      errori = 0; lanci = 0; inseguendo = false; inMano = false; guarita = false;
      ped.visible = false; scint.visible = false; palla.visible = true; supporto.visible = true; anello.visible = true;
      griglia.g.clear(); consolle.visible = false;
      stanza.add(loona.gruppo); loona.setAltezza(0.85); loona.gruppo.position.copy(CENTRO_CORSA);
      stanza.add(palla); palla.position.copy(POSTO_PALLA);
      loona.setTilt(1);
      ctx.registra(loona.gruppo); ctx.registra(palla);
      fasi.vai('arrivo');
    },
    async inizia() {
      if (ctx.superato) { await ctx.posiziona(0, -1.0, 0, { pitchPC: -0.3 }); return; }
      await ctx.posiziona(0, -0.85, 0, { pitchPC: -0.2 });
      fasi.vai('gioco');
      loona.dici(T.arrivo[0], 2.5);
      corri();
    },
    esci() { ctx.comandi.suTerreno = null; inMano = false; ctx.fermo(false); },
    rigioca() { ctx.superato = false; this.entra(); this.inizia(); },
    aiuto() { return fasi.fase === 'carte' ? fasi.aiuto(T.aiutiCarte) : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      loona.update(dt, now);
      if (scint.visible) scint.userData.anima(dt, now);
      if (inMano) palla.position.copy(ctx.posizioneMano(stanza));
      // il parco: spento e glitchato, oppure acceso e colorato
      // guasto = luce che "respira" piano, non lampeggi a caso (più calmo e leggibile)
      const respiro = 0.5 + 0.5 * Math.sin(now * 1.2);
      reticolo.material.opacity = guarita ? 0.35 : 0.12 + respiro * 0.08;
      reticolo.material.color.setHex(guarita ? 0x3de0ff : 0xff3045);
      for (const f of fiori) {
        if (!guarita) { f.testa.material.emissive.setHex(Math.sin(now * 0.8 + f.g.position.x * 2) > 0.92 ? 0xff3045 : 0x330a0a); f.g.rotation.z = -0.25; f.petali.forEach((p) => (p.visible = false)); } // fiori spenti e piegati
        else {
          f.testa.material.emissive.setHex(f.colore); f.g.rotation.z = Math.sin(now + f.g.position.x) * 0.05;
          f.sboccia = Math.max(0, f.sboccia - dt * 0.3);
          f.petali.forEach((p) => { p.visible = true; p.scale.setScalar(1 + f.sboccia * 0.8); });
        }
      }
      for (const fd of farfalle) {
        const t = now * (guarita ? 0.35 : 0.25) + fd.fase;
        if (guarita) fd.d.position.set(Math.sin(t) * 2.5, 1.2 + Math.sin(t * 2) * 0.25, -3.6 + Math.cos(t * 1.3) * 2.2);
        // guaste: volano basse e stanche, a scatti lenti (come un drone con la batteria scarica)
        else fd.d.position.set(Math.sin(t) * 2.6, 0.55 + Math.abs(Math.sin(t * 1.5)) * 0.35, -3.6 + Math.cos(t * 0.8) * 2.3);
        fd.d.rotation.y = t + Math.PI / 2;
        fd.ali.forEach((a, i) => { a.rotation.y = (i ? -1 : 1) * Math.sin(now * (guarita ? 9 : 5)) * 0.7; a.material.color.setHex(guarita ? NEON[farfalle.indexOf(fd) % NEON.length] : 0xff3045); });
        if (fd.inseguita && fasi.fase === 'calma') loona.guarda(fd.d.getWorldPosition(new THREE.Vector3()));
      }
      cucciaGrande.userData.luci.forEach((m, i) => m.color.setHex(guarita ? 0x3de0ff : (Math.sin(now * 1.5 + i) > 0.7 ? 0xff3045 : 0x220000)));
      if (fasi.fase === 'calma' && toccatoConMano(loona.testa, ctx.mani(), 0.12)) loona.accarezzato();
    },
    prova: { fasi, prendiPalla, lancia, loona, vai, soluzione: () => liv && liv.soluzione, metti: (p) => { programma = [...p]; disegna(); } },
  };
}
