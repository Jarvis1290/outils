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
    });
    c.on('console', m => { if (m.text().startsWith('SAY|')) m.page().emit('dialog', { message: () => m.text().slice(4), accept() {}, dismiss() {} }); });
    return c;
  };
  return b;
} } };
