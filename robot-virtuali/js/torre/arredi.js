// ARREDI DELLE STANZE: oggetti che riempiono i piani e con cui si gioca.
// - Arredi "vivi": si toccano e reagiscono (la lampada si accende, il giradischi suona, la sedia gira...).
// - Contenitori: si aprono (casse, scatole, cassetti, cespugli, cuscini...). Dentro c'è una sorpresa
//   (una molla, coriandoli, un bullone d'oro, polvere...) oppure l'INDIZIO della trama di quel piano.
//   L'indizio non è più in vista: va scoperto frugando, e il suo contenitore ogni tanto luccica.
// Ogni piano passa una lista: { tipo, x, z, ry?, s?, colore?, indizio?, sorpresa?, testo? }.
// Se manca ry, l'oggetto guarda il centro della stanza.
import * as THREE from 'three';
import { animate } from '../esterni.js';
import { mat } from './piani/comune.js';

const CENTRO = new THREE.Vector3(0, 0, -3.4);
const legno = (c = 0xc8955a) => mat(c, { roughness: 0.8 });
const metallo = (c = 0x8f9ab0) => mat(c, { metalness: 0.6, roughness: 0.35 });
const neon = (c) => new THREE.MeshBasicMaterial({ color: c });

function box(p, w, h, d, m, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z);
  b.castShadow = true; b.receiveShadow = true; p.add(b); return b;
}
function cil(p, rt, rb, h, m, x = 0, y = 0, z = 0, seg = 20) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y, z);
  c.castShadow = true; p.add(c); return c;
}
function perno(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }

