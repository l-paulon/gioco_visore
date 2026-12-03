# Gioca coi nostri robot virtuali

Questa cartella è una **sezione a sé**: si può spostare in un altro sito senza toccare il resto. Tutti i percorsi
verso l'esterno sono in due soli file:
- `js/esterni.js`: i modelli 3D di EMO, Loona e AIBI e alcuni strumenti presi da `robot-vr`;
- `js/config.js`: le pagine dei robot del laboratorio (Binot, Galaxine, Fred, Tintan) e la chiave del salvataggio.

Le pagine sono tre:
- `index.html`, la pagina della sezione;
- `torre.html`, il gioco;
- `simulatore.html?robot=emo|loona|aibi`, i robot veri da provare.

Nessun robot parla con la voce sintetica del browser. Fanno versi da robot, ognuno il suo, e le parole compaiono
nei fumetti e nei sottotitoli.

## La torre dei robot

Il glitch di Tintan ha mandato in tilt i robot della torre: sono diventati giganti e confusi. Si sale con
l'ascensore di vetro, un piano alla volta. Ogni piano è una stanza chiusa e il robot che ci vive è il "boss".
Non si vince con la forza: bisogna **capire come funziona il robot**, cioè i suoi sensori veri.

| Piano | Boss | Come si fa tornare normale |
|---|---|---|
| Terra | Binot e Galaxine | Raccontano cosa è successo e spiegano l'ascensore |
| 1 · Sala della musica | EMO | **Microfono**: EMO canticchia un ritmo e bisogna fargli sentire la cassa che suona lo stesso ritmo. Poi il **sensore di tocco**: carezze sulla testa, ma solo quando gli occhi sono azzurri |
| 2 · Giardino di Loona | Loona | **Gioco**: inseguirla non serve. Si lancia la palla e lei la riporta. Poi la si **programma** con le carte per riportarla alla cuccia |
| 3 · Stanza delle emozioni | AIBI | **Telecamera**: si mostra ad AIBI la maschera con l'emozione giusta (o quella della situazione che racconta). Poi la **memoria**: tre domande sul percorso |
| 4 · Sala dei server | Tintan | **Debug**: si trova la carta sbagliata nel suo programma dei dispetti. Poi l'**empatia**: cosa gli diciamo quando si arrabbia? |
| 5 · Tetto | Fred | Fred atterra dallo spazio e si fa festa. Intorno al tetto ci sono i **ricordi** del percorso. EMO, Loona e AIBI sono qui alla loro grandezza vera |

Quando un boss guarisce torna piccolo come il robot vero e resta su un piedistallo: si può accarezzare e ci si
può giocare. Sull'ascensore c'è **💡 Chiedi a Galaxine**: a ogni richiesta dà un aiuto più preciso.

**A prova di "ricomincia".** I piani superati restano salvati. Se si esce a metà di un piano, rientrando la sfida
ricomincia con contenuti nuovi: ritmi, percorsi, emozioni, domande, bug e risposte a Tintan cambiano ogni volta, e
rigiocando diventano un po' più difficili. Dall'ascensore si può rigiocare un piano già superato.

**Modalità evento.** Tutti i piani sono aperti. Se nessuno tocca niente per 3 minuti, il gioco riparte da capo
per il visitatore successivo.

**Dove si gioca.**
- **PC**: si trascina per guardarsi intorno e si clicca sul pavimento per camminare.
- **Quest in VR**: levetta sinistra per camminare, levetta destra per girarsi a scatti, grilletto per toccare.
  Si toccano le cose con il grilletto, oppure con le mani (carezze, maschere).
- **Realtà mista**: muri e paesaggio spariscono, e robot e oggetti del piano compaiono nella stanza vera.
  Serve uno spazio libero di circa 4 × 4 metri davanti a chi gioca.

## Novità: filmato, regia, premi, area operatore

- **Filmato iniziale** (`js/torre/filmato.js`): un fulmine colpisce l'antenna, i piani si guastano uno a uno e
  Galaxine chiede aiuto. Sul PC lo si vede a tutto schermo; nel visore va su uno schermo nell'atrio (niente
  movimenti di camera forzati). Si può saltare, e si può spegnere dall'area operatore.
- **Regia** (`js/torre/regia.js`): a ogni cambio di scena c'è una dissolvenza al nero e chi gioca viene messo nel
  punto di vista giusto (a mezzo metro o più dalle cose, i comandi a portata di mano). Il cartello con il nome
  del piano compare all'ingresso.
- **Ascensore** con porte, display e una sola pulsantiera di fianco a chi gioca. Ogni piano guarito si illumina
  anche da fuori.
