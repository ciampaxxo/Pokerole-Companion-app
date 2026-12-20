// Scalata — roguelite di lotte Pokémon. Le lotte usano il motore di Pokémon Showdown (engine/showdown.js).
import { Battle, Dex, Teams } from './engine/showdown.js';

const FORMATO = 'gen9roguelitesingles';
const PIANI = 30;               // la scalata finisce al piano 30
const BOSS = [10, 20, 30];
const CHIAVE_RUN = 'scalata-run', CHIAVE_META = 'scalata-meta';
const gen = Teams.getGenerator('gen9randombattle');
const $ = s => document.querySelector(s);
const app = $('#app');

// ---------- dati e utilità ----------
const TIPI = { Normal: ['Normale', '#9a9a74'], Fire: ['Fuoco', '#e5743a'], Water: ['Acqua', '#4f86e0'], Electric: ['Elettro', '#e0b020'], Grass: ['Erba', '#5fae49'], Ice: ['Ghiaccio', '#5cc6c6'], Fighting: ['Lotta', '#b0342c'], Poison: ['Veleno', '#9447a0'], Ground: ['Terra', '#c9a24f'], Flying: ['Volante', '#8f84e0'], Psychic: ['Psico', '#e9507c'], Bug: ['Coleottero', '#99aa22'], Rock: ['Roccia', '#ad9638'], Ghost: ['Spettro', '#6a5592'], Dragon: ['Drago', '#6638f0'], Dark: ['Buio', '#6d5848'], Steel: ['Acciaio', '#9a9ab8'], Fairy: ['Folletto', '#e48ec8'], Stellar: ['Astrale', '#44a8b8'] };
const STATI = { brn: ['SCT', '#e5743a', 'è stato scottato'], par: ['PAR', '#d0a810', 'è paralizzato'], psn: ['VEL', '#9447a0', 'è stato avvelenato'], tox: ['VEL', '#7a2c86', 'è stato gravemente avvelenato'], slp: ['SON', '#7f8aa0', 'si è addormentato'], frz: ['CON', '#5cc6c6', 'è stato congelato'] };
const STAT = { atk: 'Attacco', def: 'Difesa', spa: 'Attacco Speciale', spd: 'Difesa Speciale', spe: 'Velocità', accuracy: 'Precisione', evasion: 'Elusione' };
const STRUMENTI = ['Leftovers', 'Life Orb', 'Choice Scarf', 'Choice Band', 'Choice Specs', 'Sitrus Berry', 'Focus Sash', 'Assault Vest', 'Expert Belt', 'Rocky Helmet', 'Lum Berry', 'Heavy-Duty Boots', 'Muscle Band', 'Wise Glasses', 'Shell Bell', 'Quick Claw', 'Scope Lens', 'Weakness Policy'];
const NOMI_ALLEN = ['Fabio', 'Giulia', 'Marta', 'Luca', 'Sara', 'Davide', 'Irene', 'Paolo', 'Elena', 'Nico', 'Chiara', 'Tommaso', 'Alice', 'Marco', 'Bianca', 'Rocco', 'Vera', 'Dario'];
const CLASSI = ['YOUNGSTER', 'LASS', 'BUGCATCHER', 'HIKER', 'CAMPER', 'PICNICKER', 'BEAUTY', 'BLACKBELT', 'BIRDKEEPER', 'SAILOR', 'SWIMMER_F', 'SWIMMER_M', 'PSYCHIC_F', 'PSYCHIC_M', 'GENTLEMAN', 'SCIENTIST', 'ENGINEER', 'ROCKER', 'FISHERMAN', 'TAMER', 'POKEMANIAC', 'RUINMANIAC'];
const BOSS_DATI = [
  { nome: 'Custode Ardesia', titolo: 'Guardiano del 10° piano', sprite: 'COOLTRAINER_F' },
  { nome: 'Custode Brina', titolo: 'Guardiano del 20° piano', sprite: 'COOLTRAINER_M' },
  { nome: 'Vetta, la Campionessa della torre', titolo: 'Ultimo piano', sprite: 'CHAMPION' },
];
const SBLOCCHI = [
  { id: 'starter', nome: 'Una scelta in più del primo Pokémon', costo: 15, max: 2 },
  { id: 'pozioni', nome: '+1 Pozione a inizio scalata', costo: 10, max: 3 },
  { id: 'revive', nome: '+1 Revitalizzante a inizio scalata', costo: 20, max: 2 },
  { id: 'strum', nome: 'Il primo Pokémon parte con uno strumento', costo: 25, max: 1 },
  { id: 'cambio', nome: '+1 nuova estrazione delle ricompense per scalata', costo: 20, max: 2 },
];

const rnd = n => Math.floor(Math.random() * n);
const pesca = a => a[rnd(a.length)];
const mischia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pausa = ms => new Promise(r => setTimeout(r, ms));
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
const tipoHTML = t => `<span class="tipo" style="background:${(TIPI[t] || ['', '#777'])[1]}">${(TIPI[t] || [t])[0]}</span>`;
const bst = sp => Object.values(sp.baseStats).reduce((a, b) => a + b, 0);

// ---------- sprite (quelli dell'app, in sprite.json) ----------
let SPR = { s: {}, b: {}, t: {} };
function chiaviSprite(specie) {
  const sp = Dex.species.get(specie), k = [sp.id.toUpperCase()];
  if (sp.forme) { const base = Dex.species.get(sp.baseSpecies).id.toUpperCase(); k.push(base + '_1', base); }
  return k;
}
function sprite(specie, retro) {
  for (const k of chiaviSprite(specie)) { const v = (retro ? SPR.b : SPR.s)[k] || (retro && SPR.s[k]); if (v) return 'data:image/webp;base64,' + v; }
  return null;
}
function miniatura(specie, cls = '') {
  const u = sprite(specie);
  if (u) return `<img src="${u}" alt="" class="${cls}">`;
  const sp = Dex.species.get(specie);
  return `<span class="ph ${cls}" style="background:${(TIPI[sp.types[0]] || ['', '#777'])[1]}">${esc(sp.name[0])}</span>`;
}
const allenatore = k => SPR.t[k] ? `<img class="allen" src="data:image/webp;base64,${SPR.t[k]}" alt="">` : '';