// ---------------- contenitori: restituiscono { g, h, apri(aperto) → Promise, uscita } ----------------
const CONTENITORI = {
  // cassa di legno con coperchio a cerniera
  cassa(o) {
    const g = new THREE.Group(), w = 0.6, h = 0.5;
    box(g, w, h, w, legno(o.colore ?? 0xc8955a), 0, h / 2, 0);
    for (const y of [0.1, h - 0.1]) box(g, w + 0.02, 0.06, w + 0.02, legno(0x9c6b3b), 0, y, 0);
    const cer = perno(g, 0, h, -w / 2); box(cer, w + 0.03, 0.05, w + 0.03, legno(0x9c6b3b), 0, 0.025, w / 2);
    return { g, h: h + 0.3, uscita: new THREE.Vector3(0, h + 0.15, 0), apri: (a) => animate(0.4, (t) => (cer.rotation.x = -(a ? t : 1 - t) * 1.9)) };
  },
  // scatola di cartone con due alette
  scatola(o) {
    const g = new THREE.Group(), w = 0.5, h = 0.4, d = 0.42, c = o.colore ?? 0xd6a96a;
    box(g, w, h, d, mat(c), 0, h / 2, 0);
    box(g, w * 0.98, 0.02, 0.06, mat(0xe8d9a8), 0, h + 0.002, 0); // nastro adesivo
    const al = [-1, 1].map((s) => { const p = perno(g, s * w / 2, h, 0); box(p, w / 2, 0.015, d, mat(c), -s * w / 4, 0, 0); return { p, s }; });
    return { g, h: h + 0.3, uscita: new THREE.Vector3(0, h + 0.12, 0), apri: (a) => animate(0.35, (t) => al.forEach(({ p, s }) => (p.rotation.z = s * (a ? t : 1 - t) * 2.2))) };
  },
  // bidone (rifiuti o ricambi) con coperchio che salta su
  bidone(o) {
    const g = new THREE.Group(), h = 0.72;
    cil(g, 0.26, 0.23, h, metallo(o.colore ?? 0x5f8fd6), 0, h / 2, 0);
    for (const y of [0.18, 0.5]) cil(g, 0.265, 0.265, 0.03, metallo(0x3d4560), 0, y, 0);
    const cop = perno(g, 0, h, 0); cil(cop, 0.28, 0.28, 0.05, metallo(0x3d4560), 0, 0.02, 0); cil(cop, 0.03, 0.03, 0.08, metallo(0x222838), 0, 0.08, 0);
    return { g, h: h + 0.35, uscita: new THREE.Vector3(0, h + 0.2, 0), apri: (a) => animate(0.35, (t) => { const k = a ? t : 1 - t; cop.position.set(0.18 * k, h + 0.25 * Math.sin(k * Math.PI) + 0.05 * k, 0); cop.rotation.z = -k * 1.1; }) };
  },
  // cassettiera (comò, banco attrezzi): si apre il cassetto in alto
  cassettiera(o) {
    const g = new THREE.Group(), w = 0.75, h = 0.85, d = 0.45, c = o.colore ?? 0xf3b6d0;
    box(g, w, h, d, mat(c), 0, h / 2, 0);
    for (let i = 0; i < 3; i++) if (i) { box(g, w - 0.08, 0.22, 0.02, mat(0xffffff), 0, 0.15 + i * 0.26, d / 2 + 0.01); cil(g, 0.025, 0.025, 0.03, metallo(0xffd23f), 0, 0.15 + i * 0.26, d / 2 + 0.03); }
    const cass = new THREE.Group(); g.add(cass);
    box(cass, w - 0.08, 0.22, 0.02, mat(0xffffff), 0, 0.15, d / 2 + 0.01);
    const pom = cil(cass, 0.025, 0.025, 0.03, metallo(0xffd23f), 0, 0.15, d / 2 + 0.03); pom.rotation.x = Math.PI / 2;
    box(cass, w - 0.1, 0.18, d - 0.05, mat(0xe9e2d6), 0, 0.15, 0);
    // il cassetto in basso è quello che si apre: si vede bene anche da in piedi perché esce di molto
    return { g, h: h + 0.25, uscita: new THREE.Vector3(0, 0.45, d / 2 + 0.25), apri: (a) => animate(0.35, (t) => (cass.position.z = (a ? t : 1 - t) * 0.32)) };
  },
  // cespuglio (o cespuglio di fili LED): fruscia e si scosta
  cespuglio(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x3fa34d, foglie = [];
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 + (i % 2) * 0.06, 0), o.led ? new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, flatShading: true }) : mat(c, { flatShading: true }));
      const a = i * 1.26; f.position.set(Math.sin(a) * 0.22, 0.3 + (i % 2) * 0.12, Math.cos(a) * 0.22); f.castShadow = true; g.add(f); foglie.push(f);
    }
    return { g, h: 0.85, uscita: new THREE.Vector3(0, 0.75, 0.15), apri: (a) => animate(0.45, (t) => foglie.forEach((f, i) => { const k = a ? t : 1 - t; f.position.x = Math.sin(i * 1.26) * (0.22 + 0.16 * k); f.position.z = Math.cos(i * 1.26) * (0.22 + 0.16 * k); f.rotation.z = Math.sin(t * 12 + i) * 0.15 * (1 - t); })) };
  },
  // cuccia-cuscino: il cuscino si solleva
  cuscino(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x8b5cf6;
    const base = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.12, 10, 28), mat(c)); base.rotation.x = Math.PI / 2; base.position.y = 0.12; g.add(base);
    cil(g, 0.4, 0.4, 0.06, mat(c), 0, 0.04, 0);
    const cus = perno(g, 0, 0.12, -0.25); const m = cil(cus, 0.3, 0.32, 0.1, mat(0xffe8f0), 0, 0, 0.25); m.scale.z = 0.8;
    return { g, h: 0.55, uscita: new THREE.Vector3(0, 0.35, 0), apri: (a) => animate(0.35, (t) => (cus.rotation.x = -(a ? t : 1 - t) * 1.2)) };
  },
  // pacco regalo: il coperchio salta
  regalo(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xff5fa8, w = 0.42;
    box(g, w, 0.36, w, mat(c), 0, 0.18, 0);
    box(g, 0.06, 0.37, w + 0.01, mat(0xffd23f), 0, 0.18, 0); box(g, w + 0.01, 0.37, 0.06, mat(0xffd23f), 0, 0.18, 0);
    const cop = perno(g, 0, 0.36, 0); box(cop, w + 0.04, 0.08, w + 0.04, mat(c), 0, 0.04, 0);
    const fiocco = new THREE.Mesh(new THREE.TorusKnotGeometry(0.06, 0.02, 40, 6), mat(0xffd23f)); fiocco.position.y = 0.12; cop.add(fiocco);
    return { g, h: 0.75, uscita: new THREE.Vector3(0, 0.5, 0), apri: (a) => animate(0.4, (t) => { const k = a ? t : 1 - t; cop.position.set(0.25 * k, 0.36 + Math.sin(k * Math.PI) * 0.3, 0); cop.rotation.z = -k * 0.9; }) };
  },
  // cassetta delle lettere (atrio): lo sportellino si abbassa
  posta(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xff3045;
    cil(g, 0.04, 0.04, 1.0, metallo(0x3d4560), 0, 0.5, 0);
    box(g, 0.36, 0.3, 0.42, mat(c), 0, 1.15, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 16, 1, false, 0, Math.PI), mat(c)); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.y = 1.3; g.add(top);
    const sp = perno(g, 0, 1.0, 0.215); box(sp, 0.34, 0.28, 0.02, mat(0xffffff), 0, 0.14, 0);
    const band = perno(g, 0.19, 1.15, 0); box(band, 0.02, 0.25, 0.05, mat(0xffd23f), 0, 0.12, 0);
    return { g, h: 1.6, uscita: new THREE.Vector3(0, 1.2, 0.35), apri: (a) => animate(0.35, (t) => { const k = a ? t : 1 - t; sp.rotation.x = k * 1.5; band.rotation.z = -k * 1.4; }) };
  },
  // armadietto (sala server): l'anta si apre
  armadietto(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x5f8fd6, w = 0.55, h = 1.6, d = 0.45;
    box(g, w, h, d, metallo(c), 0, h / 2, 0);
    box(g, w - 0.06, h - 0.06, d - 0.04, mat(0x1c2030), 0, h / 2, 0.025);
    for (const y of [0.5, 1.0]) box(g, w - 0.1, 0.02, d - 0.1, metallo(0x8f9ab0), 0, y, 0.02);
    const anta = perno(g, -w / 2, 0, d / 2); box(anta, w, h - 0.02, 0.02, metallo(c), w / 2, h / 2, 0.01);
    for (let i = 0; i < 3; i++) box(anta, w * 0.6, 0.015, 0.01, mat(0x2b2f40), w / 2, h - 0.15 - i * 0.04, 0.025);
    return { g, h: h + 0.2, uscita: new THREE.Vector3(0, 1.15, 0.2), apri: (a) => animate(0.45, (t) => (anta.rotation.y = -(a ? t : 1 - t) * 1.9)) };
  },
  // cassa di dischi (sala della musica): i dischi si sfogliano
  dischi(o) {
    const g = new THREE.Group(), w = 0.55;
    box(g, w, 0.04, 0.4, legno(0x7a4b2a), 0, 0.02, 0);
    for (const s of [-1, 1]) box(g, 0.03, 0.38, 0.4, legno(0x7a4b2a), s * w / 2, 0.19, 0);
    box(g, w, 0.38, 0.03, legno(0x7a4b2a), 0, 0.19, -0.2);
    const colori = [0xff5fa8, 0x7df9ff, 0xffd23f, 0x8b5cf6, 0x2fbf71, 0xff9a3d, 0x3d8bff];
    const dischi = colori.map((c, i) => { const p = perno(g, -w / 2 + 0.06 + i * 0.07, 0.04, 0); box(p, 0.015, 0.34, 0.34, mat(c), 0, 0.17, 0); return p; });
    return { g, h: 0.65, uscita: new THREE.Vector3(0, 0.55, 0.1), apri: (a) => animate(0.5, (t) => dischi.forEach((d, i) => (d.rotation.z = (a ? Math.min(1, t * 1.6 - i * 0.08) : 1 - t) * Math.max(0, 0.5 - i * 0.04) * (i < 4 ? 1 : 0)))) };
  },
  // cassetta degli attrezzi (rossa, a cassetti come quelle delle officine)
  attrezzi(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xe23b3b, w = 0.7, d = 0.45;
    box(g, w, 0.9, d, metallo(c), 0, 0.45 + 0.08, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cil(g, 0.04, 0.04, 0.08, mat(0x222838), x * (w / 2 - 0.06), 0.04, z * (d / 2 - 0.06), 10);
    for (let i = 1; i < 4; i++) { box(g, w - 0.06, 0.16, 0.02, metallo(c), 0, 0.2 + i * 0.19, d / 2 + 0.01); box(g, 0.25, 0.025, 0.03, metallo(0xdfe4ee), 0, 0.2 + i * 0.19, d / 2 + 0.03); }
    const cass = new THREE.Group(); g.add(cass);
    box(cass, w - 0.06, 0.16, 0.02, metallo(c), 0, 0.2, d / 2 + 0.01); box(cass, 0.25, 0.025, 0.03, metallo(0xdfe4ee), 0, 0.2, d / 2 + 0.03);
    box(cass, w - 0.1, 0.12, d - 0.05, mat(0x2b2f40), 0, 0.2, 0);
    return { g, h: 1.25, uscita: new THREE.Vector3(0, 0.5, d / 2 + 0.25), apri: (a) => animate(0.35, (t) => (cass.position.z = (a ? t : 1 - t) * 0.3)) };
  },
};

