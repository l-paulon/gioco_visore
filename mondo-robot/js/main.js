// IL MONDO DEI ROBOT – impalcatura del nuovo gioco.
// Una piazza in realtà virtuale con tutti i personaggi su piedistalli: i tre amici robot, i robot del
// Laboratorio, i nuovi personaggi dei tirocinanti e il personaggio disegnato dal bambino.
// Si tocca un personaggio (clic sul PC, grilletto o pizzico nel visore) e lui risponde.
// Per aggiungere personaggi si modifica solo js/personaggi.js.
try { window.speechSynthesis.speak = () => {}; } catch { /* la voce sintetica non piace: restano i fumetti */ }
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { updateTweens } from '../../robot-vr/js/util/tween.js';
import { canvasTex, roundRect, FONT } from '../../robot-vr/lab/common.js';
import { PERSONAGGI } from './personaggi.js';
import { creaPersonaggio } from './adattatori.js';
import { preparaStoria, inizioStoria, festaFinale, aggiornaStoria, cliccabili } from './storia.js';

// ---------- scena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scena = new THREE.Scene();
scena.background = new THREE.Color(0xdfeefc);
scena.fog = new THREE.Fog(0xdfeefc, 12, 30);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 100);
camera.position.set(0, 1.7, 1.6);
const controlli = new OrbitControls(camera, renderer.domElement);
controlli.target.set(0, 0.9, -1.4);
controlli.maxPolarAngle = Math.PI * 0.49;
controlli.minDistance = 1; controlli.maxDistance = 7;
controlli.update();

scena.add(new THREE.HemisphereLight(0xffffff, 0xbfd6a8, 1.6));
const sole = new THREE.DirectionalLight(0xffffff, 1.6);
sole.position.set(3, 6, 2); sole.castShadow = true;
sole.shadow.mapSize.set(1024, 1024);
sole.shadow.bias = -0.0005; sole.shadow.normalBias = 0.02; // niente righe sulle superfici (shadow acne)
Object.assign(sole.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
scena.add(sole);

// prato e piazza
const prato = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0xbfe3a0, roughness: 1 }));
prato.rotation.x = -Math.PI / 2; prato.receiveShadow = true; scena.add(prato);
const emi = scena.children.find((o) => o.isHemisphereLight);
const piazza = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), new THREE.MeshStandardMaterial({ color: 0xf3e6cf, roughness: 0.9 }));
piazza.rotation.x = -Math.PI / 2; piazza.position.y = 0.005; piazza.receiveShadow = true; scena.add(piazza);
const bordo = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.45, 64), new THREE.MeshStandardMaterial({ color: 0x8b5cf6 }));
bordo.rotation.x = -Math.PI / 2; bordo.position.y = 0.006; scena.add(bordo);

