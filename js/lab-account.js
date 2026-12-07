/*
 * Mindset & Discipline Lab — account unico: parte comune a tutte le pagine del sito
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Cosa fa (deciso con Danilo il 28/11/2026):
 *  - in alto a destra, su TUTTE le pagine: «Accedi» e «Registrati» (senza tendina) per chi non è entrato;
 *    l'omino con il nome per chi è entrato, che apre «Il mio account»;
 *  - l'accesso al Lab resta salvato in questo browser (chiave lab_accesso). Non è l'accesso alle app:
 *    Poker Range e Mental Game Check hanno il loro (stesse credenziali, account unico);
 *  - richieste al server del Lab (api.mindsetdisciplinelab.com = backend di Poker Range, porte /api/lab/...).
 *    Sul PC (localhost) le pagine parlano con STAGING, così le prove non toccano production.
 * Parti riprese dal Mental (js/auth.js e js/sessione.js, testi già approvati): pulizia di email e numero,
 * riquadro «Non ti arriva il codice?».
 */
(function () {
  'use strict';

  const IN_LOCALE = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API_URL = IN_LOCALE
    ? 'https://poker-range-api-staging-staging.up.railway.app'
    : 'https://api.mindsetdisciplinelab.com';
  // Assistenza del Lab (29/11/2026): inoltro Namecheap verso la Gmail di Danilo, etichetta in Gmail
  const ASSISTENZA = 'assistenza@mindsetdisciplinelab.com';
  const SMS_MITTENTE = 'MDLab';   // mittente degli SMS del server (routes/auth.js)
  const CHIAVE = 'lab_accesso';        // { access, refresh, email, nome }
  const CHIAVE_NUOVO = 'lab_account_creato';   // avviso «Account creato» in Il mio account (una volta)

  const el = (id) => document.getElementById(id);

  // ---------- Accesso salvato ----------
  function leggi() {
    try { const a = JSON.parse(localStorage.getItem(CHIAVE) || 'null'); return a && a.access ? a : null; } catch (e) { return null; }
  }
  function salva(dati) { try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch (e) { /* niente */ } }
  function aggiorna(campi) { const a = leggi(); if (a) salva({ ...a, ...campi }); }
  function cancella() { try { localStorage.removeItem(CHIAVE); } catch (e) { /* niente */ } }

  // ---------- Richieste al server ----------
  async function postJson(endpoint, corpo) {
    let res, json;
    try {
      res = await fetch(API_URL + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) });
    } catch (e) { const err = new Error('Errore di rete'); err.rete = true; throw err; }
    try { json = await res.json(); } catch (e) { json = null; }
    return { res, json };
  }
  // Senza accesso (registrazione, codici, password): se il server risponde con un errore, lo lancia
  async function api(endpoint, corpo) {
    const r = await postJson(endpoint, corpo);
    if (!r.res.ok) {
      const err = new Error((r.json && r.json.error) || 'Errore server');
      err.status = r.res.status;
      if (r.json && r.json.nuovo !== undefined) err.nuovo = !!r.json.nuovo;
      if (r.json && r.json.campo) err.campo = r.json.campo;   // 30/11: campo da correggere (es. 'email')
      throw err;
    }
    return r.json || {};
  }

  // ---------- App di partenza: chi si registra arrivando da un'app (30/11/2026, testi approvati da Danilo) ----------
  // registrati.html?app=poker-range | ?app=mental. Solo questo elenco: qualunque altro valore viene ignorato
  // (nessuno può usare il link per mandare l'utente su un sito estraneo).
  const APP_PARTENZA = {
    'poker-range': {
      riga: 'Poker Range fa parte di Mindset & Discipline Lab: ti registri una volta sola ed entri in tutte le sue app.',
      // 30/11: sul PC (localhost) l'anteprima di Poker Range (python -m http.server 5500 nella cartella del viewer)
      accesso: IN_LOCALE ? 'http://localhost:5500/' : 'https://pokerrange.online/',
      inApp: 'In Poker Range',
      vai: 'Vai a Poker Range',
      server: 'poker_range',
    },
    'mental': {
      riga: 'Il Mental Game Check fa parte di Mindset & Discipline Lab: ti registri una volta sola ed entri in tutte le sue app.',
      // 30/11: sul PC (localhost) l'anteprima del Mental (AVVIA-MENTAL.bat: pagina 8090, server 3100 sul database di prova)
      accesso: IN_LOCALE ? 'http://localhost:8090/accesso.html' : 'https://mentalgamecheck.com/accesso.html',
      inApp: 'Nel Mental Game Check',
      vai: 'Vai al Mental Game Check',
      server: 'mental',
    },
  };
  const CHIAVE_PARTENZA = 'lab_app_partenza';   // { app, google } fino all'avviso «Account creato»
  function appPartenza(codice) { return Object.prototype.hasOwnProperty.call(APP_PARTENZA, codice) ? APP_PARTENZA[codice] : null; }

  // ---------- Passaggio a un clic dal Lab alle app (07/12/2026, strada A approvata da Danilo) ----------
  // «Apri» chiede al server un codice usa e getta (60 secondi, una volta sola) e apre l'app con il codice
  // dopo il # (non arriva ai server). L'app lo scambia con un accesso suo (/api/lab/usa-passaggio).
  // Se qualcosa va storto si apre l'app come prima, sulla sua schermata di accesso: non si blocca mai.
  const PASSAGGIO_ATTESA_MS = 8000;
  function appDaServer(codiceServer) {
    for (const k of Object.keys(APP_PARTENZA)) if (APP_PARTENZA[k].server === codiceServer) return APP_PARTENZA[k];
    return null;
  }
  function passaggioPossibile(codiceServer) { return !!appDaServer(codiceServer); }
  async function indirizzoConPassaggio(codiceServer) {
    const d = appDaServer(codiceServer);
    if (!d) return null;
    try {
      const tempo = new Promise((_, rifiuta) => setTimeout(() => rifiuta(new Error('tempo')), PASSAGGIO_ATTESA_MS));
      const r = await Promise.race([conAccesso('/api/lab/passaggio', { app: codiceServer }), tempo]);
      if (r && /^[0-9a-f]{64}$/.test(r.codice || '')) return d.accesso + '#passaggio=' + r.codice;
    } catch (e) { /* si apre l'app senza passaggio */ }
    // Passaggio non riuscito: l'app mostra sotto l'accesso come entrare (testo approvato il 07/12)
    return d.accesso + '#dal-lab';
  }
  // pulsante: il link «Apri» o «Vai a …»; nuovaScheda: come prima (Apri → nuova scheda, Vai a → stessa)
  function apriConPassaggio(codiceServer, pulsante, { nuovaScheda = false, riserva = '' } = {}) {
    if (pulsante.dataset.inCorso === '1') return;
    pulsante.dataset.inCorso = '1';
    const testo = pulsante.textContent;
    pulsante.textContent = 'Apertura…';
    // La scheda nuova si apre SUBITO (al clic), altrimenti il browser la blocca come popup
    let finestra = null;
    if (nuovaScheda) { try { finestra = window.open('', '_blank'); } catch (e) { finestra = null; } }
    indirizzoConPassaggio(codiceServer).then((url) => {
      const dove = url || riserva || pulsante.href;
      if (finestra) { try { finestra.opener = null; } catch (e) { /* niente */ } finestra.location.href = dove; }
      else location.href = dove;
    }).finally(() => {
      pulsante.textContent = testo;
      pulsante.dataset.inCorso = '';
    });
  }
  class AccessoScaduto extends Error { constructor() { super(''); this.name = 'AccessoScaduto'; } }
  async function rinnova() {
    const a = leggi();
    if (!a || !a.refresh) return false;
    try {
      const r = await postJson('/api/lab/refresh', { refresh_token: a.refresh });
      if (!r.res.ok || !r.json || !r.json.access_token) return false;
      salva({ ...a, access: r.json.access_token, refresh: r.json.refresh_token || a.refresh });
      return true;
    } catch (e) { return false; }
  }
  // Con l'accesso: aggiunge il token; se il server lo rifiuta, un rinnovo e la stessa richiesta
  async function conAccesso(endpoint, corpo, giaRiprovato) {
    const a = leggi();
    if (!a) throw new AccessoScaduto();
    const r = await postJson(endpoint, { ...corpo, access_token: a.access });
    if (r.res.status === 401) {
      if (!giaRiprovato && await rinnova()) return conAccesso(endpoint, corpo, true);
      cancella();
      throw new AccessoScaduto();
    }
    if (!r.res.ok) {
      const err = new Error((r.json && r.json.error) || 'Errore server');
      err.status = r.res.status;
      throw err;
    }
    return r.json || {};
  }

  // ---------- Pulizia dei dati (stessi controlli del server, come nel Mental) ----------
  function normalizzaTelefono(valore) {
    let n = String(valore || '').replace(/[\s.\-()\/]/g, '');
    if (n.startsWith('0039')) n = '+39' + n.slice(4);
    else if (/^39\d{9,10}$/.test(n)) n = '+' + n;
    else if (/^3\d{8,9}$/.test(n)) n = '+39' + n;
    return n;
  }
  function pulisciEmail(valore) { return String(valore || '').replace(/[\s​-‍⁠﻿]/g, '').toLowerCase(); }
  const REGEX_EMAIL = /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/;
  const MSG_RETE = 'Connessione non riuscita. Controlla la connessione a internet e riprova.';

  // ---------- Messaggi sotto i pulsanti ----------
  function msg(id, testo, ok = false) {
    const e = el(id);
    if (!e) return;
    e.textContent = testo || '';
    e.classList.toggle('ok', !!ok);
    e.style.display = testo ? 'block' : 'none';
  }
  function attesa(id, visibile) { const e = el(id); if (e) e.style.display = visibile ? 'block' : 'none'; }
  const escHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  function primoNome(nome) { return String(nome || '').trim().split(/\s+/)[0] || ''; }

  // ---------- Codice di 6 cifre in 6 caselle (incolla, cancella, frecce) ----------
  function caselleCodice(contenitoreId) {
    const box = el(contenitoreId);
    if (!box) return { valore: () => '', svuota() {}, fuoco() {} };
    const caselle = Array.from(box.querySelectorAll('input'));
    caselle.forEach((c, i) => {
      c.addEventListener('input', () => {
        const cifre = c.value.replace(/\D/g, '');
        if (cifre.length > 1) {   // incollato o completamento automatico dell'SMS
          cifre.slice(0, caselle.length - i).split('').forEach((d, k) => { caselle[i + k].value = d; });
          caselle[Math.min(i + cifre.length, caselle.length) - 1].focus();
          return;
        }
        c.value = cifre;
        if (cifre && caselle[i + 1]) caselle[i + 1].focus();
      });
      c.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !c.value && caselle[i - 1]) { caselle[i - 1].focus(); caselle[i - 1].value = ''; e.preventDefault(); }
        if (e.key === 'ArrowLeft' && caselle[i - 1]) caselle[i - 1].focus();
        if (e.key === 'ArrowRight' && caselle[i + 1]) caselle[i + 1].focus();
      });
    });
    return {
      valore: () => caselle.map((c) => c.value).join(''),
      svuota() { caselle.forEach((c) => { c.value = ''; }); },
      fuoco() { caselle[0].focus(); },
    };
  }

  // ---------- Riquadro «Non ti arriva il codice?» (dal Mental, testi già approvati) ----------
  const ATTESA_SMS_SEC = 60;     // «Invia di nuovo» (il server accetta un SMS ogni 60 s per numero)
  const ATTESA_EMAIL_SEC = 30;   // 04/12: dopo 30 s compare «Non ti arriva il codice?» con il codice via email (server: 25 s)
  function mascheraEmailLocale(email) {
    const [nome, dominio] = String(email || '').split('@');
    if (!nome || !dominio) return '';
    return nome.charAt(0) + '•••@' + dominio;
  }
  function ultimeCifre(phone) { const n = String(phone || '').replace(/\D/g, ''); return n.slice(-2); }

  // p = prefisso degli id nella pagina: <p>Info, <p>ReinviaBtn, <p>Aiuto, <p>EmailOk
  function creaAiutoCodice(p, { reinvia, inviaEmail, modificaNumero, erroreId }) {
    const stato = { timer: null, fine: 0, fineEmail: 0, phone: '', email: '', inviandoEmail: false };
    const conto = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const rimasti = () => Math.max(0, Math.ceil((stato.fine - Date.now()) / 1000));
    const rimastiEmail = () => Math.max(0, Math.ceil((stato.fineEmail - Date.now()) / 1000));

    function aggiornaEmailBtn(rest) {
      const e = el(p + 'EmailBtn');
      if (!e || stato.inviandoEmail) return;
      const mail = mascheraEmailLocale(stato.email);
      e.disabled = rest > 0;
      e.textContent = rest > 0 ? `Invia il codice a ${mail} (tra ${conto(rest)})` : `Invia il codice a ${mail}`;
    }
    function scriviInfo(smsInviato) {
      const info = el(p + 'Info');
      if (!info) return;
      info.innerHTML = smsInviato === false
        ? `Non siamo riusciti a mandarti l'SMS al numero che finisce con <b>${escHtml(ultimeCifre(stato.phone))}</b>: puoi ricevere il codice via email qui sotto.`
        : `Ti abbiamo mandato un SMS con un codice di 6 cifre al numero che finisce con <b>${escHtml(ultimeCifre(stato.phone))}</b>.`;
    }
    function scriviBox() {
      const box = el(p + 'Aiuto');
      if (!box) return;
      const mail = escHtml(mascheraEmailLocale(stato.email));
      box.innerHTML = `<h4>Non ti arriva il codice?</h4><ul>
        <li>Controlla che il numero sia corretto. <a href="#" data-modifica-numero>Cambia numero</a></li>
        <li>Alcuni operatori e telefoni filtrano gli SMS con mittente «${escHtml(SMS_MITTENTE)}». Su iPhone guarda anche in Messaggi → Filtri → Mittenti sconosciuti.</li>
        <li>Oppure ricevi il codice via email:
          <button type="button" class="aiuto-email-btn" id="${p}EmailBtn">Invia il codice a ${mail}</button>
          Arriva in pochi secondi; se non lo vedi, controlla anche Spam e Promozioni.</li>
        <li>Se non ti arriva nemmeno così, scrivi ad <a href="mailto:${ASSISTENZA}">${ASSISTENZA}</a>.</li>
      </ul>`;
      box.querySelectorAll('[data-modifica-numero]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); ferma(); modificaNumero(); }));
      el(p + 'EmailBtn')?.addEventListener('click', clicEmail);
      aggiornaEmailBtn(rimastiEmail());
    }
    function mostraBox() { const b = el(p + 'Aiuto'); if (b) b.style.display = 'block'; }
    function aggiornaPulsante() {
      const b = el(p + 'ReinviaBtn');
      if (!b) return;
      const rest = rimasti(), restEmail = rimastiEmail();
      aggiornaEmailBtn(restEmail);
      if (restEmail === 0) mostraBox();
      if (rest > 0) { b.disabled = true; b.textContent = `Invia di nuovo (tra ${conto(rest)})`; }
      else { b.disabled = false; b.textContent = 'Invia di nuovo'; }
      if (rest === 0 && restEmail === 0) { clearInterval(stato.timer); stato.timer = null; }
    }
    function avviaConto() {
      clearInterval(stato.timer);
      stato.fine = Date.now() + ATTESA_SMS_SEC * 1000;
      stato.fineEmail = Date.now() + ATTESA_EMAIL_SEC * 1000;
      aggiornaPulsante();
      stato.timer = setInterval(aggiornaPulsante, 1000);
    }
    function ferma() { clearInterval(stato.timer); stato.timer = null; }
    async function clicEmail() {
      const btn = el(p + 'EmailBtn');
      if (!btn || btn.disabled || rimastiEmail() > 0) return;
      stato.inviandoEmail = true;
      btn.disabled = true; btn.textContent = 'Invio in corso…';
      msg(erroreId, '');
      try {
        const r = await inviaEmail(stato.phone);
        const mail = escHtml((r && r.email_mascherata) || mascheraEmailLocale(stato.email));
        ferma();
        const ok = el(p + 'EmailOk');
        if (ok) {
          ok.innerHTML = `✓ Ti abbiamo mandato il codice via email a <b>${mail}</b>. Se non lo vedi, controlla anche Spam e Promozioni.`;
          ok.style.display = 'block';
        }
        [p + 'Aiuto', p + 'Riga'].forEach((x) => { const e = el(x); if (e) e.style.display = 'none'; });
      } catch (e) {
        msg(erroreId, e.rete ? MSG_RETE : (e.message || "Non siamo riusciti a mandarti l'email. Riprova tra qualche minuto."));
      } finally {
        stato.inviandoEmail = false;
        aggiornaEmailBtn(rimastiEmail());
      }
    }
    el(p + 'ReinviaBtn')?.addEventListener('click', async () => {
      const b = el(p + 'ReinviaBtn');
      if (b.disabled) return;
      mostraBox();   // chi chiede un altro codice non ha ricevuto il primo
      b.disabled = true; b.textContent = 'Invio in corso…';
      msg(erroreId, '');
      try {
        const r = await reinvia(stato.phone);
        if (r && r.sms_inviato === false) { scriviInfo(false); b.disabled = false; b.textContent = 'Invia di nuovo'; }
        else { scriviInfo(true); msg(erroreId, '✓ Nuovo codice inviato via SMS.', true); avviaConto(); }
      } catch (e) {
        msg(erroreId, e.rete ? MSG_RETE : (e.message || 'Invio del codice non riuscito. Riprova tra qualche minuto.'));
        b.disabled = false; b.textContent = 'Invia di nuovo';
      }
    });
    return {
      avvia(phone, email, smsInviato) {
        stato.phone = phone; stato.email = email || ''; stato.fine = 0; stato.fineEmail = 0; stato.inviandoEmail = false;
        scriviInfo(smsInviato);
        scriviBox();
        const ok = el(p + 'EmailOk'); if (ok) ok.style.display = 'none';
        const riga = el(p + 'Riga'); if (riga) riga.style.display = '';
        const box = el(p + 'Aiuto'); if (box) box.style.display = 'none';
        if (smsInviato === false) {
          ferma();
          const b = el(p + 'ReinviaBtn'); if (b) { b.disabled = false; b.textContent = 'Invia di nuovo'; }
          mostraBox();
        } else avviaConto();
      },
      ferma,
      // 06/12/2026: email corretta nella schermata del codice → il pulsante «Invia il codice a …» usa la nuova;
      // se il codice via email era già partito (all'indirizzo sbagliato) si può chiedere di nuovo
      aggiornaEmail(email) {
        stato.email = email || '';
        const ok = el(p + 'EmailOk');
        if (ok && ok.style.display === 'block') {
          ok.style.display = 'none';
          const riga = el(p + 'Riga'); if (riga) riga.style.display = '';
          mostraBox();
        }
        aggiornaEmailBtn(rimastiEmail());
      },
    };
  }

  // ---------- Menu in alto: «Accedi · Registrati» oppure l'omino con il nome e la sua tendina ----------
  // Tendina (decisa con Danilo il 28/11, 23:24): email in grigio, Il mio account, le app (scheda nuova), Esci.
  // Le app arrivano dall'ultima visita a «Il mio account» (così una app nuova compare da sola);
  // prima di quella visita si usano le due di oggi.
  const APP_PREDEFINITE = [
    { nome: 'Poker Range', url: 'https://pokerrange.online/' },
    { nome: 'Mental Game Check', url: 'https://mentalgamecheck.com/' },
  ];
  const OMINO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6.5 8-6.5s8 2.5 8 6.5"/></svg>';
  function voce(testo, href, extra) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = testo;
    if (extra) Object.entries(extra).forEach(([k, v]) => a.setAttribute(k, v));
    return a;
  }
  function aggiornaMenu() {
    const ctas = document.querySelector('header.nav .nav-ctas');
    const a = leggi();
    if (!ctas || !a) return;
    ctas.querySelectorAll('.nav-cta, .nav-drop-cta').forEach((x) => x.remove());

    const wrap = document.createElement('div');
    wrap.className = 'nav-utente-wrap';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-utente';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = OMINO + '<span class="nav-utente-nome"></span><span class="nav-drop-freccia" aria-hidden="true">▾</span>';
    btn.querySelector('.nav-utente-nome').textContent = primoNome(a.nome) || 'Il mio account';

    const menu = document.createElement('div');
    menu.className = 'nav-utente-menu';
    if (a.email) { const e = document.createElement('div'); e.className = 'nav-utente-email'; e.textContent = a.email; menu.appendChild(e); }
    menu.appendChild(voce('Il mio account', 'account.html', { 'data-voce': 'account' }));
    const tit = document.createElement('div'); tit.className = 'nav-utente-sez'; tit.textContent = 'Le tue app'; menu.appendChild(tit);
    const app = Array.isArray(a.app) && a.app.length ? a.app : APP_PREDEFINITE;
    app.forEach((x) => { if (x && x.url) menu.appendChild(voce(x.nome + ' ↗', x.url, { target: '_blank', rel: 'noopener', 'data-voce': 'app' })); });
    const esci = voce('Esci', '#', { 'data-esci': '', 'data-voce': 'esci' });
    esci.className = 'nav-utente-esci';
    menu.appendChild(esci);

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    ctas.prepend(wrap);

    const apri = (si) => { wrap.classList.toggle('aperto', si); btn.setAttribute('aria-expanded', si ? 'true' : 'false'); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); apri(!wrap.classList.contains('aperto')); });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) apri(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') apri(false); });
  }
  // «Esci» (tendina, menu ☰ del telefono, pagina Il mio account): toglie l'accesso al Lab da questo browser
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-esci]');
    if (!t) return;
    e.preventDefault();
    cancella();
    location.href = 'index.html';
  });
  // Lo script è in fondo alla pagina: l'header è già letto. Va aggiornato SUBITO, prima di menu-mobile.js
  // (defer: gira prima di DOMContentLoaded) che copia i pulsanti nel menu ☰ del telefono.
  if (document.querySelector('header.nav')) aggiornaMenu();
  else document.addEventListener('DOMContentLoaded', aggiornaMenu);

  window.Lab = {
    API_URL, IN_LOCALE, ASSISTENZA, CHIAVE_NUOVO, CHIAVE_PARTENZA, appPartenza, MSG_RETE, REGEX_EMAIL,
    passaggioPossibile, apriConPassaggio,
    el, leggi, salva, aggiorna, cancella, api, conAccesso, AccessoScaduto,
    normalizzaTelefono, pulisciEmail, msg, attesa, escHtml, primoNome, caselleCodice, creaAiutoCodice,
  };
})();
