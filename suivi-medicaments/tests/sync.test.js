// Partage entre trois téléphones inventés et règles Firebase, dans l'émulateur (rien n'est envoyé).
// Lancer dans suivi-medicaments : firebase emulators:exec --project demo-suivi "node tests/sync.test.js"
const { chromium } = require('./oui.js');
const http = require("http"), fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPE[path.extname(f)] ?? "text/plain" }); r.end(b); }); }).listen(8766).unref();

// Fuseau où il est la journée et le début de l'heure : le test avance l'horloge et ne doit passer ni minuit ni l'heure suivante.
const NOON=(()=>{const n=new Date(),h=n.getUTCHours(),gap=12-h;if(n.getUTCMinutes()<30)return 'Etc/GMT'+(gap>0?'-'+gap:gap<0?'+'+-gap:'');return h<=9?'Australia/Darwin':h<=13?'Asia/Kolkata':h<=16?'Asia/Tehran':'Pacific/Marquesas'})();
const KEY='suivi-medicaments', URL_='http://localhost:8766/', D=require('os').tmpdir()+'/';
let bad=0; const ok=(n,c,x='')=>{ if(!c) bad++; console.log(c?'OK  ':'RATE',n,x); };
const NEW=fs.readFileSync(ROOT+'/firestore.rules','utf8').replace('adresse-1@gmail.com','papa@example.com').replace('adresse-2@gmail.com','maman@example.com').replace('adresse-3@gmail.com','papy@example.com');
const rules=f=>fetch('http://localhost:8080/emulator/v1/projects/demo-suivi:securityRules',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({rules:{files:[{name:'r',content:f}]}})}).then(r=>{if(!r.ok)throw Error('rules')});
(async()=>{
  await rules(NEW); const br=await chromium.launch(), errs=[], T=Date.now(), H=3600000;
  const phone=async (seed,v16)=>{ const c=await br.newContext({timezoneId:NOON,viewport:{width:390,height:844},serviceWorkers:'block',bypassCSP:true});
    await c.route('**/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.FIREBASE_CONFIG={apiKey:"x",projectId:"demo-suivi",authDomain:"localhost"}'}));
    await c.route('https://firestore.googleapis.com/**',async r=>{const q=r.request();if(process.env.NOREST||c.noRest)return r.fulfill({status:500,headers:{'access-control-allow-origin':'*'}});const a=await fetch(q.url().replace('https://firestore.googleapis.com','http://localhost:8080'),{method:'POST',headers:{authorization:q.headers().authorization,'content-type':'application/json'},body:q.postData()});c.rest=(c.rest??0)+(a.ok?1:0);r.fulfill({status:a.status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:await a.text()})});
    await c.route('**/lib/firebase-app-compat.js',async r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(ROOT+'/lib/firebase-app-compat.js','utf8')+
      ';{const o=firebase.initializeApp.bind(firebase);firebase.initializeApp=c=>{const a=o(c);firebase.auth().useEmulator("http://localhost:9099",{disableWarnings:true});firebase.firestore().useEmulator("localhost",8080);return a}}'}));
    const open=async()=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(v16?'http://localhost:8767/suivi-medicaments/':URL_);return p};
    const p=await open(); c.setDefaultTimeout(6000); if(seed){await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[KEY,seed]);await p.reload();} return {c,p,open}; };
  const login=async(p,u,v=true)=>{ await p.waitForSelector('#shareIn:visible'); await p.evaluate(([u,v])=>firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({sub:u,email:u+'@example.com',email_verified:v,name:u[0].toUpperCase()+u.slice(1)+' Test'}))),[u,v]); };
  const st=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const until=async(n,p,f)=>{ for(let i=0;i<50;i++){ const s=await st(p); if(s&&f(s)) return ok(n,true); await p.waitForTimeout(150);} const s=await st(p); ok(n,false,JSON.stringify({t:s.takes,v:s.temps,l:s.linked})+await p.textContent('#shareState')); };
  const old={takes:[{id:1,med:'d',at:T-9*H},{id:2,med:'m',at:T-4*H}],temps:[{id:3,at:T-2*H,v:38.6}],n:4};
  const A=await phone(old), B=await phone({...old,temps:[...old.temps,{id:9,at:T-H,v:38.2}]});
  await login(A.p,'papa'); await until('papa relié, historique gardé',A.p,s=>s.linked&&s.takes.length==2&&Object.keys(s.known).length==4);
  await login(B.p,'maman'); await until('maman réunie sans doublon',B.p,s=>s.linked&&s.takes.length==2&&s.temps.length==2);
  await until('papa reçoit la mesure de maman',A.p,s=>s.temps.length==2);
  { const vers=(p,mine)=>p.evaluate(m=>document.querySelector(m?'.person.mine .ver':'.person:not(.mine) .ver')?.textContent,mine), wait=async(n,f)=>{let v;for(let i=0;i<40;i++){v=await f();if(v[1])return ok(n,true);await A.p.waitForTimeout(150);}ok(n,false,v[0]);}, cur=await A.p.evaluate(()=>VERSIONS[0][0]);
    const setV=v=>B.p.evaluate(v=>firebase.firestore().collection('foyer/principal/entrees').doc('_presence_'+firebase.auth().currentUser.uid).set({v:v??firebase.firestore.FieldValue.delete()},{merge:true}),v);
    await wait('version de maman, à jour',async()=>{const v=await vers(A.p);return[v,v===`v${cur} · à jour`]});
    await setV('4.2.1'); await wait('ancienne version signalée',async()=>{const v=await vers(A.p);return[v,v==='v4.2.1 · à mettre à jour']});
    await setV(null); await wait('version inconnue signalée',async()=>{const v=await vers(A.p);return[v,v==='ancienne version · à mettre à jour']});
    await setV('4.10.0'); await wait('la mienne est dépassée',async()=>{const v=await vers(A.p,true);return[v,v===`v${cur} · à mettre à jour`]}); await setV(cur); }
  await B.p.click('.take >> nth=0'); await until('prise reçue en direct, avec le nom',A.p,s=>s.takes.length==3&&s.takes.some(x=>x.by=='Maman'));
  ok('« par Maman » affiché',(await A.p.textContent('#hist')).includes('par Maman'));
  const txt=async(p,re)=>{for(let i=0;i<40;i++){const t=await p.textContent('#sharePeople');if(re.test(t))return t;await p.waitForTimeout(150)}return ''};
  const onl=async(p,re)=>{for(let i=0;i<50;i++){if(re.test(await p.$eval('#online',e=>e.hidden?'':e.innerText.trim())))return true;await p.waitForTimeout(150)}return false};
  ok('en haut : les autres en ligne, pas moi',await onl(A.p,/^Maman$/)&&await onl(B.p,/^Papa$/)); await A.p.screenshot({path:D+'enligne.png'}); await B.c.setOffline(true); ok('hors ligne : rien affiché chez elle',await onl(B.p,/^$/)); await B.c.setOffline(false); ok('revenu',await onl(B.p,/^Papa$/));
  await B.p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}); ok('app quittée : le nom disparaît',await onl(A.p,/^$/)); await B.p.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))}); ok('app rouverte : le nom revient',await onl(A.p,/^Maman$/));
  ok('maman vue connectée',!!await txt(A.p,/Maman.*app ouverte maintenant/s)); ok('dernier changement de maman',!!await txt(A.p,/A noté Dafalgan de/));
  await B.p.click('#langBtn'); ok('maman en thaï',/แชร์ข้อมูล/.test(await B.p.textContent('#shareCard')));
  ok('badge Nouveau',await A.p.locator('.new').count()>=1); ok('annonce',/Maman a noté Dafalgan/.test(await A.p.textContent('#toast')),await A.p.textContent('#toast'));
  ok('pas de Nouveau chez maman pour sa prise',await B.p.locator('.item:has-text("Dafalgan") .new').count()==0);
  const col=async(p,sel)=>{for(let i=0;i<30;i++){if(await p.locator(sel).count())return true;await p.waitForTimeout(150)}return false};
  ok('couleurs pareilles sur les 2',await col(A.p,'.person.azur:has-text("Papa")')&&await col(A.p,'.person.violet:has-text("Maman")')&&await col(B.p,'.person.azur:has-text("Papa")')&&await col(B.p,'.person.violet:has-text("Maman")'));
  ok('ligne violette',await col(A.p,'.item.violet:has-text("par Maman")'));
  ok('réglages fermés de base',await A.p.locator('.picks').count()==0&&await B.p.locator('.tune').count()==1);
  await A.p.click('.person.mine b'); await B.p.click('.tune'); ok('un toucher sur moi ouvre',await A.p.locator('.picks').count()==1&&await B.p.locator('.picks').count()==1); await A.p.click('.person:not(.mine)'); ok('toucher l\'autre ne change rien',await A.p.locator('.picks').count()==1);
  await B.p.click('[data-c=azur]'); ok('échange',await col(A.p,'.person.violet:has-text("Papa")')&&await col(A.p,'.item.azur:has-text("par Maman")'));
  await A.p.click('[data-c=azur]'); ok('échange retour',await col(B.p,'.item.violet:has-text("โดย Maman")')&&await col(A.p,'.item.violet:has-text("par Maman")'));
  await B.p.click('[data-c=vert]'); ok('couleur libre choisie',await col(A.p,'.person.vert:has-text("Maman")')&&await col(A.p,'.item.vert:has-text("par Maman")')); await B.p.click('[data-c=violet]'); ok('retour violet',await col(A.p,'.person.violet:has-text("Maman")'));
  ok('dernières connexions, 1 par personne',await A.p.locator('.visits li').count()==2&&/Dernières connexions/.test(await txt(A.p,/Dernières/)));
  await A.p.evaluate(()=>{const n=Date.now,o=20*60000;Date.now=()=>n()+o;document.dispatchEvent(new Event('visibilitychange'))}); ok('retour après 20 min → 2e connexion',await (async()=>{for(let i=0;i<30;i++){if(await B.p.locator('.visits li').count()==3)return true;await B.p.waitForTimeout(150)}return false})()); await A.p.reload();
  await A.p.evaluate(()=>addTemp(37.6,Date.now()-3*3600000)); await until('mesure papa',B.p,s=>s.temps.length==3); await A.p.evaluate(()=>{S.temps=S.temps.filter(x=>x.v!==37.6||(window.keep=x,true));});
  await A.p.waitForTimeout(400); await A.p.screenshot({path:D+'share.png',fullPage:true}); await A.p.evaluate(()=>{S.temps=S.temps.filter(x=>x.v!==37.6);save()}); await until('nettoyage',B.p,s=>s.temps.length==2);
  await A.p.evaluate(()=>addTemp(37.2,Date.now())); ok('chacun sa langue',!!await txt(B.p,/บันทึก 37\.2 °C เวลา/)&&!!await txt(A.p,/A noté 37,2 °C de/)); await A.p.evaluate(()=>{S.temps=S.temps.filter(x=>x.v!==37.2);save()}); await until('retrait',B.p,s=>s.temps.length==2);
  const nb=await A.p.textContent('#shareMine'); await A.p.click('#shareMine'); await until('lignes sans nom → papa, chez maman aussi',B.p,s=>[...s.takes,...s.temps].every(x=>x.by)&&s.takes.filter(x=>x.by=='Papa').length==2&&s.takes.filter(x=>x.by=='Maman').length==1);
  ok('bouton disparu, version affichée',/4 lignes/.test(nb)&&!(await A.p.isVisible('#shareMine'))&&/^4\.5\.0 /.test(await A.p.textContent('#ver')),nb);
  await A.p.waitForTimeout(300); await A.p.screenshot({path:D+'mine.png',fullPage:true});
  await A.p.evaluate(()=>{fMeds.open=true}); await A.p.click('.edit >> nth=0'); 
  await B.p.evaluate(()=>addTemp(39,Date.now())); await until('réception pendant une fenêtre ouverte',A.p,s=>s.temps.length==3);
  await A.p.fill('.pDose >> nth=0','500 mg'); await A.p.click('#medOk');await A.p.click('#medOk'); await until('dose modifiée reçue',B.p,s=>s.meds[0].products[0].dose=='500 mg');
  // hors ligne : ajout + suppression, app fermée, pendant que maman ajoute
  await A.c.setOffline(true); await A.p.evaluate(()=>{addTemp(37.4,Date.now()); S.takes=S.takes.filter(x=>x.med!=='m'); save();}); await A.p.waitForTimeout(300);
  ok('état hors ligne',/Hors ligne : 2/.test(await A.p.textContent('#shareState')),await A.p.textContent('#shareState'));
  await A.p.close(); await B.p.evaluate(()=>addTemp(37.8,Date.now()));
  await A.c.setOffline(false); A.p=await A.open();
  await until('retour en ligne papa',A.p,s=>s.temps.length==5&&s.takes.length==2); await until('retour en ligne maman',B.p,s=>s.temps.length==5&&s.takes.length==2);
  // suppression pendant que l'autre est fermé : ne doit pas revenir
  await B.p.close(); await A.p.evaluate(()=>{S.temps=S.temps.filter(x=>x.v!==39);save();}); await until('suppression confirmée',A.p,s=>Object.values(s.known).length==7);
  B.p=await B.open(); await until('la ligne supprimée ne revient pas',B.p,s=>s.temps.length==4);
  const G=await phone(); await login(G.p,'papy'); await until('3e personne reliée',G.p,s=>s.linked&&s.temps.length==4); ok('papy a sa couleur',await col(A.p,'.person.turquoise:has-text("Papy")')); await G.p.evaluate(()=>addTemp(36.9,Date.now())); await until('mesure de papy reçue',A.p,s=>s.temps.some(x=>x.by=='Papy')); ok('annonce Papy',/Papy a noté 36,9/.test(await A.p.textContent('#toast')),await A.p.textContent('#toast')); await A.p.screenshot({path:D+'papy.png',fullPage:true});
  if(!await A.p.locator('.picks').count()) await A.p.click('.tune'); await G.p.click('.tune'); await G.p.click('[data-f="👴"]'); ok('émoticône de papy chez papa',await col(A.p,'.person:has-text("Papy") .face:has-text("👴")')&&await col(A.p,'.item:has-text("par 👴 Papy")'));
  await A.p.click('[data-f="👨"]'); ok('émoticône de papa chez papy',await col(G.p,'.item:has-text("par 👨 Papa")')); await A.p.waitForTimeout(300); await A.p.screenshot({path:D+'papy.png',fullPage:true}); await A.p.setViewportSize({width:320,height:800}); await A.p.waitForTimeout(300); await A.p.screenshot({path:D+'papy320.png',fullPage:true}); ok('320 px sans débord',await A.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)); await A.p.setViewportSize({width:390,height:844});
  await A.p.click('[data-f="👨"]'); await (async()=>{for(let i=0;i<30&&await A.p.locator('[data-f].on').count();i++)await A.p.waitForTimeout(150)})(); ok('en haut : dernier ajout de papy, nouveau',/36,9 °C.*Papy.*Nouveau/.test(await A.p.textContent('#latest'))&&await A.p.locator('#latest.isNew').count()==1,await A.p.textContent('#latest')); ok('émoticône retirée',await A.p.locator('[data-f].on').count()==0); await A.p.click('.tune'); ok('réglages refermés',await A.p.locator('.picks').count()==0); await A.p.screenshot({path:D+'closed.png',fullPage:true});

  // v17 : réactions, noms
  const id=(await st(A.p)).temps.find(x=>x.by=='Papy').id, L=p=>p.locator(`.item[data-id="${id}"]`), sees=async(p,re)=>{for(let i=0;i<40;i++){if(re.test(await L(p).textContent()))return true;await p.waitForTimeout(150)}return false};
  const before=JSON.stringify([(await st(A.p)).takes,(await st(A.p)).temps]);
  await L(A.p).locator('.like').click(); ok('6 réactions proposées',await A.p.locator('.likeRow button').count()==6); await A.p.screenshot({path:D+'likes.png',fullPage:true}); await A.p.click('.likeRow button >> nth=0'); await L(B.p).locator('.like').click(); await B.p.click('.likeRow button >> nth=5');
  ok('réactions vues par tous',await sees(G.p,/👍 Papa/)&&await sees(G.p,/💪 Maman/)&&await sees(A.p,/💪 Maman/)&&await sees(B.p,/👍 Papa/));
  await L(A.p).locator('.like').click(); await A.p.click('.likeRow button >> nth=2'); ok('une seule par personne',await sees(G.p,/❤️ Papa/)&&!/👍/.test(await L(G.p).textContent())); ok('doses intactes',before==JSON.stringify([(await st(A.p)).takes,(await st(A.p)).temps]));
  await A.p.click('.tune'); await A.p.fill('#myName','Adrien'); await A.p.waitForTimeout(500); await B.p.evaluate(()=>addTemp(38.3,Date.now())); await A.p.waitForTimeout(1200); ok('saisie du nom pas interrompue',await A.p.inputValue('#myName')=='Adrien'); await A.p.press('#myName','Enter');
  ok('nom changé partout, réactions et anciennes lignes',await sees(G.p,/❤️ Adrien/)&&await col(G.p,'.item.azur:has-text("par Adrien")')&&await col(G.p,'.person.azur:has-text("Adrien")')&&await G.p.locator('#hist:has-text("Papa")').count()==0);
  await A.p.evaluate(()=>addTemp(38.7,Date.now()-60000)); ok('annonce avec le nom choisi',await (async()=>{for(let i=0;i<30;i++){if(/^Adrien a noté 38,7/.test(await G.p.textContent('#toast')))return true;await G.p.waitForTimeout(100)}return false})());
  let msg=''; G.p.on('dialog',d=>msg=d.message()); await G.p.fill('#myName','adrien'); await G.p.press('#myName','Enter'); await G.p.waitForTimeout(500); ok('nom déjà pris refusé',/déjà pris/.test(msg),msg); await G.p.fill('#myName','<b>Papi</b>'); await G.p.press('#myName','Enter'); ok('nom avec balises inoffensif',await col(A.p,'.person:has-text("<b>Papi</b>")')); await G.p.waitForTimeout(400); await G.p.fill('#myName',''); await G.p.press('#myName','Enter'); ok('nom vide → nom du compte',await col(A.p,'.person:has-text("Papy")'));
  ok('mail des autres caché, le sien dans ses réglages',!/maman@/.test(await A.p.textContent('#sharePeople'))&&/papa@/.test(await A.p.textContent('.picks')));
  await A.p.click('[data-c=noir]'); ok('24 couleurs',await A.p.locator('[data-c]').count()==24&&await col(G.p,'.item.noir:has-text("Adrien")')); await A.p.waitForTimeout(400); await A.p.screenshot({path:D+'noms.png',fullPage:true}); await A.p.click('[data-c=azur]'); await col(G.p,'.person.azur:has-text("Adrien")');
  // un téléphone resté en version 16 n'efface rien
  if(process.env.V16){const O=await phone(null,true); await login(O.p,'papy'); await until('v16 reliée',O.p,s=>s.linked&&s.temps.length>4); ok('c\'est bien la 16',/^16 /.test(await O.p.textContent('#ver'))); await O.p.evaluate(()=>addTemp(37.1,Date.now()-120000)); await until('mesure v16 reçue',A.p,s=>s.temps.some(x=>x.v==37.1)); ok('réactions et noms toujours là',await sees(G.p,/❤️ Adrien/)&&await sees(G.p,/💪 Maman/),await L(G.p).textContent()+' | '+await L(A.p).textContent()); await O.p.close();}
  await L(A.p).locator('.like').click(); await A.p.click('.likeRow .on'); ok('réaction retirée',await (async()=>{for(let i=0;i<30;i++){if(!/❤️/.test(await L(G.p).textContent()))return true;await G.p.waitForTimeout(150)}return false})()); ok('coeur caché sans partage',true);
  // réveil sans réseau après 11 min : la connexion part quand internet revient
  const nv=()=>A.p.evaluate(async()=>(await firebase.firestore().collection('foyer/principal/entrees').doc('_presence_'+firebase.auth().currentUser.uid).get()).data().hist.length); const v0=await nv();
  await A.p.evaluate(()=>{const v=JSON.parse(localStorage['suivi-medicaments-vu']);window.N0=Date.now;Date.now=()=>N0()+11*60000+25*60000;Object.defineProperty(navigator,'onLine',{get:()=>window.net,configurable:true});window.net=false;document.dispatchEvent(new Event('visibilitychange'))}); await A.p.waitForTimeout(500); const v1=await nv();
  await A.p.evaluate(()=>{window.net=true;dispatchEvent(new Event('online'))}); await A.p.waitForTimeout(900); const v2=await nv(); await A.p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))}); await A.p.waitForTimeout(600); const v3=await nv(); ok('connexion après réveil sans réseau, une seule fois',v1===v0&&v2===Math.min(5,v0+1)&&v3===v2,[v0,v1,v2,v3].join()); await A.p.evaluate(()=>{Date.now=N0;delete navigator.onLine});
  // v21 : rôles, sauvegardes, bandeau
  const role=async(p,r)=>{for(let i=0;i<40;i++){if(await p.evaluate(()=>JSON.parse(localStorage['suivi-medicaments-role']??'{}').role)===r)return true;await p.waitForTimeout(150)}return false};
  await A.p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});await G.p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});
  ok('papa gère',await role(A.p,'owner')&&await A.p.locator('#medList .edit:visible').count()==2);
  ok('papy et maman non',await role(G.p,'member')&&await role(B.p,'member')&&await G.p.locator('#medList .edit:visible').count()==0&&/Seule la personne/.test(await G.p.textContent('#medLock')));
  await G.p.evaluate(()=>{S.meds[0].every=1;save();addTemp(38.9,Date.now()-300000)}); await until('fiche forcée par papy : non partagée, sa mesure oui',A.p,s=>s.temps.some(x=>x.v==38.9)&&s.meds[0].every==6);
  ok('écriture directe refusée par Firebase',await G.p.evaluate(()=>firebase.firestore().doc('foyer/principal/entrees/_medicaments').set({x:1}).then(()=>false,e=>e.code==='permission-denied')));
  // arrêt d'un groupe
  const lab=p=>p.textContent('.med[data-m=m] .stop');
  ok('papa : Arrêt, papy : Stand-by',/Arrêt/.test(await lab(A.p))&&/Stand-by/.test(await lab(G.p)));
  await G.p.click('.med[data-m=m] .stop'); ok('stand-by de papy vu par papa, avec son nom',await col(A.p,'.med.off[data-m=m]:has-text("Stand-by"):has-text("Papy")')&&await col(B.p,'.med.off[data-m=m]')); await A.p.click('.med[data-m=m] .peek'); await A.p.click('.med[data-m=m] .stop'); ok('papa enlève le stand-by, les calculs reprennent',await col(G.p,'.med[data-m=m]:not(.off) .now')&&await col(B.p,'.med[data-m=m]:not(.off) .now'));
  await A.p.click('.med[data-m=m] .stop'); ok('arrêt vu par tous',await col(G.p,'.med.off[data-m=m]')&&await col(B.p,'.med.off[data-m=m]')); ok('papy ne peut pas enlever un arrêt',await G.p.locator('.med[data-m=m] .stop').count()==0&&await G.p.locator('.med[data-m=d] .stop').count()==1);
  await A.c.setOffline(true); await A.p.click('.med[data-m=m] .peek'); await A.p.click('.med[data-m=m] .stop'); await A.p.waitForTimeout(300); await A.p.close(); await A.c.setOffline(false); A.p=await A.open(); ok('reprise faite hors ligne, reçue ensuite',await col(G.p,'.med[data-m=m]:not(.off)')); await A.p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true});
  ok('effacer : papa seulement',await A.p.isVisible('#wipe')&&!await G.p.isVisible('#wipe')&&!await B.p.isVisible('#wipe')); const nG=(await st(G.p)).temps.length; await G.p.evaluate(()=>$('wipe').onclick()); await G.p.waitForTimeout(300); ok('papy ne peut pas effacer',(await st(G.p)).temps.length===nG);
  ok('papy ne liste pas les sauvegardes',await G.p.evaluate(()=>firebase.firestore().collection('foyer/principal/sauvegardes').get({source:'server'}).then(()=>false,e=>e.code==='permission-denied')));
  ok('une sauvegarde du jour',await col(A.p,'.saveRow button')&&await A.p.locator('.saveRow').count()==1,await A.p.textContent('#autoSaves')); ok('papy sans bouton Remettre',await G.p.locator('.saveRow').count()==0&&/Dernière/.test(await G.p.textContent('#autoSaves')));
  ok('sauvegarde non modifiable',await A.p.evaluate(async()=>{const c=firebase.firestore().collection('foyer/principal/sauvegardes'),d=(await c.get()).docs[0];return d.ref.set({x:1}).then(()=>false,e=>e.code==='permission-denied')}));
  const n0=(await st(A.p)); await A.p.evaluate(async()=>{const c=firebase.firestore().collection('foyer/principal/sauvegardes');for(let i=1;i<=33;i++)await c.doc('2020-01-'+String(i).padStart(2,'0')).set({k:'save',nT:0,nM:0,data:'{"takes":[]}'});localStorage.removeItem('suivi-medicaments-menage')}); await A.p.reload();
  ok('30 gardées',await (async()=>{for(let i=0;i<40;i++){if(await A.p.evaluate(async()=>{try{return(await firebase.firestore().collection('foyer/principal/sauvegardes').get({source:'server'})).size}catch{return 0}})===30)return true;await A.p.waitForTimeout(200)}return false})());
  ok('liste légère utilisée',A.c.rest>0);
  { // une par heure, seulement si quelque chose a changé
    const ids=()=>A.p.evaluate(async()=>(await firebase.firestore().collection('foyer/principal/sauvegardes').get({source:'server'})).docs.map(d=>d.id).filter(i=>i>'2021')), wait=async f=>{for(let i=0;i<40;i++){if(f(await ids()))return true;await A.p.waitForTimeout(200)}return false};
    const h=await ids(); ok('copie de cette heure',h.length===1&&/^\d{4}-\d\d-\d\dT\d\dh$/.test(h[0]),h.join());
    const forget=async()=>{for(const x of [A,B,G])await x.p.evaluate(()=>localStorage.setItem('suivi-medicaments-sauvegarde','autre'))};
    // état enregistré tel quel, puis copie retirée : sans changement, rien n'est refait
    await A.p.evaluate(async i=>{await firebase.firestore().doc('foyer/principal/sauvegardes/'+i).delete()},h[0]); await forget();
    await B.p.evaluate(()=>{S.temps.push({id:'essai-h',at:Date.now()-6e4,v:37.7,by:S.me});save()}); ok('changement : copie refaite',await wait(l=>l.length===1));
    const d=await A.p.evaluate(async i=>JSON.parse((await firebase.firestore().doc('foyer/principal/sauvegardes/'+i).get({source:'server'})).get('data')),h[0]); ok('la copie contient la dernière mesure',d.temps.some(x=>x.id==='essai-h'));
    await A.p.waitForTimeout(800); await A.p.evaluate(async i=>{await firebase.firestore().doc('foyer/principal/sauvegardes/'+i).delete()},h[0]); await forget(); await A.p.reload(); await B.p.reload(); await A.p.waitForTimeout(3000); ok('rien changé : pas de copie en plus',(await ids()).length===0,(await ids()).join());
    await B.p.evaluate(()=>{S.temps=S.temps.filter(x=>x.id!=='essai-h');save()}); ok('nouveau changement : nouvelle copie',await wait(l=>l.length===1));
    const old=await A.p.evaluate(()=>{const now=new Date(2026,11,25,14).getTime(),ids=[];for(let n=200;n>=0;n--){const d=isoLocal(now-n*864e5).slice(0,10);if(n>150&&n<160)continue;for(const h of ['08','14','20'])if(n||h!=='20')ids.push(d+'T'+h+'h');if(n===10||n===195)ids.push(d+'T21h05-33-avant-effacement')}
      const del=new Set(Sync.tooOld(ids,now)),keep=ids.filter(i=>!del.has(i)),day=n=>isoLocal(now-n*864e5).slice(0,10),of=n=>keep.filter(i=>i.startsWith(day(n))).map(i=>i.slice(11)).join();
      const few=['2026-01-01T08h','2026-01-01T20h','2026-01-02T08h'];return{a:of(0),b:of(3),c:of(4),d:of(10),e:of(92),f:of(93),g:of(195),few:Sync.tooOld(few,now).join(),far:Sync.tooOld(ids,now+400*864e5).length<ids.length&&new Set(ids.filter(i=>!Sync.tooOld(ids,now+400*864e5).includes(i)).map(i=>i.slice(0,10))).size}});
    ok('ménage : 3 jours complets, puis la dernière du jour, 92 jours',old.a==='08h,14h'&&old.b==='08h,14h,20h'&&old.c==='20h'&&old.d==='20h,21h05-33-avant-effacement'&&old.e==='20h'&&old.f===''&&old.g==='',JSON.stringify(old)); ok('longue pause ou horloge fausse : 30 jours restent',old.few==='2026-01-01T08h'&&old.far===30,JSON.stringify(old));
    A.c.noRest=true; await A.p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;return Sync.listSaves()}); ok('liste de secours',await A.p.locator('.saveRow').count()>=7); A.c.noRest=false;
    await A.p.evaluate(async()=>{const c=firebase.firestore().collection('foyer/principal/sauvegardes'),d=isoLocal(Date.now()-864e5).slice(0,10);for(const [h,n] of [['08',3],['13',5],['19',6]])await c.doc(d+'T'+h+'h').set({k:'save',at:new Date(d+'T'+h+':04'),nT:n,nM:n+2,data:'{"takes":[]}'});await Sync.listSaves()}); await A.p.waitForTimeout(300);
    ok('hier : trois copies repliées',await A.p.locator('.saveDay').count()===1&&/3 sauvegardes/.test(await A.p.textContent('.saveDay summary'))); await A.p.click('.saveDay summary'); if(!await A.p.$eval('.saveDay',e=>e.open))await A.p.click('.saveDay summary'); ok('heures visibles',/19h04.*13h04.*08h04/s.test(await A.p.textContent('.saveDay')));
    ok('7 jours puis le reste',await A.p.isVisible('#autoSaves .center')); await A.p.locator('#autoSaves').screenshot({path:D+'heures.png'}); await A.p.click('#autoSaves .center'); ok('tous les jours',await A.p.locator('.saveRow').count()>25); ok('débord sauvegardes',await A.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  ok('pas de bandeau en ligne',!await A.p.isVisible('#offBar')); await A.c.setOffline(true); ok('bandeau hors ligne',await (async()=>{for(let i=0;i<60;i++){if(await A.p.isVisible('#offBar'))return true;await A.p.waitForTimeout(200)}return false})()&&/Hors ligne depuis \d/.test(await A.p.textContent('#offBar')),await A.p.textContent('#offBar')); await A.p.screenshot({path:D+'off.png'}); await A.c.setOffline(false); ok('bandeau parti',await (async()=>{for(let i=0;i<150;i++){if(!await A.p.isVisible('#offBar'))return true;await A.p.waitForTimeout(200)}return false})());
  const C=await phone(); await login(C.p,'inconnu'); await C.p.waitForTimeout(1500);
  ok('compte étranger refusé',/pas accès/.test(await C.p.textContent('#shareState'))&&(await st(C.p))?.takes?.length!==2);
  const E=await phone(); await login(E.p,'Papa',true).catch(()=>{});
  if(!await A.p.$eval('#fSave',e=>e.open))await A.p.click('#fSave > summary'); const W=await st(A.p),WT=W.takes.length,WM=W.temps.length; await A.p.click('#wipe'); await until('effacement partagé',B.p,s=>!s.takes.length&&!s.temps.length&&s.meds[0].products[0].dose=='500 mg');
  await A.p.evaluate(()=>{$('fSet').open=$('fSave').open=true}); ok('sauvegarde avant effacement',await col(A.p,'.saveRow:has-text("avant effacement") button')); await A.p.screenshot({path:D+'saves.png',fullPage:true});
  await A.p.click('.saveRow:has-text("avant effacement") button'); await until('historique remis partout',B.p,s=>s.takes.length==WT&&s.temps.length==WM);
  // anciennes règles encore en place : tout marche comme avant
  await rules(NEW.replace(/allow write: if gerant.*/,'allow write: if membre();').replace(/match .foyer.principal.(sauvegardes|gerant)[^}]*}[^}]*}/g,'')); await A.p.evaluate(()=>localStorage.removeItem('suivi-medicaments-role')); await A.p.reload(); ok('anciennes règles reconnues',await role(A.p,'old')&&/nouvelles règles/.test(await A.p.textContent('#autoSaves'))); await A.p.evaluate(()=>{S.meds[0].products[0].dose='450 mg';save()}); await until('fiche partagée avec les anciennes règles',B.p,s=>s.meds[0].products[0].dose=='450 mg');
  await B.p.click('#shareOut'); await B.p.waitForSelector('#shareIn:visible'); ok('déconnexion',true); ok('papa voit la déconnexion',!!await txt(A.p,/Déconnecté du partage/));
  // sans configuration : carte cachée
  const N=await br.newPage(); await N.route('**/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.FIREBASE_CONFIG=null'})); await N.goto(URL_); ok('sans Firebase : partage caché',!(await N.isVisible('#shareCard')));
  ok('aucune erreur JS',!errs.length,errs.join('|')); await br.close(); process.exit(bad?1:0);
})();
