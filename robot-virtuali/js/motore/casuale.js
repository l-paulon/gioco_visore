// CASO "INTELLIGENTE": ogni partita è diversa, ma senza ripetere subito le stesse cose.
import { leggi, scrivi } from './salvataggio.js';

export const caso = (n) => Math.floor(Math.random() * n);
export const scegli = (lista) => lista[caso(lista.length)];
export function mescola(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = caso(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Pesca "n" elementi da una lista evitando quelli già visti (ricordati tra una partita e l'altra).
// Quando li hai visti tutti, la memoria si azzera e si ricomincia, in ordine diverso.
export function pescaNuovi(chiave, lista, n, id = (x) => x.id ?? JSON.stringify(x)) {
  const visti = new Set(leggi().visti[chiave] || []);
  let nuovi = lista.filter((x) => !visti.has(id(x)));
  if (nuovi.length < n) { visti.clear(); nuovi = lista; }
  const presi = mescola(nuovi).slice(0, n);
  presi.forEach((x) => visti.add(id(x)));
  scrivi((s) => { s.visti[chiave] = [...visti]; });
  return presi;
}

// Ricorda gli ultimi "quanti" valori di una chiave (per non riproporre lo stesso livello o la stessa regola)
export function ricordaRecente(chiave, valore, quanti = 12) {
  scrivi((s) => {
    const r = s.recenti[chiave] || [];
    r.push(valore);
    s.recenti[chiave] = r.slice(-quanti);
  });
}
export const giaRecente = (chiave, valore) => (leggi().recenti[chiave] || []).includes(valore);
