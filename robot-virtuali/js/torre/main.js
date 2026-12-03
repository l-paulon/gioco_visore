// LA TORRE DEI ROBOT – avvio, ascensore, storia, modalità (PC, VR, realtà mista) ed evento.
import * as THREE from 'three';
import { updateTweens, updateEffects, wait } from '../esterni.js';
import { Torre, CENTRO, RAGGIO } from './torre.js';
import { Comandi } from '../motore/comandi.js';
import { pannello, pulsante, scrittaVolante, COLORI } from '../motore/ui3d.js';
import { sblocca, sfx } from '../motore/suoni.js';
import { leggi, scrivi, nuovaPartita, cancellaTutto, superato, livello, vinto } from '../motore/salvataggio.js';
import { RobotLaboratorio } from '../robot/laboratorio.js';
import { INTRO, PIANI, TETTO } from './testi.js';
import * as pianoEmo from './piani/emo.js';
import * as pianoLoona from './piani/loona.js';
import * as pianoAibi from './piani/aibi.js';
import * as pianoTintan from './piani/tintan.js';
import * as pianoTetto from './piani/tetto.js';

// niente voce sintetica, da nessuna parte (i robot del laboratorio la userebbero)
try { window.speechSynthesis.speak = () => {}; } catch { /* niente */ }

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
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 600);
const rig = new THREE.Group(); rig.add(camera); camera.position.set(0, 1.6, 0); scena.add(rig);

const NOMI_PIANI = ['Piano terra', ...PIANI.map((p) => `${p.numero} · ${p.nome}`), `${TETTO.numero} · ${TETTO.nome}`];
const torre = new Torre(scena, PIANI.length + 2);
const comandi = new Comandi({ renderer, camera, rig, scena });
comandi.terreni.push(...torre.piani.map((p) => p.pavimento));
// sul PC si resta dentro la stanza
comandi.limita = (pos) => {
  const d = new THREE.Vector2(pos.x - CENTRO.x, pos.z - CENTRO.z);
  if (d.length() > RAGGIO - 0.5) { d.setLength(RAGGIO - 0.5); pos.x = CENTRO.x + d.x; pos.z = CENTRO.z + d.y; }
};
const dom = (id) => document.getElementById(id);
let evento = false, inGioco = false, pianoAttuale = 0, inViaggio = false;

// ---------- sottotitoli (PC) e "radio" di Galaxine (anche nel visore) ----------
let timerSott = 0;
function sottotitolo(nome, testo) {
  const el = dom('sottotitoli'); el.innerHTML = '';
  const b = document.createElement('b'); b.textContent = nome + ': ';
  el.append(b, document.createTextNode(testo)); el.hidden = false;
  timerSott = Math.max(3, testo.length * 0.07);
}
const collega = (r) => { r.alParlare = sottotitolo; return r; };
const radioPannello = new THREE.Group(); radioPannello.position.set(-0.95, 0, -1.45); radioPannello.rotation.y = 0.45; torre.ascensore.add(radioPannello);
let timerRadio = 0;
function radio(testo) {
  radioPannello.clear();
  const p = pannello({ titolo: '📻 Galaxine', testo, larghezza: 0.75, colore: '#0f9b8e', dim: 0.85 });
  p.position.set(0, 1.85, 0); radioPannello.add(p);
  timerRadio = Math.max(6, testo.length * 0.09);
  sottotitolo('📻 Galaxine', testo);
  sfx.clic();
}

// ---------- personaggi del laboratorio ----------
const personaggi = {
  // (gli effetti di Binot e Galaxine, come gli sbuffi d'aria, stanno nell'atrio: così salgono con la torre)
  binot: collega(new RobotLaboratorio('binot', { scena: torre.piani[0].arredi, camera, altezza: 0.95 })),
  galaxine: collega(new RobotLaboratorio('galaxine', { scena: torre.piani[0].arredi, camera, altezza: 0.95 })),
  fred: collega(new RobotLaboratorio('fred', { scena, camera, altezza: 1.0 })),
  tintan: collega(new RobotLaboratorio('tintan', { scena, camera, altezza: 1.15 })),
};