// ---------- cartelli ----------
function pannello(testo, { w = 1024, h = 256, colore = '#8b5cf6', size = 96, sotto = '' } = {}) {
  const { g, tex } = canvasTex(w, h);
  g.fillStyle = '#ffffff'; roundRect(g, 8, 8, w - 16, h - 16, 48); g.fill();
  g.lineWidth = 14; g.strokeStyle = colore; roundRect(g, 8, 8, w - 16, h - 16, 48); g.stroke();
  g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${size}px ${FONT}`; g.fillText(testo, w / 2, sotto ? h * 0.4 : h / 2);
  if (sotto) { g.font = `600 ${Math.round(size * 0.45)}px ${FONT}`; g.fillText(sotto, w / 2, h * 0.75); }
  tex.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(w / 1000, h / 1000), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}
const titolo = pannello('Il mondo dei robot', { w: 1800, h: 360, size: 150, sotto: 'Tocca un personaggio per conoscerlo!' });
titolo.position.set(0, 2.55, -3.6);
scena.add(titolo);

// ---------- personaggi sui piedistalli ----------
const posti = [];
const RAGGIO = 2.6;
const n = PERSONAGGI.length;
const ARCO = Math.min(Math.PI * 0.95, 0.42 * (n - 1)); // apertura del semicerchio
PERSONAGGI.forEach((voce, i) => {
  const ang = n === 1 ? 0 : -ARCO / 2 + (ARCO * i) / (n - 1);
  const posto = new THREE.Group();
  posto.position.set(Math.sin(ang) * RAGGIO, 0, -Math.cos(ang) * RAGGIO);
  posto.lookAt(0, 0, 0);
  scena.add(posto);

  const colore = new THREE.Color(voce.colore || '#8b5cf6');
  const piedistallo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.5, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  piedistallo.position.y = 0.25; piedistallo.castShadow = piedistallo.receiveShadow = true;
  const anello = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.06, 32), new THREE.MeshStandardMaterial({ color: colore }));
  anello.position.y = 0.48; // un filo sopra il piedistallo: niente righe sul piano
  posto.add(piedistallo, anello);

  let p;
  try { p = creaPersonaggio(voce, { scena, camera }); } catch (e) { console.warn(e); return; }

  const etichetta = pannello(p.nome || voce.nome, { w: 600, h: 150, size: 80, colore: voce.colore });
  etichetta.position.set(0, 0.24, 0.37);
  posto.add(etichetta);
  p.gruppo.position.y = 0.5;
  p.gruppo.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  posto.add(p.gruppo);
  posto.userData.personaggio = p;
  p.gruppo.userData.personaggio = p; // resta cliccabile anche quando scende dal piedistallo
  posti.push({ posto, p });
  p.pronto.then(() => p.gruppo.traverse((o) => { if (o.isMesh) o.castShadow = true; }));
});

// ---------- i tre pulsanti della storia (davanti a chi gioca, all'altezza delle mani) ----------
const AZIONI = {
  storia: () => { location.href = '../robot-virtuali/torre.html'; }, // la storia ora è la torre dei robot
  prologo: () => inizioStoria(posti),
  missione: () => { location.href = 'missione.html'; },
  festa: () => festaFinale(posti),
};
preparaStoria({ scena, emi, sole, prato, piazza });
const pulsanti = [];
[['storia', '🗼 La torre', '#8b5cf6'], ['missione', '🚀 Missione', '#ff7a3d'], ['festa', '🎉 Festa finale', '#2fbf71']].forEach(([id, testo, colore], i) => {
  const b = pannello(testo, { w: 700, h: 200, size: 84, colore });
  b.scale.setScalar(0.75);
  b.position.set((i - 1) * 0.58, 0.8, -0.7);
  b.rotation.x = -0.45;
  b.userData.pulsante = id;
  scena.add(b);
  pulsanti.push(b);
});
document.querySelectorAll('[data-azione]').forEach((el) => (el.onclick = () => AZIONI[el.dataset.azione]()));

// ---------- tocco: mouse, controller, mani ----------
const raggio = new THREE.Raycaster();
raggio.camera = camera; // serve per colpire i fumetti (sprite) anche con i controller
function trovaPersonaggio(intersezioni) {
  for (const hit of intersezioni) {
    let vis = true; for (let q = hit.object; q; q = q.parent) if (!q.visible) { vis = false; break; }
    if (!vis) continue; // fumetti nascosti e oggetti spenti non contano
    if (hit.object.userData.pulsante) return { tocca: AZIONI[hit.object.userData.pulsante] };
    let o = hit.object;
    while (o && !o.userData.personaggio) o = o.parent;
    if (o) return o.userData.personaggio;
  }
  return null;
}
const oggetti = () => [...pulsanti, ...cliccabili, ...posti.map((x) => x.posto), ...posti.map((x) => x.p.gruppo)];

const mouse = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', (e) => { renderer.domElement._giu = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  const giu = renderer.domElement._giu;
  if (!giu || Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > 6) return; // era un trascinamento
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raggio.setFromCamera(mouse, camera);
  const p = trovaPersonaggio(raggio.intersectObjects(oggetti(), true));
  if (p) p.tocca();
});
renderer.domElement.addEventListener('pointermove', (e) => {
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raggio.setFromCamera(mouse, camera);
  renderer.domElement.style.cursor = trovaPersonaggio(raggio.intersectObjects(oggetti(), true)) ? 'pointer' : 'grab';
});

const rot = new THREE.Matrix4();
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  const linea = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]),
    new THREE.LineBasicMaterial({ color: 0xffffff })
  );
  linea.scale.z = 4;
  ctrl.add(linea);
  ctrl.addEventListener('select', () => {
    rot.identity().extractRotation(ctrl.matrixWorld);
    raggio.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    raggio.ray.direction.set(0, 0, -1).applyMatrix4(rot);
    const p = trovaPersonaggio(raggio.intersectObjects(oggetti(), true));
    if (p) p.tocca();
  });
  scena.add(ctrl);
}

// ---------- pulsante "Entra in VR" ----------
const bVR = document.getElementById('vr');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    if (!ok) return;
    bVR.hidden = false;
    bVR.onclick = async () => {
      if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
      const sessione = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] });
      renderer.xr.setSession(sessione);
      bVR.textContent = 'Esci dalla VR';
      sessione.addEventListener('end', () => (bVR.textContent = '🥽 Entra in VR'));
    };
  });
}

// ---------- ciclo ----------
const orologio = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, orologio.getDelta());
  const now = performance.now() / 1000;
  updateTweens(dt);
  aggiornaStoria(dt, now);
  const pulsa = 0.75 + Math.sin(now * 3) * 0.02;
  pulsanti.forEach((b) => b.scale.setScalar(pulsa));
  for (const { p } of posti) {
    try { p.update(dt, now); } catch (e) { console.warn(e); }
  }
  renderer.render(scena, camera);
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
