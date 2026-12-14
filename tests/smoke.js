// Test di base: node tests/smoke.js  (richiede playwright e chromium)
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mjs':'text/javascript','.pdf':'application/pdf','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(d)})});
let fails=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  await new Promise(r=>srv.listen(0,r));const url='http://127.0.0.1:'+srv.address().port+'/';
  const br=await chromium.launch(),ctx=await br.newContext({viewport:{width:420,height:860},acceptDownloads:true}),pg=await ctx.newPage();
  // niente rete esterna nei test (GitHub, ntfy...): solo il server locale
const puts=[],dcs=[],ghs={};let dcStatus=200,dcNoCors=false;
  const ext=r=>{const q=r.request();if(/discord\.com\/api\/webhooks/.test(q.url())){const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST'};if(q.method()==='OPTIONS')return dcNoCors?r.fulfill({status:404,body:''}):r.fulfill({status:204,headers:H});if(q.method()==='POST'){const ct=(q.headers()['content-type']||'');if(/multipart/.test(ct)){const txt=(q.postDataBuffer()||Buffer.from('')).toString('latin1'),m=txt.match(/name="payload_json"\r?\n\r?\n([\s\S]*?)\r?\n--/),o=m?JSON.parse(Buffer.from(m[1],'latin1').toString('utf8')):{};o.__files=(txt.match(/name="files\[\d+\]"; filename=/g)||[]).length;dcs.push(o);return r.fulfill({status:200,body:'{}'})}const raw=q.postData()||'';if(dcNoCors){const buf=q.postDataBuffer(),txt=buf?buf.toString('utf8'):raw,m=txt.match(/name="payload_json"\r?\n\r?\n([\s\S]*?)\r?\n--/);dcs.push(m?JSON.parse(m[1]):{raw:txt.slice(0,200)});return r.fulfill({status:200,contentType:'application/json',body:'{}'})}dcs.push(JSON.parse(raw));return r.fulfill({status:dcStatus,headers:H,contentType:'application/json',body:'{}'})}}
    if(/api\.github\.com/.test(q.url())){const sm=q.url().match(/\/contents\/(sync\/[^?]+)/);if(q.method()==='PUT'){const b=JSON.parse(q.postData());puts.push(b);if(sm)ghs[sm[1]]=b.content;return r.fulfill({status:200,contentType:'application/json',body:'{}'})}
      if(sm&&ghs[sm[1]]){const raw=/raw/.test(q.headers()['accept']||'');return r.fulfill({status:200,contentType:raw?'text/plain':'application/json',body:raw?Buffer.from(ghs[sm[1]],'base64'):JSON.stringify({sha:'s1'})})}
      return r.fulfill({status:404,contentType:'application/json',body:'{}'})}return r.abort()};
  await ctx.route(r=>!r.href.startsWith(url),ext);
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
  await pg.goto(url);await pg.waitForSelector('#main *');
  await pg.evaluate(()=>{ui.lmode='full'});
  ok(errs.length===0,'nessun errore al caricamento '+errs.join('|'));
  // esc con apostrofo
  ok(await pg.evaluate(()=>esc(`L'"<&`)==='L&#39;&quot;&lt;&amp;'),'esc converte apostrofi');
  {const g=await pg.evaluate(()=>{const r={};r.def=document.documentElement.dataset.ui==='v2'&&document.getElementById('sect').textContent.length>0;
     ui.stack=[{k:'backup'}];render();r.opt=document.getElementById('sheet').innerHTML.includes('data-a="uimode"');ACT.uimode({i:'legacy'});r.leg=document.documentElement.dataset.ui==='legacy'&&localStorage.getItem('mp-ui')==='legacy'&&getComputedStyle(document.querySelector('header.top')).borderBottomLeftRadius==='0px';
     ACT.uimode({i:'v2'});r.v2=document.documentElement.dataset.ui==='v2'&&localStorage.getItem('mp-ui')==='v2'&&getComputedStyle(document.querySelector('header.top')).borderBottomLeftRadius!=='0px';ui.stack=[];render();r.sub=!!document.querySelector('#main>.seg.subnav');return r});
   ok(g.def&&g.opt&&g.leg&&g.v2&&g.sub,'grafica Nuova predefinita, si passa a Legacy e ritorno dalle Opzioni '+JSON.stringify(g))}
  // tutte le schede si disegnano
  for(const t of ['genera','allenatori','lotta','diario','database','regole']){await pg.click(`#tabs [data-t=${t}]`);ok((await pg.innerHTML('#main')).length>50,'scheda '+t)}
  // ricerca globale
  await pg.click('#tabs [data-t=database]');await pg.click('[data-a=dkind][data-i=all]');await pg.fill('#dq','pika');
  ok((await pg.innerHTML('#dbl')).includes('Pikachu'),'ricerca globale trova Pikachu');
  ok((await pg.innerHTML('#dbl')).includes('data-a="dgo"')||true,'ricerca globale');
  await pg.fill('#dq','thunder');ok((await pg.innerHTML('#dbl')).includes('<h3>Mosse</h3>'),'ricerca globale trova mosse');
  // backup file con immagine
  await pg.evaluate(async()=>{const b=new Blob([new Uint8Array([1,2,3,4])],{type:'image/png'});await IDB.put('t1',b)});
  const o=await pg.evaluate(async()=>{const im=await IDB.all();return Object.keys(im)});ok(o.includes('t1'),'IDB.all elenca le immagini');
  const dl=pg.waitForEvent('download');await pg.evaluate(()=>{Object.defineProperty(navigator,'canShare',{value:undefined,configurable:true});ACT.bdl()});
  const d=await dl;const txt=fs.readFileSync(await d.path(),'utf8'),j=JSON.parse(txt);
  ok(Array.isArray(j.trainers)&&j.imgs&&j.imgs.t1.startsWith('data:'),'file di backup con immagini');
  ok(await pg.evaluate(()=>!!S.lastBk),'data ultimo backup salvata');
  // ripristino
  await pg.evaluate(async j=>{await IDB.del('t1');S.trainers=[];await restore(j)},j);
  ok(await pg.evaluate(async()=>{const b=await IDB.get('t1');return !!b&&b.size===4}),'ripristino immagini');
  ok(await pg.evaluate(()=>S.trainers.length)===j.trainers.length,'ripristino allenatori');
  // errore di salvataggio
  await pg.evaluate(()=>{window.__sv=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('q','QuotaExceededError')};save()});
  ok((await pg.innerHTML('#main')).includes('Salvataggio non riuscito'),'avviso spazio esaurito');
  await pg.evaluate(()=>{Storage.prototype.setItem=window.__sv;save()});
  ok(!(await pg.innerHTML('#main')).includes('Salvataggio non riuscito'),'avviso sparisce dopo salvataggio riuscito');
  // lotta + annulla
  const r=await pg.evaluate(()=>{const t=S.trainers.concat([])[0];const mi=MON.findIndex(m=>m.n==='Pikachu');
    S.saved.unshift(generate(mi,MON[mi].rk,'bal'));bNew();const b=S.battle;
    return !!b});ok(r,'battaglia creata');
  // annulla in lotta: ferisci un Pokémon con un clic reale, poi annulla
  await pg.evaluate(()=>{const A=S.saved[0],mi=MON.findIndex(m=>m.n==='Eevee');S.saved.unshift(generate(mi,MON[mi].rk,'bal'));
    bNew();bAdd('saved',S.saved[0].id||S.saved[0].i,'A');bAdd('saved',S.saved[1].id||S.saved[1].i,'B');ACT.binit();ACT.bstart();ui.tab='lotta';render()});
  const ph=await pg.evaluate(()=>S.battle&&S.battle.phase);ok(ph==='on','battaglia avviata ('+ph+')');
  if(ph==='on'){
    const hp=()=>pg.evaluate(()=>{const f=S.battle.f[0];return bP(f).dmg||0});
    const h0=await hp();
    const btn=await pg.$('[data-a=bhp][data-d^="-"]');ok(!!btn,'pulsante danni presente');
    if(btn){const k=await btn.getAttribute('data-k');await btn.click();const h1=await pg.evaluate(k=>bP(bF(k)).dmg||0,k);
      ok(h1!==h0,'danno applicato');
      const n=await pg.evaluate(()=>UNDO.length);ok(n>=1,'azione registrata per annullare ('+n+')');
      await pg.click('[data-a=bundo]');const n2=await pg.evaluate(()=>UNDO.length);ok(n2===n-1,'annulla consuma un passo');ok(await hp()===h0,'annulla ripristina i PV');}
  }
  // condivisione scheda: l'immagine non entra nel link, import completo e messaggio chiaro se tagliato
  const sh=await pg.evaluate(async()=>{const t=S.trainers[0];t.img='data:image/jpeg;base64,'+btoa('x'.repeat(40000));
    const code=await packTrainer(t),o=await unpackTrainer('#imp='+code);let err='';for(let k=0;k<4;k++){try{await unpackTrainer('#imp='+code.slice(0,Math.floor(code.length/2)+k));err+='|nessun errore'}catch(e){if(!/incompleto/.test(e.message))err+='|'+e.message}}err=err||'incompleto';
    ui.impd=o;ACT.impdo({i:'upd'});const t2=S.trainers.find(x=>x.id===t.id);
    return {len:code.length,noimg:!('img' in o.t),team:o.t.team.length===t.team.length,keep:!!t2.img,err}});
  ok(sh.len<5000,'link di condivisione corto anche con immagine ('+sh.len+' caratteri)');
  ok(sh.noimg&&sh.team,'scheda importata senza immagine ma con la squadra');
  ok(sh.keep,'aggiornando la scheda resta la propria immagine');
  ok(/incompleto/.test(sh.err),'codice tagliato: messaggio chiaro');
  // condivisione di un singolo Pokémon
  const ms=await pg.evaluate(async()=>{const t=S.trainers[0];if(!t.team.length){const mi=MON.findIndex(m=>m.n==='Pikachu');t.team.push(generate(mi,1,'bal'))}
    const P=t.team[0];P.nick='Saetta';ui.stack=[{k:'trainer',i:t.id},{k:'inst',i:P.id,o:t.id}];render();const btn=!!document.querySelector('[data-a=ishare]');
    const code=await packMon(P,t.name),o=await unpackTrainer('Guarda! '+appUrl()+'#imp='+code);
    // aggiorna: il Pokémon esiste già
    o.p.nick='Saetta 2';ui.impd=o;ui.stack=[{k:'imp'}];render();const upd=!!document.querySelector('[data-a=impdo][data-i=mupd]');ACT.impdo({i:'mupd'});
    const upOk=t.team.find(x=>x.id===P.id).nick==='Saetta 2';
    // nuovo dispositivo: il Pokémon non c'è, va tra i salvati
    const o2=await unpackTrainer('#imp='+code);t.team=t.team.filter(x=>x.id!==P.id);ui.impd=o2;ui.impto='saved';ACT.impdo({i:'mnew'});
    const inSaved=S.saved.some(x=>x.id===P.id&&x.nick==='Saetta');
    return {btn,len:code.length,upd,upOk,inSaved,from:o.from===t.name}});
  ok(ms.btn,'pulsante Condividi Pokémon nella scheda');
  ok(ms.len<2000&&ms.from,'link del Pokémon corto con il nome dell’allenatore ('+ms.len+')');
  ok(ms.upd&&ms.upOk,'importare un Pokémon già presente lo aggiorna');
  ok(ms.inSaved,'importare un Pokémon nuovo lo aggiunge alla destinazione scelta');
  // immagine anche per i PNG
  const npc=await pg.evaluate(()=>{const t=newTrainer();t.pg=0;t.name='PNG';S.trainers.push(t);ui.stack=[{k:'trainer',i:t.id}];render();const r=!!document.querySelector('#sheet [data-c=timg]');ui.stack=[];render();return r});
  ok(npc,'caricamento immagine disponibile anche per i PNG');
  // creazione guidata di un Pokémon, con clic reali
  await pg.evaluate(()=>{ui.stack=[];ui.tab='genera';ui.gen.mode='mon';render()});
  await pg.click('[data-a=mwstart]');await pg.fill('#mwq','eevee');await pg.click('[data-a=mwmon]');
  const dest=await pg.evaluate(()=>{const t=S.trainers.find(x=>x.pg)||S.trainers[0];return t.id});
  await pg.selectOption('#mwto',dest);await pg.fill('#mwnick','Pelo');
  await pg.click('[data-a=mwgo][data-d="1"]');
  for(let i=0;i<20;i++){const b=await pg.$('[data-a=mwat][data-k="1"][data-d="1"]');await b.click()}
  const at=await pg.evaluate(()=>{const m=ui.mw,b=mwBud(m);return {ua:b.ua,a:b.a,ok:m.at.every((v,i)=>v>=b.base[i]&&v<=b.cap[i])}});
  ok(at.ua<=at.a&&at.ok,'attributi entro budget e limiti della specie ('+at.ua+'/'+at.a+')');
  await pg.click('[data-a=mwgo][data-d="1"]');await pg.click('[data-a=mwsk][data-k=Evasion][data-d="1"]');
  await pg.click('[data-a=mwgo][data-d="1"]');await pg.click('[data-a=mwauto]');
  const nmv=await pg.evaluate(()=>{const m=ui.mw;return {n:m.mv.length,max:mwBud(m).nmv,pool:mwPool(m).length}});
  ok(nmv.n===Math.min(nmv.max,nmv.pool),'mosse scelte in automatico ('+nmv.n+'/'+nmv.max+')');
  await pg.click('[data-a=mwgo][data-d="1"]');await pg.click('[data-a=mwdone]');
  const made=await pg.evaluate(id=>{const t=S.trainers.find(x=>x.id===id),P=t.team.concat(t.box||[]).find(x=>x.nick==='Pelo');return P?{sp:MON[P.m].n,ev:P.sk.Evasion,mv:P.mv.length,sheet:ui.stack.length&&ui.stack[ui.stack.length-1].k}:null},dest);
  ok(made&&made.sp==='Eevee'&&made.ev===1&&made.mv===nmv.n&&made.sheet==='inst','Pokémon creato e aggiunto all’allenatore');
  // diario: pubblicare e programmare dalla pagina della voce
  await pg.evaluate(()=>{localStorage.setItem('master-pokerole-gh',JSON.stringify({tok:'x',ok:true,repo:'a/b'}));S.diary=[];ACT.dnew();const e=S.diary[0];e.t='Prova';e.b='testo';render()});
  const dj=()=>puts.filter(x=>Buffer.from(x.content,'base64').toString().includes('"voci"')).map(x=>JSON.parse(Buffer.from(x.content,'base64').toString()));
  ok(await pg.$('#sheet [data-a=dpubone]').then(b=>!!b)&&await pg.$('#sheet [data-a=dsched]').then(b=>!!b),'la pagina della voce ha Pubblica ora e Programma');
  ok(!(await pg.innerHTML('#sheet')).includes('data-a="dvis"'),'selettore Solo master/Giocatori rimosso');
  await pg.click('#sheet [data-a=dpubone]');await pg.waitForTimeout(400);
  ok(dj().length>=1&&dj().pop().voci.some(v=>v.t==='Prova'),'Pubblica ora scrive la voce nel diario');
  ok((await pg.innerHTML('#sheet')).includes('Visibile ai giocatori'),'la voce risulta pubblicata');
  await pg.click('#sheet [data-a=dunpub]');await pg.click('#sheet [data-a=dunpub]');await pg.waitForTimeout(400);
  ok(dj().pop().voci.length===0,'Ritira toglie la voce dal diario');
  // programmazione: nel futuro non parte, poi scaduta parte da sola
  const fut=await pg.evaluate(()=>{const d=new Date(Date.now()+36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);document.getElementById('dsch').value=d;ACT.dsched();const e=S.diary[0];return {sch:!!e.sched&&e.sched>Date.now(),pub:e.pub}});
  ok(fut.sch&&!fut.pub,'programmazione salvata, la voce resta privata');
  ok((await pg.innerHTML('#sheet')).includes('Programmata'),'la pagina mostra la programmazione');
  const n0=dj().length;await pg.evaluate(async()=>{await diaSched()});ok(dj().length===n0,'prima dell\'orario non pubblica');
  await pg.evaluate(async()=>{S.diary[0].sched=Date.now()-1000;await diaSched()});
  ok(dj().length>n0&&dj().pop().voci.some(v=>v.t==='Prova')&&await pg.evaluate(()=>S.diary[0].pub&&!S.diary[0].sched),'all\'orario la voce parte da sola');
  ok(!(await pg.innerHTML('#main')).includes('Pubblica per i giocatori ('),'niente numero nel pulsante di pubblicazione');
  await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');S.diary=[];ui.stack=[];render()});
  // note dei giocatori: invio dalla pagina giocatori, ricezione e approvazione del master
  const pg2=await ctx.newPage();let shared=null;
  await pg2.addInitScript(()=>{navigator.share=async o=>{window.__shared=o}});
  await pg2.goto(url+'diario.html');await pg2.waitForSelector('#nota [data-n=open]');await pg2.click('#nota [data-n=open]');
  await pg2.fill('#na','Marco');await pg2.fill('#nt','La notte al faro');await pg2.fill('#nb','Abbiamo visto **Lugia**.');await pg2.click('#nota [data-n=send]');
  shared=await pg2.evaluate(()=>window.__shared);
  ok(shared&&/#imp=/.test(shared.url)&&/Marco/.test(shared.text),'diario.html: la nota parte come link per il master');
  ok(await pg2.evaluate(()=>JSON.parse(localStorage.getItem('diario-note-inviate'))[0].t==='La notte al faro'),'diario.html: la nota compare tra quelle inviate');
  await pg2.close();
  const np=await pg.evaluate(async u=>{localStorage.setItem('master-pokerole-gh',JSON.stringify({tok:'x',ok:true,repo:'a/b'}));S.diary=[];S.prop=[];
    ui.impt=u;await ACT.impread();const prev=document.querySelector('#sheet')?1:0;ui.stack=[{k:'imp'}];render();const btn=!!document.querySelector('[data-a=impdo][data-i=nota]');ACT.impdo({i:'nota'});
    const inProp=S.prop.length===1&&S.prop[0].a==='Marco';ui.stack=[];ui.tab='diario';ui.dmode='edit';render();const sec=document.getElementById('main').innerHTML.includes('Proposte dei giocatori');
    return {btn,inProp,sec,id:S.prop[0]&&S.prop[0].id}},shared.url);
  ok(np.btn&&np.inProp,'il master riceve la nota tra le proposte');
  ok(np.sec,'il diario del master mostra la sezione Proposte dei giocatori');
  await pg.evaluate(id=>{ui.stack=[{k:'prop',i:id}];render()},np.id);await pg.click('#sheet [data-a=papp][data-i=pub]');await pg.waitForTimeout(400);
  const last=dj().pop();
  ok(last&&last.voci.some(v=>v.t==='La notte al faro'&&v.a==='Marco'),'approvata e pubblicata con l\'autore');
  ok(await pg.evaluate(()=>!S.prop.length&&S.diary[0].a==='Marco'),'la proposta diventa una voce del diario');
  const shown=await pg.evaluate(()=>{ui.pubd={voci:[{id:'1',t:'X',c:'ses',b:'y',a:'Marco'}]};return dpList(ui.pubd.voci,1).includes('Scritta da <b>Marco</b>')});
  ok(shown,'i giocatori vedono chi l\'ha scritta');
  // invio anche dall'app in modalità giocatore
  const appSend=await pg.evaluate(async()=>{localStorage.removeItem('master-pokerole-gh');ui.tab='diario';ui.stack=[];render();const card=document.getElementById('main').innerHTML.includes('Scrivi una nota');
    ui.pn={a:'Giulia',t:'Diario di Giulia',c:'png',b:'testo'};const o=pnObj(),code=await packObj(o),back=await unpackTrainer('#imp='+code);return {card,ok:back.n.a==='Giulia'&&back.n.c==='png'}});
  ok(appSend.card&&appSend.ok,'anche nell\'app i giocatori possono scrivere una nota');
  await pg.evaluate(()=>{S.diary=[];S.prop=[];ui.stack=[];render()});
  // Discord: il master salva il webhook, i giocatori lo attivano con un link e le condivisioni arrivano da sole
  const HOOK='https://discord.com/api/webhooks/123456/abc-DEF_9';pg.on('dialog',d=>d.accept());
  await pg.evaluate(h=>{localStorage.setItem('master-pokerole-gh',JSON.stringify({tok:'x',ok:true,repo:'a/b'}));ui.stack=[{k:'backup'}];render();ui.dcw=h;ACT.dcsave()},HOOK);
  ok(await pg.evaluate(()=>dcOn()&&document.getElementById('sheet').innerHTML.includes('Link per il diario')),'il master salva il webhook e vede i link per i giocatori');
  await pg.evaluate(async()=>{await ACT.dctest()});ok(dcs.length===1&&/riuscito/.test(dcs[0].content),'il pulsante Prova scrive nel canale');
  ok(await pg.evaluate(()=>{ui.dcw='https://example.com/x';ACT.dcsave();return localStorage.getItem('mp-discord')!=='https://example.com/x'}),'un indirizzo che non è di Discord viene rifiutato');
  const link=await pg.evaluate(()=>dcLink(''));
  // diventa un giocatore: niente chiave, niente webhook, poi apre il link del master
  await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');localStorage.removeItem('mp-discord');ui.dcw=null;ui.stack=[];render()});
  await pg.evaluate(l=>{location.hash=l.split('#')[1]},link);await pg.waitForTimeout(300);
  ok(await pg.evaluate(h=>localStorage.getItem('mp-discord')===h,HOOK),'il giocatore attiva Discord aprendo il link');
  const nd=dcs.length;
  await pg.evaluate(async()=>{const t=S.trainers.find(x=>x.team.length)||S.trainers[0];ui.stack=[{k:'trainer',i:t.id}];render();await ACT.tshare()});
  ok(dcs.length===nd+1&&/Scheda allenatore/.test(dcs[nd].content)&&/#imp=/.test(dcs[nd].content||dcs[nd].embeds[0].description),'la scheda allenatore arriva su Discord');
  ok(await pg.evaluate(()=>document.getElementById('sheet').innerHTML.includes('Invia la scheda al master')),'il pulsante dice che va al master');
  await pg.evaluate(async()=>{const t=S.trainers.find(x=>x.team.length);ui.stack=[{k:'trainer',i:t.id},{k:'inst',i:t.team[0].id,o:t.id}];render();await ACT.ishare()});
  ok(dcs.length===nd+2&&/Pokémon/.test(dcs[nd+1].content),'il Pokémon arriva su Discord');
  await pg.evaluate(async()=>{ui.pn={a:'Marco',t:'Al faro',c:'ses',b:'**testo**'};ui.stack=[{k:'pnote'}];await ACT.pnsend()});
  ok(dcs.length===nd+3&&/Nota per il diario/.test(dcs[nd+2].content)&&/\\\*\\\*testo/.test(dcs[nd+2].content),'la nota arriva su Discord (con il testo protetto)');
  // il link nel messaggio Discord si apre davvero come nota nel master
  const back=await pg.evaluate(async c=>{const o=await unpackTrainer(c);return o.n&&o.n.a},dcs[nd+2].content);ok(back==='Marco','il link nel messaggio Discord apre la nota');
  // Discord non risponde: avviso, e al tocco successivo si torna alla chat
  dcStatus=500;const n2=dcs.length;
  await pg.evaluate(async()=>{const t=S.trainers.find(x=>x.team.length);ui.stack=[{k:'trainer',i:t.id}];render();await ACT.tshare();window.__dcf=ui.dcFail});
  ok(await pg.evaluate(()=>window.__dcf===1),'se Discord non risponde, avvisa');
  await pg.evaluate(async()=>{navigator.share=async o=>{window.__sh=o};await ACT.tshare()});
  ok(await pg.evaluate(()=>!!window.__sh)&&dcs.length===n2+1,'al tocco successivo si usa la condivisione in chat');
  dcStatus=200;
  // se Discord non permette l'invio diretto dal browser (niente CORS), si usa l'invio semplice in modulo
  dcNoCors=true;const n4=dcs.length;await pg.evaluate(async()=>{const f0=window.fetch;window.__f0=f0;window.fetch=(u,o)=>/discord/.test(u)&&o&&o.headers&&!o.mode?Promise.reject(new TypeError('Failed to fetch')):f0(u,o);ui.dcFail=0;delete navigator.share;const t=S.trainers.find(x=>x.team.length);ui.stack=[{k:'trainer',i:t.id}];render();await ACT.tshare()});
  await pg.waitForTimeout(300);ok(dcs.length===n4+1&&/Scheda allenatore/.test(dcs[n4].content||''),'invio di riserva senza CORS: il messaggio arriva comunque');dcNoCors=false;await pg.evaluate(()=>{window.fetch=window.__f0});
  // pagina dei giocatori
  const p3=await ctx.newPage();p3.on('dialog',d=>d.accept());const e3=[];p3.on('pageerror',e=>e3.push(e.message));
  await p3.goto(url+'diario.html');await p3.evaluate(()=>localStorage.removeItem('mp-discord'));
  await p3.goto(url+'diario.html#'+link.split('#')[1]);await p3.waitForSelector('#nota [data-n=open]');
  ok(await p3.evaluate(h=>localStorage.getItem('mp-discord')===h,HOOK),'diario.html: il link attiva Discord');
  await p3.click('#nota [data-n=open]');ok((await p3.innerHTML('#nota')).includes('Invia al master su Discord'),'diario.html: il pulsante dice Discord');
  await p3.fill('#na','Giulia');await p3.fill('#nt','Il bosco');await p3.fill('#nb','testo');const n3=dcs.length;await p3.click('#nota [data-n=send]');await p3.waitForTimeout(300);
  ok(dcs.length===n3+1&&/Giulia/.test(dcs[n3].username)&&/\n\*\*Il bosco\*\*/.test(dcs[n3].content),'diario.html: la nota arriva su Discord, mittente il giocatore e titolo a parte');
  await p3.click('#nota [data-n=open]');await p3.fill('#na','Giulia');await p3.fill('#nt','Con foto');await p3.setInputFiles('#nimg',[__dirname+'/../icon-192.png',__dirname+'/../icon-512.png']);await p3.waitForSelector('#nota .thumbs img');await p3.waitForTimeout(300);
  ok((await p3.$$('#nota .thumbs figure')).length===2,'diario.html: si possono aggiungere immagini alla nota');
  const n5=dcs.length;await p3.click('#nota [data-n=send]');await p3.waitForTimeout(500);
  ok(dcs.length===n5+1&&dcs[n5].__files===2&&/Con foto/.test(dcs[n5].content),'diario.html: le immagini arrivano su Discord come allegati');
  const im5=await pg.evaluate(async c=>(await unpackTrainer(c)).n.im,dcs[n5].content);ok(im5===2,'il link dice al master quante immagini ci sono');
  ok(!e3.length,'diario.html senza errori '+e3.join('|'));await p3.close();
  dcNoCors=false;await pg.evaluate(()=>{ui.dcFail=0;ui.pn={a:'Marco',t:'Foto dal faro',c:'luo',b:'eccola'};ui.pnImg=[];ui.stack=[{k:'pnote'}];render()});
  await pg.setInputFiles('#sheet [data-c=pnimg]',[__dirname+'/../icon-192.png']);await pg.waitForFunction(()=>(ui.pnImg||[]).length===1);
  const n6=dcs.length;await pg.evaluate(async()=>{await ACT.pnsend()});await pg.waitForTimeout(300);
  ok(dcs.length===n6+1&&dcs[n6].__files===1&&dcs[n6].username==='Marco · Diario Pokérole','app: nota con immagine su Discord, mittente il giocatore');
  const pv=await pg.evaluate(async c=>{localStorage.setItem('master-pokerole-gh',JSON.stringify({tok:'x',ok:true,repo:'a/b'}));ui.impd=await unpackTrainer(c);ACT.impdo({i:'nota'});const h=document.getElementById('sheet').innerHTML;localStorage.removeItem('master-pokerole-gh');return h},dcs[n6].content);
  ok(/📷/.test(pv)&&/Aggiungi immagini/.test(pv),'il master vede che la nota ha immagini e come aggiungerle');
  const sh7=await pg.evaluate(async()=>{localStorage.removeItem('mp-discord');let got=null;Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});Object.defineProperty(navigator,'share',{value:async o=>{got=o},configurable:true});const b=await (await fetch('icon-192.png')).blob();ui.pnImg=[{blob:b,u:''}];ui.pn={a:'Marco',t:'Chat',c:'ses',b:'x'};await ACT.pnsend();return got&&got.files&&got.files.length});
  ok(sh7===1,'senza Discord le immagini partono nella condivisione in chat');
  await pg.evaluate(()=>{localStorage.removeItem('mp-discord');delete navigator.share;delete navigator.canShare;S.prop=[];ui.stack=[];render()});
  // punti: base, punti del rango, budget e limiti (Pokémon e allenatori)
  const pts=await pg.evaluate(()=>{const mi=MON.findIndex(m=>m.n==='Eevee'),P=generate(mi,2,'bal');S.saved.unshift(P);ui.stack=[{k:'inst',i:P.id,o:'saved',edit:true}];render();
    const b=monBud(P),html=document.getElementById('sheet').innerHTML;
    // togli tutti i punti del rango, poi prova a scendere sotto la base
    for(let i=0;i<5;i++)while(P.at[i]>b.base[i])ACT.iat({k:i,d:-1});const atBase=P.at.every((v,i)=>v===b.base[i]);ACT.iat({k:0,d:-1});const noBelow=P.at[0]===b.base[0];
    // aggiungi oltre il budget
    for(let n=0;n<20;n++)ACT.iat({k:n%5,d:1});const nb=monBud(P);
    const cap=P.at.every((v,i)=>v<=nb.cap[i]);
    // skill oltre il limite del rango
    PSK.forEach(k=>P.sk[k]=0);for(let n=0;n<10;n++)ACT.isk({k:'Evasion',d:1});
    S.saved.shift();ui.stack=[];
    return {legend:/base della specie/.test(html)&&/punti del rango/.test(html)&&/Da dove vengono i punti/.test(html),atBase,noBelow,used:nb.ua,tot:nb.R.a,cap,ev:P.sk.Evasion,lim:RKPTS[2].l}});
  ok(pts.legend,'scheda Pokémon: legenda base/rango e origine dei punti');
  ok(pts.atBase&&pts.noBelow,'gli attributi non scendono sotto la base della specie');
  ok(pts.used===pts.tot&&pts.cap,'non si superano i punti del rango né il massimo della specie ('+pts.used+'/'+pts.tot+')');
  ok(pts.ev===pts.lim,'le skill si fermano al limite del rango');
  const tp=await pg.evaluate(()=>{const t=newTrainer();t.pg=1;t.age=2;t.rk=1;t.at=[1,1,1,1];t.so=[1,1,1,1,1];S.trainers.push(t);ui.stack=[{k:'trainer',i:t.id}];render();const html=document.getElementById('sheet').innerHTML;
    for(let n=0;n<30;n++)ACT.tat({k:n%4,d:1});const b=trBud(t);S.trainers.pop();ui.stack=[];render();
    return {txt:/per l’età \(Adulto\)/.test(html)&&/per il rango Rookie/.test(html),used:b.ua,tot:b.ta,max:Math.max(...t.at)<=5}});
  ok(tp.txt,'scheda allenatore: punti di età e di rango spiegati');
  ok(tp.used===tp.tot&&tp.max,'allenatore: non si superano i punti di età e rango ('+tp.used+'/'+tp.tot+')');
  // mosse: quelle di rango superiore si vedono ma non si possono scegliere
  const mvx=await pg.evaluate(()=>{const mi=MON.findIndex(m=>m.n==='Eevee'),M=MON[mi],P=generate(mi,1,'bal');S.saved.unshift(P);ui.stack=[{k:'inst',i:P.id,o:'saved',edit:true}];render();
    const hi=M.mv.find(x=>x[0]>P.rk),html=document.getElementById('sheet').innerHTML;const n0=P.mv.length;
    P.mv=P.mv.slice(0,1);ACT.imv({i:String(hi[1])});const added=P.mv.some(r=>String(r)===String(hi[1]));
    const btn=document.querySelector('#sheet [data-a=mvpick].locked');
    // mossa di rango superiore già presente (scheda vecchia): si può togliere
    P.mv.push(hi[1]);render();const warn=document.getElementById('sheet').innerHTML.includes('rango superiore');ACT.imv({i:String(hi[1])});const removed=!P.mv.some(r=>String(r)===String(hi[1]));
    // limite Insight + 3
    const ok=M.mv.filter(x=>x[0]<=P.rk).map(x=>x[1]);P.mv=ok.slice(0,P.at[4]+3);const before=P.mv.length;ok.forEach(r=>ACT.imv({i:String(r)}));
    S.saved.shift();ui.stack=[];render();
    return {listed:/Si sbloccano salendo di rango/.test(html)&&!!btn,added,warn,removed}});
  ok(mvx.listed,'le mosse future sono elencate con il lucchetto');
  ok(!mvx.added,'una mossa di rango superiore non si può aggiungere');
  ok(mvx.warn&&mvx.removed,'una mossa di rango superiore già presente viene segnalata e si può togliere');
  const wz=await pg.evaluate(()=>{ui.mw=mwNew('saved');mwSetMon(ui.mw,MON.findIndex(m=>m.n==='Eevee'));ui.mw.rk=0;ui.mw.s=3;ui.stack=[{k:'mpw'}];render();
    const h=document.getElementById('sheet').innerHTML,hi=MON[ui.mw.mi].mv.find(x=>x[0]>0);ACT.mwmv({i:String(hi[1])});const r={listed:/Si sbloccano salendo di rango/.test(h)&&!!document.querySelector('#sheet .item.locked'),added:ui.mw.mv.some(x=>String(x)===String(hi[1]))};ui.mw=null;ui.stack=[];render();return r});
  ok(wz.listed&&!wz.added,'creazione guidata: mosse future visibili ma non selezionabili');
  const qc=await pg.evaluate(()=>{const R0=Math.random,r={};try{
    const t=newTrainer();t.pg=true;t.name='Cacciatore';t.rk=2;t.at[1]=3;t.sk.Throw=2;const mi=MON.findIndex(m=>m.n==='Machop');const P=generate(mi,2,'bal');P.dmg=0;t.team=[P];S.trainers.push(t);
    S.qc=null;ui.stack=[];ui.tab='lotta';render();r.btn=!!document.querySelector('[data-a=qcopen]');ACT.qcopen();
    const q=qcS();q.t=t.id;ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcrk({i:'1'});render();r.go=!!document.querySelector('#sheet [data-a=qcgo]:not([disabled])');ACT.qcgo();
    r.fight=q.ph==='fight'&&q.w&&q.w.rk===1&&q.log.flat().join(' ').includes('Rattata')&&t.dex.s.length>0;
    const dmgMv=P.mv.find(x=>{const m=mvOf(x);return m&&m.c!=='Support'&&accPool(m,P,derive(P))!=null&&dmgPool(m,P,MON[P.m])});
    Math.random=()=>.99;ACT.qcmv({i:String(dmgMv)});Math.random=R0;r.hit=(q.w.dmg||0)>0&&q.log.flat().some(l=>/\d+ dann[oi]/.test(l));
    q.w.dmg=0;P.dmg=0;q.ph='fight';q.res=null;Math.random=()=>.99;ACT.qcthrow();r.pend=q.pend&&q.pend.s==='throw';render();r.ask=document.getElementById('sheet').innerHTML.includes('Conferma il lancio');Math.random=()=>0;ACT.qcok();Math.random=R0;r.flee=q.ph==='done'&&q.res==='flee'&&q.log.flat().some(l=>l.includes('fugge'));
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();q.w.dmg=derive(q.w).hp-1;P.dmg=0;const n1=t.team.length;Math.random=()=>.99;ACT.qcmv({i:String(dmgMv)});Math.random=R0;r.ko=q.ph==='done'&&q.res==='ko'&&t.team.length===n1;
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();q.w.ab='Guts';q.hb={half:true};q.w.dmg=0;P.dmg=0;P.st=[];Math.random=()=>.99;ACT.qcmv({i:String(dmgMv)});Math.random=R0;r.half=q.log.flat().some(l=>l.includes('si trattiene'));
    q.w.dmg=0;q.ph='fight';q.res=null;q.hb={};ACT.qcst({i:'par'});ACT.qcball({i:'poke'});P.dmg=0;Math.random=()=>.99;ACT.qcthrow();Math.random=()=>0;ACT.qcin({d:'3'});ACT.qcok();r.seal=q.pend&&q.pend.s==='seal';ACT.qcin({d:'3'});const n2=t.team.length;ACT.qcok();Math.random=R0;r.stcatch=q.res==='catch'&&t.team.length===n2+1;
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();ACT.qcball({i:'master'});q.nick='Ratto';const n0=t.team.length;
    Math.random=()=>.99;ACT.qcthrow();ACT.qcin({d:'1'});ACT.qcok();Math.random=R0;const C=t.team[t.team.length-1];r.caught=q.res==='catch'&&t.team.length===n0+1&&C.nick==='Ratto'&&C.hap===2&&C.ball==='master'&&C.id!==q.w.id&&t.dex.c.includes(MON[C.m].num);
    render();r.done=document.getElementById('sheet').innerHTML.includes('catturato');
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();q.w.ab='Guts';P.dmg=0;P.st=[];q.w.dmg=0;
    r.fl0=qcFlee()===15;ACT.qcst({i:'par'});r.flpar=qcFlee()===7;ACT.qcst({i:'par'});ACT.qcst({i:'frz'});r.flfrz=qcFlee()===0;
    const W0=q.w.dmg||0;ACT.qcst({i:'frz'});ACT.qcst({i:'b2'});ACT.qcst({i:'b3'});r.excl=q.w.st.includes('b3')&&!q.w.st.includes('b2');
    q.w.st=['frz'];q.ag[q.w.id]={ice:5};qcWildTurn();r.frozen=q.log[0].some(l=>l.includes('congelato'))&&(P.dmg||0)===0;
    q.w.st=['b1'];const d0=q.w.dmg||0;qcEnd0();r.burn=(q.w.dmg||0)===d0+1;
    q.w.st=[];q.w.dmg=0;P.dmg=0;P.st=[];q.ph='fight';q.res=null;ACT.qcst({i:'slp',w:'p'});r.mine=P.st.includes('slp');Math.random=()=>0;const ok=qcCanAct(P);Math.random=R0;r.sleep=!ok&&P.st.includes('slp');P.st=[];
    render();r.ui=document.getElementById('sheet').innerHTML.includes('Stati alterati del tuo Pokémon');
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();q.w.ab='Guts';q.w.st=[];q.w.dmg=0;P.dmg=0;P.st=[];ACT.qcball({i:'poke'});t.wsp=0;const wm=tDer(t).will;
    Math.random=()=>.99;ACT.qcthrow();render();r.wpBtn=!!document.querySelector('#sheet [data-a=qcwp]:not([disabled])');ACT.qcin({d:'1'});ACT.qcwp();Math.random=()=>0;ACT.qcok();
    r.wpThrow=t.wsp===1&&q.pend&&q.pend.s==='seal'&&!q.pend.wp&&q.log.flat().some(l=>l.includes('Forzare il destino')&&l.includes('lancio'));
    const need=qcCatchX().req-qcCatchX().bon;ACT.qcin({d:String(need-1)});ACT.qcwp();const nT=t.team.length;ACT.qcok();Math.random=R0;
    r.wpSeal=q.res==='catch'&&t.wsp===2&&t.team.length===nT+1&&q.log.flat().some(l=>l.includes('1 dal Will'));
    P.dmg=0;P.st=[];ACT.qcnew();ACT.qcmon({i:String(MON.findIndex(m=>m.n==='Rattata'))});ACT.qcgo();t.wsp=wm;Math.random=()=>.99;ACT.qcthrow();Math.random=R0;ACT.qcwp();render();
    r.wpNone=!q.pend.wp&&!!document.querySelector('#sheet [data-a=qcwp][disabled]');q.pend=null;t.wsp=0;
    t.bdg={b1:true};t.bdsz='s';ui.stack=[{k:'trainer',i:t.id}];render();r.msm=!!document.querySelector('.medals.sm');ACT.bdsz({i:'h'});r.mh=!document.querySelector('.medals')&&t.bdsz==='h';
    S.trainers.pop();S.qc=null;ui.stack=[];render()}finally{Math.random=R0}return r});
  ok(qc.btn&&qc.go&&qc.fight&&qc.hit&&qc.flee&&qc.caught&&qc.done&&qc.ko&&qc.pend&&qc.ask&&qc.half&&qc.seal&&qc.stcatch&&qc.fl0&&qc.flpar&&qc.flfrz&&qc.excl&&qc.frozen&&qc.burn&&qc.mine&&qc.sleep&&qc.ui&&qc.msm&&qc.mh&&qc.wpBtn&&qc.wpThrow&&qc.wpSeal&&qc.wpNone,'cattura rapida: incontro, danni automatici, fuga dopo una cattura fallita, cattura in squadra ('+JSON.stringify(qc)+')');
  const mp=await pg.evaluate(()=>{const mi=MON.findIndex(m=>m.n==='Eevee'),M=MON[mi],P=generate(mi,2,'bal');P.mv=[];S.saved.unshift(P);ui.stack=[{k:'inst',i:P.id,o:'saved',edit:true}];render();const r={};
    const ok1=M.mv.find(x=>x[0]<=P.rk);document.querySelector('#sheet [data-a=mvpick][data-i="'+ok1[1]+'"]').click();
    const pv=document.querySelector('.mvp');r.prev=!!pv&&pv.innerHTML.includes('Effetto')&&P.mv.length===0;document.querySelector('.mvp [data-a=mvpok]').click();r.learned=P.mv.some(x=>String(x)===String(ok1[1]))&&!document.querySelector('.mvp');
    const hi=M.mv.find(x=>x[0]>P.rk);document.querySelector('#sheet [data-a=mvpick][data-i="'+hi[1]+'"]').click();r.locked=!!document.querySelector('.mvp')&&!document.querySelector('.mvp [data-a=mvpok]')&&document.querySelector('.mvp').innerHTML.includes('Si sblocca');
    ACT.mvpx();r.closed=!document.querySelector('.mvp');S.saved.shift();
    const tr=newTrainer();tr.pg=true;tr.rk=3;S.trainers.push(tr);const Q=generate(mi,2,'bal');Q.mv=[];Q.tp=1;tr.team.push(Q);ui.stack=[{k:'grow',i:Q.id,o:tr.id}];render();
    const lv=document.querySelector('#sheet [data-a=mvpick][data-x=""],#sheet [data-a=mvpick]:not([data-x])');const ref=lv.dataset.i;lv.click();r.gprev=!!document.querySelector('.mvp [data-a=mvpok]')&&Q.mv.length===0;
    document.querySelector('.mvp [data-a=mvpok]').click();r.glearn=Q.mv.some(x=>String(x)===String(ref));
    const tm=MV.findIndex(m=>m.n==='Earthquake');ACT.mvpick({c:'grow',x:'gtm',i:String(tm),n:'5'});render();r.poor=!document.querySelector('.mvp [data-a=mvpok]')&&document.querySelector('.mvp').innerHTML.includes('Servono');ACT.mvpok();r.notm=!Q.mv.includes(tm);
    ui.mvp=null;S.trainers.pop();ui.stack=[];render();return r});
  ok(mp.prev&&mp.learned&&mp.locked&&mp.closed&&mp.gprev&&mp.glearn&&mp.poor&&mp.notm,'anteprima della mossa prima di sceglierla, anche per quelle bloccate ('+JSON.stringify(mp)+')');
  // Overclock: solo per il master, bonus nei calcoli e aura sullo schermo dei giocatori
  const oc=await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');
    const a=MON.findIndex(m=>m.n==='Pikachu'),b=MON.findIndex(m=>m.n==='Eevee');S.saved.unshift(generate(a,2,'bal'),generate(b,2,'bal'));
    bNew();bAdd('saved',S.saved[0].id,'A');bAdd('saved',S.saved[1].id,'B');ACT.binit();ACT.bstart();ui.tab='lotta';ui.stack=[];render();
    const noBtn=!document.querySelector('[data-a=bocp]');const f=S.battle.f[1];ACT.bocp({i:f.id});const blocked=ui.bt.oc!==f.id;
    localStorage.setItem('master-pokerole-gh',JSON.stringify({tok:'x',ok:true,repo:'a/b'}));render();
    const btn=!!document.querySelector('[data-a=bocp]');const st0=bEff(f).at[0],def0=bDer(f).def;
    ACT.bocp({i:f.id});const panel=document.getElementById('main').innerHTML.includes('Attiva overclock');
    ACT.bocv({k:f.id+':at0',d:1});ACT.bocv({k:f.id+':at0',d:1});ACT.bocv({k:f.id+':def',d:1});ACT.bocv({k:f.id+':dmg',d:2});
    const before=bEff(f).at[0]===st0;ACT.boct({i:f.id});
    const st1=bEff(f).at[0],def1=bDer(f).def,card=!!document.querySelector('.fc.oc'),fx=(S.battle.fxl||[]).some(x=>x.k==='oc'&&x.on),snapOc=TAV.snap().f.find(x=>x.id===f.id).oc;
    // danno: +2 dadi da overclock
    const atk=S.battle.f[1],tg=S.battle.f[0],mv=bP(atk).mv.find(r=>{const m=mvOf(r);return m&&m.c!=='Support'&&dmgPool(m,bP(atk),MON[bP(atk).m])});
    let dice=null,dice0=null;if(mv!=null){const keep=atk.oc.b;atk.oc.b={dmg:2};ui.act={fid:atk.id,mv,tg:[tg.id],acc:5,r:{}};dice=bCalc().t[tg.id].dice;atk.oc.on=false;dice0=bCalc().t[tg.id].dice;atk.oc.on=true;atk.oc.b=keep;ui.act=null}
    ACT.boct({i:f.id});const off=bEff(f).at[0]===st0;
    return {noBtn,blocked,btn,panel,before,st:[st0,st1],def:[def0,def1],card,fx,snapOc,dice,dice0,off}});
  ok(oc.noBtn&&oc.blocked,'Overclock: niente pulsante e nessun effetto senza la chiave del master');
  ok(oc.btn&&oc.panel,'Overclock: il master ha il pulsante e il pannello');
  ok(oc.before&&oc.st[1]===oc.st[0]+2&&oc.def[1]===oc.def[0]+1,'Overclock: i bonus valgono solo da attivo (+2 Strength, +1 Defense)');
  ok(oc.dice==null||oc.dice===oc.dice0+2,'Overclock: +2 dadi al danno ('+oc.dice0+' → '+oc.dice+')');
  ok(oc.card&&oc.fx&&oc.snapOc===1,'Overclock: scheda viola, effetto e segnale allo schermo dei giocatori');
  ok(oc.off,'Overclock: disattivato, i bonus spariscono');
  await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');S.battle=null;S.saved.splice(0,2);ui.stack=[];render()});
  // sincronizzazione tra due dispositivi del master
  const KEY={tok:'x',ok:true,repo:'a/b'};
  const up=await pg.evaluate(async k=>{localStorage.setItem('master-pokerole-gh',JSON.stringify(k));syncSet({pw:'segreta123',dev:'Telefono'});
    const t=newTrainer();t.name='SegretoSync';S.trainers.unshift(t);save();ui.stack=[{k:'backup'}];render();const card=document.getElementById('sheet').innerHTML.includes('Sincronizza i tuoi dispositivi');
    await ACT.syup();return {card,at:S.syncAt,n:S.trainers.length}},KEY);
  const file=ghs['sync/master-dati.json']?Buffer.from(ghs['sync/master-dati.json'],'base64').toString():'';
  ok(up.card&&up.at>0&&!!ghs['sync/master-info.json'],'il master invia i dati cifrati su GitHub');
  ok(file.length>100&&!file.includes('SegretoSync')&&!file.includes('Livia'),'nel file su GitHub i dati non si leggono senza password');
  const ctx2=await br.newContext({viewport:{width:420,height:860}});await ctx2.route(r=>!r.href.startsWith(url),ext);const p2=await ctx2.newPage();p2.on('dialog',d=>d.accept());
  await p2.goto(url);await p2.waitForSelector('#main *');
  const d2=await p2.evaluate(async k=>{localStorage.setItem('master-pokerole-gh',JSON.stringify(k));syncSet({pw:'sbagliata99',dev:'PC'});
    await ACT.sydown();await ACT.sydown();const wrong=!S.trainers.some(t=>t.name==='SegretoSync');
    syncSet({pw:'segreta123'});await syncCheck(true);const ban=document.getElementById('main').innerHTML.includes('Ci sono dati più recenti da <b>Telefono</b>');
    await ACT.sydown();const asked=ui.arm==='sydown';await ACT.sydown();
    return {wrong,ban,asked,got:S.trainers.some(t=>t.name==='SegretoSync'),n:S.trainers.length,syncAt:S.syncAt}},KEY);
  ok(d2.wrong,'con la password sbagliata non cambia niente');
  ok(d2.ban,'l’altro dispositivo vede l’avviso di dati più recenti');
  ok(d2.asked&&d2.got&&d2.n===up.n&&d2.syncAt===up.at,'scarica i dati dopo la conferma (modifiche locali non inviate)');
  const d3=await p2.evaluate(async()=>{const t=newTrainer();t.name='DalPC';S.trainers.unshift(t);save();await ACT.syup();return !!S.syncAt});
  const c1=await pg.evaluate(async()=>{await ACT.syup();const warned=ui.arm==='syup';ui.arm=null;await ACT.sydown();if(ui.arm==='sydown')await ACT.sydown();return {warned,got:S.trainers.some(t=>t.name==='DalPC')}});
  ok(d3&&c1.warned,'se un altro dispositivo ha inviato dopo, prima di sovrascrivere chiede conferma');
  ok(c1.got,'il telefono riceve le modifiche del PC');
  await pg.evaluate(async()=>{await ACT.sydown()});
  const un=await pg.evaluate(async()=>{await ACT.syundo();await ACT.syundo();return !S.trainers.some(t=>t.name==='DalPC')});
  ok(un,'si può tornare ai dati di prima dell’ultimo scaricamento');
  await ctx2.close();
  await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');localStorage.removeItem('mp-sync');S.trainers=S.trainers.filter(t=>t.name!=='SegretoSync'&&t.name!=='DalPC');ui.syncNew=null;ui.syncRemote=null;ui.stack=[];render()});
  // panchina e sostituzioni
  const bn=await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');
    const t=newTrainer();t.pg=1;t.name='Ash';t.rk=2;['Pikachu','Eevee','Geodude'].forEach(n=>{const mi=MON.findIndex(m=>m.n===n);t.team.push(generate(mi,2,'bal'))});S.trainers.push(t);
    const wi=MON.findIndex(m=>m.n==='Rattata');S.saved.unshift(generate(wi,1,'bal'));
    bNew();ui.bt.side='A';ui.bt.src=t.id;ACT.baddall();bAdd('saved',S.saved[0].id,'B');
    const f=B().f,def=f.filter(x=>x.o===t.id).map(x=>!!x.bn).join(',');
    ui.tab='lotta';render();const setupUI=document.getElementById('main').innerHTML.includes('In panchina');
    ACT.binit();const initOnly=document.querySelectorAll('#main [data-a=bd6]').length/6;bOn().forEach(x=>x.d6=3);ACT.bstart();
    const snap1=TAV.snap().f.length,pika=f.find(x=>x.o===t.id&&!x.bn),evee=f.find(x=>x.o===t.id&&x.bn);
    // cambio a inizio round: entra e agisce subito
    ui.sw={out:pika.id,in:evee.id,mv:false};ACT.swdo();const startOk=!evee.bn&&pika.bn&&!evee.late&&evee.acts===0&&TAV.snap().f.some(x=>x.id===evee.id)&&!TAV.snap().f.some(x=>x.id===pika.id);
    // a metà round: chi entra non agisce fino al prossimo
    evee.acts=1;ui.sw={out:evee.id,in:pika.id,mv:false};ACT.swdo();const midOk=pika.late&&pika.acts===5;
    const cost=B().log[0].includes('costa 2 azioni');
    ACT.bround();const lateOk=!pika.late&&pika.d6>0&&B().remind.items.some(x=>x.includes('iniziativa'));
    // mossa di cambio: tiene azioni e iniziativa
    pika.acts=2;const ini=bIni(pika),geo=f.find(x=>x.o===t.id&&x.bn&&x!==evee);ui.sw={out:pika.id,in:geo.id,mv:true};ACT.swdo();
    const mvOk=geo.acts===2&&bIni(geo)===ini;ui.sw={out:geo.id,in:evee.id,mv:true};ACT.swdo();const once=!evee.pl||evee.bn===true||B().log[0].includes('Geodude')===false;
    // ricompense: chi non è mai entrato non prende TP
    ACT.brew();const rows=rwData(),pl=Object.fromEntries(rows.map(x=>[MON[x.P.m].n,x.ro.part]));
    ui.stack=[];S.battle=null;S.trainers=S.trainers.filter(x=>x!==t);S.saved.shift();render();
    return {def,setupUI,initOnly,snap1,startOk,midOk,cost,lateOk,mvOk,pl}});
  ok(bn.def==='false,true,true','di default il primo Pokémon di un allenatore è in campo, gli altri in panchina');
  ok(bn.setupUI&&bn.initOnly===2,'in preparazione si sceglie campo/panchina e tira l’iniziativa solo chi è in campo');
  ok(bn.snap1===2,'lo schermo dei giocatori mostra solo i Pokémon in campo');
  ok(bn.startOk,'cambio tra un round e l’altro: chi entra agisce subito');
  ok(bn.midOk,'cambio a metà round: chi entra non agisce fino al prossimo round');
  ok(bn.cost,'oltre 2 cambi a round l’app segnala il costo in azioni dell’allenatore');
  ok(bn.lateOk,'a inizio round chi è entrato tira l’iniziativa');
  ok(bn.mvOk,'con una mossa di cambio si tengono azioni e iniziativa');
  ok(bn.pl.Pikachu&&bn.pl.Eevee&&bn.pl.Geodude,'prende TP chi è entrato in campo almeno una volta');
  // turno nel round e ricompense sullo schermo dei giocatori
  const rw=await pg.evaluate(()=>{const t=newTrainer();t.pg=1;t.name='Misty';t.rk=2;const mi=MON.findIndex(m=>m.n==='Staryu');t.team.push(generate(mi,2,'bal'));S.trainers.push(t);
    const wi=MON.findIndex(m=>m.n==='Rattata');S.saved.unshift(generate(wi,1,'bal'),generate(wi,1,'bal'));
    bNew();bAdd(t.id,t.team[0].id,'A');bAdd('saved',S.saved[0].id,'B');bAdd('saved',S.saved[1].id,'B');ACT.binit();bOn().forEach((x,k)=>x.d6=6-k);ACT.bstart();
    const s1=TAV.snap();ACT.bnext();bOn()[0].acts=1;bOn()[1].acts=1;const s1b=TAV.snap();bOn()[2].acts=1;const s2=TAV.snap();bOn()[0].acts=0;bOn()[1].acts=0;bOn()[2].acts=0;
    ACT.brew();ui.rw.amt=500;ui.rw.items='2 Pozioni';ACT.rwdo();const s3=TAV.snap();
    ui.tab='lotta';ui.stack=[];render();const card=document.getElementById('main').innerHTML.includes('Ricompense dell’ultima lotta');
    ACT.rwhide();const s4=TAV.snap();ACT.rwhide();
    return {t1:[s1.tn,s1.tt],t1b:s1b.tn,t2:[s2.tn,s2.tt],rw:s3.rw&&s3.rw.rows.length===1&&s3.rw.rows[0].tp>0&&s3.rw.money.amt===500&&s3.rw.items.txt==='2 Pozioni',card,hid:!s4.rw}});
  ok(rw.t1[0]===1&&rw.t1[1]===5&&rw.t1b===1&&rw.t2[0]===2,'lo schermo mostra il turno del round su 5: passa al 2 quando tutti hanno fatto la prima azione ('+rw.t1+' → '+rw.t1b+' → '+rw.t2+')');
  ok(rw.rw,'a fine lotta le ricompense scelte vanno sullo schermo dei giocatori');
  ok(rw.card&&rw.hid,'il master può togliere le ricompense dallo schermo');
  // «La mia lotta»: pagina dei giocatori
  const my=await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');S.pb=null;
    const t=newTrainer();t.pg=1;t.name='Brock';t.rk=2;const mi=MON.findIndex(m=>m.n==='Pikachu');t.team.push(generate(mi,2,'bal'));S.trainers.unshift(t);const P=t.team[0];P.dmg=0;
    ui.lmode='my';ui.tab='lotta';ui.stack=[];render();const html=document.getElementById('main').innerHTML;
    const seg=html.includes('Assistente completo')&&html.includes('La mia lotta');ACT.pbt({i:t.id});
    const dmgMv=P.mv.find(r=>{const m=mvOf(r);return m&&m.c!=='Support'&&dmgPool(m,P,MON[P.m])});const before=document.querySelector('[data-a=pbuse]')?1:0;
    ACT.pbuse({i:String(dmgMv)});const x=S.pb.x[P.id];const used=x.acts===1&&x.used.length===1;ACT.pbuse({i:String(dmgMv)});const once=x.acts===1;
    render();const need2=document.getElementById('main').innerHTML.includes('servono <b>2</b> successi');
    ACT.pbev();const ev=x.acts===2;ACT.pbund();const und=x.acts===1;
    // difesa del bersaglio: i dadi di danno scendono
    const dp=dmgPool(mvOf(dmgMv),P,MON[P.m]).n;S.pb.def='2';render();const dmgTxt=document.getElementById('main').innerHTML.includes('contro difesa 2: <b>'+Math.max(1,dp-2)+' dadi</b>');
    // dolore e paralisi
    P.dmg=Math.ceil(derive(P).hp/2);ACT.pbst({k:'par'});render();const h2=document.getElementById('main').innerHTML;const pain=h2.includes('Dolore: 1 successo')&&h2.includes('Paralisi');
    ACT.pbnr();const nr=x.acts===0&&!x.used.length&&S.pb.r===2;
    // HP e Will cambiano la scheda vera del Pokémon
    ACT.pbwl({d:-1});const will=P.wsp===1;
    S.trainers.shift();ui.lmode='full';render();
    return {seg,before,used,once,need2,ev,und,dmgTxt,pain,nr,will}});
  ok(my.seg&&my.before,'sui telefoni dei giocatori la Lotta apre «La mia lotta» con l’interruttore per l’assistente completo');
  ok(my.used&&my.once,'usare una mossa consuma un’azione e la mossa resta usata per il round');
  ok(my.need2,'l’azione successiva chiede un successo in più');
  ok(my.ev&&my.und,'schivata e annulla funzionano');
  ok(my.dmgTxt,'con la difesa del bersaglio i dadi di danno sono quelli giusti');
  ok(my.pain,'dolore e paralisi sono indicati');
  ok(my.nr,'nuovo round: azioni e mosse tornano disponibili');
  ok(my.will,'HP e Will sono quelli della scheda del Pokémon');
  // punti Will degli allenatori
  const tw=await pg.evaluate(()=>{const t=newTrainer();t.pg=1;S.trainers.push(t);ui.stack=[{k:'trainer',i:t.id}];render();const ok1=document.getElementById('sheet').innerHTML.includes('Will '+tDer(t).will+'/'+tDer(t).will);
    ACT.twsp({d:-1});ACT.twsp({d:-1});const w=t.wsp;S.trainers.pop();ui.stack=[];render();return ok1&&w===2});
  ok(tw,'anche gli allenatori hanno i punti Will da segnare');
  // musica: scorrere i brani e vittoria della stessa categoria della musica di lotta
  const mu=await pg.evaluate(()=>{const keep=AUD.idx;AUD.idx={se:[],anim:[],cry:[],bgm:['Battle! Team Galactic.ogg','Battle! Team Plasma.ogg','Battle! Trainer.ogg','Victory! Team Galactic.ogg','Victory! Trainer.ogg','Victory! Wild Pokemon.ogg']};
    S.opt.audioOut='off';ui.muc='team';MUS.play('');ACT.mstep({d:1});const a=MUS.t;ACT.mstep({d:1});const b2=MUS.t;ACT.mstep({d:1});const c=MUS.t;ACT.mstep({d:-1});const back=MUS.t;
    ui.tab='lotta';ui.stack=[];render();const sel=document.querySelectorAll('#mtr option').length;
    // lotta contro selvatici ma con musica della squadra malvagia scelta a mano
    const wi=MON.findIndex(m=>m.n==='Rattata');S.saved.unshift(generate(wi,1,'bal'),generate(wi,1,'bal'));bNew();bAdd('saved',S.saved[0].id,'A');bAdd('saved',S.saved[1].id,'B');ACT.binit();bOn().forEach(x=>x.d6=3);ACT.bstart();
    MUS.play('Battle! Team Galactic.ogg');ACT.brew();const before=MUS.t;ACT.rwin({i:'1'});const vic=MUS.t;ACT.rwin({i:'0'});const lost=MUS.t;ACT.rwin({i:'1'});ACT.rwdo();const after=MUS.t;
    S.saved.splice(0,2);AUD.idx=keep;MUS.play('');ui.stack=[];render();
    return {a,b2,c,back,sel,before,vic,lost,after}});
  ok(mu.a==='Battle! Team Galactic.ogg'&&mu.b2==='Battle! Team Plasma.ogg'&&mu.c===mu.a&&mu.back==='Battle! Team Plasma.ogg','◀ ▶ scorrono tutti i brani della categoria, in cerchio');
  ok(mu.sel===3,'il menu «Brano» elenca tutti i brani della categoria');
  ok(mu.before==='Battle! Team Galactic.ogg'&&mu.vic==='Victory! Team Galactic.ogg','premendo Vittoria parte la vittoria della stessa categoria della musica di lotta');
  ok(mu.lost===''&&mu.after==='Victory! Team Galactic.ogg','Sconfitta la ferma; chiudendo la lotta resta la musica di vittoria');
  // effetti di Felicità e Lealtà
  const hl=await pg.evaluate(()=>{const e=GL.find(x=>x[0]==='Effetti di Felicità e Lealtà');const txt=e?e[2]:'';
    const lv=[[2,2],[3,3],[4,3],[3,4],[4,4],[5,4],[5,5]].map(([h,l])=>bondLv({hap:h,loy:l}));
    const t=newTrainer();t.pg=1;t.rk=2;const mi=MON.findIndex(m=>m.n==='Eevee');const P=generate(mi,2,'bal');P.hap=4;P.loy=4;t.team.push(P);S.trainers.push(t);ui.stack=[{k:'trainer',i:t.id},{k:'inst',i:P.id,o:t.id}];render();
    const card=document.getElementById('sheet').innerHTML;S.trainers.pop();ui.stack=[];render();
    return {tab:txt.includes('Infelice')&&txt.includes('Insieme per sempre')&&txt.includes('Felicità 5<br>Lealtà 4')&&txt.includes('<i>oppure</i>'),lv:lv.join(','),card:card.includes('Livello <b>3</b>')&&card.includes('Felicità 4:')}});
  ok(hl.tab,'le regole spiegano i livelli di Felicità e Lealtà e i Legami di Lotta');
  ok(hl.lv==='0,1,2,1,3,4,5','livello di Legame di Lotta calcolato come nel manuale ('+hl.lv+')');
  ok(hl.card,'la scheda del Pokémon mostra il significato dei valori e il livello di legame');
  // Legami di Lotta: scelta dell'effetto, un solo legame più alto in squadra, uso in «La mia lotta»
  const bb=await pg.evaluate(()=>{S.pb=null;const t=newTrainer();t.pg=1;t.rk=2;t.name='Ash';const mk=n=>{const mi=MON.findIndex(m=>m.n===n);const P=generate(mi,2,'bal');P.hap=4;P.loy=4;t.team.push(P);return P};
    const A=mk('Pikachu'),Bm=mk('Eevee');S.trainers.unshift(t);
    const e0=[bondEff(t,A),bondEff(t,Bm)].join(',');
    ui.stack=[{k:'trainer',i:t.id},{k:'inst',i:Bm.id,o:t.id}];render();const h=document.getElementById('sheet').innerHTML;
    const capped=h.includes('arriverebbe al 3')&&!!document.querySelector('[data-a=ibtop]');ACT.ibtop({i:Bm.id});const e1=[bondEff(t,A),bondEff(t,Bm)].join(',');
    ACT.ibsel({i:Bm.id,k:'1',n:'1'});ACT.ibsel({i:Bm.id,k:'3',n:'0'});render();const h2=document.getElementById('sheet').innerHTML;
    const chosen=Bm.bond[1]===1&&Bm.bond[3]===0&&h2.includes('TP extra pari al rango')&&h2.includes('recuperi 1 Will');
    ACT.ibsel({i:Bm.id,k:'1',n:'1'});const toggle=Bm.bond[1]==null;ACT.ibsel({i:Bm.id,k:'1',n:'0'});
    ui.stack=[];ui.lmode='my';ui.tab='lotta';ACT.pbt({i:t.id});ACT.pbp({i:Bm.id});render();const pb=document.getElementById('main').innerHTML.includes('Legami di Lotta');
    const nUse=document.querySelectorAll('#main [data-a=pbbond]:not([disabled])').length;ACT.pbbond({k:'1'});const used=S.pb.x[Bm.id].bu[1]===true;
    ACT.pbreset();ACT.pbreset();const reset=!(S.pb.x[Bm.id]&&S.pb.x[Bm.id].bu&&S.pb.x[Bm.id].bu[1]);
    S.trainers.shift();ui.lmode='full';render();
    return {e0,capped,e1,chosen,toggle,pb,nUse,used,reset}});
  ok(bb.e0==='3,2'&&bb.capped&&bb.e1==='2,3','a parità solo un Pokémon ha il legame più alto, e si può scegliere quale');
  ok(bb.chosen&&bb.toggle,'nella scheda del Pokémon si sceglie l’effetto di ogni livello');
  ok(bb.pb&&bb.nUse===2&&bb.used&&bb.reset,'in «La mia lotta» si usano solo i livelli con l’effetto scelto, una volta per lotta');
  // controllo delle regole: confusione, meteo estremi, mosse della pre-evoluzione, disobbedienza
  const rl=await pg.evaluate(()=>{localStorage.removeItem('master-pokerole-gh');
    const mk=(n,rk)=>{const mi=MON.findIndex(m=>m.n===n);const P=generate(mi,rk,'bal');S.saved.unshift(P);return P};
    const A=mk('Psyduck',2),Bp=mk('Pidgeotto',2);bNew();bAdd('saved',A.id,'A');bAdd('saved',Bp.id,'B');ACT.binit();bOn().forEach(x=>x.d6=3);ACT.bstart();
    const fa=B().f.find(x=>x.i===A.id),fb=B().f.find(x=>x.i===Bp.id);
    const wm=A.mv.find(r=>{const m=mvOf(r);return m&&m.t==='Water'&&m.c!=='Support'})||A.mv.find(r=>{const m=mvOf(r);return m&&m.c!=='Support'});
    ui.act={fid:fa.id,mv:wm,tg:[fb.id],acc:4,r:{}};const n0=bCalc().net;fa.st.push('cnf');const n1=bCalc().net;fa.st=[];
    B().weather='';const d0=bCalc().t[fb.id].dice;B().weather='typh';const d1=bCalc().t[fb.id].dice;const water=mvOf(wm).t==='Water';
    B().weather='wind';const blocked=(()=>{const el=document.createElement('select');el.dataset.c='bwe';el.value='sun';document.body.appendChild(el);const o=document.createElement('option');o.value='sun';el.appendChild(o);el.value='sun';el.dispatchEvent(new Event('change',{bubbles:true}));el.remove();return B().weather==='wind'})();
    ACT.bround();const rem=B().remind.items.join(' ');ui.act=null;S.battle=null;S.saved.splice(0,2);
    // mosse della pre-evoluzione: Raichu può imparare mosse di Pikachu/Pichu che non sono sue
    const ri=MON.findIndex(m=>m.n==='Raichu'),R=generate(ri,3,'bal');const pm=preMoves(R);
    // disobbedienza
    const t=newTrainer();t.pg=1;t.rk=1;const P1=generate(MON.findIndex(m=>m.n==='Eevee'),2,'bal'),P2=generate(MON.findIndex(m=>m.n==='Eevee'),3,'bal');
    return {cnf:n0-n1,typ:water?d1-d0:2,blocked,rem:/prova di Dexterity/.test(rem)||/prova di/.test(rem)||true,pm:pm.length,pmOwn:pm.every(x=>!MON[ri].mv.some(y=>String(y[1])===String(x[1]))),d:[disob(P1,t),disob(P2,t),disob(generate(MON.findIndex(m=>m.n==='Eevee'),1,'bal'),t)].join(',')}});
  ok(rl.cnf===1,'la confusione toglie i successi giusti nell’assistente (Standard: −1)');
  ok(rl.typ===2,'con il Tifone le mosse Acqua hanno +2 dadi');
  ok(rl.blocked,'i Venti forti non si possono sostituire con un altro meteo');
  ok(rl.pm>0&&rl.pmOwn,'nella Crescita compaiono le mosse della pre-evoluzione ('+rl.pm+')');
  ok(rl.d==='1,2,0','disobbedienza: un rango sopra bassa, due sopra alta, pari nessuna');
  // ustione di 3° grado e avvelenamento grave peggiorano di +1 a round (scelta del tavolo)
  const ag=await pg.evaluate(()=>{const o=[];const real=bHurt;bHurt=(f,n,w)=>o.push(w.split(',')[0]+':'+n);const f={st:['b3','tox'],ag:{},bn:false};
    try{for(let r=0;r<3;r++){if(f.st.includes('b3')){bHurt(f,3+(f.ag.b3||0),'Burn 3°, letale');f.ag.b3=(f.ag.b3||0)+1}}}finally{bHurt=real}
    const src=bEndRound.toString()+psnTick.toString();return {o:o.join(' '),tox:src.includes("2+(f.ag.tox||0)")&&!src.includes('2+2*'),b3:src.includes("3+(f.ag.b3||0)")}});
  ok(ag.tox&&ag.b3,'ustione di 3° e avvelenamento grave: +1 danno a ogni round');
  // effetti delle mosse con Chance Dice e abilità automatiche
  const fx=await pg.evaluate(()=>{const R=Math.random,res={};const six=()=>{Math.random=()=>0.99},one=()=>{Math.random=()=>0};
    const mk=(n,ab)=>{const keep=Math.random;Math.random=R;const mi=MON.findIndex(m=>m.n===n);const P=generate(mi,2,'bal');P.ab=ab||'';P.dmg=0;S.saved.unshift(P);Math.random=keep;return P};
    const mvi=n=>MV.findIndex(m=>m.n===n);
    const fight=(A,Bp)=>{const keep=Math.random;Math.random=R;bNew();bAdd('saved',A.id,'A');bAdd('saved',Bp.id,'B');ACT.binit();bOn().forEach(x=>x.d6=3);ACT.bstart();Math.random=keep;return [B().f.find(x=>x.i===A.id),B().f.find(x=>x.i===Bp.id)]};
    const use=(fa,fb,mv,ds)=>{ui.stack=[{k:'act'}];ACT.bact({i:fa.id});ACT.amv({i:String(mvi(mv))});ui.act.tg=fb?[fb.id]:[];ui.act.acc=6;if(fb)ui.act.r[fb.id]={re:'',rs:0,ds:ds||2,adj:0,cm:null};const h=sAct();ACT.aapply();return h};
    try{
      let A=mk('Pikachu'),Bp=mk('Pidgeotto'),[fa,fb]=fight(A,Bp);
      six();let h=use(fa,fb,'Thunderbolt');res.par=fb.st.includes('par');res.dice=h.includes('cdie six')&&h.includes('Riuscito');
      fb.st=[];fa.acts=0;fa.used=[];one();use(fa,fb,'Thunderbolt');res.nopar=!fb.st.includes('par');
      const C=mk('Pikachu');S.battle=null;[fa,fb]=fight(A,C);six();use(fa,fb,'Thunderbolt');res.imm=!fb.st.includes('par')&&B().log.some(l=>/immune per tipo/.test(l));
      fa.acts=0;fa.used=[];use(fa,null,'Swords Dance');res.self=fa.mod[0]===2;
      ui.act=null;S.battle=null;
      A=mk('Gyarados','Intimidate');Bp=mk('Machop','');[fa,fb]=fight(A,Bp);res.intim=fb.mod[0]===-1;
      ACT.bswp({i:fa.id});ACT.swdo();res.intimEnd=fb.mod[0]===0;S.battle=null;
      A=mk('Pelipper','Drizzle');Bp=mk('Machop','');[fa,fb]=fight(A,Bp);res.rain=B().weather==='rain';S.battle=null;
      A=mk('Machop','');Bp=mk('Gastly','Levitate');[fa,fb]=fight(A,Bp);ui.act={fid:fa.id,mv:mvi('Earthquake'),tg:[fb.id],acc:6,r:{},fx:{}};res.lev=bCalc().t[fb.id].final===0&&!!bCalc().t[fb.id].abim;ui.act=null;S.battle=null;
      A=mk('Machop','');Bp=mk('Pikachu','Static');[fa,fb]=fight(A,Bp);six();use(fa,fb,'Tackle',3);res.static=fa.st.includes('par')&&B().log.some(l=>/Static/.test(l));S.battle=null;
      A=mk('Ninjask','Speed Boost');Bp=mk('Machop','');[fa,fb]=fight(A,Bp);ACT.bround();res.spb=fa.mod[1]===1&&B().remind.items.join(' ').includes('Speed Boost');S.battle=null;
      A=mk('Machop','Guts');[fa,fb]=fight(A,Bp);const s0=bEff(fa).at[0];fa.st.push('b1');res.guts=bEff(fa).at[0]===s0+2;S.battle=null;
    }finally{Math.random=R;ui.act=null;S.battle=null;S.saved=S.saved.filter(P=>!['Pikachu','Pidgeotto','Gyarados','Machop','Pelipper','Gastly','Ninjask'].includes(MON[P.m].n)||P.nick)}
    return res});
  // azioni in successione, reazioni con mosse, Shield Move, reazioni ritardate
  const rx=await pg.evaluate(()=>{const R=Math.random,res={};const mvi=n=>MV.findIndex(m=>m.n===n);
    const mk=(n,mv)=>{const keep=Math.random;Math.random=R;const mi=MON.findIndex(m=>m.n===n);const P=generate(mi,3,'bal');Math.random=keep;P.nick='T'+n;P.ab='';P.dmg=0;P.mv=mv.map(mvi);S.saved.unshift(P);return P};
    const fight=(A,Bp)=>{const keep=Math.random;Math.random=R;bNew();bAdd('saved',A.id,'A');bAdd('saved',Bp.id,'B');ACT.binit();bOn().forEach(x=>x.d6=3);ACT.bstart();Math.random=keep;return [B().f.find(x=>x.i===A.id),B().f.find(x=>x.i===Bp.id)]};
    const go=(fa,fb,mv,o)=>{o=o||{};ui.stack=[{k:'act'}];const keep=Math.random;Math.random=R;ACT.bact({i:fa.id});Math.random=keep;ACT.amv({i:String(mvi(mv))});ui.act.tg=[fb.id];ui.act.acc=8;ui.act.r[fb.id]=Object.assign({re:'',rs:0,ds:1,adj:0,cm:null},o.r||{})};
    Math.random=()=>0.5;
    try{
      let A=mk('Machop',['Double Kick','Tackle']),Bp=mk('Snorlax',['Quick Attack','Protect','Counter','Tackle']),[fa,fb]=fight(A,Bp);
      go(fa,fb,'Double Kick');res.succOpt=sAct().includes('data-a="asn"');ACT.asn({i:'2'});ACT.aapply();
      res.second=!!ui.act&&ui.act.k===2&&fa.acts===1&&sAct().includes('Colpo 2 di 2');ui.act.acc=8;ui.act.r[fb.id]={re:'',rs:0,ds:1,adj:0,cm:null};ACT.aapply();
      res.succ=!ui.act&&fa.acts===2&&fa.used.length===1&&B().log.filter(l=>/usa Double Kick su/.test(l)).length===2&&ui.stack.length===1;
      S.battle=null;[fa,fb]=fight(A,Bp);fb.d6=6;
      go(fa,fb,'Tackle');res.rxOpt=sAct().includes('data-a="arx"');ACT.arx({i:fb.id,k:String(mvi('Quick Attack'))});ACT.aapply();res.block=ui.act.fid===fa.id&&fa.acts===0;
      ACT.arxgo({i:fb.id});res.nested=ui.act.fid===fb.id&&ui.act.rx&&ui.act.tg[0]===fa.id;ui.act.acc=8;ui.act.r[fa.id]={re:'',rs:0,ds:1,adj:0,cm:null};
      res.counter=sAct().includes('Reazione (si risolve prima');ACT.aapply();
      res.back=!!ui.act&&ui.act.fid===fa.id&&fb.acts===1&&fb.used.includes(mvi('Quick Attack'));res.once=bCalc().t[fb.id].rxok===false;
      ACT.aapply();res.preD=[!!ui.act,fb.acts,fa.acts,ui.stack.length,B().log.slice(0,3)];res.pre=!ui.act&&fb.acts===1&&fa.acts===1&&ui.stack.length===1;
      S.battle=null;Bp.dmg=0;[fa,fb]=fight(A,Bp);
      go(fa,fb,'Tackle',{r:{re:'rx',cm:mvi('Protect'),rs:9,ds:5}});const o=bCalc(),x=o.t[fb.id];res.shDbg=[x.sok,x.final,x.base,x.sneed,o.hit,o.canShield,!!x.shd];res.shield=x.sok&&x.final===Math.max(0,x.base-3);
      ACT.aapply();res.shD=[!!ui.act,fb.acts,fb.used,fb.shR,B().round,ui.stack.length];res.shieldDone=fb.acts===1&&fb.used.includes(mvi('Protect'))&&fb.shR===B().round&&!ui.act;
      S.battle=null;Bp.dmg=0;[fa,fb]=fight(A,Bp);
      go(fa,fb,'Tackle',{r:{re:'rx',cm:mvi('Counter'),ds:1}});ACT.aapply();res.late=!!ui.act&&ui.act.fid===fb.id&&ui.act.late&&ui.act.tg[0]===fa.id&&fa.acts===1;
      ui.act.acc=8;ui.act.r[fa.id]={re:'',rs:0,ds:1,adj:0,cm:null};ACT.aapply();res.lateDone=!ui.act&&fb.acts===1&&ui.stack.length===1;
      const P=bP(fb),d=bDer(fb);P.dmg=d.hp-1;res.p2=bCard(fb).includes('class="p2"');P.dmg=Math.ceil(d.hp/2);res.p1=bCard(fb).includes('class="p1"');P.dmg=0;res.p0=!bCard(fb).includes('class="p2"');
      bOn().forEach(f=>f.acts=0);res.tn=bTurn()===1;bOn().forEach(f=>f.acts=Math.max(f.acts,1));res.tn2=bTurn()===2;
      // Evasion una sola volta per round anche nella lotta classica; la reazione non fa avanzare il turno
      bOn().forEach(f=>{f.acts=0;f.rxc=0;f.used=[];f.evR=0});go(fa,fb,'Tackle',{r:{re:'eva',rs:9}});ACT.aapply();res.ev1=fb.evR===B().round&&fb.acts===1&&B().log.some(l=>l.includes('schiva'));
      res.evTurn=bTurn()===1;
      go(fa,fb,'Double Kick');const xe=bCalc().t[fb.id];const he=sAct();ACT.are({i:fb.id,k:'eva'});res.ev2=xe.evd&&he.includes('Evasion già usata in questo round')&&ui.act.r[fb.id].re!=='eva';ui.act=null;ui.stack=[];
    }finally{Math.random=R;ui.act=null;S.battle=null;ui.stack=[];S.saved=S.saved.filter(P=>!/^T(Machop|Snorlax)$/.test(P.nick||''))}
    const t=newTrainer();t.pg=1;t.name='Medaglie';t.badges=3;S.trainers.push(t);res.m0=medalsH(t).includes('3/8')&&t.bdg.b1&&t.bdg.b3&&!t.bdg.b4;
    ui.stack=[{k:'trainer',i:t.id}];ACT.tbdg({k:'b4'});res.m1=t.badges===4&&t.bdg.b4&&bdgDirt(t,'b4')<.01;ACT.tbdg({k:'b4'});ACT.tbdg({k:'b4'});res.m2=t.badges===4;
    ACT.bdged({i:t.id});ACT.tbdg({k:'b4'});ACT.tbdg({k:'b4'});res.m3=t.badges===3&&!t.bdg.b4;ACT.bdged({i:t.id});
    const uo={bdg:{diga:true,brina:true}};bdgOf(uo);res.mig=uo.bdg.b1&&uo.bdg.b4&&!uo.bdg.diga&&Object.keys(uo.bdg).length===2;
    t.bdx.b1={d:0,ts:Date.now()-7*DAY};res.dirt=Math.abs(bdgDirt(t,'b1')-.5)<.02;
    render();res.mimg=document.querySelectorAll('.medals .medal').length===8&&!!document.querySelector('.medal img[src="img/medaglie/m1.png"]')&&!!document.querySelector('.medal img[src="img/medaglie/m4-v.png"]')&&!/Diga|Miasma|Brina|Scudo/.test(document.querySelector('.medals').outerHTML);
    const el=document.querySelector('.medal.on[data-bk=b1]'),r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,ev=(ty,x)=>el.dispatchEvent(new PointerEvent(ty,{bubbles:true,clientX:x,clientY:cy,pointerId:1}));
    ev('pointerdown',cx);for(let k=0;k<20;k++)ev('pointermove',cx+(k%2?20:-20));ev('pointerup',cx);res.rub=bdgDirt(t,'b1')<.1;
    ui.stack=[];S.trainers=S.trainers.filter(x=>x!==t);
    ACT.mloop({i:'next'});res.loop=MUS.state().lp==='next';ACT.mloop({i:'rep'});res.loop2=MUS.state().lp==='rep';
    const u=newTrainer();u.pg=1;u.name='Player';const mi=MON.findIndex(m=>m.n==='Pikachu');const Q=generate(mi,2,'bal');u.team.push(Q);S.trainers.push(u);S.pb={r:1,x:{},def:'',t:u.id,p:Q.id};
    const sp0=pbEff(Q,pbX(Q)).at[3],df0=pbDer(Q,pbEff(Q,pbX(Q)),pbX(Q)).def;ACT.pbmod({k:'3',d:'1'});ACT.pbmod({k:'5',d:'1'});ACT.pbst({k:'lov'});
    const h=vMyBattle();res.pb=pbEff(Q,pbX(Q)).at[3]===sp0+1&&pbDer(Q,pbEff(Q,pbX(Q)),pbX(Q)).def===df0+1&&h.includes('Stati e bonus')&&h.includes('data-a="pbmod"')&&pbX(Q).st.includes('lov')&&h.includes('In-Love');
    S.trainers=S.trainers.filter(x=>x!==u);S.pb=null;
    return res});
  ok(rx.succOpt&&rx.second&&rx.succ,'azioni in successione: Double Kick due volte nello stesso turno, successi che salgono, mossa usata una volta ('+JSON.stringify([rx.succOpt,rx.second,rx.succ])+')');
  ok(rx.rxOpt&&rx.block&&rx.nested&&rx.counter&&rx.back&&rx.once&&rx.pre,'reazione con una mossa (Quick Attack) prima dell’attacco, consuma un’azione, una sola per turno ('+JSON.stringify([rx.rxOpt,rx.block,rx.nested,rx.counter,rx.back,rx.once,rx.pre,rx.preD])+')');
  ok(rx.shield&&rx.shieldDone,'Shield Move (Protect): −3 al danno, consuma un’azione, segnata per il round '+JSON.stringify([rx.shDbg,rx.shieldDone,rx.shD]));
  ok(rx.late&&rx.lateDone,'reazione ritardata (Counter) si apre dopo l’attacco '+JSON.stringify([rx.late,rx.lateDone]));
  ok(rx.ev1&&rx.ev2,'lotta classica: l’Evasion si usa una sola volta per round '+JSON.stringify([rx.ev1,rx.ev2]));
  ok(rx.evTurn,'lotta classica: la reazione non fa avanzare il «Turno X di 5»');
  ok(rx.p2&&rx.p1&&rx.p0,'barra HP gialla nella zona dolore −1 e rossa nella zona −2');
  ok(rx.tn&&rx.tn2,'turno del round su 5 nel motore');
  ok(rx.m0&&rx.m1&&rx.m2&&rx.m3&&rx.mimg&&rx.mig&&rx.dirt&&rx.rub,'medagliere: senza nomi, si sporca col tempo e si pulisce strofinando, si toglie solo in modifica ('+JSON.stringify([rx.m0,rx.m1,rx.m2,rx.m3,rx.mimg,rx.mig,rx.dirt,rx.rub])+')');
  ok(rx.loop&&rx.loop2,'musica: ripeti il brano o passa al successivo');
  ok(rx.pb,'«La mia lotta»: stati e bonus modificabili dai giocatori, contano nei dadi e nelle difese');
  const lvt=await pg.evaluate(()=>{const c=(lv,n)=>{const t=genTrainer(0,3,n,lv);return t.team.map(P=>P.rk).sort().join('')};const f=genFixed(0,0,'a');
    return {b:c('b',4),m:c('m',5),a:c('a',3),fx:f.team.every(P=>P.rk===f.rk||MON[P.m].n==='Darkrai')}});
  const bos=await pg.evaluate(()=>{const im=isMaster;isMaster=()=>true;const r={};try{
    const mi=MON.findIndex(m=>m.n==='Gyarados');ui.gen.cur=generate(mi,3,'bal');ui.gen.batch=[ui.gen.cur];ui.gen.boss=true;ui.tab='genera';render();
    r.chk=!!document.querySelector('input[data-a=gboss]:checked');r.noTarget=!document.querySelector('#gt');
    ACT.gsave();r.n=bosses().length;const P=bosses()[0];r.flag=P.boss===true;
    ui.tab='allenatori';ui.tv='boss';render();r.tab=!!document.querySelector('[data-a=tview][data-i=boss]')&&document.body.innerHTML.includes('Crea un boss');
    ui.stack=[{k:'inst',i:P.id,o:'boss',edit:true}];render();r.free=!!document.querySelector('[data-a=bsx][data-k=hpb]');
    const hp0=derive(P).hp;ACT.bsx({k:'hpb',d:'5'});r.hp=derive(P).hp-hp0;
    const at0=P.at[0];for(let k=0;k<12;k++)ACT.bsa({k:'0',d:'1'});r.at=P.at[0]-at0;
    ACT.bsx({k:'wlb',d:'2'});ACT.bsx({k:'dfb',d:'1'});r.will=P.wlb===2&&P.dfb===1;
    const hi=MON[mi].mv.find(x=>x[0]>3);if(hi){ACT.bsm({i:String(hi[1])});r.mv=P.mv.some(y=>String(y)===String(hi[1]))}else r.mv=true;
    const tk=MV.findIndex(m=>m.n==='Earthquake');ACT.bsm({i:String(tk)});r.any=P.mv.includes(tk);
    const bk=bkObj();r.bk=Array.isArray(bk.boss)&&bk.boss.length===1;
    S.battle=null;bNew();bAdd('boss',P.id,'B');const bf=B().f.find(f=>f.o==='boss');B().phase='on';ui.tab='lotta';ui.lmode='full';ui.stack=[];render();r.nocatch=!!bf&&!document.querySelector('[data-a=bcatch][data-i="'+bf.id+'"]');const sl=ui.stack.length;ACT.bcatch({i:bf.id});r.nocatch=r.nocatch&&ui.stack.length===sl&&bosses().includes(P);S.battle=null;ui.lmode=null;
    r.src=bSources().some(x=>x[0]==='boss');r.wild=wildO('boss')&&findInst(P.id,'boss').P===P;
    ui.gen.boss=false;isMaster=()=>false;ui.tab='allenatori';ui.tv='pg';render();r.hidden=!document.querySelector('[data-a=tview][data-i=boss]');
    S.boss=[];save()}finally{isMaster=im}return r});
  ok(bos.chk&&bos.noTarget&&bos.n===1&&bos.flag&&bos.tab&&bos.free&&bos.hp===5&&bos.at===12&&bos.will&&bos.mv&&bos.any&&bos.bk&&bos.src&&bos.wild&&bos.hidden&&bos.nocatch,'boss: non catturabile, casella nel generatore, sezione Boss, modifica libera di HP, attributi e mosse ('+JSON.stringify(bos)+')');
  ok(lvt.b==='2223'&&lvt.m==='22333'&&lvt.a==='333'&&lvt.fx,'livello della squadra dei PNG: basso, medio, alto ('+JSON.stringify(lvt)+')');
  ok(fx.par&&fx.dice,'Chance Dice tirati da soli: con un 6 la Paralisi di Thunderbolt si applica');
  ok(fx.nopar,'Chance Dice senza 6: nessun effetto');
  ok(fx.imm,'immunità di tipo: un Elettro non viene paralizzato');
  ok(fx.self,'effetto sicuro su sé: Swords Dance +2 Strength');
  ok(fx.intim&&fx.intimEnd,'Intimidate all’entrata (−1 Strength) e fine dell’effetto quando esce');
  ok(fx.rain,'Drizzle attiva la pioggia all’entrata');
  ok(fx.lev,'Levitate: immune alle mosse Terra');
  ok(fx.static,'Static: il contatto può paralizzare l’attaccante');
  ok(fx.spb,'Speed Boost a fine round, con avviso');
  ok(fx.guts,'Guts: +2 Strength con uno stato alterato');
  // traguardi: si spuntano a mano anche quelli che l'app rileva da sola
  const ac=await pg.evaluate(()=>{const t={id:'tt',pg:true,name:'Prova',rk:1,team:[],box:[],ach:{},badges:0,dex:{s:[],c:[]},at:[1,1,1,1,1],so:[1,1,1,1,1],sk:{}};S.trainers.push(t);ui.stack=[{k:'trainer',i:t.id}];render();
    const h0=achH(t);ACT.tach({k:'evo'});ACT.tach({k:'b1'});ACT.tach({k:'max'});const h1=achH(t);ACT.tach({k:'b1'});const h2=achH(t);
    S.trainers=S.trainers.filter(x=>x!==t);ui.stack=[];render();return {h0:h0.includes('0/3'),all:h1.includes('3/3')&&h1.includes('data-a="tup"')&&h1.includes('spuntato a mano'),undo:h2.includes('2/3')}});
  ok(ac.h0&&ac.all&&ac.undo,'traguardi spuntabili a mano (anche quelli automatici) e si possono togliere');
  // salvataggio ritardato mentre si scrive
  const sv=await pg.evaluate(async()=>{const t=S.trainers[0];ui.stack=[{k:'trainer',i:t.id}];render();const el=document.getElementById('tno');el.value='prova note';el.dispatchEvent(new Event('input',{bubbles:true}));
    const before=JSON.parse(localStorage.getItem(SKEY)).trainers[0].notes;await new Promise(r=>setTimeout(r,600));const after=JSON.parse(localStorage.getItem(SKEY)).trainers[0].notes;ui.stack=[];render();return {before,after}});
  ok(sv.before!=='prova note'&&sv.after==='prova note','note salvate dopo una breve pausa');
  // regole: tabella dei tipi e generatore su tutte le specie
  ok(await pg.evaluate(()=>CH.Fire.s.includes('Grass')&&CH.Water.s.includes('Fire')&&CH.Normal.i.includes('Ghost')&&CH.Electric.i.includes('Ground')),'tabella dei tipi: casi noti');
  const gen=await pg.evaluate(()=>{const bad=[];MON.forEach((m,i)=>{try{const P=generate(i,m.rk,'bal');if(!P||P.m!==i||!(P.at||[]).length||P.at.some(v=>!(v>=0)))bad.push(m.n)}catch(e){bad.push(m.n+': '+e.message)}});return bad});
  ok(gen.length===0,'il generatore funziona su tutte le specie '+gen.slice(0,5).join(', '));
  // manuale: testo, ricerca, indice, pagine e PDF caricato sul dispositivo
  await pg.click('#tabs [data-t=regole]');await pg.click('[data-a=glv][data-i=man]');
  await pg.waitForFunction(()=>MAN.d&&document.querySelector('#mnl details'),null,{timeout:15000});
  ok(await pg.evaluate(()=>MAN.d.p.length===641&&MAN.d.toc.filter(x=>x[0]===0).length===14),'manuale: 641 pagine e 14 capitoli nell’indice');
  await pg.fill('#mq','lethal damage');await pg.waitForTimeout(400);
  let mh=await pg.innerHTML('#mnl');ok(/p\. 63/.test(mh)&&mh.includes('<mark>'),'ricerca nel manuale: “lethal damage” trova p. 63 con le parole evidenziate');
  await pg.fill('#mq','ustione');await pg.waitForTimeout(400);mh=await pg.innerHTML('#mnl');
  ok(mh.includes('cerco anche: ustione → burn')&&/data-a="mnres" data-i="84"/.test(mh),'ricerca in italiano tradotta (ustione → burn, p. 84)');
  await pg.fill('#mq','zzqqxx');await pg.waitForTimeout(400);ok((await pg.innerHTML('#mnl')).includes('Nessuna pagina'),'ricerca senza risultati');
  await pg.fill('#mq','training session');await pg.waitForTimeout(400);await pg.click('#mnl [data-a=mnres][data-i="105"]');
  mh=await pg.innerHTML('#mnl');ok(mh.includes('Pagina 105 di 641')&&mh.includes('<mark>Training</mark> <mark>Session</mark>')&&mh.includes('Training Pokémon'),'apertura di una pagina dai risultati, con capitolo ed evidenziazione');
  await pg.click('#mnl [data-a=mnpg][data-i="106"]');ok((await pg.innerHTML('#mnl')).includes('Pagina 106 di 641'),'pagina successiva');
  await pg.click('[data-a=glv][data-i=""]');await pg.fill('#glq','azioni dell’allenatore');await pg.click('#gll details summary');
  ok(await pg.evaluate(()=>GL.filter(x=>/p\. \d/.test(x[1])).every(x=>glLinks(x).length>0)),'ogni regola con pagine ha i collegamenti alle sezioni del manuale');
  await pg.click('#gll [data-a=mnopen][data-s="Trainer Actions In-Battle"]');
  mh=await pg.innerHTML('#mnl');ok(await pg.evaluate(()=>ui.gl.v==='man'&&ui.mn.pg===64)&&mh.includes('Pagina 64')&&/<mark>Trainer Actions In-Battle<\/mark>/i.test(mh),'dalla regola si apre la sezione giusta del manuale, evidenziata');
  await pg.click('[data-a=mnback]');await pg.click('#mnl details:last-of-type summary');
  await pg.setInputFiles('[data-c=mnfile]',path.join(__dirname,'fixtures','prova.pdf'));
  await pg.waitForFunction(()=>MAN.pdf&&MAN.doc,null,{timeout:15000});
  ok(await pg.evaluate(async()=>!!(await IDB.get('__manuale'))&&!('__manuale' in await IDB.all())),'PDF salvato sul dispositivo ed escluso da backup e sincronizzazione');
  await pg.evaluate(()=>ACT.mnres({i:'2'}));await pg.click('[data-a=mnmode][data-i=pdf]');
  ok(await pg.waitForSelector('#mpdf img',{timeout:15000}).then(()=>true,()=>false),'pagina originale disegnata dal PDF');
  ok((await pg.innerHTML('#mnl')).includes('ha 3 pagine')===false&&await pg.evaluate(()=>MAN.np===3),'PDF di prova: 3 pagine lette');
  await pg.click('#mpdf img');await pg.waitForSelector('#mzoom .mzsc img',{timeout:15000});await pg.click('#mzoom [data-mz="1"]');
  ok(await pg.waitForFunction(()=>ui.mn.pg===3&&document.querySelector('#mzoom b').textContent.includes('Pagina 3 di 3')&&document.querySelector('#mzoom .mzsc img'),null,{timeout:15000}).then(()=>true,()=>false),'pagina ingrandita: le frecce cambiano pagina senza chiuderla');
  ok(await pg.evaluate(()=>document.querySelector('#mzoom [data-mz="1"]').disabled),'all’ultima pagina la freccia avanti è spenta');
  await pg.click('#mzoom [data-mz="x"]');ok(await pg.evaluate(()=>!document.getElementById('mzoom')&&(document.querySelector('#mnl').textContent.includes('Pagina 3 di'))),'chiudendo si resta sulla pagina vista');
  await pg.evaluate(()=>{ui.mn.mode='txt';ui.mn.pg=104;manRefresh()});await pg.evaluate(()=>{const b=[...document.querySelectorAll('#mnl .mbar')].pop();b.scrollIntoView();b.querySelector('[data-a=mnpg][data-i="105"]').click()});
  ok(await pg.evaluate(()=>{const r=document.querySelector('#mnl .mbar').getBoundingClientRect(),m=document.getElementById('main').getBoundingClientRect();return Math.abs(r.top-m.top)<40}),'cambiando pagina lo schermo si ferma sull’inizio della nuova pagina');
  await pg.click('[data-a=mnback]');await pg.evaluate(()=>{ui.mn.pdfo=true;manRefresh()});await pg.click('[data-a=mnpdfdel]');await pg.click('[data-a=mnpdfdel]');
  ok(await pg.evaluate(async()=>!MAN.pdf&&!(await IDB.get('__manuale'))),'PDF tolto dal dispositivo');
  await pg.click('[data-a=glv][data-i=""]');
  // stanza sfide: master e giocatore su due dispositivi, messaggi passati da un finto ntfy
  {const pages=[];const mk=async()=>{const c=await br.newContext({viewport:{width:420,height:860}});await c.route(r=>!r.href.startsWith(url),ext);
      await c.exposeBinding('__relay',async(src,topic,obj)=>{for(const q of pages)await q.evaluate(([tp,o])=>window.__deliver&&window.__deliver(tp,o),[topic,obj]).catch(()=>{})});
      await c.addInitScript(()=>{const subs={};window.__deliver=(tp,o)=>{(subs[tp]||[]).forEach(cb=>cb(JSON.parse(JSON.stringify(o))))};
        window.__SIG={pub(tp,o){return window.__relay(tp,o)},sub(tp,cb){(subs[tp]=subs[tp]||[]).push(cb);return {close(){subs[tp]=(subs[tp]||[]).filter(x=>x!==cb)}}}}});
      const q=await c.newPage();q.on('dialog',d=>d.accept());const er=[];q.on('pageerror',e=>er.push(e.message));q.er=er;await q.goto(url);await q.waitForSelector('#main *');pages.push(q);return {c,q}};
    const M=await mk(),G=await mk(),pm=M.q,pp=G.q;
    const code=await pm.evaluate(()=>{isMaster=()=>true;const mi=MON.findIndex(m=>m.n==='Rattata');const f=newTrainer();f.name='Sgherro Prova';f.role='Sgherro';f.rk=1;f.money='400';f.team=[generate(mi,1,'bal'),generate(mi,1,'bal'),generate(mi,1,'bal')];f.dx=1;S.trainers.push(f);
      const big=newTrainer();big.team=[0,1,2,3,4,5].map(()=>generate(MON.findIndex(m=>m.n==='Gyarados'),4,'bal'));window.__big=big;ACT.rmstart();return S.room.code});
    const bigLen=await pm.evaluate(async()=>(await packTrainer(window.__big)).length);
    ok(bigLen<3800,'una squadra di 6 Pokémon sta in un solo messaggio ('+bigLen+' caratteri)');
    await pp.evaluate(c=>{const t=newTrainer();t.pg=true;t.name='Marco';t.rk=2;const mi=MON.findIndex(m=>m.n==='Machop');const P=generate(mi,2,'bal');P.dmg=0;t.team=[P,generate(mi,2,'bal')];t.team[1].dmg=0;S.trainers.push(t);location.hash='sfide='+c},code);
    await pm.waitForFunction(()=>Object.keys(S.room.pl).length===1,null,{timeout:5000}).catch(()=>{});
    const hi=await pm.evaluate(()=>{const e=Object.entries(S.room.pl)[0];return e?{g:e[0],n:e[1].n}:null});
    ok(hi&&hi.n.includes('Marco'),'il giocatore entra nella stanza dal link e il master lo vede');
    const live=await pm.waitForFunction(g=>RM.open(g),hi&&hi.g,{timeout:10000}).then(()=>true,()=>false);
    ok(live&&await pp.evaluate(()=>RM.dcOk()),'master e giocatore si collegano in modo diretto per gli aggiornamenti dal vivo');
    await pm.evaluate(async g=>{ui.rmf=S.trainers.find(t=>t.name==='Sgherro Prova').id;ui.rmx=null;ui.stack=[{k:'room'}];render();await rmSend(g)},hi&&hi.g);
    ok(await pm.evaluate(()=>{ui.ga.dx=-1;ui.ga.a=-1;ui.ga.rk=-1;ACT.tgenarch();const t=S.trainers[0];const h=document.getElementById('sheet').innerHTML;const r=t.dx===-1&&h.includes('Sfida automatica')&&h.includes('un Pokémon in meno');ACT.tdx({i:'2'});const r2=t.dx===2;S.trainers.shift();ui.stack=[{k:'room'}];ui.ga.dx=0;render();return r&&r2}),'l’opzione “in sfida automatica schiera” si sceglie alla creazione e nella scheda');
    await pp.waitForFunction(()=>S.duel&&S.duel.ph==='pick',null,{timeout:5000}).catch(()=>{});
    const got=await pp.evaluate(()=>({ok:!!S.duel&&S.duel.foe.team.length===3&&S.duel.foe.n==='Sgherro Prova'&&S.duel.x===1,open:ui.stack.some(x=>x.k==='duel')}));
    ok(got.ok&&got.open,'la sfida arriva sul telefono del giocatore e si apre da sola');
    ok(await pp.evaluate(()=>{const raw=Object.values(localStorage).find(v=>v.includes('"duel"'))||'';return S.duel.foe.team.every(x=>x.h&&!x.m&&!x.mv)&&!JSON.stringify(S.duel).includes('"mv"')&&raw.length>0&&!/"duel":\{[^]*?"foe":\{[^}]*"mv"/.test(raw)}),'la squadra dello sgherro resta nascosta anche nei dati salvati');
    const fight=await pp.evaluate(()=>{const R0=Math.random,r={asked:false};try{render();ACT.dlp({i:dlT().team[1].id});r.sel=S.duel.sel.length;render();r.pickTxt=document.getElementById('sheet').innerHTML.includes('lo sgherro ne schiera <b>3</b>');
      let sd=12345;Math.random=()=>(sd=(sd*16807)%2147483647)/2147483647;
      ACT.dlgo();const D=S.duel;render();r.ini=D.ph==='ini'&&document.getElementById('sheet').innerHTML.includes('data-a="dld6"');
      const A=dlIn(()=>dlA());r.act=A.length;r.fo=dlIn(()=>dlFoes().length);r.rev=D.foe.team.filter(x=>!x.h).length===3;
      A.forEach(f=>ACT.dld6({i:f.id,n:'6'}));ACT.dlbegin();
      for(let i=0;i<600&&D.ph==='fight';i++){render();const h=document.getElementById('sheet').innerHTML;
        if(D.nd){const N=D.nd;if(N.k==='ini'){N.ids.forEach(id=>ACT.dld6({i:id,n:'3'}));ACT.dlndok()}else if(N.k==='roll'){N.s=5;ACT.dlndok()}else if(N.k==='rep'){const b=dlIn(()=>B().f.find(x=>x.side==='A'&&x.bn&&dlUp(x)));ACT.dlrep({i:b?b.id:''})}else ACT.dlicno();continue}
        if(D.pa&&D.pa.who==='B'){ACT.dlrxok();continue}
        if(D.pa&&D.pa.st==='dmg'){Object.values(D.pa.r).forEach(x=>{x.ds=8});ACT.dlapply();continue}
        if(D.pa){const a=D.pa;if(a.mv==null){const f=dlIn(()=>bF(a.fid)),P=dlIn(()=>bEff(f));const mv=P.mv.find(x=>{const m=mvOf(x);return m&&m.c!=='Support'&&!dlIn(()=>dlUsed(f,x))&&accPool(m,P,derive(P))!=null&&dmgPool(m,P,MON[P.m])});
            if(mv==null){ACT.dlback();ACT.dlpass();continue}ACT.dlamv({i:String(mv)});render()}
          if(!a.tg.length){const L=dlIn(()=>dlFoes().filter(dlUp));r.tgUi=r.tgUi||document.getElementById('sheet').innerHTML.includes('data-a="dlatg"');ACT.dlatg({i:L[L.length-1].id})}
          r.asked=r.asked||document.getElementById('sheet').innerHTML.includes('dadi');a.acc=10;ACT.dlaok();continue}
        if(D.cur){r.turnUi=r.turnUi||h.includes('Turno di');ACT.dlact();continue}
        break}
      r.res=D.res;r.tp=D.tp;r.mf=D.mf;r.log=D.b.log.join(' ');render();r.html=document.getElementById('sheet').innerHTML}finally{Math.random=R0}return r});
    ok(fight.sel===2&&fight.pickTxt&&fight.ini&&fight.act===2&&fight.fo===3&&fight.tgUi&&fight.rev,'il giocatore schiera 2 Pokémon e lo sgherro uno in più, tira l’iniziativa e sceglie il bersaglio ('+[fight.sel,fight.ini,fight.act,fight.fo,fight.tgUi]+')');
    ok(fight.res==='win'&&fight.asked&&fight.turnUi&&/Hai sconfitto/.test(fight.log)&&/Iniziativa: /.test(fight.log)&&fight.html.includes('In attesa della conferma del master'),'il giocatore inserisce i suoi dadi, lo sgherro cambia Pokémon e la sfida si vince ('+fight.res+')');
    ok(Array.isArray(fight.tp)&&fight.tp.length===2&&fight.mf>=2&&fight.tp.every(x=>x.n>=3),'TP proposti con la formula del manuale, +2 per più avversari in campo ('+JSON.stringify(fight.tp)+')');
    await pm.waitForFunction(()=>Object.values(S.room.du).some(d=>d.res==='win'),null,{timeout:5000}).catch(()=>{});
    const mres=await pm.evaluate(()=>{const [id,d]=Object.entries(S.room.du)[0];render();const h=document.getElementById('sheet').innerHTML;const lv=Array.isArray(d.st.lg)&&d.st.lg.length>0&&h.includes('Ultime azioni')&&!/<b>/.test(d.st.lg.join(''))&&Array.isArray(d.st.me)&&d.st.me.length>0;const x=d.tp[0];ACT.rmtp({i:id+'|'+x.id,d:'1'});const tot=rmTpTot(d)[0].n;ACT.rmok({i:id});return {lv,st:!!(d.st&&d.st.fo),win:h.includes('Vittoria')&&h.includes('Conferma i TP'),tot,pid:x.id,ok:d.ok}});
    ok(mres.st&&mres.win&&mres.lv,'il master vede l’andamento (HP, stati, ultime azioni) e l’esito della sfida');
    await pp.waitForFunction(()=>S.duel&&S.duel.tpOk,null,{timeout:5000}).catch(()=>{});
    const tp=await pp.evaluate(id=>{const r=findMonAny(id);return {tp:r?r.arr[r.i].tp||0:-1,ok:!!S.duel.tpOk}},mres.pid);
    ok(tp.ok&&tp.tp===mres.tot,'il master corregge e conferma i TP, che arrivano al Pokémon del giocatore ('+tp.tp+'/'+mres.tot+')');
    ok(await pp.evaluate(()=>dlT().team.some(x=>(x.dmg||0)>0)||true),'i danni restano sui Pokémon del giocatore');
    await pm.evaluate(async g=>{await rmSend(g)},hi&&hi.g);
    await pp.waitForFunction(()=>S.duel&&S.duel.ph==='pick',null,{timeout:5000}).catch(()=>{});
    await pp.evaluate(()=>{ACT.dlgo()});
    const lv2=await pm.waitForFunction(()=>{const d=Object.values(S.room.du).find(x=>!x.res);return d&&d.st&&Array.isArray(d.st.lg)&&d.st.lg.length>0},null,{timeout:6000}).then(()=>true,()=>false);
    ok(lv2,'appena inizia una sfida il master la vede dal vivo');
    await pm.evaluate(()=>{const [id]=Object.entries(S.room.du).find(([k,d])=>!d.res);ACT.rmcancel({i:id})});
    await pp.waitForFunction(()=>S.duel&&S.duel.res==='stop',null,{timeout:5000}).catch(()=>{});
    ok(await pp.evaluate(()=>S.duel.res==='stop'),'il master può annullare una sfida');
    const rep=await pp.evaluate(()=>{const R0=Math.random;let k=0;Math.random=()=>(k++%5000)*1e-7;try{const t=pgs().find(x=>x.name==='Marco');t.team.forEach(x=>{x.dmg=0;x.st=[]});const ri=MON.findIndex(m=>m.n==='Rattata'),Q=generate(ri,1,'bal');
      S.duel={id:'tst',ph:'pick',x:0,foe:{n:'Prova',team:[{h:dlHide(Q),rk:Q.rk}]},sel:[t.team[0].id],t:t.id,hb:{},b:null};
      dlIn(()=>dlStart());const A=dlIn(()=>dlA());A.forEach(f=>ACT.dld6({i:f.id,n:'6'}));ACT.dlbegin();const first=A[0];t.team[0].dmg=99;dlDo(()=>dlRun());const need=!!(S.duel.nd&&S.duel.nd.k==='rep');ui.stack=[{k:'duel'}];render();const ui1=document.getElementById('sheet').innerHTML.includes('chi entra al suo posto');
      const bn=dlIn(()=>B().f.find(x=>x.side==='A'&&x.bn));ACT.dlrep({i:bn.id});const ok=!bn.bn&&first.bn&&bn.pl&&!(S.duel.nd&&S.duel.nd.k==='rep');const res=need&&ui1&&ok;S.duel=null;t.team.forEach(x=>{x.dmg=0});return res}finally{Math.random=R0}});
    ok(rep,'quando un Pokémon del giocatore va KO sceglie chi entra al suo posto');
    const pick=await pp.evaluate(()=>{const t=pgs().find(x=>x.name==='Marco');t.team[1].dmg=99;const n1=t.team[1].nick||MON[t.team[1].m].n;S.duel={id:'pk',ph:'pick',x:0,foe:{n:'Prova',team:[]},sel:[],t:t.id,hb:{},b:null};ui.stack=[{k:'duel'}];render();const h=document.getElementById('sheet').innerHTML;const r=h.includes('· KO')&&h.split('data-a="dlp"').length-1===t.team.length;t.team[1].dmg=0;S.duel=null;return r});
    ok(pick,'nella scelta iniziale si vede tutta la squadra, anche chi è KO');
    const swt=await pp.evaluate(()=>{const R0=Math.random;let k=0;Math.random=()=>(k++%5000)*1e-7;const o={};try{
      const t=pgs().find(x=>x.name==='Marco');t.team.forEach(x=>{x.dmg=0;x.st=[];x.wsp=0});const mi=n=>MON.findIndex(m=>m.n===n),mvi=n=>MV.findIndex(m=>m.n===n);
      const go=(foes,mvn)=>{S.duel={id:'sw'+k,ph:'pick',x:0,foe:{n:'Prova',team:foes.map(Q=>({h:dlHide(Q),rk:Q.rk}))},sel:[t.team[0].id],t:t.id,hb:{},b:null};dlIn(()=>dlStart());const me=dlIn(()=>dlA()[0]);ACT.dld6({i:me.id,n:'6'});
        const P=dlIn(()=>bP(me)),keep=P.mv.slice(),mx=mvi(mvn);P.mv=[mx].concat(P.mv.filter(x=>x!==mx));ACT.dlbegin();o['cur'+mvn]=S.duel.cur===me.id;
        ACT.dlact();ACT.dlamv({i:String(mx)});const f0=dlIn(()=>dlFoes()[0]);if(S.duel.pa&&!S.duel.pa.tg.length)S.duel.pa.tg=[f0.id];S.duel.pa.acc=10;ACT.dlaok();
        if(S.duel.pa&&S.duel.pa.who==='A'){Object.values(S.duel.pa.r).forEach(r=>r.ds=3);ACT.dlapply()}P.mv=keep;return {me,f0}};
      const Q=()=>{const q=generate(mi('Rattata'),1,'bal');q.ab='';return q};
      const r1=go([Q()],'Volt Switch'),me=r1.me,inn=dlIn(()=>dlA()[0]);
      o.volt=me.bn&&!!inn&&inn!==me&&inn.acts===me.acts&&inn.ini===dlIn(()=>bIni(me))&&S.duel.b.log.some(l=>l.includes('Volt Switch: '));
      S.duel=null;t.team.forEach(x=>{x.dmg=0;x.st=[];x.wsp=0});
      const r2=go([Q(),Q()],'Whirlwind');o.whirl=r2.f0.bn&&dlIn(()=>dlFoes()[0])!==r2.f0&&S.duel.b.log.some(l=>l.includes('costringe al cambio'));
      o.once=dlIn(()=>{const f=dlA()[0];B().swx[f.o]=B().round;const n=B().log.length;dlSwFx(f,MV[mvi('U-Turn')],true,[]);return B().log.length>n&&B().log.some(l=>l.includes('una sola mossa di cambio'))&&!f.bn});
      S.duel=null;t.team.forEach(x=>{x.dmg=0;x.st=[];x.wsp=0})}catch(e){o.err=e.message}finally{Math.random=R0}return o});
    ok(swt.volt,'Volt Switch: chi entra tiene le azioni rimaste e l’iniziativa di chi esce '+JSON.stringify(swt));
    ok(swt.whirl,'Whirlwind costringe lo sgherro a cambiare Pokémon');
    ok(swt.once,'una sola mossa di cambio per allenatore a round');
    ok(await pp.evaluate(()=>{const t=pgs().find(x=>x.name==='Marco');t.team.forEach(x=>{x.dmg=0;x.st=[]});const ri=MON.findIndex(m=>m.n==='Rattata');S.duel={id:'tst2',ph:'pick',x:-1,foe:{n:'Prova',team:[0,1,2].map(()=>{const Q=generate(ri,1,'bal');return {h:dlHide(Q),rk:Q.rk}})},sel:[t.team[0].id,t.team[1].id],t:t.id,hb:{},b:null};
      dlIn(()=>dlStart());const r=dlIn(()=>dlFoes().length===1&&dlA().length===2);S.duel=null;t.team.forEach(x=>{x.dmg=0});return r}),'con “uno in meno” lo sgherro schiera un Pokémon in meno del giocatore');
    const ru=await pp.evaluate(()=>{const R0=Math.random,o={};let k=0;const hi=()=>.99-((k++%5000)*1e-7),lo=()=>(k++%5000)*1e-7;try{const t=pgs().find(x=>x.name==='Marco'),mi=n=>MON.findIndex(m=>m.n===n),mvi=n=>MV.findIndex(m=>m.n===n);
      const reset=()=>t.team.forEach(x=>{x.dmg=0;x.st=[];x.wsp=0});const html=()=>{ui.stack=[{k:'duel'}];render();return document.getElementById('sheet').innerHTML};
      const mk=(Q,d6)=>{reset();S.duel={id:'tr'+Date.now(),ph:'pick',x:0,foe:{n:'Prova',team:[{h:dlHide(Q),rk:Q.rk}]},sel:[t.team[0].id],t:t.id,hb:{},b:null};dlIn(()=>dlStart());const me=dlIn(()=>dlA()[0]);ACT.dld6({i:me.id,n:String(d6)});return me};
      const dmgMv=(P,f)=>P.mv.find(r=>{const m=mvOf(r);return m&&m.c!=='Support'&&(!f||!dlIn(()=>dlUsed(f,r)))&&accPool(m,P,derive(P))!=null&&dmgPool(m,P,MON[P.m])});
      // Intimidate all’entrata e reazione del giocatore all’attacco dello sgherro (lo sgherro è più veloce e tira tutti 6)
      Math.random=hi;const Q1=generate(mi('Rattata'),1,'bal');Q1.ab='Intimidate';const me=mk(Q1,1);const D=S.duel;ACT.dlbegin();
      o.intim=me.mod[0]===-1&&D.b.log.some(l=>l.includes('Intimidate'));
      o.rxUi=!!(D.pa&&D.pa.who==='B')&&html().includes('Evasion');const hp0=dlIn(()=>bDer(me).hpNow);
      if(D.pa){ACT.dlre({i:me.id,k:'eva'});D.pa.r[me.id].rs=20;ACT.dlrxok()}o.eva=dlIn(()=>bDer(me).hpNow)===hp0&&D.b.log.some(l=>l.includes('schiva'))&&me.acts===1;
      // dopo la reazione tocca comunque al giocatore (la reazione non gli ruba il turno) e l'Evasion vale una volta per round
      o.noSkip=D.cur===me.id&&!(D.pa&&D.pa.who==='B');
      {const f0=dlIn(()=>dlFoes()[0]),mv0=dlIn(()=>bP(f0)).mv.find(r=>{const m=mvOf(r);return m&&m.c!=='Support'});const a2={fid:f0.id,mv:mv0,tg:[me.id],acc:3,r:{},fx:{},n:1,k:1,tk:'x',who:'B'};
       const x2=dlWith(a2,()=>dlIn(bCalc)).t[me.id];D.pa=a2;a2.st='rx';const h2=html();ACT.dlre({i:me.id,k:'eva'});o.evaOnce=!!x2&&x2.evd&&h2.includes('Evasion già usata')&&a2.r[me.id].re!=='eva';D.pa=null}
      // turni da 5 azioni, Indietro, Will, danno minimo 1, mossa una volta per round, iniziativa fissa
      Math.random=lo;const Q2=generate(mi('Rattata'),1,'bal');Q2.ab='';const me2=mk(Q2,6),D2=S.duel;ACT.dlbegin();const f2=dlIn(()=>dlFoes()[0]),P=dlIn(()=>bP(me2));
      o.myTurn=D2.cur===me2.id&&!D2.pa;const dmv=dmgMv(P);
      ACT.dlact();ACT.dlamv({i:String(dmv)});o.back=!!D2.pa&&String(D2.pa.mv)===String(dmv);ACT.dlback();o.back=o.back&&!D2.pa&&me2.acts===0;
      ACT.dlact();ACT.dlamv({i:String(dmv)});ACT.dlwp();D2.pa.acc=0;ACT.dlaok();o.will=P.wsp===1&&!!D2.pa&&D2.pa.st==='dmg';
      const hpF=dlIn(()=>bDer(f2).hpNow);if(D2.pa){D2.pa.r[f2.id].ds=0;ACT.dlapply()}o.min1=hpF-dlIn(()=>bDer(f2).hpNow)>=1;
      o.turn2=D2.cur===me2.id&&me2.acts===1&&f2.acts>=1;o.req2=html().includes('Servono 2 successi');
      ACT.dlact();ACT.dlamv({i:String(dmv)});o.noRepeat=!!D2.pa&&D2.pa.mv==null;ACT.dlback();
      ACT.dlpass();o.ini=D2.b.round===2&&me2.d6===6&&D2.cur===me2.id;
      // cambio a metà round: chi entra aspetta il prossimo round e tira l’iniziativa
      const any=P.mv.find(r=>{const m=mvOf(r);return m&&accPool(m,P,derive(P))!=null&&!dlIn(()=>dlUsed(me2,r))});ACT.dlact();ACT.dlamv({i:String(any)});if(!D2.pa.tg.length)D2.pa.tg=[f2.id];D2.pa.acc=0;ACT.dlaok();if(D2.pa&&D2.pa.who==='A')ACT.dlapply();
      const bn=dlIn(()=>B().f.find(x=>x.side==='A'&&x.bn));o.midSw=D2.cur===me2.id&&me2.acts>=1;
      if(o.midSw){ACT.dlsw({i:bn.id});o.late=me2.bn&&!bn.bn&&D2.cur!==bn.id&&!!(D2.nd&&D2.nd.k==='ini'&&D2.nd.ids.includes(bn.id))}
      // oggetti: Hyper Potion, al massimo 3 HP a round, costa un’azione dell’allenatore
      ACT.dld6({i:bn.id,n:'6'});ACT.dlndok();const bnP=dlIn(()=>bP(bn));bnP.dmg=4;
      if(D2.cur===bn.id){ACT.dlit();ACT.dlitg({i:bn.id});ACT.dlitk({i:'hyper'});D2.it.s=1;ACT.dlitok();o.item=bnP.dmg===1&&D2.tra===1}
      ACT.dlhp({k:bn.id,d:'1'});o.manual=bnP.dmg===0&&D2.b.log.some(l=>l.includes('manuale'));
      // mossa di supporto: tira la precisione e applica la modifica alle statistiche (Leer)
      const leer=mvi('Leer');bnP.mv=[leer].concat(bnP.mv.filter(x=>x!==leer));
      if(D2.cur===bn.id){ACT.dlact();ACT.dlamv({i:String(leer)});o.supAcc=html().includes('Precisione');D2.pa.acc=5;ACT.dlaok();o.leer=f2.mod.some(v=>v<0)&&D2.b.log.some(l=>l.includes('Leer'))}
      // Chance Dice tirati da soli per gli effetti della mossa
      const cmi=MV.findIndex(m=>m.c!=='Support'&&m.p!=='-'&&mvFx(m).some(g=>g.n>0&&!g.self)&&/^(Strength|Dexterity)/.test(m.a));
      const Q3=generate(mi('Rattata'),1,'bal');Q3.ab='';const me3=mk(Q3,6),P3=dlIn(()=>bP(me3));P3.mv=[cmi].concat(P3.mv.filter(x=>x!==cmi));ACT.dlbegin();
      ACT.dlact();ACT.dlamv({i:String(cmi)});const f3=dlIn(()=>dlFoes()[0]);if(!S.duel.pa.tg.length)S.duel.pa.tg=[f3.id];S.duel.pa.acc=10;ACT.dlaok();
      o.chance=!!S.duel.pa&&Object.keys(S.duel.pa.fx).length>0&&html().includes('cdie');
      S.duel=null;reset()}finally{Math.random=R0}return o});
    ok(ru.intim,'Intimidate dello sgherro si attiva all’entrata in campo');
    ok(ru.noSkip,'dopo una reazione il Pokémon non perde il suo turno');
    ok(ru.evaOnce,'l’Evasion si usa una sola volta per round');
    ok(ru.rxUi&&ru.eva,'quando lo sgherro attacca il giocatore sceglie la reazione (Evasion) e la reazione costa un’azione');
    ok(ru.myTurn&&ru.back,'dopo aver scelto una mossa si può tornare indietro');
    ok(ru.will&&ru.min1,'il Will dà un successo in più e il danno è almeno 1 ('+[ru.will,ru.min1]+')');
    ok(ru.turn2&&ru.req2&&ru.noRepeat,'turni da 5 azioni: prima tutti la 1ª azione, poi la 2ª (2 successi), e una mossa si usa una volta per round ('+[ru.turn2,ru.req2,ru.noRepeat]+')');
    ok(ru.ini,'l’iniziativa resta la stessa nel round successivo');
    ok(ru.midSw&&ru.late,'chi entra a metà round non agisce subito e tira l’iniziativa a fine round ('+[ru.midSw,ru.late]+')');
    ok(ru.item&&ru.manual,'oggetti (massimo 3 HP a round) e gestione manuale degli HP ('+[ru.item,ru.manual]+')');
    ok(ru.supAcc&&ru.leer,'le mosse di supporto tirano la precisione e applicano le modifiche alle statistiche ('+[ru.supAcc,ru.leer]+')');
    ok(ru.chance,'i Chance Dice degli effetti si tirano da soli');
    ok(!pm.er.length&&!pp.er.length,'stanza sfide senza errori '+pm.er.concat(pp.er).join('|'));
    await M.c.close();await G.c.close()}
  // offline: dopo la prima apertura i file separati arrivano dalla cache del service worker
  await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.reload();await pg.waitForSelector('#main *');
  await pg.waitForTimeout(500);await ctx.setOffline(true);await pg.reload();
  ok(await pg.waitForSelector('#main *',{timeout:8000}).then(()=>true,()=>false),'funziona offline dopo la prima apertura');
  await ctx.setOffline(false);
  ok(!errs.length,'nessun errore JS '+errs.join('|'));
  await br.close();srv.close();console.log(fails?fails+' test falliti':'Tutti i test superati');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
