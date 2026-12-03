// PIANO 1 – LA SALA DELLA MUSICA (boss: EMO)
// EMO gigante è in tilt. Toccarlo non serve (prende la scossa). Bisogna capire i suoi sensori:
//  A) MICROFONO: EMO "canticchia" il suo ritmo (luci sopra la testa). Tra le casse c'è quella con lo stesso ritmo:
//     fargliela sentire lo calma. Tre ritmi diversi, generati ogni volta; rigiocando si assomigliano di più.
//  B) SENSORE DI TOCCO: EMO si avvicina. Gli occhi passano da rossi ad azzurri: accarezzargli la testa
//     quando sono azzurri (clic, o con la mano nel visore). Con gli occhi rossi prende la scossa.
// Alla fine EMO torna piccolo come quello vero, su un piedistallo.
import * as THREE from 'three';
import { creaRobot } from '../../robot/simulato.js';
import { sfx, ritmo } from '../../motore/suoni.js';
import { caso, scegli, mescola } from '../../motore/casuale.js';
import { EMO as T } from '../testi.js';
import { animate, wait, pannello, pulsante, COLORI, v3, mat, piedistallo, scintilla, Onde, Fasi, toccatoConMano } from './comune.js';
import { canvasTex, roundRect } from '../../esterni.js';

const PASSI = 8;
const POS_BOSS = v3(0, 0, -3.6);

