// Numéro affiché en bas de page. À augmenter à chaque publication, avec le même numéro dans sw.js.
const [VERSION, VERSION_DATE] = VERSIONS[0];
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
// Dessins à deux tons, identiques sur tous les téléphones. Taille en « em » si elle n'est pas donnée.
const DUO = {
  pill: '<path d="m160 160l-50.75 50.75a45.26 45.26 0 0 1-64 0a45.26 45.26 0 0 1 0-64L96 96Z" opacity=".2"/><path d="M216.43 39.6a53.27 53.27 0 0 0-75.33 0L39.6 141.09a53.26 53.26 0 0 0 75.32 75.31l101.51-101.49a53.32 53.32 0 0 0 0-75.31M103.61 205.09a37.26 37.26 0 0 1-52.7-52.69L96 107.31L148.7 160Zm101.5-101.49L160 148.69L107.32 96l45.1-45.09a37.26 37.26 0 0 1 52.69 52.69m-15.43-21.26a8 8 0 0 1 0 11.32l-24 24a8 8 0 1 1-11.31-11.32l24-24a8 8 0 0 1 11.31 0"/>',
  ext: '<path d="M176 168v64a8 8 0 0 1-8 8h-64a8 8 0 0 1-8-8v-64Z" opacity=".2"/><path d="m218.3 48.34l-60.68-18.2l30-15a8 8 0 0 0-7.2-14.29L134 24.05a80.08 80.08 0 0 0-78 80V208a8 8 0 0 0 16 0v-32h16v56a16 16 0 0 0 16 16h64a16 16 0 0 0 16-16V104a48.07 48.07 0 0 0-40-47.32V42.75l69.7 20.91a8 8 0 1 0 4.6-15.32M88 104v56H72v-56a64.07 64.07 0 0 1 56-63.48v16.16A48.07 48.07 0 0 0 88 104m80 128h-64v-56h64Zm0-128v56h-64v-56a32 32 0 0 1 64 0"/>',
  thermo: '<path d="M152 138V48a32 32 0 0 0-64 0v90a56 56 0 1 0 64 0m-32 70a24 24 0 1 1 24-24a24 24 0 0 1-24 24" opacity=".2"/><path d="M212 56a28 28 0 1 0 28 28a28 28 0 0 0-28-28m0 40a12 12 0 1 1 12-12a12 12 0 0 1-12 12m-84 57V88a8 8 0 0 0-16 0v65a32 32 0 1 0 16 0m-8 47a16 16 0 1 1 16-16a16 16 0 0 1-16 16m40-66V48a40 40 0 0 0-80 0v86a64 64 0 1 0 80 0m-40 98a48 48 0 0 1-27.42-87.4A8 8 0 0 0 96 138V48a24 24 0 0 1 48 0v90a8 8 0 0 0 3.42 6.56A48 48 0 0 1 120 232"/>',
  chart: '<path d="M224 64v144H32V48h176a16 16 0 0 1 16 16" opacity=".2"/><path d="M232 208a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V48a8 8 0 0 1 16 0v108.69l50.34-50.35a8 8 0 0 1 11.32 0L128 132.69L180.69 80H160a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8v40a8 8 0 0 1-16 0V91.31l-58.34 58.35a8 8 0 0 1-11.32 0L96 123.31l-56 56V200h184a8 8 0 0 1 8 8"/>',
  clock: '<path d="M216 128a88 88 0 1 1-88-88a88 88 0 0 1 88 88" opacity=".2"/><path d="M136 80v43.47l36.12 21.67a8 8 0 0 1-8.24 13.72l-40-24A8 8 0 0 1 120 128V80a8 8 0 0 1 16 0m-8-48a95.44 95.44 0 0 0-67.92 28.15C52.81 67.51 46.35 74.59 40 82V64a8 8 0 0 0-16 0v40a8 8 0 0 0 8 8h40a8 8 0 0 0 0-16H49c7.15-8.42 14.27-16.35 22.39-24.57a80 80 0 1 1 1.66 114.75a8 8 0 1 0-11 11.64A96 96 0 1 0 128 32"/>',
  gear: '<path d="m230.1 108.76l-31.85-18.14c-.64-1.16-1.31-2.29-2-3.41l-.12-36A104.6 104.6 0 0 0 162 32l-32 17.89h-4L94 32a104.6 104.6 0 0 0-34.11 19.25l-.16 36c-.7 1.12-1.37 2.26-2 3.41l-31.84 18.1a99.2 99.2 0 0 0 0 38.46l31.85 18.14c.64 1.16 1.31 2.29 2 3.41l.12 36A104.6 104.6 0 0 0 94 224l32-17.87h4L162 224a104.6 104.6 0 0 0 34.08-19.25l.16-36c.7-1.12 1.37-2.26 2-3.41l31.84-18.1a99.2 99.2 0 0 0 .02-38.48M128 168a40 40 0 1 1 40-40a40 40 0 0 1-40 40" opacity=".2"/><path d="M128 80a48 48 0 1 0 48 48a48.05 48.05 0 0 0-48-48m0 80a32 32 0 1 1 32-32a32 32 0 0 1-32 32m109.94-52.79a8 8 0 0 0-3.89-5.4l-29.83-17l-.12-33.62a8 8 0 0 0-2.83-6.08a111.9 111.9 0 0 0-36.72-20.67a8 8 0 0 0-6.46.59L128 41.85L97.88 25a8 8 0 0 0-6.47-.6a111.9 111.9 0 0 0-36.68 20.75a8 8 0 0 0-2.83 6.07l-.15 33.65l-29.83 17a8 8 0 0 0-3.89 5.4a106.5 106.5 0 0 0 0 41.56a8 8 0 0 0 3.89 5.4l29.83 17l.12 33.63a8 8 0 0 0 2.83 6.08a111.9 111.9 0 0 0 36.72 20.67a8 8 0 0 0 6.46-.59L128 214.15L158.12 231a7.9 7.9 0 0 0 3.9 1a8.1 8.1 0 0 0 2.57-.42a112.1 112.1 0 0 0 36.68-20.73a8 8 0 0 0 2.83-6.07l.15-33.65l29.83-17a8 8 0 0 0 3.89-5.4a106.5 106.5 0 0 0-.03-41.52m-15 34.91l-28.57 16.25a8 8 0 0 0-3 3c-.58 1-1.19 2.06-1.81 3.06a7.94 7.94 0 0 0-1.22 4.21l-.15 32.25a95.9 95.9 0 0 1-25.37 14.3L134 199.13a8 8 0 0 0-3.91-1h-3.83a8.1 8.1 0 0 0-4.1 1l-28.84 16.1A96 96 0 0 1 67.88 201l-.11-32.2a8 8 0 0 0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.1 8.1 0 0 0-3-3.06l-28.6-16.29a90.5 90.5 0 0 1 0-28.26l28.52-16.28a8 8 0 0 0 3-3c.58-1 1.19-2.06 1.81-3.06a7.94 7.94 0 0 0 1.22-4.21l.15-32.25a95.9 95.9 0 0 1 25.37-14.3L122 56.87a8 8 0 0 0 4.1 1h3.64a8 8 0 0 0 4.1-1l28.84-16.1A96 96 0 0 1 188.12 55l.11 32.2a8 8 0 0 0 1.22 4.22c.62 1 1.23 2 1.8 3.06a8.1 8.1 0 0 0 3 3.06l28.6 16.29a90.5 90.5 0 0 1 .05 28.29Z"/>',
  people: '<path d="M168 144a40 40 0 1 1-40-40a40 40 0 0 1 40 40M64 56a32 32 0 1 0 32 32a32 32 0 0 0-32-32m128 0a32 32 0 1 0 32 32a32 32 0 0 0-32-32" opacity=".2"/><path d="M244.8 150.4a8 8 0 0 1-11.2-1.6A51.6 51.6 0 0 0 192 128a8 8 0 0 1 0-16a24 24 0 1 0-23.24-30a8 8 0 1 1-15.5-4A40 40 0 1 1 219 117.51a67.94 67.94 0 0 1 27.43 21.68a8 8 0 0 1-1.63 11.21M190.92 212a8 8 0 1 1-13.85 8a57 57 0 0 0-98.15 0a8 8 0 1 1-13.84-8a72.06 72.06 0 0 1 33.74-29.92a48 48 0 1 1 58.36 0A72.06 72.06 0 0 1 190.92 212M128 176a32 32 0 1 0-32-32a32 32 0 0 0 32 32m-56-56a8 8 0 0 0-8-8a24 24 0 1 1 23.24-30a8 8 0 1 0 15.5-4A40 40 0 1 0 37 117.51a67.94 67.94 0 0 0-27.4 21.68a8 8 0 1 0 12.8 9.61A51.6 51.6 0 0 1 64 128a8 8 0 0 0 8-8"/>',
  branch: '<path d="M224 64a24 24 0 1 1-24-24a24 24 0 0 1 24 24" opacity=".2"/><path d="M232 64a32 32 0 1 0-40 31v17a8 8 0 0 1-8 8H96a23.8 23.8 0 0 0-8 1.38V95a32 32 0 1 0-16 0v66a32 32 0 1 0 16 0v-17a8 8 0 0 1 8-8h88a24 24 0 0 0 24-24V95a32.06 32.06 0 0 0 24-31M64 64a16 16 0 1 1 16 16a16 16 0 0 1-16-16m32 128a16 16 0 1 1-16-16a16 16 0 0 1 16 16M200 80a16 16 0 1 1 16-16a16 16 0 0 1-16 16"/>',
  warn: '<path d="M215.46 216H40.54c-12.62 0-20.54-13.21-14.41-23.91l87.46-151.87c6.3-11 22.52-11 28.82 0l87.46 151.87c6.13 10.7-1.79 23.91-14.41 23.91" opacity=".2"/><path d="M236.8 188.09L149.35 36.22a24.76 24.76 0 0 0-42.7 0L19.2 188.09a23.51 23.51 0 0 0 0 23.72A24.35 24.35 0 0 0 40.55 224h174.9a24.35 24.35 0 0 0 21.33-12.19a23.51 23.51 0 0 0 .02-23.72m-13.87 15.71a8.5 8.5 0 0 1-7.48 4.2H40.55a8.5 8.5 0 0 1-7.48-4.2a7.59 7.59 0 0 1 0-7.72l87.45-151.87a8.75 8.75 0 0 1 15 0l87.45 151.87a7.59 7.59 0 0 1-.04 7.72M120 144v-40a8 8 0 0 1 16 0v40a8 8 0 0 1-16 0m20 36a12 12 0 1 1-12-12a12 12 0 0 1 12 12"/>',
  book: '<path d="M232 56v144h-72a32 32 0 0 0-32 32V88a32 32 0 0 1 32-32Z" opacity=".2"/><path d="M232 48h-72a40 40 0 0 0-32 16a40 40 0 0 0-32-16H24a8 8 0 0 0-8 8v144a8 8 0 0 0 8 8h72a24 24 0 0 1 24 24a8 8 0 0 0 16 0a24 24 0 0 1 24-24h72a8 8 0 0 0 8-8V56a8 8 0 0 0-8-8M96 192H32V64h64a24 24 0 0 1 24 24v112a39.8 39.8 0 0 0-24-8m128 0h-64a39.8 39.8 0 0 0-24 8V88a24 24 0 0 1 24-24h64ZM160 88h40a8 8 0 0 1 0 16h-40a8 8 0 0 1 0-16m48 40a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8m0 32a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8"/>',
  pause: '<path d="M224 128a96 96 0 1 1-96-96a96 96 0 0 1 96 96" opacity=".2"/><path d="M128 24a104 104 0 1 0 104 104A104.11 104.11 0 0 0 128 24m0 192a88 88 0 1 1 88-88a88.1 88.1 0 0 1-88 88M112 96v64a8 8 0 0 1-16 0V96a8 8 0 0 1 16 0m48 0v64a8 8 0 0 1-16 0V96a8 8 0 0 1 16 0"/>',
  party: '<path d="m58.89 154.89l42.22 42.22l-50.63 18.4a7.79 7.79 0 0 1-10-10Zm138.82-4.72l-91.88-91.88A7.79 7.79 0 0 0 93 61.14l-14.9 41l75.82 75.82l41-14.9a7.79 7.79 0 0 0 2.79-12.89" opacity=".2"/><path d="M111.49 52.63a15.8 15.8 0 0 0-26 5.77L33 202.78A15.83 15.83 0 0 0 47.76 224a16 16 0 0 0 5.46-1l144.37-52.5a15.8 15.8 0 0 0 5.78-26Zm-8.33 135.21l-35-35l13.16-36.21l58.05 58.05Zm-55 20l14-38.41l24.45 24.45ZM156 168.64L87.36 100l13-35.87l91.43 91.43ZM160 72a37.8 37.8 0 0 1 3.84-15.58C169.14 45.83 179.14 40 192 40c6.7 0 11-2.29 13.65-7.21a22 22 0 0 0 2.35-8.85a8 8 0 0 1 16 .06c0 12.86-8.52 32-32 32c-6.7 0-11 2.29-13.65 7.21a22 22 0 0 0-2.35 8.85a8 8 0 0 1-16-.06m-24-32V16a8 8 0 0 1 16 0v24a8 8 0 0 1-16 0m101.66 82.34a8 8 0 1 1-11.32 11.31l-16-16a8 8 0 0 1 11.32-11.32Zm4.87-42.75l-24 8a8 8 0 0 1-5.06-15.18l24-8a8 8 0 0 1 5.06 15.18"/>',
};
const duo = (k, s = "1.15em", c = "") => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"${c && ` style="color:${c}"`}>${DUO[k]}</svg>`;
const CARET = svgIcon('<path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z"/>', 20);
const colon = s => s + (LANG === "th" ? ":" : "\u00a0:");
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
// ---- Maladies : des jours regroupés sous un nom (S.ills : id -> { n : nom, days : ["2026-12-24"…], at : dernière modification, by, gone }) ----
// Seuls le graphique et l'historique en tiennent compte. Le calcul des doses regarde toujours toutes les prises.
const cleanIlls = o => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, x]) => /^[a-z0-9-]{1,40}$/i.test(k) && x && Number.isFinite(x.at) && Array.isArray(x.days))
  .map(([k, x]) => [k, { n: String(x.n ?? "").slice(0, 40), days: [...new Set(x.days.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)))].sort(), at: x.at, by: String(x.by ?? "").slice(0, 40), gone: !!x.gone }]));
