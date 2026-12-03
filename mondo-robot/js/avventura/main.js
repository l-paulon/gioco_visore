// L'AVVENTURA NEL MONDO DEI ROBOT
// Un'isola da esplorare (PC, visore VR, realtà mista sul Quest): si incontrano i robot, si fanno le missioni
// (minigiochi sempre diversi), si recuperano le scintille e alla fine si apre la Sala dei ricordi.
// I progressi restano salvati: se si chiude o si ricomincia, le zone fatte restano fatte.
import * as THREE from 'three';
import { updateTweens } from '../../../robot-vr/js/util/tween.js';
import { PERSONAGGI } from '../personaggi.js';
import { creaPersonaggio } from '../adattatori.js';
import { Mondo } from './mondo.js';
import { Comandi } from './input.js';
import { Missioni } from './missioni.js';
import { pulsante, COLORI } from './ui3d.js';
import { costruisciSala } from './sala.js';
import { leggi, scrivi, nuovaAvventura, cancellaTutto } from './salvataggio.js';
import { ZONE, SALA, INTRO, FINALE } from './contenuti.js';
import { attesa, coriandoli, sfx, music, updateEffects } from './pezzi.js';
import { scegli } from './casuale.js';

// ---------- motore ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group(); // il "giocatore": camera e mani si muovono insieme a lui
rig.add(camera); camera.position.set(0, 1.6, 0);
scena.add(rig);

const mondo = new Mondo({ scena, camera });
const comandi = new Comandi({ renderer, camera, rig, scena });
comandi.terreni.push(mondo.prato, ...Object.values(mondo.zone).map((z) => z.base));
const missioni = new Missioni({ scena, camera, comandi, mondo });

const dom = (id) => document.getElementById(id);
let evento = false;         // modalità evento: tutto aperto, si ricomincia da soli quando nessuno gioca
let stato = leggi();
let inGioco = false;

// ---------- sottotitoli (sul PC) ----------
let timerSott = 0;
function sottotitolo(nome, testo) {
  const el = dom('sottotitoli');
  el.innerHTML = '';
  const b = document.createElement('b'); b.textContent = nome + ': ';
  el.append(b, document.createTextNode(testo));
  el.hidden = false;
  timerSott = Math.max(3, testo.length * 0.07);
}

// ---------- i personaggi ----------
const personaggi = {};
const DOVE = { aibi: 'piazza', emo: 'bosco', loona: 'prato', binot: 'officina', galaxine: 'officina', tintan: 'fortezza', fred: 'sala' };
for (const [id, zonaId] of Object.entries(DOVE)) {
  const voce = PERSONAGGI.find((v) => v.id === id);
  if (!voce) { console.warn('Manca in personaggi.js:', id); continue; }
  let p;
  try { p = creaPersonaggio(voce, { scena, camera }); } catch (e) { console.warn(e); continue; }
  p.id = id;
  personaggi[id] = p;
  const zona = mondo.zone[zonaId];
  const casa = id === 'galaxine' ? zona.casa.clone().addScaledVector(zona.lato, -2.0)
    : id === 'fred' ? new THREE.Vector3(1.0, 0, -1.3) : zona.casa;
  mondo.sistema(zona, p, casa);
  p.gruppo.userData.clic = () => p.tocca();
  comandi.registra(p.gruppo);
  // ogni volta che un personaggio parla, il testo compare anche nei sottotitoli
  const parla = p.parla.bind(p);
  p.parla = (testo, ...r) => { sottotitolo(voce.nome, testo); return parla(testo, ...r); };
  p.pronto.then(() => p.gruppo.traverse((o) => { if (o.isMesh) o.castShadow = true; }));
}
const dice = (id, testo) => personaggi[id] && personaggi[id].parla(testo);

// ---------- le zone: pulsanti delle missioni ----------
const indice = (id) => ZONE.findIndex((z) => z.id === id);
function aperta(id) {
  const i = indice(id);
  return evento || i <= 0 || stato.zoneFatte.includes(ZONE[i - 1].id);
}
function provaMissione(zona) {
  if (missioni.attiva || inFinale) return;
  const id = zona.def.id;
  if (!aperta(id)) {
    sfx.bump();
    const prima = ZONE[indice(id) - 1];
    dice(zona.def.personaggio, `Prima aiutate ${prima.nome.includes('Loona') ? 'Loona' : 'i robot'} nella zona “${prima.nome}”!`);
    mondo.indica(prima.id);
    return;
  }
  sfx.click();
  missioni.avvia(zona, personaggi);
}
for (const def of ZONE) {
  const zona = mondo.zone[def.id];
  zona.bottone.userData.clic = () => provaMissione(zona);
  comandi.registra(zona.cartello);
}

