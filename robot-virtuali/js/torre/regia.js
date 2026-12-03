// REGIA: dissolvenze, cartelli con il nome del piano, posti da cui guardare.
// Regole (vedi il documento di design): non si sposta mai la vista di chi gioca a scatti;
// ogni cambio di posto o di scena passa per una breve dissolvenza al nero.
import * as THREE from 'three';
import { animate } from '../esterni.js';
import { pannello } from '../motore/ui3d.js';

export class Regia {
  constructor({ scena, camera, comandi, renderer }) {
    Object.assign(this, { scena, camera, comandi, renderer });
    // FINESTRA ZOOM: una seconda camera inquadra da vicino la cosa da usare; l'immagine va su un pannello
    // davanti a chi gioca (come un "picture in picture"). Così nel visore la vista non viene mai spostata.
    this.camZoom = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 60);
    this.rtZoom = new THREE.WebGLRenderTarget(768, 432);
    this.rtZoom.texture.colorSpace = THREE.SRGBColorSpace;
    this.finestra = new THREE.Group(); this.finestra.visible = false; scena.add(this.finestra);
    const cornice = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.58), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    const schermo = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.53), new THREE.MeshBasicMaterial({ map: this.rtZoom.texture }));
    schermo.position.z = 0.002; this.finestra.add(cornice, schermo);
    this.finestra.traverse((m) => (m.userData.ignora = true));
    this.alone = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthTest: false }));
    this.alone.renderOrder = 50; this.alone.visible = false; this.alone.userData.ignora = true; scena.add(this.alone);
    this.zoomInfo = null;
    // una sfera nera intorno agli occhi: funziona uguale sul PC e nel visore
    this.velo = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    this.velo.renderOrder = 9999; this.velo.visible = false; this.velo.userData.ignora = true;
    camera.add(this.velo);
    // il segno a terra del "posto giusto"
    this.orme = new THREE.Group();
    const anello = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 40), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, depthWrite: false }));
    anello.rotation.x = -Math.PI / 2; anello.position.y = 0.02; this.orme.add(anello);
    const freccia = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 3), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    freccia.rotation.x = -Math.PI / 2; freccia.position.set(0, 0.03, -0.48); this.orme.add(freccia);
    this.orme.visible = false; scena.add(this.orme);
    this.cartello3d = new THREE.Group(); scena.add(this.cartello3d);
    this.tCartello = 0;
  }
  async buio(sec = 0.25) { this.tBuio = 0; this.velo.visible = true; const da = this.velo.material.opacity; await animate(sec, (p) => (this.velo.material.opacity = da + (1 - da) * p)); }
  async luce(sec = 0.35) { await animate(sec, (p) => (this.velo.material.opacity = 1 - p)); this.velo.visible = false; }
  async dissolvenza(fn, sec = 0.25) { await this.buio(sec); await fn(); await this.luce(sec + 0.1); }

  // porta chi gioca nel "posto" di una fase (punto nel mondo, yaw = dove guardare).
  // Sul PC si può alzare la camera (vista dall'alto per le griglie) e inclinarla.
  async posiziona(punto, yaw = 0, { pitchPC = -0.15, altezzaPC = 1.6, dolce = true } = {}) {
    const fai = () => {
      const c = this.comandi;
      c.vaiA(punto, yaw);
      if (c.modalita === 'pc') { this.camera.position.y = altezzaPC; c.pitch = pitchPC; c.applicaSguardo(); }
      this.orme.position.set(punto.x, punto.y, punto.z); this.orme.rotation.y = yaw;
      this.posto = { punto: punto.clone(), yaw };
    };
    if (dolce) await this.dissolvenza(fai); else fai();
  }
  // cartello con il nome del piano (come i nomi delle zone nei videogiochi): sul PC in HTML, nel visore in 3D
  cartello(titolo, sottotitolo = '') {
    const el = document.getElementById('cartello');
    if (el) {
      el.querySelector('b').textContent = titolo; el.querySelector('span').textContent = sottotitolo;
      el.classList.remove('vai'); void el.offsetWidth; el.classList.add('vai');
    }
    if (this.comandi.modalita !== 'pc') {
      this.cartello3d.clear();
      const p = pannello({ titolo, testo: sottotitolo, larghezza: 1.2, colore: '#ffd23f', sfondo: 'rgba(20,22,35,0.85)', inchiostro: '#ffffff', dim: 1.1 });
      const davanti = new THREE.Vector3(0, 0, -1.6).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
      davanti.y = 0; davanti.setLength(1.6);
      const occhi = this.camera.getWorldPosition(new THREE.Vector3());
      p.position.copy(occhi).add(davanti); p.position.y = occhi.y + 0.25;
      p.lookAt(occhi.x, p.position.y, occhi.z);
      this.cartello3d.add(p); this.tCartello = 4;
    }
  }
  // zoom su una cosa (Object3D o punto nel mondo) con titolo e spiegazione, per "sec" secondi
  zoom(cosa, { titolo = '', testo = '', sec = 5.5 } = {}) {
    const box = cosa.isBox3 ? cosa : cosa.isObject3D ? new THREE.Box3().setFromObject(cosa) : null;
    const centro = box && !box.isEmpty() ? box.getCenter(new THREE.Vector3()) : (cosa.isObject3D ? cosa.getWorldPosition(new THREE.Vector3()) : cosa.clone());
    if (cosa.isBox3) cosa = null;
    // grandezza della cosa (limitata: la camera non deve finire fuori dalla stanza)
    const grande = box && !box.isEmpty() ? THREE.MathUtils.clamp(box.getSize(new THREE.Vector3()).length() * 0.6, 0.35, 1.2) : 0.6;
    const occhi = this.camera.getWorldPosition(new THREE.Vector3());
    const verso = occhi.clone().sub(centro); verso.y = 0; verso.normalize();
    // la finestra: davanti a chi gioca, un po' in alto a sinistra (a destra c'è la pulsantiera dell'ascensore)
    const q = this.camera.getWorldQuaternion(new THREE.Quaternion());
    const avanti = new THREE.Vector3(0, 0, -1).applyQuaternion(q); avanti.y = 0; avanti.normalize();
    const destra = new THREE.Vector3(-avanti.z, 0, avanti.x);
    this.finestra.position.copy(occhi).addScaledVector(avanti, 1.15).addScaledVector(destra, -0.34); this.finestra.position.y = occhi.y + 0.12;
    this.finestra.lookAt(occhi.x, this.finestra.position.y, occhi.z);
    while (this.finestra.children.length > 2) this.finestra.remove(this.finestra.children[2]);
    const t = pannello({ titolo, testo, larghezza: 0.98, colore: '#ffd23f', sfondo: 'rgba(20,22,35,0.92)', inchiostro: '#ffffff', dim: 0.8 });
    t.position.y = -0.29 - t.userData.altezza / 2 - 0.02; t.userData.ignora = true; this.finestra.add(t);
    this.finestra.visible = true; this.finestra.scale.setScalar(0.01);
    this.alone.position.copy(centro); this.alone.scale.setScalar(grande * 0.9); this.alone.visible = true;
    this.zoomInfo = { centro, verso, grande, t: 0, sec };
    animate(0.35, (p) => this.finestra.scale.setScalar(Math.max(0.01, p)));
    return new Promise((r) => (this.zoomInfo.fine = r));
  }
  update(dt) {
    // sicurezza: il nero di una dissolvenza non resta mai più di 2 secondi (mai schermo nero nel visore)
    if (this.velo.visible) { this.tBuio = (this.tBuio || 0) + dt; if (this.tBuio > 2) { this.velo.material.opacity = 0; this.velo.visible = false; } } else this.tBuio = 0;
    if (this.zoomInfo) {
      const z = this.zoomInfo; z.t += dt;
      // la camera si avvicina piano (effetto zoom) e gira un poco intorno alla cosa
      const k = Math.min(1, z.t / z.sec), dist = z.grande * (2.4 - 1.0 * k), ang = (k - 0.5) * 0.5;
      const dir = z.verso.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      this.camZoom.position.copy(z.centro).addScaledVector(dir, dist); this.camZoom.position.y = z.centro.y + z.grande * 0.7;
      this.camZoom.lookAt(z.centro);
      const occhi = this.camera.getWorldPosition(new THREE.Vector3());
      this.alone.lookAt(occhi); this.alone.material.opacity = 0.5 + Math.sin(z.t * 6) * 0.4;
      // nel visore l'immagine dello zoom si aggiorna 5 volte al secondo (un disegno in più per fotogramma costerebbe troppo)
      z.prossimo = (z.prossimo || 0) - dt;
      const disegna = !this.renderer.xr.isPresenting || z.prossimo <= 0;
      if (disegna) z.prossimo = 0.2;
      const xr = this.renderer.xr.enabled;
      if (disegna) {
        this.finestra.visible = false; this.alone.visible = false; // non devono comparire nella propria inquadratura
        // IMPORTANTE: nel visore il bersaglio attuale è quello del visore: va rimesso com'era, non "null"
        // (con null il fotogramma finirebbe sulla pagina e nel visore si vedrebbe nero)
        const prima = this.renderer.getRenderTarget();
        this.renderer.xr.enabled = false;
        this.renderer.setRenderTarget(this.rtZoom); this.renderer.render(this.scena, this.camZoom); this.renderer.setRenderTarget(prima);
        this.renderer.xr.enabled = xr;
        this.finestra.visible = true; this.alone.visible = true;
      }
      if (z.t >= z.sec) {
        this.zoomInfo = null; this.alone.visible = false;
        animate(0.3, (p) => this.finestra.scale.setScalar(Math.max(0.01, 1 - p))).then(() => (this.finestra.visible = false));
        z.fine && z.fine();
      }
    }
    if (this.tCartello > 0) {
      this.tCartello -= dt;
      const p = this.cartello3d.children[0];
      if (p) p.material.opacity = Math.min(1, this.tCartello);
      if (this.tCartello <= 0) this.cartello3d.clear();
    }
    // il segno a terra compare solo se ci si è allontanati dal posto giusto
    if (this.posto) {
      const piedi = this.comandi.piedi();
      this.orme.visible = piedi.distanceTo(this.posto.punto) > 0.6;
    }
  }
}