// ---------- salvataggi ----------
const meta = Object.assign({ punti: 0, record: 0, scalate: 0, vittorie: 0, sb: {} }, JSON.parse(localStorage.getItem(CHIAVE_META) || '{}'));
const salvaMeta = () => localStorage.setItem(CHIAVE_META, JSON.stringify(meta));
let run = JSON.parse(localStorage.getItem(CHIAVE_RUN) || 'null');
const salvaRun = () => run ? localStorage.setItem(CHIAVE_RUN, JSON.stringify(run)) : localStorage.removeItem(CHIAVE_RUN);
const sb = id => meta.sb[id] || 0;

// ---------- specie e set ----------
const POOL = Object.keys(gen.randomSets).filter(id => { const s = Dex.species.get(id); return s.exists && !s.battleOnly; });
const leggendario = s => s.tags.some(t => ['Restricted Legendary', 'Mythical', 'Sub-Legendary', 'Paradox'].includes(t));
function poolPiano(piano) {
  const lim = piano < 8 ? 470 : piano < 15 ? 520 : piano < 22 ? 560 : 999;
  return POOL.filter(id => { const s = Dex.species.get(id); return bst(s) <= lim && (piano >= 22 || !leggendario(s)) && (piano >= 27 || !s.tags.includes('Restricted Legendary')); });
}
function creaSet(specie, livello) {
  let sp = Dex.species.get(specie);
  if (!gen.randomSets[sp.id]) sp = Dex.species.get(sp.baseSpecies);   // forme estetiche (es. Gastrodon-East)
  if (!gen.randomSets[sp.id]) sp = Dex.species.get(pesca(POOL));
  const set = gen.randomSet(sp.id);
  set.level = Math.max(1, Math.min(100, livello));
  set.name = Dex.species.get(set.species).name;
  delete set.role; delete set.speciesId;
  return set;
}
function nuovoMembro(specie, livello, item) {
  const set = creaSet(specie, livello);
  if (item !== undefined) set.item = item;
  else if (!sb('strum')) set.item = '';          // i tuoi Pokémon partono senza strumento: li trovi salendo
  return { set, hp: 1, uid: Math.random().toString(36).slice(2) };
}
const livelloNemico = (piano, tipo) => Math.min(100, 9 + piano * 2 + (tipo === 'elite' ? 3 : tipo === 'boss' ? 5 : tipo === 'selvatico' ? -1 : 0));
const quantiNemici = (piano, tipo) => tipo === 'selvatico' ? 1 : tipo === 'boss' ? Math.min(6, 3 + BOSS.indexOf(piano)) : Math.min(5, 1 + Math.floor(piano / 5)) + (tipo === 'elite' ? 1 : 0);

// ---------- schermata iniziale ----------
function home() {
  app.innerHTML = `
    <h1>Scalata</h1>
    <p class="mu">Roguelite di lotte Pokémon: sali i ${PIANI} piani della torre, cattura i Pokémon che sconfiggi, sopravvivi ai Custodi. Se tutta la squadra va KO la scalata finisce, ma i punti torre restano.</p>
    <div class="riga"><span class="chip">Record: piano ${meta.record}</span><span class="chip">Scalate: ${meta.scalate}</span><span class="chip">Vette raggiunte: ${meta.vittorie}</span><span class="chip">Punti torre: ${meta.punti}</span></div>
    <h2>${run ? 'Scalata in corso' : 'Nuova scalata'}</h2>
    <div class="riga">${run ? `<button class="pri" id="cont">Continua (piano ${run.piano})</button><button id="abb">Abbandona</button>` : '<button class="pri" id="nuova">Inizia</button>'}</div>
    <h2>Potenziamenti permanenti</h2>
    <div class="griglia">${SBLOCCHI.map(s => `<div class="card"><div>${s.nome}</div><div class="mu">Livello ${sb(s.id)}/${s.max}</div>
      <button data-sb="${s.id}" ${sb(s.id) >= s.max || meta.punti < s.costo ? 'disabled' : ''}>${sb(s.id) >= s.max ? 'Completo' : `Compra (${s.costo} punti)`}</button></div>`).join('')}</div>
    <p class="mu" style="margin-top:18px">Motore di lotta: <a href="https://github.com/smogon/pokemon-showdown" style="color:var(--ac)">Pokémon Showdown</a> (licenza MIT). Gioco amatoriale non ufficiale. <a href="../" style="color:var(--ac)">Torna all'app</a></p>`;
  $('#cont')?.addEventListener('click', mappa);
  $('#abb')?.addEventListener('click', () => { if (confirm('Abbandonare la scalata? Ricevi comunque i punti dei piani superati.')) fine(false); });
  $('#nuova')?.addEventListener('click', sceltaStarter);
  app.querySelectorAll('[data-sb]').forEach(b => b.addEventListener('click', () => {
    const s = SBLOCCHI.find(x => x.id === b.dataset.sb); meta.punti -= s.costo; meta.sb[s.id] = sb(s.id) + 1; salvaMeta(); home();
  }));
}

