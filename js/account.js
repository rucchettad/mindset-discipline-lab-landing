/*
 * Mindset & Discipline Lab — pagina Il mio account (account.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Testi approvati da Danilo il 28/11/2026. Lo stato di ogni app arriva da /api/lab/account:
 *   non_iniziata · prova · abbonato · attivo · disdetto · in_sospeso · scaduta
 * Pagamenti: si accendono APP PER APP (APP_PAGABILI). 01/12/2026: solo «Abbonati» del Mental
 * (porta /api/lab/crea-checkout). Gestisci abbonamento / Riattiva / Aggiorna pagamento NON compaiono ancora;
 * per le altre app resta «Apri» (Poker Range si paga dalla sua app come oggi).
 * Una app nuova (es. Spin) compare da sola: la manda il server.
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el;
  // 01/12/2026: app che si pagano dal Lab e pulsanti già collegati al server
  const APP_PAGABILI = ['mental'];
  const PULSANTI_ATTIVI = ['Abbonati'];
  // Testi approvati da Danilo l'01/12/2026
  const NOME_APP = { mental: 'Mental Game Check', poker_range: 'Poker Range' };
  const MSG_GIA_ABBONATO = (nome) => `Hai già un abbonamento attivo al ${nome}. Aggiorna la pagina per vederlo.`;
  const MSG_IN_SOSPESO = () => `C'è un pagamento in sospeso sul tuo abbonamento. Scrivi ad <a href="mailto:${L.ASSISTENZA}">${L.ASSISTENZA}</a> e lo sistemiamo insieme.`;

  if (!L.leggi()) { location.replace('accedi.html'); return; }

  el('esciBtn').addEventListener('click', () => { L.cancella(); location.replace('index.html'); });

  // Avviso «Account creato»: solo la prima volta, subito dopo la registrazione
  try {
    const emailNuova = localStorage.getItem(L.CHIAVE_NUOVO);
    // 30/11/2026: app da cui si è partiti (registrati.html?app=…); letta e tolta sempre, così non resta indietro
    let partenza = null;
    try { partenza = JSON.parse(localStorage.getItem(L.CHIAVE_PARTENZA) || 'null'); } catch (e2) { partenza = null; }
    localStorage.removeItem(L.CHIAVE_PARTENZA);
    if (emailNuova) {
      localStorage.removeItem(L.CHIAVE_NUOVO);
      el('avvisoCreatoTesto').textContent = `Ti abbiamo mandato un'email di benvenuto a ${emailNuova}. Se non la trovi, controlla anche nella posta indesiderata.`;
      // Arrivati da un'app: come entrarci e il pulsante per andarci (stessa scheda). Testi approvati il 30/11.
      // DA TOGLIERE la riga «… entra con …» quando ci sarà l'accesso a un clic dal Lab alle app.
      const app = partenza && L.appPartenza(partenza.app);
      if (app) {
        const riga = document.createElement('span');
        riga.id = 'avvisoCreatoApp';
        riga.style.display = 'block';
        riga.style.marginTop = '6px';
        riga.textContent = partenza.google
          ? `${app.inApp} entra con «Continua con Google», usando lo stesso account Google.`
          : `${app.inApp} entra con l'email e la password che hai appena scelto.`;
        const vai = document.createElement('a');
        vai.id = 'avvisoCreatoVai';
        vai.className = 'btn-acc';
        vai.href = app.accesso;
        vai.textContent = app.vai;
        vai.style.display = 'inline-block';
        // 30/11: scritta bianca come «Crea account» (dentro l'avviso i link prendevano il colore azzurro)
        vai.style.color = '#fff';
        vai.style.textDecoration = 'none';
        vai.style.marginTop = '12px';
        el('avvisoCreato').append(riga, vai);
      }
      el('avvisoCreato').hidden = false;
    }
  } catch (e) { /* niente */ }

  const data = (iso) => {
    try { return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
  };

  // Etichetta, riga e pulsanti di ogni stato (testi approvati il 28/11)
  function scheda(a) {
    const apri = { testo: 'Apri', url: a.url, chiaro: true };
    const pagabile = APP_PAGABILI.includes(a.app);
    const PAGAMENTI_ATTIVI = pagabile;   // per questa app
    const paga = (testo) => (pagabile && PULSANTI_ATTIVI.includes(testo) ? [{ testo, url: null, app: a.app }] : []);
    switch (a.stato) {
      case 'non_iniziata': return { etichetta: null, riga: 'Prova gratuita di 15 giorni dal primo accesso.', pulsanti: [apri] };
      case 'prova':        return { etichetta: ['prova', 'Prova gratuita'], riga: `Fino al ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Abbonati')] };
      case 'abbonato':     return { etichetta: ['attivo', 'Abbonamento attivo'], riga: `Si rinnova il ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Gestisci abbonamento')] };
      case 'attivo':       return { etichetta: ['attivo', 'Accesso attivo'], riga: a.scadenza ? `Fino al ${data(a.scadenza)}` : 'Senza scadenza', pulsanti: [apri] };
      case 'disdetto':     return { etichetta: ['attenzione', 'Abbonamento disdetto'], riga: `Puoi usarla fino al ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Riattiva')] };
      case 'in_sospeso':   return { etichetta: ['attenzione', 'Pagamento non riuscito'], riga: 'Aggiorna il metodo di pagamento per continuare a usarla.', pulsanti: paga('Aggiorna pagamento').length ? paga('Aggiorna pagamento') : [apri] };
      case 'scaduta':      return { etichetta: ['scaduta', 'Scaduta'], riga: "La prova o l'abbonamento sono terminati.", pulsanti: PAGAMENTI_ATTIVI ? paga('Abbonati') : [apri] };
      default:             return { etichetta: null, riga: '', pulsanti: [apri] };
    }
  }

  function disegna(dati) {
    el('accChi').textContent = [dati.nome, dati.email].filter(Boolean).join(' · ');
    const box = el('elencoApp');
    box.innerHTML = '';
    (dati.app || []).forEach((a) => {
      const s = scheda(a);
      const card = document.createElement('div');
      card.className = 'app-card';
      const testa = document.createElement('div');
      testa.className = 'app-testa';
      const nome = document.createElement('span');
      nome.className = 'app-nome';
      nome.textContent = a.nome;
      testa.appendChild(nome);
      if (s.etichetta) {
        const et = document.createElement('span');
        et.className = 'etichetta ' + s.etichetta[0];
        et.textContent = s.etichetta[1];
        testa.appendChild(et);
      }
      card.appendChild(testa);
      const riga = document.createElement('p');
      riga.className = 'app-riga';
      riga.textContent = s.riga;
      card.appendChild(riga);
      const btn = document.createElement('div');
      btn.className = 'app-btn';
      s.pulsanti.forEach((p) => {
        const b = document.createElement('a');
        b.className = 'btn-acc' + (p.chiaro ? ' chiaro' : '');
        b.textContent = p.testo;
        if (p.url) { b.href = p.url; b.target = '_blank'; b.rel = 'noopener'; }
        if (p.testo === 'Abbonati' && p.app) {
          b.href = '#';
          b.addEventListener('click', (e) => { e.preventDefault(); abbonati(p.app, b); });
        }
        btn.appendChild(b);
      });
      card.appendChild(btn);
      box.appendChild(card);
    });
  }

  // ---------- Abbonati: la pagina di pagamento è quella di Stripe (stessa scheda) ----------
  function erroreSotto(html) {
    const err = el('accError');
    err.innerHTML = html;
    err.style.display = 'block';
  }
  async function abbonati(app, b) {
    if (b.dataset.attesa) return;
    b.dataset.attesa = '1';
    b.style.opacity = '0.6';
    b.style.pointerEvents = 'none';
    el('accError').style.display = 'none';
    try {
      const r = await L.conAccesso('/api/lab/crea-checkout', { app });
      if (r && r.checkout_url) { location.href = r.checkout_url; return; }
      throw new Error('Errore server');
    } catch (e) {
      if (e instanceof L.AccessoScaduto) { location.replace('accedi.html?scaduto=1'); return; }
      const nome = NOME_APP[app] || 'app';
      if (e.message === 'GIA_ABBONATO') erroreSotto(L.escHtml(MSG_GIA_ABBONATO(nome)));
      else if (e.message === 'PAGAMENTO_IN_SOSPESO') erroreSotto(MSG_IN_SOSPESO());
      else erroreSotto(L.escHtml(e.rete ? L.MSG_RETE : 'Si è verificato un errore. Riprova più tardi.'));
      delete b.dataset.attesa;
      b.style.opacity = '';
      b.style.pointerEvents = '';
    }
  }

  // ---------- Ritorno da Stripe: ?pagamento=ok|annullato&app=… (testi approvati l'01/12) ----------
  let attesaAbbonamento = null;   // app di cui si aspetta la conferma di Stripe
  try {
    const q = new URLSearchParams(location.search);
    const esito = q.get('pagamento');
    const app = q.get('app');
    if ((esito === 'ok' || esito === 'annullato') && NOME_APP[app]) {
      const box = el('avvisoPagamento');
      const t = el('avvisoPagamentoTitolo');
      const x = el('avvisoPagamentoTesto');
      // 01/12: con la prova conservata (primo addebito più avanti) oggi non si paga nulla → «Abbonamento attivato»
      const primo = /^\d{9,11}$/.test(q.get('primo') || '') ? new Date(Number(q.get('primo')) * 1000) : null;
      if (esito === 'ok' && primo) {
        box.className = 'avviso-ok';
        t.textContent = 'Abbonamento attivato';
        x.textContent = `Il tuo abbonamento al ${NOME_APP[app]} è attivo. Il primo addebito sarà il ${data(primo)}. Tra pochi minuti riceverai l'email di conferma.`;
        attesaAbbonamento = app;
      } else if (esito === 'ok') {
        box.className = 'avviso-ok';
        t.textContent = 'Pagamento completato';
        x.textContent = `Il tuo abbonamento al ${NOME_APP[app]} è attivo. Tra pochi minuti riceverai l'email di conferma.`;
        attesaAbbonamento = app;
      } else {
        box.className = 'avviso-neutro';
        t.textContent = 'Pagamento non completato';
        x.textContent = 'Non ti è stato addebitato nulla. Quando vuoi, puoi abbonarti da qui.';
      }
      box.hidden = false;
    }
    // Si toglie dall'indirizzo, così ricaricando la pagina l'avviso non torna
    if (esito) history.replaceState(null, '', location.pathname);
  } catch (e) { /* niente */ }

  async function carica(ricontrollo) {
    try {
      const d = await L.conAccesso('/api/lab/account', {});
      L.aggiorna({ nome: d.nome || '', email: d.email || '', app: (d.app || []).map((x) => ({ nome: x.nome, url: x.url })) });
      const n = document.querySelector('.nav-utente-nome');
      if (n) n.textContent = L.primoNome(d.nome) || 'Il mio account';
      disegna(d);
      // Stripe conferma al server con qualche secondo di ritardo: si ricontrolla ogni 3 s, al massimo 30 s
      if (attesaAbbonamento) {
        const x = (d.app || []).find((a) => a.app === attesaAbbonamento);
        const n = ricontrollo || 0;
        if (x && x.stato === 'abbonato') attesaAbbonamento = null;
        else if (n < 10) setTimeout(() => carica(n + 1), 3000);
      }
    } catch (e) {
      if (e instanceof L.AccessoScaduto) { location.replace('accedi.html?scaduto=1'); return; }
      if (ricontrollo) return;   // un ricontrollo non riuscito non cancella le app già mostrate
      el('elencoApp').innerHTML = '';
      const err = el('accError');
      if (e.message === 'ACCOUNT_BLOCKED') {
        L.cancella();
        err.innerHTML = `Questo account non è attivo. Per informazioni scrivi ad <a href="mailto:${L.ASSISTENZA}">${L.ASSISTENZA}</a>.`;
      } else if (e.message === 'REGISTRAZIONE_INCOMPLETA') {
        L.cancella();
        err.innerHTML = 'La registrazione non è stata completata. <a href="registrati.html">Completala da qui</a>';
      } else {
        err.textContent = e.rete ? L.MSG_RETE : 'Non siamo riusciti a caricare le tue app. Riprova tra qualche minuto.';
      }
      err.style.display = 'block';
    }
  }
  carica();
})();
