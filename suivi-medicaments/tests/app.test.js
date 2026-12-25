// Doses, saisie, sauvegarde locale, messages. Lancer : node tests/app.test.js (il faut Playwright).
const { chromium } = require('playwright');
const http = require("http"), fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPE[path.extname(f)] ?? "text/plain" }); r.end(b); }); }).listen(8769).unref();
(async()=>{ const D=require('os').tmpdir()+'/',b=await chromium.launch(),errs=[],H=3600000,T=Date.parse('2026-12-25T22:00:00+01:00'),K='suivi-medicaments';let bad=0;
 const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
 const mk=async(o,raw,w=390)=>{const c=await b.newContext({viewport:{width:w,height:844},locale:'fr-CH',timezoneId:'Europe/Zurich',serviceWorkers:'block'}),p=await c.newPage();p.dl=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/Content Security|Refused/i.test(m.text()))errs.push(m.text())});p.on('dialog',d=>{p.dl.push(d.message());d.accept()});
  await p.clock.install({time:T});await p.goto('http://localhost:8769/');
  if(o||raw)await p.evaluate(([K,v])=>localStorage.setItem(K,v),[K,raw??JSON.stringify(o)]);await p.reload();await p.waitForTimeout(200);return p};
 const st=p=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);
 let p=await mk({takes:[],temps:[]});
 // donné + annuler
 await p.click('.take >> nth=0');ok('barre annuler',await p.isVisible('#undoBar'),'');ok('dose notée',(await st(p)).takes.length===1);await p.screenshot({path:D+'v21a.png'});
 await p.click('#undoBar button');ok('annulée',(await st(p)).takes.length===0);
 await p.click('.take >> nth=0');await p.clock.runFor(10500);ok('barre partie après 10 s',!await p.isVisible('#undoBar'));
 await p.click('#chips .chip >> nth=3');ok('temp notée',(await st(p)).temps.length===1);await p.click('#undoBar button');ok('temp annulée',(await st(p)).temps.length===0);
 // futur
 p=await mk({takes:[],temps:[]});
 const other=p.locator('button',{hasText:/autre heure/i});console.log('boutons autre heure',await other.count());
 const tryAt=async(i,v)=>{await other.nth(i).click();await p.fill('#dlgWhen',v);if(await p.isVisible('#dlgProd'))await p.selectOption('#dlgProd','0');if(await p.isVisible('#dlgTemp'))await p.fill('#dlgTemp','38.5');await p.click('#dlg button[value=ok]');await p.waitForTimeout(100);const open=await p.$eval('#dlg',d=>d.open);if(open)await p.click('#dlg button[value=cancel]');return open};
 for(let i=0;i<await other.count();i++){ok(i+' demain refusé',await tryAt(i,'2026-12-26T22:00'));ok(i+' 22:16 refusé',await tryAt(i,'2026-12-25T22:16'));ok(i+' 22:15 accepté',!await tryAt(i,'2026-12-25T22:15'));}
 let s=await st(p);ok('doses/temp en avance gardées',s.takes.length>=1&&s.temps.length>=1,JSON.stringify(s));
 ok('comptée tout de suite',/04h15/.test(await p.innerText('main')),(await p.innerText('main')).slice(0,400));
 await p.locator('[aria-label="Modifier"]').first().click().catch(()=>{});await p.waitForTimeout(100);if(await p.$eval('#dlg',d=>d.open)){await p.fill('#dlgWhen','2026-12-27T10:00');await p.click('#dlg button[value=ok]');ok('crayon futur refusé',await p.$eval('#dlg',d=>d.open))}else ok('crayon ouvert',false);
 // plein
 p=await mk({takes:[],temps:[{id:'a',at:T-H,v:38}]});await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('x','QuotaExceededError')}});p.dl.length=0;
 await p.click('.take >> nth=0');ok('message plein',p.dl.length===1&&/PAS ENREGISTR/.test(p.dl[0]),p.dl);ok('pas de barre annuler',!await p.isVisible('#undoBar'));ok('pas affichée',!/Dernière.*22h00/.test(await p.innerText('main')));
 // abîmé avec copie
 const good={takes:[{id:'x1',med:'d',at:T-2*H}],temps:[]};p=await mk(good);await p.reload();await p.evaluate(K=>localStorage.setItem(K,'{cassé'),K);await p.reload();await p.clock.runFor(500);ok('copie remise',/copie du/.test(p.dl.join())&&await p.evaluate(()=>S.takes.length)===1,p.dl);
 ok('abîmé gardé',await p.evaluate(K=>localStorage.getItem(K+'-abime'),K)==='{cassé');
 p=await mk(null,'zzz');await p.clock.runFor(500);ok('sans copie prévenu',/pas de copie/.test(p.dl.join()),p.dl);
 // injection + entrées bizarres
 p=await mk({takes:[{id:'"><img src=x onerror="window.pwn=1">',med:'d',at:T-2*H},{id:'n',med:'d',at:null},null],temps:[{id:'q',at:T-H,v:38}],icons:{A:'<img src=x onerror="window.pwn=1">'}});await p.clock.runFor(500);ok('pas d’injection',!await p.evaluate(()=>window.pwn)&&await p.$$eval('img[src=x]',e=>e.length)===0);
 // fiche
 p=await mk({takes:[],temps:[]});await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});await p.locator('#medList .edit').first().click();
 await p.click('#medOk');ok('sans changement: ferme',!await p.$eval('#medDlg',d=>d.open));
 await p.locator('#medList .edit').first().click();await p.fill('#mEvery','4');await p.click('#medOk');ok('demande avant/après',await p.isVisible('#medAsk')&&/6 h → 4 h/.test(await p.innerText('#medAsk')),await p.innerText('#medAsk'));ok('rouge',await p.$eval('#medAsk',e=>e.className)==='risk');await p.screenshot({path:D+'v21b.png'});
 ok('pas encore enregistré',(await p.evaluate(()=>S.meds[0].every))===6);
 await p.fill('#mEvery','8');ok('retouche: confirmation annulée',!await p.isVisible('#medAsk'));await p.click('#medOk');ok('pas rouge si plus strict',await p.$eval('#medAsk',e=>e.className)==='');await p.click('#medOk');await p.waitForTimeout(150);ok('enregistré',(await st(p)).meds[0].every===8);
 // bandeau : lié mais déconnecté
 for(const w of [320,390]){p=await mk({takes:[{id:'x1',med:'d',at:T-2*H}],temps:[],linked:true,known:{}},null,w);await p.clock.runFor(8000);await p.waitForTimeout(300);await p.clock.runFor(8000);ok('bandeau '+w,await p.isVisible('#offBar'),'');console.log(await p.innerText('#offBar'));ok('fiches bloquées',await p.$eval('#medList .edit',e=>e.hidden));ok('débord '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:D+'v21c'+w+'.png'})}
 ok('bandeau devenu petit',await (async()=>{await p.clock.runFor(11000);return p.$eval('#offBar',e=>!e.hidden&&e.classList.contains('mini'))})());console.log(await p.innerText('#offBar'));
 // triangles
 for(const l of ['fr','th'])for(let n=4;n<=9;n++){p=await mk({takes:Array.from({length:n},(_,i)=>({id:'k'+i,med:'d',at:T-(i+1)*2.4*H})),temps:[]},null,320);await p.evaluate(l=>localStorage.setItem('suivi-medicaments-langue',l),l);await p.reload();const w=await p.innerText('.med[data-m=d] .why'),k=(w.match(/⚠/g)||[]).length;ok('triangles '+n,k===Math.min(4,Math.max(1,n-4)),w);await p.click('.med[data-m=d] .why');const x=await p.innerText('#why');if(l==='fr')ok('texte '+n,n<=5?/un peu en surdose/.test(x)&&/145/.test(x):/Tox Info/.test(x),x);ok('débord',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(n===5||n===8){await p.screenshot({path:D+'tri'+l+n+'.png'});await p.click('#why .btn');await p.screenshot({path:D+'trib'+l+n+'.png'})}}
 // règle des doses : 3000 cas au hasard, comparés à un calcul indépendant
 p=await mk({takes:[],temps:[]}); const r=await p.evaluate(()=>{const H=36e5,now=Date.now();let e=0;for(let n=0;n<3000;n++){const m=S.meds[n%2];S.takes=Array.from({length:Math.floor(Math.random()*8)},(_,i)=>({id:'r'+i,med:m.id,at:now-Math.random()*30*H}));const p=plan(m,now),f=future(m,now),all=S.takes.map(x=>x.at),first=p.ready?now:p.due;const cnt=t=>all.filter(x=>x>t-24*H&&x<=t).length;
  const cap=m.max+1,lastAt=Math.max(...all.filter(x=>x>now-24*H)),t0=p.ready?now:p.due;if(!p.ready&&(cnt(p.due)>=cap||lastAt+m.every*H>p.due))e++;if(cnt(now)<cap&&cnt(now)&&Math.abs(p.due-lastAt-m.every*H)>1)e++;if(!!p.next!==(cnt(t0)>=m.max)||(p.next&&(cnt(p.next.ok)>=m.max||cnt(p.next.ok-6e4)<m.max)))e++;all.push(first);f.forEach((g,i)=>{if(Math.abs(g.at-(first+(i+1)*m.every*H))>1)e++;const over=cnt(g.at)>=m.max;if(over!==!!g.ok)e++;const tl=cnt(g.at)===m.max;if(tl!==g.tol)e++;if(g.ok&&(cnt(g.ok)>=m.max||cnt(g.ok-60000)<m.max||g.ok<=g.at))e++;all.push(g.at)})}return e});ok('3000 cas tirés au hasard',r===0,r);
 // la prochaine heure = dernière dose + l'écart ; le triangle prévient sans la changer
 const D25=s=>Date.parse('2026-12-'+s+':00+01:00');
 for(const l of ['fr','th'])for(const w of [320,390]){p=await mk({takes:[['m','25T01:06'],['m','25T09:00'],['m','25T16:59'],['d','25T21:27']].map(([m,s],i)=>({id:'k'+i,med:m,at:D25(s)})),temps:[]},null,w);await p.evaluate(l=>localStorage.setItem('suivi-medicaments-langue',l),l);await p.reload();
  const big=await p.textContent('.med[data-m=m] .now .big');ok('Ponstan 16h59 → 00h59',/^00.59$/.test(big),big);ok('triangle 4e dose',/4/.test(await p.textContent('.med[data-m=m] .nth')));ok('Dafalgan 21h27 → 03h27',/^03.27$/.test(await p.textContent('.med[data-m=d] .now .big'))&&await p.locator('.med[data-m=d] .nth').count()===0);
  await p.click('.med[data-m=m] .nth');const x=await p.innerText('#why');ok('conseil : attendre 01h06',/01.06/.test(x),x);if(l==='fr'&&w===390)console.log(x);await p.click('#why .btn');await p.click('.med[data-m=m] .why');ok('petit triangle : même conseil',/01.06/.test(await p.innerText('#why')));await p.click('#why .btn');
  ok('débord heure',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:D+'h'+l+w+'.png'});
  if(w===390){await p.clock.runFor(3*H+60000);ok('à 01h01 : Maintenant, avec le triangle',await p.locator('.med[data-m=m] .now.ok .nth').count()===1);await p.screenshot({path:D+'hn'+l+'.png'});}}
 p=await mk({takes:[['25T06:00'],['25T10:00'],['25T14:00'],['25T18:00']].map(([s],i)=>({id:'k'+i,med:'m',at:D25(s)})),temps:[]});ok('déjà une de trop : on attend',/^06.00$/.test(await p.textContent('.med[data-m=m] .now .big')),await p.textContent('.med[data-m=m] .now .big'));
 // ordre : la prochaine dose en haut ; arrêt et reprise
 const ids=()=>p.$$eval('.med',e=>e.map(x=>x.dataset.m+(x.classList.contains('off')?'-':'')).join());
 p=await mk({takes:[{id:'a',med:'d',at:T-0.5*H},{id:'b',med:'m',at:T-5*H}],temps:[]},null,320);ok('la prochaine en haut',await ids()==='m,d',await ids());
 await p.clock.runFor(3.2*H);ok('possible = en haut',await ids()==='m,d');await p.waitForTimeout(100);
 await p.locator('.med[data-m=m] .take').first().click();ok('donnée : passe en bas',await ids()==='d,m',await ids());let nb=(await st(p)).takes.length;await p.evaluate(()=>document.querySelector('.take').click());ok('double toucher ignoré',(await st(p)).takes.length===nb);
 await p.locator('.med[data-m=m] .stop').click();ok('confirmation',/Arrêter/.test(p.dl.at(-1)),p.dl);ok('fermée et en bas',await ids()==='d,m-'&&await p.locator('.med[data-m=m] .take').count()===0);await p.screenshot({path:D+'stop.png'});
 await p.click('.peek');ok('flèche : consulter sans reprendre',/Dose suivante possible dès/.test(await p.innerText('.past'))&&await p.locator('.med[data-m=m] .take').count()===0&&await ids()==='d,m-',await ids());console.log((await p.innerText('.past')).replace(/\n/g,' | '));await p.screenshot({path:D+'peek.png',fullPage:true});await p.click('.peek');ok('flèche : refermée',await p.locator('.past').count()===0);
 await p.evaluate(()=>{const k='suivi-medicaments',s=JSON.parse(localStorage[k]);s.takes.forEach(x=>x.at-=5*864e5);localStorage[k]=JSON.stringify(s)});await p.reload();await p.click('.peek');ok('même dans le passé',/20 décembre|21 décembre/.test(await p.innerText('.past')),await p.innerText('.past'));
 await p.reload();ok('gardé après relance',await ids()==='d,m-');await p.locator('.med[data-m=m] .stop').click();ok('reprise',/Reprendre/.test(p.dl.at(-1))&&await p.locator('.med[data-m=m] .take').count()===2);ok('débord arrêt',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 // taille de l'app, sur un écran tactile
 for(const [w,l] of [[360,'fr'],[360,'th'],[411,'fr'],[390,'th']]){const c=await b.newContext({viewport:{width:w,height:800},screen:{width:w,height:800},isMobile:true,hasTouch:true,locale:l==='fr'?'fr-CH':'th-TH',timezoneId:'Europe/Zurich',serviceWorkers:'block'}),q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));q.on('dialog',d=>d.accept());await q.goto('http://localhost:8769/');
  await q.evaluate(([K,T,H])=>localStorage.setItem(K,JSON.stringify({takes:[1,4,9,13,16].map((h,i)=>({id:'k'+i,med:'d',at:Date.now()-h*H})),temps:[{id:'t',at:Date.now()-H,v:38.6}],stop:{m:{v:true,at:Date.now()}}})),[K,T,H]);await q.reload();await q.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});
  for(const z of [75,125,100,0]){await q.click(`[data-z="${z}"]`);await q.waitForTimeout(350);const r=await q.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.documentElement.clientWidth,document.querySelector('#sizeTabs .on').dataset.z,[...document.querySelectorAll('main button,main .btn,main p,main h2')].filter(e=>e.getClientRects().length&&!e.closest('.drum')&&e.getBoundingClientRect().right>document.documentElement.clientWidth-8).map(e=>e.textContent.slice(0,20)).join()]);const want=z===0||z===100?w:Math.max(288,Math.round(w*100/z));ok(`taille ${w} ${l} ${z}`,Math.abs(r[2]-want)<=1&&r[1]<=r[0]&&!r[4]&&+r[3]===z,r.join());if(w===360&&z===125)await q.screenshot({path:D+'z'+l+'.png'})}
  await q.click('[data-z="125"]');await q.reload();await q.waitForTimeout(300);ok('taille gardée',await q.evaluate(()=>document.documentElement.clientWidth)===Math.max(288,Math.round(w/1.25)));await q.evaluate(()=>scrollTo(0,0));if(w===360)await q.screenshot({path:D+'zh'+l+'.png'});await c.close()}
 console.log('erreurs',errs,'échecs',bad);await b.close();process.exit(bad||errs.length?1:0)})();
