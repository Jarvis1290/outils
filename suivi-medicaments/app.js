// Numéro affiché en bas de page. À augmenter à chaque publication, avec le même numéro dans sw.js.
const VERSION = "23.6", VERSION_DATE = "2026-12-26T12:00";
const HOUR = 3600000, DAY = 24 * HOUR, SOON = HOUR / 4, KEY = "suivi-medicaments";
// Un groupe = une seule règle d'heures. Ses médicaments sont au choix : en donner un compte pour tout le groupe.
const DEFAULT_MEDS = [
  { id: "d", name: "Paracétamol", every: 6, max: 4, color: "var(--blue)", old: "Dafalgan", products: [{ name: "Dafalgan", dose: "300 mg, suppositoire" }] },
  { id: "m", name: "Anti-inflammatoire", every: 8, max: 3, color: "var(--orange)", old: "Méfénamique", products: [{ name: "Ponstan", dose: "125 mg, suppositoire" }, { name: "Algifor", dose: "7,5 ml" }] },
];
// Anciennes fiches (un médicament par colonne) -> groupes. Les règles, le nom et la dose déjà réglés sont gardés.
function groupMeds(list) {
  return list.map(m => {
    if (Array.isArray(m.products) && m.products.length) return m;
    const def = DEFAULT_MEDS.find(o => o.id === m.id), mine = { name: m.name, dose: m.dose ?? "" };
    if (!def) return { ...m, dose: undefined, old: m.name, products: [mine] };
    let products = structuredClone(def.products);
    const same = products.find(p => p.name.toLowerCase() === String(m.name).trim().toLowerCase());
    if (same) same.dose = mine.dose || same.dose;
    return { id: m.id, name: def.name, every: m.every, max: m.max, color: m.color, old: m.name === def.name ? def.old : m.name, products };
  });
}
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Icônes au trait, même épaisseur partout.
// Icônes Phosphor (licence MIT, dans fonts/).
const svgIcon = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${p}</svg>`;
const ICON = {
  edit: svgIcon('<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"/>'),
  del: svgIcon('<path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"/>'),
  undo: svgIcon('<path d="M232,144a64.07,64.07,0,0,1-64,64H80a8,8,0,0,1,0-16h88a48,48,0,0,0,0-96H51.31l34.35,34.34a8,8,0,0,1-11.32,11.32l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,85.66,45.66L51.31,80H168A64.07,64.07,0,0,1,232,144Z"/>'),
  pause: svgIcon('<path d="M200,28H160a20,20,0,0,0-20,20V208a20,20,0,0,0,20,20h40a20,20,0,0,0,20-20V48A20,20,0,0,0,200,28Zm-4,176H164V52h32ZM96,28H56A20,20,0,0,0,36,48V208a20,20,0,0,0,20,20H96a20,20,0,0,0,20-20V48A20,20,0,0,0,96,28ZM92,204H60V52H92Z"/>', 16),
  checks: svgIcon('<path d="M152.41,88.56l-89.6,88a12,12,0,0,1-16.82,0L7.59,138.85a12,12,0,0,1,16.82-17.13l30,29.46,81.19-79.74a12,12,0,0,1,16.82,17.12Zm96.15-17a12,12,0,0,0-17-.15L150.4,151.18l-7.88-7.74a12,12,0,0,0-16.82,17.12l16.29,16a12,12,0,0,0,16.82,0l89.6-88A12,12,0,0,0,248.56,71.59Z"/>', 16),
  check: svgIcon('<path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/>', 14),
  heart: svgIcon('<path d="M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z"/>'),
  gear: svgIcon('<path d="M40,88H73a32,32,0,0,0,62,0h81a8,8,0,0,0,0-16H135a32,32,0,0,0-62,0H40a8,8,0,0,0,0,16Zm64-24A16,16,0,1,1,88,80,16,16,0,0,1,104,64ZM216,168H199a32,32,0,0,0-62,0H40a8,8,0,0,0,0,16h97a32,32,0,0,0,62,0h17a8,8,0,0,0,0-16Zm-48,24a16,16,0,1,1,16-16A16,16,0,0,1,168,192Z"/>'),
};
const $ = id => document.getElementById(id);
const keep = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };   // faux si le téléphone est plein
// Taille de l'app : « Auto » suit les gros caractères du téléphone, sinon 75, 100 ou 125 %. Jamais sous 288 px de large (rien n'est coupé).
const ZOOM = "suivi-medicaments-taille", zoom = () => { const z = +localStorage.getItem(ZOOM); return [75, 100, 125].includes(z) ? z : 0; };
function textScale() {
  const d = document.createElement("div"); d.style.cssText = "position:absolute; visibility:hidden; font-size:medium; width:calc(100px * env(preferred-text-scale, 1))"; document.body.append(d);
  let k = Math.max(d.offsetWidth / 100, parseFloat(getComputedStyle(d).fontSize) / 16);
  if (CSS.supports("font", "-apple-system-body")) { d.style.font = "-apple-system-body"; k = Math.max(k, parseFloat(getComputedStyle(d).fontSize) / 17); }
  d.remove(); return k;
}
function fitText() {
  const z = zoom(), k = z ? z / 100 : textScale(), across = matchMedia("(orientation:landscape)").matches, w = (across ? Math.max : Math.min)(screen.width, screen.height), big = z ? z !== 100 : k > 1.05 && !across && w > 320 && w < 700;
  const c = (big ? `width=${Math.max(Math.min(w, z ? 288 : 320), Math.round(w / k))}` : "width=device-width, initial-scale=1") + ", viewport-fit=cover", m = document.querySelector("meta[name=viewport]"); if (m.content !== c) m.content = c;
}
fitText();
const two = n => String(n).padStart(2, "0");
const clock = ms => { const d = new Date(ms); return two(d.getHours()) + (LANG === "th" ? ":" : "h") + two(d.getMinutes()); };
const dec = s => LANG === "th" ? s : s.replace(".", ",");
const fmt = v => dec(v.toFixed(1));
// Toujours en français : sert de clé pour comparer les jours, jamais affiché.
const dayName = ms => new Date(ms).toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDay = ms => { const t = new Date(ms).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", ...(new Date(ms).getFullYear() !== new Date().getFullYear() && { year: "numeric" }) }); return t[0].toUpperCase() + t.slice(1); };
const isoLocal = ms => { const d = new Date(ms); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + "T" + two(d.getHours()) + ":" + two(d.getMinutes()); };

// ---- Données : tout est gardé (pas d'effacement automatique) ----
// Identifiants uniques entre téléphones. Les anciens numéros (1, 2, 3…) deviennent « médicament-heure », pareils partout.
const newId = () => crypto.randomUUID();
function fixIds(s) {
  const seen = new Set();
  for (const x of [...s.takes, ...s.temps]) { if (typeof x.id !== "string") x.id = (x.med ?? "t" + x.v) + "-" + x.at; if (seen.has(x.id)) x.id = newId(); seen.add(x.id); }
  return s;
}
// L'historique relu est gardé en copie ; s'il est abîmé un jour, on reprend cette copie au lieu de repartir de zéro.
const COPY = KEY + "-copie", COPY_AT = KEY + "-copie-date"; let loadNote = "";
function read(raw) {
  const s = JSON.parse(raw); if (!s || !Array.isArray(s.takes) || !Array.isArray(s.temps ?? [])) throw 0;
  const ok = x => x && typeof x === "object" && Number.isFinite(x.at), color = m => ({ ...m, color: /^var\(--\w+\)$/.test(m.color) ? m.color : "var(--soft)" });
  return fixIds({ lastBackup: 0, ...s, takes: s.takes.filter(ok), temps: (s.temps ?? []).filter(x => ok(x) && Number.isFinite(x.v)), meds: (Array.isArray(s.meds) && s.meds.length ? groupMeds(s.meds) : structuredClone(DEFAULT_MEDS)).map(color) });
}
function load() {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try { const s = read(raw); if (s.takes.length + s.temps.length && raw !== localStorage.getItem(COPY) && keep(COPY, raw)) keep(COPY_AT, Date.now()); return s; } catch {}
    keep(KEY + "-abime", raw);
    try { const s = read(localStorage.getItem(COPY)); loadNote = "copy"; return s; } catch { loadNote = "none"; }
  }
  return { takes: [], temps: [], lastBackup: 0, meds: structuredClone(DEFAULT_MEDS) };
}
let S = load(), good = JSON.stringify(S), failedAt = 0;
// Enregistre, affiche, puis envoie. Téléphone plein : ce qu'on vient de noter est refusé clairement ; ce qui vient du partage reste affiché.
function save(received) {
  const text = JSON.stringify(S), ok = keep(KEY, text);
  if (!ok && !received) { failedAt = Date.now(); S = JSON.parse(good); render(); say(t("⚠️ PAS ENREGISTRÉ !\nLe téléphone n'a plus de place. Libère de la place, puis note-le à nouveau.")); failedAt = Date.now(); return false; }
  good = text; $("fullBar").hidden = ok; render(); window.Sync?.push(); return true;
}
if (navigator.storage?.persist) navigator.storage.persist();

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, "0")).join("");
// Vert herbe à 37, jaune, orange, puis rouge sang : couleur de chaque température.
const HEAT = [[37, "#6FD72B"], [37.6, "#B9DC22"], [38.1, "#F7CF1D"], [38.7, "#FF9F1A"], [39.3, "#F5641E"], [39.9, "#E02A1B"], [40.4, "#BE0712"], [40.9, "#8A0010"]];
const heat = v => { const x = Math.min(Math.max(v, 37), 40.9), i = Math.max(1, HEAT.findIndex(h => x <= h[0])), [a, ca] = HEAT[i - 1], [b, cb] = HEAT[i]; return mix(ca, cb, (x - a) / (b - a)); };
// Couleurs au choix pour les personnes, rangées en arc-en-ciel.
const PALETTE = { rouge: "#D62828", corail: "#E4694B", orange: "#F08A24", ambre: "#F2A900", jaune: "#DDB012", citron: "#B9C71F", lime: "#8CC63F", vert: "#5D9E3A", foret: "#2F7D4F", menthe: "#3DBB8F", turquoise: "#12A19A", cyan: "#1FB0D0",
  ciel: "#5BB8F5", azur: "#1A86E8", marine: "#234E9E", indigo: "#5A62D6", lavande: "#9A8CF0", violet: "#BF55CF", prune: "#7D2E8D", magenta: "#E0359A", rose: "#E8558F", brun: "#8B5A3C", gris: "#7C8289", noir: "#2E2E30" };
// Texte noir ou blanc : celui qui contraste le plus avec la case.
const lum = h => rgb(h).map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((n, c, i) => n + c * [.2126, .7152, .0722][i], 0);
const inkOn = h => lum(h) > .19 ? "#141413" : "#fff";
// Fond en dégradé assez clair pour le texte noir, et couleur du nom assez foncée pour rester lisible.
{ const css = Object.entries(PALETTE).map(([k, p]) => { let a = .3, l, n = 0, d; do l = mix(p, "#F5F3EE", a += .02); while (lum(l) < .38); do d = mix(p, "#000000", n += .02); while ((lum(l) + .05) / (lum(d) + .05) < 4.6);
    return `.${k}{--p:${p};--pt:${d};--l:${l};--m2:${mix(p, "#F5F3EE", Math.max(a, .74))}}`; }).join("");
  const s = document.createElement("style"); s.textContent = css; document.head.append(s); }
const paint = (b, v, step) => { b.style.background = `linear-gradient(90deg, ${heat(v)}, ${heat(v + step)})`; b.style.color = inkOn(heat(v + step / 2)); };

// Une dose notée jusqu'à 15 minutes en avance compte déjà.
// Prochaine heure = dernière dose + l'écart. Si elle dépasse le maximum en 24 h, elle reste affichée avec un ⚠️ (dose tolérée) ;
// au-delà de cette dose de plus, il faut attendre qu'une ancienne dose ait 24 h. « next » : la dose tolérée, avec l'heure conseillée.
function plan(m, now) {
  const list = S.takes.filter(x => x.med === m.id && x.at > now - DAY && x.at <= now + SOON).sort((a, b) => a.at - b.at), last = list[list.length - 1], cap = m.max + tolerated(m);
  const due = last ? Math.max(last.at + m.every * HOUR, list.length >= cap ? list[list.length - cap].at + DAY : 0) : 0;
  const at = Math.max(due, now), before = list.filter(x => x.at > at - DAY), next = before.length >= m.max ? { at, before, ok: before[before.length - m.max].at + DAY, tol: before.length < cap } : null;
  return { last, due, n: list.length, ready: due <= now, next, cap };
}

// Le médecin tolère une dose de plus en 24 h, jamais davantage : 5e dose de paracétamol, 4e d'anti-inflammatoire. Cela ne vaut que pour les règles « 6 h, 4 doses » et « 8 h, 3 doses » : si la fiche change, il n'y a plus de tolérance.
// La dose tolérée est toujours signalée par un ⚠️ avec son numéro.
// Dose tolérée à 30 minutes près de l'heure conseillée : pas d'étiquette « 4e dose » (le petit triangle de « Maximum atteint » l'explique toujours).
const minor = f => f.tol && f.ok - f.at <= HOUR / 2;
const tri = over => "⚠️".repeat(Math.min(4, Math.max(1, over)));   // un triangle de plus par dose en trop, 4 au plus
const tolerated = m => (m.id === "d" && m.every >= 6 && m.max === 4) || (m.id === "m" && m.every >= 8 && m.max === 3) ? 1 : 0;
// Les 4 doses suivantes, toujours espacées de l'écart. Si l'une ferait trop de doses en 24 h, « ok » dit à partir de quand elle serait possible.
function future(m, now) {
  const p = plan(m, now), list = S.takes.filter(x => x.med === m.id && x.at <= now + SOON).sort((a, b) => a.at - b.at), out = [];
  let at = p.ready ? now : p.due; list.push({ med: m.id, at, soon: true });
  for (let i = 0; i < 4; i++) {
    at += m.every * HOUR; const before = list.filter(x => x.at > at - DAY);
    out.push({ at, before, ok: before.length >= m.max ? before[before.length - m.max].at + DAY : 0, tol: before.length >= m.max && before.length < m.max + tolerated(m) });
    list.push({ med: m.id, at, soon: true });
  }
  return out;
}
// Fenêtre d'explication, en phrases simples : les deux règles, avec les vraies doses de l'historique.
function explain(m, f) {
  const now = Date.now(), list = f ? f.before : S.takes.filter(x => x.med === m.id && x.at > now - DAY && x.at <= now + SOON).sort((a, b) => a.at - b.at), n = list.length, max = !f && list.length > m.max ? m.max + tolerated(m) : m.max; if (n < max) return;
  const day = ms => { const d = dayName(ms); return d === dayName(now) ? t("aujourd'hui") : d === dayName(now + DAY) ? t("demain") : d === dayName(now - DAY) ? t("hier") : new Date(ms).toLocaleDateString(locale(), { weekday: "long", day: "numeric" }); };
  const at = ms => `<b>${t("{j} à {h}", { j: day(ms), h: clock(ms) })}</b>`;
  // key : la dose qui doit avoir 24 h pour qu'une place se libère.
  const key = list[n - max], free = key.at + DAY, prev = list[n - 1], gap = prev.at + m.every * HOUR, res = Math.max(gap, free), e = dec(String(m.every)), h = clock(key.at);
  const rows = `<ul class="num">${list.map(x => `<li class="${x === key ? "key" : ""}">${at(x.at)} <span class="sub">${x.soon ? t("dose prévue") : esc(drug(x))}</span></li>`).join("")}</ul>`;
  const slight = n => t("Avec {n} doses en 24 h, on entre un peu en surdose. Le médecin tolère une dose de plus, pas davantage. Fais vraiment attention et espace beaucoup plus les prochaines doses. En cas de doute, appelle le 145 (jour et nuit).", { n });
  $("whyTitle").textContent = f ? t("Pourquoi attendre {h} ?", { h: clock(res) }) : t("Quand donner la prochaine dose ?");
  if (f?.tol) $("whyTitle").textContent = t("{n}e dose en 24 h", { n: n + 1 });
  $("whyBody").innerHTML = f?.tol ? `<p class="res num">${emo(m)} ${t("Le mieux : attendre {q}", { q: at(res) })}</p>
    <p>${t("À {h}, les {e} heures d'attente sont bien passées. Mais il y a déjà {n} doses dans les 24 heures d'avant, et {max} est le maximum :", { h: clock(f.at), e, n, max })}</p>${rows}
    <p class="warn">${slight(max + 1)}</p>` : (n > m.max && !f ? `<p class="warn">${tri(n - m.max)} ${n <= m.max + tolerated(m) ? slight(n) : t("{n} doses notées en 24 h, maximum {max}.\nVérifie l'historique. Si elles ont vraiment été données, appelle Tox Info Suisse au 145 (jour et nuit).", { n, max: m.max }).replace("\n", "<br>")}</p>` : "")
    + `<p class="res num">${emo(m)} ${t("Pas avant {q}", { q: at(res) })}</p>` + (f
    ? `<p>${t("À {h}, les {e} heures d'attente sont bien passées. Mais il y a déjà {n} doses dans les 24 heures d'avant, et {max} est le maximum :", { h: clock(f.at), e, n, max })}</p>${rows}
      <p>${t("Il faut donc attendre que la dose de {h} ait 24 heures. Elle ne compte alors plus, et on peut en donner une nouvelle.", { h })}</p>`
    : `<p>${t("Il y a deux règles à respecter.")}</p>
      <h3>1. ${t("Attendre {e} heures entre deux doses", { e })}</h3><p>${t("La dernière dose a été donnée à {a}. {e} heures plus tard, on est {b}.", { a: clock(prev.at), e, b: at(gap) })}</p>
      <h3>2. ${t("Pas plus de {max} doses en 24 heures", { max })}</h3><p>${t("Dans les dernières 24 heures, {n} doses ont été données :", { n })}</p>${rows}
      <p>${t("On doit attendre que la dose de {h} ait 24 heures. Elle ne compte alors plus. Ce sera {b}.", { h, b: at(free) })}</p>
      <h3>${t("Donc")}</h3><p>${t("Les deux règles doivent être respectées. On prend donc l'heure la plus tardive : {b}.", { b: at(res) })}</p>`);
  $("why").showModal(); $("why").scrollTop = 0;
}

// « Annuler » reste 10 secondes après une saisie d'un toucher.
function offerUndo(msg, undo) {
  const u = $("undoBar"), close = () => { u.hidden = true; }; u.children[0].textContent = msg; u.children[1].textContent = t("Annuler"); u.hidden = false;
  u.children[1].onclick = () => { close(); undo(); }; clearTimeout(u._h); u._h = setTimeout(close, 10000);
}
function toast(msg) { if (Date.now() - failedAt < 500) return; const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200); }

const medOf = x => S.meds.find(o => o.id === x.med) ?? { name: "?", color: "var(--soft)", products: [] };
const EMOJI = { d: "💊", m: "🧯" }, emo = m => EMOJI[m.id] ?? "💊";   // une émoticône par groupe
// Photo de la boîte, seulement si le nom ET le dosage de la fiche sont les siens. Pour en ajouter une : un fichier dans img/, une ligne ici et une dans sw.js.
const PHOTOS = [[/^ponstan\b/i, /\b125 ?mg\b/i, "img/ponstan.webp"], [/^dafalgan\b/i, /\b300 ?mg\b/i, "img/dafalgan.webp"], [/^algifor\b/i, /\d ?ml\b/i, "img/algifor.webp"]], photoOf = p => PHOTOS.find(([n, d]) => n.test(p.name) && d.test(p.dose ?? ""))?.[2];
const photoBox = p => photoOf(p) ? `<button class="box" data-photo aria-label="${esc(t("Voir la photo : {m}", { m: p.name }))}"><img src="${photoOf(p)}" alt=""></button>` : "";
const photoName = p => photoOf(p) ? `<button class="named" data-photo>${esc(p.name)}</button>` : `<b>${esc(p.name)}</b>`;
const bindPhotos = (el, p) => el.querySelectorAll("[data-photo]").forEach(b => { b.onclick = () => showPhoto(p); });
const given = x => ({ name: drug(x), dose: doseOf(x) || sheetOf(x)?.dose || "" });   // dose notée -> sa fiche
function showPhoto(p) { $("photoTitle").textContent = p.name + (p.dose ? " · " + t(p.dose) : ""); $("photoImg").src = photoOf(p); $("photoImg").alt = p.name; $("photo").showModal(); }
// Nom affiché partout : celui de la fiche actuelle, si c'est le même médicament (majuscules, accents, ® et espaces ne comptent pas).
// Une dose notée garde ce qui a été écrit ; un autre médicament garde son nom. « Méfénamique » (acide méfénamique) est le Ponstan de la famille.
const same = s => String(s).normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase(), SAME = { ponstant: "ponstan", mefenamique: "ponstan", acidemefenamique: "ponstan" };
const sheetOf = x => { const k = same(x.prod || medOf(x).old || medOf(x).name); return medOf(x).products.find(p => same(p.name) === k) ?? medOf(x).products.find(p => same(p.name) === SAME[k]); };
const drug = x => sheetOf(x)?.name ?? (x.prod || medOf(x).old || medOf(x).name);   // médicament réellement donné
const doseOf = x => { const d = sheetOf(x)?.dose; return x.dose && d && same(x.dose.replace(/(\d)[.,](\d)/g, "$1virgule$2")) === same(d.replace(/(\d)[.,](\d)/g, "$1virgule$2")) ? d : x.dose; };   // la quantité ne change jamais, seulement son écriture
// Durée lisible : « 1 h 10 », « 25 min ».
const dur = ms => { const n = Math.max(1, Math.round(ms / 60000)), h = Math.floor(n / 60), m = n % 60; return !h ? t("{m} min", { m }) : m ? t("{h} h {m} min", { h, m: two(m) }) : t("{h} h", { h }); };

function addTake(med, at, prod) {
  if (S.takes.some(x => x.med === med && Math.abs(x.at - at) < 60000)) return toast(t("Déjà noté"));
  S.latest = newId(); S.takes.push({ id: S.latest, med, at, dose: prod.dose || undefined, prod: prod.name, by: S.me }); const id = S.latest; if (!save()) return;
  offerUndo(t("{m} noté à {h}", { m: prod.name, h: clock(at) }), () => { S.takes = S.takes.filter(x => x.id !== id); if (save()) toast(t("Annulé")); });
}
// Prise du même groupe trop proche de cette heure (pour éviter une dose notée ou donnée deux fois).
const tooClose = (m, at, id) => S.takes.filter(x => x.med === m.id && x.id !== id && Math.abs(x.at - at) < m.every * HOUR).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
// Message de l'app, à la place de ceux du navigateur (qui affichent l'adresse du site). La première ligne sert de titre.
// Sans « yes » : un simple « Fermer ». careful : le bouton noir est celui qui ne fait rien. Un message attend que le précédent soit fermé.
let sayLine = Promise.resolve();
const say = (text, o = {}) => (sayLine = sayLine.then(() => new Promise(res => {
  const d = $("say"), [title, ...rest] = text.split("\n"), no = $("sayNo"), yes = $("sayYes"), done = v => { if (d.open) d.close(); res(v); };
  $("sayTitle").textContent = title; $("sayBody").replaceChildren(...rest.map(l => { const p = document.createElement("p"); p.textContent = l; return p; }));
  no.hidden = !o.yes; no.textContent = o.no ?? t("Annuler"); yes.textContent = o.yes ?? t("Fermer");
  no.className = "btn" + (o.careful ? " main" : ""); yes.className = "btn" + (o.careful ? "" : " main"); $("sayBtns").className = o.yes ? "pair" : "";
  no.onclick = () => done(false); yes.onclick = () => done(!!o.yes); d.onclose = () => { if (!d.open) res(false); };   // bouton retour ; l'évènement d'un message précédent est ignoré
  d.showModal();
})));
// Pendant que le message est ouvert, une dose peut arriver d'un autre téléphone : on redemande si la dose gênante a changé.
async function okClose(m, at, id) {
  for (let seen; ;) {
    const c = tooClose(m, at, id); if (!c || c.id === seen) return true; seen = c.id;
    if (!await say(t("⚠️ Trop rapproché\n{p} est déjà noté à {h}.\nIl faut {e} h entre deux doses du même groupe.", { p: drug(c), h: clock(c.at), e: dec(String(m.every)) }), { yes: t("Noter quand même"), no: t("Ne pas noter"), careful: true })) return false;
  }
}

// Fenêtre date + heure, avec en option la température (o.v) ou le choix du médicament (o.list, o.prod).
function ask(title, init, o = {}) {
  return new Promise(res => {
    const d = $("dlg"), withT = "v" in o, ti = $("dlgTemp"), sel = $("dlgProd");
    $("dlgTitle").textContent = title; $("dlgWhen").value = isoLocal(init);
    $("dlgTempBox").hidden = !withT; ti.required = withT; ti.value = withT && o.v ? o.v.toFixed(1) : "";
    $("dlgProdBox").hidden = !o.list; sel.replaceChildren(...(o.list ?? []).map((p, i) => new Option(p.name + (p.dose ? " · " + t(p.dose) : ""), i, false, p.name === o.prod)));
    sel.required = !!o.list; if (o.list && o.list.length > 1 && !o.prod) sel.prepend(new Option(t("Choisir…"), "", true, true));
    // Une heure pas encore passée est refusée (15 minutes d'avance au plus) ; la fenêtre reste ouverte pour corriger.
    d.querySelector("form").onsubmit = e => { if (e.submitter?.value === "ok" && new Date($("dlgWhen").value).getTime() > Date.now() + SOON) { e.preventDefault(); say(t("Cette heure n'est pas encore passée.\nOn peut noter au maximum 15 minutes à l'avance. Vérifie la date et l'heure.")); } };
    d.onclose = () => {
      if (d.returnValue !== "ok" || !$("dlgWhen").value) return res(null);
      const at = new Date($("dlgWhen").value).getTime(), deg = Math.round(parseFloat(String(ti.value).replace(",", ".")) * 10) / 10;
      if (withT && !(deg >= 35 && deg <= 42)) { say(t("Température entre 35 et 42 °C, svp.")); return res(null); }
      res({ at, v: withT ? deg : undefined, prod: o.list?.[sel.value] });
    };
    d.returnValue = ""; d.showModal(); if (withT) setTimeout(() => ti.focus(), 50);
  });
}
function addTemp(v, at) {
  if (S.temps.some(x => x.v === v && Math.abs(x.at - at) < 60000)) return toast(t("Déjà noté"));
  deg = null; S.latest = newId(); S.temps.push({ id: S.latest, at, v, by: S.me }); const id = S.latest; if (!save()) return;
  offerUndo(t(Math.abs(Date.now() - at) > 120000 ? "{v} °C noté ({h})" : "{v} °C noté", { v: fmt(v), h: clock(at) }), () => { S.temps = S.temps.filter(x => x.id !== id); if (save()) toast(t("Annulé")); });
}

// ---- Affichage ----
const nameOf = by => S.names?.[by] || by;   // nom choisi, sinon celui du compte
const who = by => (S.icons?.[by] ? esc(S.icons[by]) + " " : "") + esc(nameOf(by));
const by = x => (x.by ? ` <span class="sub who">${t("par {p}", { p: who(x.by) })}</span>` : "") + (window.Sync?.isNew(x.id) ? ` <span class="new">${t("Nouveau")}</span>` : "");
// Tout en haut : la dernière chose notée, sur ce téléphone ou un autre.
function drawLatest(now) {
  const all = [...S.takes, ...S.temps], x = all.find(o => o.id === S.latest) ?? all.filter(o => o.at <= now + SOON).sort((a, b) => b.at - a.at)[0], p = $("latest");
  p.hidden = !x; if (!x) return;
  const fresh = !!window.Sync?.isNew(x.id), day = dayName(x.at) === dayName(now) ? "" : dayName(x.at) === dayName(now - DAY) ? t("hier") + " " : shortDay(x.at) + " ";
  p.className = "num" + (fresh ? " isNew" : "");
  p.innerHTML = `${x.med ? `<span>${emo(medOf(x))}</span>` : `<span class="dot" style="background:${heat(x.v)}"></span>`}<span class="grow"><span class="sub">${t("Dernier ajout")}</span> <b>${x.med ? esc(drug(x)) : fmt(x.v) + " °C"}</b> · ${day}${clock(x.at)}${by(x)}</span>`;
}
let pinOpen = null, deg = null, win = 1, filter = "all", likeOpen = null, tCut = null, tUp = true;   // tCut : température choisie sur la roulette fine
const REACTIONS = ["👍", "👎", "❤️", "✅", "😢", "💪"];
// Groupe arrêté : coché dans le coin de sa partie, qui se ferme. S.stop : { groupe: { v: arrêté, at: quand, k: "s" si stand-by, by: qui } }, le plus récent gagne.
// L'administrateur arrête ; les autres mettent en stand-by. Tout le monde peut enlever un stand-by, seul l'administrateur enlève un arrêt.
const peek = new Set();   // groupes arrêtés, ouverts pour consulter
const stopped = m => !!S.stop?.[m.id]?.v, onHold = m => stopped(m) && S.stop[m.id].k === "s", admin = () => !window.Sync?.medLock();
async function setStop(m) {
  const v = !stopped(m), hold = v ? !admin() : onHold(m), n = t(m.name), shared = window.Sync?.on();
  if (!await say(t(v && hold ? "Mettre « {m} » en stand-by ?\nSa partie se ferme sur tous les téléphones. L'historique reste." : !v ? "Reprendre « {m} » ?\nSa partie se rouvre et on peut de nouveau noter les doses." : shared ? "Arrêter « {m} » ?\nSa partie se ferme sur tous les téléphones. L'historique reste." : "Arrêter « {m} » ?\nSa partie se ferme. L'historique reste.", { m: n }), { yes: t(v && hold ? "Stand-by" : v ? "Arrêter" : "Reprendre") }) || stopped(m) === v) return;
  S.stop = { ...S.stop, [m.id]: { v, at: Math.max(Date.now(), (S.stop?.[m.id]?.at ?? 0) + 1), k: v && hold ? "s" : "", by: S.me ?? "" } };
  peek.delete(m.id); if (save()) { window.Sync?.sendStop(); toast(t(v && hold ? "{m} : en stand-by" : v ? "{m} : arrêté" : "{m} : repris", { m: n })); }
}
// La prochaine dose toujours en haut, les groupes arrêtés en bas. L'ordre ne bouge pas pendant qu'on touche l'écran,
// et « Donné » attend un instant après un changement : pas de dose notée au mauvais endroit.
let order = [], movedAt = -1e9, touchedAt = -1e9, ticking = false;
addEventListener("pointerdown", () => { touchedAt = performance.now(); }, true);
function sortMeds(now) {
  const rank = m => { const p = plan(m, now); return stopped(m) ? Infinity : p.ready ? 0 : p.due; }, next = [...S.meds].map(m => [rank(m), m]).sort((x, y) => x[0] === y[0] ? 0 : x[0] - y[0]).map(x => x[1].id);
  if (next.join() !== order.join() && !(ticking && order.length === next.length && performance.now() - touchedAt < 5000)) { if (order.length) movedAt = performance.now(); order = next; }
  return order.map(id => S.meds.find(m => m.id === id)).filter(Boolean);
}
const openDays = new Set(), closedDays = new Set(), cutClosed = new Set();
function render() {
  const now = Date.now();
  $("todayTxt").textContent = new Date(now).toLocaleDateString(locale(), { weekday: "short" }) + " " + new Date(now).toLocaleDateString(locale(), { day: "numeric", month: "short" }).replace(/ /g, "\u00a0");
  drawLatest(now);
  $("meds").innerHTML = "";
  const dayTag = at => dayName(at) === dayName(now) ? t("aujourd'hui") : dayName(at) === dayName(now + DAY) ? t("demain") : new Date(at).toLocaleDateString(locale(), { weekday: "short", day: "numeric" });
  const linked = window.Sync ? window.Sync.canStop() : true;
  for (const m of sortMeds(now)) {
    const p = plan(m, now), c = document.createElement("div"), after = future(m, now), off = stopped(m), nth = p.next && !minor(p.next) ? `<button class="nth">⚠️ ${t("{n}e dose", { n: p.next.before.length + 1 })} ${t("/ 24 h")}</button>` : ""; c.className = "med" + (off ? " off" : ""); c.dataset.m = m.id;
    const hold = off ? onHold(m) : !admin(), word = t(hold ? "Stand-by" : "Arrêt"), locked = !linked || (off && !hold && !admin());
    const box = locked ? "" : `<button class="stop" role="checkbox" aria-checked="${off}" aria-label="${esc(word + " : " + t(m.name))}"><i>${hold ? ICON.pause : ICON.checks}</i>${word}</button>`;
    if (off) {   // partie fermée : le nom, la date d'arrêt, et la dernière dose si elle a moins de 24 h
      // La flèche ouvre pour consulter seulement : rien à noter, et le groupe reste arrêté.
      const last = S.takes.filter(x => x.med === m.id && x.at <= now + SOON).sort((x, y) => y.at - x.at)[0], open = peek.has(m.id), when = at => `<b>${t("{j} à {h}", { j: dayName(at) === dayName(now) ? t("aujourd'hui") : dayName(at) === dayName(now - DAY) ? t("hier") : dayName(at) === dayName(now + DAY) ? t("demain") : shortDay(at).toLowerCase(), h: clock(at) })}</b>`;
      c.innerHTML = `<h2><span aria-hidden="true">${emo(m)}</span>${esc(t(m.name))}</h2>${box}<button class="peek num" aria-expanded="${open}">${t(hold ? "Stand-by : {d}" : "Arrêté : {d}", { d: shortDay(S.stop[m.id].at).toLowerCase() + (hold ? ", " + clock(S.stop[m.id].at) : "") })}${S.stop[m.id].by && hold ? "<br>" + t("par {p}", { p: who(S.stop[m.id].by) }) : ""}${svgIcon('<path d="M6 9l6 6 6-6"/>', 16)}</button>
        ${open ? `<div class="past num">${last ? `<div>${t("Dernière dose")}<br><b>${esc(drug(last))}</b>, ${when(last.at)}</div><div>${t("Dose suivante possible dès")}<br>${when(plan(m, last.at).due)}</div>` : `<div>${t("Aucune dose notée")}</div>`}${locked ? "" : `<div class="sub">${t("Pour donner à nouveau, décoche « {b} ».", { b: word })}</div>`}</div>` : ""}`;
      c.querySelector(".peek").onclick = () => { open ? peek.delete(m.id) : peek.add(m.id); render(); document.querySelector(`.med[data-m="${CSS.escape(m.id)}"] .peek`)?.focus({ preventScroll: true }); };
      if (box) c.querySelector(".stop").onclick = () => setStop(m); $("meds").append(c); continue;
    }
    const today = dayName(p.due) === dayName(now), full = p.n >= m.max;
    c.innerHTML = `<h2><span aria-hidden="true">${emo(m)}</span>${esc(t(m.name))}${p.n > m.max ? `<button class="over">${tri(p.n - m.max)} ${t("Attention surdose")}</button>` : ""}</h2>${box}
      ${p.ready ? `<div class="now ok"><div><div class="lbl">${t("Dose possible")}</div><div class="big">${t("Maintenant")}</div></div><div class="side">${p.last ? t("depuis {d}", { d: dur(now - p.due) }) : ""}${nth}</div></div>`
        : `<div class="now wait"><div><div class="lbl">${t("Prochaine dose")}</div><div class="big num">${clock(p.due)}</div></div><div class="side">${today ? "" : dayTag(p.due) + ", "}${t("dans {d}", { d: dur(p.due - now) })}${nth}</div></div>`}
      <p class="medInfo num">${p.last ? t("Dernière dose : {p} à {h}", { p: photoName(given(p.last)), h: "<b>" + clock(p.last.at) + "</b>" }) : t("Aucune dose depuis 24 h")}<br><span class="sub">${full ? t(p.n > m.max ? "Maximum dépassé : {n} sur {max} en 24 h" : "Maximum atteint : {n} sur {max} en 24 h", { n: p.n, max: m.max }) + ` <button class="why" aria-label="${t("Comprendre pourquoi")}">${tri(p.n - m.max)}</button>` : t("{n} sur {max} en 24 h", { n: p.n, max: m.max })}</span></p>
      <div class="nextT">${t(p.ready ? "Prochaines prises, si donné maintenant" : "Prochaines prises")}</div><div class="next">${after.map((f, i) => { const show = f.ok && !minor(f), tag = show ? "button" : "div"; return `<${tag} class="${dayName(f.at) === dayName(now) ? "" : "tom"}"${show ? ` data-f="${i}"` : ""}><b class="num">${clock(f.at)}</b>${dayTag(f.at)}${show ? `<span class="late num">⚠️ ${t("{n}e dose", { n: f.before.length + 1 })} <span class="per">${t("/ 24 h")}</span>${f.tol ? "" : "<br>" + t("plutôt {h}", { h: clock(f.ok) })}</span>` : ""}</${tag}>`; }).join("")}</div>
      ${S.takes.some(x => x.med === m.id && x.at > now + SOON) ? `<p class="soon">⚠️ ${t("Une dose est notée à une heure pas encore passée. Elle ne compte pas : corrige-la dans l'historique.")}</p>` : ""}
      <div class="give"></div><button class="text center later">${t("Noter une dose à une autre heure")}</button>`;
    if (box) c.querySelector(".stop").onclick = () => setStop(m);
    c.querySelectorAll(".over,.why").forEach(b => { b.onclick = () => explain(m, p.n > m.max ? null : p.next); });
    if (p.last) bindPhotos(c.querySelector(".medInfo"), given(p.last));
    if (nth) c.querySelector(".nth").onclick = () => explain(m, p.next);
    c.querySelectorAll("[data-f]").forEach(b => { b.onclick = () => explain(m, after[b.dataset.f]); });
    for (const prod of m.products) {
      const r = document.createElement("div"); r.className = "prod";
      r.innerHTML = `${photoBox(prod)}<div class="grow">${photoName(prod)}${prod.dose ? `<div class="sub">${esc(t(prod.dose))}</div>` : ""}</div><button class="btn take ${p.ready ? "main" : "early"}" aria-label="${esc(prod.name)} : ${t(p.ready ? "Donné" : "Trop tôt")}">${t(p.ready ? "Donné" : "Trop tôt")}</button>`;
      bindPhotos(r, prod);
      r.querySelector(".take").onclick = async () => {
        if (performance.now() - movedAt < 1200) return;
        for (let seen; ;) {
          const q = plan(m, Date.now()); if (q.ready || q.last.id === seen) break; seen = q.last.id;
          if (!await say(t("⚠️ Trop tôt\n{p} a été donné à {h}.\nProchaine dose : {q}.\nNote-le seulement si tu l'as vraiment donné.", { p: drug(q.last), h: clock(q.last.at), q: clock(q.due) }), { yes: t("Noter quand même"), no: t("Ne pas noter"), careful: true })) return;
        }
        addTake(m.id, Date.now(), prod);
      };
      c.querySelector(".give").append(r);
    }
    c.querySelector(".later").onclick = async () => { const r = await ask(t(m.name), Date.now(), { list: m.products }); if (r && await okClose(m, r.at)) addTake(m.id, r.at, r.prod); };
    $("meds").append(c);
  }
  $("medList").innerHTML = ""; const lock = window.Sync?.medLock() ?? ""; $("medLock").hidden = !lock; $("wipe").hidden = !!lock; $("medLock").textContent = lock && t(lock);
  for (const m of S.meds) {
    const r = document.createElement("div"); r.className = "sheet";
    r.innerHTML = `<span aria-hidden="true">${emo(m)}</span><div class="grow"><b>${esc(t(m.name))}</b>${m.products.map(p => `<div class="sheetProd">${photoBox(p)}<div>${photoOf(p) ? photoName(p) : esc(p.name)}${p.dose ? ` <span class="sub">${esc(t(p.dose))}</span>` : ""}</div></div>`).join("")}
      <div class="sub">${t("Au moins {e} h entre deux doses, {max} par 24 h au plus", { e: dec(String(m.every)), max: m.max })}</div></div><button class="text edit" aria-label="${t("Modifier {m}", { m: esc(t(m.name)) })}">${t("Modifier")}</button>`;
    r.querySelector(".edit").hidden = !!lock; r.querySelector(".edit").onclick = () => editMed(m); r.querySelectorAll(".sheetProd").forEach((d, i) => bindPhotos(d, m.products[i])); $("medList").append(r);
  }

  const temps = [...S.temps].sort((a, b) => a.at - b.at), lastT = temps[temps.length - 1];
  $("lastTemp").textContent = lastT ? fmt(lastT.v) + " °C · " + clock(lastT.at) : t("Aucune mesure");
  $("tundo").hidden = !lastT; $("tundo").innerHTML = ICON.undo;
  // Deux touches : le degré, puis le dixième. Le degré de la dernière mesure est déjà ouvert.
  const recent = lastT && now - lastT.at < 6 * HOUR ? lastT : null, d0 = deg ?? Math.min(40, Math.max(37, Math.floor(recent ? recent.v : 37)));
  $("degs").innerHTML = ""; $("chips").innerHTML = "";
  for (let d = 37; d <= 40; d++) {
    const b = document.createElement("button"); b.className = d === d0 ? "on" : ""; b.setAttribute("aria-pressed", d === d0); b.textContent = d + "°"; paint(b, d, 1);
    b.onclick = () => { deg = d; render(); }; $("degs").append(b);
  }
  for (let i = 0; i < 10; i++) {
    const v = (d0 * 10 + i) / 10, b = document.createElement("button"); b.className = "chip" + (recent && recent.v === v ? " on" : ""); b.textContent = fmt(v); paint(b, v, .1);
    b.onclick = () => { addTemp(v, Date.now()); }; $("chips").append(b);
  }

  // Courbe
  const takes = [...S.takes].filter(x => x.at <= now + SOON).sort((a, b) => a.at - b.at), end = Math.max(now, ...[...S.takes, ...S.temps].map(x => x.at).filter(at => at <= now + SOON));
  // La période demandée commence à la première donnée : pas de vide au début.
  const start = win === 0 ? -Infinity : now - win * DAY, firstIn = Math.min(temps.find(x => x.at >= start)?.at ?? now, takes.find(x => x.at >= start)?.at ?? now);
  const from = Math.max(start, Math.min(firstIn, now - HOUR / 2)), cutStart = win && from - start > win * DAY * .08;
  const shown = temps.filter(x => x.at >= from && x.at <= end), shownT = takes.filter(x => x.at >= from);
  const showAvg = !!S.lines, tr = trend(shown, shownT, from, end), some = shown.length || shownT.length;
  for (const [id, on] of [["lineBtn", showAvg], ["textBtn", !S.hideText]]) { $(id).setAttribute("aria-pressed", on); $(id).firstElementChild.innerHTML = ICON.check; }
  $("curve").innerHTML = !shown.length && !shownT.length ? `<div class="empty">${t("Pas encore de mesure ni de prise sur cette période")}</div>` : (cutStart ? `<p class="note" style="margin:6px 0 0; text-align:center">${t("{p} demandés, relevés depuis {d}", { p: periodName(), d: (dayName(from) === dayName(now) ? "" : new Date(from).toLocaleDateString(locale(), { day: "numeric", month: "short" }) + " ") + clock(from) })}</p>` : "") + curveSvg(shown, shownT, from, end, showAvg ? tr : { segs: [], fit: null }) +
    `<div class="legend">${S.meds.map(m => `<span>${emo(m)} ${esc(t(m.name))}</span>`).join("")}<span><i style="width:22px; background:linear-gradient(90deg,${[37, 38, 39, 40, 40.9].map(heat).join()})"></i>${t("Température")}</span>${showAvg ? `<span><i class="dash"></i>${t("Moyenne entre prises")}</span>` : ""}${showAvg && tr.fit ? `<span><i class="dash dot2"></i>${t("Tendance")}</span>` : ""}</div>`;
  $("curveText").innerHTML = some && !S.hideText ? trendText(tr) : "";
  drawBadge(shownT);

  // Historique
  const isT = filter === "t", tenth = v => Math.round(v * 10);
  if ($("tFilter").hidden === isT) { $("tFilter").hidden = !isT; tWheel.draw(); }
  syncTemps(); $("tDir").children[0].className = tUp ? "on" : ""; $("tDir").children[1].className = tUp ? "" : "on"; $("tDir").setAttribute("aria-label", t(tUp ? "Au-dessus, toucher pour en dessous" : "En dessous, toucher pour au-dessus"));
  const cut = isT ? tCut : null;
  const ev = [...S.takes.map(x => ({ ...x, kind: "take" })), ...S.temps.map(x => ({ ...x, kind: "temp" }))]
    .filter(x => filter === "all" || (filter === "meds" ? x.kind === "take" : isT ? x.kind === "temp" && (cut === null || (tUp ? tenth(x.v) >= tenth(cut) : tenth(x.v) <= tenth(cut))) : x.med === filter)).sort((a, b) => b.at - a.at);
  $("tInfo").hidden = cut === null; if (cut !== null) $("tInfo").textContent = t(tUp ? "{v} °C et plus" : "{v} °C et moins", { v: fmt(cut) }) + " : " + tn(ev.length, "{n} mesure", "{n} mesures");
  const h = $("hist"); h.innerHTML = ev.length ? "" : `<div class="empty">${t("Rien de noté pour l'instant")}</div>`;
  const today = dayName(now), groups = new Map();
  for (const x of ev) { const dn = dayName(x.at); if (!groups.has(dn)) groups.set(dn, []); groups.get(dn).push(x); }
  for (const [dn, list] of groups) {
    const nT = list.filter(x => x.kind === "take").length, nM = list.length - nT;
    const det = document.createElement("details"); det.className = "dayBox"; det.open = cut !== null ? !cutClosed.has(dn) : openDays.has(dn) || (dn === today && !closedDays.has(dn));
    det.innerHTML = `<summary><svg class="arrow" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg><span class="grow">${dn === today ? t("Aujourd'hui") : shortDay(list[0].at)}</span><span class="sub">${[nT && tn(nT, "{n} prise", "{n} prises"), nM && tn(nM, "{n} mesure", "{n} mesures")].filter(Boolean).join(" · ")}</span></summary>`;
    det.ontoggle = () => { if (cut !== null) det.open ? cutClosed.delete(dn) : cutClosed.add(dn); else if (det.open) { openDays.add(dn); closedDays.delete(dn); } else { openDays.delete(dn); closedDays.add(dn); } };
    h.append(det);
    for (const x of list) {
    const m = medOf(x), it = document.createElement("div"), c = S.colors?.[x.by], likes = S.likes?.[x.id] ?? [], mine = window.Sync?.myLike(x.id), can = window.Sync?.canLike();
    it.className = "item " + (x.kind === "take" ? "isMed " : "") + (c in PALETTE ? "own " + c : ""); it.dataset.id = x.id;
    const loved = likes.length ? `<div class="likes">${likes.map(([n, r]) => esc(r) + " " + esc(nameOf(n))).join(" · ")}</div>` : "";
    it.innerHTML = (can ? `<button class="like" aria-expanded="${likeOpen === x.id}" aria-label="${t("Réagir")}">${mine || ICON.heart}</button>` : "") + (x.kind === "take"
      ? `<span class="mTile" style="--m:${m.color}" aria-hidden="true">${emo(m)}</span><div class="grow"><span class="t">${clock(x.at)}</span> <b>${esc(drug(x))}</b>${x.dose ? `<div class="sub">${esc(t(doseOf(x)))}</div>` : ""}<div>${by(x)}</div>${loved}</div>`
      : `<span class="pill num" style="background:${heat(x.v)}; color:${inkOn(heat(x.v))}">${fmt(x.v)} °C</span><div class="grow"><span class="t">${clock(x.at)}</span>${by(x)}${loved}</div>`);
    if (can) it.querySelector(".like").onclick = () => { likeOpen = likeOpen === x.id ? null : x.id; render(); };
    const e = document.createElement("button"); e.className = "icon"; e.innerHTML = ICON.edit; e.setAttribute("aria-label", t("Modifier"));
    e.onclick = async () => {
      if (x.kind === "take") {
        const g = medOf(x), now = { name: drug(x), dose: doseOf(x) ?? "" }, list = g.products.some(p => p.name === now.name) ? g.products.map(p => p.name === now.name ? now : p) : [now, ...g.products];
        const r = await ask(t("Modifier la prise"), x.at, { list, prod: now.name }); if (!r || !await okClose(g, r.at, x.id)) return;
        const o = S.takes.find(o => o.id === x.id); if (!o) return;
        o.at = r.at; if (r.prod.name !== now.name) { o.prod = r.prod.name; o.dose = r.prod.dose || undefined; } save(); return;
      }
      const r = await ask(t("Modifier la mesure"), x.at, { v: x.v }); if (!r) return; const o = S.temps.find(o => o.id === x.id); if (!o) return; o.at = r.at; o.v = r.v; save();
    };
    const del = document.createElement("button"); del.className = "icon"; del.innerHTML = ICON.del; del.setAttribute("aria-label", t("Supprimer"));
    del.onclick = async () => { if (!await say(t("Supprimer cette ligne ({h}) ?", { h: clock(x.at) }), { yes: t("Supprimer") })) return; if (x.kind === "take") S.takes = S.takes.filter(o => o.id !== x.id); else S.temps = S.temps.filter(o => o.id !== x.id); save(); };
    it.append(e, del); det.append(it);
    if (can && likeOpen === x.id) {
      const row = document.createElement("div"); row.className = "likeRow"; row.setAttribute("role", "group"); row.setAttribute("aria-label", t("Réagir"));
      for (const r of REACTIONS) { const b = document.createElement("button"); b.textContent = r; b.className = r === mine ? "on" : ""; b.setAttribute("aria-pressed", r === mine); b.onclick = () => { likeOpen = null; window.Sync.like(x.id, r === mine ? "" : r); render(); }; row.append(b); }
      det.append(row);
    }
    }
  }

  // Rappel de sauvegarde
  const count = S.takes.length + S.temps.length, ago = S.lastBackup ? Math.floor((now - S.lastBackup) / DAY) : null;
  const shared = window.Sync?.on();
  $("saveInfo").innerHTML = [
    tn(count, shared ? "{n} entrée gardée sur ce téléphone et dans le partage." : "{n} entrée gardée sur ce téléphone.", shared ? "{n} entrées gardées sur ce téléphone et dans le partage." : "{n} entrées gardées sur ce téléphone."),
    ago === null ? (count ? `<span class="warn">${t("Jamais sauvegardé.")}</span>` : "") : ago >= 3 ? `<span class="warn">${t("Dernière sauvegarde il y a {n} jours.", { n: ago })}</span>` : t(ago ? "Dernière sauvegarde : il y a {n} j." : "Dernière sauvegarde : aujourd'hui.", { n: ago }),
    t("« Sauvegarder » crée un fichier à garder dans Drive, par mail, etc."),
  ].filter(Boolean).join(" ");
}

// Moyenne de la température entre deux prises (tous médicaments), et pente générale (droite de tendance).
const pct = (a, b) => (b - a) / a * 100;
const arrow = (a, b) => { const d = b - a; return Math.abs(d) < 0.1 ? { s: "≈", c: "var(--soft)", w: "stable" } : d < 0 ? { s: "▼", c: "#3F6E4E", w: "en baisse" } : { s: "▲", c: "#A8312A", w: "en hausse" }; };
const pc = v => (v > 0 ? "+" : v < 0 ? "−" : "") + dec(Math.abs(v).toFixed(1)) + " %";
function trend(pts, takes, from, to) {
  const cuts = [from, ...takes.map(k => k.at), to], segs = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], inn = pts.filter(p => p.at >= a && (p.at < b || (i === cuts.length - 2 && p.at <= b)));
    segs.push({ a, b, take: i > 0 ? takes[i - 1] : null, avg: inn.length ? inn.reduce((s, p) => s + p.v, 0) / inn.length : null, n: inn.length });
  }
  segs.forEach((g, i) => { const prev = segs.slice(0, i).reverse().find(o => o.avg != null); g.prev = g.avg != null && prev ? prev.avg : null; });
  let fit = null;
  if (pts.length >= 3 && pts[pts.length - 1].at - pts[0].at >= HOUR) {
    const n = pts.length, mx = pts.reduce((s, p) => s + p.at, 0) / n, my = pts.reduce((s, p) => s + p.v, 0) / n;
    const k = pts.reduce((s, p) => s + (p.at - mx) * (p.v - my), 0) / pts.reduce((s, p) => s + (p.at - mx) ** 2, 0);
    const t0 = pts[0].at, t1 = pts[n - 1].at; fit = { t0, t1, v0: my + k * (t0 - mx), v1: my + k * (t1 - mx), perHour: k * HOUR };
  }
  return { segs, fit };
}
function trendText(tr) {
  let s = "";
  if (tr.fit) { const f = tr.fit, a = arrow(f.v0, f.v1), d = f.v1 - f.v0;
    s += `<p class="trend"><b style="color:${a.c}">${a.s} ${t("Tendance " + a.w)}</b> : ${t("{d} °C sur la période ({p}), environ {r} °C par heure.", { d: (d >= 0 ? "+" : "−") + fmt(Math.abs(d)), p: pc(pct(f.v0, f.v1)), r: (d >= 0 ? "+" : "−") + fmt(Math.abs(f.perHour)) })}</p>`; }
  const eff = tr.segs.filter(g => g.take && g.avg != null && g.prev != null).reverse().slice(0, 5);
  if (eff.length) s += `<div class="effects"><div class="sub" style="margin:8px 0 4px">${t("Après chaque prise (moyenne avant → après)")}</div>` + eff.map(g => {
    const m = medOf(g.take), a = arrow(g.prev, g.avg);
    return `<div class="eff"><span>${emo(m)}</span><span class="grow">${esc(t(m.name))} ${clock(g.take.at)}</span><span class="t">${fmt(g.prev)} → ${fmt(g.avg)}</span><b style="color:${a.c}; min-width:74px; text-align:right">${a.s} ${pc(pct(g.prev, g.avg))}</b></div>`;
  }).join("") + `</div>`;
  else if (!tr.fit) s += `<p class="trend sub"><i>${t("Il faut des mesures avant et après une prise pour voir l'effet.")}</i></p>`;
  return s;
}

// Toucher une icône du graphique : un écusson dit quel médicament a été donné. Un seul ouvert à la fois.
function drawBadge(takes) {
  $("curve").querySelector(".badge")?.remove();
  const pin = [...$("curve").querySelectorAll(".pin")].find(g => g.dataset.k === pinOpen); if (!pin) { pinOpen = null; return; }
  const i = takes.findIndex(k => k.id === pinOpen), m = medOf(takes[i]), all = takes.slice(i).filter(k => k.med === m.id).slice(0, +pin.dataset.n).reverse(), svg = $("curve").querySelector("svg");
  const at = k => (dayName(k.at) === dayName(Date.now()) ? "" : new Date(k.at).toLocaleDateString(locale(), { day: "numeric", month: "short" }) + " ") + clock(k.at);
  const d = document.createElement("div"); d.className = "badge"; d.style.setProperty("--m", m.color); d.setAttribute("role", "status");
  d.innerHTML = `<div class="num">${all.length === 1 ? `<b>${esc(drug(all[0]))}</b><br>${all[0].dose ? esc(t(doseOf(all[0]))) + "<br>" : ""}${at(all[0])}` : all.slice(0, 4).map(k => `<b>${esc(drug(k))}</b> ${at(k)}`).join("<br>") + (all.length > 4 ? `<br>${t("et {n} de plus", { n: all.length - 4 })}` : "")}</div>`;
  $("curve").append(d);
  const w = d.offsetWidth / 2, x = +pin.dataset.x; d.style.left = Math.min(Math.max(x, w), $("curve").clientWidth - w) + "px"; d.style.top = svg.getBoundingClientRect().top - $("curve").getBoundingClientRect().top + +pin.dataset.y + "px";
}
const touchPin = e => { const k = e.target.closest?.(".pin")?.dataset.k ?? null, next = k === pinOpen ? null : k; if (next !== pinOpen) { pinOpen = next; render(); } };
document.addEventListener("click", touchPin);
$("curve").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touchPin(e); } });

function curveSvg(pts, takes, from, to, tr) {
  const long = to - from > 25 * HOUR, lanes = S.meds.filter(m => takes.some(k => k.med === m.id));
  const vs = pts.map(p => p.v), lo = Math.min(36.8, ...vs.map(v => v - 0.2)), hi = Math.max(40.2, ...vs.map(v => v + 0.2));
  const W = Math.max($("curve").clientWidth, 260), T = 12 + lanes.length * 22, H = 160 + T, L = 34, R = 34, B = 34, A = H - 20;   // A : bas du dessin, au-dessus des heures
  const x = t => L + (t - from) / Math.max(to - from, 1) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${t("Courbe de température et prises de médicaments")}">`;
  for (let g = Math.ceil(lo); g <= Math.floor(hi); g++) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="currentColor" stroke-opacity=".15"/><text x="4" y="${y(g) + 4}" font-size="11" fill="currentColor" opacity=".6">${g}°</text>`;
  // Heures, ou dates à chaque minuit si la période est longue, jamais plus que la place disponible.
  const tick = (at, lab) => { s += `<text x="${Math.min(Math.max(x(at), L + 14), W - 18)}" y="${H - 4}" font-size="11" fill="currentColor" opacity=".7" text-anchor="middle">${lab}</text>`; };
  if (to - from > 36 * HOUR) {
    const nights = []; const d = new Date(from); d.setHours(24, 0, 0, 0); while (d.getTime() <= to) { nights.push(d.getTime()); d.setDate(d.getDate() + 1); }
    const step = Math.ceil(nights.length / Math.max(1, Math.floor((W - L - R) / 42))); nights.filter((_, i) => i % step === 0).forEach(at => { const d = new Date(at); s += `<line x1="${x(at)}" x2="${x(at)}" y1="${T}" y2="${A}" stroke="currentColor" stroke-opacity=".1"/>`; tick(at, two(d.getDate()) + "." + two(d.getMonth() + 1)); });
  } else for (let i = 0; i <= 4; i++) { const at = from + (to - from) * i / 4; tick(at, clock(at)); }
  // Prises : une ligne par groupe. Trop serrées, elles se regroupent en une icône avec leur nombre.
  lanes.forEach((m, row) => {
    const cy = 12 + row * 22, bins = [];
    for (const k of takes.filter(k => k.med === m.id)) {
      const X = x(k.at), b = bins[bins.length - 1];
      const joined = b && X - b.x < 44; if (joined) b.list.push(k); else bins.push({ x: X, list: [k] });
      if (joined && long) continue;   // un seul trait par icône sur une longue période
      s += `<line x1="${X}" x2="${X}" y1="${T - 2}" y2="${A}" style="stroke:${m.color}" stroke-width="${long ? 1 : 1.5}" opacity="${long ? .3 : .55}"/>`;
    }
    let end = 2;
    bins.forEach((b, i) => {
      const n = b.list.length, next = bins[i + 1]?.x ?? 1e9, lab = n > 1 ? "×" + n : long ? "" : clock(b.list[0].at), w = n > 1 ? 9 + 7 * String(n).length : 36;
      const right = b.x + 9 + w <= W && b.x + 9 + w < next - 10, left = !right && b.x - 9 - w > end;
      s += `<g class="pin" role="button" tabindex="0" data-k="${esc(b.list[0].id)}" data-n="${n}" data-x="${b.x}" data-y="${cy - 9}"><rect x="${b.x - 22}" y="${row ? cy - 11 : 0}" width="44" height="${row === lanes.length - 1 ? T + 18 - (row ? cy - 11 : 0) : cy + 11}" fill="transparent"/><title>${b.list.map(k => t("{m} à {h}", { m: esc(drug(k)), h: clock(k.at) })).join("\n")}</title><text x="${b.x}" y="${cy + 5}" font-size="14" text-anchor="middle">${emo(m)}</text>`;
      if (lab && (right || left)) s += `<text x="${right ? b.x + 10 : b.x - 10}" y="${cy + 4}" font-size="10" font-weight="700" text-anchor="${right ? "start" : "end"}" style="fill:${m.color}">${lab}</text>`;
      s += `</g>`; end = b.x + 9 + (right && lab ? w : 0);
    });
  });
  // Moyennes entre prises : trait gris pointillé à la hauteur de la moyenne, avec la variation en %.
  for (const g of tr.segs) if (g.avg != null) {
    const xa = x(g.a) + 6, xb = x(g.b) - 6, Y = y(g.avg); if (xb - xa < 14) continue;
    s += `<line x1="${xa}" x2="${xb}" y1="${Y}" y2="${Y}" stroke="var(--ink)" stroke-width="8" stroke-linecap="round" opacity=".16"><title>${t("Moyenne {v} °C", { v: fmt(g.avg) })}</title></line>`;
    if (!long && g.prev != null && xb - xa > 50) { const a = arrow(g.prev, g.avg); s += `<text x="${(xa + xb) / 2}" y="${A - 3}" font-size="10" font-weight="700" text-anchor="middle" style="fill:${a.c}; paint-order:stroke; stroke:var(--box); stroke-width:4px">${a.s} ${pc(pct(g.prev, g.avg))}</text>`; }
  }
  if (tr.fit) s += `<line x1="${x(tr.fit.t0)}" x2="${x(tr.fit.t1)}" y1="${y(tr.fit.v0)}" y2="${y(tr.fit.v1)}" stroke="var(--ink)" stroke-width="3.5" stroke-dasharray="0 8" stroke-linecap="round" opacity=".85"><title>${t("Tendance")}</title></line>`;
  if (pts.length) {
    // D'un point à l'autre, la couleur passe de celle du premier à celle du second.
    if (pts.length > 1) {
      s += `<polyline fill="none" stroke="#1B1B1A" stroke-width="${long ? 3.5 : 5}" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => x(p.at) + "," + y(p.v)).join(" ")}"/>`;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], c = `x1="${x(a.at)}" y1="${y(a.v)}" x2="${x(b.at)}" y2="${y(b.v)}"`, ca = heat(a.v), cb = heat(b.v);
        if (ca !== cb) s += `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" ${c}><stop stop-color="${ca}"/><stop offset="1" stop-color="${cb}"/></linearGradient>`;
        s += `<line class="seg" ${c} stroke="${ca === cb ? ca : `url(#g${i})`}" stroke-width="${long ? 2 : 3}" stroke-linecap="round"/>`; }
    }
    for (const p of pts) s += `<circle cx="${x(p.at)}" cy="${y(p.v)}" r="${long ? 2.8 : 4.5}" fill="${heat(p.v)}" stroke="#1B1B1A"><title>${fmt(p.v)} °C · ${clock(p.at)}</title></circle>`;
  }
  return s + `</svg>`;
}