// ---------- piano terra (atrio) ----------
const atrio = torre.piani[0].arredi;
function preparaAtrio() {
  const pav = new THREE.Mesh(new THREE.CircleGeometry(4.85, 48), new THREE.MeshStandardMaterial({ color: 0xe8eefc, roughness: 0.7 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0.008, -3.4); atrio.add(pav);
  const insegna = pannello({ titolo: 'La torre dei robot', testo: 'Laboratorio di robotica · 5 piani', larghezza: 3.2, colore: COLORI.viola, dim: 1.2 });
  insegna.position.set(0, 3.2, -7.9); atrio.add(insegna);
  // la bacheca con i piani
  const bacheca = pannello({ titolo: 'Piani', testo: PIANI.map((p) => `${p.numero}. ${p.nome}`).join('\n') + `\n${TETTO.numero}. ${TETTO.nome}`, larghezza: 1.1, colore: COLORI.blu, dim: 0.85 });
  bacheca.position.set(-2.9, 1.7, -5.6); bacheca.lookAt(0, 1.7, -1); atrio.add(bacheca);
  const banco = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  banco.position.set(0, 0.475, -4.4); banco.castShadow = true; atrio.add(banco);
  for (const [x, z] of [[-3.6, -1.2], [3.6, -1.2], [3.2, -6.4]]) {
    const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0xff9a3d })); vaso.position.set(x, 0.25, z);
    const pianta = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({ color: 0x5fb35f, flatShading: true })); pianta.position.set(x, 0.85, z);
    atrio.add(vaso, pianta);
  }
  const { binot, galaxine } = personaggi;
  atrio.add(binot.gruppo, galaxine.gruppo);
  binot.gruppo.position.set(-1.25, 0, -2.4); galaxine.gruppo.position.set(1.25, 0, -2.4);
  for (const r of [binot, galaxine]) {
    r.pronto.then(() => r.guarda(new THREE.Vector3(0, 0, 0)));
    r.gruppo.userData.clic = () => r.robot && r.fai(r.azioni[Math.floor(Math.random() * r.azioni.length)]);
    comandi.registra(r.gruppo);
  }
}
preparaAtrio();
let turnoIntro = 0;
async function intro() {
  const t = ++turnoIntro;
  await Promise.all([personaggi.binot.pronto, personaggi.galaxine.pronto]);
  for (const [chi, testo] of INTRO) {
    if (t !== turnoIntro || pianoAttuale !== 0) return;
    personaggi[chi].dici(testo, Math.max(4, testo.length * 0.075));
    await wait(Math.max(4, testo.length * 0.075));
  }
}

// ---------- i piani ----------
const MODULI = [null, pianoEmo, pianoLoona, pianoAibi, pianoTintan, pianoTetto];
const piani = [];
for (let k = 1; k < MODULI.length; k++) {
  const id = k <= PIANI.length ? PIANI[k - 1].id : 'tetto';
  const ctx = {
    id, stanza: torre.piani[k].arredi, scena, camera, comandi, personaggi, collega, radio,
    superato: false,
    livello: (sfida) => livello(sfida),
    stato: () => leggi(),
    registra: (o) => comandi.registra(o),
    mani: () => comandi.mani(),
    sguardoPC: (p) => { if (comandi.modalita === 'pc') { comandi.pitch = p; comandi.applicaSguardo(); } },
    scritta: (testo, posLocale, colore) => { const p = torre.piani[k].arredi.localToWorld(posLocale.clone()); scritte.push(scrittaVolante(scena, testo, p, colore)); },
    // punto davanti agli occhi (per mostrare le maschere ad AIBI)
    davantiAgliOcchi: (d = 0.45) => { const p = new THREE.Vector3(0, 0, -d).applyMatrix4(camera.matrixWorld); return p; },
    // dove tiene la palla chi gioca: la mano destra nel visore, davanti a destra sul PC (nello spazio di "rispetto")
    posizioneMano: (rispetto) => {
      const m = comandi.mani();
      const p = m.length ? m[m.length - 1].clone() : new THREE.Vector3(0.25, -0.25, -0.55).applyMatrix4(camera.matrixWorld);
      return rispetto.worldToLocal(p);
    },
    fine: (stelle) => pianoSuperato(k, id, stelle),
  };
  piani[k] = { ctx, gioco: MODULI[k].crea(ctx), id };
}
const scritte = [];

