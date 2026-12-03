// TUTTI I TESTI DELLA TORRE in un solo file: per un'altra occasione si cambia qui.
// (I robot non hanno voce sintetica: queste frasi compaiono nei fumetti e nei sottotitoli.)

export const TITOLO = 'La torre dei robot';

// Piano terra: dopo il filmato, Binot e Galaxine dicono cosa fare
export const INTRO = [
  ['galaxine', 'Siete arrivati! L’ascensore ha energia solo per il primo piano.'],
  ['binot', 'Ogni robot che aiutate ci dà un modulo di energia: così l’ascensore sale di un piano.'],
  ['galaxine', 'Non serve la forza: bisogna capire come funziona ogni robot. Se vi bloccate, chiedete a me!'],
];

// IL FILMATO INIZIALE: un'inquadratura per riga (le immagini le fa filmato.js)
export const FILMATO = [
  { scena: 'torre', testo: 'Questa è la torre dei robot. Ogni piano custodisce una loro capacità: ascoltare, giocare, capire le emozioni, correggere gli errori.' },
  { scena: 'glitch', testo: 'Una notte, dall’antenna sul tetto, è partito il glitch di Tintan. Un piano dopo l’altro, la torre si è spenta.' },
  { scena: 'emo', testo: 'I robot sono diventati giganti e confusi. E l’ascensore è rimasto senza energia.' },
  { scena: 'tintan', testo: 'In cima, nella sala dei server, Tintan ride: «Tanto nessuno arriverà mai quassù!»' },
  { scena: 'atrio', testo: 'Al piano terra, Galaxine e Binot aspettano qualcuno che capisca i robot. Qualcuno come voi.' },
];

// cartello che compare arrivando a ogni piano (come i nomi delle zone nei videogiochi)
export const SOTTOTITOLI_PIANO = ['Il punto di partenza', 'Ascolto e autocontrollo', 'Gioco e pianificazione', 'Emozioni e memoria', 'Errori ed empatia', 'Ricordi'];

// MODULI: il premio di ogni boss, che aiuta nei piani dopo
export const MODULI = {
  sonar: { nome: 'Sonar di EMO', da: 'emo', colore: '#8b5cf6', testo: 'Da ora gli oggetti con cui potete interagire brillano.' },
  fiuto: { nome: 'Fiuto di Loona', da: 'loona', colore: '#ff9a3d', testo: 'Da ora vedete in anticipo dove porta un programma.' },
  scanner: { nome: 'Scanner di AIBI', da: 'aibi', colore: '#2fbf71', testo: 'Da ora vedete le emozioni dei personaggi.' },
};

// INDIZI DELLA TRAMA: uno nascosto in ogni piano. Raccolti tutti, sul tetto si legge il diario di Tintan.
export const INDIZI = [
  { id: 'disegno', piano: 0, titolo: 'Un disegno strappato', testo: 'Due personaggi disegnati dallo stesso bambino, lo stesso giorno. Uno è Fred. L’altro ha una macchia rossa sulla testa...' },
  { id: 'spartito', piano: 1, titolo: 'Uno spartito', testo: '“Canzone per due amici”. Il primo nome è Fred. Il secondo è stato cancellato con la gomma.' },
  { id: 'ciotola', piano: 2, titolo: 'Una ciotola impolverata', testo: 'C’è scritto “T.”. Accanto a quella di Loona, ma nessuno la usa da tanto tempo.' },
  { id: 'foto', piano: 3, titolo: 'La foto del laboratorio', testo: 'Tutti i robot sorridono. In un angolo si vede un pezzetto di una sagoma scura, tagliata fuori dalla foto.' },
  { id: 'cassetto', piano: 4, titolo: 'Un cassetto', testo: 'Etichetta: “TINTAN – da costruire”. Dentro: polvere, e un disegno con scritto “aspetto”.' },
];
export const DIARIO = 'Il diario di Tintan: «Il bambino ci ha disegnati insieme, me e Fred. Fred lo hanno costruito subito ed è partito per lo spazio. Io sono rimasto nel cassetto. Ho imparato da solo a usare i computer della torre... e ho fatto un po’ di dispetti. Volevo solo che qualcuno venisse a giocare con me.»';

