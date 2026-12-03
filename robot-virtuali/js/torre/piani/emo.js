// PIANO 1 – LA SALA DELLA MUSICA (boss: EMO) · ascolto e autocontrollo
// EMO gigante è in tilt e la sala è "rotta": palla da discoteca che fa scintille, luci rosse, insegna che salta.
//  A) MICROFONO (memoria di lavoro uditiva, ritmo): EMO canticchia il suo ritmo (luci sopra la testa).
//     Bisogna fargli sentire la cassa con lo stesso ritmo. 3 ritmi nuovi ogni volta; rigiocando si assomigliano di più.
//  B) SENSORE DI TOCCO (go/no-go, controllo inibitorio): carezze sulla testa solo con gli occhi AZZURRI.
//     Con gli occhi rossi bisogna trattenersi. Si misurano risposte giuste, impulsive e mancate, e i tempi.
// Quando EMO guarisce, la sala torna normale: luci colorate, palla da discoteca che gira, insegna accesa.
import * as THREE from 'three';
import { creaRobot } from '../../robot/simulato.js';
import { sfx, ritmo } from '../../motore/suoni.js';
import { caso, scegli } from '../../motore/casuale.js';
import { EMO as T } from '../testi.js';
import { animate, wait, COLORI, v3, mat, piedistallo, scintilla, Onde, Fasi, toccatoConMano } from './comune.js';
import { canvasTex, roundRect } from '../../esterni.js';

const PASSI = 8;
const POS_BOSS = v3(0, 0.25, -4.5);           // sul palco
const POSTO = v3(0, 0, -0.9);                 // dove sta chi gioca nella fase del ritmo
const COLORI_CASSE = ['#ff4fa3', '#ffd23f', '#3de0ff', '#58e06f', '#ff8a3d'];