function sceltaStarter() {
  const n = 3 + sb('starter');
  const opz = mischia(poolPiano(1).filter(id => Dex.species.get(id).nfe || bst(Dex.species.get(id)) <= 460)).slice(0, n);
  app.innerHTML = `<h1>Scegli il primo compagno</h1><p class="mu">Partirà al livello 15; uno degli altri ti accompagnerà al livello 13. Il resto della squadra lo catturerai lungo la salita.</p>
    <div class="griglia">${opz.map(id => schedaSpecie(id)).join('')}</div><p><button id="ind">Indietro</button></p>`;
  app.querySelectorAll('[data-sp]').forEach(c => c.addEventListener('click', () => {
    const m = nuovoMembro(c.dataset.sp, 15, sb('strum') ? pesca(STRUMENTI) : '');
    const compagno = nuovoMembro(pesca(opz.filter(id => id !== c.dataset.sp)), 13, '');
    run = { piano: 1, squadra: [m, compagno], borsa: { pozione: 1 + sb('pozioni'), revive: sb('revive') }, cambi: sb('cambio'), scelte: null, storia: [] };
    meta.scalate++; salvaMeta(); salvaRun(); mappa();
  }));
  $('#ind').addEventListener('click', home);
}
function schedaSpecie(id, extra = '') {
  const sp = Dex.species.get(id);
  return `<div class="card click" data-sp="${sp.id}"><div class="poke">${miniatura(sp.id)}<div><div class="nome">${esc(sp.name)}</div>${sp.types.map(tipoHTML).join('')}</div></div>
    <div class="mu">PS ${sp.baseStats.hp} · Att ${sp.baseStats.atk} · Dif ${sp.baseStats.def} · AtS ${sp.baseStats.spa} · DiS ${sp.baseStats.spd} · Vel ${sp.baseStats.spe}</div>${extra}</div>`;
}

// ---------- mappa dei piani ----------
function generaScelte() {
  const p = run.piano;
  if (BOSS.includes(p)) return [{ tipo: 'boss' }];
  const tipi = ['allenatore', 'allenatore', 'selvatico', 'elite', 'centro', 'evento'];
  const out = [{ tipo: 'allenatore' }];
  while (out.length < 3) { const t = pesca(tipi); if (!out.some(o => o.tipo === t) || t === 'allenatore' && out.length < 2) out.push({ tipo: t }); }
  if (p === 1) return [{ tipo: 'allenatore' }, { tipo: 'selvatico' }];
  if (BOSS.includes(p + 1) && !out.some(o => o.tipo === 'centro')) out[2] = { tipo: 'centro' };
  return mischia(out);
}
const NODI = {
  allenatore: ['🧢', 'Allenatore', 'Una lotta normale. Ricompensa a scelta.'],
  selvatico: ['🌿', 'Pokémon selvatico', 'Un solo avversario, più debole. Se vinci puoi catturarlo.'],
  elite: ['⚔️', 'Allenatore esperto', 'Squadra più forte e livelli più alti. Due ricompense.'],
  centro: ['🏥', 'Centro Pokémon', 'Cura tutta la squadra, KO compresi.'],
  evento: ['❓', 'Evento', 'Chissà cosa trovi…'],
  boss: ['👑', 'Custode', 'Il guardiano del piano. Sconfiggilo per salire.'],
};
function mappa() {
  if (!run.scelte) { run.scelte = generaScelte(); salvaRun(); }
  app.innerHTML = `
    <div class="top"><h1>Piano ${run.piano}<span class="mu"> / ${PIANI}</span></h1><button id="esci">Menu</button></div>
    <div class="percorso">${Array.from({ length: PIANI }, (_, i) => `<span class="${i + 1 < run.piano ? 'fatto' : i + 1 === run.piano ? 'ora' : ''} ${BOSS.includes(i + 1) ? 'boss' : ''}">${i + 1}</span>`).join('')}</div>
    <h2>Dove vai?</h2>
    <div class="griglia">${run.scelte.map((s, i) => `<div class="card click" data-n="${i}"><div class="nodo">${NODI[s.tipo][0]}</div><div class="nome">${NODI[s.tipo][1]}</div><div class="mu">${NODI[s.tipo][2]}</div></div>`).join('')}</div>
    <h2>Squadra</h2>${squadraHTML(true)}
    <div class="riga" style="margin-top:8px"><span class="chip">Pozioni: ${run.borsa.pozione}</span><span class="chip">Revitalizzanti: ${run.borsa.revive}</span></div>`;
  $('#esci').addEventListener('click', home);
  app.querySelectorAll('[data-n]').forEach(c => c.addEventListener('click', () => entra(run.scelte[+c.dataset.n])));
  collegaSquadra(mappa);
}
function squadraHTML(azioni) {
  return `<div class="griglia">${run.squadra.map((m, i) => {
    const sp = Dex.species.get(m.set.species), pct = Math.round(m.hp * 100);
    return `<div class="card"><div class="poke">${miniatura(sp.id)}<div style="flex:1"><div class="nome">${esc(sp.name)} <span class="mu">Lv ${m.set.level}</span></div>${sp.types.map(tipoHTML).join('')}
      <div class="barra" style="margin-top:4px"><i class="${pct < 25 ? 'b' : pct < 50 ? 'm' : ''}" style="width:${pct}%"></i></div></div></div>
      <div class="mu">${m.set.moves.map(id => esc(Dex.moves.get(id).name)).join(' · ')}<br>${m.set.item ? 'Strumento: ' + esc(m.set.item) : 'Nessuno strumento'} · ${esc(m.set.ability)}</div>
      ${azioni ? `<div class="riga">${m.hp <= 0 ? `<button data-rev="${i}" ${run.borsa.revive ? '' : 'disabled'}>Revitalizza</button>` : `<button data-poz="${i}" ${run.borsa.pozione && m.hp < 1 ? '' : 'disabled'}>Pozione</button>`}${i ? `<button data-cap="${i}" title="Metti in testa">⬆ Guida</button>` : ''}</div>` : ''}</div>`;
  }).join('')}</div>`;
}
function collegaSquadra(ridisegna) {
  app.querySelectorAll('[data-poz]').forEach(b => b.addEventListener('click', () => { const m = run.squadra[+b.dataset.poz]; m.hp = Math.min(1, m.hp + 0.5); run.borsa.pozione--; salvaRun(); ridisegna(); }));
  app.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => { run.squadra[+b.dataset.rev].hp = 0.5; run.borsa.revive--; salvaRun(); ridisegna(); }));
  app.querySelectorAll('[data-cap]').forEach(b => b.addEventListener('click', () => { const [m] = run.squadra.splice(+b.dataset.cap, 1); run.squadra.unshift(m); salvaRun(); ridisegna(); }));
}

