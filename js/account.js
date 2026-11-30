/*
 * Mindset & Discipline Lab — pagina Il mio account (account.html)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Testi approvati da Danilo il 28/11/2026. Lo stato di ogni app arriva da /api/lab/account:
 *   non_iniziata · prova · abbonato · attivo · disdetto · in_sospeso · scaduta
 * Pagamenti: finché non sono collegati al Lab (punto 16) i pulsanti Abbonati / Gestisci abbonamento /
 * Riattiva / Aggiorna pagamento NON compaiono; al loro posto c'è «Apri» (nell'app si paga come oggi).
 * Una app nuova (es. Spin) compare da sola: la manda il server.
 */
(function () {
  'use strict';
  const L = window.Lab, el = L.el;
  const PAGAMENTI_ATTIVI = false;   // punto 16: si accende quando i pagamenti sono nel Lab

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
    const paga = (testo) => (PAGAMENTI_ATTIVI ? [{ testo, url: null }] : []);
    switch (a.stato) {
      case 'non_iniziata': return { etichetta: null, riga: 'Prova gratuita di 15 giorni dal primo accesso.', pulsanti: [apri] };
      case 'prova':        return { etichetta: ['prova', 'Prova gratuita'], riga: `Fino al ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Abbonati')] };
      case 'abbonato':     return { etichetta: ['attivo', 'Abbonamento attivo'], riga: `Si rinnova il ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Gestisci abbonamento')] };
      case 'attivo':       return { etichetta: ['attivo', 'Accesso attivo'], riga: a.scadenza ? `Fino al ${data(a.scadenza)}` : 'Senza scadenza', pulsanti: [apri] };
      case 'disdetto':     return { etichetta: ['attenzione', 'Abbonamento disdetto'], riga: `Puoi usarla fino al ${data(a.scadenza)}`, pulsanti: [apri, ...paga('Riattiva')] };
      case 'in_sospeso':   return { etichetta: ['attenzione', 'Pagamento non riuscito'], riga: 'Aggiorna il metodo di pagamento per continuare a usarla.', pulsanti: PAGAMENTI_ATTIVI ? paga('Aggiorna pagamento') : [apri] };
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
        btn.appendChild(b);
      });
      card.appendChild(btn);
      box.appendChild(card);
    });
  }

  async function carica() {
    try {
      const d = await L.conAccesso('/api/lab/account', {});
      L.aggiorna({ nome: d.nome || '', email: d.email || '', app: (d.app || []).map((x) => ({ nome: x.nome, url: x.url })) });
      const n = document.querySelector('.nav-utente-nome');
      if (n) n.textContent = L.primoNome(d.nome) || 'Il mio account';
      disegna(d);
    } catch (e) {
      if (e instanceof L.AccessoScaduto) { location.replace('accedi.html?scaduto=1'); return; }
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