// I piani, dal basso verso l'alto. "boss" = il robot del piano.
export const PIANI = [
  { id: 'emo', numero: 1, nome: 'La sala della musica', boss: 'emo', colore: '#8b5cf6',
    lezione: 'EMO ha un microfono (sente la musica) e un sensore di tocco sulla testa.' },
  { id: 'loona', numero: 2, nome: 'Il giardino di Loona', boss: 'loona', colore: '#ff9a3d',
    lezione: 'Loona è una cucciola robot: si calma giocando e segue i comandi che le diamo.' },
  { id: 'aibi', numero: 3, nome: 'La stanza delle emozioni', boss: 'aibi', colore: '#2fbf71',
    lezione: 'AIBI ha una telecamera: riconosce le facce e le emozioni, e ricorda le cose.' },
  { id: 'tintan', numero: 4, nome: 'La sala dei server', boss: 'tintan', colore: '#5a5f6e',
    lezione: 'Gli errori nei programmi si trovano e si correggono. E chi fa i dispetti a volte vuole solo un amico.' },
];
export const TETTO = { id: 'tetto', numero: 5, nome: 'Il tetto', colore: '#f5b800' };

// ---------- EMO ----------
export const EMO = {
  arrivo: ['BZZZT! ...♪?! ...BZZT!'],
  aiuti: [
    'EMO ha un microfono: reagisce ai suoni. Avete provato a toccare le casse?',
    'Guardate il ritmo che EMO mostra sopra la testa: quale cassa suona lo stesso ritmo?',
    'Contate i colpi: pieno = suona, vuoto = silenzio. Confrontate le luci delle casse con quelle di EMO.',
  ],
  zap: ['BZZT! Ahi, scossa!', 'NO! Troppo rumore!', 'Zzzt! Non così!'],
  ritmoGiusto: ['♪ Sì! Questa è la mia musica!', '♪ Mi sento meglio!', '♪ Ancora! Ancora!'],
  ritmoSbagliato: ['BZZT! Quella no!', 'Non è il mio ritmo!', 'Zzzt! Sbagliato!'],
  faseCarezze: 'Mi... sento... meglio. Ma ho ancora il singhiozzo... BZZT.',
  aiutiCarezze: [
    'EMO ha un sensore di tocco sulla testa. Una carezza lo calma!',
    'Attenzione agli occhi: accarezzatelo quando sono AZZURRI, non quando sono rossi.',
  ],
  carezzaBuona: ['Mmm... ♥', 'Che bello! ♥', 'Ancora una!'],
  carezzaRossa: ['BZZT! Non ora, ho gli occhi rossi!', 'Ahi! Aspettate gli occhi azzurri!'],
  guarito: 'Grazie! Il glitch è sparito. Guardate: sono di nuovo piccolo come il vero EMO!',
};

// ---------- LOONA ----------
export const LOONA = {
  arrivo: ['WOOF! WOOF! Grrr... BZZT!'],
  scappa: ['Woof! Non mi prendi!', 'Zzzt! Troppo veloce!', 'Grr... BZZT!'],
  aiuti: [
    'Loona è una cucciola: non si calma inseguendola. Cosa piace fare ai cuccioli?',
    'Vicino a voi c’è una palla! Prendetela e lanciatela sul pavimento.',
    'Toccate la palla per prenderla, poi toccate un punto del pavimento per lanciarla.',
  ],
  riporta: ['Woof! L’ho presa! Ancora!', 'Bau! Ecco la palla! Ancora!', 'Woof woof! Che divertimento!'],
  faseCarte: 'Bau... sono stanca. Devo tornare alla mia cuccia a ricaricarmi, ma il glitch ha messo dei blocchi!',
  aiutiCarte: [
    'Programmate Loona con le carte: ⬆ avanti di una casella, ↶ e ↷ la fanno girare sul posto.',
    'Loona guarda dalla parte della freccia sulla sua casella. Contate le caselle prima di girare.',
  ],
  guarita: 'Woof! Grazie! Ora sono di nuovo la vera Loona, piccola e felice.',
};

