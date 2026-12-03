// ROBOT SIMULATI: EMO, Loona e AIBI con i loro SENSORI e il loro UMORE.
// Li usano sia la torre (dove sono i "boss" in tilt) sia il simulatore (dove sono calmi e a grandezza vera).
// I modelli 3D arrivano da robot-vr senza modificarli; qui si aggiunge il comportamento.
//
// Stato:   tilt (0 = calmo … 1 = glitch al massimo)
// Sensori: tocco (testa), microfono (sente(suono)), telecamera (vede(cosa)), e per Loona i giochi (insegui(punto)).
import * as THREE from 'three';
import { Emo, Loona, Aibi, animate, wait } from '../esterni.js';
import { Fumetto } from '../motore/ui3d.js';
import { voce, sfx } from '../motore/suoni.js';

const CLASSI = { emo: Emo, loona: Loona, aibi: Aibi };
export const INFO = {
  emo: { nome: 'EMO', colore: '#8b5cf6', altezzaVera: 0.13 },
  loona: { nome: 'Loona', colore: '#ff9a3d', altezzaVera: 0.12 },
  aibi: { nome: 'AIBI', colore: '#2fbf71', altezzaVera: 0.13 },
};

// espressioni in più per gli occhi: "glitch" (rossi e disturbati) e "arrabbiato"
export function estendiVolto(face) {
  if (!face || face.__esteso) return;
  face.__esteso = true;
  const disegna = face.draw.bind(face);
  face.draw = (expr) => {
    if (expr !== 'glitch' && expr !== 'arrabbiato') return disegna(expr);
    const colore = face.eyeColor, sfuma = face.gradient;
    if (expr === 'glitch') { face.eyeColor = '#ff3045'; face.gradient = null; }
    disegna(expr === 'glitch' ? (Math.random() < 0.5 ? 'focus' : 'surprised') : 'normal');
    face.eyeColor = colore; face.gradient = sfuma;
    const { ctx: g, canvas } = face, W = canvas.width, H = canvas.height;
    if (expr === 'glitch') {
      // fette spostate a caso e righe rosse: lo schermo "impazzisce"
      for (let i = 0; i < 4; i++) {
        const y = Math.random() * H, h = 4 + Math.random() * H * 0.12, dx = (Math.random() - 0.5) * W * 0.25;
        g.drawImage(canvas, 0, y, W, h, dx, y, W, h);
      }
      g.fillStyle = 'rgba(255,48,69,0.5)';
      for (let i = 0; i < 3; i++) g.fillRect(0, Math.random() * H, W, 2 + Math.random() * 3);
    } else {
      // sopracciglia arrabbiate: triangoli del colore dello sfondo sopra gli occhi
      g.fillStyle = face.bg;
      g.beginPath(); g.moveTo(W * 0.15, H * 0.15); g.lineTo(W * 0.47, H * 0.15); g.lineTo(W * 0.47, H * 0.45); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(W * 0.85, H * 0.15); g.lineTo(W * 0.53, H * 0.15); g.lineTo(W * 0.53, H * 0.45); g.closePath(); g.fill();
    }
    face.texture.needsUpdate = true;
    if (face.onDraw) face.onDraw();
  };
}

export class RobotSimulato {
  constructor(tipo, { altezza = INFO[tipo].altezzaVera } = {}) {
    this.tipo = tipo; this.info = INFO[tipo];
    this.robot = new CLASSI[tipo]();
    estendiVolto(this.robot.face);
    this.gruppo = new THREE.Group();          // posizione e direzione nel mondo
    this.scalatore = new THREE.Group();       // grandezza (si può animare: il boss torna piccolo)
    this.scalatore.add(this.robot.group);
    this.gruppo.add(this.scalatore);
    // misura del modello
    this.robot.group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(this.robot.group);
    this.hModello = box.max.y - box.min.y;
    this.yBase = -box.min.y;
    this.robot.group.position.y = this.yBase;
    this.fumetto = new Fumetto(this.gruppo, 1, this.info.colore);
    this.setAltezza(altezza);
    this.tilt = 0;
    this.scintille = [];
    this.occupato = false;
    this.ascoltatori = {};
    // zona "testa": dove si accarezza (sensore di tocco). È invisibile ma si può toccare.
    this.testa = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.robot.group.add(this.testa);
    this.posizionaTesta();
  }
  get altezza() { return this.hModello * this.scalatore.scale.x; }
  setAltezza(h) {
    this.scalatore.scale.setScalar(h / this.hModello);
    const w = h < 0.3 ? 0.32 : 0.55 + h * 0.5; // robot vero (piccolo): fumetto piccolo
    this.fumetto.sprite.position.y = h + 0.1 + w * 0.22;
    this.fumetto.sprite.scale.set(w, w * 300 / 640, 1);
  }
  posizionaTesta() {
    // la testa è la parte alta del robot (per Loona: davanti in alto)
    const h = this.hModello, t = this.testa;
    const r = { emo: 0.045, loona: 0.035, aibi: 0.04 }[this.tipo];
    t.scale.setScalar(r / 0.5);
    t.position.set(0, h * (this.tipo === 'loona' ? 0.78 : 0.75) - this.yBase, this.tipo === 'loona' ? 0.03 : 0.01);
  }
  // cambia grandezza in modo morbido (es. alla fine il boss torna piccolo come quello vero)
  async cresci(h, sec = 1.5) {
    const da = this.altezza;
    await animate(sec, (p) => this.setAltezza(da + (h - da) * p));
  }

