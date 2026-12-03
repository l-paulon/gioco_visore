// COMANDI: mouse e tastiera sul PC (limita = funzione che tiene il giocatore dentro la stanza), controller e mani nel visore (VR e realtà mista).
// - Un oggetto con userData.clic = funzione si attiva con clic / grilletto / pizzico.
// - Un oggetto con userData.terreno = true è il pavimento: lì ci si sposta (teletrasporto nel visore, camminata sul PC).
// - mani() restituisce la posizione delle mani (o dei controller): la usano i giochi di movimento.
import * as THREE from 'three';

const giu = new THREE.Vector3(0, -1, 0);
const rot = new THREE.Matrix4();
const tmp = new THREE.Vector3();

export class Comandi {
  constructor({ renderer, camera, rig, scena }) {
    Object.assign(this, { renderer, camera, rig, scena });
    this.radici = new Set();      // oggetti in cui cercare cose cliccabili
    this.terreni = [];            // pavimenti su cui ci si può spostare
    this.raggio = new THREE.Raycaster();
    this.raggio.camera = camera;  // per colpire anche gli sprite
    this.teletrasporto = true;
    this.ultimoInput = performance.now();
    this.alArrivo = null;         // funzione chiamata dopo uno spostamento
    this.modalita = 'pc';
    this.camminata = null;
    this.tasti = new Set();
    this.yaw = 0; this.pitch = -0.12;

    // segno del teletrasporto
    this.segno = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 32), new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.85, depthWrite: false }));
    this.segno.rotation.x = -Math.PI / 2; this.segno.visible = false; this.segno.renderOrder = 5;
    scena.add(this.segno);

    this.preparaMouse();
    this.preparaController();
  }
  registra(obj) { this.radici.add(obj); return obj; }
  togli(obj) { this.radici.delete(obj); }

  // primo oggetto colpito: cliccabile o pavimento
  cerca() {
    const lista = [...this.radici, ...this.terreni].filter((o) => o.visible && o.parent);
    const colpi = this.raggio.intersectObjects(lista, true);
    for (const c of colpi) {
      let visibile = true;
      for (let q = c.object; q; q = q.parent) if (!q.visible) { visibile = false; break; }
      if (!visibile || c.object.userData.ignora) continue;
      let o = c.object;
      while (o && !o.userData.clic && !o.userData.terreno) o = o.parent;
      if (!o) continue;
      if (o.userData.disattivo) return null;
      return { oggetto: o, punto: c.point, terreno: !!o.userData.terreno && !o.userData.clic };
    }
    return null;
  }
  attiva(trovato) {
    this.ultimoInput = performance.now();
    if (!trovato) return;
    if (!trovato.terreno) { trovato.oggetto.userData.clic(trovato.punto); return; }
    if (this.suTerreno) { this.suTerreno(trovato.punto); return; } // es. lanciare la palla a Loona
    if (!this.teletrasporto) return;
    // nel visore ci si sposta solo con la levetta (niente teletrasporto puntando il pavimento)
    if (this.modalita === 'pc') this.cammina(trovato.punto);
  }
  evidenzia(chiave, trovato) {
    const o = trovato && !trovato.terreno ? trovato.oggetto : null;
    const prima = this['sopra' + chiave];
    if (prima === o) return;
    if (prima && prima.userData.sopra) prima.userData.sopra(false);
    if (o && o.userData.sopra) o.userData.sopra(true);
    this['sopra' + chiave] = o;
  }

  // ---------- spostamenti ----------
  // porta i piedi del giocatore nel punto indicato (nel visore tiene conto di dove si trova la testa nella stanza)
  vaiA(punto, yaw = null) {
    this.camminata = null;
    if (yaw !== null) this.giraVerso(yaw);
    const testa = this.testaLocale();
    tmp.set(testa.x, 0, testa.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rig.rotation.y);
    this.rig.position.set(punto.x - tmp.x, 0, punto.z - tmp.z);
    if (this.alArrivo) this.alArrivo();
  }
  // gira il giocatore in modo che guardi nella direzione "yaw"
  giraVerso(yaw) {
    if (this.modalita === 'pc') { this.rig.rotation.y = 0; this.yaw = yaw; this.applicaSguardo(); return; }
    const q = new THREE.Quaternion(); this.camera.getWorldQuaternion(q);
    const avanti = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const attuale = Math.atan2(-avanti.x, -avanti.z);
    // ruota intorno alla testa, così chi gioca non "scivola"
    const testa = new THREE.Vector3(); this.camera.getWorldPosition(testa);
    const d = yaw - attuale;
    this.rig.rotation.y += d;
    const off = this.rig.position.clone().sub(testa).applyAxisAngle(new THREE.Vector3(0, 1, 0), d);
    this.rig.position.copy(testa).add(off); this.rig.position.y = 0;
  }
  testaLocale() { return this.modalita === 'pc' ? new THREE.Vector3() : this.camera.position.clone(); }
  // posizione dei piedi e direzione dello sguardo del giocatore, nel mondo
  piedi(out = new THREE.Vector3()) { this.camera.getWorldPosition(out); out.y = 0; return out; }
  sguardo() {
    const q = new THREE.Quaternion(); this.camera.getWorldQuaternion(q);
    const a = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    return Math.atan2(-a.x, -a.z);
  }
  cammina(punto) { this.camminata = punto.clone(); this.camminata.y = 0; }
  applicaSguardo() { this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }

  // ---------- PC ----------
  preparaMouse() {
    const el = this.renderer.domElement;
    const pos = new THREE.Vector2();
    const daEvento = (e) => { pos.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); this.raggio.setFromCamera(pos, this.camera); };
    let inizio = null, ultimo = null;
    el.addEventListener('pointerdown', (e) => { inizio = ultimo = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); this.ultimoInput = performance.now(); });
    el.addEventListener('pointermove', (e) => {
      if (inizio && ultimo) {
        this.yaw += (e.clientX - ultimo[0]) * 0.004;
        this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - ultimo[1]) * 0.003, -1.2, 0.9);
        this.applicaSguardo();
        ultimo = [e.clientX, e.clientY];
        return;
      }
      daEvento(e);
      const t = this.cerca();
      this.evidenzia('Mouse', t);
      el.style.cursor = t && !t.terreno ? 'pointer' : 'grab';
      this.segno.visible = !!(t && t.terreno && (this.teletrasporto || this.suTerreno));
      if (this.segno.visible) { this.segno.position.copy(t.punto); this.segno.position.y += 0.02; }
    });
    el.addEventListener('pointerup', (e) => {
      const era = inizio; inizio = null;
      if (!era || Math.hypot(e.clientX - era[0], e.clientY - era[1]) > 6) return; // era un trascinamento
      daEvento(e);
      this.attiva(this.cerca());
    });
    addEventListener('keydown', (e) => { this.tasti.add(e.key.toLowerCase()); this.ultimoInput = performance.now(); });
    addEventListener('keyup', (e) => this.tasti.delete(e.key.toLowerCase()));
    this.applicaSguardo();
  }

  // ---------- visore ----------
  preparaController() {
    const xr = this.renderer.xr;
    this.controller = [];
    this.manoTracciata = [];
    for (let i = 0; i < 2; i++) {
      const c = xr.getController(i);
      const linea = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
      linea.scale.z = 3; linea.userData.ignora = true;
      c.add(linea);
      // pallina sulla mano: si vede dove si tocca nei giochi di movimento
      const punta = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      punta.userData.ignora = true; c.add(punta);
      c.userData.linea = linea;
      c.addEventListener('connected', (e) => { c.userData.sorgente = e.data; linea.visible = e.data.targetRayMode !== 'screen'; });
      c.addEventListener('disconnected', () => { c.userData.sorgente = null; });
      c.addEventListener('select', () => {
        this.puntaDa(c);
        this.attiva(this.cerca());
      });
      this.rig.add(c);
      this.controller.push(c);
      const mano = xr.getHand(i);
      this.rig.add(mano);
      this.manoTracciata.push(mano);
    }
  }
  puntaDa(c) {
    rot.identity().extractRotation(c.matrixWorld);
    this.raggio.ray.origin.setFromMatrixPosition(c.matrixWorld);
    this.raggio.ray.direction.set(0, 0, -1).applyMatrix4(rot);
  }
  // posizioni delle mani nel mondo (punta dell'indice se le mani sono tracciate, altrimenti il controller)
  mani() {
    if (this.modalita === 'pc') return [];
    const out = [];
    for (let i = 0; i < 2; i++) {
      const mano = this.manoTracciata[i];
      const dito = mano.joints && mano.joints['index-finger-tip'];
      if (dito && dito.visible) { out.push(dito.getWorldPosition(new THREE.Vector3())); continue; }
      const c = this.controller[i];
      if (c.userData.sorgente) out.push(c.getWorldPosition(new THREE.Vector3()));
    }
    return out;
  }

  update(dt) {
    if (this.modalita === 'pc') {
      // camminata verso il punto cliccato e tasti WASD / frecce
      const avanti = (this.tasti.has('w') || this.tasti.has('arrowup')) - (this.tasti.has('s') || this.tasti.has('arrowdown'));
      const lato = (this.tasti.has('d') || this.tasti.has('arrowright')) - (this.tasti.has('a') || this.tasti.has('arrowleft'));
      if (avanti || lato) {
        this.camminata = null;
        const v = new THREE.Vector3(lato, 0, -avanti).normalize().multiplyScalar(3 * dt).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
        if (this.teletrasporto) this.rig.position.add(v);
      }
      if (this.camminata) {
        const d = tmp.copy(this.camminata).sub(this.rig.position); d.y = 0;
        const l = d.length();
        if (l < 0.05) { this.camminata = null; if (this.alArrivo) this.alArrivo(); }
        else this.rig.position.addScaledVector(d, Math.min(1, (4 * dt) / l));
      }
      if (this.limita) this.limita(this.rig.position);
      return;
    }
    // nel visore: raggi, evidenziazione, segno del teletrasporto, giro a scatti con la levetta
    let segno = false;
    this.controller.forEach((c, i) => {
      if (!c.userData.sorgente) { this.evidenzia('C' + i, null); return; }
      this.puntaDa(c);
      const t = this.cerca();
      this.evidenzia('C' + i, t);
      c.userData.linea.scale.z = t ? Math.max(0.05, t.punto.distanceTo(this.raggio.ray.origin)) : 3;
      if (t && t.terreno && this.suTerreno && !segno) { segno = true; this.segno.position.copy(t.punto); this.segno.position.y += 0.02; }
      const gp = c.userData.sorgente.gamepad;
      const sinistra = c.userData.sorgente.handedness === 'left';
      // levetta SINISTRA: si cammina (piano, nella direzione dello sguardo)
      if (gp && gp.axes.length >= 4 && sinistra) {
        const lx = gp.axes[2], ly = gp.axes[3];
        if (this.teletrasporto && Math.hypot(lx, ly) > 0.18) {
          this.ultimoInput = performance.now();
          const yaw = this.sguardo(), v = 1.3 * dt;
          const avanti = -ly, lato = lx;
          const dx = (-Math.sin(yaw) * avanti + Math.cos(yaw) * lato) * v, dz = (-Math.cos(yaw) * avanti - Math.sin(yaw) * lato) * v;
          this.rig.position.x += dx; this.rig.position.z += dz;
          // limiti della stanza sulla testa (non sul centro del "rig")
          if (this.limita) {
            const testa = this.camera.getWorldPosition(new THREE.Vector3()), prima = testa.clone();
            this.limita(testa); this.rig.position.x += testa.x - prima.x; this.rig.position.z += testa.z - prima.z;
          }
        }
        return;
      }
      // levetta DESTRA: si gira a scatti di 30° (più comodo per lo stomaco di una rotazione continua)
      if (gp && gp.axes.length >= 4) {
        const x = gp.axes[2];
        if (Math.abs(x) > 0.7 && !c.userData.girato) { c.userData.girato = true; this.ultimoInput = performance.now(); this.giraVerso(this.sguardo() - Math.sign(x) * Math.PI / 6); }
        if (Math.abs(x) < 0.3) c.userData.girato = false;
      }
    });
    this.segno.visible = segno;
  }
}
