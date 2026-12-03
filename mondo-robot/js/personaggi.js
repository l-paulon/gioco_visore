// ELENCO DEI PERSONAGGI DEL "MONDO DEI ROBOT"
// È l'unico file da modificare per aggiungere un personaggio: una riga per personaggio.
// L'ordine dell'elenco è l'ordine in cui stanno sui piedistalli, da sinistra a destra.
//
// Tipi:
//   'amico'        i robot del gioco "I tre amici robot" (robot-vr/js/robots): emo, loona, aibi
//   'laboratorio'  un robot fatto come quelli del Laboratorio (robot-vr/lab/<nome>.html):
//                  basta indicare il file. Funziona anche con i file dei tirocinanti (eroe, glitch).
//   'disegno'      un disegno su carta (immagine PNG con lo sfondo trasparente nella cartella personaggi/,
//                  oppure l'ultimo salvato con "disegna.html"). Ora la piazza mostra solo personaggi 3D.
//   'in-arrivo'    un posto prenotato: una cassa misteriosa finché il personaggio non è pronto
//
// Campi comuni: id (serve alla storia: 'fred', 'tintan', 'emo'...), nome, colore (per il cartello e il fumetto), frasi (dette a turno quando lo tocchi),
//               altezza (facoltativa, in metri, sul piedistallo; di solito 0.8).

export const PERSONAGGI = [
  { id: 'emo', tipo: 'amico', robot: 'emo', nome: 'EMO', colore: '#8b5cf6',
    frasi: ['Ciao! Sono EMO, adoro la musica!', 'Mi hanno costruito con il codice!', 'Balliamo insieme?'] },
  { id: 'loona', tipo: 'amico', robot: 'loona', nome: 'Loona', colore: '#ff9a3d',
    frasi: ['Bau! Sono Loona!', 'Mi lanci l’osso?', 'Mi piace correre sulle mie ruote!'] },
  { id: 'aibi', tipo: 'amico', robot: 'aibi', nome: 'AIBI', colore: '#2fbf71',
    frasi: ['Ciao, sono AIBI! Sono piccolissimo.', 'Vi aiuto io con le carte!', 'Attenti al Glitch!'] },

  { id: 'binot', azioni: ['ciao', 'vola', 'lego', 'aiuta', 'danza'], tipo: 'laboratorio', file: '../robot-vr/lab/binot.html', nome: 'Binot', colore: '#ff7a3d' },
  { id: 'galaxine', azioni: ['ciao', 'barzelletta', 'vola', 'atterra', 'decolla'], tipo: 'laboratorio', file: '../robot-vr/lab/galaxine.html', nome: 'Galaxine', colore: '#3d6dff' },

  // Fred, l'astronauta disegnato da un bambino della classe e costruito in 3D
  { id: 'fred', tipo: 'laboratorio', file: '../robot-vr/lab/fred.html', nome: 'Fred', colore: '#3d8bff' },

  // Tintan, il cattivo inventato dal bambino, in 3D. Se i tirocinanti consegnano una versione nuova,
  // basta sostituire il file robot-vr/lab/tintan.html: questa riga resta uguale.
  { id: 'tintan', tipo: 'laboratorio', file: '../robot-vr/lab/tintan.html', nome: 'Tintan', colore: '#5a5f6e' },

];
