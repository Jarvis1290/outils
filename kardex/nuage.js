/* ===== SAUVEGARDE EN LIGNE (Firebase) : fichier identique dans Kardex et Planning Horaire =====
   - Un seul projet Firebase, un espace par app : apps/kardex et apps/planning. Le suivi des médicaments a le sien, à part.
   - On se connecte une fois avec Google. L'accès est protégé par les règles Firestore (un seul compte), pas par les valeurs ci-dessous, qui sont publiques.
   - Une sauvegarde part toute seule quand les données ont changé. Elle ne se modifie jamais ; les anciennes s'éclaircissent avec le temps (menage).
   - Photos : rangées par empreinte, une seule fois, en morceaux de moins de 1 Mo.
   Nuage.init({ app, cle, version, lire, resume, valider, vide, remplacer, message, icone, photos? }) ; Nuage.carte(element) ; Nuage.recent() */
window.Nuage = (() => {
  const CONFIG = {
    apiKey: "AIzaSyCIDZ3MwbMM9a65nfuQYIEf1ytBHMs-Fmg",
    authDomain: "atelier-sauvegardes-d756f.firebaseapp.com",
    projectId: "atelier-sauvegardes-d756f",
    storageBucket: "atelier-sauvegardes-d756f.firebasestorage.app",
    messagingSenderId: "773081677168",
    appId: "1:773081677168:web:7bd631b2a3091be5f3e3b5"
  };
  const LIE = "atelier-nuage"; // « ce téléphone est connecté » : partagé par les deux apps, comme la connexion Google
  const MORCEAU = 900000, JOUR = 864e5, ATTENTE = 5 * 60e3, PLACE = 1024 ** 3;
  let C = null, E = {}, user = null, sdk = null, pret = false, occupe = false, erreur = "", etape = "", bilan = "", boite = null, liste = null;
  const p2 = n => String(n).padStart(2, "0");
  const ech = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dateFr = t => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const mo = n => (n / 1048576).toFixed(n < 1e7 ? 1 : 0).replace(".", ",") + " Mo";
  const garder = () => { try { localStorage.setItem(C.cle + "-nuage", JSON.stringify(E)); } catch (e) {} };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const sha = async b => hex(await crypto.subtle.digest("SHA-256", b)).slice(0, 32);
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // ---- Firestore, par son adresse web : pas besoin de charger sa grosse bibliothèque ----
  const BASE = () => `https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/apps/${C.app}/`;
  async function api(methode, chemin, corps, delai = 30000) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), delai);
    try {
      const jeton = await user.getIdToken();
      const r = await fetch(BASE() + chemin, { method: methode, signal: stop.signal, headers: { Authorization: "Bearer " + jeton, ...(corps ? { "Content-Type": "application/json" } : {}) }, body: corps ? JSON.stringify(corps) : undefined });
      if (r.ok) return await r.json();
      const e = new Error("firestore " + r.status); e.code = r.status; throw e;
    } finally { clearTimeout(t); }
  }
  const creer = (dossier, id, fields, delai) => api("POST", `${dossier}?documentId=${id}`, { fields }, delai).catch(e => { if (e.code !== 409) throw e; }); // 409 : déjà là, rien à refaire
  const effacer = (dossier, id) => api("DELETE", `${dossier}/${id}`);
  async function lister(dossier, champs) {
    const l = []; let suite = "";
    do {
      const r = await api("GET", `${dossier}?pageSize=300${champs.map(c => "&mask.fieldPaths=" + c).join("")}${suite ? "&pageToken=" + encodeURIComponent(suite) : ""}`);
      (r.documents || []).forEach(d => l.push({ id: d.name.split("/").pop(), f: d.fields || {} })); suite = r.nextPageToken;
    } while (suite);
    return l;
  }
  const txt = v => ({ stringValue: String(v) }), nb = v => ({ integerValue: String(v) });
  function b64(u) { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }
  function deb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  const flux = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());

  // ---- photos : [{…fiche, taille, sha}] ; l'empreinte est gardée tant que la photo ne change pas ----
  async function fiches() {
    if (!C.photos) return [];
    const vu = E.sha || {}, neuf = {}, l = [];
    for (const p of await C.photos.fiches()) {
      let k = vu[p.id];
      if (!k || k[0] !== p.taille) { try { k = [p.taille, await sha(await (await C.photos.blob(p.id)).arrayBuffer())]; } catch (e) { continue; } }
      neuf[p.id] = k; l.push({ ...p, sha: k[1] });
    }
    E.sha = neuf; return l;
  }

  // ---- envoi ----
  const signe = (s, ph) => { let h = 2166136261; s += ph; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length; };
  const signePh = () => C.photos ? C.photos.signe() || "" : "";
  const change = () => { try { if (C.photos && C.photos.signe() == null) return false; return signe(JSON.stringify(C.lire()), signePh()) !== E.h; } catch (e) { return false; } };
  async function envoyer(ph) {
    const d = C.lire(), h = signe(JSON.stringify(d), signePh()), t = new Date(), gz = typeof CompressionStream === "function";
    let u = new TextEncoder().encode(JSON.stringify({ donnees: d, photos: ph })); if (gz) u = await flux(u, new CompressionStream("gzip"));
    if (u.length > 1e6) throw Object.assign(new Error("trop gros"), { code: "gros" });
    await creer("sauvegardes", t.toISOString().replace(/\D/g, "") + "-" + E.dev, { t: txt(t.toISOString()), r: txt(C.resume(d)), v: txt(C.version), dev: txt(E.dev), sur: txt(/iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "ordinateur"),
      n: nb(ph.length), gz: { booleanValue: gz }, z: { bytesValue: b64(u) }, refs: { arrayValue: { values: ph.map(p => txt(p.sha)) } } });
    E.h = h; E.t = t.toISOString(); liste = null; garder();
  }
  const mobile = () => navigator.connection && navigator.connection.type === "cellular";
  async function envoyerPhotos(ph, main) {
    const s = signePh();
    if (!main && E.phs === s && Date.now() - (E.pht || 0) < JOUR) return;
    const la = await lister("photos", ["t", "k", "n"]), par = new Map(); let total = 0;
    la.forEach(x => { const [k, i] = x.id.split("_"), o = par.get(k) || { k: +x.f.k?.integerValue, v: new Set() }; o.v.add(+i); par.set(k, o); total += +x.f.n?.integerValue || 0; });
    const uniques = [...new Map(ph.map(p => [p.sha, p])).values()], manque = uniques.filter(p => { const o = par.get(p.sha); return !o || o.v.size < o.k; });
    E.oct = total; E.la = uniques.length - manque.length; E.nb = uniques.length; E.att = ""; garder();
    if (manque.length && !main && mobile()) { E.att = "wifi"; garder(); return; } // jamais les photos sur les données mobiles sans le demander
    for (const p of manque) {
      if (total + p.taille > PLACE * .95) { E.att = "plein"; break; }
      etape = `Photos : ${E.la + 1} sur ${E.nb}…`; dessiner();
      const b = await C.photos.blob(p.id), k = Math.max(1, Math.ceil(b.size / MORCEAU)), deja = par.get(p.sha)?.v || new Set();
      for (let i = 0; i < k; i++) {
        if (deja.has(i)) continue;
        const u = new Uint8Array(await b.slice(i * MORCEAU, (i + 1) * MORCEAU).arrayBuffer());
        await creer("photos", `${p.sha}_${i}`, { t: txt(new Date().toISOString()), k: nb(k), n: nb(u.length), b: { bytesValue: b64(u) } }, 180000); total += u.length;
      }
      E.la++; E.oct = total; garder();
    }
    if (!E.att) { E.phs = s; E.pht = Date.now(); }
    garder();
  }

  // ---- ménage, une fois par jour : tout pendant 2 jours, puis une par jour pendant 2 mois, puis une par mois pendant 1 an ; la dernière de chaque téléphone reste toujours ----
  const plusRiche = l => l.filter(x => x.n > 0).sort((a, b) => b.n - a.n || b.t.localeCompare(a.t))[0];
  function aGarder(l, maintenant) {
    const vus = new Set(), der = new Set(), ok = new Set(), riche = plusRiche(l);
    if (riche) ok.add(riche.id); // celle qui connaît le plus de photos ne part jamais : si un téléphone perd les siennes, elles restent en ligne
    [...l].sort((a, b) => b.t.localeCompare(a.t)).forEach(x => {
      const age = maintenant - Date.parse(x.t); let garde = age < 2 * JOUR;
      if (!der.has(x.dev)) { der.add(x.dev); garde = true; }
      const c = x.dev + (age < 60 * JOUR ? x.t.slice(0, 10) : x.t.slice(0, 7));
      if (age >= 2 * JOUR && age < 365 * JOUR && !vus.has(c)) garde = true;
      if (garde) { vus.add(c); ok.add(x.id); }
    });
    return ok;
  }
  async function menage() {
    if (Date.now() - (E.men || 0) < JOUR) return;
    const l = (await lister("sauvegardes", ["t", "dev", "refs", "n"])).map(x => ({ id: x.id, n: +x.f.n?.integerValue || 0, t: x.f.t.stringValue, dev: x.f.dev.stringValue, refs: (x.f.refs?.arrayValue?.values || []).map(v => v.stringValue) }));
    const ok = aGarder(l, Date.now());
    for (const x of l) if (!ok.has(x.id)) await effacer("sauvegardes", x.id);
    if (C.photos && ok.size) { // une photo ne part que si plus aucune sauvegarde gardée ne la connaît, et jamais avant 7 jours
      const refs = new Set(l.filter(x => ok.has(x.id)).flatMap(x => x.refs));
      for (const p of await lister("photos", ["t"])) if (!refs.has(p.id.split("_")[0]) && Date.now() - Date.parse(p.f.t.stringValue) > 7 * JOUR) await effacer("photos", p.id);
    }
    E.men = Date.now(); garder();
  }

  const MOTS = { 401: "Connexion expirée. Reconnecte-toi.", 403: "Ce compte Google n'a pas accès. Connecte-toi avec le bon compte.", 429: "Limite gratuite du jour atteinte. Ça reprendra demain tout seul.", place: "Mémoire du téléphone pleine. Fais de la place, puis touche « Récupérer les photos ».", gros: "Données trop grosses pour la sauvegarde en ligne. Utilise le fichier Drive." };
  const dire = e => { console.warn("nuage", e.code || e.name); return MOTS[e.code] || (navigator.onLine ? (/^Télé|^Rech|Garde/.test(etape) ? "Téléchargement interrompu. Réessaie, ça reprend où ça s'est arrêté." : "Envoi interrompu. Ça réessaiera tout seul.") : "Pas de réseau. Ça partira dès qu'il revient."); };
  const perdu = () => !!(C.photos && E.nb > 0 && C.photos.signe() === "");
  async function sync(main) {
    if (!user || occupe) return;
    if (!navigator.onLine) { if (main) { erreur = "Pas de réseau. Ça partira dès qu'il revient."; dessiner(); } return; }
    if (C.photos && C.photos.signe() == null) { if (!main) setTimeout(() => sync(), 5000); return; } // photos pas encore lues
    if (!main && C.vide(C.lire()) && !signePh()) return; // téléphone neuf : on n'envoie pas une app vide
    if (perdu()) { // les photos ont disparu de ce téléphone : on n'envoie pas une sauvegarde sans photos à leur place
      if (!main) { dessiner(); return; }
      if (!confirm(`Ce téléphone n'a plus aucune photo, alors qu'il en avait ${E.nb}.\n\nPour les retrouver : Annuler, puis « Récupérer les photos ».\n\nSauvegarder quand même sans photos ?`)) return;
    }
    occupe = true; erreur = ""; bilan = ""; etape = "Envoi…"; dessiner();
    try {
      const ph = await fiches(); garder();
      if (main || change()) await envoyer(ph);
      if (C.photos) await envoyerPhotos(ph, main);
      etape = ""; await menage();
      if (main) C.message("Sauvegarde en ligne faite");
    } catch (e) { erreur = dire(e); if (main) C.message(erreur, true); }
    occupe = false; etape = ""; dessiner();
  }

  // ---- photos : va chercher en ligne celles qui manquent dans le téléphone, n'en efface aucune ----
  async function lireUne(id) {
    const f = (await api("GET", "sauvegardes/" + id)).fields; let u = deb64(f.z.bytesValue);
    if (f.gz.booleanValue) u = await flux(u, new DecompressionStream("gzip"));
    return JSON.parse(new TextDecoder().decode(u));
  }
  async function ramener(l) {
    const la = new Set((await C.photos.fiches()).map(q => q.id)), a = l.filter(q => !la.has(q.id)); let n = 0, rate = 0;
    try {
      for (const q of a) {
        etape = `Photos : ${n + rate + 1} sur ${a.length}… Garde l'app ouverte.`; dessiner(); let b;
        try {
          const bouts = []; let k = 1;
          for (let i = 0; i < k; i++) { const d = (await api("GET", `photos/${q.sha}_${i}`, null, 180000)).fields; k = +d.k.integerValue; bouts.push(deb64(d.b.bytesValue)); }
          b = new Blob(bouts, { type: q.type || "image/jpeg" }); if (await sha(await b.arrayBuffer()) !== q.sha) throw Object.assign(new Error("abîmée"), { code: 404 });
        } catch (e) { if (e.code !== 404) throw e; rate++; continue; }
        try { await C.photos.ajouter(q, b); n++; } catch (e) { throw Object.assign(new Error("place"), { code: "place" }); }
      }
    } finally { if (n) C.photos.fini(n); }
    const s = x => x > 1 ? "s" : "";
    return { n, rate, dit: a.length ? `${n} photo${s(n)} remise${s(n)}${rate ? `, ${rate} jamais arrivée${s(rate)} en ligne (essaie avec le fichier Drive)` : ""}` : `les ${l.length} photos sont déjà dans ce téléphone` };
  }
  async function recuperer() {
    if (occupe) return;
    occupe = true; erreur = ""; bilan = ""; etape = "Recherche des photos…"; dessiner();
    try {
      await charger(); const x = plusRiche(liste);
      if (!x) bilan = "Aucune photo n'est en ligne. Essaie avec ton dernier fichier Drive : Importer, plus bas.";
      else { const r = await ramener((await lireUne(x.id)).photos || []); bilan = `Sauvegarde du ${dateFr(x.t)} : ${r.dit}.`; }
      C.message(bilan);
    } catch (e) { erreur = e.code ? dire(e) : "Téléchargement interrompu. Réessaie."; C.message(erreur, true); }
    occupe = false; etape = ""; dessiner();
  }

  // ---- remettre une sauvegarde ----
  async function charger() {
    liste = (await lister("sauvegardes", ["t", "r", "v", "sur", "n"])).map(x => ({ id: x.id, t: x.f.t.stringValue, r: x.f.r?.stringValue || "", sur: x.f.sur?.stringValue || "", n: +x.f.n?.integerValue || 0 })).sort((a, b) => b.t.localeCompare(a.t));
  }
  async function remettre(x) {
    if (occupe) return;
    if (!confirm(`Remettre la sauvegarde du ${dateFr(x.t)} ?\n(${x.r})\n\nTes données actuelles seront gardées dans « Copies avant import ».${C.photos ? " Aucune photo n'est effacée." : ""}`)) return;
    occupe = true; erreur = ""; bilan = ""; etape = "Téléchargement…"; dessiner();
    try {
      const p = await lireUne(x.id), non = C.valider(p.donnees); if (non) throw Object.assign(new Error(non), { code: "abime" });
      if (!C.remplacer(p.donnees, "sauvegarde en ligne du " + dateFr(x.t))) { occupe = false; etape = ""; dessiner(); return; }
      bilan = "Sauvegarde remise."; let rate = 0;
      if (C.photos) {
        if ((p.photos || []).length) { const r = await ramener(p.photos); rate = r.rate; bilan = `Sauvegarde remise : ${r.dit}.`; }
        else bilan = "Sauvegarde remise. Elle ne contient aucune photo" + (plusRiche(liste || []) ? " : touche « Récupérer les photos »." : ".");
      }
      C.message(bilan, !!rate);
    } catch (e) { erreur = e.code === "abime" ? "Sauvegarde illisible : rien n'a été changé." : e.code ? dire(e) : "Téléchargement interrompu. Réessaie."; C.message(erreur, true); }
    occupe = false; etape = ""; dessiner();
  }

  // ---- connexion ----
  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("script")); }; document.head.append(s); });
  function demarrer() {
    return sdk || (sdk = (async () => {
      await script("lib/firebase-app-compat.js"); await script("lib/firebase-auth-compat.js");
      firebase.initializeApp(CONFIG);
      firebase.auth().onAuthStateChanged(u => {
        user = u; pret = true; liste = null; erreur = "";
        try { u ? localStorage.setItem(LIE, "1") : localStorage.removeItem(LIE); } catch (e) {}
        dessiner(); if (u) setTimeout(() => sync(), 2500);
      });
    })().catch(() => { sdk = null; dessiner(); }));
  }
  async function connecter() {
    try { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); await firebase.auth().signInWithPopup(p); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code)) { erreur = e.code === "auth/popup-blocked" ? "Le téléphone a bloqué la fenêtre de connexion. Autorise-la puis réessaie." : navigator.onLine ? "La connexion n'a pas marché. Réessaie." : "Il faut du réseau pour se connecter."; console.warn(e.code); dessiner(); } }
  }

  // ---- carte dans Paramètres ----
  function dessiner() {
    if (!boite || !boite.isConnected) return;
    const ouvert = boite.querySelector("details")?.open, i = C.icone || "☁️";
    let h = `<div class="sv-carte"><div class="sv-titre">${i} Sauvegarde en ligne</div>`;
    if (!user) h += `<div class="sv-aide">Tu te connectes une fois, pour Kardex et Planning. Ensuite tout part tout seul quand tu changes quelque chose${C.photos ? ", photos comprises" : ""}.</div>
      ${erreur ? `<div class="sv-info nu-err">${ech(erreur)}</div>` : ""}<div class="sv-btns"><button type="button" class="sv-btn sv-save" data-nu="in"${pret ? "" : " disabled"}>${pret ? "Se connecter avec Google" : navigator.onLine ? "Un instant…" : "Pas de réseau"}</button></div>`;
    else {
      h += `<div class="sv-info">Dernière : <b>${E.t ? dateFr(E.t) : "pas encore"}</b>${occupe ? "" : E.t && !change() ? " · à jour" : " · des changements à envoyer"}</div>`;
      if (C.photos && E.nb != null) h += `<div class="sv-info">Photos : <b>${E.la} sur ${E.nb}</b> en ligne · ${mo(E.oct || 0)} sur 1 Go${E.att === "wifi" ? ". Le reste attend le Wi-Fi, ou touche Sauvegarder." : E.att === "plein" ? ". Place gratuite pleine : les autres restent dans le fichier Drive." : ""}</div>`;
      if (perdu()) h += `<div class="sv-info nu-err">Ce téléphone n'a plus ses photos (il en avait ${E.nb}). Touche « Récupérer les photos ».</div>`;
      if (bilan) h += `<div class="sv-info" role="status"><b>${ech(bilan)}</b></div>`;
      if (etape) h += `<div class="sv-info" role="status">${ech(etape)}</div>`; if (erreur) h += `<div class="sv-info nu-err">${ech(erreur)}</div>`;
      h += `<div class="sv-btns"><button type="button" class="sv-btn sv-save" data-nu="save"${occupe ? " disabled" : ""}>Sauvegarder maintenant</button>${C.photos ? `<button type="button" class="sv-btn" data-nu="ph"${occupe ? " disabled" : ""}>Récupérer les photos</button>` : ""}</div>
        <details class="sv-copies"${ouvert ? " open" : ""}><summary>Remettre une sauvegarde</summary>${!liste ? `<div class="sv-aide">${navigator.onLine ? "Chargement…" : "Il faut du réseau."}</div>` : !liste.length ? `<div class="sv-aide">Aucune pour l'instant.</div>`
        : `<select class="sv-choix" aria-label="Sauvegarde à remettre">${liste.map(x => `<option value="${x.id}">${dateFr(x.t)} · ${ech(x.sur)} · ${ech(x.r)}${C.photos ? ` · ${x.n} photo${x.n > 1 ? "s" : ""}` : ""}</option>`).join("")}</select><div class="sv-btns" style="margin-top:8px"><button type="button" class="sv-btn" data-nu="rem"${occupe ? " disabled" : ""}>Remettre celle-ci</button></div>`}</details>
        <div class="sv-aide">Compte : ${ech(user.email)} <button type="button" class="nu-lien" data-nu="out">Se déconnecter</button></div>`;
    }
    const choix = boite.querySelector("select")?.value; boite.innerHTML = h + "</div>";
    const s = boite.querySelector("select"); if (s && choix && liste.some(x => x.id === choix)) s.value = choix;
    const det = boite.querySelector("details"), voir = () => { if (det.open && !liste && user && navigator.onLine) charger().then(dessiner, e => { erreur = dire(e); det.open = false; dessiner(); }); };
    if (det) { det.ontoggle = voir; if (ouvert) voir(); }
    boite.onclick = e => {
      const b = e.target.closest("[data-nu]"); if (!b) return; const a = b.dataset.nu;
      if (a === "in") connecter(); else if (a === "save") sync(true); else if (a === "ph") recuperer();
      else if (a === "rem") { const x = liste.find(y => y.id === boite.querySelector("select").value); if (x) remettre(x); }
      else if (a === "out" && confirm("Se déconnecter de la sauvegarde en ligne ?\n\nÇa vaut pour Kardex et Planning sur ce téléphone. Rien n'est effacé, mais plus rien ne part tout seul.")) firebase.auth().signOut();
    };
  }
  function carte(el) { boite = el; el.classList.add("nu"); demarrer(); dessiner(); requestAnimationFrame(dessiner); }

  function init(cfg) {
    C = cfg; try { E = JSON.parse(localStorage.getItem(C.cle + "-nuage")) || {}; } catch (e) {}
    if (!E.dev) { E.dev = Math.random().toString(36).slice(2, 8); garder(); }
    const s = document.createElement("style"); s.textContent = ".nu{margin-bottom:12px}.nu-err{color:#c0392b;font-weight:700;opacity:1!important}.nu [disabled]{opacity:.55}.nu-lien{background:none;border:0;color:inherit;font:inherit;text-decoration:underline;min-height:48px;padding:0 8px;cursor:pointer}.nu .sv-choix{min-height:48px;font-size:16px;max-width:100%;background:transparent;color:inherit;border:1.5px solid currentColor;border-radius:4px}.nu .sv-choix option{color:#1b1b1a;background:#fff}"; document.head.append(s);
    let lie = false; try { lie = localStorage.getItem(LIE) === "1"; } catch (e) {}
    if (lie) (document.readyState === "complete" ? Promise.resolve() : new Promise(r => addEventListener("load", r))).then(() => pause(1500)).then(demarrer);
    setInterval(() => { if (user && !occupe && document.visibilityState === "visible" && Date.now() - Date.parse(E.t || 0) > ATTENTE && change()) sync(); }, 60000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && user && change()) sync(); });
    addEventListener("online", () => { if (lie || user) demarrer(); dessiner(); if (user) sync(); }); addEventListener("offline", dessiner);
  }
  // vrai si tout est en ligne depuis moins de 7 jours : le rappel Drive peut se taire
  const recent = () => !!(E.t && Date.now() - Date.parse(E.t) < 7 * JOUR && localStorage.getItem(LIE) === "1");
  return { init, carte, sync, recent, aGarder };
})();
