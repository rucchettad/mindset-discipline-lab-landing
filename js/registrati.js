/*
 * Mindset & Discipline Lab — pagina Registrati (registrati.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Ripreso dal Mental (js/auth.js), con le decisioni del 28/11/2026:
 *  - la registrazione si fa SOLO qui (account unico per tutte le app); il server la riceve con origine 'lab':
 *    l'account nasce SENZA prove, la prova di ogni app parte al primo accesso a quell'app;
 *  - dopo il codice corretto si entra subito in «Il mio account» (con l'avviso «Account creato»).
 * I controlli veri sono nel server: qui solo quelli che evitano un viaggio inutile.
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el, msg = L.msg, attesa = L.attesa;

  // Chi ha già fatto l'accesso al Lab non deve registrarsi di nuovo
  if (L.leggi()) { location.replace('account.html'); return; }

  function vista(id) {
    ['vReg', 'vOtp'].forEach((v) => { el(v).hidden = v !== id; });
    window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('[data-mostra]').forEach((b) => b.addEventListener('click', () => {
    const c = el(b.dataset.mostra);
    const nascosta = c.type === 'password';
    c.type = nascosta ? 'text' : 'password';
    b.textContent = nascosta ? 'Nascondi' : 'Mostra';
  }));

  function dati() {
    return {
      nome_cognome: el('regNome').value.trim(),
      email: L.pulisciEmail(el('regEmail').value),
      password: el('regPassword').value,
      phone_number: L.normalizzaTelefono(el('regPhone').value),
    };
  }

  let inAttesa = null;   // { phone, email, password, nome } solo in memoria fino all'accesso
  const codice = L.caselleCodice('otpCodice');

  el('vReg').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = dati();
    msg('regError', '');
    if (!d.nome_cognome || !d.email || !d.password || !d.phone_number) { msg('regError', 'Compila tutti i campi.'); return; }
    if (d.nome_cognome.includes('@') && !d.email.includes('@')) { msg('regError', 'Sembra che nome ed email siano invertiti: controllali e riprova.'); return; }
    if (d.nome_cognome.includes('@')) { msg('regError', "Nel campo Nome scrivi nome e cognome, non l'email."); return; }
    if (!L.REGEX_EMAIL.test(d.email)) { msg('regError', "Controlla l'email: deve essere nella forma nome@esempio.it."); return; }
    if (d.password.length < 6) { msg('regError', 'La password deve essere di almeno 6 caratteri.'); return; }
    if (!el('regChk').checked) { msg('regError', 'Dichiara di essere maggiorenne e di accettare i Termini di servizio e la Privacy.'); return; }
    attesa('regLoading', true);
    el('regBtn').disabled = true;
    try {
      const r = await L.api('/api/send-otp-registration', d);
      inAttesa = { phone: d.phone_number, email: d.email, password: d.password, nome: d.nome_cognome };
      codice.svuota();
      msg('otpError', '');
      el('otpBtn').disabled = false;
      vista('vOtp');
      aiuto.avvia(d.phone_number, d.email, r.sms_inviato);
      codice.fuoco();
    } catch (err) {
      msg('regError', err.rete ? L.MSG_RETE : (err.message || 'Registrazione non riuscita. Riprova tra qualche minuto.'));
    } finally {
      attesa('regLoading', false);
      el('regBtn').disabled = false;
    }
  });

  function tornaAlModulo() {
    aiuto.ferma();
    msg('otpError', ''); msg('regError', '');
    vista('vReg');
    el('regPhone').focus();
  }
  el('otpCambia').addEventListener('click', tornaAlModulo);

  const aiuto = L.creaAiutoCodice('otp', {
    erroreId: 'otpError',
    reinvia: () => L.api('/api/send-otp-registration', dati()),   // il modulo è ancora compilato
    inviaEmail: (phone) => L.api('/api/send-otp-email', { phone_number: phone }),
    modificaNumero: tornaAlModulo,
  });

  el('vOtp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = codice.valore();
    if (!/^\d{6}$/.test(c)) { msg('otpError', 'Inserisci il codice di 6 cifre che hai ricevuto.'); return; }
    if (!inAttesa) { tornaAlModulo(); return; }
    msg('otpError', '');
    attesa('otpLoading', true);
    el('otpBtn').disabled = true;
    try {
      // origine 'lab': account senza prove (la prova parte al primo accesso a ogni app)
      await L.api('/api/verify-otp-registration', { phone_number: inAttesa.phone, otp_code: c, origine: 'lab' });
    } catch (err) {
      attesa('otpLoading', false);
      el('otpBtn').disabled = false;
      msg('otpError', err.rete ? L.MSG_RETE : (err.message || 'Verifica del codice non riuscita. Riprova.'));
      return;
    }
    aiuto.ferma();
    // Si entra subito nel Lab con l'email e la password appena scritte (poi si dimenticano)
    const { email, password, nome } = inAttesa;
    inAttesa = null;
    el('regPassword').value = '';
    try {
      const d = await L.api('/api/lab/login', { email, password });
      L.salva({ access: d.access_token, refresh: d.refresh_token, email: (d.user && d.user.email) || email, nome });
      try { localStorage.setItem(L.CHIAVE_NUOVO, email); } catch (e2) { /* niente */ }
      location.replace('account.html');
    } catch (err) {
      // L'account esiste già: in caso di problema si accede dalla pagina Accedi
      location.replace('accedi.html?creato=1');
    }
  });
})();