// ---------------- arredi vivi: restituiscono { g, h, tocca(S) } ----------------
const ARREDI = {
  amplificatore(o) {
    const g = new THREE.Group();
    box(g, 0.7, 1.1, 0.5, mat(0x1c1f2b), 0, 0.55, 0);
    const coni = [0.35, 0.8].map((y, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(i ? 0.12 : 0.22, i ? 0.08 : 0.16, 0.06, 24), mat(0x3a3f55)); c.rotation.x = Math.PI / 2; c.position.set(0, y, 0.26); g.add(c); return c; });
    box(g, 0.72, 0.04, 0.52, neon(o.colore ?? 0xff5fa8), 0, 1.1, 0);
    return { g, h: 1.4, tocca: (S) => { S.sfx.tonfo(); animate(0.5, (t) => coni.forEach((c) => c.scale.setScalar(1 + Math.sin(t * Math.PI * 4) * 0.15 * (1 - t)))); } };
  },
  giradischi(o) {
    const g = new THREE.Group();
    box(g, 0.6, 0.7, 0.45, legno(0x4a2f22), 0, 0.35, 0);
    box(g, 0.55, 0.06, 0.42, metallo(0xd9d2c4), 0, 0.73, 0);
    const piatto = new THREE.Group(); piatto.position.set(-0.05, 0.77, 0); g.add(piatto);
    cil(piatto, 0.17, 0.17, 0.015, mat(0x111111), 0, 0, 0, 32); cil(piatto, 0.05, 0.05, 0.02, mat(0xff5fa8), 0, 0.005, 0, 16);
    const braccio = perno(g, 0.2, 0.8, -0.12); box(braccio, 0.015, 0.015, 0.25, metallo(0xdfe4ee), 0, 0, 0.1);
    let gira = 0;
    return { g, h: 1.05, anima: (dt) => { if (gira > 0) { gira -= dt; piatto.rotation.y += dt * 4; } }, tocca: (S) => { gira = 2.4; S.sfx.melodia(); S.dici('♪ ♫ ♪'); animate(0.3, (t) => (braccio.rotation.y = -t * 0.5)).then(() => setTimeout(() => (braccio.rotation.y = 0), 2200)); } };
  },
  microfono(o) {
    const g = new THREE.Group();
    cil(g, 0.18, 0.2, 0.03, metallo(0x2b2f40), 0, 0.015, 0);
    cil(g, 0.015, 0.015, 1.3, metallo(0x8f9ab0), 0, 0.66, 0);
    const testa = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), metallo(0x3a3f55)); testa.position.y = 1.36; g.add(testa);
    return { g, h: 1.6, tocca: (S) => { S.sfx.bip(); S.dici('Prova... prova... sa, sa!'); } };
  },
  pouf(o) {
    const g = new THREE.Group();
    const p = cil(g, 0.3, 0.32, 0.38, mat(o.colore ?? 0xffd23f), 0, 0.19, 0, 24);
    return { g, h: 0.7, tocca: (S) => { S.sfx.boing(); animate(0.6, (t) => p.scale.set(1 + Math.sin(t * Math.PI * 3) * 0.15 * (1 - t), 1 - Math.sin(t * Math.PI * 3) * 0.25 * (1 - t), 1 + Math.sin(t * Math.PI * 3) * 0.15 * (1 - t))); } };
  },
  lampada(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xffd23f;
    cil(g, 0.16, 0.18, 0.04, metallo(0x2b2f40), 0, 0.02, 0);
    cil(g, 0.02, 0.02, 1.4, metallo(0x8f9ab0), 0, 0.72, 0);
    const para = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
    para.position.y = 1.5; g.add(para);
    const luce = new THREE.PointLight(c, 1.2, 3); luce.position.y = 1.4; g.add(luce);
    let accesa = true;
    return { g, h: 1.85, tocca: (S) => { accesa = !accesa; S.sfx.interruttore(); luce.intensity = accesa ? 1.2 : 0; para.material.emissiveIntensity = accesa ? 0.6 : 0; } };
  },
  // lampione al neon (parco cyberpunk)
  lampione(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x7df9ff;
    cil(g, 0.05, 0.07, 2.4, metallo(0x2b3045), 0, 1.2, 0, 10);
    const t = box(g, 0.4, 0.06, 0.12, neon(c), 0.15, 2.4, 0);
    const luce = new THREE.PointLight(c, 1.5, 4); luce.position.set(0.15, 2.3, 0); g.add(luce);
    let acceso = true;
    return { g, h: 2.7, tocca: (S) => { acceso = !acceso; S.sfx.interruttore(); luce.intensity = acceso ? 1.5 : 0; t.material.color.setHex(acceso ? c : 0x222833); } };
  },
  libri(o) {
    const g = new THREE.Group(), colori = [0xff5fa8, 0x3d8bff, 0x2fbf71, 0xffd23f, 0x8b5cf6];
    const pila = colori.map((c, i) => box(g, 0.32 - (i % 2) * 0.04, 0.07, 0.24, mat(c), 0, 0.035 + i * 0.07, 0));
    pila.forEach((b, i) => (b.rotation.y = (i % 3 - 1) * 0.15));
    return { g, h: 0.6, tocca: (S) => { S.sfx.fruscio(); const b = pila[pila.length - 1]; animate(0.6, (t) => { b.position.y = 0.315 + Math.sin(t * Math.PI) * 0.25; b.rotation.x = t * Math.PI * 2; }); } };
  },
  // giocattolo a carica: cammina avanti e indietro e fa bip
  giocattolo(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x7df9ff;
    const corpo = new THREE.Group(); g.add(corpo);
    box(corpo, 0.16, 0.16, 0.12, mat(c), 0, 0.14, 0); box(corpo, 0.12, 0.1, 0.1, mat(0xdfe4ee), 0, 0.27, 0);
    for (const s of [-1, 1]) { box(corpo, 0.025, 0.025, 0.012, neon(0x111111), s * 0.03, 0.28, 0.052); box(corpo, 0.04, 0.07, 0.05, mat(0x3d4560), s * 0.05, 0.035, 0); }
    const chiave = perno(corpo, 0, 0.15, -0.07); box(chiave, 0.08, 0.02, 0.01, metallo(0xffd23f), 0, 0, -0.02);
    let t = 0;
    return { g, h: 0.5, anima: (dt) => { if (t > 0) { t -= dt; const k = Math.sin((2.4 - t) * Math.PI / 1.2); corpo.position.z = k * 0.25; corpo.rotation.z = Math.sin(t * 25) * 0.08; chiave.rotation.z += dt * 8; } }, tocca: (S) => { t = 2.4; S.sfx.bip(); } };
  },
  barattolo(o) {
    const g = new THREE.Group();
    const b = cil(g, 0.1, 0.1, 0.22, new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.45 }), 0, 0.11, 0);
    for (let i = 0; i < 10; i++) { const x = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6), metallo(0xc9b27a)); x.position.set(Math.sin(i * 2.3) * 0.05, 0.03 + (i % 4) * 0.035, Math.cos(i * 2.3) * 0.05); b.add(x); x.position.y -= 0.11; }
    cil(g, 0.105, 0.105, 0.03, metallo(0xff3045), 0, 0.23, 0);
    return { g, h: 0.45, tocca: (S) => { S.sfx.fruscio(); animate(0.5, (t) => (g.rotation.z = Math.sin(t * 30) * 0.12 * (1 - t))); } };
  },
  panchina(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xff5fa8;
    for (let i = 0; i < 3; i++) box(g, 1.3, 0.04, 0.1, mat(0x3a3f55), 0, 0.45, -0.12 + i * 0.12);
    for (let i = 0; i < 2; i++) box(g, 1.3, 0.1, 0.03, mat(0x3a3f55), 0, 0.65 + i * 0.14, -0.2);
    for (const s of [-1, 1]) box(g, 0.05, 0.45, 0.35, metallo(0x2b3045), s * 0.55, 0.225, -0.02);
    const striscia = box(g, 1.32, 0.02, 0.02, neon(c), 0, 0.43, 0.15);
    return { g, h: 1.0, tocca: (S) => { S.sfx.interruttore(); const n = [0xff5fa8, 0x7df9ff, 0xffd23f, 0x7dffb0]; striscia.material.color.setHex(n[(n.indexOf(striscia.material.color.getHex()) + 1) % n.length]); } };
  },
  // osso di metallo (gioco per cani-robot): squittisce e gira
  osso(o) {
    const g = new THREE.Group();
    const p = perno(g, 0, 0.05, 0);
    box(p, 0.3, 0.05, 0.06, metallo(0xdfe4ee), 0, 0, 0);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), metallo(0xdfe4ee)); b.position.set(s * 0.15, 0, z * 0.035); p.add(b); }
    return { g, h: 0.35, tocca: (S) => { S.sfx.squit(); animate(0.6, (t) => { p.rotation.y = t * Math.PI * 2; p.position.y = 0.05 + Math.sin(t * Math.PI) * 0.2; }); } };
  },
  // distributore di crocchette-bulloni
  distributore(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x8b5cf6;
    box(g, 0.45, 1.3, 0.4, metallo(c), 0, 0.65, 0);
    const vetro = box(g, 0.35, 0.5, 0.02, new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.5 }), 0, 0.95, 0.21);
    for (let i = 0; i < 12; i++) box(g, 0.04, 0.03, 0.04, metallo(0xc9b27a), -0.12 + (i % 6) * 0.05, 0.75 + Math.floor(i / 6) * 0.05, 0.15);
    box(g, 0.2, 0.06, 0.12, metallo(0x2b2f40), 0, 0.35, 0.24);
    box(g, 0.47, 0.04, 0.42, neon(0x7df9ff), 0, 1.3, 0);
    return { g, h: 1.6, tocca: (S) => { S.sfx.fruscio(); S.sorpresa('bullone', new THREE.Vector3(0, 0.45, 0.35), g); } };
  },
  // idrante cyber: spruzza
  idrante(o) {
    const g = new THREE.Group(), c = o.colore ?? 0xff3045;
    cil(g, 0.12, 0.14, 0.55, metallo(c), 0, 0.275, 0, 12); cil(g, 0.13, 0.13, 0.08, metallo(c), 0, 0.6, 0, 12);
    for (const s of [-1, 1]) { const b = cil(g, 0.04, 0.04, 0.1, metallo(c), s * 0.15, 0.38, 0, 8); b.rotation.z = Math.PI / 2; }
    box(g, 0.26, 0.02, 0.02, neon(0x7df9ff), 0, 0.5, 0.13);
    return { g, h: 0.9, tocca: (S) => { S.sfx.fruscio(); S.coriandoli(new THREE.Vector3(0, 0.6, 0), g, 0x7df9ff); } };
  },
  frisbee(o) {
    const g = new THREE.Group();
    const f = cil(g, 0.13, 0.15, 0.025, new THREE.MeshStandardMaterial({ color: o.colore ?? 0x7dffb0, emissive: o.colore ?? 0x7dffb0, emissiveIntensity: 0.4 }), 0, 0.015, 0, 24);
    return { g, h: 0.3, tocca: (S) => { S.sfx.lancio(); animate(1.0, (t) => { f.position.y = 0.015 + Math.sin(t * Math.PI) * 0.6; f.rotation.y = t * 12; }); } };
  },
  // sedia girevole (sala server)
  sedia(o) {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.05), metallo(0x2b2f40)); a.rotation.y = i * 1.256; a.position.y = 0.06; a.translateX(0.15); g.add(a); }
    cil(g, 0.03, 0.03, 0.4, metallo(0x8f9ab0), 0, 0.25, 0, 8);
    const sopra = perno(g, 0, 0.45, 0);
    box(sopra, 0.45, 0.08, 0.45, mat(o.colore ?? 0x3d8bff), 0, 0, 0); box(sopra, 0.42, 0.5, 0.07, mat(o.colore ?? 0x3d8bff), 0, 0.3, -0.2);
    return { g, h: 1.15, tocca: (S) => { S.sfx.fruscio(); animate(1.2, (t) => (sopra.rotation.y = (1 - (1 - t) * (1 - t)) * Math.PI * 4)); } };
  },
  // attaccapanni con cappelli: il cappello in cima fa una giravolta
  attaccapanni(o) {
    const g = new THREE.Group();
    cil(g, 0.2, 0.22, 0.03, legno(0x7a4b2a), 0, 0.015, 0); cil(g, 0.025, 0.025, 1.7, legno(0x7a4b2a), 0, 0.86, 0, 8);
    const cappello = perno(g, 0, 1.72, 0);
    cil(cappello, 0.17, 0.17, 0.02, mat(0x222838), 0, 0, 0); cil(cappello, 0.1, 0.11, 0.14, mat(0x222838), 0, 0.08, 0); cil(cappello, 0.111, 0.111, 0.03, mat(0xff5fa8), 0, 0.03, 0);
    const sciarpa = box(g, 0.08, 0.5, 0.02, mat(0xffd23f), 0.09, 1.35, 0); sciarpa.rotation.z = 0.15;
    return { g, h: 2.1, tocca: (S) => { S.sfx.boing(); animate(0.7, (t) => { cappello.position.y = 1.72 + Math.sin(t * Math.PI) * 0.35; cappello.rotation.y = t * Math.PI * 2; }); } };
  },
  pianta(o) {
    const g = new THREE.Group();
    cil(g, 0.22, 0.17, 0.42, mat(o.colore ?? 0xff9a3d), 0, 0.21, 0, 16);
    const chioma = new THREE.Group(); chioma.position.y = 0.42; g.add(chioma);
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6, 5), mat(0x4fae5a, { flatShading: true })); const a = i * 1.05; f.position.set(Math.sin(a) * 0.1, 0.28, Math.cos(a) * 0.1); f.rotation.set(Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4); chioma.add(f); }
    return { g, h: 1.15, tocca: (S) => { S.sfx.fruscio(); animate(0.8, (t) => (chioma.rotation.z = Math.sin(t * 20) * 0.12 * (1 - t))); } };
  },
  floppy(o) {
    const g = new THREE.Group(), colori = [0x3d8bff, 0x222838, 0xff3045, 0xffd23f, 0x2fbf71, 0x8b5cf6];
    const pila = colori.map((c, i) => { const b = box(g, 0.18, 0.012, 0.18, mat(c), 0, 0.006 + i * 0.013, 0); b.rotation.y = (i % 3) * 0.3; return b; });
    return { g, h: 0.4, tocca: (S) => { S.sfx.bip(); S.dici('Salvataggio... 💾 fatto!'); animate(0.6, (t) => pila.forEach((b, i) => (b.position.y = 0.006 + i * (0.013 + Math.sin(t * Math.PI) * 0.03)))); } };
  },
  tappeto(o) {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CircleGeometry(o.r ?? 1.0, 40), mat(o.colore ?? 0xffd6e7)); t.rotation.x = -Math.PI / 2; t.position.y = 0.011; t.receiveShadow = true; g.add(t);
    const b = new THREE.Mesh(new THREE.RingGeometry((o.r ?? 1.0) - 0.08, (o.r ?? 1.0) - 0.03, 40), mat(0xffffff)); b.rotation.x = -Math.PI / 2; b.position.y = 0.012; g.add(b);
    return { g, statico: true };
  },
  // divanetto dell'atrio: i cuscini si schiacciano
  divano(o) {
    const g = new THREE.Group(), c = o.colore ?? 0x3d8bff;
    box(g, 1.5, 0.4, 0.7, mat(c), 0, 0.2, 0); box(g, 1.5, 0.45, 0.18, mat(c), 0, 0.62, -0.26);
    for (const s of [-1, 1]) box(g, 0.16, 0.55, 0.7, mat(c), s * 0.75, 0.28, 0);
    const cus = [-1, 1].map((s) => box(g, 0.64, 0.14, 0.5, mat(0xdfe8ff), s * 0.34, 0.47, 0.05));
    return { g, h: 1.1, tocca: (S) => { S.sfx.boing(); animate(0.5, (t) => cus.forEach((c) => (c.scale.y = 1 - Math.sin(t * Math.PI) * 0.45))); } };
  },
  // distributore d'acqua: glu glu
  acqua(o) {
    const g = new THREE.Group();
    box(g, 0.35, 1.0, 0.35, mat(0xf4f6fb), 0, 0.5, 0);
    const bolle = cil(g, 0.15, 0.15, 0.4, new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.6 }), 0, 1.2, 0, 16);
    box(g, 0.08, 0.05, 0.05, mat(0x3d8bff), 0, 0.75, 0.2);
    return { g, h: 1.6, tocca: (S) => { S.sfx.squit(); S.dici('Glu glu glu!'); animate(0.8, (t) => (bolle.scale.y = 1 + Math.sin(t * Math.PI * 4) * 0.05)); } };
  },
  // pila di scatoloni (decorazione)
  scatoloni(o) {
    const g = new THREE.Group();
    box(g, 0.55, 0.4, 0.45, mat(0xd6a96a), 0, 0.2, 0); box(g, 0.45, 0.35, 0.4, mat(0xc99a5c), 0.04, 0.575, 0.02); box(g, 0.3, 0.25, 0.3, mat(0xd6a96a), -0.04, 0.875, -0.03);
    return { g, h: 1.25, tocca: (S) => { S.sfx.tonfo(); animate(0.4, (t) => (g.rotation.z = Math.sin(t * Math.PI * 3) * 0.04 * (1 - t))); } };
  },
};

