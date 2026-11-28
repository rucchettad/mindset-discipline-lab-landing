/*
 * Mindset & Discipline Lab — pagina Password dimenticata (password-dimenticata.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 * Il server riceve origine 'lab': il link nell'email riporta a nuova-password.html del Lab (28/11/2026).
 * La risposta è sempre la stessa, che l'email esista o no: nessuno può usare la pagina per sapere chi è iscritto.
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el, msg = L.msg, attesa = L.attesa;
  const q = new URLSearchParams(location.search);
  if (q.get('email')) el('pwEmail').value = q.get('email');
  if (q.has('scaduto')) msg('chiediInfo', 'Il link non è più valido o è già stato usato. Chiedine uno nuovo qui sotto.', true);

  el('vChiedi').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = L.pulisciEmail(el('pwEmail').value);
    msg('pwError', ''); msg('chiediInfo', '');
    if (!email) { msg('pwError', 'Scrivi la tua email.'); return; }
    if (!L.REGEX_EMAIL.test(email)) { msg('pwError', "Controlla l'email: deve essere nella forma nome@esempio.it."); return; }
    attesa('pwLoading', true);
    el('pwBtn').disabled = true;
    try {
      await L.api('/api/reset-password', { email, origine: 'lab' });
      el('vChiedi').hidden = true;
      el('vInviato').hidden = false;
    } catch (err) {
      msg('pwError', err.rete ? L.MSG_RETE : (err.message || 'Non siamo riusciti a inviare il link. Riprova tra qualche minuto.'));
    } finally {
      attesa('pwLoading', false);
      el('pwBtn').disabled = false;
    }
  });
})();