// luci del ritmo: 8 tondi, pieni dove c'è un colpo
function lucine(pattern, colore, larghezza = 0.7) {
  const { g, tex } = canvasTex(512, 96);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, larghezza * 96 / 512), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.userData.disegna = (acceso = -1) => {
    g.clearRect(0, 0, 512, 96);
    g.fillStyle = 'rgba(10,10,25,0.85)'; roundRect(g, 4, 4, 504, 88, 40); g.fill();
    pattern.forEach((x, i) => {
      const cx = 40 + i * 62, on = i === acceso;
      g.beginPath(); g.arc(cx, 48, on ? 26 : 21, 0, Math.PI * 2);
      if (x) { g.fillStyle = on ? '#ffffff' : colore; g.fill(); } else { g.lineWidth = 5; g.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,0.35)'; g.stroke(); }
    });
    tex.needsUpdate = true;
  };
  m.userData.disegna();
  return m;
}
function nuovoRitmo() {
  const p = Array(PASSI).fill(0); p[0] = 1;
  const n = 2 + caso(3);
  while (p.reduce((a, b) => a + b) < n + 1) p[1 + caso(PASSI - 1)] = 1;
  return p;
}
function simile(p, cambi) {
  for (let t = 0; t < 50; t++) {
    const q = [...p];
    for (let k = 0; k < cambi; k++) { const i = 1 + caso(PASSI - 1); q[i] = q[i] ? 0 : 1; }
    if (q.join() !== p.join() && q.reduce((a, b) => a + b) >= 2) return q;
  }
  return nuovoRitmo();
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  const onde = new Onde(stanza);
  let errori = 0, round = 0, carezze = 0, occhiAzzurri = false, timerOcchi = 0, timerCanto = 3, timerOnde = 1, inAscolto = false;

  // ---------- la sala: buia, con luci da discoteca ----------
  const pavimento = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), mat(0x2a2244, { roughness: 0.4, metalness: 0.2 }));
  pavimento.rotation.x = -Math.PI / 2; pavimento.position.set(0, 0.01, -3.4); stanza.add(pavimento);
  const palla = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), mat(0xdddddd, { metalness: 1, roughness: 0.15, flatShading: true }));
  palla.position.set(0, 5.0, -3.4); stanza.add(palla);
  const luci = [];
  ['#ff5fa8', '#7df9ff', '#ffd23f', '#8b5cf6'].forEach((c, i) => {
    const l = new THREE.SpotLight(c, 18, 9, 0.35, 0.6); l.position.set(0, 5.2, -3.4);
    l.target.position.set(Math.sin(i) * 2, 0, -3.4 + Math.cos(i) * 2); stanza.add(l, l.target); luci.push(l);
  });
  for (let i = 0; i < 10; i++) {
    const a = -1.2 + i * 0.27, strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.06), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5fa8 : 0x7df9ff }));
    strip.position.set(Math.sin(a + Math.PI) * 4.7, 1.6, -3.4 + Math.cos(a + Math.PI) * 4.7); stanza.add(strip);
  }

  // ---------- il boss ----------
  const emo = creaRobot('emo', { altezza: 1.35 });
  ctx.collega(emo);
  emo.gruppo.position.copy(POS_BOSS);
  stanza.add(emo.gruppo);
  const canto = new THREE.Group(); canto.position.set(0, 2.45, 0); emo.gruppo.add(canto);
  let lucinaEmo = null, ritmoEmo = null;

  // ---------- le casse ----------
  const casse = [];
  const gruppoCasse = new THREE.Group(); stanza.add(gruppoCasse);
  function creaCasse(n) {
    gruppoCasse.clear(); casse.length = 0;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * (n > 4 ? 0.48 : 0.6);
      const g = new THREE.Group(); g.position.set(Math.sin(a) * 2.2, 0, -Math.cos(a) * 2.2 - 0.2); g.rotation.y = -a;
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.8, 0.36), mat(0x1d1a2e, { roughness: 0.5 }));
      corpo.position.y = 0.4; corpo.castShadow = true; g.add(corpo);
      for (const [y, r] of [[0.56, 0.12], [0.26, 0.08]]) {
        const cono = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.7, 0.04, 24), mat(0x4a4466, { metalness: 0.4 }));
        cono.rotation.x = Math.PI / 2; cono.position.set(0, y, 0.2); g.add(cono);
      }
      const cassa = { g, corpo, pattern: null, luce: null };
      g.userData.clic = () => suona(cassa);
      g.userData.sopra = (s) => corpo.material.emissive.setHex(s ? 0x30204a : 0x000000);
      gruppoCasse.add(g); casse.push(cassa);
    }
  }
  function preparaRound() {
    const liv = ctx.livello('emo');
    const n = liv >= 3 ? 5 : 4;
    if (casse.length !== n) creaCasse(n);
    ritmoEmo = nuovoRitmo();
    const cambi = liv >= 4 ? 1 : liv >= 2 ? 2 : 3; // rigiocando le casse sbagliate si assomigliano di più
    const giusta = caso(n);
    casse.forEach((c, i) => {
      c.pattern = i === giusta ? ritmoEmo : simile(ritmoEmo, cambi);
      if (c.luce) c.g.remove(c.luce);
      c.luce = lucine(c.pattern, '#7df9ff', 0.55); c.luce.position.set(0, 0.95, 0.1); c.luce.rotation.x = -0.3; c.g.add(c.luce);
    });
    // nessuna cassa uguale a un'altra
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (casse[i].pattern.join() === casse[j].pattern.join()) return preparaRound();
    canto.clear(); lucinaEmo = lucine(ritmoEmo, '#ff5fa8', 1.3); canto.add(lucinaEmo);
    timerCanto = 1;
  }
  async function animaLuci(m, pattern, strumento) {
    const durata = ritmo(pattern, strumento, 0.24);
    for (let i = 0; i < PASSI; i++) { m.userData.disegna(i); await wait(0.24); }
    m.userData.disegna();
    return durata;
  }
  async function canticchia() {
    if (!lucinaEmo || inAscolto) return;
    emo.robot.talk(1.6);
    await animaLuci(lucinaEmo, ritmoEmo, 'fischio');
  }
  async function suona(cassa) {
    if (inAscolto || fasi.fase !== 'ritmo') { if (fasi.fase === 'ritmo') return; sfx.clic(); return; }
    inAscolto = true;
    cassa.corpo.material.emissive.setHex(0x553388);
    await animaLuci(cassa.luce, cassa.pattern, 'cassa');
    cassa.corpo.material.emissive.setHex(0x000000);
    // EMO ha sentito con il microfono: è il suo ritmo?
    if (cassa.pattern.join() === ritmoEmo.join()) {
      sfx.giusto(); round++;
      emo.setTilt(1 - round / 3);
      emo.dici(T.ritmoGiusto[Math.min(round - 1, 2)], 2.5);
      ctx.scritta('♪ ' + round + '/3', v3(0, 2.4, -3.6), '#7df9ff');
      await emo.balla(2.5);
      if (round >= 3) { inAscolto = false; return faseCarezze(); }
      preparaRound();
    } else {
      errori++; emo.scossa(); emo.dici(scegli(T.ritmoSbagliato), 2);
      onde.emetti(v3(0, 0.05, POS_BOSS.z), 3);
      await wait(1);
    }
    inAscolto = false;
  }

  // ---------- fase B: le carezze ----------
  async function faseCarezze() {
    fasi.vai('avvicina');
    canto.clear(); lucinaEmo = null;
    await Promise.all(casse.map((c) => animate(1, (p) => (c.g.position.y = -p * 1.1))));
    gruppoCasse.visible = false;
    emo.dici(T.faseCarezze, 4);
    await emo.vaiA(v3(0, 0, -1.25), 0.8);
    emo.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    fasi.vai('carezze'); occhiAzzurri = false; timerOcchi = 1.5;
    ctx.registra(emo.gruppo);
  }
  emo.testa.userData.clic = () => carezza();
  emo.gruppo.userData.clic = () => toccaEmo();
  function toccaEmo() {
    if (fasi.fase === 'ritmo' || fasi.fase === 'arrivo') { errori++; emo.scossa(); emo.dici(scegli(T.zap), 2); onde.emetti(v3(0, 0.05, emo.gruppo.position.z), 2.5); }
    else if (fasi.fase === 'calmo') emo.balla(2.5);
  }
  let ultimaCarezza = 0;
  function carezza() {
    if (fasi.fase === 'calmo') return emo.accarezzato();
    if (fasi.fase !== 'carezze') return toccaEmo();
    const ora = performance.now();
    if (ora - ultimaCarezza < 900) return;
    ultimaCarezza = ora;
    if (!occhiAzzurri) { errori++; emo.scossa(); emo.dici(scegli(T.carezzaRossa), 2); return; }
    carezze++; sfx.cuore();
    emo.dici(T.carezzaBuona[Math.min(carezze - 1, 2)], 1.8);
    emo.espressione('love', 1.2);
    ctx.scritta('♥ ' + carezze + '/3', v3(0, 1.9, -1.2), '#ff5fa8');
    occhiAzzurri = false; timerOcchi = 1.3;
    if (carezze >= 3) guarito();
  }

  // ---------- fine ----------
  const ped = piedistallo('#8b5cf6'); ped.position.set(0, 0, -1.6); ped.visible = false; stanza.add(ped);
  const scint = scintilla('#8b5cf6'); scint.position.set(0, 1.45, -1.6); scint.userData.y0 = 1.45; scint.visible = false; stanza.add(scint);
  async function guarito() {
    fasi.vai('guarendo');
    emo.setTilt(0); emo.espressione('happy');
    sfx.vittoria();
    await emo.vaiA(v3(0, 0, -1.6), 0.6);
    ped.visible = true; ped.scale.y = 0.01;
    await Promise.all([emo.cresci(0.13, 1.6), animate(1.6, (p) => { ped.scale.y = p; emo.gruppo.position.y = p * ped.userData.altezza; })]);
    emo.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    emo.dici(T.guarito, 5);
    scint.visible = true; sfx.scintilla();
    calmo();
    ctx.fine(errori <= 2 ? 3 : errori <= 6 ? 2 : 1);
  }
  function calmo() {
    fasi.vai('calmo');
    emo.setTilt(0);
    gruppoCasse.visible = false; canto.clear();
    ped.visible = true; ped.scale.y = 1;
    emo.setAltezza(0.13); emo.gruppo.position.set(0, ped.userData.altezza, -1.6); emo.gruppo.rotation.y = 0;
    scint.visible = true;
    ctx.registra(emo.gruppo);
  }

  return {
    nome: 'emo',
    entra() {
      if (ctx.superato) { calmo(); return; }
      errori = 0; round = 0; carezze = 0;
      ped.visible = false; scint.visible = false;
      emo.setAltezza(1.35); emo.gruppo.position.copy(POS_BOSS); emo.gruppo.rotation.y = 0;
      gruppoCasse.visible = true;
      emo.setTilt(1);
      preparaRound();
      casse.forEach((c) => (c.g.position.y = 0));
      ctx.registra(gruppoCasse); ctx.registra(emo.gruppo);
      fasi.vai('ritmo');
      emo.dici(T.arrivo[0], 3);
    },
    rigioca() { ctx.superato = false; this.entra(); },
    aiuto() { return fasi.fase === 'carezze' ? fasi.aiuto(T.aiutiCarezze) : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      emo.update(dt, now); onde.update(dt);
      palla.rotation.y = now * 0.6;
      luci.forEach((l, i) => l.target.position.set(Math.sin(now * 0.7 + i * 1.6) * 2.5, 0, -3.4 + Math.cos(now * 0.9 + i) * 2.5));
      if (scint.visible) scint.userData.anima(dt, now);
      if (fasi.fase === 'ritmo') {
        timerCanto -= dt;
        if (timerCanto <= 0) { timerCanto = 6; canticchia(); }
        timerOnde -= dt;
        if (timerOnde <= 0) { timerOnde = 2.5 + Math.random() * 2; onde.emetti(v3(0, 0.05, POS_BOSS.z), 2 + emo.tilt); sfx.ronzio(); }
      }
      if (fasi.fase === 'carezze') {
        timerOcchi -= dt;
        if (timerOcchi <= 0) {
          occhiAzzurri = !occhiAzzurri;
          const liv = ctx.livello('emo');
          timerOcchi = occhiAzzurri ? Math.max(1.0, 2.4 - liv * 0.25) + Math.random() * 0.6 : 1.1 + Math.random();
          emo.setTilt(occhiAzzurri ? 0 : 0.6);
          if (!occhiAzzurri) sfx.ronzio();
        }
        if (toccatoConMano(emo.testa, ctx.mani(), 0.3)) carezza();
      } else if (fasi.fase === 'calmo' && toccatoConMano(emo.testa, ctx.mani(), 0.1)) carezza();
    },
    // per le prove automatiche
    prova: { fasi, casse: () => casse, ritmo: () => ritmoEmo, suona, carezza, occhi: () => occhiAzzurri, setOcchi: (v) => { occhiAzzurri = v; timerOcchi = 9; }, emo },
  };
}