function entra(nodo) {
  if (nodo.tipo === 'centro') {
    run.squadra.forEach(m => m.hp = 1); toast('Squadra curata!'); return avanza();
  }
  if (nodo.tipo === 'evento') return evento();
  if (!run.squadra.some(m => m.hp > 0)) return toast('Non hai Pokémon in grado di lottare: usa un Revitalizzante.');
  lotta(nodo.tipo);
}
function avanza() {
  run.storia.push(run.piano);
  if (run.piano >= PIANI) return fine(true);
  run.piano++; run.scelte = null; salvaRun(); mappa();
}

function evento() {
  const e = pesca(['pozioni', 'strumento', 'caramella', 'trappola', 'uovo']);
  let testo = '';
  if (e === 'pozioni') { run.borsa.pozione += 2; testo = 'Trovi uno zaino abbandonato: dentro ci sono 2 Pozioni.'; }
  if (e === 'revive' || e === 'uovo' && run.squadra.length >= 6) { run.borsa.revive++; testo = 'Un vecchio allenatore ti regala un Revitalizzante.'; }
  else if (e === 'uovo') {
    const id = pesca(poolPiano(run.piano)); const m = nuovoMembro(id, livelloMedio() - 3); m.hp = 1; run.squadra.push(m);
    testo = `Un Pokémon solitario si unisce a te: ${Dex.species.get(id).name}!`;
  }
  if (e === 'strumento') { return sceltaStrumento([pesca(STRUMENTI)], 'Trovi uno strumento a terra. A chi lo dai?', avanza); }
  if (e === 'caramella') { run.squadra.forEach(m => { if (m.hp > 0) m.set.level = Math.min(100, m.set.level + 1); }); testo = 'Una fontana misteriosa: tutti i Pokémon in forze salgono di 1 livello.'; }
  if (e === 'trappola') { run.squadra.forEach(m => { if (m.hp > 0) m.hp = Math.max(0.05, m.hp - 0.25); }); testo = 'Una frana! I tuoi Pokémon perdono un quarto dei PS.'; }
  salvaRun();
  app.innerHTML = `<h1>Evento</h1><div class="card"><p>${testo}</p><button class="pri" id="ok">Prosegui</button></div>`;
  $('#ok').addEventListener('click', avanza);
}
const livelloMedio = () => { const v = run.squadra.map(m => m.set.level); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };

// ---------- avversari ----------
function creaAvversario(tipo) {
  const p = run.piano, lv = livelloNemico(p, tipo), n = quantiNemici(p, tipo);
  let pool = poolPiano(p), info;
  if (tipo === 'boss') {
    const i = BOSS.indexOf(p), d = BOSS_DATI[i];
    const tipoBoss = pesca(Object.keys(TIPI).filter(t => t !== 'Stellar' && pool.filter(id => Dex.species.get(id).types.includes(t)).length >= n)) || 'Normal';
    pool = pool.filter(id => Dex.species.get(id).types.includes(tipoBoss));
    info = { nome: d.nome, titolo: `${d.titolo} · specialista ${TIPI[tipoBoss][0]}`, sprite: d.sprite, tipoBoss };
  } else if (tipo === 'selvatico') info = { nome: '', selvatico: true };
  else { const cl = pesca(CLASSI); info = { nome: pesca(NOMI_ALLEN), titolo: tipo === 'elite' ? 'Allenatore esperto' : 'Allenatore', sprite: cl }; }
  const specie = mischia(pool).slice(0, n);
  const team = specie.map((id, i) => { const s = creaSet(id, lv - (tipo === 'boss' ? 0 : rnd(3)) + (tipo === 'boss' && i === n - 1 ? 2 : 0)); if (tipo === 'selvatico' || p < 5 && rnd(2)) s.item = ''; return s; });
  if (tipo === 'boss') team.reverse();   // il più forte per ultimo
  return { tipo, info, team };
}