// ---------------- sorprese dentro i contenitori ----------------
const SORPRESE = ['molla', 'coriandoli', 'bullone', 'polvere', 'calzino', 'paperella'];
const FRASI = {
  molla: 'Boing! Una molla a sorpresa!', coriandoli: 'Coriandoli!', bullone: 'Un bullone d’oro! I robot ne vanno matti.',
  polvere: 'Etciù! Solo polvere...', calzino: 'Un calzino spaiato?! Ma di chi è?', paperella: 'Squit! Una paperella-robot.',
};
function fattiSorpresa(tipo) {
  const g = new THREE.Group();
  if (tipo === 'molla') {
    const molla = new THREE.Mesh(new THREE.TorusKnotGeometry(0.05, 0.008, 60, 6, 1, 8), metallo(0xdfe4ee)); molla.scale.y = 2.5; g.add(molla);
    const testa = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mat(0xffd23f)); testa.position.y = 0.2; g.add(testa);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), neon(0x111111)); o.position.set(s * 0.03, 0.22, 0.08); g.add(o); }
  } else if (tipo === 'bullone') {
    const b = cil(g, 0.06, 0.06, 0.05, new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb020, emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.2 }), 0, 0, 0, 6);
    cil(b, 0.025, 0.025, 0.14, metallo(0xffd23f), 0, -0.08, 0, 10);
  } else if (tipo === 'polvere') {
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xcfcfcf, transparent: true, opacity: 0.7 })); s.position.set(Math.sin(i) * 0.08, Math.cos(i * 2) * 0.05, Math.cos(i) * 0.08); g.add(s); }
  } else if (tipo === 'calzino') {
    box(g, 0.08, 0.2, 0.05, mat(0xff5fa8), 0, 0.05, 0); box(g, 0.08, 0.05, 0.14, mat(0xff5fa8), 0, -0.05, 0.045);
    box(g, 0.082, 0.03, 0.052, mat(0xffffff), 0, 0.1, 0);
  } else if (tipo === 'paperella') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), mat(0xffd23f)); c.scale.set(1, 0.8, 1.2); g.add(c);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), mat(0xffd23f)); t.position.set(0, 0.08, 0.06); g.add(t);
    box(g, 0.04, 0.015, 0.04, mat(0xff9a3d), 0, 0.075, 0.12);
    box(g, 0.05, 0.01, 0.01, neon(0x7df9ff), 0, 0.1, 0.105); // visiera da robot
  }
  return g;
}