// cartello della piazza: si tocca una freccia e si viaggia nella zona
function vai(id) {
  const z = mondo.zone[id];
  if (!z || missioni.attiva) return;
  if (comandi.modalita === 'ar') { if (mondo.zone.sala.__ar) { mondo.zone.sala.__ar = false; preparaModalita(); } return; }
  // si arriva un paio di metri prima della stazione, così si vede tutta la zona
  const arrivo = z.def.ciao ? z.stazione.clone().addScaledVector(z.versoPiazza, 1.8) : z.stazione;
  comandi.vaiA(arrivo, z.yaw);
  if (comandi.modalita === 'pc') { comandi.pitch = -0.12; comandi.applicaSguardo(); }
}
function preparaMappa() {
  mondo.mappa.children.slice(1).forEach((o) => mondo.mappa.remove(o));
  const voci = [...ZONE.map((z) => [z.id, `${z.emoji} ${z.nome}`, z.colore]), ['sala', `${SALA.emoji} ${SALA.nome}`, SALA.colore]];
  if (evento) voci.push(['__nuovo', '🔄 Nuovo giocatore', COLORI.grigio]);
  voci.forEach(([id, testo, colore], i) => {
    const b = pulsante(testo, () => (id === '__nuovo' ? ricomincia() : vai(id)), { larghezza: 0.62, colore, W: 768, dim: 0.95, chiaro: !aperta(id) && id !== 'sala' && id !== '__nuovo' });
    b.position.set(0, 1.75 - i * 0.16, 0.04);
    mondo.mappa.add(b);
  });
  comandi.registra(mondo.mappa);
}

// ---------- la storia ----------
const salutati = new Set();
let inFinale = false;
function aggiornaStoria() {
  stato = leggi();
  mondo.zoneFatte = stato.zoneFatte;
  mondo.mostraScintille(stato.zoneFatte);
  const fine = stato.finale || evento;
  mondo.apriSala(fine);
  if (stato.finale && !mondo.fortezzaLibera) mondo.liberaFortezza();
  if (!stato.finale && mondo.fortezzaLibera && !inFinale) mondo.chiudiFortezza();
  if (personaggi.fred) personaggi.fred.gruppo.visible = fine;
  for (const def of ZONE) {
    const z = mondo.zone[def.id];
    const ok = aperta(def.id), fatta = stato.zoneFatte.includes(def.id);
    z.bottone.userData.ridisegna(ok ? (fatta ? '↻ Rigioca' : '▶ Missione') : '🔒 Chiusa');
    z.bottone.userData.attivo(true); // anche se chiusa si può toccare: il robot spiega cosa fare
    z.bottone.material.opacity = ok ? 1 : 0.55;
  }
  const prossima = ZONE.find((z) => !stato.zoneFatte.includes(z.id));
  if (evento) mondo.indica(null);
  else if (prossima) mondo.indica(prossima.id);
  else if (!stato.salaVista) mondo.indica('sala');
  else mondo.indica(null);
  costruisciSala(mondo, {
    stato,
    racconta: (t) => dice(personaggi.fred && personaggi.fred.gruppo.visible ? 'fred' : 'aibi', t),
    giocaAncora: () => ricomincia(),
    piazza: () => vai('piazza'),
  });
  comandi.registra(mondo.ricordi);
  preparaMappa();
  aggiornaBarra();
}

missioni.alTermine = async (zona, vinta) => {
  aggiornaStoria();
  if (!vinta) return;
  if (zona.def.id === 'fortezza' && !stato.finale && !evento) { finale(); return; }
  if (zona.def.id === 'fortezza' && evento) { finale(); return; }
  const prossima = ZONE.find((z) => !stato.zoneFatte.includes(z.id));
  await attesa(2);
  if (prossima && !evento) dice(zona.def.personaggio, `Ora andate da ${personaggi[prossima.personaggio] ? PERSONAGGI.find((v) => v.id === prossima.personaggio).nome : 'un amico'}: ${prossima.nome}! Seguite la luce gialla.`);
};

