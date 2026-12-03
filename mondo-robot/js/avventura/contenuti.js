// TUTTI I TESTI DELL'AVVENTURA, in un solo file.
// Per usare il gioco in un'altra occasione (un altro corso, un evento, un'altra classe) basta cambiare
// questo file: nomi delle zone, dialoghi, domande del quiz, coppie del memory, pannelli della Sala dei ricordi.
// Gli elenchi lunghi servono a non ripetere: ogni partita pesca elementi che non sono ancora usciti.

export const TITOLO = 'L’avventura nel mondo dei robot';

// ---------- la storia ----------
export const INTRO = [
  ['aibi', 'Ciao! Sono AIBI. Benvenuti sull’isola dei robot!'],
  ['aibi', 'Guai in vista: Tintan ha nascosto le quattro scintille del codice e ha confuso tutti i robot.'],
  ['aibi', 'Visitate le zone, aiutate i miei amici e recuperate le scintille. Seguite la luce!'],
];

// Le zone dell'isola, nell'ordine della storia. "personaggio" è l'id in personaggi.js.
// "gioco" è il minigioco della missione. "ricordo" è la lezione che la zona fa ripassare.
export const ZONE = [
  { id: 'bosco', nome: 'Bosco dei circuiti', personaggio: 'emo', gioco: 'note', colore: '#8b5cf6', emoji: '🎵',
    badge: 'Orecchio musicale', ricordo: 'sensori',
    ciao: ['Ciao! Sono EMO. Tintan ha spento la mia musica!', 'Le note scappano: acchiappale, ma solo quelle giuste!'],
    grazie: 'Evviva, la musica è tornata! Ecco la prima scintilla!' },
  { id: 'prato', nome: 'Prato di Loona', personaggio: 'loona', gioco: 'carte', colore: '#ff9a3d', emoji: '🦴',
    badge: 'Programmatore di carte', ricordo: 'programmare',
    ciao: ['Bau! Sono Loona. Tintan mi ha nascosto l’osso!', 'Programmami con le carte: avanti, gira a destra, gira a sinistra...'],
    grazie: 'Bau bau! Ho ritrovato l’osso! Prendi la seconda scintilla!' },
  { id: 'officina', nome: 'Officina volante', personaggio: 'binot', aiutante: 'galaxine', gioco: 'errore', colore: '#3d6dff', emoji: '🐞',
    badge: 'Cacciatore di bug', ricordo: 'debug',
    ciao: ['Sono Binot! Il glitch di Tintan ha cambiato le carte dei nostri programmi.', 'Trova la carta sbagliata e correggila: si chiama fare debug!'],
    grazie: 'Bug schiacciati! I programmi funzionano. Ecco la terza scintilla!' },
  { id: 'fortezza', nome: 'Fortezza di Tintan', personaggio: 'tintan', gioco: 'memoria', colore: '#5a5f6e', emoji: '🏰',
    badge: 'Amico dei robot', ricordo: 'ia',
    ciao: ['Ah ah! Sono Tintan, il più veloce di tutti!', 'Volete l’ultima scintilla? Dimostrate di conoscere i robot!'],
    grazie: 'Va bene, avete vinto... Sapete tante cose sui robot. Posso essere vostro amico?' },
];

// La sala che si apre alla fine: ripasso del percorso, dentro il gioco
export const SALA = { id: 'sala', nome: 'Sala dei ricordi', personaggio: 'fred', colore: '#f5b800', emoji: '🏆' };

export const FINALE = [
  ['tintan', 'Scusate se ho fatto tutti quei dispetti. Volevo solo giocare con voi!'],
  ['fred', 'HELLO! Sono Fred! Arrivo dallo spazio per la festa!'],
  ['aibi', 'Le quattro scintille sono tornate! Venite nella Sala dei ricordi!'],
];