/**
 * Arreda una stanza.
 * S (servizi da main.js): vivo(obj, reazione, h), indizio(x, y, z) → gruppo indizio nascosto,
 * sfx, scritta(testo, posizioneNelMondo), coriandoli(pos, genitore, colore), guarda(posizioneNelMondo), dici(testo)
 * Restituisce { update(dt, now) } da chiamare ogni fotogramma.
 */
export function arreda(stanza, lista, S) {
  const vivi = [], luccichii = [];
  let nSorpresa = 0;
  const servizi = {
    ...S,
    // una sorpresa che esce da un oggetto (pos è nelle coordinate dell'oggetto)
    sorpresa(tipo, pos, genitore) {
      const obj = fattiSorpresa(tipo); obj.position.copy(pos); genitore.add(obj);
      const mondo = genitore.localToWorld(pos.clone());
      S.guarda(mondo);
      if (tipo === 'coriandoli') { S.coriandoli(pos, genitore); S.sfx.scintilla(); }
      else if (tipo === 'molla') S.sfx.boing();
      else if (tipo === 'paperella') S.sfx.squit();
      else if (tipo === 'bullone') S.sfx.scintilla();
      else S.sfx.fruscio();
      S.scritta(FRASI[tipo], mondo.clone().add(new THREE.Vector3(0, 0.35, 0)));
      const y0 = pos.y;
      animate(2.2, (t) => {
        const su = Math.min(1, t * 4);
        obj.position.y = y0 + su * (tipo === 'molla' ? 0.25 + Math.sin(t * 30) * 0.05 * (1 - t) : 0.15);
        obj.rotation.y += tipo === 'bullone' ? 0.12 : 0.02;
        if (tipo === 'polvere') obj.children.forEach((s) => { s.scale.setScalar(1 + t * 3); s.material.opacity = 0.7 * (1 - t); });
        if (t > 0.8) obj.scale.setScalar(Math.max(0.01, (1 - t) * 5));
      }).then(() => genitore.remove(obj));
    },
  };

  for (const o of lista) {
    const fab = CONTENITORI[o.tipo] || ARREDI[o.tipo];
    if (!fab) { console.warn('arredo sconosciuto', o.tipo); continue; }
    const b = fab(o);
    const g = b.g;
    g.position.set(o.x, o.y ?? 0, o.z);
    g.rotation.y = o.ry ?? Math.atan2(CENTRO.x - o.x, CENTRO.z - o.z);
    if (o.s) g.scale.setScalar(o.s);
    stanza.add(g);
    if (b.statico) continue;
    if (b.anima) vivi.push(b.anima);

    if (CONTENITORI[o.tipo]) {
      // contenitore: si apre e si chiude; dentro l'indizio o una sorpresa
      let aperto = false, occupato = false, indizio = null;
      if (o.indizio) {
        g.updateMatrixWorld(true);
        const p = stanza.worldToLocal(g.localToWorld(b.uscita.clone()));
        indizio = S.indizio(p.x, p.y, p.z);
        if (indizio) {
          // luccichio sul contenitore: ogni tanto una stellina dice "qui c'è qualcosa"
          const stella = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true }));
          stella.position.set(0.18, b.h - 0.2, 0.18); stella.userData.ignora = true; g.add(stella);
          luccichii.push({ stella, indizio, aperto: () => aperto, fase: Math.random() * 6 });
        }
      }
      const sorpresa = o.sorpresa || SORPRESE[(nSorpresa++ + lista.length) % SORPRESE.length];
      S.vivo(g, async () => {
        if (occupato) return; occupato = true;
        aperto = !aperto;
        aperto ? S.sfx.apri() : S.sfx.chiudi();
        await b.apri(aperto);
        if (aperto) {
          if (indizio && indizio.userData.daPrendere()) {
            indizio.userData.nascosto = false; indizio.visible = true;
            const y = indizio.position.y; animate(0.5, (t) => (indizio.position.y = y - 0.2 + t * 0.2));
            S.sfx.scintilla(); S.guarda(g.localToWorld(b.uscita.clone()));
          } else servizi.sorpresa(sorpresa, b.uscita.clone().add(new THREE.Vector3(0, -0.1, 0)), g);
        } else if (indizio) { indizio.userData.nascosto = true; indizio.visible = false; }
        occupato = false;
      }, b.h);
    } else {
      S.vivo(g, () => b.tocca && b.tocca(servizi), b.h);
    }
  }
  return {
    update(dt, now) {
      for (const a of vivi) a(dt, now);
      for (const l of luccichii) {
        const on = l.indizio.userData.daPrendere() && !l.aperto();
        const k = (now + l.fase) % 5; // ogni 5 secondi un luccichio di un secondo
        l.stella.visible = on && k < 1;
        if (l.stella.visible) { l.stella.scale.setScalar(Math.sin(k * Math.PI) * 1.4 + 0.01); l.stella.rotation.y = now * 3; }
      }
    },
  };
}
