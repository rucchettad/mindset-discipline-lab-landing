/*
 * Mindset & Discipline Lab — pagina Accedi (accedi.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Usa la porta del Lab /api/lab/login (28/11/2026): entrare nel Lab NON fa partire prove e NON tocca
 * il «dispositivo» delle app (chi ha Poker Range aperto sul PC resta dentro).
 * Messaggi approvati da Danilo il 28/11 (21:22).
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el, msg = L.msg, attesa = L.attesa;
  const q = new URLSearchParams(location.search);

  // Già dentro il Lab: si va al proprio account
  if (L.leggi()) { location.replace('account.html'); return; }

  if (q.has('creato')) msg('accInfo', "Account creato: accedi con l'email e la password che hai scelto.", true);
  if (q.has('password')) msg('accInfo', 'Password aggiornata: accedi con la nuova password.', true);
  if (q.has('scaduto')) msg('accInfo', 'Per continuare, accedi di nuovo.', true);

  document.querySelectorAll('[data-mostra]').forEach((b) => b.addEventListener('click', () => {
    const c = el(b.dataset.mostra);
    const nascosta = c.type === 'password';
    c.type = nascosta ? 'text' : 'password';
    b.textContent = nascosta ? 'Nascondi' : 'Mostra';
  }));
  // L'email già scritta passa alla pagina «Password dimenticata»
  el('linkPassword').addEventListener('click', (e) => {
    const email = L.pulisciEmail(el('loginEmail').value);
    if (email) { e.preventDefault(); location.href = 'password-dimenticata.html?email=' + encodeURIComponent(email); }
  });

  function mostraErrore(html) {
    const e = el('loginError');
    e.innerHTML = html;
    e.classList.remove('ok');
    e.style.display = 'block';
  }

  let inCorso = false;
  el('vAccesso').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (inCorso) return;
    const email = L.pulisciEmail(el('loginEmail').value);
    const password = el('loginPassword').value;
    msg('loginError', ''); msg('accInfo', '');
    if (!email || !password) { msg('loginError', 'Scrivi email e password.'); return; }
    inCorso = true;
    attesa('loginLoading', true);
    el('loginBtn').disabled = true;
    try {
      const d = await L.api('/api/lab/login', { email, password });
      L.salva({ access: d.access_token, refresh: d.refresh_token, email: (d.user && d.user.email) || email, nome: '' });
      location.replace('account.html');
      return;
    } catch (e) {
      el('loginPassword').value = '';
      const m = e.message || '';
      if (e.rete) msg('loginError', L.MSG_RETE);
      else if (e.status === 401) mostraErrore('Email o password errati. Riprova oppure usa «Hai dimenticato la password?».');
      else if (e.status === 429) msg('loginError', 'Troppi tentativi. Riprova tra qualche minuto.');
      else if (m === 'REGISTRAZIONE_INCOMPLETA') mostraErrore('La registrazione non è stata completata. <a href="registrati.html">Completala da qui</a>');
      else if (m === 'ACCOUNT_BLOCKED') mostraErrore(`Questo account non è attivo. Per informazioni scrivi ad <a href="mailto:${L.ASSISTENZA}">${L.ASSISTENZA}</a>.`);
      else msg('loginError', 'Accesso non riuscito per un problema temporaneo. Riprova tra qualche minuto.');
    } finally {
      inCorso = false;
      attesa('loginLoading', false);
      el('loginBtn').disabled = false;
    }
  });

  // ===== CONTINUA CON GOOGLE (passo 5, 28/11/2026) =====
  // Dall'accesso non si crea l'account: senza account → «Registrati». Account Google senza numero (registrazione
  // lasciata a metà) → messaggio approvato «La registrazione non è stata completata. Completala da qui».
  window.LabGoogle.avvia({
    modo: 'login', bottone: 'googleLoginBtn', box: 'googleLoginGis', sep: 'loginSep',
    nascondi: ['#vAccesso > .campo', '#vAccesso > .campo-pw', '#vAccesso > p.dx', '#loginBtn'],
    errore: (t) => { msg('accInfo', ''); msg('loginError', t); },
    erroreHtml: (h) => { msg('accInfo', ''); mostraErrore(h); },
    telefono: () => {
      window.LabGoogle.dimentica();
      window.LabGoogle.azzera();
      mostraErrore('La registrazione non è stata completata. <a href="registrati.html">Completala da qui</a>');
    },
  });
})();