// ---- Sauvegarde / restauration ----
const stamp = () => { const d = new Date(); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + "_" + two(d.getHours()) + "h" + two(d.getMinutes()); };
async function giveFile(name, text, type) {
  const file = new File([text], name, { type });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === "AbortError") return false; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
$("export").onclick = async () => {
  const data = JSON.stringify({ app: "suivi-medicaments", version: 1, saved: new Date().toISOString(), meds: S.meds, takes: S.takes, temps: S.temps }, null, 1);
  if (await giveFile("medicaments_" + stamp() + ".json", data, "application/json")) { S.lastBackup = Date.now(); save(); toast(t("Sauvegarde créée")); }
};
$("csv").onclick = () => inFrench(() => {   // toujours en français, pour le médecin
  const cell = t => /[;"\n]/.test(t) ? '"' + String(t).replace(/"/g, '""') + '"' : t;
  const rows = [["date", "heure", "type", "valeur", "dose", "groupe"], ...[...S.takes.map(x => [x.at, "prise", drug(x), doseOf(x) ?? "", medOf(x).name]), ...S.temps.map(x => [x.at, "température", fmt(x.v), "", ""])]
    .sort((a, b) => a[0] - b[0]).map(([at, k, v, d, g]) => [new Date(at).toLocaleDateString("fr-CH"), clock(at).replace("h", ":"), k, cell(v), cell(d), cell(g)])];
  giveFile("medicaments_" + stamp() + ".csv", "\ufeff" + rows.map(r => r.join(";")).join("\r\n"), "text/csv");
});
// Ajoute ce qui manque, sans rien effacer et sans doublon (même ligne, ou même type à la même minute). Rend le nombre de lignes ajoutées.
async function mergeSave(d, sameIds) {
  if (!Array.isArray(d?.takes)) throw 0;
  const meds = Array.isArray(d.meds) && d.meds.every(m => m.id && m.name && m.every > 0 && m.max > 0) ? groupMeds(d.meds) : [];
  if (meds.length && !window.Sync?.medLock() && JSON.stringify(meds) !== JSON.stringify(S.meds)
    && await say(t("Cette sauvegarde contient aussi les réglages des médicaments (noms, doses, règles).\nLes reprendre ?"), { yes: t("Oui"), no: t("Non") })) {
    for (const m of meds) {
      const o = S.meds.find(x => x.id === m.id), v = { id: String(m.id), name: String(m.name), every: +m.every, max: +m.max, color: o?.color ?? (/^var\(--\w+\)$/.test(m.color) ? m.color : "var(--soft)"), old: String(m.old ?? ""), products: m.products.map(p => ({ name: String(p.name), dose: String(p.dose ?? "") })) };
      if (o) Object.assign(o, v); else S.meds.push(v);
    }
  }
  const key = x => (x.med ?? "t" + x.v) + "@" + Math.round(x.at / 60000), all = [...S.takes, ...S.temps], have = new Set(all.map(key)), ids = new Set(all.map(x => x.id)); let added = 0;
  const missing = x => Number.isFinite(+x.at) && !have.has(key(x)) && !(sameIds && ids.has(x.id)), id = x => sameIds && /^[\w.-]{1,80}$/.test(x.id) ? x.id : newId(), text = v => v ? String(v) : undefined;
  for (const x of d.takes) if (S.meds.some(m => m.id === x.med) && missing(x)) { S.takes.push({ id: id(x), med: x.med, at: +x.at, dose: text(x.dose), prod: text(x.prod), by: text(x.by) }); added++; }
  for (const x of d.temps ?? []) if (x.v >= 35 && x.v <= 43 && missing(x)) { S.temps.push({ id: id(x), at: +x.at, v: +x.v, by: text(x.by) }); added++; }
  if (save()) toast(added ? tn(added, "{n} entrée restaurée", "{n} entrées restaurées") : t("Rien ne manquait"));
  return added;
}
$("import").onclick = () => $("file").click();
$("file").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { await mergeSave(JSON.parse(await f.text())); } catch { say(t("Ce fichier n'est pas une sauvegarde de cette app.")); }
};
$("wipe").onclick = async () => {   // avec le partage : administrateur seulement
  if (window.Sync?.medLock()) return;
  if (!await say(t(window.Sync?.on() ? "Effacer tout l'historique, sur TOUS les téléphones partagés ?" : "Effacer tout l'historique de ce téléphone ?\nPense à sauvegarder avant."), { yes: t("Effacer"), careful: true })) return;
  if (!await say(t("Vraiment tout effacer ?"), { yes: t("Tout effacer"), careful: true })) return;
  if (window.Sync?.on() && !await window.Sync.backup() && !await say(t("La sauvegarde automatique avant effacement n'a pas marché.\nEffacer quand même ?"), { yes: t("Tout effacer"), careful: true })) return;
  S = { ...S, takes: [], temps: [], lastBackup: 0 }; if (save()) toast(t("Historique effacé, réglages des médicaments gardés"));
};
function prodRow(p = { name: "", dose: "" }) {
  const r = document.createElement("div"); r.className = "prodRow";
  r.innerHTML = `<label>${t("Nom")}<input class="pName" required maxlength="30" autocomplete="off"></label><label>${t("Dose")}<input class="pDose" maxlength="40" autocomplete="off" placeholder="5 ml"></label><button type="button" class="icon" aria-label="${t("Retirer")}">${ICON.del}</button>`;
  r.querySelector(".pName").value = p.name; r.querySelector(".pDose").value = t(p.dose); r.dose = p.dose;
  r.querySelector("button").onclick = () => { if ($("prodRows").children.length > 1) r.remove(); else toast(t("Il faut au moins un médicament")); };
  return r;
}
$("prodAdd").onclick = () => { const r = prodRow(); $("prodRows").append(r); r.querySelector("input").focus(); };
function editMed(m) {
  const d = $("medDlg");
  $("medTitle").textContent = t(m.name); $("prodRows").replaceChildren(...m.products.map(prodRow)); $("mEvery").value = m.every; $("mMax").value = m.max;
  const ask = $("medAsk"), cur = structuredClone(m); let sure = false;
  const readForm = () => {   // Une dose non modifiée garde son texte d'origine, pour rester traduisible sur l'autre téléphone.
    const products = [...$("prodRows").children].map(r => { const v = r.querySelector(".pDose").value.trim(); return { name: r.querySelector(".pName").value.trim(), dose: v === t(r.dose ?? "") ? r.dose ?? "" : v }; }).filter(p => p.name);
    return { products, every: Math.round(parseFloat($("mEvery").value.replace(",", ".")) * 2) / 2, max: parseInt($("mMax").value, 10) };
  };
  const reset = () => { sure = false; ask.hidden = true; $("medOk").textContent = t("Enregistrer"); }; reset(); $("medForm").oninput = reset; $("medForm").onclick = e => { if (e.target.closest("#prodRows .icon,#prodAdd")) reset(); };
  $("medForm").onsubmit = e => {
    if (e.submitter?.value !== "ok" || sure) return;
    const n = readForm(), list = p => p.map(x => x.name + (x.dose ? " " + t(x.dose) : "")).join(", "), rows = [];
    if (n.every !== cur.every) rows.push([t("Écart"), dec(String(cur.every)) + " h", dec(String(n.every)) + " h"]);
    if (n.max !== cur.max) rows.push([t("Maximum en 24 h"), cur.max, n.max]);
    if (list(n.products) !== list(cur.products)) rows.push([t("Médicaments"), list(cur.products), list(n.products)]);
    if (!rows.length) return;
    e.preventDefault(); sure = true; const risk = n.every < cur.every || n.max > cur.max;
    ask.className = risk ? "risk" : ""; ask.innerHTML = (risk ? `<b>⚠️ ${t("Attention : c'est moins strict qu'avant. À faire seulement si le médecin ou le pharmacien l'a dit.")}</b><br>` : "") + rows.map(([k, x, y]) => `${esc(k)} : ${esc(x)} → <b>${esc(y)}</b>`).join("<br>");
    ask.hidden = false; $("medOk").textContent = t("Oui, enregistrer"); ask.scrollIntoView({ block: "nearest" });
  };
  d.onclose = () => {
    if (d.returnValue !== "ok") return;
    const { products, every, max } = readForm();
    if (!products.length || !(every > 0) || !(max >= 1)) return say(t("Il faut un nom, un écart et un maximum valides."));
    Object.assign(S.meds.find(o => o.id === m.id) ?? m, { products, every, max }); if (save()) toast(t("{m} enregistré", { m: t(m.name) }));
  };
  d.returnValue = ""; d.showModal();
}
// ---- Roulettes : un tambour gravé couché, qu'on lance du doigt ----
// o : last (dernier cran), step (largeur d'un cran), text(i), pick(i), start, loop (tourne à l'infini), color(i) en option.
const pen = document.createElement("canvas").getContext("2d");   // mesure les mots, pour que le grand chiffre tienne dans sa case
function makeDrum(el, o) {
  const ring = el.querySelector(".rg"), norm = i => { const count = o.last + 1; return o.loop ? ((i % count) + count) % count : i; }, hold = v => o.loop ? v : Math.min(o.last, Math.max(0, v));
  let pos = o.start ?? 0, picked = pos, notch = pos, speed = 0, drag = null, spin = 0, goal = null, angle = 16, radius = 200, width = 0;
  el.style.setProperty("--w", o.step + "px"); el.setAttribute("aria-valuemin", 0); el.setAttribute("aria-valuemax", o.last);
  // Effet de loupe : grand au milieu, petit sur les côtés, et ça grossit en passant dans la case.
  const wide = s => { pen.font = "700 20px " + getComputedStyle(document.body).fontFamily; return Math.max(1, pen.measureText(s).width / 20); };
  const lens = (b, d) => { const small = Math.min(12, Math.max(9.5, b.max * .55)), z = Math.max(0, 1 - d), s = small + (b.max - small) * z * z * (3 - 2 * z); b.style.fontSize = s.toFixed(1) + "px"; };
  // Le tambour a toujours la largeur de la fenêtre. Avant le premier cran et après le dernier, le métal continue sans gravure.
  function turn() {
    const W = el.clientWidth; if (!W) return;
    if (W !== width) {
      width = W; for (let k = 0; k < 8; k++) radius = W / 2 * 1.03 * Math.sqrt(1 + 2 * radius / 1600);
      angle = 2 * Math.atan(o.step / 2 / radius) * 180 / Math.PI;
      ring.innerHTML = '<div class="lb"></div>'.repeat(2 * Math.ceil(90 / angle) + 3); ring.style.transform = `translateZ(${-radius}px)`;
    }
    const n = Math.round(pos), half = (ring.children.length - 1) / 2;
    if (n !== notch) { notch = n; if (drag || spin) navigator.vibrate?.(4); }
    [...ring.children].forEach((b, k) => {
      const i = n + k - half, a = (i - pos) * angle, far = Math.abs(a) > 90; b.style.display = far ? "none" : ""; if (far) return;
      b.style.transform = `rotateY(${a}deg) translateZ(${radius}px)`; b.classList.toggle("cur", i === n);
      if (b.i !== i || b.lang !== LANG) {
        b.i = i; b.lang = LANG; const on = o.loop || (i >= 0 && i <= o.last), c = on && o.color?.(norm(i)); b.textContent = on ? o.text(norm(i)) : ""; b.max = Math.min(o.big ?? 24, (o.step - 8) / wide(b.textContent));
        b.classList.toggle("hot", !!c); b.style.background = c ? `linear-gradient(180deg,rgba(0,0,0,.28),rgba(255,255,255,.22) 45%,rgba(0,0,0,.28)),linear-gradient(90deg,${c[0]},${c[1]})` : ""; b.style.color = c ? c[2] : "";
      }
      lens(b, Math.abs(i - pos));
    });
    el.setAttribute("aria-valuenow", norm(n)); el.setAttribute("aria-valuetext", o.text(norm(n)));
  }
  function roll() {   // élan, puis arrêt pile sur un cran ; la page ne se redessine qu'à l'arrêt
    if (drag) { spin = 0; return; }
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) { speed = 0; pos = goal ?? Math.round(pos); }
    if (goal === null && Math.abs(speed) > .03) { pos += speed; speed *= .94; if (pos !== hold(pos)) { pos = hold(pos); speed = 0; } }
    else {
      const to = goal ?? Math.round(pos), d = to - pos;
      if (Math.abs(d) < .01) { pos = to; goal = null; turn(); spin = 0; if (picked !== norm(to)) { picked = norm(to); o.pick(picked); } return; }
      pos += d * .25;
    }
    turn(); spin = requestAnimationFrame(roll);
  }
  const rollTo = i => { goal = hold(i); speed = 0; if (!spin) spin = requestAnimationFrame(roll); };
  el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); cancelAnimationFrame(spin); spin = 0; goal = null; speed = 0; drag = { x: e.clientX, t: e.timeStamp, x0: e.clientX, v: 0 }; });
  el.addEventListener("pointermove", e => { if (!drag) return; const d = (drag.x - e.clientX) / o.step, dt = Math.max(4, e.timeStamp - drag.t); drag.v = drag.v * .5 + d / dt * 16 * .5; pos = hold(pos + d); drag.x = e.clientX; drag.t = e.timeStamp; turn(); });
  const letGo = e => {
    if (!drag) return; const g = drag; drag = null;
    if (e.type === "pointerup" && Math.abs(e.clientX - g.x0) < 6) { const r = el.getBoundingClientRect(), a = Math.asin(Math.max(-.95, Math.min(.95, (e.clientX - r.left - r.width / 2) / radius))); return rollTo(Math.round(pos + a * 180 / Math.PI / angle)); }
    speed = e.timeStamp - g.t > 90 ? 0 : Math.max(-1.6, Math.min(1.6, g.v)); spin = requestAnimationFrame(roll);
  };
  el.addEventListener("pointerup", letGo); el.addEventListener("pointercancel", letGo);
  el.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); rollTo((goal ?? Math.round(pos)) + d); } });
  return { draw: turn, get picked() { return picked; }, get busy() { return !!(drag || spin); },
    // Nouvelle liste de crans, sans rien déclencher.
    refill(last, i) { o.last = last; el.setAttribute("aria-valuemax", last); pos = picked = notch = i; goal = null; speed = 0; for (const b of ring.children) b.i = null; turn(); },
    set(i) { cancelAnimationFrame(spin); spin = 0; goal = null; speed = 0; pos = picked = i; turn(); o.pick(i); } };
}
// Période : 30 min, chaque heure jusqu'à 24, chaque jour jusqu'à 7, puis tout.
const periodDays = i => i === 0 ? 1 / 48 : i <= 24 ? i / 24 : i <= 30 ? i - 23 : 0;
const periodName = (i = period.picked) => i === 0 ? t("30 min") : i <= 24 ? t("{h} h", { h: i }) : i <= 30 ? t("{n} j", { n: i - 23 }) : t("Tout");
const period = makeDrum($("drum"), { last: 31, step: 58, start: 24, text: periodName, pick: i => { win = periodDays(i); render(); } });
// Filtre de l'historique : tourne à l'infini.
const FILTERS = [["all", () => t("Tout")], ["meds", () => "💊🧯 " + t("Médicaments")], ...S.meds.map(m => [m.id, () => emo(m) + " " + t(S.meds.find(o => o.id === m.id)?.name ?? m.name)]), ["t", () => "🌡️ " + t("Température")]];
const fWheel = makeDrum($("fDrum"), { last: FILTERS.length - 1, step: 176, loop: true, text: i => FILTERS[i][1](), pick: i => { filter = FILTERS[i][0]; render(); } });
// Filtre fin des températures : « Toutes », puis seulement celles notées dans l'historique, jusqu'à 40,9.
let tVals = [];
const tWheel = makeDrum($("tDrum"), { last: 0, step: 52, text: i => i ? fmt(tVals[i - 1]) : t("Toutes"),
  color: i => { if (!i) return null; const v = tVals[i - 1], a = tVals[i - 2] ?? v, b = tVals[i] ?? v; return [heat((a + v) / 2), heat((v + b) / 2), inkOn(heat(v))]; },
  pick: i => { tCut = i ? tVals[i - 1] : null; cutClosed.clear(); render(); } });
