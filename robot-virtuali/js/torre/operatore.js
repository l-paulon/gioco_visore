// AREA OPERATORE: prestazioni delle sessioni (con esportazione CSV) e impostazioni del gioco.
// Si apre dal menu iniziale. Pensata per insegnanti, educatori e terapisti.
import { sessioni, riepilogo, csv, cancellaRegistro, impostazioni, salvaImpostazioni } from '../motore/registro.js';

const crea = (tag, testo = '', attr = {}) => { const e = document.createElement(tag); if (testo) e.textContent = testo; Object.assign(e, attr); return e; };

export function preparaOperatore(el, piani) {
  if (!el) return;
  function disegna() {
    el.innerHTML = '';
    const scheda = crea('div', '', { className: 'scheda operatore' });
    el.append(scheda);
    scheda.append(crea('h2', '📊 Area operatore'));
    scheda.append(crea('p', 'Le prove di ogni sessione restano salvate in questo browser. Non è un test diagnostico: serve a seguire l’andamento nel tempo.', { className: 'nota' }));
    // impostazioni
    const imp = impostazioni();
    const fs = crea('fieldset'); fs.append(crea('legend', 'Impostazioni'));
    for (const p of piani) {
      const r = crea('label', `Livello di partenza · ${p.numero}. ${p.nome} `);
      const sel = crea('select');
      for (let l = 1; l <= 5; l++) sel.append(crea('option', String(l), { value: l, selected: (imp.livelloIniziale[p.id] || 1) === l }));
      sel.onchange = () => { imp.livelloIniziale[p.id] = +sel.value; salvaImpostazioni(imp); };
      r.append(sel); fs.append(r);
    }
    const aiuti = crea('label', ' Aiuto automatico di Galaxine dopo ');
    const cb = crea('input', '', { type: 'checkbox', checked: imp.aiutiAutomatici }); aiuti.prepend(cb);
    const n = crea('input', '', { type: 'number', min: 1, max: 9, value: imp.erroriPrimaDellAiuto, style: 'width:3.5em' });
    aiuti.append(n, crea('span', ' errori di fila'));
    cb.onchange = () => { imp.aiutiAutomatici = cb.checked; salvaImpostazioni(imp); };
    n.onchange = () => { imp.erroriPrimaDellAiuto = Math.max(1, +n.value || 3); salvaImpostazioni(imp); };
    fs.append(aiuti);
    const film = crea('label', ' Mostra il filmato iniziale a ogni nuova partita');
    const cf = crea('input', '', { type: 'checkbox', checked: imp.filmato }); film.prepend(cf);
    cf.onchange = () => { imp.filmato = cf.checked; salvaImpostazioni(imp); };
    fs.append(film);
    const narr = crea('label', ' Racconto e zoom sullo strumento all’ingresso di ogni piano');
    const cn = crea('input', '', { type: 'checkbox', checked: imp.narrazione !== false }); narr.prepend(cn);
    cn.onchange = () => { imp.narrazione = cn.checked; salvaImpostazioni(imp); };
    fs.append(narr);
    scheda.append(fs);
    // diagnostica: fluidità e problemi tecnici di questa sessione (per capire cosa non va nel visore)
    const dg = window.__diagnostica;
    if (dg) {
      scheda.append(crea('h3', 'Diagnostica'));
      scheda.append(crea('p', `Fluidità: ${dg.fps || '–'} immagini al secondo (nel visore servono almeno 72). Problemi annotati: ${dg.errori.length}.`, { className: 'nota' }));
      const ul = crea('ul');
      for (const e of dg.errori.slice().reverse()) ul.append(crea('li', `${e.quando} · ${e.piano} · ${e.modalita} · ${e.msg}`));
      if (dg.errori.length) scheda.append(ul);
    }
    // sessioni (le più recenti in alto)
    const lista = sessioni().slice().reverse();
    scheda.append(crea('h3', `Sessioni (${lista.length})`));
    if (!lista.length) scheda.append(crea('p', 'Ancora nessuna sessione registrata.', { className: 'nota' }));
    for (const s of lista.slice(0, 15)) {
      const d = crea('details');
      const quando = new Date(s.inizio).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' });
      d.append(crea('summary', `${quando} · ${s.modo || ''} · ${s.eventi.length} eventi`));
      const t = crea('table');
      const th = crea('tr'); ['Prova', 'Prove', 'Corrette', 'Errori', 'Aiuti', 'Tempo medio (ms)'].forEach((x) => th.append(crea('th', x))); t.append(th);
      for (const r of riepilogo(s)) { const tr = crea('tr'); [r.prova, r.prove, r.corrette, r.errori, r.aiuti, r.rtMedio ?? '–'].forEach((x) => tr.append(crea('td', String(x)))); t.append(tr); }
      d.append(t); scheda.append(d);
    }
    // pulsanti
    const riga = crea('div', '', { className: 'riga' });
    const esporta = crea('button', '⬇ Esporta CSV', { className: 'btn viola' });
    esporta.onclick = () => { const a = crea('a', '', { href: URL.createObjectURL(new Blob([csv()], { type: 'text/csv' })), download: 'torre-dei-robot-prestazioni.csv' }); a.click(); };
    const svuota = crea('button', 'Cancella il registro', { className: 'btn' });
    svuota.onclick = () => { if (confirm('Cancellare tutte le sessioni registrate su questo dispositivo?')) { cancellaRegistro(); disegna(); } };
    const chiudi = crea('button', 'Chiudi', { className: 'btn' });
    chiudi.onclick = () => (el.hidden = true);
    riga.append(esporta, svuota, chiudi); scheda.append(riga);
  }
  new MutationObserver(() => { if (!el.hidden) disegna(); }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  disegna();
}