// ---------- IA avversaria ----------
function efficacia(tipoMossa, bersaglio) {
  if (!Dex.getImmunity(tipoMossa, bersaglio)) return 0;
  return Math.pow(2, Dex.getEffectiveness(tipoMossa, bersaglio));
}
function valutaMossa(poke, nemico, id) {
  const m = Dex.moves.get(id);
  if (m.category === 'Status') {
    if (m.boosts && m.target === 'self') return Object.values(poke.boosts).some(b => b >= 2) ? 5 : 45;
    if (m.status) return nemico.status ? 0 : 55;
    if (m.heal || m.id === 'recover' || m.id === 'roost') return poke.hp / poke.maxhp < 0.5 ? 90 : 5;
    return 30;
  }
  let bp = m.basePower || 60; if (m.multihit) bp *= Array.isArray(m.multihit) ? 3 : m.multihit;
  const stab = poke.hasType(m.type) ? 1.5 : 1;
  const att = m.category === 'Physical' ? poke.getStat('atk') / Math.max(1, nemico.getStat('def')) : poke.getStat('spa') / Math.max(1, nemico.getStat('spd'));
  return bp * stab * efficacia(m.type, nemico) * att * (m.accuracy === true ? 1 : m.accuracy / 100);
}
function sceltaIA(battle) {
  const side = battle.p2, req = side.activeRequest;
  if (!req || req.wait) return null;
  const foe = battle.p1.active[0];
  if (req.forceSwitch) {
    const vivi = req.side.pokemon.map((p, i) => ({ p: side.pokemon[i], i })).filter(x => !x.p.fainted && !x.p.isActive);
    if (!vivi.length) return 'pass';
    vivi.sort((a, b) => punteggioIngresso(b.p, foe) - punteggioIngresso(a.p, foe));
    return 'switch ' + (vivi[0].i + 1);
  }
  const me = side.active[0], mosse = req.active[0].moves;
  let migliore = 0, top = -1;
  mosse.forEach((mv, i) => { if (mv.disabled || mv.pp === 0) return; const v = valutaMossa(me, foe, mv.id) * (0.85 + Math.random() * 0.3); if (v > top) { top = v; migliore = i; } });
  if (top < 0) return 'default';
  const tera = req.active[0].canTerastallize && battle.p2.pokemon.filter(p => !p.fainted).length === 1 ? ' terastallize' : '';
  return `move ${migliore + 1}${tera}`;
}
function punteggioIngresso(p, foe) {
  if (!foe) return p.hp;
  let v = p.hp / p.maxhp;
  for (const t of foe.getTypes()) v -= efficacia(t, p) / 4;          // quanto subisce
  for (const t of p.getTypes()) v += efficacia(t, foe) / 3;          // quanto fa
  return v;
}

