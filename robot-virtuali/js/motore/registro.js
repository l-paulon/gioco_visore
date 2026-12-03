// REGISTRO DELLE PRESTAZIONI e IMPOSTAZIONI DELL'OPERATORE.
// Ogni sessione salva gli eventi misurabili (prove, errori, tempi di reazione, aiuti) nel browser.
// L'area operatore li mostra e li esporta in CSV. Non è uno strumento diagnostico: serve a seguire l'andamento.
const CHIAVE = 'robotVirtuali.registro.v1';
const CHIAVE_IMP = 'robotVirtuali.impostazioni.v1';
const MAX_SESSIONI = 60;

let dati = null, sessione = null;
function carica() {
  if (dati) return dati;
  try { dati = JSON.parse(localStorage.getItem(CHIAVE) || '{"sessioni":[]}'); } catch { dati = { sessioni: [] }; }
  return dati;
}
function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* pieno */ } }

export function nuovaSessione(info = {}) {
  carica();
  sessione = { id: Date.now().toString(36), inizio: new Date().toISOString(), ...info, eventi: [] };
  dati.sessioni.push(sessione);
  if (dati.sessioni.length > MAX_SESSIONI) dati.sessioni.splice(0, dati.sessioni.length - MAX_SESSIONI);
  salva();
}
// es. misura('emo', 'gonogo', { esito: 'impulsiva', rt: 640, livello: 2 })
export function misura(piano, prova, valori = {}) {
  if (!sessione) nuovaSessione({ modo: 'senza menu' });
  sessione.eventi.push({ t: Math.round((Date.now() - Date.parse(sessione.inizio)) / 100) / 10, piano, prova, ...valori });
  salva();
}
export const sessioni = () => carica().sessioni;
export function cancellaRegistro() { dati = { sessioni: [] }; sessione = null; salva(); }

// riepilogo per piano di una sessione: numero di prove, errori, tempo medio di reazione
export function riepilogo(s) {
  const per = {};
  for (const e of s.eventi) {
    const k = e.piano + ' · ' + e.prova;
    const r = (per[k] ||= { prove: 0, corrette: 0, errori: 0, aiuti: 0, rt: [] });
    r.prove++;
    if (e.esito === 'giusto' || e.esito === 'ok') r.corrette++;
    else if (e.esito === 'aiuto') r.aiuti++;
    else if (e.esito) r.errori++;
    if (typeof e.rt === 'number') r.rt.push(e.rt);
  }
  return Object.entries(per).map(([k, r]) => ({ prova: k, ...r, rtMedio: r.rt.length ? Math.round(r.rt.reduce((a, b) => a + b, 0) / r.rt.length) : null }));
}
export function csv() {
  const righe = [['sessione', 'inizio', 'modo', 't_secondi', 'piano', 'prova', 'esito', 'rt_ms', 'livello', 'dettaglio']];
  for (const s of carica().sessioni) for (const e of s.eventi) {
    const { t, piano, prova, esito = '', rt = '', livello = '', ...resto } = e;
    righe.push([s.id, s.inizio, s.modo || '', t, piano, prova, esito, rt, livello, JSON.stringify(resto)]);
  }
  return righe.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
}

// ---------- impostazioni dell'operatore ----------
const IMP_BASE = { livelloIniziale: {}, aiutiAutomatici: true, erroriPrimaDellAiuto: 3, filmato: true, narrazione: true };
export function impostazioni() {
  try { return { ...IMP_BASE, ...JSON.parse(localStorage.getItem(CHIAVE_IMP) || '{}') }; } catch { return { ...IMP_BASE }; }
}
export function salvaImpostazioni(imp) { try { localStorage.setItem(CHIAVE_IMP, JSON.stringify(imp)); } catch { /* niente */ } }
