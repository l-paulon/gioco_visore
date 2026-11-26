// ELENCO DEI PERSONAGGI DEL "MONDO DEI ROBOT"
// È l'unico file da modificare per aggiungere un personaggio: una riga per personaggio.
// L'ordine dell'elenco è l'ordine in cui stanno sui piedistalli, da sinistra a destra.
//
// Tipi:
//   'amico'        i robot del gioco "I tre amici robot" (robot-vr/js/robots): emo, loona, aibi
//   'laboratorio'  un robot fatto come quelli del Laboratorio (robot-vr/lab/<nome>.html):
//                  basta indicare il file. Funziona anche con i file dei tirocinanti (eroe, glitch).
//   'disegno'      il personaggio disegnato dal bambino: l'ultimo salvato con "disegna.html"
//                  oppure un'immagine PNG (con lo sfondo trasparente) nella cartella personaggi/
//   'in-arrivo'    un posto prenotato: una cassa misteriosa finché il personaggio non è pronto
//
// Campi comuni: nome, colore (per il cartello e il fumetto), frasi (dette a turno quando lo tocchi),
//               altezza (facoltativa, in metri, sul piedistallo; di solito 0.8).

export const PERSONAGGI = [
  { tipo: 'amico', robot: 'emo', nome: 'EMO', colore: '#8b5cf6',
    frasi: ['Ciao! Sono EMO, adoro la musica!', 'Mi hanno costruito con il codice!', 'Balliamo insieme?'] },
  { tipo: 'amico', robot: 'loona', nome: 'Loona', colore: '#ff9a3d',
    frasi: ['Bau! Sono Loona!', 'Mi lanci l’osso?', 'Mi piace correre sulle mie ruote!'] },
  { tipo: 'amico', robot: 'aibi', nome: 'AIBI', colore: '#2fbf71',
    frasi: ['Ciao, sono AIBI! Sono piccolissimo.', 'Vi aiuto io con le carte!', 'Attenti al Glitch!'] },

  { tipo: 'laboratorio', file: '../robot-vr/lab/binot.html', nome: 'Binot', colore: '#ff7a3d' },
  { tipo: 'laboratorio', file: '../robot-vr/lab/galaxine.html', nome: 'Galaxine', colore: '#3d6dff' },

  // Fred, l'astronauta disegnato da un bambino: in 3D (pagina del laboratorio) e nel suo disegno originale
  { tipo: 'laboratorio', file: '../robot-vr/lab/fred.html', nome: 'Fred', colore: '#3d8bff' },
  { tipo: 'disegno', file: 'personaggi/fred.png', nome: 'Fred (disegno)', colore: '#3d8bff',
    frasi: ['HELLO! Sono Fred!', 'Pollice in su!', 'Mi ha disegnato un bambino della classe!'] },
  { tipo: 'disegno', file: 'personaggi/tintan.png', nome: 'Tintan', colore: '#5a5f6e',
    frasi: ['Sono Tintan!', 'Corro più veloce del vento!', 'Mi ha disegnato un bambino della classe!'] },

  // Quando i tirocinanti consegnano i loro file, cambiare 'in-arrivo' in 'laboratorio' e aggiungere file:
  //   { tipo: 'laboratorio', file: '../robot-vr/lab/<nome-eroe>.html', nome: '<Nome>', colore: '#......' },
  //   { tipo: 'laboratorio', file: '../robot-vr/lab/glitch.html', nome: 'Glitch', colore: '#......' },
  { tipo: 'in-arrivo', nome: 'L’eroe', colore: '#f5b800',
    frasi: ['Sto arrivando! Mi stanno costruendo proprio adesso.'] },
  { tipo: 'in-arrivo', nome: 'Il Glitch', colore: '#e0457b',
    frasi: ['Ih ih! Presto arrivo a fare dispetti!'] },

  // Il personaggio del bambino: l'ultimo disegno salvato su questo dispositivo con disegna.html.
  // Per averlo su tutti i dispositivi (anche nel visore) salvatelo come PNG in personaggi/
  // e aggiungete file: 'personaggi/<nome>.png'.
  { tipo: 'disegno', nome: 'Il tuo personaggio', colore: '#ff5fa8',
    frasi: ['Ciao! Mi hai disegnato tu!', 'Sono di carta, ma sono coraggioso!'] },
];