// ---------- lotta ----------
const nomeDa = id => id.replace(/^p[12][a-z]?: /, '');
const lato = id => id.startsWith('p1') ? 'mio' : 'nem';
async function lotta(tipo) {
  const avv = creaAvversario(tipo);
  const inCampo = run.squadra.filter(m => m.hp > 0);
  const battle = new Battle({ formatid: FORMATO });
  battle.setPlayer('p1', { name: 'Tu', team: inCampo.map(m => m.set) });
  battle.p1.pokemon.forEach((p, i) => p.sethp(Math.max(1, Math.round(inCampo[i].hp * p.maxhp))));
  battle.setPlayer('p2', { name: avv.info.selvatico ? 'Selvatico' : avv.info.nome, team: avv.team });

  const intro = avv.info.selvatico ? `Appare un ${esc(avv.team[0].name)} selvatico!` : `${esc(avv.info.titolo)} ${esc(avv.info.nome)} ti sfida!`;
  app.innerHTML = `
    <div class="top"><b>Piano ${run.piano} · ${NODI[tipo][1]}</b><span class="mu" id="contaNem"></span></div>
    <div class="campo">
      <div class="lato lnem"><img class="spr" id="sprNem" alt=""></div>
      <div class="lato lmio"><img class="spr" id="sprMio" alt=""></div>
      <div class="info nem" id="infoNem"></div><div class="info mio" id="infoMio"></div>
    </div>
    <div class="log" id="log"></div>
    <div id="comandi"></div>`;
  const logEl = $('#log');
  const scrivi = (t, cls = '') => { const p = document.createElement('p'); p.innerHTML = t; if (cls) p.className = cls; logEl.append(p); logEl.scrollTop = logEl.scrollHeight; };
  scrivi(intro);
  const vista = { mio: {}, nem: {} };          // stato mostrato (aggiornato riga per riga)
  const pokeDi = (sideId, nome) => battle[sideId].pokemon.find(p => p.name === nome) || battle[sideId].active[0];
  function aggiornaInfo(l) {
    const v = vista[l]; if (!v.p) return;
    const p = v.p, pct = Math.max(0, Math.round(v.pct)), st = p.status && STATI[p.status];
    const tipi = (p.terastallized ? [p.terastallized] : p.getTypes()).map(tipoHTML).join('');
    $(l === 'mio' ? '#infoMio' : '#infoNem').innerHTML = `<b>${esc(p.name)}</b> <span>Lv ${p.level}</span>${st ? `<span class="st" style="background:${st[1]}">${st[0]}</span>` : ''}<div>${tipi}</div>
      <div class="barra"><i class="${pct < 25 ? 'b' : pct < 50 ? 'm' : ''}" style="width:${pct}%"></i></div>
      <div style="font-size:11px">${l === 'mio' ? `${Math.max(0, Math.round(v.pct * p.maxhp / 100))}/${p.maxhp} PS` : pct + '%'}</div>`;
  }
  function mostraInCampo(l, p) {
    vista[l] = { p, pct: p.hp / p.maxhp * 100 };
    const img = $(l === 'mio' ? '#sprMio' : '#sprNem');
    img.src = sprite(p.species.id, l === 'mio') || ''; img.classList.remove('ko'); img.style.visibility = img.src ? '' : 'hidden';
    aggiornaInfo(l);
  }
  function contaNemici() { $('#contaNem').textContent = avv.info.selvatico ? '' : '● '.repeat(battle.p2.pokemon.filter(p => !p.fainted).length) + '○ '.repeat(battle.p2.pokemon.filter(p => p.fainted).length); }

  let letto = 0;
  async function riproduci() {
    const righe = battle.log.slice(letto); letto = battle.log.length;
    for (let n = 0; n < righe.length; n++) {
      const r = righe[n];
      if (r.startsWith('|split|')) { n++; continue; }   // salta la riga privata, si usa quella pubblica
      const a = r.split('|'); const k = a[1]; const nem = s => (lato(s) === 'nem' ? (avv.info.selvatico ? 'Il ' : 'Il nemico ') : '') + esc(nomeDa(s));
      const nemm = s => nem(s).replace(/^Il /, 'il ');
      const di = s => lato(s) === 'nem' ? 'del' + nem(s).slice(2).replace(/^ /, ' ') : 'di ' + esc(nomeDa(s));
      let t = '', attesa = 0;
      if (k === 'switch' || k === 'drag') {
        const l = lato(a[2]), p = pokeDi(l === 'mio' ? 'p1' : 'p2', nomeDa(a[2]));
        mostraInCampo(l, p); if (a[4]) { vista[l].pct = parseHP(a[4]); aggiornaInfo(l); }
        t = l === 'mio' ? `Vai, ${esc(p.name)}!` : avv.info.selvatico ? '' : `${esc(avv.info.nome)} manda in campo ${esc(p.name)}!`; attesa = 450; contaNemici();
      } else if (k === 'move') { t = `${nem(a[2])} usa <b>${esc(a[3])}</b>!`; attesa = 450; }
      else if (k === '-damage' || k === '-heal' || k === '-sethp') {
        const l = lato(a[2]); if (vista[l].p) { vista[l].pct = parseHP(a[3]); aggiornaInfo(l); }
        const da = (a[4] || '').replace('[from] ', '');
        if (da) { const nomeDa_ = da.replace(/^(item|ability): /, ''); t = k === '-damage' ? `${nem(a[2])} è colpito da ${esc(traduci(nomeDa_))}.` : `${nem(a[2])} recupera PS (${esc(traduci(nomeDa_))}).`; }
        attesa = 300;
      }
      else if (k === '-supereffective') t = 'È superefficace!';
      else if (k === '-resisted') t = 'Non è molto efficace…';
      else if (k === '-immune') t = `Non ha effetto su ${nemm(a[2])}…`;
      else if (k === '-crit') t = 'Brutto colpo!';
      else if (k === '-miss') t = `${nem(a[3] || a[2])} evita l'attacco!`;
      else if (k === '-fail') t = 'Ma non ha effetto!';
      else if (k === 'faint') { const l = lato(a[2]); $(l === 'mio' ? '#sprMio' : '#sprNem').classList.add('ko'); t = `${nem(a[2])} è esausto!`; attesa = 600; contaNemici(); }
      else if (k === '-status') { const l = lato(a[2]); aggiornaInfo(l); t = `${nem(a[2])} ${STATI[a[3]] ? STATI[a[3]][2] : 'è ' + a[3]}!`; }
      else if (k === '-curestatus') { aggiornaInfo(lato(a[2])); t = `${nem(a[2])} è guarito.`; }
      else if (k === '-boost' || k === '-unboost') { const n = +a[4]; t = `${STAT[a[3]] || a[3]} ${di(a[2])} ${k === '-boost' ? 'aumenta' : 'diminuisce'}${n > 1 ? ' molto' : ''}!`; }
      else if (k === 'cant') t = `${nem(a[2])} non riesce a muoversi${a[3] === 'slp' ? ': dorme' : a[3] === 'par' ? ': è paralizzato' : a[3] === 'frz' ? ': è congelato' : ''}!`;
      else if (k === '-terastallize') { aggiornaInfo(lato(a[2])); t = `${nem(a[2])} si teracristallizza: tipo ${(TIPI[a[3]] || [a[3]])[0]}!`; attesa = 500; }
      else if (k === '-weather' && !r.includes('[upkeep]')) t = { RainDance: 'Inizia a piovere.', SunnyDay: 'Il sole picchia forte.', Sandstorm: 'Si alza una tempesta di sabbia.', Snowscape: 'Inizia a nevicare.', none: 'Il tempo torna sereno.' }[a[2]] || '';
      else if (k === '-ability' && a[3]) t = `Abilità ${esc(a[3])} ${di(a[2])}.`;
      else if (k === '-enditem' && !r.includes('[eat]')) t = `${nem(a[2])} consuma ${esc(a[3])}.`;
      else if (k === '-activate' && a[3]) t = `${esc(traduci(a[3].replace(/^(move|ability|item): /, '')))} (${nemm(a[2])}).`;
      else if (k === 'turn') { scrivi(`Turno ${a[2]}`, 't'); }
      if (t) { scrivi(t); }
      if (attesa) await pausa(attesa); else if (t) await pausa(220);
    }
  }

  function comandi() {
    const req = battle.p1.activeRequest, box = $('#comandi');
    if (!req || req.wait) { box.innerHTML = ''; return; }
    const squadra = (forzato) => `<div class="squadra">${battle.p1.pokemon.map((p, i) => `<button data-sw="${i + 1}" ${p.fainted || p.isActive ? 'disabled' : ''}>${miniatura(p.species.id)}<span><b>${esc(p.name)}</b><br><small>${p.fainted ? 'KO' : Math.round(p.hp / p.maxhp * 100) + '%'} · Lv ${p.level}</small></span></button>`).join('')}</div>${forzato ? '' : '<p><button id="annulla">Indietro</button></p>'}`;
    if (req.forceSwitch) { box.innerHTML = '<b>Chi mandi in campo?</b>' + squadra(true); }
    else {
      const a = req.active[0], trap = a.trapped || a.maybeTrapped;
      box.innerHTML = `<div class="mosse">${a.moves.map((m, i) => { const mv = Dex.moves.get(m.id), col = (TIPI[mv.type] || ['', '#777'])[1];
        return `<button data-mv="${i + 1}" style="border-left-color:${col}" ${m.disabled || m.pp === 0 ? 'disabled' : ''} title="${esc(mv.shortDesc || '')}"><b>${esc(m.move)}</b><small>${(TIPI[mv.type] || [mv.type])[0]} · ${mv.category === 'Status' ? 'Stato' : mv.category === 'Physical' ? 'Fisico ' + mv.basePower : 'Speciale ' + mv.basePower} · PP ${m.pp ?? '-'}/${m.maxpp ?? '-'}${efficaciaTesto(mv, battle.p2.active[0]) ? ' · ' + efficaciaTesto(mv, battle.p2.active[0]) : ''}</small></button>`; }).join('')}</div>
        <div class="riga" style="margin-top:8px">
          <button id="cambia" ${trap || !battle.p1.pokemon.some(p => !p.fainted && !p.isActive) ? 'disabled' : ''}>Cambia Pokémon</button>
          ${a.canTerastallize ? `<label class="chip"><input type="checkbox" id="tera"> Teracristal (${(TIPI[a.canTerastallize] || [a.canTerastallize])[0]})</label>` : ''}
        </div>`;
      box.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => agisci(`move ${b.dataset.mv}${$('#tera')?.checked ? ' terastallize' : ''}`)));
      $('#cambia').addEventListener('click', () => { box.innerHTML = '<b>Cambia con:</b>' + squadra(false); collegaCambi(); $('#annulla').addEventListener('click', comandi); });
      return;
    }
    collegaCambi();
    function collegaCambi() { box.querySelectorAll('[data-sw]').forEach(b => b.addEventListener('click', () => agisci('switch ' + b.dataset.sw))); }
  }
  async function turnoIA() { for (let i = 0; i < 4; i++) { const c = !battle.ended && !battle.p2.isChoiceDone() && sceltaIA(battle); if (!c) break; battle.choose('p2', c); } }
  async function agisci(scelta) {
    $('#comandi').innerHTML = '';
    if (!battle.choose('p1', scelta)) { toast('Scelta non valida'); return comandi(); }
    await turnoIA();
    await riproduci();
    if (battle.ended) return fineLotta();
    await turnoIA(); await riproduci();
    if (battle.ended) return fineLotta();
    comandi();
  }
  function fineLotta() {
    const vinto = battle.winner === 'Tu';
    battle.p1.pokemon.forEach(p => { const m = inCampo.find(x => x.set === p.set); if (m) m.hp = p.fainted ? 0 : p.hp / p.maxhp; });
    if (!vinto) { scrivi('<b>Tutta la tua squadra è esausta…</b>'); salvaRun(); return setTimeout(() => fine(false), 1500); }
    // esperienza: chi è ancora in piedi sale di livello
    const salti = tipo === 'boss' ? 4 : tipo === 'elite' ? 3 : 2;
    inCampo.forEach(m => { if (m.hp > 0) { m.set.level = Math.min(100, m.set.level + salti); m.hp = Math.min(1, m.hp + 0.2); } });
    scrivi(`<b>Hai vinto!</b> I tuoi Pokémon in forze salgono di ${salti} livelli e recuperano un po' di PS.`);
    salvaRun();
    $('#comandi').innerHTML = '<button class="pri" id="avanti">Ricompense</button>';
    $('#avanti').addEventListener('click', () => ricompense(avv));
  }

  await turnoIA();
  await riproduci();
  comandi();
}
function parseHP(s) { const [a, b] = s.split(' ')[0].split('/'); return b ? +a / +b * 100 : 0; }
function traduci(s) { return { psn: 'veleno', tox: 'veleno', brn: 'scottatura', Sandstorm: 'tempesta di sabbia', confusion: 'confusione', 'Stealth Rock': 'Levitoroccia', Spikes: 'Punte', 'Life Orb': 'Assorbisfera', Leftovers: 'Avanzi', 'Rocky Helmet': 'Bitorzolelmo', Recoil: 'contraccolpo', recoil: 'contraccolpo', drain: 'assorbimento' }[s] || s; }
function efficaciaTesto(mv, bersaglio) {
  if (!bersaglio || mv.category === 'Status') return '';
  const e = efficacia(mv.type, bersaglio);
  return e === 0 ? 'nessun effetto' : e > 1 ? 'superefficace' : e < 1 ? 'poco efficace' : 'normale';
}