async function finale() {
  inFinale = true;
  scrivi((s) => { s.finale = true; });
  stato = leggi();
  mondo.liberaFortezza();
  music.start();
  const zona = mondo.zone.fortezza, fred = personaggi.fred, tintan = personaggi.tintan;
  tintan && tintan.fai('amico');
  // Fred arriva volando dallo spazio
  if (fred) {
    fred.gruppo.visible = true;
    const arrivo = zona.casa.clone().addScaledVector(zona.lato, -1.6);
    mondo.sistema(zona, fred, arrivo);
    fred.fai('vola');
    await attesa(3, (p) => { fred.gruppo.position.y = (1 - p) * 9; fred.gruppo.rotation.y += 0.05; });
    mondo.sistema(zona, fred, arrivo);
    fred.fai('ciao');
  }
  coriandoli(zona.gruppo, new THREE.Vector3(0, 2.5, 0), 160);
  sfx.applause && sfx.applause();
  for (const [chi, testo] of FINALE) {
    if (chi === 'aibi' && personaggi.aibi) { mondo.sistema(zona, personaggi.aibi, zona.casa.clone().addScaledVector(zona.lato, 0.9).addScaledVector(zona.versoPiazza, 0.6)); }
    dice(chi, testo);
    await attesa(Math.max(3, testo.length * 0.07));
  }
  for (const p of Object.values(personaggi)) p.festa && p.festa();
  await attesa(4);
  music.stop();
  // tutti tornano a casa, Fred va nella sala
  if (personaggi.aibi) mondo.sistema(mondo.zone.piazza, personaggi.aibi);
  if (fred) mondo.sistema(mondo.zone.sala, fred, new THREE.Vector3(1.0, 0, -1.3));
  inFinale = false;
  aggiornaStoria();
}

async function intro() {
  const turno = ++turnoIntro;
  for (const [chi, testo] of INTRO) {
    if (turno !== turnoIntro) return;
    dice(chi, testo);
    await attesa(Math.max(3, testo.length * 0.07));
  }
}
let turnoIntro = 0;

function ricomincia() {
  if (missioni.attiva) missioni.chiudi(false);
  nuovaAvventura();
  salutati.clear();
  aggiornaStoria();
  vai('piazza');
  intro();
}

// ---------- avvicinandosi a una zona, il suo robot saluta ----------
let ultimaZona = null;
function controllaZona() {
  const id = mondo.zonaVicina;
  if (id === ultimaZona) return;
  ultimaZona = id;
  if (!id || missioni.attiva || inFinale || salutati.has(id)) return;
  salutati.add(id);
  if (id === 'sala') {
    if (stato.finale || evento) {
      dice('fred', 'Benvenuti nella Sala dei ricordi! Ecco cosa abbiamo fatto insieme. Toccate un ricordo per riascoltarlo.');
      if (!stato.salaVista) { scrivi((s) => { s.salaVista = true; }); stato = leggi(); mondo.indica(null); }
    } else dice('aibi', 'La Sala dei ricordi è chiusa: prima recuperate tutte le scintille!');
    return;
  }
  const def = ZONE.find((z) => z.id === id);
  if (!def) return;
  if (stato.zoneFatte.includes(id)) dice(def.personaggio, 'Grazie ancora! Se volete, possiamo rigiocare: sarà diverso!');
  else if (aperta(id)) dice(def.personaggio, def.ciao[0] + ' Toccate “Missione”!');
  else dice(def.personaggio, 'Ciao! Venite da me dopo aver aiutato gli altri robot.');
}

// ---------- i robot si muovono da soli quando sei vicino ----------
const MOSSE = { emo: ['balla', 'gira', 'salta'], loona: ['salta', 'gira'], aibi: ['gira', 'salta'], tintan: ['corre', 'ride', 'dispetto'], fred: ['ciao', 'pollice', 'danza'] };
let prossimaMossa = 4;
function vitaDeiRobot(dt) {
  prossimaMossa -= dt;
  if (prossimaMossa > 0 || missioni.attiva || inFinale) return;
  prossimaMossa = 5 + Math.random() * 5;
  const piedi = comandi.piedi();
  const vicini = Object.values(personaggi).filter((p) => p.gruppo.visible && p.gruppo.getWorldPosition(new THREE.Vector3()).distanceTo(piedi) < 9);
  if (!vicini.length) return;
  const p = scegli(vicini);
  let mosse = MOSSE[p.id];
  if (p.id === 'tintan' && mondo.fortezzaLibera) mosse = ['amico', 'ride'];
  if (mosse) p.fai(scegli(mosse)); else p.tocca();
}