// ---------- AIBI ----------
// le emozioni che AIBI sa mostrare con gli occhi (sono le espressioni dei robot)
export const EMOZIONI = [
  { id: 'happy', nome: 'Felice', simbolo: '😊' },
  { id: 'sad', nome: 'Triste', simbolo: '😢' },
  { id: 'surprised', nome: 'Sorpreso', simbolo: '😮' },
  { id: 'love', nome: 'Innamorato', simbolo: '😍' },
  { id: 'arrabbiato', nome: 'Arrabbiato', simbolo: '😠' },
  { id: 'confused', nome: 'Confuso', simbolo: '🤔' },
];
// situazioni (dal livello 2): AIBI racconta e bisogna capire come si sente
export const SITUAZIONI = [
  { id: 's1', testo: 'Ho perso il mio giocattolo preferito...', emozione: 'sad' },
  { id: 's2', testo: 'Oggi è il mio compleanno e c’è la torta!', emozione: 'happy' },
  { id: 's3', testo: 'BUM! Un rumore fortissimo all’improvviso!', emozione: 'surprised' },
  { id: 's4', testo: 'Qualcuno mi ha rotto la costruzione apposta!', emozione: 'arrabbiato' },
  { id: 's5', testo: 'Il mio migliore amico mi ha fatto un disegno!', emozione: 'love' },
  { id: 's6', testo: 'Non capisco questo compito: è difficilissimo...', emozione: 'confused' },
  { id: 's7', testo: 'Ho vinto la gara di corsa!', emozione: 'happy' },
  { id: 's8', testo: 'Il mio amico si è trasferito lontano.', emozione: 'sad' },
  { id: 's9', testo: 'Mi hanno fatto uno scherzo e ho fatto un salto!', emozione: 'surprised' },
  { id: 's10', testo: 'Mi hanno preso il posto in fila spingendo!', emozione: 'arrabbiato' },
];
export const AIBI = {
  arrivo: ['Ch1... s3i? N0n... r1c0n0sc0... n13nt3!'],
  aiuti: [
    'AIBI ha una telecamera: riconosce le facce e le emozioni. Guardate i suoi occhi!',
    'Sulla mensola ci sono delle maschere. Prendete quella con la stessa emozione di AIBI e mostratela.',
    'Toccate una maschera: AIBI la guarda con la telecamera.',
  ],
  giusto: ['Riconosciuto! ✓', 'Sì! Ora capisco!', 'Emozione corretta ✓'],
  sbagliato: ['N0... n0n è qu3lla...', 'Errore di riconoscimento!', 'Non mi sento così...'],
  faseMemoria: 'Ora vi riconosco! Ma il glitch ha cancellato la mia memoria. Aiutatemi a ricordare!',
  aiutiMemoria: ['Pensate a quello che avete fatto con i robot e con l’intelligenza artificiale.'],
  guarito: 'Memoria ripristinata! Grazie, amici. Sono di nuovo il vero AIBI.',
};

// ---------- TINTAN ----------
export const TINTAN = {
  arrivo: ['Ih ih ih! Siete arrivati fin quassù? Il mio programma dei dispetti è perfetto!'],
  aiuti: [
    'Il programma di Tintan ha un errore: provatelo e guardate dove il robottino sbaglia strada.',
    'Toccate la carta sbagliata per cambiarla (⬆ → ↶ → ↷), poi premete Prova.',
  ],
  bugTrovato: ['Nooo! Avete trovato il bug!', 'Uffa! Un altro bug sistemato!'],
  arrabbiato: 'Uffa! Avete rovinato tutto! Nessuno gioca mai con me!',
  domanda: 'Cosa dite a Tintan?',
  // la risposta giusta è sempre quella gentile; le altre fanno reagire Tintan in modo diverso
  risposte: [
    { testo: 'Vuoi giocare con noi?', giusta: true, reazione: '...Davvero? Posso giocare con voi?' },
    { testo: 'Ti va di aiutarci a sistemare la torre, insieme?', giusta: true, reazione: 'Insieme? Nessuno me l’aveva mai chiesto...' },
    { testo: 'Ah ah, hai perso!', giusta: false, reazione: 'GRRR! Allora faccio ancora più dispetti!' },
    { testo: 'Vattene via, Tintan!', giusta: false, reazione: 'Ecco... come sempre. Tutti mi mandano via.' },
    { testo: 'Sei cattivo e basta.', giusta: false, reazione: 'Non sono cattivo... sono solo da solo.' },
  ],
  amico: 'Scusate per i dispetti. Volevo solo che qualcuno giocasse con me. Saliamo sul tetto: c’è una sorpresa!',
};

// ---------- tetto e finale ----------
export const FINALE = [
  ['fred', 'HELLO! Ho visto la torre accendersi dallo spazio! Tintan, amico mio, ti ho cercato da lassù!'],
  ['tintan', 'Fred! Ora sono amico di tutti. Questi ragazzi hanno capito come funzionano i robot.'],
  ['galaxine', 'Guardate i ricordi intorno al tetto: è tutto quello che abbiamo imparato insieme!'],
];
export const RICORDI = [
  { id: 'sensori', titolo: 'I sensori', piano: 'emo',
    testo: 'EMO sente la musica con il microfono e capisce le carezze con il sensore di tocco sulla testa.' },
  { id: 'gioco', titolo: 'Giocare e programmare', piano: 'loona',
    testo: 'Loona si calma giocando, come un cucciolo, e segue un programma: avanti, gira, ripeti.' },
  { id: 'emozioni', titolo: 'Le emozioni', piano: 'aibi',
    testo: 'AIBI riconosce facce ed emozioni con la telecamera. I robot mostrano le emozioni, ma non le provano come noi.' },
  { id: 'debug', titolo: 'Trovare gli errori', piano: 'tintan',
    testo: 'Quando un programma sbaglia si cerca la carta sbagliata e la si corregge: si chiama debug.' },
  { id: 'ia', titolo: 'Intelligenza artificiale',
    testo: 'Abbiamo parlato con un chatbot (Gemini): è bravissimo, ma a volte sbaglia e va controllato.' },
  { id: 'vibe', titolo: 'Vibe coding',
    testo: 'Abbiamo creato giochi spiegando all’IA cosa volevamo: le idee sono nostre, il codice lo scrive il computer.' },
  { id: 'fred', titolo: 'Fred e Tintan',
    testo: 'Li ha inventati un bambino della classe; le tirocinanti li hanno costruiti in 3D.' },
  { id: 'amici', titolo: 'Robot amici',
    testo: 'Tintan ci ha insegnato che con la gentilezza si risolvono anche i problemi più strani.' },
];