const dayKey = at => isoLocal(at).slice(0, 10);
function illDays() {   // jour -> maladie ; deux téléphones ont rangé le même jour : la dernière modification gagne
  const m = new Map(); for (const [id, x] of Object.entries(S.ills ?? {}).sort((a, b) => a[1].at - b[1].at)) if (!x.gone) for (const d of x.days) m.set(d, id); return m;
}
let illView = ""; const openIlls = new Set();   // graphique : "" jours pas rangés, "*" tout, sinon une maladie
// L'historique relu est gardé en copie ; s'il est abîmé un jour, on reprend cette copie au lieu de repartir de zéro.
const COPY = KEY + "-copie", COPY_AT = KEY + "-copie-date"; let loadNote = "";
function read(raw) {
  const s = JSON.parse(raw); if (!s || !Array.isArray(s.takes) || !Array.isArray(s.temps ?? [])) throw 0;
  const ok = x => x && typeof x === "object" && Number.isFinite(x.at), color = m => ({ ...m, color: /^var\(--\w+\)$/.test(m.color) ? m.color : "var(--soft)" });
  return fixIds({ lastBackup: 0, ...s, ills: cleanIlls(s.ills), takes: s.takes.filter(ok), temps: (s.temps ?? []).filter(x => ok(x) && Number.isFinite(x.v)), meds: (Array.isArray(s.meds) && s.meds.length ? groupMeds(s.meds) : structuredClone(DEFAULT_MEDS)).map(color) });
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
    return `.${k}{--p:${p};--pt:${d};--l:${mix(l, "#F5F3EE", .45)};--m2:${mix(p, "#F5F3EE", Math.max(a, .86))}}`; }).join("");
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
const openItems = new Set();   // lignes de l'historique ouvertes : dose, personne, réactions, corriger, supprimer
const PIC = { m: "ext" }, emo = (m, s) => duo(PIC[m.id] ?? "pill", s, m.color);   // un dessin par groupe, à sa couleur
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
  offerUndo(t(Math.abs(Date.now() - at) > 120000 ? "{v} °C noté ({h})" : "{v} °C noté", { v: fmt(v), h: clock(at) }), () => { document.querySelector(".party")?.remove(); S.temps = S.temps.filter(x => x.id !== id); if (save()) toast(t("Annulé")); });
  if (v >= 36.5 && v <= 37.5 && Math.abs(Date.now() - at) < 120000) hurray();
}
// Bonne température notée maintenant : paillettes et « Hourra ! », 2 secondes, seulement sur ce téléphone. On peut toucher à travers.
const GLITTER = ["#F4AE45", "#2F6B46", "#3D5A80", "#D64545", "#8A4A9B", "#E8C547"];
function hurray() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !document.body.animate) return;
  document.querySelector(".party")?.remove();
  const box = document.createElement("div"), r = $("lastTemp").getBoundingClientRect(), x = innerWidth / 2, y = Math.min(Math.max(r.top, 150), innerHeight - 120), b = document.createElement("b"); box.className = "party"; box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 36; i++) {
    const p = document.createElement("i"), a = Math.PI * (1.08 + .84 * Math.random()), far = 70 + 130 * Math.random(), dx = Math.cos(a) * far * Math.min(1, innerWidth / 380), up = Math.sin(a) * far, w = 5 + 5 * Math.random();
    p.style.cssText = `left:${x}px; top:${y}px; width:${w}px; height:${w * (.5 + Math.random())}px; background:${GLITTER[i % GLITTER.length]}`; box.append(p);
    p.animate([{ transform: "translate(0,0) scale(.3)", opacity: 1 }, { transform: `translate(${dx * .8}px,${up}px) rotate(${360 * Math.random()}deg)`, opacity: 1, offset: .35, easing: "ease-in" }, { transform: `translate(${dx * 1.15}px,${up + 260}px) rotate(${900 * Math.random()}deg)`, opacity: 0 }], { duration: 1500 + 600 * Math.random(), easing: "cubic-bezier(.15,.7,.4,1)", fill: "forwards" });
  }
  b.innerHTML = duo("party", 28, "#B4690E") + t("Hourra !"); b.style.left = x + "px"; b.style.top = y + "px"; box.append(b); document.body.append(box);
  const at = s => `translate(-50%,-50%) scale(${s})`;
  b.animate([{ transform: at(.2), opacity: 0 }, { transform: at(1.15), opacity: 1, offset: .14 }, { transform: at(1), opacity: 1, offset: .24 }, { transform: at(1), opacity: 1, offset: .82 }, { transform: at(.95), opacity: 0 }], { duration: 2000, fill: "forwards" }).onfinish = () => box.remove();
}