function pianoAperto(k) {
  if (evento || k === 0) return true;
  if (k === MODULI.length - 1) return superato('tintan');
  return k === 1 || superato(PIANI[k - 2].id);
}
function pianoSuperato(k, id, stelle) {
  if (id !== 'tetto') {
    const nuovo = !superato(id);
    vinto(id, stelle, [id]);
    sfx.scintilla();
    const prossimo = NOMI_PIANI[k + 1];
    setTimeout(() => radio(`${'⭐'.repeat(stelle)} Bravissimi! ${nuovo ? 'Il piano è libero. ' : ''}Prendete l’ascensore: prossimo piano, ${prossimo}.`), 4500);
  }
  aggiornaPulsantiera();
}

// ---------- ascensore ----------
const pulsanti = new THREE.Group(); torre.pulsantiera.add(pulsanti);
function aggiornaPulsantiera() {
  pulsanti.clear();
  const titolo = pannello({ titolo: 'Ascensore', larghezza: 0.55, colore: '#3d4560', dim: 0.8 });
  titolo.position.y = 1.85; pulsanti.add(titolo);
  NOMI_PIANI.forEach((nome, k) => {
    const aperto = pianoAperto(k), qui = k === pianoAttuale;
    const fatto = k > 0 && k <= PIANI.length && superato(PIANI[k - 1].id);
    const b = pulsante((qui ? '● ' : aperto ? '' : '🔒 ') + nome + (fatto ? ' ✓' : ''), () => vaiAlPiano(k),
      { larghezza: 0.58, colore: qui ? COLORI.verde : PIANI[k - 1]?.colore || (k ? COLORI.giallo : COLORI.blu), W: 900, dim: 0.95, chiaro: !aperto });
    b.position.y = 1.68 - (NOMI_PIANI.length - 1 - k) * 0.105; // il tetto in alto, il piano terra in basso
    if (!aperto) b.material.opacity = 0.55;
    pulsanti.add(b);
  });
  const aiuto = pulsante('💡 Chiedi a Galaxine', chiediAiuto, { larghezza: 0.58, colore: '#0f9b8e', W: 900, dim: 0.95 });
  aiuto.position.y = 1.68 - NOMI_PIANI.length * 0.105 - 0.02; pulsanti.add(aiuto);
  const g = piani[pianoAttuale];
  if (g && g.ctx.superato && g.gioco.rigioca) {
    const r = pulsante('↻ Rigioca questo piano', () => { g.gioco.rigioca(); aggiornaPulsantiera(); }, { larghezza: 0.58, colore: COLORI.viola, W: 900, dim: 0.95, chiaro: true });
    r.position.y = aiuto.position.y - 0.11; pulsanti.add(r);
  }
  comandi.registra(torre.pulsantiera);
  torre.lucePedana.color.set(pianoAperto(pianoAttuale + 1) && pianoAttuale < NOMI_PIANI.length - 1 ? 0x7dffb0 : 0x7df9ff);
}
function chiediAiuto() {
  const g = piani[pianoAttuale];
  if (!g) return radio(pianoAttuale === 0 ? 'Toccate il piano 1 sulla pulsantiera dell’ascensore. Per spostarvi nella stanza puntate il pavimento.' : '');
  radio(g.gioco.aiuto());
}
async function vaiAlPiano(k) {
  if (inViaggio || k === pianoAttuale) return;
  if (!pianoAperto(k)) {
    sfx.sbagliato();
    radio(k === MODULI.length - 1 ? 'Il tetto si apre quando Tintan torna buono.' : `Prima bisogna liberare il piano ${k - 1}!`);
    return;
  }
  inViaggio = true; sfx.porta();
  const vecchio = piani[pianoAttuale];
  if (vecchio && vecchio.gioco.esci) vecchio.gioco.esci();
  comandi.suTerreno = null;
  comandi.vaiA(new THREE.Vector3(0, 0, 0), 0);
  if (comandi.modalita === 'pc') { comandi.pitch = -0.12; comandi.applicaSguardo(); }
  comandi.teletrasporto = false;
  const ar = comandi.modalita === 'ar';
  if (ar) for (const p of torre.piani) p.arredi.visible = false;
  sfx.ascensore(Math.min(6, 2.4 * Math.abs(k - pianoAttuale)));
  await torre.vaiAlPiano(k);
  pianoAttuale = k;
  if (ar) torre.piani.forEach((p, i) => (p.arredi.visible = i === k));
  comandi.teletrasporto = !ar;
  inViaggio = false;
  entraNelPiano();
}
// luce di ogni piano: la sala della musica e quella dei server sono buie
const LUCE = [1.5, 0.35, 1.5, 1.4, 0.45, 1.7];
function entraNelPiano() {
  const g = piani[pianoAttuale];
  torre.emi.intensity = LUCE[pianoAttuale]; torre.sole.intensity = LUCE[pianoAttuale] * 0.8;
  aggiornaPulsantiera();
  dom('piano').textContent = NOMI_PIANI[pianoAttuale];
  if (!g) return;
  g.ctx.superato = g.id !== 'tetto' && superato(g.id);
  g.gioco.entra();
  if (g.id === 'tetto') { g.gioco.giaUsato = true; scrivi((s) => { s.finale = true; }); }
}

