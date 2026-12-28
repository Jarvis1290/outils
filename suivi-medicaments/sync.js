// Partage entre téléphones (Firebase). Le téléphone garde toujours sa copie ; S.known = dernier état confirmé par le serveur.
// Ce qui diffère de S.known est « à envoyer » : ça survit à une coupure de réseau ou à la fermeture de l'app.
(() => {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg) return;
  const card = $("shareCard"), MEDS_ID = "_medicaments";
  let user = null, col = null, stop = null, ready = false, live = false, error = "", loading = true, sent = new Map(), people = [];
  // Qui gère les fiches ? C'est la règle Firestore qui le dit (firestore.rules), pas ce fichier : aucune adresse ici.
  // owner : gère les fiches et les sauvegardes ; member : note seulement ; old : anciennes règles, pas encore de différence.
  const ROLE = "suivi-medicaments-role"; let role = null; try { role = JSON.parse(localStorage.getItem(ROLE))?.role ?? null; } catch {}
  async function findRole(u) {
    const may = path => firebase.firestore().doc("foyer/principal/" + path).get({ source: "server" }).then(() => true, e => { if (e.code === "permission-denied") return false; throw e; });
    try {
      const r = await may("gerant/moi") ? "owner" : await may("sauvegardes/essai") ? "member" : "old"; if (user !== u) return;
      const changed = r !== role; role = r; keep(ROLE, JSON.stringify({ uid: u.uid, role }));
      if (changed) { render(); push(); } autoSave(); drawSaves(); if ($("fSave").open) listSaves();
    } catch (e) { console.warn("rôle", e.code); }
  }
  const medLock = () => !S.linked || role === "owner" || role === "old" ? "" : role === "member" ? "Seule la personne qui gère l'app peut modifier les fiches." : "Il faut être connecté au partage pour modifier les fiches.";
  const fresh = new Set();   // lignes venues de l'autre téléphone, pas encore vues

  // ---- Conversion : une écriture stable pour pouvoir comparer ----
  const enc = {
    take: x => ({ k: "take", med: x.med, at: x.at, dose: x.dose ?? "", by: x.by ?? "", ...(x.prod && { prod: x.prod }) }),
    temp: x => ({ k: "temp", at: x.at, v: x.v, by: x.by ?? "" }),
    meds: l => ({ k: "meds", list: l.map(m => m.products ? { id: m.id, name: m.name, every: m.every, max: m.max, color: m.color, old: m.old ?? "", products: m.products.map(p => ({ name: p.name, dose: p.dose ?? "" })) } : { id: m.id, name: m.name, dose: m.dose ?? "", every: m.every, max: m.max, color: m.color }) }),
  };
  const local = () => new Map([...S.takes.map(x => [x.id, JSON.stringify(enc.take(x))]), ...S.temps.map(x => [x.id, JSON.stringify(enc.temp(x))]), [MEDS_ID, JSON.stringify(enc.meds(S.meds))]]);
  const okColor = c => /^var\(--\w+\)$/.test(c) ? c : "var(--soft)";
  function clean(id, d) {   // document reçu -> texte comparable, ou null s'il est inconnu
    if (d.k === "take" && Number.isFinite(d.at)) return JSON.stringify(enc.take({ med: String(d.med), at: d.at, dose: String(d.dose ?? ""), by: String(d.by ?? ""), prod: d.prod && String(d.prod) }));
    if (d.k === "temp" && Number.isFinite(d.at) && Number.isFinite(d.v)) return JSON.stringify(enc.temp({ at: d.at, v: d.v, by: String(d.by ?? "") }));
    if (id === MEDS_ID && Array.isArray(d.list) && d.list.length) return JSON.stringify(enc.meds(d.list.map(m => ({ id: String(m.id), name: String(m.name || "?"), dose: String(m.dose ?? ""), every: +m.every || 6, max: +m.max || 4, color: okColor(m.color), old: String(m.old ?? ""), products: Array.isArray(m.products) && m.products.length ? m.products.map(p => ({ name: String(p.name || "?"), dose: String(p.dose ?? "") })) : undefined }))));
    return null;
  }
  function pending() {      // id -> texte, ou null pour une suppression
    const known = new Map(Object.entries(S.known ?? {})), now = local(), out = new Map();
    for (const [id, t] of now) if (known.get(id) !== t && (id !== MEDS_ID || role === "owner" || role === "old")) out.set(id, t);   // les fiches ne partent que du compte qui les gère
    for (const id of known.keys()) if (!now.has(id)) out.set(id, null);
    return out;
  }
  function apply(state) {
    const takes = [], temps = [];
    for (const [id, t] of state) { const { k, ...x } = JSON.parse(t);
      if (k === "take") takes.push({ id, ...x, dose: x.dose || undefined, by: x.by || undefined });
      else if (k === "temp") temps.push({ id, ...x, by: x.by || undefined });
      else S.meds = groupMeds(x.list); }
    S.takes = takes; S.temps = temps;
  }

  // ---- Qui est là : une fiche par compte, rangée à côté des entrées (mêmes règles d'accès) ----
  const PRES = "_presence_", stampNow = () => firebase.firestore.FieldValue.serverTimestamp();
  // Un changement est gardé sous une forme neutre, pour s'afficher dans la langue de chaque téléphone.
  const what = json => { const x = JSON.parse(json); return x.k === "temp" ? t("{v} °C de {h}", { v: fmt(x.v), h: clock(x.at) }) : x.k === "take" ? t("{m} de {h}", { m: drug(x), h: clock(x.at) }) : t("les réglages des médicaments"); };
  const toEvent = (list, before) => { // list : [id, texte ou null] ; before : état d'avant
    if (list.length !== 1) return { n: list.length };
    const [id, now] = list[0]; return now === null ? { act: "a supprimé {q}", x: before[id] } : { act: before[id] || id === MEDS_ID ? "a modifié {q}" : "a noté {q}", x: now };
  };
  const describe = ev => ev.x ? t(ev.act, { q: what(ev.x) }) : t("a fait {n} changements", { n: ev.n });
  // Texte du dernier changement ; « last » (français) reste lu et écrit pour un téléphone pas encore à jour.
  function lastText(p) { try { if (p.ev?.last === p.last) return describe(p.ev); } catch {} return p.last; }
  const me = more => ({ k: "presence", name: S.me || user.email, email: user.email, v: VERSIONS[0][0], ...more });
  // Les 5 dernières connexions : une nouvelle ligne si l'app n'était plus ouverte ici depuis 10 minutes.
  // Le téléphone retient lui-même l'ouverture, et l'envoie dès que le réseau est là : elle ne peut plus être ratée.
  const VU = "suivi-medicaments-vu"; let vu = {}; try { vu = JSON.parse(localStorage.getItem(VU)) ?? {}; } catch {}
  const keepVu = () => keep(VU, JSON.stringify(vu));
  function noteOpen() { const now = Date.now(); if (now - (vu.last ?? 0) > 600000) vu.open = now; vu.last = now; keepVu(); }
  function visit() {
    const mine = people.find(p => p.uid === user.uid), prev = mine?.hist ?? [];
    if (!vu.open && (!prev.length || mine?.out)) vu.open = Date.now();
    if (vu.open && prev.includes(vu.open)) { delete vu.open; keepVu(); }
    return vu.open ? { hist: [vu.open, ...prev].slice(0, 5) } : {};
  }
  const beat = (on = document.visibilityState === "visible") => { if (ready && user && navigator.onLine) return col.doc(PRES + user.uid).set(me({ on, out: false, seen: stampNow(), ...(on && visit()) }), { merge: true }).catch(e => console.warn("présence", e.code)); };
  // Une couleur par personne, la même sur tous les téléphones. Chacun choisit la sienne ; sinon, la première libre.
  // Ordre d'attribution : les huit premières d'abord, comme avant.
  const COLORS = [...new Set(["azur", "violet", "turquoise", "rose", "vert", "jaune", "corail", "indigo", ...Object.keys(PALETTE)])];
  const FACES = "👨 👩 👴 👵 🧔 👱‍♀️ 👧 👦 👶 🧑‍🍳 🦸 🧙 😀 😄 😂 😊 😍 😎 😴 🤗 🤓 🥳 😇 😜 🐻 🐱 🐶 🦊 🐼 🦁 🐰 🦉 🐯 🐨 🐸 🐵 🐘 🐢 🦄 🐝 🦋 🐬 🌸 🌻 🌹 🌴 🍀 🌈 ☀️ 🌙 ⭐ ❤️ 💙 💜 🍓 🍉 🥭 🍕 🍜 ☕ ⚽ 🎸 🎨 📚 🚗 🏍️ 🚲 ✈️ ⛰️ 🏠 🎁 👑".split(" ");
  // « Arrêté » voyage dans la fiche de la personne : une app pas encore à jour l'ignore sans gêner l'envoi des doses.
  const readStop = s => Object.fromEntries(Object.entries(s && typeof s === "object" ? s : {}).filter(([k, x]) => /^\w{1,20}$/.test(k) && x && typeof x.v === "boolean" && Number.isFinite(x.at)).map(([k, x]) => [k, { v: x.v, at: x.at, k: x.k === "s" ? "s" : "", by: String(x.by ?? "").slice(0, 40) }]));
  const canStop = () => !S.linked || !!role;
  function sendStop() { if (user && ready && S.stop && canStop()) col.doc(PRES + user.uid).set({ s: S.stop }, { merge: true }).catch(fail); }
  // Les maladies (jours regroupés) voyagent de la même façon.
  function sendIlls() { if (user && ready && S.ills) col.doc(PRES + user.uid).set({ m: S.ills }, { merge: true }).catch(fail); }
  function mergeLast(key, send) {   // le plus récent gagne ; un choix fait hors ligne part au retour du réseau
    const all = {}; for (const p of people) for (const [k, x] of Object.entries(p[key])) if (!all[k] || x.at > all[k].at) all[k] = x;
    const mine = S[key] ?? {}, late = Object.entries(mine).some(([k, x]) => !all[k] || x.at > all[k].at), out = { ...mine }; let changed = false;
    for (const [k, x] of Object.entries(all)) if (!mine[k] || x.at > mine[k].at) { out[k] = x; changed = true; }
    if (changed) S[key] = out; if (late) setTimeout(send); return changed;
  }
  function colorPeople() {
    const used = new Set(), map = {};
    for (const p of [...people].sort((a, b) => !!b.c - !!a.c || (a.uid < b.uid ? -1 : 1))) {
      p.color = COLORS.includes(p.c) && !used.has(p.c) ? p.c : COLORS.find(c => !used.has(c)) ?? "";
      used.add(p.color); if (p.color) map[p.name] = p.color;
    }
    // Les lignes gardent le nom du compte ; on affiche à la place le nom choisi, donc les anciennes lignes suivent.
    const icons = Object.fromEntries(people.filter(p => p.face).map(p => [p.name, p.face])), names = Object.fromEntries(people.filter(p => p.nick).map(p => [p.name, p.nick])), likes = {};
    for (const p of [...people].sort((a, b) => a.uid < b.uid ? -1 : 1)) for (const id of Object.keys(p.likes).sort()) (likes[id] ??= []).push([p.name, p.likes[id]]);
    if (people.length && JSON.stringify([map, icons, names, likes]) !== JSON.stringify([S.colors ?? {}, S.icons ?? {}, S.names ?? {}, S.likes ?? {}])) { Object.assign(S, { colors: map, icons, names, likes }); return true; }
  }
  function claimColor() {
    const mine = people.find(p => p.uid === user.uid); if (mine?.c) return;
    const c = COLORS.find(c => !people.some(p => p.uid !== user.uid && p.color === c));
    if (c) col.doc(PRES + user.uid).set(me({ c }), { merge: true }).catch(() => {});
  }
  // Une réaction par personne et par ligne, rangée dans la fiche de la personne : elle ne touche jamais aux prises.
  const myLike = id => people.find(p => p.uid === user?.uid)?.likes[id] ?? "";
  function like(id, r) {
    if (!navigator.onLine) return toast(t("Il faut internet pour réagir"));
    const gone = firebase.firestore.FieldValue.delete(), mine = people.find(p => p.uid === user.uid), have = new Set([...S.takes, ...S.temps].map(x => x.id)), out = { [id]: r || gone };
    for (const old of Object.keys(mine?.likes ?? {})) if (!have.has(old)) out[old] = gone;   // ménage des lignes supprimées
    col.doc(PRES + user.uid).set({ r: out }, { merge: true }).catch(fail);
  }
  $("sharePeople").addEventListener("submit", e => {
    e.preventDefault(); const nick = $("myName").value.trim().replace(/\s+/g, " "), low = nick.toLowerCase();
    if (!navigator.onLine) return toast(t("Il faut internet pour changer de nom"));
    if (nick && people.some(p => p.uid !== user.uid && [p.nick, p.name].some(n => n.toLowerCase() === low))) return say(t("Ce nom est déjà pris par quelqu'un d'autre."));
    $("myName").blur(); col.doc(PRES + user.uid).set({ nick }, { merge: true }).then(() => toast(t("Nom enregistré")), fail);
  });
  $("sharePeople").addEventListener("focusout", e => { if (e.target.id === "myName") setTimeout(drawPeople, 300); });
  // Choisir une couleur déjà prise fait un échange avec la personne qui l'a.
  let tuning = false;   // mes réglages (couleur, émoticône) : fermés de base, un toucher sur ma fiche les ouvre
  $("sharePeople").onclick = async e => {
    if (!e.target.closest(".nameForm")) $("myName")?.blur();
    if (e.target.closest(".mine") && !e.target.closest(".picks")) { tuning = !tuning; drawPeople(); $("sharePeople").querySelector(".tune")?.focus({ preventScroll: true }); return; }
    const face = e.target.closest("[data-f]")?.dataset.f;
    if (face && user) {   // toucher la même l'enlève
      if (!navigator.onLine) return toast(t("Il faut internet pour changer l'émoticône"));
      const cur = people.find(p => p.uid === user.uid)?.face;
      return void col.doc(PRES + user.uid).set({ e: cur === face ? "" : face }, { merge: true }).catch(fail);
    }
    const c = e.target.closest("[data-c]")?.dataset.c, mine = people.find(p => p.uid === user?.uid);
    if (!c || !mine || c === mine.color) return;
    if (!navigator.onLine) return toast(t("Il faut internet pour changer les couleurs"));
    const other = people.find(p => p !== mine && p.color === c), b = firebase.firestore().batch();
    if (other && !await say(t("C'est la couleur de {p}. Échanger vos couleurs ?", { p: other.nick || other.name }), { yes: t("Oui"), no: t("Non") })) return;
    b.set(col.doc(PRES + mine.uid), { c }, { merge: true }); if (other) b.set(col.doc(PRES + other.uid), { c: mine.color }, { merge: true });
    b.commit().catch(fail);
  };
  setInterval(() => { if (document.visibilityState === "visible") { noteOpen(); beat(true); drawPeople(); if (live) keep(SEEN_LIVE, Date.now()); autoSave(); } }, 60000);
  document.addEventListener("visibilitychange", () => { const on = document.visibilityState === "visible"; noteOpen();
    // Au retour, on ne se croit à jour qu'après une vraie réponse du serveur.
    if (!on) hiddenAt = Date.now(); else if (Date.now() - hiddenAt > 30000) { bigSince = 0; setLive(false); draw(); }
    beat(on); if (!on) { fresh.clear(); render(); } else drawPeople(); });
  function when(ms, exact) { const n = Date.now(), d = dayName(ms); return !exact && n - ms < 60000 ? t("à l'instant") : t(d === dayName(n) ? "aujourd'hui à {h}" : d === dayName(n - DAY) ? "hier à {h}" : "le {j} à {h}", { h: clock(ms), j: shortDay(ms).toLowerCase() }); }
  // Lignes notées avant le partage : sans nom. La personne qui les a mises peut se les attribuer.
  const unnamed = () => [...S.takes, ...S.temps].filter(x => !x.by);
  $("shareMine").onclick = async () => {
    const n = unnamed().length; if (!n || !await say(t("Mettre ton nom ({p}) et ta couleur sur les lignes sans nom ({n}) ?", { p: nameOf(S.me), n }), { yes: t("Oui"), no: t("Non") })) return;
    unnamed().forEach(x => { x.by = S.me; }); if (save()) toast(t("C'est à ton nom"));
  };
  // Tout en haut : les autres personnes qui ont l'app ouverte en ce moment. Personne : rien ne s'affiche.
  const open = p => !p.out && p.on && Date.now() - p.seen < 150000;
  function drawOnline() {
    const l = user && ready && live && navigator.onLine ? people.filter(p => p.uid !== user.uid && open(p)) : [], html = l.map(p => `<span><i aria-hidden="true"></i>${esc(p.nick || p.name)}</span>`).join("");
    $("online").hidden = !l.length; $("online").setAttribute("aria-label", t("En ligne")); if ($("online").innerHTML !== html) $("online").innerHTML = html;
  }
  // Version de l'app de chacun, comparée à la plus récente connue. Rien d'enregistré : son app date d'avant la 4.3.0.
  const newer = (a, b) => { const p = a.split(".").map(Number), q = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((p[i] ?? 0) !== (q[i] ?? 0)) return (p[i] ?? 0) > (q[i] ?? 0); return false; };
  function version(p) {
    const v = p.uid === user.uid ? VERSIONS[0][0] : p.v, top = people.reduce((m, o) => o.v && newer(o.v, m) ? o.v : m, VERSIONS[0][0]), old = !v || newer(top, v);
    return `<span class="ver num ${old ? "old" : ""}">${v ? "v" + v : t("ancienne version")} · ${t(old ? "à mettre à jour" : "à jour")}</span>`;
  }
  function drawPeople() {
    drawOnline();
    if (document.activeElement?.id === "myName") return;   // on est en train d'écrire
    const free = user && ready ? unnamed().length : 0;
    $("shareMine").hidden = !free; $("shareMine").textContent = tn(free, "La ligne sans nom est à moi", "Les {n} lignes sans nom sont à moi");
    const list = user && ready ? [...people].sort((a, b) => (b.uid === user.uid) - (a.uid === user.uid)) : [];
    $("sharePeople").innerHTML = list.map(p => {
      const mine = p.uid === user.uid, on = !p.out && (mine ? live && navigator.onLine : open(p));
      return `<div class="person ${mine ? "mine " : ""}${p.color ? "own " + p.color : ""}">${p.face ? `<span class="face">${p.face}</span>` : ""}<div class="grow"><span class="live ${on ? "on" : ""}"></span> <b>${esc(p.nick || p.name)}</b>${mine ? " " + t("(toi)") : ""} ${version(p)}
        <div>${p.out ? t("Déconnecté du partage") : on ? t(mine ? "Connecté" : "Connecté, app ouverte maintenant") : mine ? t("Hors ligne") : t("Connecté, vu {q}", { q: when(p.seen) })}</div>
        ${p.last ? `<div class="sub">${esc(lastText(p).replace(/^./, c => c.toUpperCase()))} (${when(p.lastAt)})</div>` : ""}${p.hist.length ? `<div class="sub" style="margin-top:8px">${t("Dernières connexions")}</div><ul class="visits num">${p.hist.map(h => `<li>${when(h, true)}</li>`).join("")}</ul>` : ""}</div>${mine ? `<button type="button" class="tune" aria-expanded="${tuning}" aria-label="${t("Mes réglages")}">${ICON.gear}</button>` : ""}${mine && tuning ? `<div class="picks"><form class="nameForm"><label>${t("Mon nom")}<input id="myName" maxlength="20" autocomplete="off" enterkeyhint="done" value="${esc(p.nick || p.name)}"></label><button class="btn main">${t("Enregistrer")}</button></form><div class="sub" style="margin-bottom:10px">${t("Compte : {e}", { e: esc(p.email) })}</div><div class="sub">${t("Ma couleur")}</div><div class="swatches">${Object.keys(PALETTE).map((c, i) => `<button type="button" class="${c} ${c === p.color ? "on" : ""}" data-c="${c}" aria-pressed="${c === p.color}" aria-label="${t("Couleur {n}", { n: i + 1 })}"><i>${c === p.color ? ICON.check : ""}</i></button>`).join("")}</div><div class="sub" style="margin-top:8px">${t("Mon émoticône")}</div><div class="swatches faces">${FACES.map(f => `<button type="button" class="${f === p.face ? "on" : ""}" data-f="${f}" aria-pressed="${f === p.face}">${f}</button>`).join("")}</div></div>` : ""}</div>`;
    }).join("") + (list.length === 1 ? `<p class="note">${t("Personne d'autre ne s'est encore connecté.")}</p>` : "");
  }

  // ---- Bandeau « Hors ligne » : les doses des autres peuvent manquer ----
  const SEEN_LIVE = "suivi-medicaments-live"; let offSince = Date.now(), hiddenAt = Date.now();
  function setLive(v) { if (v) keep(SEEN_LIVE, Date.now()); else if (live) offSince = Date.now(); if (v !== live || !v) setTimeout(drawBar, v ? 0 : 6100); live = v; }
  const settling = () => navigator.onLine && Date.now() - offSince < 6000;
  const age = ms => ms >= 2 * DAY ? tn(Math.floor(ms / DAY), "{n} jour", "{n} jours") : ms >= HOUR ? t("{h} h", { h: Math.floor(ms / HOUR) }) : dur(ms);
  let bigSince = 0;   // le grand message reste 10 secondes, à l'ouverture ou quand le réseau part, puis une petite ligne
  function drawBar() {
    const out = !loading && !user, off = !live || !navigator.onLine, bar = $("offBar"), at = +localStorage.getItem(SEEN_LIVE) || 0;
    big = () => Date.now() - bigSince < 10000;
    bar.hidden = !S.linked || !(out || (off && !settling())); if (bar.hidden) { bigSince = 0; return; }
    if (!bigSince) { bigSince = Date.now(); setTimeout(drawBar, 10100); }
    const d = at && age(Math.max(0, Date.now() - at)), state = d ? t(out ? "Pas connecté au partage depuis {d}." : "Hors ligne depuis {d}.", { d }) : t(out ? "Pas connecté au partage." : "Hors ligne.");
    bar.classList.toggle("mini", !big()); bar.textContent = big() ? "⚠️ " + state + " " + t("Les doses données par les autres peuvent manquer : demande avant de donner.") : state;
  }
  $("offBar").onclick = () => { openPop("fSet", "shareCard"); $("ver").scrollIntoView({ block: "end" }); placePop("fSet"); };

  // ---- Sauvegarde automatique : une copie par heure dans Firebase, si quelque chose a changé, faite par un téléphone ouvert ----
  // Après 3 jours, il en reste une par jour (la dernière), pendant 92 jours. Les 30 derniers jours sauvegardés restent toujours.
  const SAVED = "suivi-medicaments-sauvegarde", CLEANED = "suivi-medicaments-menage", saves = () => firebase.firestore().collection("foyer/principal/sauvegardes"), canSave = () => ready && (role === "owner" || role === "member");
  let saving = false, list = null, moreDays = false; const openDays = new Map();   // jour -> ouvert ou fermé à la main
  const content = () => { const last = l => [...l].sort((a, b) => a.at - b.at).slice(-3500); return { k: "save", at: stampNow(), by: S.me ?? "", nT: S.takes.length, nM: S.temps.length, data: JSON.stringify({ meds: S.meds, takes: last(S.takes), temps: last(S.temps), ills: S.ills }) }; };
  // Empreinte du contenu, la même sur tous les téléphones : rangée dans la présence, elle évite de refaire une copie identique.
  const print = () => {
    const rows = [...S.takes, ...S.temps].map(x => [x.id, x.at, x.v, x.med, x.prod, x.dose, x.by].join("|")).sort().concat(S.meds.map(m => [m.id, m.every, m.max, ...m.products.map(p => p.name + "/" + p.dose)].join("|")).sort(), Object.entries(S.ills ?? {}).map(([id, x]) => id + "|" + x.at).sort()).join("\n");
    let h = 5381, k = 52711; for (let i = 0; i < rows.length; i++) { const c = rows.charCodeAt(i); h = Math.imul(h, 33) ^ c; k = Math.imul(k, 31) + c | 0; } return (h >>> 0).toString(36) + (k >>> 0).toString(36);
  };
  const readSaved = b => b && Number.isFinite(b.t) ? { t: b.t, g: String(b.g ?? "") } : null;
  const lastSaved = () => people.map(p => p.saved).filter(Boolean).sort((a, b) => b.t - a.t)[0];
  async function autoSave() {
    if (saving || !canSave() || !live || pending().size) return;
    saving = true;
    try {
      const slot = isoLocal(Date.now()).slice(0, 13) + "h", g = print();   // 2026-12-25T14h
      if (S.takes.length + S.temps.length && localStorage.getItem(SAVED) !== slot && lastSaved()?.g !== g) {
        const ref = saves().doc(slot);
        if (!(await ref.get({ source: "server" })).exists) { await ref.set(content()); await col.doc(PRES + user.uid).set({ b: { t: Date.now(), g } }, { merge: true }); list = null; if ($("fSave").open) listSaves(); }
        keep(SAVED, slot); drawSaves();
      }
      const day = slot.slice(0, 10); if (role === "owner" && localStorage.getItem(CLEANED) !== day) { await thin(); keep(CLEANED, day); }
    } catch (e) { console.warn("sauvegarde", e.code ?? e.message); }
    saving = false;
  }
  // Liste légère : le nom, l'heure et les nombres, sans télécharger le contenu de chaque copie.
  async function index() {
    try {
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${window.FIREBASE_CONFIG.projectId}/databases/(default)/documents/foyer/principal:runQuery`, { method: "POST", headers: { Authorization: "Bearer " + await user.getIdToken(), "Content-Type": "application/json" },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "sauvegardes" }], select: { fields: ["nT", "nM", "at"].map(fieldPath => ({ fieldPath })) } } }) });
      if (!r.ok) throw Error("liste " + r.status);
      return (await r.json()).filter(x => x.document).map(({ document: { name, fields: f = {} } }) => ({ id: name.split("/").pop(), nT: +f.nT?.integerValue || 0, nM: +f.nM?.integerValue || 0, at: Date.parse(f.at?.timestampValue) || 0 })).sort((a, b) => a.id < b.id ? -1 : 1);
    } catch (e) { console.warn("sauvegarde", e.message); }
    return (await saves().get({ source: "server" })).docs.map(d => ({ id: d.id, nT: +d.get("nT") || 0, nM: +d.get("nM") || 0, at: d.get("at")?.toMillis?.() ?? 0 }));
  }
  const ERASE = "-avant-effacement", dayOf = id => id.slice(0, 10);
  function tooOld(ids, now) {   // ids triés ; rend ceux à effacer
    const ago = n => isoLocal(now - n * DAY).slice(0, 10), days = [...new Set(ids.map(dayOf))], safe = new Set(days.slice(-30)), last = new Map();
    for (const id of ids) if (!id.endsWith(ERASE)) last.set(dayOf(id), id);
    return ids.filter(id => dayOf(id) < ago(92) && !safe.has(dayOf(id)) || dayOf(id) < ago(3) && !id.endsWith(ERASE) && last.get(dayOf(id)) !== id);
  }
  async function thin() { for (const id of tooOld((await index()).map(s => s.id), Date.now())) await saves().doc(id).delete(); }
  // Avant « Effacer l'historique ». Rend vrai si la copie est bien arrivée.
  async function backup() {
    if (!canSave() || !navigator.onLine) return false; if (!(S.takes.length + S.temps.length)) return true;
    const send = saves().doc(isoLocal(Date.now()).replace(":", "h") + "-" + two(new Date().getSeconds()) + ERASE).set(content()).then(() => true, e => { console.warn("sauvegarde", e.code); return false; });
    const ok = await Promise.race([send, new Promise(r => setTimeout(r, 8000, false))]); list = null; if (ok && $("fSave").open) listSaves(); return ok;
  }
  async function listSaves() {
    if (role !== "owner" || !ready) return drawSaves();
    try { list = (await index()).reverse(); } catch (e) { console.warn("sauvegarde", e.code); }
    drawSaves();
  }
  function drawSaves() {
    const box = $("autoSaves"); box.replaceChildren(); if (!S.linked || !user) return;
    const p = document.createElement("p"), last = lastSaved(); p.className = "note"; box.append(p);
    p.textContent = role === "old" ? t("Sauvegarde automatique : pas encore active, il faut coller les nouvelles règles dans Firebase.")
      : t("Sauvegarde automatique : une par heure, si quelque chose a changé. Après 3 jours, une par jour, gardée 3 mois.") + (last ? " " + t("Dernière : {d}.", { d: when(last.t, true) }) : "");
    if (role !== "owner" || !list) return;
    const dayT = id => shortDay(new Date(dayOf(id) + "T12:00").getTime()), hour = s => s.at ? clock(s.at) : "", mark = s => s.id.endsWith(ERASE) ? " " + t("avant effacement") : "";
    const row = (s, title) => {
      const r = document.createElement("div"); r.className = "saveRow"; r.innerHTML = `<span class="grow"><b class="num">${esc(title)}</b><br><span class="sub">${tn(s.nT, "{n} prise", "{n} prises")} · ${tn(s.nM, "{n} mesure", "{n} mesures")}</span></span><button class="text">${t("Remettre")}</button>`;
      r.querySelector("button").onclick = async () => {
        if (!await say(t("Remettre la sauvegarde « {d} » ?\nCe qui manque est ajouté, aussi les lignes supprimées depuis. Rien n'est effacé.", { d: [dayT(s.id), hour(s)].filter(Boolean).join(", ") + mark(s) }), { yes: t("Remettre") })) return;
        let d; try { d = await saves().doc(s.id).get({ source: "server" }); } catch { return say(t("Sauvegarde pas reçue.\nVérifie internet et réessaie.")); }
        try { await mergeSave(JSON.parse(d.get("data")), true); } catch { say(t("Cette sauvegarde est illisible.")); }
      };
      return r;
    };
    const days = [...new Set(list.map(s => dayOf(s.id)))];
    for (const day of moreDays ? days : days.slice(0, 7)) {
      const l = list.filter(s => dayOf(s.id) === day); if (l.length === 1) { box.append(row(l[0], [dayT(day), hour(l[0])].filter(Boolean).join(", ") + mark(l[0]))); continue; }
      const d = document.createElement("details"); d.className = "saveDay"; d.open = openDays.get(day) ?? day === days[0];
      d.innerHTML = `<summary><b class="grow">${esc(dayT(day))}</b><span class="sub">${tn(l.length, "{n} sauvegarde", "{n} sauvegardes")}</span></summary>`; d.append(...l.map(s => row(s, (hour(s) || dayT(day)) + mark(s))));
      d.querySelector("summary").onclick = () => openDays.set(day, !d.open); box.append(d);
    }
    if (!moreDays && days.length > 7) { const b = document.createElement("button"); b.className = "text center"; b.textContent = t("Voir les jours d'avant"); b.onclick = () => { moreDays = true; drawSaves(); }; box.append(b); }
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
    if (snap.metadata.fromCache) { if (live) setLive(false); } else if (!snap.metadata.hasPendingWrites) setLive(true);
    // On n'utilise que l'état confirmé : jamais un état partiel, qui ferait croire à des suppressions.
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return draw();
    const remote = new Map(); people = [];
    snap.forEach(d => { const x = d.data();
      if (d.id.startsWith(PRES)) { people.push({ uid: d.id.slice(PRES.length), name: String(x.name || "?"), email: String(x.email || ""), on: !!x.on, out: !!x.out, seen: x.seen?.toMillis?.() ?? 0, last: x.last ? String(x.last) : "", ev: x.ev, lastAt: x.lastAt?.toMillis?.() ?? 0, c: x.c, face: FACES.includes(x.e) ? x.e : "", nick: String(x.nick ?? "").slice(0, 20), v: /^\d{1,3}(\.\d{1,3}){0,2}$/.test(x.v) ? String(x.v) : "", stop: readStop(x.s), ills: cleanIlls(x.m), saved: readSaved(x.b), likes: Object.fromEntries(Object.entries(x.r ?? {}).filter(([, r]) => REACTIONS.includes(r))), hist: Array.isArray(x.hist) ? x.hist.filter(Number.isFinite).slice(0, 5) : [] }); return; }
      const t = clean(d.id, x); if (t) remote.set(d.id, t); });
    error = ""; const recolored = [colorPeople(), mergeLast("stop", sendStop), mergeLast("ills", sendIlls)].some(Boolean);
    const before = S.known ?? {}, ids = new Set([...Object.keys(before), ...remote.keys()]), changed = [...ids].filter(id => before[id] !== remote.get(id));
    if (ready && !changed.length && !pending().size) { recolored ? save(true) : draw(); return autoSave(); }   // seule la présence a bougé
    // Ce qui a changé ailleurs que sur ce téléphone.
    const here = local(), news = S.linked ? changed.filter(id => here.get(id) !== remote.get(id)).map(id => [id, remote.get(id) ?? null]) : [];
    if (!S.linked) {        // première connexion : on réunit les deux historiques, les réglages déjà partagés gagnent
      S.known = {}; S.linked = true;
      if (remote.has(MEDS_ID)) {
        const shared = JSON.parse(remote.get(MEDS_ID)).list; S.meds = [...groupMeds(shared), ...S.meds.filter(m => !shared.some(o => o.id === m.id))];
        S.known[MEDS_ID] = remote.get(MEDS_ID);
      }
    }
    const mine = pending(), state = new Map(remote);
    for (const [id, t] of mine) t === null ? state.delete(id) : state.set(id, t);
    if (!state.has(MEDS_ID)) state.set(MEDS_ID, JSON.stringify(enc.meds(S.meds)));
    apply(state); S.known = Object.fromEntries(remote);
    const start = !ready; sent = new Map(); ready = true;
    news.forEach(([id, t]) => t && id !== MEDS_ID && fresh.add(id));
    const added = news.filter(([id, t]) => t && id !== MEDS_ID && !before[id]).sort((a, b) => JSON.parse(b[1]).at - JSON.parse(a[1]).at)[0];
    if (added) S.latest = added[0];
    save(true);             // garde sur le téléphone, affiche, puis envoie ce qui manque
    if (start) { beat(); claimColor(); if ($("fSave").open) listSaves(); } autoSave();
    if (news.length) {
      const others = people.filter(p => p.uid !== user?.uid), ev = toEvent(news, before), added = ev.act === "a noté {q}" && JSON.parse(ev.x).by, name = added || (others.length === 1 && others[0].name);
      toast(ev.x && name ? nameOf(name) + " " + describe(ev) : tn(news.length, "{n} nouveauté reçue", "{n} nouveautés reçues"));
    }
  }
  function fail(e) {
    console.warn("partage", e.code || e);
    error = e.code === "permission-denied" ? "Ce compte n'a pas accès au partage." : "Le partage ne répond pas. Tes données restent sur ce téléphone.";
    draw();
  }
  function connect(u) {
    stop?.(); stop = null; ready = false; setLive(false); sent = new Map(); people = []; list = null; user = u; loading = false; error = "";
    if (u) {
      try { if (JSON.parse(localStorage.getItem(ROLE))?.uid !== u.uid) role = null; } catch { role = null; }
      findRole(u);
      S.me = (u.displayName || u.email || "").split(/[ @]/)[0];
      stop = col.onSnapshot({ includeMetadataChanges: true }, receive, e => { ready = false; setLive(false); stop = null; fail(e); });
    }
    render(); draw();
  }

  // ---- Carte « Partage » ----
  function draw() {
    const n = S.linked ? pending().size : 0;
    $("shareState").textContent = loading ? t("Connexion…") : error ? t(error) : !user ? t("Connecte-toi pour voir les mêmes prises et températures sur tous les téléphones.")
      : !live && settling() ? t("Connexion…") : !live || !navigator.onLine ? n ? tn(n, "Hors ligne : {n} changement à envoyer.", "Hors ligne : {n} changements à envoyer.") : t("Hors ligne.")
      : t(n ? "Envoi en cours…" : "À jour sur les téléphones connectés.");
    $("shareState").classList.toggle("warn", !!error);
    $("shareWho").textContent = user && !ready ? user.email : ""; drawPeople();
    $("shareIn").hidden = !!user || loading; $("shareOut").hidden = !user; drawBar(); drawSaves();
  }
  $("shareIn").onclick = async () => {
    if (!window.firebase?.auth) return toast(t("Il faut internet pour se connecter"));
    try { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); await firebase.auth().signInWithPopup(p); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code)) { error = e.code === "auth/popup-blocked" ? "Le téléphone a bloqué la fenêtre de connexion. Autorise-la puis réessaie." : "La connexion n'a pas marché. Réessaie."; console.warn(e.code); draw(); } }
  };
  $("shareOut").onclick = async () => {
    if (!await say(t("Déconnecter ce téléphone du partage ?\nL'historique reste sur ce téléphone, mais ne sera plus mis à jour."), { yes: t("Se déconnecter") })) return;
    // On arrête d'abord l'écoute (sinon une réception remettrait « connecté »), puis on le signale, sans bloquer si le réseau manque.
    stop?.(); stop = null; const was = ready; ready = false;
    if (was && navigator.onLine) await Promise.race([col.doc(PRES + user.uid).set(me({ on: false, out: true, seen: stampNow() }), { merge: true }).catch(() => {}), new Promise(r => setTimeout(r, 2000))]);
    await firebase.auth().signOut();
  };
  window.Sync = { push, draw, on: () => !!S.linked, isNew: id => fresh.has(id), canLike: () => !!(user && ready), myLike, like, medLock, canStop, sendStop, sendIlls, backup, listSaves, tooOld };
  if (document.visibilityState === "visible") noteOpen();
  window.addEventListener("online", () => { draw(); if (user && ready && !role) findRole(user); if (document.visibilityState === "visible") beat(true); }); window.addEventListener("offline", draw);
  card.hidden = false;
  draw();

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