function syncTemps() {
  if (tWheel.busy) return;   // on ne change pas les crans sous le doigt
  const list = [...new Set(S.temps.map(x => Math.round(x.v * 10)))].filter(n => n < 410).sort((a, b) => a - b).map(n => n / 10); if (list.join() === tVals.join()) return;
  tVals = list; const i = tCut === null ? 0 : list.indexOf(tCut) + 1; if (!i) tCut = null; tWheel.refill(list.length, i);
}
$("tDir").onclick = () => { tUp = !tUp; navigator.vibrate?.(8); cutClosed.clear(); render(); };
const drawWheels = () => { period.draw(); fWheel.draw(); tWheel.draw(); };
// Mode d'emploi, dans la langue choisie
$("guideBtn").onclick = () => { $("guideBody").innerHTML = GUIDE[LANG].map(([title, lines]) => `<h3>${title}</h3><ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>`).join(""); $("guide").showModal(); $("guide").scrollTop = 0; };
// Sections ouvertes ou fermées : gardé sur ce téléphone.
const FOLD_KEY = "suivi-medicaments-plis", folds = [...document.querySelectorAll("details.fold")];
let foldState = {}; try { foldState = JSON.parse(localStorage.getItem(FOLD_KEY)) ?? {}; } catch {}
const foldText = () => { $("foldAll").textContent = t(folds.some(f => f.open) ? "Tout replier" : "Tout ouvrir"); };
folds.forEach(f => {
  if (f.id in foldState && f.id !== "fTemp") f.open = foldState[f.id];
  f.addEventListener("toggle", () => { foldState[f.id] = f.open; keep(FOLD_KEY, JSON.stringify(foldState)); foldText(); if (f.id === "fSave" && f.open) window.Sync?.listSaves(); if (f.open) { drawWheels(); if (f.id === "fCurve") render(); } });
});
// La température est toujours ouverte quand on ouvre l'app ou qu'on y revient.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") $("fTemp").open = true; });
// Un ordinateur ignore ce réglage (il a déjà son zoom) : le choix n'y est pas montré.
$("sizes").hidden = matchMedia("(pointer:fine)").matches;
function drawSizes() { for (const b of $("sizeTabs").children) { const on = +b.dataset.z === zoom(); b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); } }
$("sizeTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; keep(ZOOM, b.dataset.z); fitText(); drawSizes(); setTimeout(() => $("sizes").scrollIntoView({ block: "center" }), 150); };
drawSizes();
$("foldAll").onclick = () => { const open = !folds.some(f => f.open); folds.forEach(f => { f.open = open; }); };
$("lineBtn").onclick = () => { S.lines = !S.lines; save(); };
$("textBtn").onclick = () => { S.hideText = !S.hideText; save(); };
$("tback").onclick = async () => { const r = await ask(t("Température à une autre heure"), Date.now(), { v: 0 }); if (r) addTemp(r.v, r.at); };
$("tundo").onclick = async () => { const last = [...S.temps].sort((a, b) => a.at - b.at).pop(); if (last && await say(t("Annuler la mesure {v} °C de {h} ?", { v: fmt(last.v), h: clock(last.at) }), { yes: t("Oui"), no: t("Non") })) { S.temps = S.temps.filter(x => x.id !== last.id); $("undoBar").hidden = true; save(); } };

function drawLang() { applyLang(); foldText(); drawWheels(); $("ver").textContent = VERSION + " · " + new Date(VERSION_DATE).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }); render(); window.Sync?.draw(); }
$("langBtn").onclick = () => { LANG = LANG === "th" ? "fr" : "th"; keep(LANG_KEY, LANG); drawLang(); };
drawLang();
setInterval(() => { ticking = true; render(); ticking = false; }, 30000);
let lastW = innerWidth; window.addEventListener("resize", () => { if (innerWidth !== lastW) { lastW = innerWidth; drawWheels(); render(); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { fitText(); render(); } });
matchMedia("(orientation:portrait)").addEventListener("change", fitText);
window.addEventListener("storage", e => { if (e.key === KEY) { S = load(); good = JSON.stringify(S); render(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
if (loadNote) setTimeout(() => say(t(loadNote === "copy" ? "L'historique de ce téléphone était abîmé.\nLa copie du {d} a été remise. Vérifie les dernières lignes." : "L'historique de ce téléphone était abîmé et il n'y a pas de copie.\nAvec le partage, il revient des autres téléphones.", { d: new Date(+localStorage.getItem(COPY_AT) || Date.now()).toLocaleString(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) })), 300);