// ---------- visore: VR e realtà mista ----------
async function entra(tipo) {
  if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
  sfx.unlock();
  const sessione = await navigator.xr.requestSession(tipo, { optionalFeatures: ['local-floor', 'hand-tracking'] });
  comandi.modalita = tipo === 'immersive-ar' ? 'ar' : 'vr';
  renderer.xr.setSession(sessione);
  preparaModalita();
  sessione.addEventListener('end', () => { comandi.modalita = 'pc'; preparaModalita(); });
}
function preparaModalita() {
  const ar = comandi.modalita === 'ar';
  if (missioni.attiva) missioni.chiudi(false);
  mondo.cielo.visible = !ar; mondo.acqua.visible = !ar;
  scena.fog = ar ? null : (scena.fog || new THREE.Fog(0xe4f3ff, 25, 85));
  mondo.scena.fog = scena.fog;
  // realtà mista: l'isola diventa un plastico sul tavolo; si tocca una zona per giocare a grandezza naturale
  const SCALA_AR = 0.025; // l'isola (44 m) diventa un plastico di poco più di un metro
  mondo.isola.scale.setScalar(ar ? SCALA_AR : 1);
  mondo.isola.position.set(0, ar ? 0.72 : 0, ar ? -0.85 : 0);
  mondo.volanti.visible = !ar;
  mondo.matLucciole.size = ar ? 0.12 * SCALA_AR : 0.12;
  for (const def of [...ZONE, SALA]) {
    const z = mondo.zone[def.id];
    z.base.userData.clic = ar ? (def.id === 'sala' ? () => apriSalaAR() : () => provaMissione(z)) : undefined;
    z.base.userData.terreno = !ar;
    if (ar) comandi.registra(z.gruppo);
  }
  // sul plastico: cartellini grandi sopra le zone, si toccano per giocare
  etichetteAR.clear();
  etichetteAR.visible = ar;
  if (ar) {
    mondo.isola.updateMatrixWorld(true);
    for (const def of [...ZONE, SALA]) {
      const z = mondo.zone[def.id];
      const b = pulsante(`${def.emoji} ${def.nome}`, def.id === 'sala' ? () => apriSalaAR() : () => provaMissione(z), { larghezza: 0.26, colore: def.colore, W: 768, dim: 1.0, chiaro: def.id !== 'sala' && !aperta(def.id) });
      b.position.copy(z.centro).applyMatrix4(mondo.isola.matrixWorld); b.position.y += 0.3;
      b.lookAt(0, 1.4, 0.3);
      etichetteAR.add(b);
    }
    comandi.registra(etichetteAR);
  }
  comandi.teletrasporto = !ar;
  rig.position.set(0, 0, ar ? 0 : 3.4); rig.rotation.set(0, 0, 0);
  if (comandi.modalita === 'pc') { camera.position.set(0, 1.6, 0); comandi.yaw = 0; comandi.pitch = -0.12; comandi.applicaSguardo(); }
  else { camera.rotation.set(0, 0, 0); }
  aggiornaBarra();
}
const etichetteAR = new THREE.Group(); scena.add(etichetteAR);
function apriSalaAR() {
  etichetteAR.visible = false;
  // nella realtà mista la sala si visita "da fuori": Fred racconta il riepilogo
  if (!(stato.finale || evento)) { dice('aibi', 'La Sala dei ricordi si apre alla fine!'); return; }
  mondo.isola.scale.setScalar(1); mondo.isola.position.set(0, 0, 0);
  mondo.matLucciole.size = 0.12;
  const s = mondo.zone.sala.centro;
  mondo.isola.position.set(-s.x, 0, -s.z); // la sala intorno a chi gioca, a grandezza naturale
  comandi.teletrasporto = false;
  dice('fred', 'Benvenuti nella Sala dei ricordi! Toccate “Piazza” per tornare al plastico.');
  mondo.zone.sala.__ar = true;
}