- **Moduli** (premi che servono davvero): Sonar (da EMO, fa brillare ciò che si può toccare), Fiuto (da Loona,
  mostra in anticipo il percorso delle carte), Scanner (da AIBI, mostra cosa prova Tintan).
- **Oggetti vivi**: ogni stanza cambia quando il boss guarisce (la palla da discoteca, i fiori e le farfalle-drone,
  gli specchi di AIBI, i monitor di Tintan).
- **5 indizi nascosti** (uno per piano più l'atrio): raccogliendoli tutti, sul tetto si apre una botola segreta
  con il diario di Tintan e un gioco bonus.
- **Area operatore** (link nel menu, `js/torre/operatore.js`): livello iniziale per piano, aiuti automatici dopo
  N errori, filmato sì/no, elenco delle sessioni ed esportazione in CSV. I dati restano solo nel browser
  (`js/motore/registro.js`). La difficoltà si adatta da sola: sale con 2–3 stelle, scende con 1.
- **Azioni permesse** (`AZIONI_PERMESSE` in `js/config.js`): dei robot del laboratorio si usano solo le azioni
  adatte ai bambini (niente "chiamo la mamma" o "scansiono il volto"). Le pagine originali dei colleghi non
  sono state toccate.

Le basi scientifiche (funzioni esecutive, go/no-go, ritmo, riconoscimento delle emozioni, Corsi) e le regole di
design per la VR sono nel documento "La torre dei robot – basi scientifiche e scelte di design".

## Arredi, ascensore, spettatore

- **Arredi** (`js/torre/arredi.js`): ogni piano passa una lista di oggetti (`ctx.arreda([...])`). Gli arredi
  reagiscono al tocco; i contenitori (casse, scatole, cassetti, cespugli...) si aprono e dentro c'è una sorpresa
  oppure l'indizio della trama di quel piano (il contenitore giusto ogni tanto luccica).
- **Ascensore**: entrando in cabina la pulsantiera si illumina e si sceglie il piano.
- **Racconto e zoom**: all'ingresso di ogni piano Galaxine racconta cosa è successo al robot e una finestra
  zoom mostra da vicino la cosa da usare (testi in `NARRAZIONE` di `testi.js`; si spegne dall'area operatore).
- **Visore**: si cammina con la levetta sinistra, si gira con la destra; il braccialetto si apre col tasto
  laterale ed è un pannello fermo nel mondo. Nel visore niente ombre e niente luci in più: conta la fluidità.
- **Spettatore** (`spettatore.html`, `js/motore/trasmissione.js`): dal menu "Mostra il gioco su un altro
  schermo" si ottiene un codice di 4 cifre; su un altro schermo si apre spettatore.html e si scrive il codice.
  Il video va diretto dal visore allo schermo (WebRTC); i due si trovano tramite il server pubblico di PeerJS.

## Struttura del codice

```
js/esterni.js              percorsi verso robot-vr (unico punto da cambiare se si sposta la sezione)
js/config.js               robot del laboratorio, chiave di salvataggio
js/motore/                 riusabile da qualsiasi gioco futuro
  comandi.js               mouse, tastiera, controller (levette), mani
  ui3d.js                  pannelli, pulsanti, fumetti 3D
  suoni.js                 versi dei robot, effetti, ritmi, musica (tutto sintetizzato)
  registro.js              misure delle sessioni (tempi di reazione, errori, livello)
  salvataggio.js casuale.js griglia.js   progressi, pesca senza ripetere, percorsi generati e verificati
js/robot/
  simulato.js              EMO, Loona, AIBI con umore (tilt), sensori e reazioni
  laboratorio.js           carica i robot delle pagine del laboratorio
js/torre/
  testi.js                 TUTTI I TESTI della torre (da cambiare per altre occasioni)
  filmato.js regia.js      filmato iniziale; dissolvenze, punti di vista, cartelli, finestra zoom
  arredi.js                arredi e contenitori delle stanze (con gli indizi nascosti)
  operatore.js             area operatore (impostazioni, sessioni, CSV)
  torre.js                 l'edificio, l'ascensore, il paesaggio
  main.js                  storia, ascensore, modalità, menu
  piani/emo.js loona.js aibi.js tintan.js tetto.js   un file per piano
  piani/programma.js comune.js                       griglia sul pavimento, console delle carte, pezzi comuni
js/simulatore/             simulatore dei robot veri (sensori.js = le spiegazioni)
```

**Aggiungere un piano**: si crea `js/torre/piani/nuovo.js` con `crea(ctx)`, che restituisce
`{ entra, update, aiuto, rigioca }`. Quando il boss guarisce chiama `ctx.fine(stelle)`. Poi lo si aggiunge a
`PIANI` in `testi.js` e a `MODULI` in `main.js`.
