// SIMULATORE: EMO, Loona e AIBI alla loro grandezza vera, su un banco di scuola.
// Si provano i loro sensori come con i robot veri: carezze, musica, saluto (telecamera), emozioni,
// palla (Loona) e comandi di movimento, con il sensore che li ferma sul bordo del tavolo.
import * as THREE from 'three';
import { updateTweens, updateEffects, animate } from '../esterni.js';
import { creaRobot, INFO } from '../robot/simulato.js';
import { Comandi } from '../motore/comandi.js';
import { pannello, pulsante, COLORI } from '../motore/ui3d.js';
import { sblocca, sfx, ritmo } from '../motore/suoni.js';
import { SENSORI } from './sensori.js';

try { window.speechSynthesis.speak = () => {}; } catch { /* niente */ }
const tipo = ['emo', 'loona', 'aibi'].includes(new URLSearchParams(location.search).get('robot')) ? new URLSearchParams(location.search).get('robot') : 'emo';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);
const scena = new THREE.Scene();
scena.background = new THREE.Color(0xeaf3ff);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 100);
const rig = new THREE.Group(); rig.add(camera); camera.position.set(0, 1.6, 0); scena.add(rig);
scena.add(new THREE.HemisphereLight(0xffffff, 0xc8b89a, 1.6));
const sole = new THREE.DirectionalLight(0xffffff, 1.4); sole.position.set(1, 3, 1); sole.castShadow = true;
sole.shadow.mapSize.set(1024, 1024); sole.shadow.bias = -0.0003; sole.shadow.normalBias = 0.01;
Object.assign(sole.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.5, far: 6 });
sole.target.position.set(0, 0.75, -0.6); scena.add(sole, sole.target);

// aula: pavimento, muro, banco
const pav = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: 0xd9c7a8, roughness: 0.9 }));
pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; pav.userData.terreno = true; scena.add(pav);
const muro = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.MeshStandardMaterial({ color: 0xf5efe3 })); muro.position.set(0, 2, -2.4); scena.add(muro);
const TAV = { x: 0, y: 0.75, z: -0.6, w: 1.4, d: 0.8 };
const banco = new THREE.Group(); banco.position.set(TAV.x, 0, TAV.z); scena.add(banco);
const piano = new THREE.Mesh(new THREE.BoxGeometry(TAV.w, 0.04, TAV.d), new THREE.MeshStandardMaterial({ color: 0xd8b48a, roughness: 0.6 }));
piano.position.y = TAV.y - 0.02; piano.receiveShadow = true; piano.castShadow = true; banco.add(piano);
for (const [x, z] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, TAV.y - 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x5a5f6e })); g.position.set(x, (TAV.y - 0.04) / 2, z); banco.add(g);
}

// il robot
const robot = creaRobot(tipo);
robot.gruppo.position.set(0, TAV.y, 0); banco.add(robot.gruppo);
robot.alParlare = (n, t) => { const el = document.getElementById('sottotitoli'); el.textContent = n + ': ' + t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => (el.hidden = true), Math.max(3000, t.length * 70)); };

// ---------- azioni (i "sensori") ----------
const PASSO = 0.07;
let occupato = false;
async function muovi(cmd) {
  if (occupato) return; occupato = true;
  const g = robot.gruppo, r = robot.robot;
  if (cmd === 'avanti') {
    const dir = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
    const a = g.position.clone().addScaledVector(dir, PASSO * 2);
    // sensore di bordo: se il passo lo porterebbe giù dal tavolo, si ferma
    if (Math.abs(a.x) > TAV.w / 2 - 0.08 || Math.abs(a.z) > TAV.d / 2 - 0.08) {
      robot.espressione('surprised', 1.5); sfx.sbagliato();
      robot.dici({ emo: 'Uh! Il bordo! Mi fermo.', loona: 'Woof! Qui si cade!', aibi: 'Bordo rilevato: mi fermo.' }[tipo], 2.5);
      await animate(0.3, (t) => (r.body.rotation.x = Math.sin(t * Math.PI) * 0.25)); r.body.rotation.x = 0;
    } else {
      const da = g.position.clone(); r.moving = true;
      await animate(0.6, (t) => g.position.lerpVectors(da, a, t)); r.moving = false;
    }
  } else {
    const r0 = g.rotation.y, d = cmd === 'sinistra' ? Math.PI / 2 : -Math.PI / 2;
    await animate(0.5, (t) => (g.rotation.y = r0 + d * t));
  }
  occupato = false;
}
const EMOZIONI = [['happy', '😊'], ['sad', '😢'], ['surprised', '😮'], ['love', '😍'], ['arrabbiato', '😠']];
let nEm = 0;
const AZIONI = [
  ['✋ Accarezza', () => robot.accarezzato()],
  ['🎵 Musica', () => { sfx.clic(); ritmo([1, 0, 1, 0, 1, 1, 0, 1], 'cassa'); robot.dici('♪ Che bella musica!', 2); robot.balla(2.2); }],
  ['👋 Saluta', () => { robot.contento(); robot.dici({ emo: 'Ciao! Ti ho visto con la telecamera!', loona: 'Woof! Ciao amico!', aibi: 'Ciao! Ho riconosciuto la tua faccia.' }[tipo], 3); }],
  ['😊 Mostra un’emozione', () => { const [e, s] = EMOZIONI[nEm++ % EMOZIONI.length]; robot.espressione(e, 3); robot.dici(`Ti vedo così: ${s}. Mi sento come te!`, 3); }],
  ['⬆ Avanti', () => muovi('avanti')], ['↶ Sinistra', () => muovi('sinistra')], ['↷ Destra', () => muovi('destra')],
  ['🔄 Torna al centro', () => { robot.gruppo.position.set(0, TAV.y, 0); robot.gruppo.rotation.y = 0; }],
];
// AIBI non cammina: niente comandi di movimento
if (!SENSORI[tipo].movimento) AZIONI.splice(4, 4);
if (tipo === 'loona') AZIONI.splice(4, 0, ['🎾 Palla', async () => {
  if (occupato) return; occupato = true;
  const p = new THREE.Vector3((Math.random() - 0.5) * (TAV.w - 0.3), TAV.y, (Math.random() - 0.5) * (TAV.d - 0.3));
  palla.position.copy(p).setY(TAV.y + 0.02); palla.visible = true; sfx.lancio();
  robot.dici('Woof! La palla!', 1.5);
  await robot.vaiA(new THREE.Vector3(p.x, TAV.y, p.z), 0.4);
  palla.visible = false; robot.contento(); occupato = false;
}]);
const palla = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff3b5c })); palla.visible = false; banco.add(palla);