// ---------- barra e menu (PC) ----------
function aggiornaBarra() {
  dom('barra').hidden = !inGioco;
  dom('bProssima').hidden = evento || !mondo.faro.visible;
}
async function inizia(modo, dove) {
  sfx.unlock();
  evento = modo === 'evento';
  if (modo === 'nuova' || modo === 'evento') nuovaAvventura();
  else scrivi((s) => { s.iniziata = true; });
  dom('menu').hidden = true;
  inGioco = true;
  salutati.clear();
  aggiornaStoria();
  vai('piazza');
  if (modo !== 'continua' || !stato.zoneFatte.length) intro();
  else dice('aibi', 'Bentornati! Continuiamo da dove eravamo rimasti.');
  if (dove === 'vr') await entra('immersive-vr').catch((e) => console.warn(e));
  if (dove === 'ar') await entra('immersive-ar').catch((e) => console.warn(e));
}
function mostraMenu() {
  if (renderer.xr.isPresenting) return;
  if (missioni.attiva) missioni.chiudi(false);
  stato = leggi();
  dom('bContinua').hidden = !stato.iniziata;
  dom('menu').hidden = false;
  inGioco = false;
  aggiornaBarra();
}
let dove = 'pc';
document.querySelectorAll('[data-dove]').forEach((b) => (b.onclick = () => {
  dove = b.dataset.dove;
  document.querySelectorAll('[data-dove]').forEach((x) => x.classList.toggle('scelto', x === b));
}));
dom('bContinua').onclick = () => inizia('continua', dove);
dom('bNuova').onclick = () => inizia('nuova', dove);
dom('bEvento').onclick = () => inizia('evento', dove);
dom('bCancella').onclick = () => { if (confirm('Cancellare tutti i progressi salvati su questo dispositivo?')) { cancellaTutto(); mostraMenu(); } };
dom('bMenu').onclick = mostraMenu;
dom('bProssima').onclick = () => { const p = ZONE.find((z) => !stato.zoneFatte.includes(z.id)); vai(p ? p.id : 'sala'); };
dom('bVR').onclick = () => entra('immersive-vr');
dom('bAR').onclick = () => entra('immersive-ar');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { dom('bVR').hidden = !ok; dom('dVR').disabled = !ok; }).catch(() => {});
  navigator.xr.isSessionSupported('immersive-ar').then((ok) => { dom('bAR').hidden = !ok; dom('dAR').disabled = !ok; }).catch(() => {});
}
mostraMenu();

// ---------- ciclo ----------
const orologio = new THREE.Clock();
const piedi = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, orologio.getDelta());
  const now = performance.now() / 1000;
  updateTweens(dt);
  updateEffects(dt);
  comandi.update(dt);
  comandi.piedi(piedi);
  // nella realtà mista l'ambiente non cambia (si vede la stanza)
  const dentro = comandi.modalita === 'ar' ? piedi.set(0, 0, 0) : piedi;
  mondo.update(dt, now, dentro);
  missioni.update(dt, now);
  for (const p of Object.values(personaggi)) { try { p.update(dt, now); } catch (e) { console.warn(e); } }
  if (inGioco && comandi.modalita !== 'ar') { controllaZona(); vitaDeiRobot(dt); }
  // sottotitoli
  if (timerSott > 0) { timerSott -= dt; if (timerSott <= 0) dom('sottotitoli').hidden = true; }
  // modalità evento: se nessuno tocca niente per 90 secondi si ricomincia da capo, con missioni nuove
  // (durante una missione si aspetta di più: nei giochi di movimento si tocca con le mani, senza premere niente)
  if (evento && inGioco && performance.now() - comandi.ultimoInput > (missioni.attiva ? 240000 : 90000)) { comandi.ultimoInput = performance.now(); ricomincia(); }
  renderer.render(scena, camera);
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// per le prove automatiche e per chi vuole curiosare dalla console
// avanza il tempo del gioco di "sec" secondi (le prove automatiche sono lente)
function avanza(sec) { for (let t = 0; t < sec; t += 0.05) { updateTweens(0.05); updateEffects(0.05); missioni.update(0.05, performance.now() / 1000 + t); for (const p of Object.values(personaggi)) p.update(0.05, performance.now() / 1000 + t); } }
window.__av = { avanza, modalitaProva: (m) => { comandi.modalita = m; preparaModalita(); }, mondo, comandi, missioni, personaggi, camera, rig, renderer, scena, vai, inizia, finale, ricomincia, provaMissione, stato: () => leggi(), zone: mondo.zone };