function lucine(pattern, colore, larghezza = 0.7) {
  const { g, tex } = canvasTex(512, 96);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, larghezza * 96 / 512), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.userData.disegna = (acceso = -1) => {
    g.clearRect(0, 0, 512, 96);
    g.fillStyle = 'rgba(10,10,25,0.9)'; roundRect(g, 4, 4, 504, 88, 40); g.fill();
    pattern.forEach((x, i) => {
      const cx = 40 + i * 62, on = i === acceso;
      g.beginPath(); g.arc(cx, 48, on ? 27 : 22, 0, Math.PI * 2);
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
// insegna al neon (canvas): da rotta a accesa
function insegna() {
  const { g, tex } = canvasTex(512, 160);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.userData.disegna = (rotta, now = 0) => {
    g.clearRect(0, 0, 512, 160);
    g.font = '800 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lettere = ['E', 'M', 'O'];
    lettere.forEach((l, i) => {
      const spenta = rotta && (Math.sin(now * 7 + i * 2.3) > 0.4);
      g.shadowBlur = spenta ? 0 : 26; g.shadowColor = rotta ? '#ff3045' : '#7df9ff';
      g.fillStyle = spenta ? '#2a1830' : rotta ? '#ff3045' : '#7df9ff';
      g.fillText(rotta && spenta && i === 1 ? '?' : l, 136 + i * 120, 84);
    });
    tex.needsUpdate = true;
  };
  return m;
}

export function crea(ctx) {
  const { stanza } = ctx;
  const fasi = new Fasi();
  const onde = new Onde(stanza);
  let errori = 0, round = 0, carezze = 0, occhiAzzurri = false, timerOcchi = 0, timerCanto = 3, timerOnde = 1, inAscolto = false;
  let tRound = 0, tAzzurri = 0, toccatoQuestaVolta = false, guarita = false;

  // ---------- la sala ----------
  const pavimento = new THREE.Mesh(new THREE.CircleGeometry(4.8, 48), mat(0x241c3d, { roughness: 0.5, metalness: 0.1 }));
  pavimento.rotation.x = -Math.PI / 2; pavimento.position.set(0, 0.008, -3.4); stanza.add(pavimento);
  // corsia chiara dove si sta (contrasto con il pavimento scuro)
  const pista = new THREE.Mesh(new THREE.CircleGeometry(2.0, 48), mat(0x3b3260, { roughness: 0.4 }));
  pista.rotation.x = -Math.PI / 2; pista.position.set(0, 0.012, -1.5); stanza.add(pista);
  const palco = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.25, 40), mat(0x5b4a99, { roughness: 0.4 }));
  palco.position.set(0, 0.125, -4.5); palco.receiveShadow = true; stanza.add(palco);
  const bordoPalco = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.03, 8, 60), new THREE.MeshBasicMaterial({ color: 0x7df9ff }));
  bordoPalco.rotation.x = Math.PI / 2; bordoPalco.position.set(0, 0.26, -4.5); stanza.add(bordoPalco);
  // palla da discoteca (rotta finché EMO è in tilt)
  const palla = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), mat(0xdddddd, { metalness: 1, roughness: 0.15, flatShading: true }));
  palla.position.set(0, 4.6, -3.0); stanza.add(palla);
  const filo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 4), mat(0x888888)); filo.position.set(0, 5.3, -3.0); stanza.add(filo);
  const scintille = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)),
    new THREE.PointsMaterial({ color: 0xfff1a0, size: 0.05, transparent: true, depthWrite: false }));
  stanza.add(scintille);
  const luci = [];
  ['#ff5fa8', '#7df9ff', '#ffd23f', '#8b5cf6'].forEach((c, i) => {
    const l = new THREE.SpotLight(c, 22, 10, 0.4, 0.6); l.position.set(0, 4.6, -3.0);
    l.target.position.set(Math.sin(i) * 2, 0, -3.4 + Math.cos(i) * 2); stanza.add(l, l.target); luci.push(l);
  });
  const insegnaNeon = insegna(); insegnaNeon.position.set(0, 3.3, -8.25); stanza.add(insegnaNeon);
  for (let i = 0; i < 10; i++) {
    const a = -1.2 + i * 0.27, strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.06), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5fa8 : 0x7df9ff }));
    strip.position.set(Math.sin(a + Math.PI) * 4.7, 1.6, -3.4 + Math.cos(a + Math.PI) * 4.7); stanza.add(strip);
  }
  // oggetto vivo: la palla da discoteca (rotta: scintille; aggiustata: cambia le luci e fa ballare EMO)
  let schemaLuci = 0;
  ctx.oggettoVivo(palla, () => {
    if (!guarita) { sfx.glitch(); emo.dici('BZZT! La palla è rotta come me...', 2.5); ctx.misura('ambiente', { oggetto: 'palla', stato: 'rotta' }); return; }
    schemaLuci++; sfx.vittoria(); emo.balla(3);
  }, 0.7);
  // indizio della trama: uno spartito su un leggio, in un angolo
  const leggio = new THREE.Group(); leggio.position.set(-3.2, 0, -5.6); leggio.rotation.y = 0.7; stanza.add(leggio);
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.1, 6), mat(0x9aa3b5)); asta.position.y = 0.55; leggio.add(asta);
  const piano = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.02), mat(0x2b2f40)); piano.position.set(0, 1.12, 0); piano.rotation.x = -0.5; leggio.add(piano);
  // arredi: amplificatori, giradischi, dischi... L'indizio (lo spartito) è nella cassa dei dischi
  ctx.arreda([
    { tipo: 'amplificatore', x: -3.6, z: -2.0, colore: 0x7df9ff },
    { tipo: 'amplificatore', x: 3.6, z: -2.0 },
    { tipo: 'dischi', x: -3.9, z: -3.6, indizio: true },
    { tipo: 'giradischi', x: 3.4, z: -4.6 },
    { tipo: 'cassa', x: 3.1, z: -5.9, colore: 0x3a3f55 },
    { tipo: 'microfono', x: 1.9, z: -6.4 },
    { tipo: 'scatola', x: -2.0, z: -7.2 },
    { tipo: 'cassa', x: 2.3, z: -7.0 },
    { tipo: 'pouf', x: -2.6, z: -0.6, colore: 0xff5fa8 },
    { tipo: 'pouf', x: 2.7, z: -0.7, colore: 0x7df9ff },
    { tipo: 'pouf', x: -3.3, z: -1.2, colore: 0xffd23f },
    { tipo: 'giocattolo', x: -2.3, z: -2.9, colore: 0xff5fa8 },
  ]);

  // ---------- il boss ----------
  const emo = creaRobot('emo', { altezza: 1.35 });
  ctx.collega(emo);
  emo.gruppo.position.copy(POS_BOSS);
  stanza.add(emo.gruppo);
  const canto = new THREE.Group(); canto.position.set(0, 2.5, 0); emo.gruppo.add(canto);
  let lucinaEmo = null, ritmoEmo = null;

  // ---------- le casse: colori diversi, chiare sul pavimento scuro, ad arco davanti a chi gioca ----------
  const casse = [];
  const gruppoCasse = new THREE.Group(); stanza.add(gruppoCasse);
  function creaCasse(n) {
    gruppoCasse.clear(); casse.length = 0;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * (n > 4 ? 0.5 : 0.62);
      const colore = new THREE.Color(COLORI_CASSE[i]);
      const g = new THREE.Group(); g.position.set(POSTO.x + Math.sin(a) * 1.55, 0, POSTO.z - Math.cos(a) * 1.55); g.rotation.y = -a;
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.34), mat(colore.clone().lerp(new THREE.Color('#ffffff'), 0.15), { roughness: 0.45 }));
      corpo.position.y = 0.39; corpo.castShadow = true; g.add(corpo);
      corpo.material.emissive.copy(colore).multiplyScalar(0.3); // si vedono bene anche nella sala buia
      const griglia = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.01), mat(0x1d1a2e));
      griglia.position.set(0, 0.42, 0.172); g.add(griglia);
      for (const [y, r] of [[0.55, 0.11], [0.28, 0.075]]) {
        const cono = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.7, 0.03, 24), mat(colore, { emissive: colore, emissiveIntensity: 0.25 }));
        cono.rotation.x = Math.PI / 2; cono.position.set(0, y, 0.185); g.add(cono);
      }
      const base = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.38, 32), new THREE.MeshBasicMaterial({ color: colore }));
      base.rotation.x = -Math.PI / 2; base.position.y = 0.015; g.add(base);
      const cassa = { g, corpo, colore, pattern: null, luce: null };
      g.userData.clic = () => suona(cassa);
      g.userData.sopra = (s) => corpo.material.emissive.copy(colore).multiplyScalar(s ? 0.65 : 0.3);
      gruppoCasse.add(g); casse.push(cassa);
      ctx.segnala(g, 1.15);
    }
  }
  const RITMI = 4; // ritmi da riconoscere per calmare EMO
  function preparaRound() {
    const liv = ctx.livello('emo');
    const n = liv >= 3 ? 5 : 4;
    if (casse.length !== n) creaCasse(n);
    ritmoEmo = nuovoRitmo();
    const cambi = liv >= 4 ? 1 : liv >= 2 ? 2 : 3;
    const giusta = caso(n);
    casse.forEach((c, i) => {
      c.pattern = i === giusta ? ritmoEmo : simile(ritmoEmo, cambi);
      if (c.luce) c.g.remove(c.luce);
      c.luce = lucine(c.pattern, '#' + c.colore.getHexString(), 0.56); c.luce.position.set(0, 0.95, 0.06); c.luce.rotation.x = -0.35; c.g.add(c.luce);
    });
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (casse[i].pattern.join() === casse[j].pattern.join()) return preparaRound();
    canto.clear(); lucinaEmo = lucine(ritmoEmo, '#ff5fa8', 1.4); canto.add(lucinaEmo);
    timerCanto = 1; tRound = performance.now();
  }
  async function animaLuci(m, pattern, strumento) {
    ritmo(pattern, strumento, 0.24);
    for (let i = 0; i < PASSI; i++) { m.userData.disegna(i); await wait(0.24); }
    m.userData.disegna();
  }
  async function canticchia() { if (!lucinaEmo || inAscolto) return; emo.robot.talk(1.6); await animaLuci(lucinaEmo, ritmoEmo, 'fischio'); }
  async function suona(cassa) {
    if (fasi.fase !== 'ritmo') { sfx.clic(); return; }
    if (inAscolto) return;
    inAscolto = true;
    const rt = performance.now() - tRound;
    cassa.corpo.material.emissive.copy(cassa.colore).multiplyScalar(0.9);
    await animaLuci(cassa.luce, cassa.pattern, 'cassa');
    cassa.corpo.material.emissive.copy(cassa.colore).multiplyScalar(0.3);
    if (cassa.pattern.join() === ritmoEmo.join()) {
      sfx.giusto(); round++; ctx.giusto();
      ctx.misura('ritmo', { esito: 'giusto', rt: Math.round(rt), casse: casse.length });
      emo.setTilt(1 - round / RITMI);
      emo.dici(T.ritmoGiusto[Math.min(round - 1, 2)], 2.5);
      ctx.scritta('♪ ' + round + '/' + RITMI, v3(0, 3.0, POS_BOSS.z), '#7df9ff');
      await emo.balla(2.5);
      if (round >= RITMI) { inAscolto = false; return faseCarezze(); }
      preparaRound();
    } else {
      errori++; ctx.errore(); emo.scossa(); emo.dici(scegli(T.ritmoSbagliato), 2);
      ctx.misura('ritmo', { esito: 'sbagliato', rt: Math.round(rt), casse: casse.length });
      onde.emetti(v3(0, 0.3, POS_BOSS.z), 3);
      await wait(1);
    }
    inAscolto = false;
  }

  // ---------- fase B: le carezze (go/no-go) ----------
  async function faseCarezze() {
    fasi.vai('avvicina');
    canto.clear(); lucinaEmo = null;
    await Promise.all(casse.map((c) => animate(1, (p) => (c.g.position.y = -p * 1.1))));
    gruppoCasse.visible = false;
    emo.dici(T.faseCarezze, 4);
    await emo.vaiA(v3(0, 0.25, -3.4), 0.8);
    emo.gruppo.position.y = 0;
    await emo.vaiA(v3(0, 0, -2.15), 0.8);
    await ctx.posiziona(0, -1.2, 0, { pitchPC: -0.32 });
    emo.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    fasi.vai('carezze'); occhiAzzurri = false; timerOcchi = 1.5;
    ctx.radio('EMO ora vi ascolta. Accarezzatelo sulla testa, ma solo quando ha gli occhi azzurri!');
  }
  emo.testa.userData.clic = () => carezza();
  emo.gruppo.userData.clic = () => toccaEmo();
  function toccaEmo() {
    if (fasi.fase === 'ritmo' || fasi.fase === 'arrivo') {
      errori++; ctx.errore(); emo.scossa(); emo.dici(scegli(T.zap), 2); onde.emetti(v3(0, 0.3, emo.gruppo.position.z), 2.5);
      ctx.misura('tocco-diretto', { esito: 'sbagliato' });
    } else if (fasi.fase === 'calmo') emo.balla(2.5);
  }
  let ultimaCarezza = 0;
  function carezza() {
    if (fasi.fase === 'calmo') return emo.accarezzato();
    if (fasi.fase !== 'carezze') return toccaEmo();
    const ora = performance.now();
    if (ora - ultimaCarezza < 900) return;
    ultimaCarezza = ora;
    if (!occhiAzzurri) {
      errori++; ctx.errore(); emo.scossa(); emo.dici(scegli(T.carezzaRossa), 2);
      ctx.misura('gonogo', { esito: 'impulsiva' });
      return;
    }
    carezze++; sfx.cuore(); ctx.giusto(); toccatoQuestaVolta = true;
    ctx.misura('gonogo', { esito: 'giusto', rt: Math.round(ora - tAzzurri) });
    emo.dici(T.carezzaBuona[Math.min(carezze - 1, T.carezzaBuona.length - 1)], 1.8);
    emo.espressione('love', 1.2);
    ctx.scritta('♥ ' + carezze + '/3', v3(0, 1.9, -2.1), '#ff5fa8');
    occhiAzzurri = false; timerOcchi = 1.3;
    if (carezze >= 4) guarito();
  }

  // ---------- fine ----------
  const ped = piedistallo('#8b5cf6'); ped.position.set(0, 0, -2.2); ped.visible = false; stanza.add(ped);
  const scint = scintilla('#8b5cf6'); scint.position.set(0, 1.5, -2.2); scint.userData.y0 = 1.5; scint.visible = false; stanza.add(scint);
  async function guarito() {
    fasi.vai('guarendo');
    emo.setTilt(0); emo.espressione('happy');
    sfx.vittoria();
    guarita = true; // la sala torna normale
    ctx.luce(0.8);
    ped.visible = true; ped.scale.y = 0.01;
    await Promise.all([emo.cresci(0.13, 1.6), animate(1.6, (p) => { ped.scale.y = p; emo.gruppo.position.y = p * ped.userData.altezza; })]);
    emo.guarda(ctx.camera.getWorldPosition(new THREE.Vector3()));
    emo.dici(T.guarito, 5);
    scint.visible = true; sfx.scintilla();
    calmo();
    ctx.fine(errori <= 2 ? 3 : errori <= 6 ? 2 : 1);
  }
  function calmo() {
    fasi.vai('calmo'); guarita = true;
    emo.setTilt(0);
    gruppoCasse.visible = false; canto.clear();
    ped.visible = true; ped.scale.y = 1;
    emo.setAltezza(0.13); emo.gruppo.position.set(0, ped.userData.altezza, -2.2); emo.gruppo.rotation.y = 0;
    scint.visible = true;
    ctx.registra(emo.gruppo);
  }

  return {
    strumento: () => { const b = new THREE.Box3(); casse.forEach((c) => b.expandByObject(c.g)); return b; },
    nome: 'emo',
    boss: emo,
    anteprima() { guarita = false; emo.gruppo.position.copy(POS_BOSS); emo.setAltezza(1.35); },
    entra() {
      if (ctx.superato) { calmo(); return; }
      errori = 0; round = 0; carezze = 0; guarita = false;
      ped.visible = false; scint.visible = false;
      emo.setAltezza(1.35); emo.gruppo.position.copy(POS_BOSS); emo.gruppo.rotation.y = 0;
      gruppoCasse.visible = true;
      emo.setTilt(1);
      preparaRound();
      casse.forEach((c) => (c.g.position.y = 0));
      ctx.registra(gruppoCasse); ctx.registra(emo.gruppo);
      fasi.vai('arrivo');
    },
    // all'apertura delle porte: si va nel posto da cui si vedono EMO e tutte le casse
    async inizia() {
      if (ctx.superato) { await ctx.posiziona(0, -1.0, 0, { pitchPC: -0.3 }); return; }
      await ctx.posiziona(POSTO.x, POSTO.z, 0, { pitchPC: -0.3 });
      fasi.vai('ritmo'); tRound = performance.now();
      emo.dici(T.arrivo[0], 3);
    },
    rigioca() { ctx.superato = false; this.entra(); this.inizia(); },
    aiuto() { return fasi.fase === 'carezze' ? fasi.aiuto(T.aiutiCarezze) : fasi.aiuto(T.aiuti); },
    update(dt, now) {
      emo.update(dt, now); onde.update(dt);
      insegnaNeon.userData.disegna(!guarita, now);
      // palla e luci: rotte (rosse, a scatti, scintille) oppure in festa
      const sc = scintille.geometry.attributes.position;
      if (!guarita) {
        palla.rotation.y += Math.random() < 0.1 ? 0.4 : 0;
        luci.forEach((l) => { l.color.set('#ff3045'); l.intensity = Math.random() < 0.08 ? 40 : 6; });
        for (let i = 0; i < 60; i++) sc.setXYZ(i, (Math.random() - 0.5) * 0.9, 4.6 - Math.random() * 1.5, -3.0 + (Math.random() - 0.5) * 0.9);
        scintille.visible = Math.random() < 0.3;
      } else {
        palla.rotation.y = now * 0.6; scintille.visible = false;
        const set = [['#ff5fa8', '#7df9ff', '#ffd23f', '#8b5cf6'], ['#58e06f', '#3de0ff', '#ffffff', '#ff8a3d']][schemaLuci % 2];
        luci.forEach((l, i) => { l.color.set(set[i]); l.intensity = 22; });
      }
      sc.needsUpdate = true;
      luci.forEach((l, i) => l.target.position.set(Math.sin(now * 0.7 + i * 1.6) * 2.5, 0, -3.4 + Math.cos(now * 0.9 + i) * 2.5));
      if (scint.visible) scint.userData.anima(dt, now);
      if (fasi.fase === 'ritmo') {
        timerCanto -= dt;
        if (timerCanto <= 0) { timerCanto = 6; canticchia(); }
        timerOnde -= dt;
        if (timerOnde <= 0) { timerOnde = 2.5 + Math.random() * 2; onde.emetti(v3(0, 0.3, POS_BOSS.z), 2 + emo.tilt); sfx.ronzio(); }
      }
      if (fasi.fase === 'carezze') {
        timerOcchi -= dt;
        if (timerOcchi <= 0) {
          // finestra "azzurra" finita senza carezza = risposta mancata (si misura, non si punisce)
          if (occhiAzzurri && !toccatoQuestaVolta) ctx.misura('gonogo', { esito: 'mancata' });
          occhiAzzurri = !occhiAzzurri; toccatoQuestaVolta = false;
          const liv = ctx.livello('emo');
          timerOcchi = occhiAzzurri ? Math.max(1.0, 2.4 - liv * 0.25) + Math.random() * 0.6 : 1.1 + Math.random();
          if (occhiAzzurri) tAzzurri = performance.now();
          emo.setTilt(occhiAzzurri ? 0 : 0.6);
          if (!occhiAzzurri) sfx.ronzio();
        }
        if (toccatoConMano(emo.testa, ctx.mani(), 0.3)) carezza();
      } else if (fasi.fase === 'calmo' && toccatoConMano(emo.testa, ctx.mani(), 0.1)) carezza();
    },
    prova: { fasi, casse: () => casse, ritmo: () => ritmoEmo, suona, carezza, occhi: () => occhiAzzurri, setOcchi: (v) => { occhiAzzurri = v; timerOcchi = 9; tAzzurri = performance.now(); }, emo },
  };
}