// ---- Affichage ----
const nameOf = by => S.names?.[by] || by;   // nom choisi, sinon celui du compte
const who = by => (S.icons?.[by] ? esc(S.icons[by]) + " " : "") + esc(nameOf(by));
const by = x => (x.by ? ` <span class="sub who">${t("par {p}", { p: who(x.by) })}</span>` : "") + (window.Sync?.isNew(x.id) ? ` <span class="new">${t("Nouveau")}</span>` : "");
// Tout en haut, un petit récapitulatif : la dernière dose notée (sur ce téléphone ou un autre), puis la dernière température.
function drawLatest(now) {
  const last = l => l.filter(o => o.at <= now + SOON).sort((a, b) => b.at - a.at)[0], added = S.takes.find(o => o.id === S.latest), p = $("latest");
  const newest = last([...S.takes, ...S.temps]), take = added ?? last(S.takes), temp = last(S.temps), isAdd = take && (added || newest === take);
  const day = x => dayName(x.at) === dayName(now) ? "" : dayName(x.at) === dayName(now - DAY) ? t("hier") + " " : shortDay(x.at) + " ";
  const line = (x, pic, label, what) => x ? `<div>${pic}<span class="grow"><span class="sub">${t(label)}</span> <b>${what}</b> · ${day(x)}${clock(x.at)}${by(x)}</span></div>` : "";
  p.hidden = !take && !temp; p.className = "num" + ([take, temp].some(x => x && window.Sync?.isNew(x.id)) ? " isNew" : "");
  p.innerHTML = line(take, take && emo(medOf(take)), isAdd ? "Dernier ajout" : "Dernière dose", take && esc(drug(take))) + line(temp, temp && duo("thermo", 20, mix(heat(temp.v), "#000000", .25)), "Dernière température", temp && fmt(temp.v) + " °C");
}
let pinOpen = null, deg = null, win = 1, filter = "all", likeOpen = null, tCut = null, tUp = true;   // tCut : température choisie sur la roulette fine
const REACTIONS = ["👍", "👎", "❤️", "✅", "😢", "💪"];
// Groupe arrêté : coché dans le coin de sa partie, qui se ferme. S.stop : { groupe: { v: arrêté, at: quand, k: "s" si stand-by, by: qui } }, le plus récent gagne.
// L'administrateur arrête ; les autres mettent en stand-by. Tout le monde peut enlever un stand-by, seul l'administrateur enlève un arrêt.
const peek = new Set();   // groupes arrêtés, ouverts pour consulter
// Groupes ouverts. Fermé, il ne reste que le nom et la prochaine dose. Tout se referme après 5 minutes sans y toucher.
const openMeds = new Set(), IDLE = 5 * 60000, touched = {};
const flip = (set, id) => { set.has(id) ? set.delete(id) : set.add(id); touched[id] = Date.now(); render(); document.querySelector(`.med[data-m="${CSS.escape(id)}"] :is(.lid,.peek)`)?.focus({ preventScroll: true }); };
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
  $("meds").innerHTML = ""; $("medsNote").hidden = !S.meds.some(m => openMeds.has(m.id) && !stopped(m));
  const dayTag = at => dayName(at) === dayName(now) ? t("aujourd'hui") : dayName(at) === dayName(now + DAY) ? t("demain") : new Date(at).toLocaleDateString(locale(), { weekday: "short", day: "numeric" });
  const linked = window.Sync ? window.Sync.canStop() : true;
  for (const m of sortMeds(now)) {
    const p = plan(m, now), c = document.createElement("div"), after = future(m, now), off = stopped(m), nth = p.next && !minor(p.next) ? `<button class="nth">⚠️ ${t("{n}e dose", { n: p.next.before.length + 1 })} ${t("/ 24 h")}</button>` : ""; c.className = "med" + (off ? " off" : ""); c.dataset.m = m.id;
    const hold = off ? onHold(m) : !admin(), word = t(hold ? "Stand-by" : "Arrêt"), locked = !linked || (off && !hold && !admin());
    const box = locked ? "" : `<button class="stop" role="checkbox" aria-checked="${off}" aria-label="${esc(word + " : " + t(m.name))}"><i>${hold ? ICON.pause : ICON.checks}</i>${word}</button>`;
    if (off) {   // partie fermée : le nom, la date d'arrêt, et la dernière dose si elle a moins de 24 h
      // La flèche ouvre pour consulter seulement : rien à noter, et le groupe reste arrêté.
      const last = S.takes.filter(x => x.med === m.id && x.at <= now + SOON).sort((x, y) => y.at - x.at)[0], open = peek.has(m.id), when = at => `<b>${t("{j} à {h}", { j: dayName(at) === dayName(now) ? t("aujourd'hui") : dayName(at) === dayName(now - DAY) ? t("hier") : dayName(at) === dayName(now + DAY) ? t("demain") : shortDay(at).toLowerCase(), h: clock(at) })}</b>`;
      c.innerHTML = `<h2><span aria-hidden="true">${emo(m)}</span>${esc(t(m.name))}</h2>${open ? box : ""}<button class="peek num" aria-expanded="${open}">${t(hold ? "Stand-by : {d}" : "Arrêté : {d}", { d: shortDay(S.stop[m.id].at).toLowerCase() + ", " + clock(S.stop[m.id].at) })}${S.stop[m.id].by && hold ? "<br>" + t("par {p}", { p: who(S.stop[m.id].by) }) : ""}${CARET}</button>
        ${open ? `<div class="past num">${last ? `<div>${t("Dernière dose")}<br><b>${esc(drug(last))}</b>, ${when(last.at)}</div><div>${t("Dose suivante possible dès")}<br>${when(plan(m, last.at).due)}</div>` : `<div>${t("Aucune dose notée")}</div>`}${locked ? "" : `<div class="sub">${t("Pour donner à nouveau, décoche « {b} ».", { b: word })}</div>`}</div>` : ""}`;
      c.querySelector(".peek").onclick = () => flip(peek, m.id);
      if (box && open) c.querySelector(".stop").onclick = () => setStop(m); $("meds").append(c); continue;
    }
    const today = dayName(p.due) === dayName(now), full = p.n >= m.max, open = openMeds.has(m.id);
    if (!open) c.classList.add("shut");
    const soon = S.takes.some(x => x.med === m.id && x.at > now + SOON) ? `<p class="soon">⚠️ ${t("Une dose est notée à une heure pas encore passée. Elle ne compte pas : corrige-la dans l'historique.")}</p>` : "";
    const lid = `<button class="lid" aria-expanded="${open}" aria-label="${esc(t(open ? "Fermer {m}" : "Ouvrir {m}", { m: t(m.name) }))}">${CARET}</button>`;
    c.innerHTML = `<h2><span aria-hidden="true">${emo(m)}</span>${esc(t(m.name))}${p.n > m.max ? `<button class="over">${tri(p.n - m.max)} ${t("Attention surdose")}</button>` : ""}</h2>${open ? box : ""}
      ${p.ready ? `<div class="now ok"><div class="lbl">${colon(t("Dose possible"))}</div><div class="side">${p.last ? t("depuis {d}", { d: dur(now - p.due) }) : ""}</div><div class="big">${t("Maintenant")}</div>${lid}${nth}</div>`
        : `<div class="now wait"><div class="lbl">${colon(t("Prochaine dose"))}</div><div class="side">${today ? "" : dayTag(p.due) + ", "}${t("dans {d}", { d: dur(p.due - now) })}</div><div class="big num">${clock(p.due)}</div>${lid}${nth}</div>`}` + (!open ? soon : `
      <p class="medInfo num">${p.last ? t("Dernière dose : {p} à {h}", { p: photoName(given(p.last)), h: "<b>" + clock(p.last.at) + "</b>" }) : t("Aucune dose depuis 24 h")}<br><span class="sub">${full ? t(p.n > m.max ? "Maximum dépassé : {n} sur {max} en 24 h" : "Maximum atteint : {n} sur {max} en 24 h", { n: p.n, max: m.max }) + ` <button class="why" aria-label="${t("Comprendre pourquoi")}">${tri(p.n - m.max)}</button>` : t("{n} sur {max} en 24 h", { n: p.n, max: m.max })}</span></p>
      <div class="nextT">${colon(t(p.ready ? "Prochaines prises, si donné maintenant" : "Prochaines prises"))}</div><div class="next">${after.map((f, i) => { const show = f.ok && !minor(f), tag = show ? "button" : "div"; return `<${tag} class="${dayName(f.at) === dayName(now) ? "" : "tom"}"${show ? ` data-f="${i}"` : ""}><b class="num">${clock(f.at)}</b>${dayTag(f.at)}${show ? `<span class="late num">⚠️ ${t("{n}e dose", { n: f.before.length + 1 })} <span class="per">${t("/ 24 h")}</span>${f.tol ? "" : "<br>" + t("plutôt {h}", { h: clock(f.ok) })}</span>` : ""}</${tag}>`; }).join("")}</div>
      ${soon}
      <div class="give"></div><button class="text center later">${t("Noter une dose à une autre heure")}</button>`);
    c.querySelector(".lid").onclick = () => flip(openMeds, m.id);
    if (box && open) c.querySelector(".stop").onclick = () => setStop(m);
    c.querySelectorAll(".over,.why").forEach(b => { b.onclick = () => explain(m, p.n > m.max ? null : p.next); });
    if (nth) c.querySelector(".nth").onclick = () => explain(m, p.next);
    if (!open) { $("meds").append(c); continue; }
    if (p.last) bindPhotos(c.querySelector(".medInfo"), given(p.last));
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

  const allT = [...S.temps].sort((a, b) => a.at - b.at), lastT = allT[allT.length - 1];
  $("lastTemp").textContent = lastT ? fmt(lastT.v) + " °C · " + clock(lastT.at) : t("Aucune mesure");
  $("tundo").hidden = !lastT; $("tundo").innerHTML = ICON.undo;
  // Deux touches : le degré, puis le dixième. Le degré de la dernière mesure est déjà ouvert.
  const recent = lastT && now - lastT.at < 6 * HOUR ? lastT : null, d0 = deg ?? Math.min(40, Math.max(37, Math.floor(recent ? recent.v : 37)));
  $("chips").innerHTML = "";
  if (!$("degs").children.length) for (let d = 37; d <= 40; d++) { const b = document.createElement("button"); b.textContent = d + "°"; paint(b, d, 1); b.onclick = () => { deg = d; render(); }; $("degs").append(b); }
  [...$("degs").children].forEach((b, i) => { b.className = 37 + i === d0 ? "on" : ""; b.setAttribute("aria-pressed", 37 + i === d0); });
  for (let i = 0; i < 10; i++) {
    const v = (d0 * 10 + i) / 10, b = document.createElement("button"); b.className = "chip" + (recent && recent.v === v ? " on" : ""); b.textContent = fmt(v); paint(b, v, .1);
    b.onclick = () => { addTemp(v, Date.now()); }; $("chips").append(b);
  }

  // Courbe
  const dayIll = illDays(), noted = new Set([...S.takes, ...S.temps].map(x => dayKey(x.at))), illSeen = new Set([...noted].map(d => dayIll.get(d)).filter(Boolean));
  if (illView && illView !== "*" && !illSeen.has(illView)) illView = "";
  if (illView === "*" && !illSeen.size) illView = "";
  drawIllPick(illSeen);
  const ill = illView !== "*" && illView, inView = x => illView === "*" || (dayIll.get(dayKey(x.at)) ?? "") === illView, temps = allT.filter(inView);
  const takes = [...S.takes].filter(x => x.at <= now + SOON && inView(x)).sort((a, b) => a.at - b.at), times = [...takes, ...temps].map(x => x.at).filter(at => at <= now + SOON), end = ill ? Math.max(...times) : Math.max(now, ...times);
  // La période demandée commence à la première donnée : pas de vide au début. Une maladie s'affiche en entier.
  const start = win === 0 || ill ? -Infinity : now - win * DAY, firstIn = ill ? Math.min(...times) : Math.min(temps.find(x => x.at >= start)?.at ?? now, takes.find(x => x.at >= start)?.at ?? now);
  const from = Math.max(start, Math.min(firstIn, end - HOUR / 2)), cutStart = win && !ill && from - start > win * DAY * .08;
  const shown = temps.filter(x => x.at >= from && x.at <= end), shownT = takes.filter(x => x.at >= from);
  const showAvg = !!S.lines, tr = trend(shown, temps, from, end), some = shown.length || shownT.length;
  if (ill) tr.segs.forEach(g => { g.now = false; });
  for (const [id, on] of [["lineBtn", showAvg], ["textBtn", !S.hideText]]) { $(id).setAttribute("aria-pressed", on); $(id).firstElementChild.innerHTML = ICON.check; }
  $("curve").innerHTML = !shown.length && !shownT.length ? `<div class="empty">${t(dayIll.has(dayKey(now)) && !illView ? "Aujourd'hui est rangé dans « {m} ». Choisis-la juste au-dessus pour voir la courbe." : "Pas encore de mesure ni de prise sur cette période", { m: esc(S.ills?.[dayIll.get(dayKey(now))]?.n) })}</div>` : (cutStart ? `<p class="note" style="margin:6px 0 0; text-align:center">${t("{p} demandés, relevés depuis {d}", { p: periodName(), d: (dayName(from) === dayName(now) ? "" : graphDay(from, from) + ", ") + clock(from) })}</p>` : "") + curveSvg(shown, shownT, from, end, showAvg ? tr : { segs: [], fit: null }, ill ? [] : ahead(from, end, now)) +
    `<div class="legend">${S.meds.map(m => `<span>${emo(m)} ${esc(t(m.name))}</span>`).join("")}<span><i style="width:22px; background:linear-gradient(90deg,${[37, 38, 39, 40, 40.9].map(heat).join()})"></i>${t("Température")}</span>${showAvg ? `<span><i class="dash"></i>${t("Moyenne 24 h (18 h à 18 h)")}</span>` : ""}${showAvg && tr.fit ? `<span><i class="dash dot2"></i>${t("Tendance")}</span>` : ""}</div>`;
  $("curveText").innerHTML = some && !S.hideText ? trendText(tr, ill ? 99 : 7) : "";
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
  const today = dayName(now), groups = new Map(), boxes = new Map();
  $("illBtn").hidden = !noted.size;
  for (const x of ev) { const dn = dayName(x.at); if (!groups.has(dn)) groups.set(dn, []); groups.get(dn).push(x); }
  for (const [dn, list] of groups) {
    const nT = list.filter(x => x.kind === "take").length, nM = list.length - nT;
    const det = document.createElement("details"); det.className = "dayBox"; det.open = cut !== null ? !cutClosed.has(dn) : openDays.has(dn) || (dn === today && !closedDays.has(dn));
    det.innerHTML = `<summary><svg class="arrow" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg><span class="grow">${dn === today ? t("Aujourd'hui") : shortDay(list[0].at)}</span><span class="sub">${[nT && tn(nT, "{n} prise", "{n} prises"), nM && tn(nM, "{n} mesure", "{n} mesures")].filter(Boolean).join(" · ")}</span></summary>`;
    det.ontoggle = () => { if (cut !== null) det.open ? cutClosed.delete(dn) : cutClosed.add(dn); else if (det.open) { openDays.add(dn); closedDays.delete(dn); } else { openDays.delete(dn); closedDays.add(dn); } };
    const g = dayIll.get(dayKey(list[0].at)); if (!g) h.append(det);
    else {   // les jours d'une maladie se rangent dans sa boîte, à la place du plus récent
      if (!boxes.has(g)) { const b = illBox(g, cut !== null); boxes.set(g, { b, days: 0, nT: 0, nM: 0 }); h.append(b); }
      const o = boxes.get(g); o.days++; o.nT += nT; o.nM += nM; o.b.querySelector(".illIn").append(det);
      o.b.querySelector(".sub").textContent = [tn(o.days, "{n} jour", "{n} jours"), o.nT && tn(o.nT, "{n} prise", "{n} prises"), o.nM && tn(o.nM, "{n} mesure", "{n} mesures")].filter(Boolean).join(" · ");
    }
    for (const x of list) {
    const m = medOf(x), it = document.createElement("div"), c = S.colors?.[x.by], likes = S.likes?.[x.id] ?? [], mine = window.Sync?.myLike(x.id), can = window.Sync?.canLike();
    it.className = "item " + (x.kind === "take" ? "isMed " : "") + (c in PALETTE ? "own " + c : ""); it.dataset.id = x.id;
    const loved = likes.length ? `<div class="likes">${likes.map(([n, r]) => esc(r) + " " + esc(nameOf(n))).join(" · ")}</div>` : "";
    const open = openItems.has(x.id), take = x.kind === "take";
    it.innerHTML = `<button class="row" aria-expanded="${open}">${take ? `<span class="mTile" style="--m:${m.color}" aria-hidden="true">${emo(m, 22)}</span><b class="grow">${esc(drug(x))}</b>`
      : `<span class="heat" style="background:linear-gradient(${heat(x.v + .3)},${heat(x.v)} 45%,${heat(x.v - .4)})"></span><b class="grow num">${fmt(x.v)} °C</b>`}<span class="end"><span class="t num">${clock(x.at)}</span>${CARET}</span></button>
      <div class="more"${open ? "" : " hidden"}>${take && x.dose ? `<div class="sub">${esc(t(doseOf(x)))}</div>` : ""}<div>${by(x)}</div>${loved}<div class="acts">${can ? `<button class="like" aria-expanded="${likeOpen === x.id}">${mine ? mine + " " : ICON.heart}${t("Réagir")}</button>` : ""}</div></div>`;
    it.querySelector(".row").onclick = ev => { const o = !openItems.has(x.id); o ? openItems.add(x.id) : openItems.delete(x.id); ev.currentTarget.setAttribute("aria-expanded", o); it.querySelector(".more").hidden = !o; };
    if (can) it.querySelector(".like").onclick = () => { likeOpen = likeOpen === x.id ? null : x.id; render(); };
    const e = document.createElement("button"); e.innerHTML = ICON.edit + t("Modifier"); e.setAttribute("aria-label", t("Modifier"));
    e.onclick = async () => {
      if (x.kind === "take") {
        const g = medOf(x), now = { name: drug(x), dose: doseOf(x) ?? "" }, list = g.products.some(p => p.name === now.name) ? g.products.map(p => p.name === now.name ? now : p) : [now, ...g.products];
        const r = await ask(t("Modifier la prise"), x.at, { list, prod: now.name }); if (!r || !await okClose(g, r.at, x.id)) return;
        const o = S.takes.find(o => o.id === x.id); if (!o) return;
        o.at = r.at; if (r.prod.name !== now.name) { o.prod = r.prod.name; o.dose = r.prod.dose || undefined; } save(); return;
      }
      const r = await ask(t("Modifier la mesure"), x.at, { v: x.v }); if (!r) return; const o = S.temps.find(o => o.id === x.id); if (!o) return; o.at = r.at; o.v = r.v; save();
    };
    const del = document.createElement("button"); del.innerHTML = ICON.del + t("Supprimer"); del.setAttribute("aria-label", t("Supprimer"));
    del.onclick = async () => { if (!await say(t("Supprimer cette ligne ({h}) ?", { h: clock(x.at) }), { yes: t("Supprimer") })) return; if (x.kind === "take") S.takes = S.takes.filter(o => o.id !== x.id); else S.temps = S.temps.filter(o => o.id !== x.id); save(); };
    it.querySelector(".acts").append(e, del); det.append(it);
    if (can && likeOpen === x.id) {
      const row = document.createElement("div"); row.className = "likeRow"; row.setAttribute("role", "group"); row.setAttribute("aria-label", t("Réagir"));
      for (const r of REACTIONS) { const b = document.createElement("button"); b.textContent = r; b.className = r === mine ? "on" : ""; b.setAttribute("aria-pressed", r === mine); b.onclick = () => { likeOpen = null; window.Sync.like(x.id, r === mine ? "" : r); render(); }; row.append(b); }
      it.querySelector(".more").append(row);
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

// ---- Maladies : choix au-dessus du graphique, boîte dans l'historique, fenêtre pour cocher les jours ----
function drawIllPick(seen) {
  const s = $("illSel"), l = Object.entries(S.ills ?? {}).filter(([id]) => seen.has(id)).sort((a, b) => a[1].days.at(-1) < b[1].days.at(-1) ? 1 : -1);
  $("illPick").hidden = !l.length;
  s.replaceChildren(...[["", t("En ce moment")], ...l.map(([id, x]) => [id, x.n]), ["*", t("Tout, maladies comprises")]].map(([v, n]) => new Option(n, v, false, v === illView)));
  const all = illView && illView !== "*"; if ($("drum").hidden !== !!all) { $("drum").hidden = !!all; if (!all) setTimeout(() => period.draw()); }
}
$("illSel").onchange = e => { illView = e.target.value; pinOpen = null; render(); };
const caretR = `<svg class="arrow" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>`;
function illBox(id, all) {
  const b = document.createElement("details"); b.className = "dayBox illBox"; b.open = all || openIlls.has(id);
  b.innerHTML = `<summary>${caretR}<span class="grow">${esc(S.ills[id].n)}<br><span class="sub num"></span></span></summary><div class="illIn"><div class="illActs"><button class="btn">${t("Voir le graphique")}</button><button class="btn">${t("Modifier")}</button></div></div>`;
  b.ontoggle = () => { if (!all) b.open ? openIlls.add(id) : openIlls.delete(id); };
  const [see, edit] = b.querySelectorAll(".illActs button");
  see.onclick = () => { illView = id; $("fCurve").open = true; touched.fCurve = Date.now(); render(); $("fCurve").scrollIntoView({ block: "start" }); }; edit.onclick = () => editIll(id);
  return b;
}
function editIll(id) {   // sans id : nouvelle maladie. On propose les jours notés qui ne sont pas déjà rangés ailleurs.
  const old = id && S.ills[id], used = illDays(), days = new Map(), d = $("illDlg"), pick = new Set(old ? old.days : []);
  for (const x of [...S.takes, ...S.temps]) { const k = dayKey(x.at); if (used.has(k) && used.get(k) !== id) continue; const o = days.get(k) ?? { at: x.at, nT: 0, nM: 0, top: 0 }; "v" in x ? (o.nM++, o.top = Math.max(o.top, x.v)) : o.nT++; days.set(k, o); }
  if (!days.size) return say(t("Tous les jours sont déjà rangés.\nPour en changer un, ouvre sa maladie dans l'historique et touche « Modifier »."));
  $("illTitle").textContent = t(old ? "Modifier la maladie" : "Regrouper des jours"); $("illName").value = old?.n ?? ""; $("illName").placeholder = t("Grippe {y}", { y: new Date().getFullYear() }); $("illGone").hidden = !old; $("illErr").hidden = true;
  const keys = [...days.keys()].sort().reverse(), box = $("illDays"), full = () => keys.every(k => pick.has(k));
  const mark = () => { [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", pick.has(keys[i]))); $("illAll").textContent = t(full() ? "Tout décocher" : "Tout cocher"); };
  box.replaceChildren(...keys.map(k => {
    const o = days.get(k), b = document.createElement("button"); b.type = "button"; b.className = "toggle"; b.innerHTML = `<i>${ICON.check}</i><span class="grow">${esc(shortDay(o.at))}<br><span class="sub num">${[o.nT && tn(o.nT, "{n} prise", "{n} prises"), o.nM && tn(o.nM, "{n} mesure", "{n} mesures")].filter(Boolean).join(" · ")}</span></span>${o.top ? `<b class="num deg" style="background:${heat(o.top)}; color:${inkOn(heat(o.top))}">${fmt(o.top)}°</b>` : ""}`;
    b.onclick = () => { pick.has(k) ? pick.delete(k) : pick.add(k); mark(); }; return b;
  }));
  $("illAll").onclick = () => { const f = full(); keys.forEach(k => f ? pick.delete(k) : pick.add(k)); mark(); }; mark();
  const put = (v, msg) => { const key = id ?? newId(); S.ills = { ...S.ills, [key]: { ...v, at: Math.max(Date.now(), (S.ills?.[key]?.at ?? 0) + 1), by: S.me ?? "" } }; if (save()) { window.Sync?.sendIlls(); toast(msg); } };
  $("illForm").onsubmit = e => {
    if (e.submitter?.value !== "ok") return;
    const n = $("illName").value.trim().replace(/\s+/g, " "), list = [...pick].sort(), miss = !n ? "Donne un nom à la maladie." : !list.length ? "Coche au moins un jour." : "";
    if (miss) { e.preventDefault(); $("illErr").textContent = t(miss); $("illErr").hidden = false; return; }
    put({ n, days: list, gone: false }, tn(list.length, "{m} : {n} jour rangé", "{m} : {n} jours rangés", { m: n }));
  };
  $("illGone").onclick = async () => { if (!await say(t("Défaire « {m} » ?\nLes jours reviennent dans l'historique et dans le graphique. Aucune note n'est effacée.", { m: old.n }), { yes: t("Défaire") })) return; d.dirty = false; d.close(""); put({ n: old.n, days: [], gone: true }, t("Jours remis à leur place")); };
  d.returnValue = ""; d.showModal(); d.scrollTop = 0;
}
$("illBtn").onclick = () => editIll();
for (const e of ["input", "click"]) $("illForm").addEventListener(e, ev => { if (e === "input" || ev.target.closest("#illDays button,#illAll")) $("illDlg").dirty = true; });
$("illDlg").addEventListener("close", () => { $("illDlg").dirty = false; });

// Moyenne de la température par tranche de 24 h, de 18 h à 18 h, et pente générale (droite de tendance).
const pct = (a, b) => (b - a) / a * 100;
const arrow = (a, b) => { const d = b - a; return Math.abs(d) < 0.1 ? { s: "≈", c: "var(--soft)", w: "stable" } : d < 0 ? { s: "▼", c: "#3F6E4E", w: "en baisse" } : { s: "▲", c: "#A8312A", w: "en hausse" }; };
const pc = v => (v > 0 ? "+" : v < 0 ? "−" : "") + dec(Math.abs(v).toFixed(1)) + " %";
// all : toutes les mesures. La moyenne d'une tranche est la même quelle que soit la période affichée ; seul son trait est coupé au bord.
function trend(pts, all, from, to) {
  const d = new Date(from), segs = []; d.setHours(18, 0, 0, 0); if (d.getTime() > from) d.setDate(d.getDate() - 1);
  const mean = (a, b) => { const l = all.filter(p => p.at >= a && p.at < b && p.at <= to); return { n: l.length, avg: l.length ? l.reduce((s, p) => s + p.v, 0) / l.length : null }; };
  const first = new Date(d); first.setDate(first.getDate() - 1); let prev = mean(first.getTime(), d.getTime()).avg;
  while (d.getTime() <= to) {
    const s = d.getTime(); d.setDate(d.getDate() + 1); const e = d.getTime(), m = mean(s, e);
    segs.push({ s, e, a: Math.max(s, from), b: Math.min(e, to), ...m, prev: m.avg != null ? prev : null, now: e > to }); prev = m.avg;
  }
  let fit = null;
  if (pts.length >= 3 && pts[pts.length - 1].at - pts[0].at >= HOUR) {
    const n = pts.length, mx = pts.reduce((s, p) => s + p.at, 0) / n, my = pts.reduce((s, p) => s + p.v, 0) / n;
    const k = pts.reduce((s, p) => s + (p.at - mx) * (p.v - my), 0) / pts.reduce((s, p) => s + (p.at - mx) ** 2, 0);
    const t0 = pts[0].at, t1 = pts[n - 1].at; fit = { t0, t1, v0: my + k * (t0 - mx), v1: my + k * (t1 - mx), perHour: k * HOUR };
  }
  return { segs, fit };
}
const gap = g => { const d = Math.round((g.avg - g.prev) * 10) / 10; return (d > 0 ? "+" : d < 0 ? "−" : "") + fmt(Math.abs(d)) + "°"; };
function trendText(tr, max) {
  let s = "";
  if (tr.fit) { const f = tr.fit, a = arrow(f.v0, f.v1), d = f.v1 - f.v0;
    s += `<p class="trend"><b style="color:${a.c}">${a.s} ${t("Tendance " + a.w)}</b> : ${t("{d} °C sur la période ({p}), environ {r} °C par heure.", { d: (d >= 0 ? "+" : "−") + fmt(Math.abs(d)), p: pc(pct(f.v0, f.v1)), r: (d >= 0 ? "+" : "−") + fmt(Math.abs(f.perHour)) })}</p>`; }
  const days = tr.segs.filter(g => g.avg != null).reverse().slice(0, max), h18 = LANG === "th" ? "18:00" : "18h", at = ms => graphDay(ms, ms) + " " + h18;
  if (days.length) s += `<div class="effects"><div class="sub" style="margin:8px 0 4px">${t("Moyenne sur 24 h, de 18 h à 18 h")}</div>` + days.map(g => {
    const a = g.prev != null ? arrow(g.prev, g.avg) : null;
    return `<div class="eff"><span class="grow">${g.now ? t("Depuis {j}", { j: at(g.s) }) : at(g.s) + " → " + at(g.e)}<br><span class="sub">${tn(g.n, "{n} mesure", "{n} mesures")}</span></span><b class="t num">${fmt(g.avg)} °C</b><b class="num" style="color:${a?.c}; min-width:62px; text-align:right">${a ? a.s + " " + gap(g) : ""}</b></div>`;
  }).join("") + `</div>`;
  return s;
}

// Toucher une icône du graphique : un écusson dit quel médicament a été donné. Un seul ouvert à la fois.
function drawBadge(takes) {
  $("curve").querySelector(".badge")?.remove();
  const pin = [...$("curve").querySelectorAll(".pin")].find(g => g.dataset.k === pinOpen); if (!pin) { pinOpen = null; return; }
  const i = takes.findIndex(k => k.id === pinOpen), m = medOf(takes[i]), all = takes.slice(i).filter(k => k.med === m.id).slice(0, +pin.dataset.n).reverse(), svg = $("curve").querySelector("svg");
  const at = k => (dayName(k.at) === dayName(Date.now()) ? "" : graphDay(k.at, k.at) + ", ") + clock(k.at);
  const d = document.createElement("div"); d.className = "badge"; d.style.setProperty("--m", m.color); d.setAttribute("role", "status");
  d.innerHTML = `<div class="num">${all.length === 1 ? `<b>${esc(drug(all[0]))}</b><br>${all[0].dose ? esc(t(doseOf(all[0]))) + "<br>" : ""}${at(all[0])}` : all.slice(0, 4).map(k => `<b>${esc(drug(k))}</b> ${at(k)}`).join("<br>") + (all.length > 4 ? `<br>${t("et {n} de plus", { n: all.length - 4 })}` : "")}</div>`;
  $("curve").append(d);
  const w = d.offsetWidth / 2, x = +pin.dataset.x; d.style.left = Math.min(Math.max(x, w), $("curve").clientWidth - w) + "px"; d.style.top = svg.getBoundingClientRect().top - $("curve").getBoundingClientRect().top + +pin.dataset.y + "px";
}
// Le choix des réactions se ferme aussi en touchant ailleurs.
document.addEventListener("click", e => { if (likeOpen && e.target.isConnected && !e.target.closest(".likeRow,.like")) { likeOpen = null; render(); } });
const touchPin = e => { const k = e.target.closest?.(".pin")?.dataset.k ?? null, next = k === pinOpen ? null : k; if (next !== pinOpen) { pinOpen = next; render(); } };
document.addEventListener("click", touchPin);
$("curve").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touchPin(e); } });

// La prochaine prise à montrer sur la courbe : une seule par médicament suivi en ce moment. Rien sur une longue période, ni si l'avenir prenait presque toute la place.
function ahead(from, end, now) {
  if (end - from > 50 * HOUR) return [];
  return S.meds.filter(m => !stopped(m)).flatMap(m => {
    const p = plan(m, now); if (!p.last) return [];
    const f = future(m, now), list = p.ready ? f : [{ at: p.due, ok: p.next?.ok ?? 0, tol: p.next?.tol }, ...f];
    return list.slice(0, 1).filter(o => (!o.ok || o.tol) && o.at > end && o.at - end <= 1.5 * (end - from)).map(o => ({ med: m.id, at: o.at, warn: !!o.ok && !minor(o) }));
  });
}
// Dates du graphique : le jour de la semaine et le numéro, sans le mois (« sam. 26 »). Le mois revient au-delà de 4 semaines, sinon deux jours porteraient le même nom.
const graphDay = (at, since) => { const d = new Date(at); return Date.now() - since > 28 * DAY ? two(d.getDate()) + "." + two(d.getMonth() + 1) : d.toLocaleDateString(locale(), { weekday: "short" }) + " " + d.getDate(); };
function curveSvg(pts, takes, from, end, tr, soon) {   // end : maintenant ; to : bout du dessin, avec les prochaines prises
  const to = Math.max(end, ...soon.map(o => o.at + (end - from) * .02)), long = end - from > 25 * HOUR, lanes = S.meds.filter(m => takes.some(k => k.med === m.id) || soon.some(o => o.med === m.id));
  const vs = pts.map(p => p.v), lo = Math.min(36.8, ...vs.map(v => v - 0.2)), hi = Math.max(40.2, ...vs.map(v => v + 0.2));
  const W = Math.max($("curve").clientWidth, 260), T = 12, H = 174 + lanes.length * 32, L = 34, R = 34, A = H - 22 - lanes.length * 32;   // A : bas de la courbe ; dessous, les prises, puis les heures
  const x = t => L + (t - from) / Math.max(to - from, 1) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (A - 14 - T);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${t("Courbe de température et prises de médicaments")}">`;
  for (let g = Math.ceil(lo); g <= Math.floor(hi); g++) s += `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" stroke="currentColor" stroke-opacity=".15"/><text x="4" y="${y(g) + 4}" font-size="11" fill="currentColor" opacity=".6">${g}°</text>`;
  // Heures, ou dates à chaque minuit si la période est longue, jamais plus que la place disponible.
  const tick = (at, lab) => { s += `<text x="${Math.min(Math.max(x(at), L + 14), W - 18)}" y="${H - 4}" font-size="11" fill="currentColor" opacity=".7" text-anchor="middle">${lab}</text>`; };
  if (end - from > 36 * HOUR) {
    const nights = []; const d = new Date(from); d.setHours(24, 0, 0, 0); while (d.getTime() <= to) { nights.push(d.getTime()); d.setDate(d.getDate() + 1); }
    const step = Math.ceil(nights.length / Math.max(1, Math.floor((W - L - R) / 48))); nights.filter((_, i) => i % step === 0).forEach(at => { const d = new Date(at); s += `<line x1="${x(at)}" x2="${x(at)}" y1="${T}" y2="${A}" stroke="currentColor" stroke-opacity=".1"/>`; tick(at, graphDay(at, from)); });
  } else for (let i = 0; i <= 4; i++) { const at = from + (to - from) * i / 4; tick(at, clock(at)); }
  if (to > end) {
    const X = x(end), w = W - R - X; s += `<rect class="ahead" x="${X}" y="${T}" width="${w}" height="${A - T}" fill="currentColor" opacity=".06"/>`;
    if (w > 62) s += `<text x="${X + w / 2}" y="${T + 13}" font-size="11" fill="currentColor" opacity=".7" text-anchor="middle">${t("à venir")}</text>`;
  }
  // Prises, sous la courbe : une ligne par groupe. Trop serrées, elles se regroupent en une icône avec leur nombre.
  lanes.forEach((m, row) => {
    const cy = A + 12 + row * 32, bins = [], next2 = soon.filter(o => o.med === m.id);
    for (const k of takes.filter(k => k.med === m.id)) {
      const X = x(k.at), b = bins[bins.length - 1];
      const joined = b && X - b.x < 44; if (joined) b.list.push(k); else bins.push({ x: X, list: [k] });
      if (joined && long) continue;   // un seul trait par icône sur une longue période
      s += `<line x1="${X}" x2="${X}" y1="${T}" y2="${A}" style="stroke:${m.color}" stroke-width="${long ? 1 : 1.5}" opacity="${long ? .3 : .55}"/>`;
    }
    // L'heure est écrite sous le dessin, centrée ; trop près de la précédente, elle se décale un peu, sinon elle disparaît.
    let busy = 0; const under = (X, lab, half) => { const c = Math.min(Math.max(X, half + 1, Math.min(busy + half, X + 8)), W - half - 1); if (!lab || c - half < busy) return ""; busy = c + half + 2; return `<text x="${c}" y="${cy + 19}" font-size="10" font-weight="700" text-anchor="middle" style="fill:${m.color}">${lab}</text>`; };
    const icon = (X, o) => `<svg x="${X - 8.5}" y="${cy - 8.5}" width="17" height="17" viewBox="0 0 256 256" fill="currentColor" style="color:${m.color}" opacity="${o}">${DUO[PIC[m.id] ?? "pill"]}</svg>`;
    for (const b of bins) {
      const n = b.list.length, top = row ? cy - 11 : A - 20;
      s += `<g class="pin" role="button" tabindex="0" data-k="${esc(b.list[0].id)}" data-n="${n}" data-x="${b.x}" data-y="${cy - 9}"><rect x="${b.x - 22}" y="${top}" width="44" height="${(row === lanes.length - 1 ? H : cy + 21) - top}" fill="transparent"/><title>${b.list.map(k => t("{m} à {h}", { m: esc(drug(k)), h: clock(k.at) })).join("\n")}</title>${icon(b.x, 1)}${n > 1 ? under(b.x, "×" + n, 10) : long ? "" : under(b.x, clock(b.list[0].at), 16)}</g>`;
    }
    // Prochaines prises : trait en tirets et dessin plus pâle.
    for (const o of next2) { const X = x(o.at); s += `<g class="soon"><line x1="${X}" x2="${X}" y1="${T}" y2="${A}" style="stroke:${m.color}" stroke-width="1.5" stroke-dasharray="3 4" opacity=".6"/><title>${t("Prochaine dose : {q}", { q: clock(o.at) })}</title>${icon(X, .55)}${under(X, clock(o.at) + (o.warn ? "⚠️" : ""), o.warn ? 23 : 16)}</g>`; }
  });
  // Moyennes de 18 h à 18 h : trait fin (trait, point) à la hauteur de la moyenne, avec sa valeur et l'écart avec la veille quand il y a la place.
  for (const g of tr.segs) if (g.avg != null) {
    const w = x(g.b) - x(g.a), m = Math.min(6, w * .12), xa = x(g.a) + m, xb = x(g.b) - m, Y = y(g.avg); if (w < 4) continue;
    s += `<line class="avg" x1="${xa}" x2="${xb}" y1="${Y}" y2="${Y}" stroke="var(--ink)" stroke-width="1.8"${w > 30 ? ` stroke-dasharray="9 3.500 2 3.500"` : ""} opacity=".8"><title>${t("Moyenne {v} °C", { v: fmt(g.avg) })}</title></line>`;
    if (w > 38) { const a = g.prev != null && w > 88 ? arrow(g.prev, g.avg) : null; s += `<text class="avgT" x="${(xa + xb) / 2}" y="${A - 4}" font-size="12" font-weight="700" text-anchor="middle" style="fill:var(--ink); paint-order:stroke; stroke:var(--box); stroke-width:4px">${fmt(g.avg)}°${a ? ` <tspan style="fill:${a.c}">${a.s} ${gap(g)}</tspan>` : ""}</text>`; }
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
  const data = JSON.stringify({ app: "suivi-medicaments", version: 1, saved: new Date().toISOString(), meds: S.meds, takes: S.takes, temps: S.temps, ills: S.ills }, null, 1);
  if (await giveFile("medicaments_" + stamp() + ".json", data, "application/json")) { S.lastBackup = Date.now(); save(); toast(t("Sauvegarde créée")); }
};
$("csv").onclick = () => inFrench(() => {   // toujours en français, pour le médecin
  const cell = t => /[;"\n]/.test(t) ? '"' + String(t).replace(/"/g, '""') + '"' : t;
  const sick = illDays(), illName = at => S.ills?.[sick.get(dayKey(at))]?.n ?? "";
  const rows = [["date", "heure", "type", "valeur", "dose", "groupe", "maladie"], ...[...S.takes.map(x => [x.at, "prise", drug(x), doseOf(x) ?? "", medOf(x).name]), ...S.temps.map(x => [x.at, "température", fmt(x.v), "", ""])]
    .sort((a, b) => a[0] - b[0]).map(([at, k, v, d, g]) => [new Date(at).toLocaleDateString("fr-CH"), clock(at).replace("h", ":"), k, cell(v), cell(d), cell(g), cell(illName(at))])];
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
  const ills = cleanIlls(d.ills); let grouped = false;   // la version la plus récente de chaque maladie gagne
  for (const [id, x] of Object.entries(ills)) if (!S.ills?.[id] || x.at > S.ills[id].at) { S.ills = { ...S.ills, [id]: x }; grouped = true; }
  if (save() && grouped) window.Sync?.sendIlls();
  if (good === JSON.stringify(S)) toast(added ? tn(added, "{n} entrée restaurée", "{n} entrées restaurées") : t("Rien ne manquait"));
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
  // Effet de loupe : la valeur du milieu, dessinée par-dessus, grossit d'un coup en arrivant ; les voisines restent petites et s'écartent.
  const lens = el.querySelector(".lens"), plain = s => s.replace(/<svg.*?<\/svg>/g, ""), wide = s => { pen.font = "800 20px " + getComputedStyle(lens).fontFamily; return Math.max(1, pen.measureText(plain(s)).width / 20 + 1.15 * (s.split("<svg").length - 1)); };
  // Noms longs (o.side) : les deux voisins, en tout petit et à plat, gardent toujours leur place ; le grand texte prend le reste.
  const near2 = o.side ? [-1, 1].map(d => { const e = document.createElement("span"); e.className = "side"; el.append(e); return { d, e, w: 0 }; }) : []; if (o.side) el.classList.add("flat");
  const label = i => o.loop || (i >= 0 && i <= o.last) ? o.text(norm(i)) : "";
  const room = n => { const key = n + LANG; for (const s of near2) if (s.key !== key) { s.key = key; s.e.innerHTML = o.side(norm(n + s.d)); s.w = s.e.offsetWidth; } return Math.max(...near2.map(s => s.w)) + 18; };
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
        b.i = i; b.lang = LANG; const s = label(i), c = s && o.color?.(norm(i)); b.innerHTML = `<span>${s}</span>`; b.w = wide(s); b.small = Math.min(12.5, (o.step - (o.color ? 22 : 10)) / b.w); b.style.fontSize = b.small.toFixed(1) + "px";
        b.style.background = c ? `linear-gradient(90deg,${c[0]},${c[1]})` : ""; b.style.color = c ? c[2] : "";
      }
    });
    const c = ring.children[half], off = pos - n, near = Math.max(0, 1 - Math.abs(off) * 2), z = near * near * (3 - 2 * near), big = Math.min(38, (o.side ? W - 2 * room(n) : o.step * (o.color && !norm(n) ? 1 : 1.3)) / c.w), size = c.small + (big - c.small) * z;
    if (lens.i !== n || lens.lang !== LANG || lens.html !== c.innerHTML) { lens.i = n; lens.lang = LANG; lens.innerHTML = lens.html = c.innerHTML; lens.style.color = c.style.color; }
    lens.style.fontSize = size.toFixed(1) + "px"; lens.style.transform = `translateX(${(-off * o.step).toFixed(1)}px)`;
    [...ring.children].forEach((b, k) => { if (k !== half && b.firstChild) b.firstChild.style.transform = `translateX(${(Math.sign(k - half) * Math.max(0, c.w * size / 2 + 9 + b.w * b.small / 2 - o.step)).toFixed(1)}px)`; });
    for (const s of near2) { const go = Math.min(1, Math.abs(off) * 2), rest = (c.w * big / 2 + W / 2) / 2, to = off * s.d > 0 ? o.step / 2 : o.step * 1.5; s.e.style.transform = `translate(-50%,-50%) translateX(${(s.d * (rest + (to - rest) * go)).toFixed(1)}px)`; }
    el.setAttribute("aria-valuenow", norm(n)); el.setAttribute("aria-valuetext", plain(o.text(norm(n))).trim());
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
const FILTERS = [["all", () => t("Tout")], ["meds", () => t("Médicaments")], ...S.meds.map(m => [m.id, () => emo(m) + " " + esc(t(S.meds.find(o => o.id === m.id)?.name ?? m.name))]), ["t", () => duo("thermo") + " " + t("Température")]];
const fWheel = makeDrum($("fDrum"), { last: FILTERS.length - 1, step: 176, loop: true, text: i => FILTERS[i][1](), side: i => ({ all: () => t("Tout"), meds: () => S.meds.map(m => emo(m, 20)).join(""), t: () => duo("thermo", 20) }[FILTERS[i][0]] ?? (() => emo(medOf({ med: FILTERS[i][0] }), 20)))(), pick: i => { filter = FILTERS[i][0]; render(); } });
// Filtre fin des températures, qui tourne à l'infini : « Tout » (du rouge au vert, pour relier les deux bouts), puis seulement celles notées dans l'historique, jusqu'à 40,9.
let tVals = [];
const tWheel = makeDrum($("tDrum"), { last: 0, step: 52, loop: true, text: i => i ? fmt(tVals[i - 1]) : t("Tout"),
  color: i => { if (!i) return tVals.length ? [tVals.map(heat).reverse().join(), heat(tVals[0]), "#0E0E0D"] : null; const v = tVals[i - 1], a = tVals[i - 2] ?? v, b = tVals[i] ?? v; return [heat((a + v) / 2), heat((v + b) / 2), inkOn(heat(v))]; },
  pick: i => { tCut = i ? tVals[i - 1] : null; cutClosed.clear(); render(); } });
function syncTemps() {
  if (tWheel.busy) return;   // on ne change pas les crans sous le doigt
  const list = [...new Set(S.temps.map(x => Math.round(x.v * 10)))].filter(n => n < 410).sort((a, b) => a - b).map(n => n / 10); if (list.join() === tVals.join()) return;
  tVals = list; const i = tCut === null ? 0 : list.indexOf(tCut) + 1; if (!i) tCut = null; tWheel.refill(list.length, i);
}
$("tDir").onclick = () => { tUp = !tUp; navigator.vibrate?.(8); cutClosed.clear(); render(); };
const drawWheels = () => { period.draw(); fWheel.draw(); tWheel.draw(); };
// Mode d'emploi, dans la langue choisie
// Mode d'emploi : la table des matières, puis un chapitre à la fois. n : numéro du chapitre, -1 pour la table.
function drawGuide(n) {
  const G = GUIDE[LANG], box = $("guideBody"), pic = (s, c) => `<span class="gBtn ${c}">${s}</span>`;
  const txt = s => s.replace(/\{vert:(.*?)\}/g, (a, x) => pic(x, "ok")).replace(/\{orange:(.*?)\}/g, (a, x) => pic(x, "wait")).replace(/\[\[(.*?)\]\]/g, (a, x) => pic(x, "dark")).replace(/\[_(.*?)_\]/g, (a, x) => pic(x, ""));
  const block = b => typeof b === "string" ? `<p>${txt(b)}</p>` : b.pas ? `<ol>${b.pas.map(l => `<li><span>${txt(l)}</span></li>`).join("")}</ol>` : `<dl>${b.mots.map(l => { const [w, x] = l.split(" | "); return `<div><dt>${txt(w)}</dt><dd>${txt(x)}</dd></div>`; }).join("")}</dl>`;
  const line = ([p, title, sum], i) => `<button data-g="${i}"><span class="gNum">${i + 1}</span><span class="grow"><b>${title}</b><span class="sub">${sum}</span></span>${duo(p, 24)}</button>`;
  $("guideHead").innerHTML = n < 0 ? "" : `<button class="text" data-g="-1">${CARET}${t("Table des matières")}</button>`; $("guideTitle").hidden = n >= 0;
  box.innerHTML = n < 0 ? `<p class="gNote">${duo("warn", 22)}<span>${GUIDE.note[LANG]}</span></p><h3 class="gToc">${t("Table des matières")}</h3><nav class="gList">${G.map(line).join("")}</nav>`
    : `<div class="gTop"><span class="sub">${t("Chapitre {n}", { n: n + 1 })}</span><h2>${duo(G[n][0], 28)}${G[n][1]}</h2></div>` + G[n][3].map(([h, ...blocks]) => `<section><h3>${h}</h3>${blocks.map(block).join("")}</section>`).join("") + (G[n + 1] ? `<div class="sub gNext">${t("Chapitre suivant")}</div><nav class="gList">${line(G[n + 1], n + 1)}</nav>` : "");
  $("guide").scrollTop = 0;
}
$("guide").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) { drawGuide(+b.dataset.g); $("guide").focus({ preventScroll: true }); } });
$("guideBtn").onclick = () => { closePop(); touched.guide = Date.now(); $("guide").showModal(); drawGuide(-1); };
// Toutes les fenêtres se ferment en touchant à côté, ou avec la croix en haut à droite. Pour une question, cela veut dire « non ».
async function shutBox(d) {
  if (d.dirty && !await say(t("Fermer sans enregistrer ?\nTes changements seront perdus."), { yes: t("Fermer") })) return;
  d.returnValue = ""; d.close("");
}
for (const d of document.querySelectorAll("dialog:not(.pop)")) {
  const beside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }, x = document.createElement("button"); let out = false;
  d.addEventListener("pointerdown", e => { out = beside(e); }); d.addEventListener("click", e => { if (out && beside(e)) shutBox(d); out = false; });
  x.type = "button"; x.className = "x"; x.innerHTML = svgIcon('<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>', 20); x.setAttribute("aria-label", t("Fermer")); x.onclick = () => shutBox(d); d.prepend(x);
  d.tabIndex = -1; d.autofocus = true;   // le lecteur d'écran commence par la fenêtre, pas par la croix
}
// Fiche d'un médicament : on ne perd pas des changements par erreur.
for (const e of ["input", "click"]) $("medForm").addEventListener(e, ev => { if (e === "input" || (ev.target.closest("button[type=button]"))) $("medDlg").dirty = true; });
$("medDlg").addEventListener("close", () => { $("medDlg").dirty = false; });
// Historique des versions : une branche par version, qui rejoint la ligne principale à la mise en ligne.
let allVers = false;
function drawVersions() {
  $("versions").innerHTML = VERSIONS.slice(0, allVers ? undefined : 5).map(([v, at, fr, th]) => { const d = new Date(at);
    return `<div class="vers num"><div class="top">${v ? `<b>${v}</b> · ` : ""}<span class="sub">${d.toLocaleDateString(locale(), { day: "numeric", month: "short" })} · ${clock(d)}</span></div><ul>${(LANG === "th" ? th : fr).map(l => `<li>${l}</li>`).join("")}</ul></div>`; }).join("");
  $("versAll").hidden = allVers || VERSIONS.length <= 5;
}
// Bulles du bas : une seule à la fois, la pointe sur le bouton touché. Toucher à côté ferme la bulle, sans rien faire d'autre (pas de dose notée par erreur).
const POPS = { fSet: "setBtn", vers: "versBtn" }, PANES = ["fMeds", "shareCard", "fSave", "fFont", "sizes"];
function popUp() { return Object.keys(POPS).find(id => $(id).open); }
function placePop(id) {
  const box = $(id), b = $(POPS[id]).getBoundingClientRect(), d = box.parentElement.getBoundingClientRect(), k = d.width / box.parentElement.offsetWidth || 1;   // k : agrandissement de la page
  box.style.setProperty("--ax", (b.left + b.width / 2 - d.left) / k + "px"); box.style.setProperty("--mh", (Math.max(300, Math.min(b.top, innerHeight - 90)) / k - (id === "fSet" ? 125 : 30)) + "px");
}
function closePop() { const id = popUp(); if (!id) return; $(id).open = false; $(POPS[id]).setAttribute("aria-expanded", false); }
function showPane(p) { for (const id of PANES) { $(id).open = id === p; document.querySelector(`.dial [data-p=${id}]`).setAttribute("aria-expanded", id === p); } $("fSet").querySelector(".popIn").scrollTop = 0; }
function openPop(id, pane) {
  closePop(); touched[id] = Date.now(); if (id === "fSet") showPane(pane ?? ($("shareCard").hidden || S.linked ? null : "shareCard"));
  $(id).open = true; $(POPS[id]).setAttribute("aria-expanded", true); placePop(id);
}
for (const [id, b] of Object.entries(POPS)) $(b).onclick = () => { if ($(id).open) return closePop(); if (id === "vers") { allVers = false; drawVersions(); } openPop(id); $(id).querySelector(".popIn").scrollTop = 0; };
document.querySelector(".dial").onclick = e => { const b = e.target.closest("button"); if (b) showPane($(b.dataset.p).open ? null : b.dataset.p); };
document.addEventListener("click", e => {
  if (!e.isTrusted || !popUp() || e.composedPath().some(n => n.matches?.(".dock,dialog,#undoBar"))) return;
  e.preventDefault(); e.stopPropagation(); closePop();
}, true);
addEventListener("keydown", e => { const id = popUp(); if (e.key === "Escape" && id && !document.querySelector("dialog:modal")) { closePop(); $(POPS[id]).focus(); } });
addEventListener("resize", () => { const id = popUp(); if (id) placePop(id); });
// Touche Retour (la même dans toutes les apps) : ferme ce qui est ouvert, revient à l'accueil, puis double appui pour quitter.
// Deux gardes : un CloseWatcher (Chrome le donne même si on n'a encore rien touché) et une entrée d'historique posée au toucher.
// Après un Retour, l'entrée est reprise avec history.forward() : la reposer sans vrai geste ferait que Chrome la saute.
function retour(step,need,msg){
  var ua=navigator.userAgent, android=/Android/.test(ua);
  if(/iPhone|iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)) return; // pas de touche Retour sur iPhone
  var armed=function(){ return !!(history.state&&history.state.garde===1); };
  try{ if(!history.state||history.state.garde==null) history.replaceState({garde:0},""); }catch(e){}
  var cw=null, quitT=null, again=false;
  function drop(){ if(cw){ var w=cw; cw=null; w.onclose=null; try{ w.destroy(); }catch(e){} } }
  function sync(){ if(typeof CloseWatcher!=="function") return;
    var want=!quitT&&(android||need());
    if(want&&!cw){ try{ cw=new CloseWatcher(); cw.onclose=function(){ cw=null; if(!step()&&android) ask(); sync(); }; }catch(e){ cw=null; } }
    else if(!want) drop(); }
  function stay(){ clearTimeout(quitT); quitT=null; if(again&&!armed()) history.forward(); again=false; sync(); }
  function ask(){ // à l'accueil : le prochain Retour, dans les 2,5 s, sort vraiment
    msg(); clearTimeout(quitT); quitT=setTimeout(stay,2500); drop();
    if(armed()){ again=true; history.back(); } }
  function gest(e){ if(e.type==="keydown"&&e.key==="Escape") return;
    if(quitT){ clearTimeout(quitT); quitT=null; again=false; }
    if((e.type!=="pointerup"||e.pointerType!=="mouse")&&!armed()) try{ history.pushState({garde:1},""); }catch(x){}
    setTimeout(sync,60); setTimeout(sync,700); }
  ["pointerup","touchend","click","keydown"].forEach(function(t){ addEventListener(t,gest,true); });
  addEventListener("popstate",function(e){ if(!e.state||e.state.garde!==0||quitT) return; // lien ouvert, reprise de la garde, ou sortie demandée
    if(step()){ history.forward(); sync(); } else { ask(); again=true; } });
  setTimeout(sync,50); // une fois toute la page lue
}
retour(() => { const d = [...document.querySelectorAll("dialog:modal")].pop(); if (d) { shutBox(d); return true; } if (popUp()) { closePop(); return true; } return false; },
  () => !!(popUp() || document.querySelector("dialog:modal")), () => toast(t("Appuie encore sur Retour pour quitter")));
