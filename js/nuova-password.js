/*
 * Mindset & Discipline Lab — pagina Nuova password (nuova-password.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 * Si arriva dal link nell'email: …nuova-password.html#access_token=…&refresh_token=…&type=recovery
 * «Salva e accedi» (28/11/2026): dopo il salvataggio si entra subito in «Il mio account»
 * con l'accesso del link (il server non lo chiude cambiando la password).
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el, msg = L.msg, attesa = L.attesa;

  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const token = h.get('type') === 'recovery' ? h.get('access_token') : null;
  const refresh = token ? h.get('refresh_token') : null;
  // Il link non deve restare nella barra degli indirizzi (né nella cronologia)
  if (location.hash) history.replaceState(null, '', location.pathname);
  // Link scaduto, già usato o pagina aperta senza link: si chiede un link nuovo
  if (!token) { location.replace('password-dimenticata.html?scaduto=1'); return; }

  document.querySelectorAll('[data-mostra]').forEach((b) => b.addEventListener('click', () => {
    const c = el(b.dataset.mostra);
    const nascosta = c.type === 'password';
    c.type = nascosta ? 'text' : 'password';
    b.textContent = nascosta ? 'Nascondi' : 'Mostra';
  }));

  el('vNuova').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pwd = el('npPassword').value;
    msg('npError', '');
    if (pwd.length < 6) { msg('npError', 'La password deve essere di almeno 6 caratteri.'); return; }
    attesa('npLoading', true);
    el('npBtn').disabled = true;
    try {
      await L.api('/api/nuova-password', { token, password: pwd });
    } catch (err) {
      attesa('npLoading', false);
      el('npBtn').disabled = false;
      if (err.status === 401) { location.replace('password-dimenticata.html?scaduto=1'); return; }
      msg('npError', err.rete ? L.MSG_RETE : (err.message || 'Non siamo riusciti a salvare la password. Riprova.'));
      return;
    }
    el('npPassword').value = '';
    if (refresh) {
      L.salva({ access: token, refresh, email: '', nome: '' });
      location.replace('account.html');
    } else {
      location.replace('accedi.html?password=1');
    }
  });
})();
