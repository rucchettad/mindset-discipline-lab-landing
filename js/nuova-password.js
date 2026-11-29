/*
 * Mindset & Discipline Lab — pagina Nuova password (nuova-password.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 * Si arriva dal link nell'email, in due forme:
 *  - modello di Supabase del progetto VERO (29/11/2026, come Poker Range): …nuova-password.html?token_hash=…&type=recovery
 *    → il codice del link si scambia qui con Supabase (verifyOtp) e diventa l'accesso;
 *  - modello standard (progetto di prova): …nuova-password.html#access_token=…&refresh_token=…&type=recovery
 * «Salva e accedi» (28/11/2026): dopo il salvataggio si entra subito in «Il mio account»
 * con l'accesso del link (il server non lo chiude cambiando la password).
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el, msg = L.msg, attesa = L.attesa;
  // Valori pubblici, gli stessi di js/lab-google.js
  const SUPABASE_URL = L.IN_LOCALE ? 'https://xrktqskfzpwhfqkbwkvp.supabase.co' : 'https://abnsmqheydlpoffxjhsx.supabase.co';
  const SUPABASE_KEY = L.IN_LOCALE ? 'sb_publishable_vGNcYI036RPsvO44kvFhzQ_TZExGTr4' : 'sb_publishable_38AgBvFnAwV3wO0jzSYCaw_BuOaf3z6';

  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const q = new URLSearchParams(location.search);
  let token = h.get('type') === 'recovery' ? h.get('access_token') : null;
  let refresh = token ? h.get('refresh_token') : null;
  const tokenHash = q.get('type') === 'recovery' ? q.get('token_hash') : null;
  // Il link non deve restare nella barra degli indirizzi (né nella cronologia)
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);
  const scaduto = () => location.replace('password-dimenticata.html?scaduto=1');
  // Link scaduto, già usato o pagina aperta senza link: si chiede un link nuovo
  if (!token && !tokenHash) { scaduto(); return; }

  let pronto = Promise.resolve();
  if (!token) {
    el('npBtn').disabled = true;
    pronto = (async () => {
      try {
        if (!(window.supabase && window.supabase.createClient)) {
          await new Promise((ok, ko) => {
            const s = document.createElement('script');
            s.src = 'js/vendor/supabase.js?v=2.119.2'; s.onload = ok; s.onerror = ko;
            document.head.appendChild(s);
          });
        }
        const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
        const { data, error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
        if (error || !data || !data.session) { scaduto(); return; }
        token = data.session.access_token;
        refresh = data.session.refresh_token;
        el('npBtn').disabled = false;
      } catch (e) {
        msg('npError', L.MSG_RETE);
      }
    })();
  }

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
    await pronto;
    if (!token) return;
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