  // ---------- parlare (fumetto + versi, niente voce sintetica) ----------
  dici(testo, secondi) {
    const s = secondi ?? Math.max(2.5, testo.length * 0.065);
    this.fumetto.dici(testo, s);
    voce(this.tipo, testo);
    this.robot.talk(Math.min(2.5, s));
    if (this.alParlare) this.alParlare(this.info.nome, testo);
  }
  espressione(e, sec = 0) { this.robot.face && this.robot.face.set(e, sec); }

  // ---------- movimento ----------
  guarda(punto) {
    const p = this.gruppo.parent ? this.gruppo.parent.worldToLocal(punto.clone()) : punto;
    this.gruppo.rotation.y = Math.atan2(p.x - this.gruppo.position.x, p.z - this.gruppo.position.z);
  }
  // cammina (o corre) fino a un punto, nello spazio del genitore
  async vaiA(punto, velocita = 1.2) {
    const da = this.gruppo.position.clone(), a = punto.clone(); a.y = da.y;
    const dist = da.distanceTo(a);
    if (dist < 0.01) return;
    const r0 = this.gruppo.rotation.y, r1 = Math.atan2(a.x - da.x, a.z - da.z);
    let dr = r1 - r0; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI;
    await animate(0.25, (p) => (this.gruppo.rotation.y = r0 + dr * p));
    this.robot.moving = true;
    await animate(dist / velocita, (p) => this.gruppo.position.lerpVectors(da, a, p));
    this.robot.moving = false;
  }

  // ---------- glitch ----------
  setTilt(v) {
    this.tilt = THREE.MathUtils.clamp(v, 0, 1);
    if (this.tilt > 0) this.espressione('glitch'); else this.espressione('normal');
  }
  scossa() { sfx.glitch(); this.scossaT = 0.5; this.espressione('glitch'); }

  // ---------- reazioni "da robot vero" (usate dal simulatore e quando il boss è calmo) ----------
  async accarezzato() {
    if (this.occupato) return;
    this.occupato = true;
    this.espressione('love', 2.5); sfx.cuore();
    this.dici({ emo: 'Mmm, che bello! ♥', loona: 'Bau! ♥ Ancora!', aibi: 'Grazie, mi piacciono le carezze ♥' }[this.tipo], 2.5);
    await animate(0.6, (p) => (this.robot.body.rotation.z = Math.sin(p * Math.PI * 2) * 0.12));
    this.robot.body.rotation.z = 0;
    this.occupato = false;
  }
  async balla(sec = 3) {
    if (this.occupato) return;
    this.occupato = true;
    await this.robot.danceFor(sec);
    this.occupato = false;
  }
  async salta() { if (!this.occupato) { this.occupato = true; await this.robot.jump(); this.occupato = false; } }
  async gira() { if (!this.occupato) { this.occupato = true; await this.robot.spin(); this.occupato = false; } }
  async triste() { this.espressione('sad', 3); await this.robot.sad(); }
  async contento() { this.espressione('happy', 2.5); await this.robot.celebrate(); }

  update(dt, now) {
    this.robot.update(dt, now);
    this.fumetto.update(dt);
    // tremolio e occhi disturbati quando è in tilt
    if (this.tilt > 0 && this.robot.face && this.robot.face.expr === 'normal') this.robot.face.set('glitch');
    const f = this.tilt + (this.scossaT > 0 ? 1 : 0);
    if (this.scossaT > 0) this.scossaT -= dt;
    if (f > 0) {
      this.scalatore.position.set((Math.random() - 0.5) * 0.04 * f * this.altezza, 0, (Math.random() - 0.5) * 0.04 * f * this.altezza);
      this.scalatore.rotation.z = (Math.random() - 0.5) * 0.06 * f;
      if (this.robot.face && Math.random() < 0.25) this.robot.face.dirty = true; // ridisegna il glitch
    } else { this.scalatore.position.set(0, 0, 0); this.scalatore.rotation.z = 0; }
  }
}

export const creaRobot = (tipo, opzioni) => new RobotSimulato(tipo, opzioni);
export { wait };
