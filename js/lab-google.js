/*
 * Mindset & Discipline Lab — «Continua con Google» (pagine Accedi e Registrati)
 * © 2026 Danilo Rucchetta - Mindset & Discipline Lab. Tutti i diritti riservati.
 *
 * Ripreso dal Mental (js/auth.js, 21-24/11/2026), con il client Google del Lab (28/11/2026, 23:38):
 * la finestra di Google mostra «Mindset & Discipline Lab».
 *  - Primo tocco sul nostro pulsante: si carica lo script di Google (SOLO dopo il clic, per la privacy) e al suo
 *    posto compare il pulsante ufficiale di Google; il modulo dell'email si nasconde (una cosa sola da fare).
 *  - Google → Supabase (signInWithIdToken con nonce) → porta del Lab /api/lab/login-google.
 *  - Se lo script di Google non si carica: ripiego sul redirect classico di Supabase (signInWithOAuth).
 * Valori pubblici (non sono segreti): Client ID Google, URL del progetto Supabase e publishable key.
 * Sul PC (localhost) Supabase DI PROVA, come le pagine che parlano con staging.
 */
(function () {
  'use strict';
  const L = window.Lab;
  const GOOGLE_CLIENT_ID = '1096376458832-1930mcgn83a58id0a72jcntmkq6brreo.apps.googleusercontent.com';
  const SUPABASE_URL = L.IN_LOCALE ? 'https://xrktqskfzpwhfqkbwkvp.supabase.co' : 'https://abnsmqheydlpoffxjhsx.supabase.co';
  const SUPABASE_KEY = L.IN_LOCALE ? 'sb_publishable_vGNcYI036RPsvO44kvFhzQ_TZExGTr4' : 'sb_publishable_38AgBvFnAwV3wO0jzSYCaw_BuOaf3z6';
  const CHIAVE_SB = 'lab-google';
  const CHIAVE_MODO = 'lab_google_modo';
  const GIS_URL = 'https://accounts.google.com/gsi/client';
  const LIB_URL = 'js/vendor/supabase.js?v=2.119.2';

  let sb = null, nonce = null, pronto = null, cfg = null;

  function caricaScript(src, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = src; tag.async = true;
      const timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      tag.onload = () => { clearTimeout(timer); resolve(); };
      tag.onerror = () => { clearTimeout(timer); reject(new Error('script non caricato')); };
      document.head.appendChild(tag);
    });
  }
  async function clientSupabase() {
    if (sb) return sb;
    if (!(window.supabase && window.supabase.createClient)) await caricaScript(LIB_URL);
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: CHIAVE_SB, autoRefreshToken: false } });
    return sb;
  }
  // Toglie la sessione Google SOLO dal browser (niente signOut: il refresh token passato al Lab deve restare valido)
  function dimentica() {
    try { sb && sb.auth.stopAutoRefresh && sb.auth.stopAutoRefresh(); } catch (e) { /* niente */ }
    try { localStorage.removeItem(CHIAVE_SB); localStorage.removeItem(CHIAVE_SB + '-code-verifier'); } catch (e) { /* niente */ }
  }
  async function sha256Hex(testo) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function prepara() {
    await clientSupabase();
    if (!window.crypto || !crypto.subtle) throw new Error('crypto non disponibile');
    if (!(window.google && window.google.accounts && window.google.accounts.id)) await caricaScript(GIS_URL);
    nonce = crypto.randomUUID ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, '0')).join('');
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID, callback: credenziale, nonce: await sha256Hex(nonce), ux_mode: 'popup', auto_select: false,
    });
  }
  async function ripiego() {
    try {
      await clientSupabase();
      try { sessionStorage.setItem(CHIAVE_MODO, cfg.modo); } catch (e) { /* niente */ }
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) throw error;
    } catch (e) { cfg.errore('Accesso con Google non riuscito. Riprova tra qualche minuto.'); }
  }

  // Mostra / nasconde il modulo dell'email (il separatore «oppure … con email» diventa il link per riaprirlo)
  function soloGoogle(attivo) {
    cfg.nascondi.forEach((sel) => document.querySelectorAll(sel).forEach((x) => { x.style.display = attivo ? 'none' : ''; }));
    const sep = L.el(cfg.sep);
    if (sep) sep.classList.toggle('sep-link', attivo);
  }
  function azzera() {
    const box = L.el(cfg.box); if (box) { box.style.display = 'none'; box.innerHTML = ''; }
    const nostro = L.el(cfg.bottone); if (nostro) { nostro.style.display = ''; nostro.disabled = false; }
    soloGoogle(false);
    try { window.google && window.google.accounts && window.google.accounts.id.disableAutoSelect(); } catch (e) { /* niente */ }
  }

  async function attiva() {
    const nostro = L.el(cfg.bottone);
    const html = nostro.innerHTML;
    nostro.disabled = true; nostro.textContent = 'Connessione a Google…';
    cfg.errore('');
    try {
      if (!pronto) pronto = prepara();
      await pronto;
      const box = L.el(cfg.box);
      box.style.display = 'flex';
      const larghezza = Math.max(200, Math.min(368, (box.parentElement && box.parentElement.clientWidth) || 360));
      window.google.accounts.id.renderButton(box, {
        type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular',
        logo_alignment: 'center', width: larghezza, locale: 'it',
      });
      nostro.style.display = 'none'; nostro.innerHTML = html; nostro.disabled = false;
      soloGoogle(true);
    } catch (e) {
      console.warn('Pulsante Google non disponibile, uso il redirect classico.', e);
      pronto = null;
      nostro.innerHTML = html; nostro.disabled = false;
      ripiego();
    }
  }

  async function credenziale(risposta) {
    cfg.errore('');
    const { data, error } = await sb.auth.signInWithIdToken({ provider: 'google', token: risposta.credential, nonce });
    if (error || !data || !data.session) { dimentica(); cfg.errore('Accesso con Google non riuscito. Riprova.'); return; }
    await completa(data.session, cfg.modo);
  }

  // Parte comune (pulsante e redirect): la porta del Lab decide (entra / account mancante / serve il numero)
  async function completa(session, modo) {
    const meta = (session.user && session.user.user_metadata) || {};
    const nome = meta.full_name || meta.name || '';
    let d;
    try {
      d = await L.api('/api/lab/login-google', { access_token: session.access_token, refresh_token: session.refresh_token, modo });
    } catch (e) {
      const m = e.message || '';
      if (m === 'PHONE_REQUIRED') { cfg.telefono(session, !!e.nuovo, nome); return; }   // la sessione serve ancora
      dimentica();
      azzera();
      if (e.rete) cfg.errore(L.MSG_RETE);
      else if (m === 'NO_ACCOUNT') cfg.erroreHtml('Con questo indirizzo Google non esiste alcun account. <a href="registrati.html">Registrati</a>');
      else if (m === 'ACCOUNT_BLOCKED') cfg.erroreHtml(`Questo account non è attivo. Per informazioni scrivi ad <a href="mailto:${L.ASSISTENZA}">${L.ASSISTENZA}</a>.`);
      else if (e.status === 429) cfg.errore(m || 'Troppi tentativi. Riprova tra qualche minuto.');
      else cfg.errore('Accesso con Google non riuscito per un problema temporaneo. Riprova tra qualche minuto.');
      return;
    }
    dimentica();
    entra(d, nome, false);
  }
  function entra(d, nome, nuovo) {
    const email = (d.user && d.user.email) || '';
    L.salva({ access: d.access_token, refresh: d.refresh_token, email, nome: nome || '' });
    if (nuovo) { try { localStorage.setItem(L.CHIAVE_NUOVO, email); } catch (e) { /* niente */ } }
    location.replace('account.html');
  }

  // Al caricamento: si torna dal redirect classico con una sessione pronta? (solo se l'indirizzo lo dice)
  async function ritorno() {
    const h = location.hash + location.search;
    if (!/access_token=|[?&]code=/.test(h)) return;
    try {
      await clientSupabase();
      const session = (await sb.auth.getSession()).data.session;
      if (!session) return;
      let modo = cfg.modo;
      try { modo = sessionStorage.getItem(CHIAVE_MODO) || modo; sessionStorage.removeItem(CHIAVE_MODO); } catch (e) { /* niente */ }
      history.replaceState(null, '', location.pathname);
      await completa(session, modo);
    } catch (e) { /* niente: resta la pagina normale */ }
  }

  window.LabGoogle = {
    /* config: { modo, bottone, box, sep, nascondi[], errore(testo), erroreHtml(html), telefono(session, nuovo, nome) } */
    avvia(config) {
      cfg = config;
      document.querySelectorAll('.solo-google').forEach((x) => { x.hidden = false; });
      L.el(cfg.bottone).addEventListener('click', attiva);
      const sep = L.el(cfg.sep);
      if (sep) sep.addEventListener('click', () => { if (sep.classList.contains('sep-link')) { azzera(); cfg.errore(''); } });
      ritorno();
    },
    completa, entra, dimentica, azzera,
  };
})();
