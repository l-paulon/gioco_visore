// ADATTATORI: trasformano ogni voce di personaggi.js in un personaggio della piazza.
// Ogni personaggio ha la stessa forma: { gruppo, altezza, pronto (Promise), tocca(), update(dt, now) }.
// I robot esistenti NON vengono modificati: si importano così come sono.
import * as THREE from 'three';
import { Emo } from '../../robot-vr/js/robots/emo.js';
import { Loona } from '../../robot-vr/js/robots/loona.js';
import { Aibi } from '../../robot-vr/js/robots/aibi.js';
import { Bubble, speak, canvasTex, roundRect, FONT } from '../../robot-vr/lab/common.js';

const AMICI = { emo: Emo, loona: Loona, aibi: Aibi };
const VOCE = { emo: 1.5, loona: 1.7, aibi: 1.3 };

// ---------- utilità ----------
// Altezza delle sole parti visibili (alcuni robot hanno oggetti nascosti, come i Lego di Binot)
function altezzaVisibile(obj) {
  obj.updateWorldMatrix(true, true);
  const box = new THREE.Box3(), tmp = new THREE.Box3();
  obj.traverseVisible((o) => {
    if (o.isMesh && o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(tmp);
    }
  });
  return box.isEmpty() ? null : box;
}
// Ridimensiona "contenuto" (dentro "contenitore") perché sia alto "altezza" metri e poggi a terra
function adatta(contenitore, contenuto, altezza) {
  contenitore.scale.setScalar(1);
  const box = altezzaVisibile(contenuto);
  if (!box) return 1;
  const h = Math.max(0.01, box.max.y - box.min.y);
  const s = altezza / h;
  contenitore.scale.setScalar(s);
  contenitore.position.y = -box.min.y * s;
  return s;
}

class Personaggio {
  constructor(voce) {
    this.voce = voce;
    this.gruppo = new THREE.Group();
    this.altezza = voce.altezza || 0.8;
    this.frasi = voce.frasi || [];
    this.nFrase = 0;
    this.pronto = Promise.resolve();
    this.fumetto = null;
  }
  // fumetto sopra la testa (per i personaggi che non ne hanno uno loro)
  creaFumetto() {
    this.fumetto = new Bubble(this.gruppo, this.altezza + 0.35, this.voce.colore || '#4d8dff');
    this.fumetto.sprite.scale.multiplyScalar(0.7);
  }
  dici(testo, pitch = 1.3, secondi = 4) {
    if (!testo) return;
    if (this.fumetto) this.fumetto.say(testo, secondi);
    speak(testo, pitch);
  }
  prossimaFrase() {
    if (!this.frasi.length) return '';
    return this.frasi[this.nFrase++ % this.frasi.length];
  }
  tocca() {}
  // comandi usati dalla storia (storia.js): un'azione precisa e una frase precisa
  fai(azione) { this.tocca(); }
  parla(testo, pitch = 1.3) { if (!this.fumetto) this.creaFumetto(); this.dici(testo, pitch, Math.max(3, testo.length * 0.07)); }
  festa() { this.fai('balla'); }
  update(dt, now) { if (this.fumetto) this.fumetto.update(now); }
}

// ---------- 1. i tre amici robot (robot-vr) ----------
class Amico extends Personaggio {
  constructor(voce) {
    super(voce);
    const Classe = AMICI[voce.robot];
    if (!Classe) throw new Error('Robot sconosciuto: ' + voce.robot);
    this.robot = new Classe();
    this.contenitore = new THREE.Group();
    this.contenitore.add(this.robot.group);
    this.gruppo.add(this.contenitore);
    adatta(this.contenitore, this.robot.group, this.altezza);
    this.creaFumetto();
    this.mosse = ['parla', 'balla', 'salta', 'gira'];
    this.nMossa = 0;
    this.occupato = false;
  }
  tocca() { return this.fai(this.mosse[this.nMossa++ % this.mosse.length]); }
  parla(testo) { this.robot.talk(Math.max(2, testo.length * 0.06)); this.robot.face && this.robot.face.set('happy', 2); super.parla(testo, VOCE[this.voce.robot]); }
  triste() { this.robot.face && this.robot.face.set('sad', 4); }
  festa() {
    if (this.occupato) return;
    this.occupato = true;
    this.robot.danceFor(6).finally(() => (this.occupato = false));
  }
  async fai(mossa) {
    if (this.occupato) return;
    this.occupato = true;
    const r = this.robot;
    try {
      if (mossa === 'parla') {
        r.face && r.face.set('happy', 3);
        r.talk(2.5);
        this.dici(this.prossimaFrase(), VOCE[this.voce.robot]);
      } else if (mossa === 'balla') {
        this.dici('Musica!', VOCE[this.voce.robot], 2);
        await r.danceFor(2.4);
      } else if (mossa === 'salta') {
        await r.jump();
      } else {
        await r.spin();
      }
    } finally { this.occupato = false; }
  }
  update(dt, now) { this.robot.update(dt, now); super.update(dt, now); }
}

