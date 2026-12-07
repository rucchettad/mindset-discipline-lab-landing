/*
 * Mindset & Discipline Lab — pagina Il mio account (account.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Testi approvati da Danilo il 28/11/2026. Lo stato di ogni app arriva da /api/lab/account:
 *   non_iniziata · prova · abbonato · attivo · disdetto · in_sospeso · scaduta
 * Pagamenti: si accendono APP PER APP (APP_PAGABILI). 01/12/2026: solo «Abbonati» del Mental
 * (porta /api/lab/crea-checkout). 02/12/2026: «Disdici l'abbonamento» e «Riattiva l'abbonamento» (porte
 * /api/lab/disdici e /api/lab/riattiva, con finestrella di conferma) e «Aggiorna pagamento» (porta /api/lab/aggiorna-pagamento);
 * per le altre app resta «Apri» (Poker Range si paga dalla sua app come oggi).
 * Una app nuova (es. Spin) compare da sola: la manda il server.
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el;
  // 01/12/2026: app che si pagano dal Lab e pulsanti già collegati al server
  // 03/12/2026: anche Poker Range si paga dal Lab
  const APP_PAGABILI = ['mental', 'poker_range'];
  // 02/12/2026: anche «Disdici» e «Riattiva» (link sotto «Apri», con finestrella di conferma)
  const PULSANTI_ATTIVI = ['Abbonati', 'Disdici', 'Riattiva', 'Aggiorna pagamento'];
  // Testi approvati da Danilo l'01/12/2026
  const NOME_APP = { mental: 'Mental Game Check', poker_range: 'Poker Range' };
  // 03/12: nome dentro le frasi, con l'articolo giusto («il Mental Game Check» / «Poker Range», «al …» / «a …»)
  const CON_APP = { mental: 'il Mental Game Check', poker_range: 'Poker Range' };
  const AL_APP  = { mental: 'al Mental Game Check', poker_range: 'a Poker Range' };
  const MSG_GIA_ABBONATO = (app) => `Hai già un abbonamento attivo ${AL_APP[app] || ''}. Aggiorna la pagina per vederlo.`;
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
      // 07/12 (approvato da Danilo): con il passaggio a un clic la riga resta, al condizionale, per quando
      // il passaggio non riesce e l'app chiede di accedere.
      const app = partenza && L.appPartenza(partenza.app);
      if (app) {
        const riga = document.createElement('span');
        riga.id = 'avvisoCreatoApp';
        riga.style.display = 'block';
        riga.style.marginTop = '6px';
        riga.textContent = partenza.google
          ? `${app.seApp} ti chiede di accedere, tocca «Continua con Google» con lo stesso account Google.`
          : `${app.seApp} ti chiede di accedere, usa l'email e la password che hai appena scelto.`;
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
        // 07/12: passaggio a un clic (si entra già dentro l'app)
        vai.addEventListener('click', (e) => { e.preventDefault(); L.apriConPassaggio(app.server, vai, { riserva: app.accesso }); });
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
    // 02/12 (testi approvati da Danilo): per le app che si pagano dal Lab, link piccolo sotto «Apri»
    const linkSotto = (azione, testo) => (pagabile && PULSANTI_ATTIVI.includes(azione) ? { azione, testo } : null);
    if (pagabile && a.stato === 'abbonato') {
      // 03/12 (approvato da Danilo): finché non c'è stato il primo pagamento (prova conservata) → «Primo addebito il …»
      const riga = a.prima_del_primo_addebito === true ? `Primo addebito il ${data(a.scadenza)}` : `Si rinnova il ${data(a.scadenza)}`;
      return { etichetta: ['attivo', 'Abbonamento attivo'], riga, pulsanti: [apri], link: linkSotto('Disdici', "Disdici l'abbonamento") };
    }
    if (pagabile && a.stato === 'disdetto') {
      return { etichetta: ['neutra', 'Disdetto'], riga: `Accesso fino al ${data(a.scadenza)}`, pulsanti: [apri], link: linkSotto('Riattiva', "Riattiva l'abbonamento") };
    }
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
        // 07/12: «Apri» con il passaggio a un clic (nuova scheda come prima)
        if (p.testo === 'Apri' && L.passaggioPossibile(a.app)) {
          b.addEventListener('click', (e) => { e.preventDefault(); L.apriConPassaggio(a.app, b, { nuovaScheda: true, riserva: p.url }); });
        }
        if (p.testo === 'Abbonati' && p.app) {
          b.href = '#';
          b.addEventListener('click', (e) => { e.preventDefault(); abbonati(p.app, b); });
        }
        // 02/12: «Aggiorna pagamento» → pagina di Stripe per la carta nuova (stessa scheda)
        if (p.testo === 'Aggiorna pagamento' && p.app) {
          b.href = '#';
          b.addEventListener('click', (e) => { e.preventDefault(); vaiAPagina('/api/lab/aggiorna-pagamento', p.app, b); });
        }
        btn.appendChild(b);
      });
      card.appendChild(btn);
      if (s.link) {
        const l = document.createElement('button');
        l.type = 'button';
        l.className = 'app-link';
        l.textContent = s.link.testo;
        l.addEventListener('click', () => chiediConferma(s.link.azione, a));
        card.appendChild(l);
      }
      box.appendChild(card);
    });
  }

  // ---------- Abbonati: la pagina di pagamento è quella di Stripe (stessa scheda) ----------
  function erroreSotto(html) {
    const err = el('accError');
    err.innerHTML = html;
    err.style.display = 'block';
  }
  // 02/12: come «Abbonati» ma per la pagina della carta nuova
  async function vaiAPagina(porta, app, b) {
    if (b.dataset.attesa) return;
    b.dataset.attesa = '1';
    b.style.opacity = '0.6';
    b.style.pointerEvents = 'none';
    el('accError').style.display = 'none';
    try {
      const r = await L.conAccesso(porta, { app });
      if (r && r.checkout_url) { location.href = r.checkout_url; return; }
      throw new Error('Errore server');
    } catch (e) {
      if (e instanceof L.AccessoScaduto) { location.replace('accedi.html?scaduto=1'); return; }
      erroreSotto(L.escHtml(e.rete ? L.MSG_RETE : 'Si è verificato un errore. Riprova più tardi.'));
      if (e.message === 'NESSUN_PAGAMENTO_IN_SOSPESO') carica();
      delete b.dataset.attesa;
      b.style.opacity = '';
      b.style.pointerEvents = '';
    }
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
      if (e.message === 'GIA_ABBONATO') erroreSotto(L.escHtml(MSG_GIA_ABBONATO(app)));
      else if (e.message === 'PAGAMENTO_IN_SOSPESO') erroreSotto(MSG_IN_SOSPESO());
      else erroreSotto(L.escHtml(e.rete ? L.MSG_RETE : 'Si è verificato un errore. Riprova più tardi.'));
      delete b.dataset.attesa;
      b.style.opacity = '';
      b.style.pointerEvents = '';
    }
  }

  // ---------- Disdici / Riattiva (02/12/2026, testi approvati da Danilo) ----------
  // prima_del_primo_addebito (dal server, letto su Stripe): true = ancora in prova → «primo addebito»,
  // «non ti verrà addebitato nulla»; false o sconosciuto → testi del caso già pagato (veri in tutti e due i casi).
  const euro = (c) => (Number.isFinite(c) && c > 0)
    ? (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €' : null;
  const TESTI_CONFERMA = {
    Disdici: {
      titolo: "Vuoi disdire l'abbonamento?",
      testo: (a) => a.prima_del_primo_addebito === true
        ? `Puoi continuare a usare ${CON_APP[a.app] || a.nome} fino al ${data(a.scadenza)}. Non ti verrà addebitato nulla.`
        : `Puoi continuare a usare ${CON_APP[a.app] || a.nome} fino al ${data(a.scadenza)}. Dopo quella data non ti verranno fatti altri addebiti.`,
      si: 'Sì, disdici',
      porta: '/api/lab/disdici',
      fatto: (a, r) => ({ classe: 'avviso-neutro', titolo: 'Abbonamento disdetto', testo: `Puoi usare ${CON_APP[a.app] || a.nome} fino al ${data(r.scadenza || a.scadenza)}.` }),
    },
    Riattiva: {
      titolo: "Vuoi riattivare l'abbonamento?",
      testo: (a) => {
        const quale = a.prima_del_primo_addebito === true ? 'primo' : 'prossimo';
        const importo = euro(a.importo);
        return `Il ${quale} addebito${importo ? ' di ' + importo : ''} sarà il ${data(a.scadenza)}, poi l'abbonamento si rinnova in automatico ogni mese.`;
      },
      si: 'Sì, riattiva',
      porta: '/api/lab/riattiva',
      fatto: (a, r) => {
        const quale = (r.prima_del_primo_addebito ?? a.prima_del_primo_addebito) === true ? 'primo' : 'prossimo';
        return { classe: 'avviso-ok', titolo: 'Abbonamento riattivato', testo: `Il ${quale} addebito sarà il ${data(r.scadenza || a.scadenza)}.` };
      },
    },
  };

  function chiediConferma(azione, a) {
    const t = TESTI_CONFERMA[azione];
    if (!t) return;
    el('accError').style.display = 'none';
    const sfondo = document.createElement('div');
    sfondo.className = 'finestra-sfondo';
    sfondo.innerHTML = `<div class="finestra" role="dialog" aria-modal="true" aria-labelledby="finestraTitolo">
      <h2 id="finestraTitolo"></h2><p></p>
      <div class="finestra-btn"><button type="button" class="btn-acc chiaro" data-si></button><button type="button" class="btn-acc chiaro" data-no>No, torna indietro</button></div>
    </div>`;
    sfondo.querySelector('h2').textContent = t.titolo;
    sfondo.querySelector('p').textContent = t.testo(a);
    const si = sfondo.querySelector('[data-si]');
    const no = sfondo.querySelector('[data-no]');
    si.textContent = t.si;
    let inCorso = false;
    const chiudi = () => { if (inCorso) return; document.removeEventListener('keydown', tasto); sfondo.remove(); };
    const tasto = (e) => { if (e.key === 'Escape') chiudi(); };
    no.addEventListener('click', chiudi);
    sfondo.addEventListener('click', (e) => { if (e.target === sfondo) chiudi(); });
    document.addEventListener('keydown', tasto);
    si.addEventListener('click', async () => {
      if (inCorso) return;
      inCorso = true;
      si.disabled = true; no.disabled = true;
      try {
        const r = await L.conAccesso(t.porta, { app: a.app });
        inCorso = false; chiudi();
        const f = t.fatto(a, r || {});
        const box = el('avvisoPagamento');
        box.className = f.classe;
        el('avvisoPagamentoTitolo').textContent = f.titolo;
        el('avvisoPagamentoTesto').textContent = f.testo;
        box.hidden = false;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        carica();
      } catch (e) {
        inCorso = false; chiudi();
        if (e instanceof L.AccessoScaduto) { location.replace('accedi.html?scaduto=1'); return; }
        erroreSotto(L.escHtml(e.rete ? L.MSG_RETE : 'Si è verificato un errore. Riprova più tardi.'));
        carica();
      }
    });
    document.body.appendChild(sfondo);
    no.focus();
  }

  // ---------- Ritorno da Stripe: ?pagamento=ok|annullato&app=… (testi approvati l'01/12) ----------
  let attesaAbbonamento = null;   // app di cui si aspetta la conferma di Stripe
  let attesaCarta = false;        // 02/12: ritorno da «Aggiorna pagamento» (se dopo 30 s non è attivo → avviso neutro)
  try {
    const q = new URLSearchParams(location.search);
    const esito = q.get('pagamento');
    const app = q.get('app');
    if (['ok', 'annullato', 'carta', 'carta_annullata'].includes(esito) && NOME_APP[app]) {
      const box = el('avvisoPagamento');
      const t = el('avvisoPagamentoTitolo');
      const x = el('avvisoPagamentoTesto');
      // 01/12: con la prova conservata (primo addebito più avanti) oggi non si paga nulla → «Abbonamento attivato»
      const primo = /^\d{9,11}$/.test(q.get('primo') || '') ? new Date(Number(q.get('primo')) * 1000) : null;
      if (esito === 'carta') {
        // 02/12 (testi approvati da Danilo)
        box.className = 'avviso-ok';
        t.textContent = 'Carta aggiornata';
        x.textContent = 'Stiamo addebitando il pagamento in sospeso. Tra pochi secondi il tuo abbonamento tornerà attivo.';
        attesaAbbonamento = app;
        attesaCarta = true;
      } else if (esito === 'carta_annullata') {
        box.className = 'avviso-neutro';
        t.textContent = 'Carta non aggiornata';
        x.textContent = 'Non è cambiato nulla. Quando vuoi, puoi aggiornare il metodo di pagamento da qui.';
      } else if (esito === 'ok' && primo) {
        box.className = 'avviso-ok';
        t.textContent = 'Abbonamento attivato';
        x.textContent = `Il tuo abbonamento ${AL_APP[app]} è attivo. Il primo addebito sarà il ${data(primo)}. Tra pochi minuti riceverai l'email di conferma.`;
        attesaAbbonamento = app;
      } else if (esito === 'ok') {
        box.className = 'avviso-ok';
        t.textContent = 'Pagamento completato';
        x.textContent = `Il tuo abbonamento ${AL_APP[app]} è attivo. Tra pochi minuti riceverai l'email di conferma.`;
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
        if (x && x.stato === 'abbonato') { attesaAbbonamento = null; attesaCarta = false; }
        else if (n < 10) setTimeout(() => carica(n + 1), 3000);
        else if (attesaCarta) {
          // 02/12: carta salvata ma pagamento non riuscito (o non ancora arrivato) dopo 30 s
          attesaCarta = false;
          const box = el('avvisoPagamento');
          box.className = 'avviso-neutro';
          el('avvisoPagamentoTitolo').textContent = 'Pagamento non ancora completato';
          el('avvisoPagamentoTesto').innerHTML = `La carta è stata salvata, ma il pagamento non è andato a buon fine. Controlla la tua email o scrivi ad <a href="mailto:${L.ASSISTENZA}">${L.ASSISTENZA}</a> e lo sistemiamo insieme.`;
        }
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