// ---------- ricompense ----------
function ricompense(avv) {
  const scelte = avv.tipo === 'elite' || avv.tipo === 'boss' ? 2 : 1;
  let rimaste = scelte;
  const genera = () => {
    const out = [];
    const cattura = avv.tipo === 'selvatico' ? avv.team[0] : pesca(avv.team);
    out.push({ k: 'cattura', specie: cattura.species, lv: avv.tipo === 'selvatico' ? cattura.level : Math.max(...run.squadra.map(m => m.set.level)) - 2 });
    out.push(pesca([{ k: 'strumento', items: mischia(STRUMENTI).slice(0, 3) }, { k: 'caramelle' }]));
    out.push(pesca([{ k: 'pozioni' }, { k: 'revive' }, { k: 'cura' }, { k: 'mossa' }]));
    return out;
  };
  let opz = genera();
  const disegna = () => {
    app.innerHTML = `<h1>Ricompensa</h1><p class="mu">Scegline ${rimaste === 1 ? 'una' : rimaste}.</p>
      <div class="griglia">${opz.map((o, i) => o.k === 'cattura' ? schedaSpecie(o.specie, `<div><b>Cattura</b> al livello ${o.lv}</div>`).replace('data-sp=', `data-r="${i}" data-x=`)
        : `<div class="card click" data-r="${i}"><div class="nodo">${{ strumento: '🎒', caramelle: '🍬', pozioni: '🧪', revive: '💎', cura: '❤️', mossa: '📀' }[o.k]}</div><div class="nome">${{ strumento: 'Strumento', caramelle: 'Caramelle Rare', pozioni: '3 Pozioni', revive: 'Revitalizzante', cura: 'Cura completa', mossa: 'Nuovo addestramento' }[o.k]}</div>
          <div class="mu">${{ strumento: 'Scegli tra ' + (o.items || []).map(esc).join(', '), caramelle: 'Un Pokémon a scelta sale di 3 livelli.', pozioni: 'Ognuna cura metà dei PS fuori dalla lotta.', revive: 'Rianima un Pokémon esausto.', cura: 'Tutta la squadra torna in forze.', mossa: 'Un Pokémon a scelta impara un nuovo set di mosse.' }[o.k]}</div></div>`).join('')}</div>
      <div class="riga" style="margin-top:10px">${run.cambi ? `<button id="rer">Estrai di nuovo (${run.cambi})</button>` : ''}<button id="salta">Salta</button></div>`;
    app.querySelectorAll('[data-r]').forEach(c => c.addEventListener('click', () => prendi(opz[+c.dataset.r])));
    $('#rer')?.addEventListener('click', () => { run.cambi--; opz = genera(); salvaRun(); disegna(); });
    $('#salta').addEventListener('click', avanza);
  };
  const dopo = () => { rimaste--; salvaRun(); if (rimaste > 0) { opz = genera(); disegna(); } else avanza(); };
  const prendi = o => {
    if (o.k === 'cattura') return cattura(o.specie, o.lv, dopo, disegna);
    if (o.k === 'strumento') return sceltaStrumento(o.items, 'Scegli strumento e Pokémon', dopo);
    if (o.k === 'caramelle') return sceltaPokemon('Chi mangia le Caramelle Rare?', m => { m.set.level = Math.min(100, m.set.level + 3); dopo(); });
    if (o.k === 'mossa') return sceltaPokemon('Chi si addestra? (nuove mosse e abilità casuali per la sua specie)', m => { const n = creaSet(m.set.species, m.set.level); m.set.moves = n.moves; m.set.ability = n.ability; m.set.teraType = n.teraType; dopo(); });
    if (o.k === 'pozioni') run.borsa.pozione += 3;
    if (o.k === 'revive') run.borsa.revive++;
    if (o.k === 'cura') run.squadra.forEach(m => m.hp = 1);
    dopo();
  };
  disegna();
}
function cattura(specie, lv, dopo, annulla) {
  const nuovo = nuovoMembro(specie, lv, '');
  if (run.squadra.length < 6) { run.squadra.push(nuovo); toast(`${Dex.species.get(specie).name} si unisce alla squadra!`); return dopo(); }
  sceltaPokemon(`Squadra piena: chi lasci andare per far posto a ${Dex.species.get(specie).name}?`, m => { run.squadra[run.squadra.indexOf(m)] = nuovo; dopo(); }, annulla, true);
}
function sceltaPokemon(titolo, fatto, annulla, anchePiene) {
  app.innerHTML = `<h1>${esc(titolo)}</h1><div class="griglia">${run.squadra.map((m, i) => `<div class="card click" data-i="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">Lv ${m.set.level} · ${m.hp <= 0 ? 'KO' : Math.round(m.hp * 100) + '%'}${m.set.item ? ' · ' + esc(m.set.item) : ''}</div></div></div></div>`).join('')}</div>
    <p><button id="ann">Indietro</button></p>`;
  app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => fatto(run.squadra[+c.dataset.i])));
  $('#ann').addEventListener('click', () => annulla ? annulla() : mappa());
}
function sceltaStrumento(items, titolo, dopo) {
  let item = items[0];
  const disegna = () => {
    app.innerHTML = `<h1>${esc(titolo)}</h1><div class="riga">${items.map(i => `<button data-it="${esc(i)}" class="${i === item ? 'pri' : ''}" title="${esc(Dex.items.get(i).shortDesc || '')}">${esc(i)}</button>`).join('')}</div>
      <p class="mu">${esc(Dex.items.get(item).shortDesc || Dex.items.get(item).desc || '')}</p><h2>A chi lo dai?</h2>
      <div class="griglia">${run.squadra.map((m, i) => `<div class="card click" data-i="${i}"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">${m.set.item ? 'Ha ' + esc(m.set.item) : 'Nessuno strumento'}</div></div></div></div>`).join('')}</div>`;
    app.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', () => { item = b.dataset.it; disegna(); }));
    app.querySelectorAll('[data-i]').forEach(c => c.addEventListener('click', () => { run.squadra[+c.dataset.i].set.item = item; toast('Strumento assegnato'); dopo(); }));
  };
  disegna();
}