// ---------- partita ----------
function ricomincia(tipo) {
  if (tipo !== 'continua') nuovaPartita();
  for (const g of piani) if (g && g.gioco.esci) g.gioco.esci();
  comandi.suTerreno = null;
  torre.vaiSubito(0); pianoAttuale = 0;
  comandi.vaiA(new THREE.Vector3(0, 0, 0), 0);
  // i personaggi tornano al loro posto
  atrio.add(personaggi.binot.gruppo, personaggi.galaxine.gruppo);
  personaggi.binot.gruppo.position.set(-1.25, 0, -2.4); personaggi.galaxine.gruppo.position.set(1.25, 0, -2.4);
  personaggi.fred.gruppo.parent && personaggi.fred.gruppo.parent.remove(personaggi.fred.gruppo);
  // il tetto ricomincia da capo (i piani si preparano quando ci si arriva)
  const t = piani[piani.length - 1];
  if (t.gioco.giaUsato) { t.ctx.stanza.clear(); t.gioco = pianoTetto.crea(t.ctx); }
  entraNelPiano();
  if (tipo === 'continua' && Object.keys(leggi().piani).length) radio('Bentornati! L’ascensore vi porta ai piani che avete già liberato.');
  else intro();
}

// ---------- visore: VR e realtà mista ----------
async function entra(tipo) {
  if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
  sblocca();
  const sessione = await navigator.xr.requestSession(tipo, { optionalFeatures: ['local-floor', 'hand-tracking'] });
  comandi.modalita = tipo === 'immersive-ar' ? 'ar' : 'vr';
  renderer.xr.setSession(sessione);
  preparaModalita();
  sessione.addEventListener('end', () => { comandi.modalita = 'pc'; preparaModalita(); });
}
function preparaModalita() {
  const ar = comandi.modalita === 'ar';
  // realtà mista: niente muri, cielo e paesaggio. Restano i robot e le cose del piano, nella stanza vera.
  torre.cielo.visible = !ar; torre.paesaggio.visible = !ar;
  scena.fog = ar ? null : new THREE.Fog(0xdff1ff, 60, 260);
  torre.gruppo.children.forEach((o) => { if (o !== torre.paesaggio && !torre.piani.some((p) => p.gruppo === o)) o.visible = !ar; });
  for (const p of torre.piani) {
    p.muri.visible = !ar;
    p.gruppo.children.forEach((o) => { if (o !== p.arredi && o !== p.muri) o.visible = !ar; });
    p.arredi.visible = !ar || p.k === pianoAttuale;
  }
  comandi.teletrasporto = !ar && !inViaggio;
  rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
  if (comandi.modalita === 'pc') { camera.position.set(0, 1.6, 0); comandi.yaw = 0; comandi.pitch = -0.12; comandi.applicaSguardo(); }
  aggiornaBarra();
}

