// Pour les tests : répond tout seul « oui » aux messages de l'app (#say) et les rend visibles comme un évènement « dialog » de Playwright.
// Dans la page, window.__hold = true laisse le message ouvert.
const { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
module.exports = { chromium: { launch: async o => {
  const b = await launch(o), make = b.newContext.bind(b);
  b.newContext = async o => {
    const c = await make(o);
    await c.addInitScript(() => {
      const show = HTMLDialogElement.prototype.showModal;
      HTMLDialogElement.prototype.showModal = function () {
        show.call(this); if (this.id !== 'say') return;
        console.log('SAY|' + this.querySelector('h2').textContent + '\n' + this.querySelector('#sayBody').innerText);
        if (!window.__hold) document.getElementById('sayYes').click();
      };
      // Médicaments et sections du bas ouverts d'office, sans fermeture automatique, sauf si le test met « sessionStorage.__shut ».
      addEventListener('DOMContentLoaded', () => { try {
        if (sessionStorage.__shut || typeof openMeds === 'undefined') return;
        for (const id of [...S.meds.map(m => m.id), ...AUTO]) Object.defineProperty(touched, id, { get: () => 9e15, set() {}, enumerable: true });
        S.meds.forEach(m => openMeds.add(m.id)); openItems.has = () => true; for (const id of ['fSet', 'fMeds', 'shareCard', 'fSave']) $(id).open = true; render();
        window.popUp = () => null; const st = document.createElement('style'); st.textContent = '.dock > #fSet{position:static!important;} .popIn{max-height:none!important;}'; document.head.append(st);   // bulle posée dans la page, pour ne rien couvrir
      } catch {} });
    });
    c.on('console', m => { if (m.text().startsWith('SAY|')) m.page().emit('dialog', { message: () => m.text().slice(4), accept() {}, dismiss() {} }); });
    return c;
  };
  return b;
} } };
