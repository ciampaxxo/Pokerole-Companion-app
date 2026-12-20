# Master Pokérole

App da master per le campagne di Pokérole 3.0: generatore di Pokémon e allenatori, catalogo allenatori, assistente di battaglia, database e regole.

**Apri l'app:** https://ciampaxxo.github.io/Pokerole-Companion-app/

- Su iPhone: apri il link con Safari → Condividi → *Aggiungi alla schermata Home*.
- Su Android / PC: apri il link con Chrome o Edge → *Installa*.

Dopo la prima apertura funziona anche offline e si aggiorna da sola quando c'è una nuova versione.
I dati salvati (allenatori, Pokémon, lotta) restano sul dispositivo; per spostarli usa *Opzioni → Backup*.

**Diario per i giocatori:** https://ciampaxxo.github.io/Pokerole-Companion-app/diario.html

Qui compaiono le voci del diario che il master pubblica dall'app. Si installa allo stesso modo (Safari → Condividi → Aggiungi alla schermata Home).

## Sviluppo

- `index.html` contiene interfaccia e logica; i dati di gioco stanno in `dati.json` e gli sprite in `sprite.json` (caricati all'avvio e salvati offline dal service worker). L'app va aperta da un indirizzo web, non da un file locale.
- Test: `npm i -g playwright` (o usa quello già installato), poi `node tests/smoke.js`. Controlla caricamento, ricerca, backup su file, annulla in lotta, avviso di salvataggio, generatore su tutte le specie e funzionamento offline.
- A ogni rilascio aggiorna `APPV`/`APPD` in `index.html` e la riga `// versione …` in `sw.js`, così i dispositivi scaricano la nuova versione.

## Scalata (roguelite di lotte)

**Gioca:** https://ciampaxxo.github.io/Pokerole-Companion-app/roguelite/

Roguelite a mappe con la struttura di [Pokelike](https://pokelike.xyz/): 8 mappe a rami (strati di 3-4-3-4-3-2 nodi) chiuse ciascuna da un Custode che dà una medaglia, poi la Vetta con il Consiglio e la Campionessa. Sulla mappa scegli la strada tra Pokémon selvatici, allenatori, allenatori esperti, zone di cattura, strumenti, insegnanti di mosse, scambi, eventi, Pokémon leggendari e Centri Pokémon. I livelli dei nemici dipendono dalla posizione sulla mappa (+8 a mappa); vincendo i tuoi Pokémon salgono di livello, e chi è rimasto indietro recupera più in fretta. Se la squadra va KO la scalata finisce, ma i punti restano e comprano potenziamenti permanenti.

- Le lotte usano il motore di [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) (licenza MIT, vedi `roguelite/engine/LICENSE`), compilato per il browser in `roguelite/engine/showdown.js`. Anche i set dei Pokémon vengono dal generatore delle Random Battle di Showdown.
- Per aggiornare il motore: clona `smogon/pokemon-showdown`, esegui `npm ci` nella cartella del clone, poi `node roguelite/tools/build-engine.mjs /percorso/del/clone`.
- `roguelite/engine/mosse.json` contiene le mosse imparabili in Gen 9 per ogni specie (dai learnset di Showdown), usate dall'Insegnante di mosse. Lo genera lo stesso script.
- Il codice del gioco è in `roguelite/gioco.js`; con `?veloce` nell'indirizzo le animazioni della lotta vengono saltate (utile per i test); gli sprite sono quelli dell'app (`sprite.json`).
