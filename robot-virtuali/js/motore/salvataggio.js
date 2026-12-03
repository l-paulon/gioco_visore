// SALVATAGGIO: i progressi restano nel browser (PC o visore) anche se si chiude tutto.
// "Nuova partita" azzera i piani superati ma ricorda cosa si è già visto, così sfide e domande cambiano.
import { CHIAVE_SALVATAGGIO as CHIAVE } from '../config.js';
import { impostazioni } from './registro.js';
const VUOTO = () => ({ piani: {}, livelli: {}, visti: {}, recenti: {}, partite: 0, finale: false, iniziata: false, moduli: [], indizi: [], filmatoVisto: false });

let stato = null;
export function leggi() {
  if (stato) return stato;
  try { stato = { ...VUOTO(), ...JSON.parse(localStorage.getItem(CHIAVE) || '{}') }; } catch { stato = VUOTO(); }
  return stato;
}
export function scrivi(fn) {
  const s = leggi();
  fn(s);
  try { localStorage.setItem(CHIAVE, JSON.stringify(s)); } catch { /* memoria piena o bloccata: si gioca lo stesso */ }
  return s;
}
export function nuovaPartita() {
  // i piani e i moduli ripartono da zero; gli indizi della trama trovati restano (sono una collezione)
  scrivi((s) => { s.piani = {}; s.moduli = []; s.finale = false; s.iniziata = true; s.partite = (s.partite || 0) + 1; });
}
export function cancellaTutto() {
  stato = VUOTO();
  try { localStorage.removeItem(CHIAVE); } catch { /* niente */ }
}
export const superato = (piano) => !!leggi().piani[piano];
// livello di una sfida: sale ogni volta che la si vince (rigiocando è più difficile)
// (l'operatore può scegliere il livello di partenza)
// BASE = livello della prima partita (2: un po' più impegnativo del minimo; si scende a 1 se serve)
const BASE = 2;
export const livello = (sfida) => leggi().livelli[sfida] || impostazioni().livelloIniziale[sfida] || BASE;
// difficoltà "a gradini": sale dopo una sfida riuscita bene, scende di uno se è andata con molti errori
export function vinto(piano, stelle, sfide = []) {
  scrivi((s) => {
    for (const k of sfide) { const l = s.livelli[k] || impostazioni().livelloIniziale[k] || BASE; s.livelli[k] = Math.max(1, Math.min(5, l + (stelle >= 2 ? 1 : -1))); }
    s.piani[piano] = { stelle: Math.max(stelle, s.piani[piano]?.stelle || 0) };
  });
}

export const haModulo = (m) => leggi().moduli.includes(m);
export function prendiModulo(m) { scrivi((s) => { if (!s.moduli.includes(m)) s.moduli.push(m); }); }
export const haIndizio = (i) => leggi().indizi.includes(i);
export function prendiIndizio(i) { scrivi((s) => { if (!s.indizi.includes(i)) s.indizi.push(i); }); }