// ---------- 2. i robot del Laboratorio (robot-vr/lab/*.html), anche quelli nuovi ----------
// Si legge la pagina del laboratorio, si prende il suo codice e si costruisce la classe del robot,
// senza aprire la pagina e senza modificarla.
// I file si caricano tutti insieme (in parallelo): ognuno si registra con un nome diverso.
let coda = Promise.resolve(), contatore = 0;
const cache = new Map();
function caricaClasseLaboratorio(file, modulo) {
  const chiave = modulo || file;
  if (!cache.has(chiave)) cache.set(chiave, modulo ? caricaModulo(modulo) : caricaPagina(file));
  return cache.get(chiave);
}
function caricaModulo(modulo) {
  // versione già pronta (serve dove i moduli "blob:" sono bloccati, per esempio negli artifact): uno alla volta
  const lavoro = coda.then(async () => {
    const risultato = new Promise((res) => (globalThis.__registraRobot = (Classe, opzioni) => res({ Classe, opzioni })));
    await import(new URL(modulo, document.baseURI).href);
    return risultato;
  });
  coda = lavoro.catch(() => {});
  return lavoro;
}
async function caricaPagina(file) {
  const url = new URL(file, document.baseURI).href;
  const risposta = await fetch(url);
  if (!risposta.ok) throw new Error('File non trovato: ' + file);
  const html = await risposta.text();
  const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Nel file ' + file + ' non trovo il codice del robot');
  // il robot del laboratorio si registra con startLab(Classe, opzioni): qui lo intercettiamo
  const gancio = '__registraRobot' + ++contatore;
  const codice = m[1]
    .replace(/from\s+['"]\.\/([^'"]+)['"]/g, (s, p) => `from '${new URL(p, url).href}'`)
    .replace(/^startLab\(/m, `globalThis.${gancio}(`);
  const risultato = new Promise((res) => (globalThis[gancio] = (Classe, opzioni) => res({ Classe, opzioni })));
  const blob = URL.createObjectURL(new Blob([codice], { type: 'text/javascript' }));
  try { await import(blob); } finally { URL.revokeObjectURL(blob); }
  return risultato;
}

class Laboratorio extends Personaggio {
  constructor(voce, scena) {
    super(voce);
    this.altezza = voce.altezza || 0.9;
    this.contenitore = new THREE.Group();
    this.gruppo.add(this.contenitore);
    this.scena = scena;
    this.pronto = caricaClasseLaboratorio(voce.file, voce.modulo).then(({ Classe }) => {
      const base = new THREE.Group();
      this.contenitore.add(base);
      // "lab" finto: alcuni robot (Galaxine) usano la scena e la posizione di chi guarda
      const lab = {
        scene: scena.scena,
        viewerPosition: (out = new THREE.Vector3()) => scena.camera.getWorldPosition(out),
      };
      this.robot = new Classe(base, lab);
      // solo le azioni adatte ai bambini (in personaggi.js: es. niente "chiama la mamma")
      this.azioni = (this.robot.actions || []).map((a) => a[0]).filter((a) => !voce.azioni || voce.azioni.includes(a));
      this.nAzione = 0;
      adatta(this.contenitore, base, this.altezza);
    }).catch((e) => {
      console.warn(e);
      this.creaFumetto();
      this.dici('Non riesco a caricare ' + voce.nome + ': controlla il nome del file.', 1.2, 6);
    });
  }
  occupato() { const r = this.robot; return !r || (r.isBusy ? r.isBusy() : r.action != null); }
  tocca() {
    if (!this.robot || !this.azioni.length || this.occupato()) return;
    this.robot.do(this.azioni[this.nAzione++ % this.azioni.length]);
  }
  fai(azione) { if (this.robot && this.azioni.includes(azione)) this.robot.do(azione); }
  parla(testo) { if (this.robot && this.robot.say) this.robot.say(testo, Math.max(3, testo.length * 0.07)); else super.parla(testo); }
  festa() { for (const a of ['danza', 'amico', 'balla']) if (this.azioni && this.azioni.includes(a)) return this.robot.do(a); }
  update(dt, now) { if (this.robot) this.robot.update(dt, now); super.update(dt, now); }
}

// ---------- 3. il personaggio disegnato dal bambino ----------
export const CHIAVE_DISEGNO = 'mondoRobot.disegno';
function caricaImmagine(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
function cartello(testo, colore, w = 512, h = 512) {
  const { c, g, tex } = canvasTex(w, h);
  g.fillStyle = '#fffdf6'; roundRect(g, 10, 10, w - 20, h - 20, 40); g.fill();
  g.lineWidth = 12; g.strokeStyle = colore; g.setLineDash([28, 18]); roundRect(g, 16, 16, w - 32, h - 32, 36); g.stroke();
  g.setLineDash([]); g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 150px ${FONT}`; g.fillText('✏️', w / 2, h * 0.38);
  g.font = `800 64px ${FONT}`; testo.split('\n').forEach((t, i) => g.fillText(t, w / 2, h * 0.68 + i * 70));
  tex.needsUpdate = true; return { tex, c };
}

class Disegno extends Personaggio {
  constructor(voce) {
    super(voce);
    this.carta = new THREE.Group();
    this.gruppo.add(this.carta);
    this.creaFumetto();
    this.salto = 0;
    let salvato = null;
    try { salvato = JSON.parse(localStorage.getItem(CHIAVE_DISEGNO) || 'null'); } catch { salvato = null; }
    // con "file" si usa il PNG del repository (uguale su tutti i dispositivi);
    // senza "file" si usa l'ultimo disegno salvato su questo dispositivo con disegna.html
    if (voce.file) salvato = null;
    const src = voce.file ? new URL(voce.file, document.baseURI).href : salvato && salvato.img ? salvato.img : null;
    if (salvato && salvato.nome) this.nome = salvato.nome;
    if (salvato && salvato.frase) this.frasi = [salvato.frase, ...this.frasi];
    this.pronto = (src ? caricaImmagine(src).then((img) => this.mettiImmagine(img)) : Promise.reject())
      .catch(() => {
        this.vuoto = true;
        const { tex } = cartello('Disegnami!', voce.colore || '#ff5fa8');
        this.mettiTexture(tex, 1);
        this.frasi = ['Non mi hanno ancora disegnato! Apri la pagina Disegna.'];
      });
  }
  mettiImmagine(img) {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
    this.mettiTexture(tex, img.width / img.height);
  }
  mettiTexture(tex, aspetto) {
    const h = this.altezza, w = h * aspetto;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide });
    const foglio = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    foglio.position.y = h / 2;
    this.carta.add(foglio);
  }
  tocca() {
    this.salto = 1;
    this.dici(this.prossimaFrase(), 1.6);
  }
  fai() { this.salto = 1; }
  parla(testo) { this.salto = 1; super.parla(testo, 1.6); }
  update(dt, now) {
    // ondeggia come un burattino di carta e, quando lo tocchi, salta e fa una giravolta
    this.carta.rotation.z = Math.sin(now * 2.2) * 0.05;
    if (this.salto > 0) {
      this.salto = Math.max(0, this.salto - dt * 1.2);
      const p = 1 - this.salto;
      this.carta.position.y = Math.sin(p * Math.PI) * 0.25;
      this.carta.rotation.y = p * Math.PI * 2;
    } else { this.carta.position.y = 0; this.carta.rotation.y = 0; }
    super.update(dt, now);
  }
}

// ---------- 4. un posto prenotato: cassa misteriosa ----------
class InArrivo extends Personaggio {
  constructor(voce) {
    super(voce);
    const { c, g, tex } = canvasTex(256, 256);
    g.fillStyle = voce.colore || '#f5b800'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 18; g.strokeRect(9, 9, 238, 238);
    g.fillStyle = '#fff'; g.font = `800 190px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', 128, 140); tex.needsUpdate = true;
    const lato = 0.45;
    this.cassa = new THREE.Mesh(new THREE.BoxGeometry(lato, lato, lato), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    this.cassa.position.y = lato / 2;
    this.gruppo.add(this.cassa);
    this.altezza = lato;
    this.creaFumetto();
    this.scossa = 0;
  }
  tocca() { this.scossa = 1; this.dici(this.prossimaFrase(), 1.4); }
  fai() { this.scossa = 1; }
  update(dt, now) {
    this.scossa = Math.max(0, this.scossa - dt * 1.5);
    this.cassa.rotation.y = now * 0.4;
    this.cassa.rotation.z = Math.sin(now * 30) * 0.12 * this.scossa;
    this.cassa.position.y = 0.225 + Math.abs(Math.sin(now * 2)) * 0.04;
    super.update(dt, now);
  }
}

export function creaPersonaggio(voce, scena) {
  switch (voce.tipo) {
    case 'amico': return new Amico(voce);
    case 'laboratorio': return new Laboratorio(voce, scena);
    case 'disegno': return new Disegno(voce);
    default: return new InArrivo(voce);
  }
}