// ---------- 1. Acchiappa le note (EMO) ----------
// Ogni partita usa 3 regole diverse, e la regola cambia mentre giochi.
// colore: rosso, blu, verde, giallo · forma: nota, stella, cuore
export const REGOLE_NOTE = [
  { id: 'blu', testo: 'Tocca solo le cose BLU', ok: (n) => n.colore === 'blu' },
  { id: 'verde', testo: 'Tocca solo le cose VERDI', ok: (n) => n.colore === 'verde' },
  { id: 'gialle', testo: 'Tocca solo le cose GIALLE', ok: (n) => n.colore === 'giallo' },
  { id: 'stelle', testo: 'Tocca solo le STELLE', ok: (n) => n.forma === 'stella' },
  { id: 'cuori', testo: 'Tocca solo i CUORI', ok: (n) => n.forma === 'cuore' },
  { id: 'note', testo: 'Tocca solo le NOTE musicali', ok: (n) => n.forma === 'nota' },
  { id: 'norosso', testo: 'Tocca tutto TRANNE il rosso', ok: (n) => n.colore !== 'rosso', livello: 2 },
  { id: 'nostelle', testo: 'Tocca tutto TRANNE le stelle', ok: (n) => n.forma !== 'stella', livello: 2 },
  { id: 'stellegialle', testo: 'Tocca solo le STELLE GIALLE', ok: (n) => n.forma === 'stella' && n.colore === 'giallo', livello: 3 },
  { id: 'cuoriblu', testo: 'Tocca i CUORI o le cose BLU', ok: (n) => n.forma === 'cuore' || n.colore === 'blu', livello: 3 },
  { id: 'noteverdi', testo: 'Tocca solo le NOTE VERDI', ok: (n) => n.forma === 'nota' && n.colore === 'verde', livello: 4 },
];

// ---------- 4. Memory (Fortezza) ----------
// Ogni coppia: una carta con il simbolo e una con quello che fa. Ogni partita ne usa 4-6, diverse dall'ultima volta.
export const COPPIE = [
  { id: 'cam', a: '📷', nome: 'Telecamera', b: 'Vede le facce' },
  { id: 'mic', a: '🎤', nome: 'Microfono', b: 'Sente la voce' },
  { id: 'tocco', a: '✋', nome: 'Sensore di tocco', b: 'Sente le carezze' },
  { id: 'batt', a: '🔋', nome: 'Batteria', b: 'Dà l’energia' },
  { id: 'casse', a: '🔊', nome: 'Altoparlante', b: 'Fa la voce e la musica' },
  { id: 'occhi', a: '👀', nome: 'Occhi grandi', b: 'Mostrano le emozioni' },
  { id: 'ruote', a: '🛞', nome: 'Ruote', b: 'Fanno muovere il robot' },
  { id: 'ripeti', a: '🔁', nome: 'Ripeti', b: 'Fa la stessa cosa tante volte' },
  { id: 'bug', a: '🐞', nome: 'Bug', b: 'Un errore nel programma' },
  { id: 'ia', a: '🧠', nome: 'Intelligenza artificiale', b: 'Impara dagli esempi' },
  { id: 'chat', a: '💬', nome: 'Chatbot (LLM)', b: 'Risponde con le parole' },
  { id: 'vibe', a: '🪄', nome: 'Vibe coding', b: 'Creare un gioco parlando con l’IA' },
  { id: 'visore', a: '🥽', nome: 'Visore', b: 'Ti porta nel mondo virtuale' },
  { id: 'wifi', a: '📶', nome: 'Wi-Fi', b: 'Collega il robot all’app' },
];