// domande per la memoria di AIBI (la prima risposta è quella giusta; il gioco le mescola)
export const DOMANDE = [
  { id: 'q1', d: 'Con quale parte EMO sente la musica?', r: ['Il microfono', 'Le ruote', 'La batteria'] },
  { id: 'q2', d: 'Perché i robot amici hanno gli occhi grandi?', r: ['Per mostrare le emozioni', 'Per vedere al buio', 'Per fare paura'] },
  { id: 'q3', d: 'Come si chiama un errore in un programma?', r: ['Bug', 'Byte', 'Bit'] },
  { id: 'q4', d: 'Un robot prova davvero le emozioni come noi?', r: ['No, le mostra con occhi e suoni', 'Sì, come una persona', 'Solo quando piove'] },
  { id: 'q5', d: 'Cos’è un chatbot come Gemini?', r: ['Un programma che risponde con le parole', 'Un robot con le ruote', 'Un videogioco di corse'] },
  { id: 'q6', d: 'Cosa vuol dire “vibe coding”?', r: ['Creare un programma spiegandolo all’IA', 'Programmare ballando', 'Scrivere senza computer'] },
  { id: 'q7', d: 'L’intelligenza artificiale sbaglia mai?', r: ['Sì, va sempre controllata', 'No, mai', 'Solo il lunedì'] },
  { id: 'q8', d: 'Chi ha inventato Fred e Tintan?', r: ['Un bambino della classe', 'Un computer', 'Un supereroe'] },
  { id: 'q9', d: 'Con cosa AIBI riconosce le facce?', r: ['La telecamera', 'L’altoparlante', 'Le ruote'] },
  { id: 'q10', d: 'Un programma è...', r: ['Una lista di istruzioni in ordine', 'Un disegno qualsiasi', 'Un robot arrabbiato'] },
  { id: 'q11', d: 'Cosa fa la carta “Ripeti 3”?', r: ['Fa 3 volte le carte che contiene', 'Ferma il robot', 'Fa girare il robot 3 volte'] },
  { id: 'q12', d: 'Il visore serve a...', r: ['Entrare in un mondo virtuale', 'Cucinare', 'Ricaricare i robot'] },
];

// MICRO-NARRAZIONE all'ingresso di ogni piano: cosa è successo al robot (lo racconta Galaxine alla radio)
// e uno zoom sulla cosa da usare per sbrogliare la situazione.
export const NARRAZIONE = {
  emo: {
    storia: 'Il fulmine ha confuso il lettore musicale di EMO: sente solo rumore, e si arrabbia con chi gli si avvicina.',
    titolo: '🔍 Le casse colorate',
    strumento: 'Una sola suona lo stesso ritmo che canta EMO. Ascoltate e scegliete quella giusta.',
  },
  loona: {
    storia: 'Loona ha perso il suo sensore di gioco: corre a vuoto per il parco e non trova più la strada di casa.',
    titolo: '🔍 La palla',
    strumento: 'Prima fatela giocare lanciandole la palla. Poi, con le carte-comando, la guiderete alla cuccia.',
  },
  aibi: {
    storia: 'La telecamera di AIBI vede tutto storto: non riconosce più le facce, e gli specchi fanno smorfie.',
    titolo: '🔍 Le maschere',
    strumento: 'Guardate che faccia fa AIBI e mostrategli la maschera uguale.',
  },
  tintan: {
    storia: 'Qui ha preso il via tutto: Tintan ha scritto un programma pieno di dispetti... ma forse sotto c’è dell’altro.',
    titolo: '🔍 La consolle delle carte',
    strumento: 'Una carta del programma è sbagliata: toccatela per cambiarla e portate il pacchetto all’antenna.',
  },
};