// pulsanti 3D (funzionano anche nel visore) su una lavagnetta dietro al banco
const comandi = new Comandi({ renderer, camera, rig, scena });
comandi.terreni.push(pav);
const lavagna = new THREE.Group(); lavagna.position.set(0, 0, -1.25); scena.add(lavagna);
const titolo = pannello({ titolo: `${INFO[tipo].nome} · simulatore`, testo: SENSORI[tipo].intro, larghezza: 1.3, colore: INFO[tipo].colore, dim: 0.8 });
titolo.position.y = 1.85; lavagna.add(titolo);
AZIONI.forEach(([t, f], i) => {
  const b = pulsante(t, () => { sblocca(); f(); }, { larghezza: 0.4, colore: i >= 4 ? COLORI.blu : INFO[tipo].colore, W: 700, dim: 1.0 });
  b.position.set(((i % 3) - 1) * 0.43, 1.45 - Math.floor(i / 3) * 0.12, 0); lavagna.add(b);
});
comandi.registra(lavagna);
robot.testa.userData.clic = () => robot.accarezzato();
comandi.registra(robot.gruppo);
// pannelli dei sensori ai lati
SENSORI[tipo].lista.forEach((s, i) => {
  const p = pannello({ titolo: s.nome, testo: s.testo, larghezza: 0.62, colore: INFO[tipo].colore, dim: 0.75 });
  const lato = i % 2 ? 1 : -1;
  p.position.set(lato * 1.25, 1.55 - Math.floor(i / 2) * 0.45, -1.1); p.rotation.y = -lato * 0.5; scena.add(p);
});
// sul PC: si guarda il banco da vicino
comandi.limita = (p) => { p.x = THREE.MathUtils.clamp(p.x, -1.5, 1.5); p.z = THREE.MathUtils.clamp(p.z, -0.1, 1.5); };
// sul PC si sta seduti al banco, vicini al robot; i pulsanti sono anche in basso nella pagina
function vistaPC() { rig.position.set(0, 0, -0.05); camera.position.set(0, 1.12, 0); comandi.yaw = 0; comandi.pitch = -0.5; comandi.applicaSguardo(); }
vistaPC();
const barraAzioni = document.getElementById('azioni');
AZIONI.forEach(([t, f]) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = () => { sblocca(); f(); }; barraAzioni.append(b); });
const info = document.getElementById('info');
info.innerHTML = '';
const h = document.createElement('b'); h.textContent = INFO[tipo].nome + ': '; info.append(h, document.createTextNode(SENSORI[tipo].intro));
for (const x of SENSORI[tipo].lista) { const d = document.createElement('div'); d.textContent = x.nome + ' – ' + x.testo; info.append(d); }

// robot da scegliere
document.querySelectorAll('[data-robot]').forEach((a) => a.classList.toggle('scelto', a.dataset.robot === tipo));
document.getElementById('bVR').onclick = async () => {
  if (renderer.xr.isPresenting) return renderer.xr.getSession().end();
  sblocca();
  const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
  comandi.modalita = 'vr'; renderer.xr.setSession(s); rig.position.set(0, 0, 0); camera.position.set(0, 1.6, 0);
  s.addEventListener('end', () => { comandi.modalita = 'pc'; vistaPC(); });
};
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then((ok) => (document.getElementById('bVR').hidden = !ok)).catch(() => {});

const orologio = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, orologio.getDelta()), now = performance.now() / 1000;
  updateTweens(dt); updateEffects(dt); comandi.update(dt);
  robot.update(dt, now);
  // nel visore: carezza con la mano vicino alla testa
  const mani = comandi.mani(), t = robot.testa.getWorldPosition(new THREE.Vector3());
  if (mani.some((m) => m.distanceTo(t) < 0.06)) robot.accarezzato();
  renderer.render(scena, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.__sim = { robot, AZIONI, avanza: (s) => { for (let k = 0; k < s; k += 0.05) { updateTweens(0.05); robot.update(0.05, k); } } };
