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

  // ===== APP DI PARTENZA (30/11/2026, decisioni approvate da Danilo) =====
  // registrati.html?app=poker-range | ?app=mental (solo l'elenco chiuso di lab-account.js; altro = pagina di sempre):
  //  - riga sopra «Crea account»; - «Hai già un account? Accedi» porta all'accesso di quell'app;
  //  - dopo la registrazione «Il mio account» mostra il pulsante «Vai a …» (lab_app_partenza).
  const codiceApp = new URLSearchParams(location.search).get('app');
  const partenza = L.appPartenza(codiceApp);
  if (partenza) {
    // Nome dell'app in grassetto (la riga comincia sempre con il nome: «Poker Range …» / «Il Mental Game Check …»)
    const nomeApp = partenza.riga.split(' fa parte di ')[0];
    const grassetto = document.createElement('b');
    grassetto.textContent = nomeApp;
    el('regApp').replaceChildren(grassetto, document.createTextNode(partenza.riga.slice(nomeApp.length)));
    el('regApp').hidden = false;
    el('regAccedi').href = partenza.accesso;
  }
  function ricordaPartenza(google) {
    if (!partenza) return;
    try { localStorage.setItem(L.CHIAVE_PARTENZA, JSON.stringify({ app: codiceApp, google: !!google })); } catch (e) { /* niente */ }
  }
  // Campo Email evidenziato (email non accettata): l'evidenza sparisce appena si corregge
  el('regEmail').addEventListener('input', () => el('regEmail').classList.remove('evidenzia'));
  el('regPhone').addEventListener('input', () => el('regPhone').classList.remove('evidenzia'));

  function vista(id) {
    ['vReg', 'vOtp', 'vGTel'].forEach((v) => { el(v).hidden = v !== id; });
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

  let inAttesa = null;
  let google = null;     // { session, nome, phone } dopo «Continua con Google», fino alla verifica del numero   // { phone, email, password, nome } solo in memoria fino all'accesso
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
      const r = await L.api('/api/send-otp-registration', { ...d, origine: 'lab' });   // origine: testi del Lab
      inAttesa = { phone: d.phone_number, email: d.email, password: d.password, nome: d.nome_cognome };
      codice.svuota();
      msg('otpError', '');
      el('otpBtn').disabled = false;
      vista('vOtp');
      mostraRigaEmail(d.email);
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
    msg('otpError', ''); msg('regError', ''); msg('gTelError', ''); msg('otpEmailError', '');
    el('otpEmailModifica').hidden = true;
    if (google) { vista('vGTel'); el('gTelPhone').focus(); return; }
    vista('vReg');
    el('regPhone').focus();
  }
  el('otpCambia').addEventListener('click', tornaAlModulo);

  // ===== EMAIL NELLA SCHERMATA DEL CODICE (06/12/2026, strada B approvata da Danilo) =====
  // «Entrerai nelle app con … · Correggi»: l'email si corregge qui, senza un nuovo SMS (il codice resta valido).
  // Solo per la registrazione con email e password (con Google l'email è quella di Google).
  function mostraRigaEmail(email) {
    el('otpEmailMostra').textContent = email || '';
    el('otpEmailRiga').hidden = !email;
    el('otpEmailModifica').hidden = true;
    msg('otpEmailError', '');
  }
  function chiudiModificaEmail() {
    el('otpEmailModifica').hidden = true;
    el('otpEmailRiga').hidden = false;
  }
  el('otpEmailCorreggi').addEventListener('click', () => {
    if (!inAttesa) return;
    msg('otpEmailError', '');
    el('otpEmailNuova').value = inAttesa.email;
    el('otpEmailRiga').hidden = true;
    el('otpEmailModifica').hidden = false;
    el('otpEmailNuova').focus();
  });
  el('otpEmailAnnulla').addEventListener('click', () => { msg('otpEmailError', ''); chiudiModificaEmail(); });
  el('otpEmailNuova').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); salvaEmail(); } });
  el('otpEmailSalva').addEventListener('click', salvaEmail);
  let salvandoEmail = false;
  async function salvaEmail() {
    if (!inAttesa || salvandoEmail) return;
    const nuova = L.pulisciEmail(el('otpEmailNuova').value);
    msg('otpEmailError', '');
    if (!L.REGEX_EMAIL.test(nuova)) { msg('otpEmailError', "Controlla l'email: deve essere nella forma nome@esempio.it."); return; }
    if (nuova === inAttesa.email) { chiudiModificaEmail(); return; }
    salvandoEmail = true;
    el('otpEmailSalva').disabled = true;
    try {
      const r = await L.api('/api/correggi-email-registrazione', { phone_number: inAttesa.phone, email_attuale: inAttesa.email, email_nuova: nuova, origine: 'lab' });
      inAttesa.email = (r && r.email) || nuova;
      el('regEmail').value = inAttesa.email;   // «Invia di nuovo» rimanda il modulo: deve avere l'email nuova
      aiuto.aggiornaEmail(inAttesa.email);
      mostraRigaEmail(inAttesa.email);
      msg('otpEmailError', '✓ Email corretta.', true);
    } catch (err) {
      msg('otpEmailError', err.rete ? L.MSG_RETE : (err.message || 'Correzione non riuscita. Riprova tra qualche minuto.'));
    } finally {
      salvandoEmail = false;
      el('otpEmailSalva').disabled = false;
    }
  }

  const aiuto = L.creaAiutoCodice('otp', {
    erroreId: 'otpError',
    reinvia: (phone) => google
      ? L.api('/api/google-send-otp', { access_token: google.session.access_token, phone_number: phone, origine: 'lab' })
      : L.api('/api/send-otp-registration', { ...dati(), origine: 'lab' }),   // il modulo è ancora compilato
    inviaEmail: (phone) => L.api('/api/send-otp-email', google ? { phone_number: phone, access_token: google.session.access_token, origine: 'lab' } : { phone_number: phone, origine: 'lab' }),   // mittente del Lab
    modificaNumero: tornaAlModulo,
  });

  el('vOtp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = codice.valore();
    if (!/^\d{6}$/.test(c)) { msg('otpError', 'Inserisci il codice di 6 cifre che hai ricevuto.'); return; }
    if (google) { await confermaGoogle(c); return; }
    if (!inAttesa) { tornaAlModulo(); return; }
    msg('otpError', '');
    attesa('otpLoading', true);
    el('otpBtn').disabled = true;
    try {
      // origine 'lab': account senza prove (la prova parte al primo accesso a ogni app)
      await L.api('/api/verify-otp-registration', { phone_number: inAttesa.phone, otp_code: c, email: inAttesa.email, origine: 'lab' });
    } catch (err) {
      attesa('otpLoading', false);
      el('otpBtn').disabled = false;
      // 30/11: email non accettata (campo 'email') o numero già collegato a un account (campo 'numero')
      // → di nuovo il modulo, con il messaggio e il campo evidenziato («Accedi» è qui sotto)
      if (err.campo === 'email' || err.campo === 'numero') {
        aiuto.ferma();
        inAttesa = null;
        vista('vReg');
        msg('regError', err.message);
        const campo = el(err.campo === 'email' ? 'regEmail' : 'regPhone');
        campo.classList.add('evidenzia');
        campo.focus();
        return;
      }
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
      ricordaPartenza(false);
      location.replace('account.html');
    } catch (err) {
      // L'account esiste già: in caso di problema si accede dalla pagina Accedi
      location.replace('accedi.html?creato=1');
    }
  });

  // ===== CONTINUA CON GOOGLE (passo 5, 28/11/2026) =====
  // Chi si registra con Google: Google → (se manca) numero di cellulare → codice (schermata 2) → Il mio account.
  // origine 'lab' alla verifica: account senza prove (la prova parte al primo accesso a ogni app).
  window.LabGoogle.avvia({
    modo: 'registrazione', bottone: 'googleRegBtn', box: 'googleRegGis', sep: 'regSep',
    nascondi: ['#vReg > .campo', '#vReg > .campo-pw', '#vReg > p.nota', '#vReg > .chk', '#regBtn'],
    errore: (t) => msg('regError', t),
    erroreHtml: (h) => { const e = el('regError'); e.innerHTML = h; e.classList.remove('ok'); e.style.display = 'block'; },
    telefono: (session, nuovo, nome) => {
      google = { session, nome, phone: null };
      el('gTelTitolo').textContent = nuovo ? 'Completa la registrazione' : 'Verifica il tuo numero';
      el('gTelTesto').textContent = nuovo
        ? 'Ultimo passo: il tuo numero di cellulare. Ti mandiamo un codice di 6 cifre via SMS.'
        : 'Per continuare serve, una sola volta, la verifica del tuo numero di cellulare. Ti mandiamo un codice di 6 cifre via SMS.';
      el('gTelPhone').value = '';
      msg('gTelError', '');
      vista('vGTel');
      el('gTelPhone').focus();
    },
  });

  el('vGTel').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!google) { vista('vReg'); return; }
    const phone = L.normalizzaTelefono(el('gTelPhone').value);
    if (!phone) { msg('gTelError', 'Inserisci il tuo numero di cellulare.'); return; }
    msg('gTelError', '');
    attesa('gTelLoading', true);
    el('gTelBtn').disabled = true;
    try {
      const r = await L.api('/api/google-send-otp', { access_token: google.session.access_token, phone_number: phone, origine: 'lab' });
      google.phone = phone;
      codice.svuota();
      msg('otpError', '');
      el('otpBtn').disabled = false;
      vista('vOtp');
      mostraRigaEmail('');   // con Google l'email non si corregge qui
      aiuto.avvia(phone, (google.session.user && google.session.user.email) || '', r.sms_inviato);
      codice.fuoco();
    } catch (err) {
      msg('gTelError', err.rete ? L.MSG_RETE : (err.message || 'Invio del codice non riuscito. Riprova tra qualche minuto.'));
    } finally {
      attesa('gTelLoading', false);
      el('gTelBtn').disabled = false;
    }
  });
  el('gTelAnnulla').addEventListener('click', () => {
    aiuto.ferma();
    google = null;
    window.LabGoogle.dimentica();
    window.LabGoogle.azzera();
    msg('regError', '');
    vista('vReg');
  });

  async function confermaGoogle(c) {
    if (!google.phone) { vista('vGTel'); return; }
    msg('otpError', '');
    attesa('otpLoading', true);
    el('otpBtn').disabled = true;
    try {
      await L.api('/api/google-verify-otp', { access_token: google.session.access_token, phone_number: google.phone, otp_code: c, origine: 'lab' });
    } catch (err) {
      attesa('otpLoading', false);
      el('otpBtn').disabled = false;
      msg('otpError', err.rete ? L.MSG_RETE : (err.message || 'Verifica del codice non riuscita. Riprova.'));
      return;
    }
    aiuto.ferma();
    const { session, nome } = google;
    google = null;
    try {
      const d = await L.api('/api/lab/login-google', { access_token: session.access_token, refresh_token: session.refresh_token, modo: 'registrazione' });
      window.LabGoogle.dimentica();
      ricordaPartenza(true);
      window.LabGoogle.entra(d, nome, true);
    } catch (err) {
      window.LabGoogle.dimentica();
      location.replace('accedi.html?creato=1');
    }
  }
})();