$("versAll").onclick = () => { allVers = true; drawVersions(); };
// Sections ouvertes ou fermées : gardé sur ce téléphone.
const FOLD_KEY = "suivi-medicaments-plis", folds = [...document.querySelectorAll("details.fold")];
let foldState = {}; try { foldState = JSON.parse(localStorage.getItem(FOLD_KEY)) ?? {}; } catch {}
const AUTO = ["fSet", ...PANES];   // bulle des paramètres : fermées à l'ouverture, et refermées après 5 minutes sans y toucher
const foldText = () => { $("foldAll").textContent = t(folds.some(f => f.open && !AUTO.includes(f.id)) ? "Tout replier" : "Tout ouvrir"); };
folds.forEach(f => {
  if (AUTO.includes(f.id)) { if (f.id !== "shareCard" || S.linked) f.open = false; } else if (f.id in foldState && f.id !== "fTemp") f.open = foldState[f.id];
  f.addEventListener("toggle", () => { touched[f.id] = Date.now(); foldState[f.id] = f.open; keep(FOLD_KEY, JSON.stringify(foldState)); foldText(); if (f.id === "fSave" && f.open) window.Sync?.listSaves(); if (f.open) { drawWheels(); if (f.id === "fCurve") render(); } });
});
for (const e of ["pointerdown", "keydown", "input"]) addEventListener(e, ev => { for (let n = ev.target; n?.closest; n = n.parentElement) { const id = n.dataset?.m ?? n.id; if (id in touched) touched[id] = Date.now(); } }, true);
// Rien ne se ferme pendant qu'un message est ouvert ou qu'on écrit. La page ne bouge pas sous les yeux.
function closeIdle() {
  if ($("guide").open && Date.now() - (touched.guide ?? 0) > IDLE) $("guide").close();
  const up = popUp(); if (up === "vers" && Date.now() - (touched.vers ?? 0) > IDLE) closePop();
  if (document.querySelector("dialog:modal")) return;
  const now = Date.now(), old = id => now - (touched[id] ?? 0) > IDLE, writing = el => el.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
  const shut = folds.filter(f => AUTO.includes(f.id) && f.open && old(f.id) && !writing(f) && (f.id !== "shareCard" || S.linked)), meds = [openMeds, peek].flatMap(s => [...s].filter(old).map(id => [s, id])); if (!shut.length && !meds.length) return;
  const mark = [...document.querySelectorAll("main > *")].find(e => { const r = e.getBoundingClientRect(); return r.height && r.top >= 0; }), y = mark?.getBoundingClientRect().top;
  if (shut.some(f => f.id === "fSet")) closePop(); shut.forEach(f => { f.open = false; }); meds.forEach(([s, id]) => s.delete(id)); if (meds.length) render();
  if (mark && scrollY > 0) requestAnimationFrame(() => { const d = mark.getBoundingClientRect().top - y; if (Math.abs(d) > 1) scrollBy(0, d); });
}
// La température est toujours ouverte quand on ouvre l'app ou qu'on y revient.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") $("fTemp").open = true; });
// Un ordinateur ignore ce réglage (il a déjà son zoom) : le choix n'y est pas montré.
$("sizes").hidden = matchMedia("(pointer:fine)").matches;
function drawSizes() { for (const b of $("sizeTabs").children) { const on = +b.dataset.z === zoom(); b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); } }
$("sizeTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; keep(ZOOM, b.dataset.z); fitText(); drawSizes(); setTimeout(() => { $("setBtn").scrollIntoView({ block: "end" }); if (popUp()) placePop("fSet"); }, 150); };
drawSizes();
$("foldAll").onclick = () => { closePop(); const list = folds.filter(f => !AUTO.includes(f.id)), open = !list.some(f => f.open); list.forEach(f => { f.open = open; }); };
$("lineBtn").onclick = () => { S.lines = !S.lines; save(); };
$("textBtn").onclick = () => { S.hideText = !S.hideText; save(); };
$("tback").onclick = async () => { const r = await ask(t("Température à une autre heure"), Date.now(), { v: 0 }); if (r) addTemp(r.v, r.at); };
$("tundo").onclick = async () => { const last = [...S.temps].sort((a, b) => a.at - b.at).pop(); if (last && await say(t("Annuler la mesure {v} °C de {h} ?", { v: fmt(last.v), h: clock(last.at) }), { yes: t("Oui"), no: t("Non") })) { S.temps = S.temps.filter(x => x.id !== last.id); $("undoBar").hidden = true; save(); } };

// Police des titres et des grands chiffres, au choix sur chaque téléphone. Les largeurs des roulettes en dépendent : recalculées quand elle est chargée.
const FONT = "suivi-medicaments-police";
function setFont() {
  const f = localStorage.getItem(FONT) === "Literata" ? "Literata" : "Bitter"; document.documentElement.style.setProperty("--titres", f);
  for (const b of $("fontTabs").children) { const on = b.dataset.font === f; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", on); }
  document.fonts?.load(`800 20px ${f}`).then(() => { document.querySelectorAll(".drum .lb").forEach(b => { b.lang = ""; }); drawWheels(); }, () => {});
}
$("fontTabs").onclick = e => { const b = e.target.closest("button"); if (b) { keep(FONT, b.dataset.font); setFont(); } };
setFont();
function drawLang() { applyLang(); document.querySelectorAll("dialog > .x").forEach(x => x.setAttribute("aria-label", t("Fermer"))); foldText(); drawWheels(); drawVersions(); $("ver").textContent = VERSION + " · " + new Date(VERSION_DATE).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }); render(); window.Sync?.draw(); }
$("langBtn").onclick = () => { LANG = LANG === "th" ? "fr" : "th"; keep(LANG_KEY, LANG); drawLang(); };
drawLang();
setInterval(() => { ticking = true; closeIdle(); render(); ticking = false; }, 30000);
let lastW = innerWidth; window.addEventListener("resize", () => { if (innerWidth !== lastW) { lastW = innerWidth; drawWheels(); render(); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { fitText(); closeIdle(); render(); } });
matchMedia("(orientation:portrait)").addEventListener("change", fitText);
window.addEventListener("storage", e => { if (e.key === KEY) { S = load(); good = JSON.stringify(S); render(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
if (loadNote) setTimeout(() => say(t(loadNote === "copy" ? "L'historique de ce téléphone était abîmé.\nLa copie du {d} a été remise. Vérifie les dernières lignes." : "L'historique de ce téléphone était abîmé et il n'y a pas de copie.\nAvec le partage, il revient des autres téléphones.", { d: new Date(+localStorage.getItem(COPY_AT) || Date.now()).toLocaleString(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) })), 300);