// ---------- menu e barra (PC) ----------
function aggiornaBarra() { dom('barra').hidden = !inGioco; }
async function inizia(modo, dove) {
  sblocca();
  evento = modo === 'evento';
  dom('menu').hidden = true; inGioco = true;
  ricomincia(modo === 'continua' ? 'continua' : 'nuova');
  aggiornaBarra();
  if (dove === 'vr') await entra('immersive-vr').catch((e) => console.warn(e));
  if (dove === 'ar') await entra('immersive-ar').catch((e) => console.warn(e));
}
function mostraMenu() {
  if (renderer.xr.isPresenting) return;
  dom('bContinua').hidden = !leggi().iniziata;
  dom('menu').hidden = false; inGioco = false; aggiornaBarra();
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
dom('bAiuto').onclick = chiediAiuto;
dom('bVR').onclick = () => entra('immersive-vr');
dom('bAR').onclick = () => entra('immersive-ar');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { dom('bVR').hidden = !ok; dom('dVR').disabled = !ok; }).catch(() => {});
  navigator.xr.isSessionSupported('immersive-ar').then((ok) => { dom('bAR').hidden = !ok; dom('dAR').disabled = !ok; }).catch(() => {});
}
aggiornaPulsantiera();
mostraMenu();

// ---------- ciclo ----------
const orologio = new THREE.Clock();
function passo(dt, now) {
  updateTweens(dt); updateEffects(dt);
  comandi.update(dt);
  torre.update(dt, now);
  for (const r of Object.values(personaggi)) r.update(dt, now);
  // si aggiornano solo il piano attuale e quelli accanto
  for (let k = Math.max(1, pianoAttuale - 1); k <= Math.min(piani.length - 1, pianoAttuale + 1); k++) piani[k].gioco.update(dt, now);
  for (let i = scritte.length - 1; i >= 0; i--) if (scritte[i].userData.anima(dt)) scritte.splice(i, 1);
  if (timerRadio > 0) { timerRadio -= dt; if (timerRadio <= 0) radioPannello.clear(); }
  if (timerSott > 0) { timerSott -= dt; if (timerSott <= 0) dom('sottotitoli').hidden = true; }
}
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, orologio.getDelta()), now = performance.now() / 1000;
  passo(dt, now);
  // modalità evento: dopo 3 minuti senza toccare niente si ricomincia da capo per il visitatore dopo
  if (evento && inGioco && !inViaggio && performance.now() - comandi.ultimoInput > 180000) { comandi.ultimoInput = performance.now(); ricomincia('nuova'); }
  renderer.render(scena, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// per le prove automatiche
window.__tv = {
  torre, comandi, camera, rig, scena, renderer, piani, personaggi, vaiAlPiano, ricomincia, radio, stato: () => leggi(),
  avanza(sec) { for (let t = 0; t < sec; t += 0.05) passo(0.05, performance.now() / 1000 + t); },
  modalita(m) { comandi.modalita = m; preparaModalita(); },
};