// ---------- 4b. Quiz (Fortezza) ----------
// La prima risposta è quella giusta (il gioco le mescola). Ogni partita pesca domande non ancora uscite.
export const DOMANDE = [
  { id: 'q1', d: 'Con quale parte EMO e AIBI vedono le nostre facce?', r: ['La telecamera', 'Le ruote', 'La batteria'] },
  { id: 'q2', d: 'Perché i robot amici hanno gli occhi grandi?', r: ['Per mostrare le emozioni', 'Per vedere al buio', 'Per fare paura'] },
  { id: 'q3', d: 'Come si chiama un errore in un programma?', r: ['Bug', 'Byte', 'Bit'] },
  { id: 'q4', d: 'Cosa fa la carta “Ripeti 3”?', r: ['Fa 3 volte le carte che contiene', 'Ferma il robot', 'Fa girare il robot 3 volte'] },
  { id: 'q5', d: 'Se il robot sbatte contro un muro, cosa facciamo?', r: ['Cerchiamo la carta sbagliata', 'Spegniamo tutto', 'Diamo la colpa al robot'] },
  { id: 'q6', d: 'Un robot può provare davvero le emozioni come noi?', r: ['No, le mostra con occhi e suoni', 'Sì, come una persona', 'Solo quando piove'] },
  { id: 'q7', d: 'Cosa usa EMO per sentire la nostra voce?', r: ['Il microfono', 'La telecamera', 'Le ruote'] },
  { id: 'q8', d: 'Cos’è un chatbot come Gemini?', r: ['Un programma che risponde con le parole', 'Un robot con le ruote', 'Un videogioco di corse'] },
  { id: 'q9', d: 'Cosa vuol dire “vibe coding”?', r: ['Creare un programma spiegandolo all’IA', 'Programmare ballando', 'Scrivere senza computer'] },
  { id: 'q10', d: 'L’intelligenza artificiale sbaglia mai?', r: ['Sì, va sempre controllata', 'No, mai', 'Solo il lunedì'] },
  { id: 'q11', d: 'Chi ha inventato Fred e Tintan?', r: ['Un bambino della classe', 'Un computer', 'Un supereroe'] },
  { id: 'q12', d: 'Per far girare il robot a destra quale carta usi?', r: ['↷ Destra', '⬆ Avanti', '⏹ Fine'] },
  { id: 'q13', d: 'Cosa serve al robot per muoversi da solo?', r: ['Energia e un programma', 'Solo un nome', 'Un cappello'] },
  { id: 'q14', d: 'Se accarezzi AIBI sulla testa, cosa lo capisce?', r: ['Il sensore di tocco', 'L’altoparlante', 'Lo schermo'] },
  { id: 'q15', d: 'Il visore che stai usando serve a...', r: ['Entrare in un mondo virtuale', 'Cucinare', 'Ricaricare i robot'] },
  { id: 'q16', d: 'Un programma è...', r: ['Una lista di istruzioni in ordine', 'Un disegno qualsiasi', 'Un robot arrabbiato'] },
];

// ---------- Sala dei ricordi: il riepilogo del percorso ----------
// Un pannello per ogni cosa fatta nel corso. "zona" collega il pannello alla scintilla che lo accende.
export const RICORDI = [
  { id: 'sensori', emoji: '👀', titolo: 'I sensori', zona: 'bosco',
    testo: 'Abbiamo conosciuto AIBI ed EMO: vedono con la telecamera, sentono con il microfono e capiscono le carezze con i sensori di tocco.' },
  { id: 'emozioni', emoji: '💜', titolo: 'Forma ed emozioni',
    testo: 'Abbiamo scoperto perché i robot amici sono piccoli e hanno occhi grandi: così ci sembrano simpatici. Mostrano le emozioni, ma non le provano come noi.' },
  { id: 'programmare', emoji: '🃏', titolo: 'Programmare', zona: 'prato',
    testo: 'Con le carte abbiamo dato istruzioni in ordine: avanti, gira, ripeti. Un programma è proprio questo!' },
  { id: 'debug', emoji: '🐞', titolo: 'Trovare gli errori', zona: 'officina',
    testo: 'Quando il robot sbaglia non è colpa sua: cerchiamo la carta sbagliata e la correggiamo. Si chiama debug.' },
  { id: 'ia', emoji: '🧠', titolo: 'Intelligenza artificiale', zona: 'fortezza',
    testo: 'Abbiamo parlato con un chatbot (Gemini): risponde con le parole, è bravissimo, ma a volte sbaglia e va controllato.' },
  { id: 'vibe', emoji: '🪄', titolo: 'Vibe coding',
    testo: 'Abbiamo creato giochi e quiz spiegando all’IA cosa volevamo: noi abbiamo le idee, il computer scrive il codice.' },
  { id: 'creativita', emoji: '🚀', titolo: 'Fred e Tintan',
    testo: 'Un bambino della classe ha inventato Fred e Tintan. Le tirocinanti li hanno costruiti in 3D: ora vivono in questo gioco!' },
  { id: 'vr', emoji: '🥽', titolo: 'Realtà virtuale',
    testo: 'Con il visore siamo entrati nel mondo dei robot e lo abbiamo esplorato muovendoci davvero.' },
];