// ---------- fine scalata ----------
function fine(vetta) {
  const superati = vetta ? PIANI : run.piano - 1;
  const punti = superati + (superati >= 10 ? 5 : 0) + (superati >= 20 ? 10 : 0) + (vetta ? 25 : 0);
  meta.punti += punti; meta.record = Math.max(meta.record, superati); if (vetta) meta.vittorie++;
  salvaMeta();
  const squadra = run.squadra; run = null; salvaRun();
  app.innerHTML = `<h1>${vetta ? '👑 Sei in cima alla torre!' : 'Scalata finita'}</h1>
    <p>${vetta ? 'Hai sconfitto la Campionessa della torre.' : `Sei arrivato al piano ${superati + 1}.`} Guadagni <b>${punti} punti torre</b>.</p>
    <div class="griglia">${squadra.map(m => `<div class="card"><div class="poke">${miniatura(m.set.species)}<div><div class="nome">${esc(m.set.name)}</div><div class="mu">Lv ${m.set.level}</div></div></div></div>`).join('')}</div>
    <p><button class="pri" id="ok">Torna al menu</button></p>`;
  $('#ok').addEventListener('click', home);
}

// ---------- avvio ----------
fetch('../sprite.json').then(r => r.ok ? r.json() : SPR).then(d => { SPR = d; }).catch(() => {}).finally(home);
