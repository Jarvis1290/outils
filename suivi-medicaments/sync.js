// Partage entre téléphones (Firebase). Le téléphone garde toujours sa copie ; S.known = dernier état confirmé par le serveur.
// Ce qui diffère de S.known est « à envoyer » : ça survit à une coupure de réseau ou à la fermeture de l'app.
(() => {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg) return;
  const card = $("shareCard"), MEDS_ID = "_medicaments";
  let user = null, col = null, stop = null, ready = false, live = false, error = "", loading = true, sent = new Map(), people = [];
  const fresh = new Set();   // lignes venues de l'autre téléphone, pas encore vues

  // ---- Conversion : une écriture stable pour pouvoir comparer ----
  const enc = {
    take: x => ({ k: "take", med: x.med, at: x.at, dose: x.dose ?? "", by: x.by ?? "" }),
    temp: x => ({ k: "temp", at: x.at, v: x.v, by: x.by ?? "" }),
    meds: l => ({ k: "meds", list: l.map(m => ({ id: m.id, name: m.name, dose: m.dose ?? "", every: m.every, max: m.max, color: m.color })) }),
  };
  const local = () => new Map([...S.takes.map(x => [x.id, JSON.stringify(enc.take(x))]), ...S.temps.map(x => [x.id, JSON.stringify(enc.temp(x))]), [MEDS_ID, JSON.stringify(enc.meds(S.meds))]]);
  const okColor = c => /^var\(--\w+\)$/.test(c) ? c : "var(--soft)";
  function clean(id, d) {   // document reçu -> texte comparable, ou null s'il est inconnu
    if (d.k === "take" && Number.isFinite(d.at)) return JSON.stringify(enc.take({ med: String(d.med), at: d.at, dose: String(d.dose ?? ""), by: String(d.by ?? "") }));
    if (d.k === "temp" && Number.isFinite(d.at) && Number.isFinite(d.v)) return JSON.stringify(enc.temp({ at: d.at, v: d.v, by: String(d.by ?? "") }));
    if (id === MEDS_ID && Array.isArray(d.list) && d.list.length) return JSON.stringify(enc.meds(d.list.map(m => ({ id: String(m.id), name: String(m.name || "?"), dose: String(m.dose ?? ""), every: +m.every || 6, max: +m.max || 4, color: okColor(m.color) }))));
    return null;
  }
  function pending() {      // id -> texte, ou null pour une suppression
    const known = new Map(Object.entries(S.known ?? {})), now = local(), out = new Map();
    for (const [id, t] of now) if (known.get(id) !== t) out.set(id, t);
    for (const id of known.keys()) if (!now.has(id)) out.set(id, null);
    return out;
  }
  function apply(state) {
    const takes = [], temps = [];
    for (const [id, t] of state) { const { k, ...x } = JSON.parse(t);
      if (k === "take") takes.push({ id, ...x, dose: x.dose || undefined, by: x.by || undefined });
      else if (k === "temp") temps.push({ id, ...x, by: x.by || undefined });
      else S.meds = x.list; }
    S.takes = takes; S.temps = temps;
  }

  // ---- Qui est là : une fiche par compte, rangée à côté des entrées (mêmes règles d'accès) ----
  const PRES = "_presence_", stampNow = () => firebase.firestore.FieldValue.serverTimestamp();
  // Un changement est gardé sous une forme neutre, pour s'afficher dans la langue de chaque téléphone.
  const what = json => { const x = JSON.parse(json); return x.k === "temp" ? t("{v} °C de {h}", { v: fmt(x.v), h: clock(x.at) }) : x.k === "take" ? t("{m} de {h}", { m: S.meds.find(m => m.id === x.med)?.name ?? t("une prise"), h: clock(x.at) }) : t("les réglages des médicaments"); };
  const toEvent = (list, before) => { // list : [id, texte ou null] ; before : état d'avant
    if (list.length !== 1) return { n: list.length };
    const [id, now] = list[0]; return now === null ? { act: "a supprimé {q}", x: before[id] } : { act: before[id] || id === MEDS_ID ? "a modifié {q}" : "a noté {q}", x: now };
  };
  const describe = ev => ev.x ? t(ev.act, { q: what(ev.x) }) : t("a fait {n} changements", { n: ev.n });
  // Texte du dernier changement ; « last » (français) reste lu et écrit pour un téléphone pas encore à jour.
  function lastText(p) { try { if (p.ev?.last === p.last) return describe(p.ev); } catch {} return p.last; }
  const me = more => ({ k: "presence", name: S.me || user.email, email: user.email, ...more });
  const beat = (on = document.visibilityState === "visible") => { if (ready && user && navigator.onLine) return col.doc(PRES + user.uid).set(me({ on, out: false, seen: stampNow() }), { merge: true }).catch(e => console.warn("présence", e.code)); };
  // Une couleur par personne, la même sur tous les téléphones. Le premier connecté est bleu azur, le suivant violet.
  const COLORS = ["azur", "violet"];
  function colorPeople() {
    const used = new Set(), map = {};
    for (const p of [...people].sort((a, b) => !!b.c - !!a.c || (a.uid < b.uid ? -1 : 1))) {
      p.color = COLORS.includes(p.c) && !used.has(p.c) ? p.c : COLORS.find(c => !used.has(c)) ?? "";
      used.add(p.color); if (p.color) map[p.name] = p.color;
    }
    if (people.length && JSON.stringify(map) !== JSON.stringify(S.colors ?? {})) { S.colors = map; return true; }
  }
  function claimColor() {
    const mine = people.find(p => p.uid === user.uid); if (mine?.c) return;
    const c = COLORS.find(c => !people.some(p => p.uid !== user.uid && p.color === c));
    if (c) col.doc(PRES + user.uid).set(me({ c }), { merge: true }).catch(() => {});
  }
  $("shareSwap").onclick = () => {
    if (!navigator.onLine) return toast(t("Il faut internet pour changer les couleurs"));
    const b = firebase.firestore().batch(); people.filter(p => p.color).forEach(p => b.set(col.doc(PRES + p.uid), { c: COLORS[1 - COLORS.indexOf(p.color)] }, { merge: true }));
    b.commit().catch(fail);
  };
  setInterval(() => { if (document.visibilityState === "visible") { beat(true); drawPeople(); } }, 60000);
  document.addEventListener("visibilitychange", () => { const on = document.visibilityState === "visible"; beat(on); if (!on) { fresh.clear(); render(); } else drawPeople(); });
  function when(ms) { const n = Date.now(), d = dayName(ms); return n - ms < 60000 ? t("à l'instant") : t(d === dayName(n) ? "aujourd'hui à {h}" : d === dayName(n - DAY) ? "hier à {h}" : "le {j} à {h}", { h: clock(ms), j: shortDay(ms).toLowerCase() }); }
  // Lignes notées avant le partage : sans nom. La personne qui les a mises peut se les attribuer.
  const unnamed = () => [...S.takes, ...S.temps].filter(x => !x.by);
  $("shareMine").onclick = () => {
    const n = unnamed().length; if (!n || !confirm(t("Mettre ton nom ({p}) et ta couleur sur les lignes sans nom ({n}) ?", { p: S.me, n }))) return;
    unnamed().forEach(x => { x.by = S.me; }); save(); toast(t("C'est à ton nom"));
  };
  function drawPeople() {
    const free = user && ready ? unnamed().length : 0;
    $("shareMine").hidden = !free; $("shareMine").textContent = tn(free, "La ligne sans nom est à moi", "Les {n} lignes sans nom sont à moi");
    $("shareSwap").hidden = !(user && ready && live && people.filter(p => p.color).length === 2);
    const list = user && ready ? [...people].sort((a, b) => (b.uid === user.uid) - (a.uid === user.uid)) : [];
    $("sharePeople").innerHTML = list.map(p => {
      const mine = p.uid === user.uid, on = !p.out && (mine ? live && navigator.onLine : p.on && Date.now() - p.seen < 150000);
      return `<div class="person ${p.color || ""}"><span class="live ${on ? "on" : ""}"></span><div class="grow"><b>${esc(p.name)}</b>${mine ? " " + t("(toi)") : ""}<div class="sub">${esc(p.email)}</div>
        <div>${p.out ? t("Déconnecté du partage") : on ? t(mine ? "Connecté" : "Connecté, app ouverte maintenant") : mine ? t("Hors ligne") : t("Connecté, vu {q}", { q: when(p.seen) })}</div>
        ${p.last ? `<div class="sub">${esc(lastText(p).replace(/^./, c => c.toUpperCase()))} (${when(p.lastAt)})</div>` : ""}</div></div>`;
    }).join("") + (list.length === 1 ? `<p class="note">${t("Personne d'autre ne s'est encore connecté.")}</p>` : "");
  }

  // ---- Envoi et réception ----
  async function push() {
    if (!ready) return draw();
    const todo = [...pending()].filter(([id, t]) => !sent.has(id) || sent.get(id) !== t);
    draw();
    const ev = todo.length ? toEvent(todo, S.known) : null, last = ev && inFrench(() => describe(ev));
    for (let i = 0; i < todo.length; i += 400) {
      const part = todo.slice(i, i + 400), b = firebase.firestore().batch();
      for (const [id, t] of part) { sent.set(id, t); t === null ? b.delete(col.doc(id)) : b.set(col.doc(id), JSON.parse(t)); }
      b.set(col.doc(PRES + user.uid), me({ last, ev: { ...ev, last }, lastAt: stampNow(), on: document.visibilityState === "visible", out: false, seen: stampNow() }), { merge: true });
      b.commit().catch(e => { part.forEach(([id, t]) => { if (sent.get(id) === t) sent.delete(id); }); fail(e); });
    }
  }
  function receive(snap) {
    live = !snap.metadata.fromCache;
    // On n'utilise que l'état confirmé : jamais un état partiel, qui ferait croire à des suppressions.
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return draw();
    const remote = new Map(); people = [];
    snap.forEach(d => { const x = d.data();
      if (d.id.startsWith(PRES)) { people.push({ uid: d.id.slice(PRES.length), name: String(x.name || "?"), email: String(x.email || ""), on: !!x.on, out: !!x.out, seen: x.seen?.toMillis?.() ?? 0, last: x.last ? String(x.last) : "", ev: x.ev, lastAt: x.lastAt?.toMillis?.() ?? 0, c: x.c }); return; }
      const t = clean(d.id, x); if (t) remote.set(d.id, t); });
    error = ""; const recolored = colorPeople();
    const before = S.known ?? {}, ids = new Set([...Object.keys(before), ...remote.keys()]), changed = [...ids].filter(id => before[id] !== remote.get(id));
    if (ready && !changed.length && !pending().size) return recolored ? save() : draw();   // seule la présence a bougé
    // Ce qui a changé ailleurs que sur ce téléphone.
    const here = local(), news = S.linked ? changed.filter(id => here.get(id) !== remote.get(id)).map(id => [id, remote.get(id) ?? null]) : [];
    if (!S.linked) {        // première connexion : on réunit les deux historiques, les réglages déjà partagés gagnent
      S.known = {}; S.linked = true;
      if (remote.has(MEDS_ID)) {
        const shared = JSON.parse(remote.get(MEDS_ID)).list; S.meds = [...shared, ...S.meds.filter(m => !shared.some(o => o.id === m.id))];
        S.known[MEDS_ID] = remote.get(MEDS_ID);
      }
    }
    const mine = pending(), state = new Map(remote);
    for (const [id, t] of mine) t === null ? state.delete(id) : state.set(id, t);
    if (!state.has(MEDS_ID)) state.set(MEDS_ID, JSON.stringify(enc.meds(S.meds)));
    apply(state); S.known = Object.fromEntries(remote);
    const start = !ready; sent = new Map(); ready = true;
    news.forEach(([id, t]) => t && id !== MEDS_ID && fresh.add(id));
    save();                 // garde sur le téléphone, affiche, puis envoie ce qui manque
    if (start) { beat(); claimColor(); }
    if (news.length) { const who = people.filter(p => p.uid !== user?.uid); toast(news.length > 1 || who.length !== 1 ? tn(news.length, "{n} nouveauté reçue", "{n} nouveautés reçues") : who[0].name + " " + describe(toEvent(news, before))); }
  }
  function fail(e) {
    console.warn("partage", e.code || e);
    error = e.code === "permission-denied" ? "Ce compte n'a pas accès au partage." : "Le partage ne répond pas. Tes données restent sur ce téléphone.";
    draw();
  }
  function connect(u) {
    stop?.(); stop = null; ready = live = false; sent = new Map(); people = []; user = u; loading = false; error = "";
    if (u) {
      S.me = (u.displayName || u.email || "").split(/[ @]/)[0];
      stop = col.onSnapshot({ includeMetadataChanges: true }, receive, e => { ready = live = false; stop = null; fail(e); });
    }
    render(); draw();
  }

  // ---- Carte « Partage » ----
  function draw() {
    const n = S.linked ? pending().size : 0;
    $("shareState").textContent = loading ? t("Connexion…") : error ? t(error) : !user ? t("Connecte-toi pour voir les mêmes prises et températures sur les deux téléphones.")
      : !live || !navigator.onLine ? n ? tn(n, "Hors ligne : {n} changement à envoyer.", "Hors ligne : {n} changements à envoyer.") : t("Hors ligne.")
      : t(n ? "Envoi en cours…" : "À jour sur les téléphones connectés.");
    $("shareState").classList.toggle("warn", !!error);
    $("shareWho").textContent = user && !ready ? user.email : ""; drawPeople();
    $("shareIn").hidden = !!user || loading; $("shareOut").hidden = !user;
  }
  $("shareIn").onclick = async () => {
    if (!window.firebase?.auth) return toast(t("Il faut internet pour se connecter"));
    try { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); await firebase.auth().signInWithPopup(p); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code)) { error = e.code === "auth/popup-blocked" ? "Le téléphone a bloqué la fenêtre de connexion. Autorise-la puis réessaie." : "La connexion n'a pas marché. Réessaie."; console.warn(e.code); draw(); } }
  };
  $("shareOut").onclick = async () => {
    if (!confirm(t("Déconnecter ce téléphone du partage ?\nL'historique reste sur ce téléphone, mais ne sera plus mis à jour."))) return;
    // On arrête d'abord l'écoute (sinon une réception remettrait « connecté »), puis on le signale, sans bloquer si le réseau manque.
    stop?.(); stop = null; const was = ready; ready = false;
    if (was && navigator.onLine) await Promise.race([col.doc(PRES + user.uid).set(me({ on: false, out: true, seen: stampNow() }), { merge: true }).catch(() => {}), new Promise(r => setTimeout(r, 2000))]);
    await firebase.auth().signOut();
  };
  window.Sync = { push, draw, on: () => !!S.linked, isNew: id => fresh.has(id) };
  window.addEventListener("online", draw); window.addEventListener("offline", draw);
  card.hidden = false; draw();

  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  (async () => {
    try {
      await script("lib/firebase-app-compat.js");
      await Promise.all([script("lib/firebase-auth-compat.js"), script("lib/firebase-firestore-compat.js")]);
      firebase.initializeApp(cfg);
      col = firebase.firestore().collection("foyer/principal/entrees");
      firebase.auth().onAuthStateChanged(connect);
    } catch (e) { loading = false; fail(e); }
  })();
})();
