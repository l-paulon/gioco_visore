// TRASMISSIONE PER LO SPETTATORE: manda in diretta quello che vede chi gioca a spettatore.html
// (per proiettarlo in aula). Funziona così:
// - chi gioca attiva la trasmissione e riceve un CODICE di 4 cifre;
// - lo spettatore apre spettatore.html e scrive il codice;
// - i due si trovano tramite il server pubblico gratuito di PeerJS e poi il video va DIRETTAMENTE
//   dal visore allo spettatore (WebRTC), senza passare da un nostro server.
// Sul PC si trasmette la tela del gioco. Nel visore la tela non viene disegnata, quindi ogni tanto
// si disegna su di essa la vista della testa di chi gioca (piccola, ~15 immagini al secondo, ammorbidita
// per non far venire il mal di mare a chi guarda il proiettore).
import * as THREE from 'three';

const PREFISSO = 'torre-dei-robot-';
const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm';

export class Trasmissione {
  constructor({ renderer, scena, camera }) {
    Object.assign(this, { renderer, scena, camera });
    this.codice = null; this.stato = 'spenta'; this.spettatori = new Map();
    this.camSpett = new THREE.PerspectiveCamera(75, 16 / 9, 0.03, 600);
    this.t = 0; this.alCambio = null;
    this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.primo = true;
  }
  get attiva() { return this.stato === 'attiva' || this.stato === 'collegata'; }
  imposta(stato) { this.stato = stato; this.alCambio && this.alCambio(this); }

  async avvia() {
    if (this.peer) return this.codice;
    this.imposta('avvio');
    const { Peer } = await import(PEERJS);
    this.stream = this.renderer.domElement.captureStream(0); // 0 = un'immagine solo quando la chiediamo noi
    this.traccia = this.stream.getVideoTracks()[0];
    // un codice libero: se è già usato da un'altra torre se ne prova un altro
    for (let tentativo = 0; tentativo < 5; tentativo++) {
      const codice = String(1000 + Math.floor(Math.random() * 9000));
      try {
        this.peer = await new Promise((ok, ko) => {
          const p = new Peer(PREFISSO + codice);
          p.on('open', () => ok(p));
          p.on('error', (e) => { p.destroy(); ko(e); });
        });
        this.codice = codice; break;
      } catch (e) { if (e.type !== 'unavailable-id') { this.imposta('errore'); throw e; } }
    }
    if (!this.peer) { this.imposta('errore'); throw new Error('nessun codice libero'); }
    // uno spettatore si collega con i dati; noi lo chiamiamo col video
    this.peer.on('connection', (conn) => {
      conn.on('open', () => {
        const chiamata = this.peer.call(conn.peer, this.stream);
        this.spettatori.set(conn.peer, { conn, chiamata });
        this.imposta('collegata');
        if (this.ultimo) conn.send(this.ultimo);
      });
      conn.on('close', () => { this.spettatori.delete(conn.peer); this.imposta(this.spettatori.size ? 'collegata' : 'attiva'); });
    });
    this.peer.on('disconnected', () => this.peer && !this.peer.destroyed && this.peer.reconnect());
    this.peer.on('error', (e) => console.warn('[spettatore]', e.type)); // errori di rete: si riprova da soli
    // battito: ogni 2 secondi un "ci sono" allo spettatore (se non arriva, lo spettatore si ricollega)
    clearInterval(this.battito);
    this.battito = setInterval(() => { for (const { conn } of this.spettatori.values()) if (conn.open) try { conn.send({ ping: Date.now() }); } catch { /* niente */ } }, 2000);
    this.imposta('attiva');
    return this.codice;
  }
  ferma() {
    clearInterval(this.battito);
    if (this.peer) this.peer.destroy();
    this.peer = null; this.codice = null; this.spettatori.clear(); this.imposta('spenta');
  }
  // testi per lo spettatore (piano, sottotitoli): li mostra sopra il video
  invia(dati) {
    this.ultimo = { ...(this.ultimo || {}), ...dati };
    for (const { conn } of this.spettatori.values()) if (conn.open) conn.send(dati);
  }
  // da chiamare DOPO aver disegnato il fotogramma del gioco
  dopoIlRender(dt) {
    if (!this.spettatori.size || !this.traccia) return;
    this.t += dt;
    if (this.t < (this.renderer.xr.isPresenting ? 1 / 10 : 1 / 15)) return;
    this.t = 0;
    const r = this.renderer;
    if (r.xr.isPresenting) {
      // vista della testa, ammorbidita
      const xrCam = r.xr.getCamera();
      const pos = new THREE.Vector3(), q = new THREE.Quaternion();
      xrCam.matrixWorld.decompose(pos, q, new THREE.Vector3());
      if (this.primo) { this.camSpett.position.copy(pos); this.camSpett.quaternion.copy(q); this.primo = false; }
      this.camSpett.position.lerp(pos, 0.5); this.camSpett.quaternion.slerp(q, 0.35);
      const tela = r.domElement;
      if (tela.width !== 640) { tela.width = 640; tela.height = 360; }
      this.camSpett.aspect = 16 / 9; this.camSpett.updateProjectionMatrix();
      const prima = r.getRenderTarget();
      r.xr.enabled = false;
      const pr = r.getPixelRatio();
      r.setRenderTarget(null); r.setViewport(0, 0, 640 / pr, 360 / pr);
      r.render(this.scena, this.camSpett);
      r.xr.enabled = true;
      r.setRenderTarget(prima); // si torna al bersaglio del visore
    } else this.primo = true;
    if (this.traccia.requestFrame) this.traccia.requestFrame();
  }
}
