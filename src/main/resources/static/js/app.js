(() => {
  'use strict';

  const C = window.RFCalc;
  const API = (window.RF_API_BASE || '').replace(/\/$/, '');
  const ROLES = ['', 'Batsman', 'Batsman + Captain', 'Bowler', 'All-rounder', 'Wicket-keeper'];
  const CURRENCIES = ['Rs ', 'PKR ', '₹', '$', '£'];
  const PAYMENT_METHODS = ['Cash', 'JazzCash', 'Easypaisa', 'Bank transfer', 'Other'];
  const SESSION_KEY = 'rf.session';
  const TAB_KEY = 'rf.tab';
  const THEME_KEY = 'rf.theme';               // this device's theme id
  const THEMES = [
    { id: 'night', name: 'Falcon Night', note: 'Charcoal, falcon red and gold', bar: '#121215', colors: ['#111114', '#d0222c', '#e2b65c'] },
    { id: 'pitch', name: 'Pitch Green', note: 'Cricket-field green and gold', bar: '#0c1511', colors: ['#0c1511', '#2f9e5e', '#e2b65c'] },
    { id: 'day', name: 'Daylight', note: 'Light, for reading outdoors', bar: '#f5efe4', colors: ['#f5efe4', '#c81e28', '#b07f22'] },
    { id: 'navy', name: 'Midnight Blue', note: 'Deep navy, royal blue and gold', bar: '#0b1220', colors: ['#0b1220', '#2f6fd6', '#e2b65c'] },
    { id: 'royal', name: 'Royal Purple', note: 'Dark plum, violet and gold', bar: '#140d1c', colors: ['#140d1c', '#8b45d6', '#e2b65c'] },
    { id: 'sunset', name: 'Sunset', note: 'Warm dusk, sunset orange and gold', bar: '#170f0b', colors: ['#170f0b', '#e2662a', '#e2b65c'] }
  ];
  const STATS_FOLD_KEY = 'rf.statsFold';     // per match, the players whose stats card is minimised on this device
  const COLLAPSED_KEY = 'rf.collapsed';      // Days sections this viewer has folded: { training, match }
  const DEVICE_KEY = 'rf.device';            // this browser's trusted-device token (skips the two-factor code)
  const FEED_SEEN_KEY = 'rf.feedSeen';       // newest notification this device has opened
  const ME_KEY = 'rf.me';                     // viewer's chosen player id, or NOT_ME to show the picker
  const PASSKEY_KEY = 'rf.passkey';          // this device's biometric sign-in: { id, email, name }
  const NOT_ME = '__none';
  const POLL_MS = 15000;

  const TABS = [
    { id: 'summary', label: 'Home', icon: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V10"/>' },
    { id: 'news', label: 'News', icon: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>' },
    { id: 'days', label: 'Days', daysTab: true, icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { id: 'money', label: 'Money', icon: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 14.5h2"/>' },
    { id: 'contrib', label: 'Contributions', icon: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 14.5h2"/>' },
    { id: 'stats', label: 'Stats', statsTab: true, icon: '<path d="M18 20V10M12 20V4M6 20v-6"/>' },
    { id: 'players', label: 'Team', icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' },
    { id: 'announce', label: 'Announce', staffTab: true, icon: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>' },
    { id: 'polls', label: 'Polls', staffTab: true, icon: '<path d="M3 3v18h18"/><path d="M8 17V9M13 17V5M18 17v-6"/>' },
    { id: 'shirtpay', label: 'Shirt money', adminTab: true, shirtTab: true, icon: '<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>' },
    { id: 'tournament', label: 'Tournament', icon: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>' },
    { id: 'requests', label: 'Requests', adminTab: true, icon: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>' },
    { id: 'accounts', label: 'Accounts', adminTab: true, icon: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
    { id: 'games', label: 'Matches', playerTab: true, icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { id: 'profile', label: 'Profile', userTab: true, icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
    { id: 'kit', label: 'Kit sizes', adminTab: true, shirtTab: true, icon: '<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>' },
    { id: 'settings', label: 'Settings', icon: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' }
  ];

  // Related screens share one entry and a switch at the top of the page. On phones the bar shows the first four
  // entries the person can open plus More; the rest are in the More sheet.
  const SEG_LABEL = { days: 'Days', stats: 'Stats', news: 'News', announce: 'Announcements', polls: 'Polls', kit: 'Kit', players: 'Squad', shirtpay: 'Shirt money', accounts: 'Accounts', games: 'Matches', contrib: 'Contributions', money: 'Money' };
  const GROUPS = [
    { id: 'summary', label: 'Home', tabs: ['summary'] },
    { id: 'matches', label: 'Matches', tabs: ['days', 'games', 'stats'], icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { id: 'money', label: 'Money', tabs: ['money', 'contrib'] },
    { id: 'players', label: 'Team', tabs: ['players', 'shirtpay', 'accounts'] },
    { id: 'tournament', label: 'Tournament', tabs: ['tournament'] },
    { id: 'news', label: 'News', tabs: ['news', 'announce', 'polls', 'kit'] },
    { id: 'requests', label: 'Requests', tabs: ['requests'] },
    { id: 'profile', label: 'Profile', tabs: ['profile'] },
    { id: 'settings', label: 'Settings', tabs: ['settings'] }
  ];
  // Screens about the club as it is now, not a season: hidden while a past season is open.
  const LIVE_TABS = ['settings', 'requests', 'accounts', 'announce', 'polls'];
  const lastIn = {};                          // group id -> the screen last open in it

  // { name, admin, token } for the admin and managers; { name, user, userToken, email, playerId, remember } for players.
  // A player who didn't tick "Remember me" is kept for this browser session only.
  let session = readStore(SESSION_KEY) || readTemp(SESSION_KEY);
  let tab = 'summary';                        // set from the remembered tab once we know who is signed in
  let state = null;                           // { players, trainings, expenses, tournament, settings }
  let sheet = null;                           // { type: 'day', dayId } | { type: 'player', id }
  let saveTimer = null;
  let pollTimer = null;
  let draftNames = '';
  let statsSel = 'league';
  let archive = null;                         // { id, name, archivedAt } while an archived season is open
  let liveState = null;                       // the live ledger, kept while an archive is open
  let seasons = null;
  let seasonDraft = null;
  let leagueDraft = null;                     // the admin's unsaved tournament link (Zooter or Crickslab)                     // name typed for the next archive                         // archived seasons list (null until loaded)                    // Stats tab: 'league' or a match id                        // unsent text in the Add players box

  const $ = sel => document.querySelector(sel);

  // ---------- storage ----------
  function readStore(k) {
    try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
  }
  function writeStore(k, v) {
    try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
  }
  function readTemp(k) {
    try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; }
  }
  // Keeps the sign-in on this device (Remember me) or only until the browser closes.
  function saveSession(v) {
    const temp = v && v.user && !v.remember;
    writeStore(SESSION_KEY, temp ? null : v);
    try { temp ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)) : sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  }

  // ---------- theme ----------
  function currentTheme() {
    const id = readStore(THEME_KEY);
    return THEMES.some(t => t.id === id) ? id : 'night';
  }

  function applyTheme(id) {
    const theme = THEMES.find(t => t.id === id) || THEMES[0];
    if (theme.id === 'night') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.bar);
  }

  // ---------- install as an app ----------
  let installPrompt = null;                   // Chrome/Android's install prompt, kept until used
  const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    if (state && tab === 'settings') render();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    if (state) { render(); toast('Red Falcons is on your home screen.'); }
  });
  if ('serviceWorker' in navigator) {
    // The worker is told where the API lives so it can fetch notifications for this device.
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js?api=' + encodeURIComponent(API)).catch(() => {}));
  }

  // ---------- two-factor sign-in (admin) ----------
  let editedAt = 0;                           // when the admin last changed something on this screen
  let announcements = null;                   // staff: every announcement written, newest first
  let annDraft = { title: '', body: '', matchId: '', later: false, at: '', action: '' };   // the announcement being written
  let calMonth = null;                        // the month the fixtures calendar shows: { y, m }
  let feed = null;                            // viewers and managers: what the admin has announced, newest first
  let inbox = null;                           // admin: { access, lineups } waiting for a decision
  let declineDraft = {};                      // admin: notes being written while declining, by 'kind:id'
  let xiDirty = {};                           // manager: matches whose lineup was changed here but not sent yet
  let myLineups = [];                         // manager: their recent lineup requests and what became of them
  let tfa = null;                             // { enabled, recoveryLeft, devices } from the server
  let tfaSetup = null;                        // { secret, uri, qr } while setting up
  let tfaCodes = null;                        // recovery codes to show once after turning it on
  const tfaDraft = { code: '', off: '' };
  let qrLib = null;

  function loadQrLib() {
    if (window.qrcode) return Promise.resolve();
    if (!qrLib) {
      qrLib = new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
        el.onload = resolve;
        el.onerror = () => { qrLib = null; reject(new Error('QR unavailable')); };
        document.head.appendChild(el);
      });
    }
    return qrLib;
  }

  async function loadTfa() {
    if (!realAdmin()) return;
    try { tfa = await api('GET', '/api/2fa'); } catch { tfa = tfa || { enabled: false, devices: [], recoveryLeft: 0, error: true }; }
    renderIfSettings();
  }

  function tfaPanel() {
    if (!isAdmin()) return '';
    const head = note => `<div class="panel-head"><h3>Two-factor sign-in</h3><p class="muted">${note}</p></div>`;
    if (tfaCodes) {
      return `<section class="panel tfa-panel">${head('Two-factor is on. Save these recovery codes somewhere safe — each one signs you in once if you lose your phone. They won’t be shown again.')}
        <ol class="tfa-codes">${tfaCodes.map(c => `<li><code>${esc(c)}</code></li>`).join('')}</ol>
        <div class="settings-actions">
          <button class="btn btn-ghost" data-action="tfa-copy">${COPY_ICON} Copy codes</button>
          <button class="btn btn-gold" data-action="tfa-done">I’ve saved them</button>
        </div>
      </section>`;
    }
    if (tfaSetup) {
      const grouped = tfaSetup.secret.replace(/(.{4})/g, '$1 ').trim();
      return `<section class="panel tfa-panel">${head('Scan the code with an authenticator app (Google Authenticator, Microsoft Authenticator, Authy…), then type the 6 digits it shows.')}
        <div class="tfa-setup">
          <div class="tfa-qr">${tfaSetup.qr || `<a class="btn btn-ghost small" href="${esc(tfaSetup.uri)}">Open in authenticator app</a>`}</div>
          <div class="tfa-steps">
            <p class="muted">Can’t scan? Add it by hand with this key:</p>
            <code class="tfa-secret">${esc(grouped)}</code>
            <input class="field" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="6-digit code" value="${esc(tfaDraft.code)}" data-input="tfa-code" data-focus="tfa-code" aria-label="Code from the app">
            <div class="settings-actions">
              <button class="btn btn-primary" data-action="tfa-confirm">Turn on</button>
              <button class="btn btn-ghost" data-action="tfa-cancel">Cancel</button>
            </div>
          </div>
        </div>
      </section>`;
    }
    if (!tfa) return `<section class="panel tfa-panel">${head('Loading…')}</section>`;
    if (!tfa.enabled) {
      return `<section class="panel tfa-panel">${head('Off. Anyone who knows the admin key can sign in as admin. Turn it on so signing in also needs a code from your phone.')}
        <button class="btn btn-gold" data-action="tfa-start">${icon('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>', 18)} Set up two-factor</button>
      </section>`;
    }
    const devices = tfa.devices || [];
    return `<section class="panel tfa-panel">${head(`On. Signing in as admin needs a code from your phone, except on trusted browsers. ${tfa.recoveryLeft} recovery code${tfa.recoveryLeft === 1 ? '' : 's'} left.`)}
      <p class="install-done">${icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>', 18)} Two-factor is on</p>
      <h4 class="league-sub">Trusted browsers</h4>
      ${devices.length ? `<ul class="season-list">${devices.map(d => `<li>
          <span class="season-icon">${icon('<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>', 18)}</span>
          <span class="season-text"><strong>${esc(d.label)}</strong><small>${d.current ? '<em class="tfa-this">This browser</em> · ' : ''}Last used ${esc(formatDate(localDay(d.lastUsed)))}</small></span>
          <span></span>
          <button class="icon-btn danger" data-action="tfa-revoke" data-id="${esc(d.id)}" data-current="${d.current}" aria-label="Stop trusting ${esc(d.label)}">${X_ICON}</button>
        </li>`).join('')}</ul>` : '<p class="muted">None. Tick “Trust this browser” when you sign in to skip the code there.</p>'}
      <div class="tfa-off">
        <input class="field" type="text" maxlength="9" placeholder="Code or recovery code" value="${esc(tfaDraft.off)}" data-input="tfa-off" data-focus="tfa-off" aria-label="Code to turn two-factor off">
        <button class="btn btn-danger" data-action="tfa-disable">Turn off</button>
      </div>
    </section>`;
  }

  // ---------- notifications ----------
  let push = { ready: false, supported: false, enabled: false, key: '', permission: 'default', subscribed: false };
  let pushDraft = { title: 'Red Falcons', body: '', audience: 'all' };
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function keyBytes(b64) {
    const s = (b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(s), c => c.charCodeAt(0));
  }

  // Who this device belongs to, so player-targeted messages reach it ('' for the admin or unknown).
  const pushPlayerId = () => (realAdmin() ? '' : (myPlayer() || {}).id || '');

  async function refreshPush() {
    push.supported = pushSupported();
    if (!push.supported) { push.ready = true; renderIfSettings(); return; }
    try {
      const k = await api('GET', '/api/push/key');
      push.enabled = !!k.enabled;
      push.key = k.publicKey || '';
      push.permission = Notification.permission;
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      push.subscribed = !!sub;
      // Keep the server's record of this device current (who it is, admin or not).
      if (sub && push.enabled) await api('POST', '/api/push/subscribe', { endpoint: sub.endpoint, playerId: pushPlayerId() });
    } catch { /* leave as is */ }
    push.ready = true;
    renderIfSettings();
  }

  function renderIfSettings() { if (state && (tab === 'settings' || tab === 'summary')) render(); }

  const PUSH_PROMPT_KEY = 'rf.pushPromptOff';
  async function enablePush() {
    try {
      const perm = await Notification.requestPermission();
      push.permission = perm;
      if (perm !== 'granted') { toast('Notifications weren’t allowed.'); renderIfSettings(); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(push.key) });
      await api('POST', '/api/push/subscribe', { endpoint: sub.endpoint, playerId: pushPlayerId() });
      push.subscribed = true;
      toast('Notifications are on for this device.');
    } catch {
      toast('Could not turn notifications on here.');
    }
    renderIfSettings();
  }

  async function disablePush() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await api('POST', '/api/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
        await sub.unsubscribe();
      }
      push.subscribed = false;
      toast('Notifications are off for this device.');
    } catch {
      toast('Could not turn notifications off.');
    }
    renderIfSettings();
  }

  // Players a notification goes to: null means every device.
  function pushAudience() {
    const a = pushDraft.audience;
    if (a === 'all') return { ids: null, label: 'everyone with notifications on' };
    if (a === 'owe') {
      const stats = C.allStats(state);
      const tour = C.tournamentStats(state, stats);
      const ids = state.players.filter(p => C.playerCalc(state, p, stats, fmt, tour).net < 0).map(p => p.id);
      return { ids, label: `${ids.length} player${ids.length === 1 ? '' : 's'} who owe money` };
    }
    const m = findMatch(a.replace(/^xi:/, ''));
    if (!m) return { ids: [], label: 'nobody' };
    const ids = state.players.filter(p => p.att[m.id]).map(p => p.id).concat(state.twelfth[m.id] ? [state.twelfth[m.id]] : []);
    return { ids, label: `${m.label}’s XI and 12th man (${ids.length})` };
  }

  function notifyPanels() {
    const ios = isIOS() && !isInstalled();
    let status;
    if (!push.ready) status = '<p class="muted">Checking…</p>';
    else if (!push.supported) status = '<p class="muted">This browser can’t show notifications.</p>';
    else if (ios) status = '<p class="muted">On iPhone, install the app first (Appearance → Install on phone), then turn notifications on from the installed app.</p>';
    else if (!push.enabled) status = '<p class="muted">Notifications aren’t set up on the server yet.</p>';
    else if (push.permission === 'denied') status = '<p class="muted">Notifications are blocked for this site. Allow them in your browser’s site settings, then come back.</p>';
    else if (push.subscribed) {
      const me = !realAdmin() && myPlayer();
      status = `<p class="install-done">${icon('<path d="M20 6 9 17l-5-5"/>', 18)} On for this device${me ? ` · ${esc(me.name)}` : ''}</p>
        ${!realAdmin() && !me ? '<p class="muted notify-note">Choose your name in Settings so messages meant for you reach you.</p>' : ''}
        <button class="btn btn-ghost" data-action="push-off">Turn off</button>`;
    } else {
      status = `<button class="btn btn-gold btn-block" data-action="push-on">${BELL_ICON} Turn on notifications</button>`;
    }
    const device = `<section class="panel">
      <div class="panel-head"><h3>This device</h3><p class="muted">Get match updates and payment reminders as notifications.</p></div>
      ${status}
    </section>`;
    if (!isAdmin()) return { device, compose: '' };

    const aud = pushAudience();
    const options = [['all', 'Everyone'], ['owe', 'Players who owe money']]
      .concat(C.matches(state).map(m => ['xi:' + m.id, `${m.label} XI + 12th`]));
    const templates = [
      ['Payment reminder', 'Please clear your balance — your amount and the NayaPay details are in the app.'],
      ['Match day', 'Match today! Check the Playing XI and reporting time in the app.'],
      ['Training', 'Training today — see you there!']
    ];
    const compose = `<section class="panel">
      <div class="panel-head"><h3>Send a notification</h3><p class="muted">Goes to players’ phones that have notifications on.</p></div>
      <div class="notify-form">
        <div class="quick-add">${templates.map(([t, b]) => `<button class="chip" data-action="push-template" data-title="${esc(t)}" data-body="${esc(b)}">${esc(t)}</button>`).join('')}</div>
        <input class="field" type="text" maxlength="80" placeholder="Title" value="${esc(pushDraft.title)}" data-input="push-title" data-focus="push-title" aria-label="Title">
        <textarea class="field textarea notify-body" maxlength="300" placeholder="Message" data-input="push-body" data-focus="push-body" aria-label="Message">${esc(pushDraft.body)}</textarea>
        <select class="field select" data-input="push-audience" aria-label="Send to">
          ${options.map(([v, l]) => `<option value="${esc(v)}" ${v === pushDraft.audience ? 'selected' : ''}>${esc(l)}</option>`).join('')}
        </select>
        <p class="muted notify-note">To: ${esc(aud.label)}</p>
        <button class="btn btn-primary" data-action="push-send" ${push.enabled && pushDraft.body.trim() ? '' : 'disabled'}>${BELL_ICON} Send</button>
      </div>
    </section>`;
    return { device, compose };
  }

  function installPanel() {
    const SHARE = icon('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>', 16);
    let body;
    if (isInstalled()) {
      body = `<p class="install-done">${icon('<path d="M20 6 9 17l-5-5"/>', 18)} Installed — you’re using the app.</p>`;
    } else if (installPrompt) {
      body = `<button class="btn btn-gold btn-block" data-action="install-app">${icon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', 18)} Install app</button>`;
    } else if (isIOS()) {
      body = `<ol class="install-steps">
        <li>Tap the <strong>Share</strong> button ${SHARE} in Safari</li>
        <li>Scroll and tap <strong>Add to Home Screen</strong></li>
        <li>Tap <strong>Add</strong></li>
      </ol>`;
    } else {
      body = `<p class="muted install-hint">Open your browser menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>`;
    }
    return `<section class="panel install-panel">
      <div class="panel-head"><h3>Install on phone</h3><p class="muted">Adds Red Falcons to your home screen with the crest. It opens full-screen like a real app.</p></div>
      <div class="install-row"><img src="img/icon-192.png" alt="" class="install-icon">${body}</div>
    </section>`;
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  // The admin edits the open season, the live one or a past one (saved back into that season's archive). What
  // belongs to the live season alone (league, squads, requests, accounts, starting a season) uses liveAdmin().
  const realAdmin = () => !!(session && session.admin && session.token);
  const isAdmin = () => realAdmin();
  const liveAdmin = () => !archive && realAdmin();
  // Viewer access "own": viewers see only their own balance and payments.
  const ownOnly = () => !realAdmin() && state && state.settings.viewerAccess === 'own';
  // An approved manager (a viewer the admin trusts) may set the playing XI of matches, and nothing else.
  const isManager = () => !archive && !!(session && session.managerToken);
  // A player signed in with their email; the server knows which squad player they are from that sign-in.
  const isUser = () => !!(session && session.user && session.userToken);
  // A guest: an account the admin hasn't linked to a squad player. It sees the Tournament and its own Profile only.
  // In an archived season a player from that season who isn't in the current squad is themselves again.
  const pastMe = () => !!(archive && state && session.pastPlayerId && state.players.some(p => p.id === session.pastPlayerId));
  const isGuest = () => isUser() && !session.playerId && !pastMe();
  const canPickXi = d => !!d && d.type === 'match' && (isAdmin() || (isManager() && !d.finished));
  // Plain viewers see a match only once the admin has finished it. A manager also sees open matches (they
  // set the XI there); test matches are the admin's alone.
  // The admin and managers write announcements; everyone else reads them.
  const isStaff = () => realAdmin() || !!(session && session.managerToken);
  const seesOpenMatches = () => realAdmin() || !!(session && session.managerToken);
  const matchVisible = m => m.test ? realAdmin() : (m.finished || seesOpenMatches());
  // Stats and counts follow the stricter rule: only the admin sees anything from a match before it is finished.
  const statsMatchVisible = m => realAdmin() || (!m.test && m.finished);
  const daysVisible = () => realAdmin() || !!(session && session.managerToken) || (!!state && state.settings.daysVisibility === 'all');
  // Shirts and kit (orders, sizes, shirt money), and Divide money on Team: switched off for Season 2.
  const shirtsOn = () => !state || state.settings.shirts !== false;
  const divideOn = () => !state || state.settings.divide !== false;
  const statsVisible = () => realAdmin() || (!!state && state.settings.statsVisibility === 'all');
  const seesMoneyOf = p => !ownOnly() || (myPlayer() || {}).id === p.id;
  const cur = () => state.settings.currency;
  const fmt = n => C.money(n, cur());
  const fmtNet = n => C.signedMoney(n, cur());
  const netClass = n => n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero';
  const rid = () => Math.random().toString(36).slice(2, 9);
  const cleanNumber = v => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
  const icon = (paths, size = 20) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const X_ICON = icon('<path d="M18 6 6 18M6 6l12 12"/>', 18);
  const IMAGE_ICON = icon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>', 18);
  const DICE_ICON = icon('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/>', 18);
  const BELL_ICON = icon('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', 18);
  const COPY_ICON = icon('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 18);
  const WALLET_ICON = icon('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>', 18);
  const PERSON_PATH = '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>';
  const BOWL_STYLES = ['', 'Fast', 'Medium-fast', 'Medium', 'Off spin', 'Leg spin', 'Left-arm spin'];
  const WA_ICON = icon('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>', 18);

  // Pre-fills the payment account for ledgers saved before it was a setting.
  const DEFAULT_PAY_TO = { payBank: 'NayaPay', payTitle: 'Ehtisham Badar', payAccount: '03084250469' };

  function emptyState() {
    return {
      players: [], trainings: [], expenses: {}, tournament: { name: '', fee: '', advance: '', matchCount: 5, payments: [] }, twelfth: {}, battingOrder: {}, matches: [], stats: {}, charges: [], shirtPayments: [],
      settings: { currency: 'Rs ', maxPerMatch: 11, roundUp: false, ...DEFAULT_PAY_TO }
    };
  }

  // Version 2 data has one amount per day; turn each into a single fund-paid expense.
  function expensesFrom(d) {
    if (d.expenses) {
      const out = {};
      Object.keys(d.expenses).forEach(day => {
        out[day] = (d.expenses[day] || []).map(e => ({
          id: e.id || rid(), item: e.item || '', amount: e.amount == null ? '' : String(e.amount), paidBy: e.paidBy || '',
          sharedBy: Array.isArray(e.sharedBy) ? e.sharedBy.filter(Boolean) : []
        }));
      });
      return out;
    }
    const out = {};
    Object.keys(d.amounts || {}).forEach(day => {
      const amt = d.amounts[day];
      if (amt !== '' && amt != null) out[day] = [{ id: 'legacy-' + day, item: 'Amount spent', amount: String(amt), paidBy: '' }];
    });
    return out;
  }

  // Older data has a single "paid" total; it becomes one undated payment.
  function paymentsFrom(playerId, p) {
    if (Array.isArray(p.payments)) {
      return p.payments.map(x => ({
        id: x.id || rid(), date: x.date || '', amount: x.amount == null ? '' : String(x.amount),
        method: x.method || '', note: x.note || '', ...(x.refund === true ? { refund: true } : {})
      }));
    }
    const paid = p.paid == null ? '' : String(p.paid);
    return paid ? [{ id: 'legacy-pay-' + playerId, date: '', amount: paid, method: '', note: 'Paid before payment history' }] : [];
  }

  function normalize(d) {
    const s = d.settings || {};
    const players = (d.players || []).map(p => {
      const id = p.id || rid();
      return {
        id, name: p.name || '', role: p.role || '', tournament: p.tournament !== false, divide: p.divide === true, shirt: p.shirt !== false, att: p.att || {},
        payments: paymentsFrom(id, p), phone: p.phone == null ? '' : String(p.phone),
        battingHand: p.battingHand === 'left' || p.battingHand === 'right' ? p.battingHand : '',
        bowlingArm: p.bowlingArm === 'left' || p.bowlingArm === 'right' ? p.bowlingArm : '',
        bowlingStyle: p.bowlingStyle || '', keeper: p.keeper === true, captain: p.captain === true, viceCaptain: p.viceCaptain === true,
        jersey: p.jersey == null ? '' : String(p.jersey).replace(/\D/g, '').slice(0, 3), photoAt: p.photoAt || '', jerseyName: p.jerseyName || '', profileAt: p.profileAt || '', shirtSize: p.shirtSize || '', kitAt: p.kitAt || ''
      };
    });
    const ids = new Set(players.map(p => p.id));
    const expenses = expensesFrom(d);
    Object.values(expenses).forEach(list => list.forEach(e => {
      if (!ids.has(e.paidBy)) e.paidBy = '';
      e.sharedBy = (e.sharedBy || []).filter(id => ids.has(id));
    }));
    // Matches added so far. Files from before matches were added one by one had five fixed ones
    // (m1–m5); keep those that hold any attendance, expenses or 12th man.
    let matches;
    if (Array.isArray(d.matches)) {
      matches = d.matches.filter(m => m && m.id).map(m => ({ id: m.id, date: m.date || '', opponent: m.opponent || '', venue: m.venue || '', time: /^([01]\d|2[0-3]):[0-5]\d$/.test(m.time || '') ? m.time : '', test: m.test === true, finished: m.test !== true && m.finished === true, announced: m.announced === true, twelfthPlayed: m.twelfthPlayed === true, result: ['win', 'loss', 'tie'].includes(m.result) ? m.result : '', extras: /^\d+,\d+,\d+,\d+$/.test(m.extras || '') ? m.extras : '', twelfthShares: m.twelfthShares === true }));
    } else {
      const used = id => players.some(p => p.att[id]) || (expenses[id] || []).length || (d.twelfth || {})[id];
      // These were charged as soon as they were marked, so they count as finished.
      matches = ['m1', 'm2', 'm3', 'm4', 'm5'].filter(used).map(id => ({ id, date: '', opponent: '', venue: '', finished: true }));
    }
    const isMatch = id => matches.some(m => m.id === id);
    // match id -> the 12th man's player id; never someone also playing that match
    const twelfth = {};
    Object.entries(d.twelfth || {}).forEach(([match, id]) => {
      const p = players.find(x => x.id === id);
      if (isMatch(match) && p && !p.att[match]) twelfth[match] = id;
    });
    // match id -> player ids in batting order; only players playing that match (or its 12th man), each once
    const battingOrder = {};
    Object.entries(d.battingOrder || {}).forEach(([match, list]) => {
      if (!isMatch(match) || !Array.isArray(list)) return;
      const kept = [...new Set(list)].filter(id => twelfth[match] === id || players.some(p => p.id === id && p.att[match]));
      if (kept.length) battingOrder[match] = kept;
    });
    // match id -> player id -> stats (admin only); keep known matches and players
    const stats = {};
    Object.entries(d.stats || {}).forEach(([match, byPlayer]) => {
      if (!isMatch(match) || !byPlayer) return;
      Object.entries(byPlayer).forEach(([pid, e]) => {
        if (!e || !players.some(p => p.id === pid)) return;
        (stats[match] = stats[match] || {})[pid] = { ...C.statOf({ stats: { m: { p: e } } }, 'm', 'p') };
      });
    });
    // Season-wide charges on chosen players (a shirt order); only known players, each once. received: those of
    // them who have sent the money.
    const charges = (Array.isArray(d.charges) ? d.charges : []).filter(c => c && c.id).map(c => {
      const on = [...new Set(Array.isArray(c.players) ? c.players : [])].filter(id => ids.has(id));
      return {
        id: c.id, title: c.title || '', amount: c.amount == null ? '' : String(c.amount), players: on,
        received: on.filter(id => Array.isArray(c.received) && c.received.includes(id))
      };
    });
    return {
      players,
      matches,
      stats,
      charges,
      twelfth,
      battingOrder,
      trainings: (d.trainings || []).map(t => ({ id: t.id, desc: t.desc || '' })),
      expenses,
      shirtPayments: paymentsFrom(null, { payments: d.shirtPayments || [] }),
      tournament: {
        name: (d.tournament && d.tournament.name) || '',
        fee: d.tournament && d.tournament.fee != null ? String(d.tournament.fee) : '',
        advance: d.tournament && d.tournament.advance != null ? String(d.tournament.advance) : '',
        matchCount: d.tournament && d.tournament.matchCount > 0 ? d.tournament.matchCount : 5,
        payments: paymentsFrom(null, { payments: (d.tournament && d.tournament.payments) || [] })
      },
      settings: {
        currency: CURRENCIES.includes(s.currency) ? s.currency : 'Rs ',
        maxPerMatch: s.maxPerMatch > 0 ? s.maxPerMatch : 11,
        roundUp: !!s.roundUp,
        payBank: s.payBank != null ? s.payBank : DEFAULT_PAY_TO.payBank,
        payTitle: s.payTitle != null ? s.payTitle : DEFAULT_PAY_TO.payTitle,
        payAccount: s.payAccount != null ? s.payAccount : DEFAULT_PAY_TO.payAccount,
        viewerAccess: s.viewerAccess === 'own' ? 'own' : 'all',
        statsVisibility: s.statsVisibility === 'all' ? 'all' : 'admin',
        daysVisibility: s.daysVisibility === 'all' ? 'all' : 'admin',
        showNextMatch: s.showNextMatch !== false,
        showFixtures: s.showFixtures === true,
        adminShowFixtures: s.adminShowFixtures !== false,
        shirts: s.shirts !== false,
        divide: s.divide !== false,
        ballsPerOver: s.ballsPerOver === 6 ? 6 : 5,
        leagueUrl: s.leagueUrl || ''
      }
    };
  }

  function comparable(d) {
    const { players, trainings, matches, expenses, tournament, settings, twelfth, battingOrder, stats, charges } = d;
    return JSON.stringify({ players, trainings, matches, expenses, tournament, settings, twelfth, battingOrder, stats, charges });
  }

  // ---------- language ----------
  // The button shows the other language; switching reloads the page (see i18n.js).
  document.querySelectorAll('[data-lang-toggle]').forEach(b => {
    b.textContent = window.I18N && I18N.lang === 'ur' ? (b.classList.contains('lang-btn') ? 'EN' : 'English') : 'اردو';
    b.addEventListener('click', () => I18N.toggle());
  });

  // ---------- API ----------
  async function api(method, path, body, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (session && session.token) headers['X-Admin-Token'] = session.token;
    if (session && session.managerToken) headers['X-Manager-Token'] = session.managerToken;
    if (session && session.userToken) headers['X-User-Token'] = session.userToken;
    const device = readStore(DEVICE_KEY);
    if (device) headers['X-Device'] = device;
    else if (!isUser()) {
      // Which player this viewer is, so private ledgers send them their own payments.
      const me = readStore(ME_KEY);
      if (me && me !== NOT_ME) headers['X-Viewer'] = me;
      else if (!me && state && session) {
        // Not chosen on this device, but the name they signed in with matches one player: that's who they are.
        const guess = myPlayer();
        if (guess) headers['X-Viewer'] = guess.id;
      }
    }
    const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined, ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const e = new Error(data.error || `Request failed (${res.status})`);
      e.status = res.status;
      throw e;
    }
    return data;
  }

  async function fetchLedger() {
    return normalize(await api('GET', '/api/ledger'));
  }

  // ---------- saving (admin) ----------
  // Where the admin's edits go: the live ledger, or the open past season's archive.
  const ledgerPath = () => archive ? '/api/seasons/' + encodeURIComponent(archive.id) : '/api/ledger';
  function commit() {
    editedAt = Date.now();
    render();
    if (!isAdmin()) return;
    setSaveStatus('pending');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 450);
  }

  async function flushSave() {
    saveTimer = null;
    setSaveStatus('saving');
    try {
      await api('PUT', ledgerPath(), state);
      if (!saveTimer) setSaveStatus('saved');
    } catch (e) {
      if (e.status === 403) {
        session = { name: session.name, admin: false, token: null };
        saveSession(null);
        tab = 'summary';
        setSaveStatus('');
        toast('Admin access is no longer valid. You are now view-only.');
        render();
        return;
      }
      setSaveStatus('error');
      saveTimer = setTimeout(flushSave, 4000);
    }
  }

  // ---------- lineup requests (manager) ----------
  // A manager's edits stay on this device until sent; the ledger changes only when the admin approves.
  function touchXi(dayId) {
    if (isManager()) { xiDirty[dayId] = true; render(); } else commit();
  }

  // Puts one match's lineup back to what the ledger says (after sending, or discarding).
  async function revertMatch(matchId) {
    const live = await fetchLedger();
    state.players.forEach(p => {
      const lp = live.players.find(x => x.id === p.id);
      if (lp && lp.att[matchId]) p.att[matchId] = true; else delete p.att[matchId];
    });
    if (live.twelfth[matchId]) state.twelfth[matchId] = live.twelfth[matchId]; else delete state.twelfth[matchId];
    if (live.battingOrder[matchId]) state.battingOrder[matchId] = live.battingOrder[matchId]; else delete state.battingOrder[matchId];
    render();
  }

  async function loadMyLineups() {
    if (!isManager()) return;
    let next;
    try { next = await api('GET', '/api/manager/lineups'); } catch { return; }
    const before = new Map(myLineups.map(x => [x.id, x.status]));
    next.forEach(x => {
      if (before.get(x.id) === 'pending' && x.status !== 'pending') {
        const label = (C.matches(state).find(m => m.id === x.matchId) || {}).label || 'the match';
        toast(x.status === 'approved' ? `The admin approved your lineup for ${label}.` : `The admin declined your lineup for ${label}${x.note ? `: ${x.note}` : '.'}`);
      }
    });
    const changed = JSON.stringify(next) !== JSON.stringify(myLineups);
    myLineups = next;
    if (changed) { try { state = Object.keys(xiDirty).length ? state : await fetchLedger(); } catch { /* ignore */ } render(); }
  }

  const lastLineup = matchId => myLineups.find(x => x.matchId === matchId);

  function setSaveStatus(s) {
    const el = $('#save-status');
    if (!el) return;
    const text = { pending: 'Unsaved…', saving: 'Saving…', saved: 'All changes saved', error: 'Offline — retrying' }[s] || '';
    el.textContent = text;
    el.dataset.state = s;
  }

  window.addEventListener('beforeunload', () => {
    if (saveTimer && isAdmin()) {
      clearTimeout(saveTimer);
      api('PUT', ledgerPath(), state, { keepalive: true }).catch(() => {});
    }
  });

  // After a viewer says who they are, a private ledger has to be fetched again with their id.
  async function refetchForViewer() {
    render();
    if (!ownOnly()) return;
    try { state = await fetchLedger(); render(); } catch { /* the next poll will catch up */ }
  }

  // ---------- season archive ----------
  // An ISO instant as this device's local YYYY-MM-DD.
  const localDay = iso => new Date(iso).toLocaleDateString('en-CA');

  function seasonName() {
    const month = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    return `${state.tournament.name.trim() || 'Season'} · ${month}`;
  }

  async function loadSeasons() {
    try { seasons = await api('GET', '/api/seasons'); } catch { seasons = seasons || []; }
    render();
  }

  // The live season's name: its tournament's (e.g. "HPL - Season 2").
  const liveSeasonName = () => ((liveState || state).tournament.name || '').trim() || 'Current season';

  // The Tournament tab follows the season on screen: forget the other season's league, squads and scorecards.
  function resetLeague() {
    statsAll = false;
    news = null;     // News is per season too
    newsDraft = null;
    hpl = null;
    hplSquads = null;
    scorecardReport = [];
    Object.keys(hplCards).forEach(k => delete hplCards[k]);
    loadHpl();
  }

  // Saves the live ledger as a season; saves pending edits first so the copy is up to date.
  async function archiveSeason(name) {
    if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
    const info = await api('POST', '/api/seasons', { name });
    await loadSeasons();
    return info;
  }

  async function openSeason(id) {
    const info = (seasons || []).find(x => x.id === id);
    if (!info) return;
    if (saveTimer) { clearTimeout(saveTimer); await flushSave(); } // edits go to the season they were made in
    try {
      const data = normalize(await api('GET', '/api/seasons/' + encodeURIComponent(id)));
      if (!archive) liveState = state;
      archive = info;
      state = data;
      statsSel = 'league';
      sheet = null;
      resetLeague();
      render();
      animateView();
      window.scrollTo({ top: 0 });
    } catch {
      toast('Could not open that season.');
    }
  }

  async function leaveSeason() {
    if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
    if (archive) seasonData[archive.id] = state; // the all-seasons stats see the edits
    archive = null;
    state = liveState || state;
    liveState = null;
    sheet = null;
    statsSel = 'league';
    resetLeague();
    render();
    animateView();
    try { state = await fetchLedger(); render(); } catch { /* keep what we had */ }
  }

  function archiveBar() {
    if (!archive) return '';
    return `<div class="archive-bar">
      ${icon('<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>', 20)}
      <span><strong>${esc(archive.name)}</strong><small>Past season · ended ${esc(formatDate(localDay(archive.archivedAt)))} · ${realAdmin() ? 'you can edit it; changes save to this season' : 'read-only'}</small></span>
      <button class="btn btn-gold" data-action="leave-season">Back to ${esc(liveSeasonName())}</button>
    </div>`;
  }

  // The season dropdown under the trophy chip in the top bar: every season, newest first.
  let seasonMenu = false;
  let moreMenu = false;
  let addMenu = false;                        // the Add day menu on Days                       // the More sheet on phones (screens that don't fit in the bottom bar)
  function seasonMenuHtml() {
    const item = (id, name, sub, on) => `<button class="season-opt ${on ? 'on' : ''}" role="menuitemradio" aria-checked="${on}" data-action="${id ? 'open-season' : 'leave-season'}" ${id ? `data-id="${esc(id)}"` : ''}>
        <span class="season-text"><strong>${esc(name)}</strong><small>${sub}</small></span>${on ? `<span class="season-on">${icon('<path d="M20 6 9 17l-5-5"/>', 16)}</span>` : ''}</button>`;
    return `<div class="season-menu-head">Seasons</div>
      ${item(null, liveSeasonName(), 'Current season', !archive)}
      ${(seasons || []).map(x => item(x.id, x.name, `Ended ${esc(formatDate(localDay(x.archivedAt)))} · read-only`, !!archive && archive.id === x.id)).join('')}
      ${(seasons || []).length && statsVisible() ? `<button class="season-menu-link" data-action="season-all-stats">${icon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>', 16)} All seasons’ stats combined</button>` : ''}
      ${realAdmin() && !archive ? `<button class="season-menu-link" data-action="new-series">${icon('<path d="M12 5v14M5 12h14"/>', 16)} Start a new season…</button>` : ''}`;
  }

  // The season picker (the trophy chip in the top bar): the current season and every past one.
  function sheetSeasons() {
    const row = (id, name, sub, on) => `<li><button class="season-opt ${on ? 'on' : ''}" data-action="${id ? 'open-season' : 'leave-season'}" ${id ? `data-id="${esc(id)}"` : ''} ${on ? 'aria-current="true"' : ''}>
        <span class="season-icon">${icon('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 18)}</span>
        <span class="season-text"><strong>${esc(name)}</strong><small>${sub}</small></span>
        ${on ? `<span class="season-on">${icon('<path d="M20 6 9 17l-5-5"/>', 16)}</span>` : ''}</button></li>`;
    return `<header class="sheet-head">
        <div><span class="day-kind">Seasons</span><h2>Pick a season</h2>
          <p class="muted">Past seasons open read-only: the tournament, matches, stats and your own record as they were.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body"><ul class="season-picker">
        ${row(null, liveSeasonName(), 'Current season', !archive)}
        ${(seasons || []).map(x => row(x.id, x.name, `Ended ${esc(formatDate(localDay(x.archivedAt)))}`, !!archive && archive.id === x.id)).join('')}
      </ul></div>`;
  }

  // ---------- starting a new season (admin) ----------
  let nsForm = null;   // { archiveName, name, ballsPerOver, leagueUrl, keep: Set, busy, err }

  // "HPL - Season 1" → "HPL - Season 2"; anything else gets a blank to fill in.
  function nextSeasonName(name) {
    const m = /^(.*?)(\d+)\s*$/.exec(name || '');
    return m ? m[1] + (+m[2] + 1) : '';
  }

  function openNewSeason() {
    const now = (state.tournament.name || '').trim();
    const archiveName = /season\s*\d+\s*$/i.test(now) ? now : 'HPL - Season 1';
    // Season 2's numbers from the HPL poster: PKR 85,000 a team, about Rs 8,000 a head.
    const two = /season\s*0?2$/i.test(nextSeasonName(archiveName));
    nsForm = { archiveName, name: nextSeasonName(archiveName), ballsPerOver: 6, leagueUrl: '', fee: two ? '85000' : '', advance: two ? '8000' : '',
      keep: new Set(), busy: false, err: '' };
    sheet = { type: 'new-season' };
    render();
  }

  // The season's tournament page: Zooter Live (from Season 2) or Crickslab (Season 1).
  const LEAGUE_PAGE = /^https:\/\/((www\.)?crickslab\.com\/\S{1,230}|(www\.)?zooter\.live\/tournaments\/[0-9a-fA-F-]{36}([/?#]\S{0,180})?)$/;
  // Where the league's data comes from, for the wording ("From Zooter").
  const leagueSite = () => {
    const src = (hpl && hpl.available && hpl.source) || (state && state.settings.leagueUrl) || '';
    return (hpl && hpl.site) || (/crickslab\.com/.test(src) ? 'Crickslab' : 'Zooter');
  };

  function sheetNewSeason() {
    if (!nsForm) return '';
    const f = nsForm;
    const n = f.keep.size;
    const fmtOpt = (v, title, sub) => `<button type="button" class="size-opt ${f.ballsPerOver === v ? 'on' : ''}" role="radio" aria-checked="${f.ballsPerOver === v}" data-action="ns-format" data-v="${v}">
        <strong>${title}</strong><small>${sub}</small></button>`;
    return `<header class="sheet-head">
        <div><span class="day-kind">New season</span><h2>Start ${esc(f.name.trim() || 'the next season')}</h2>
          <p class="muted">${esc(liveSeasonName())} is kept in full under Seasons. Everyone can still open it and see its tournament, matches, stats and their own record.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body pf ns">
        <div class="form-grid">
          <label><span>Keep the current season as</span><input class="field" type="text" maxlength="120" value="${esc(f.archiveName)}" data-input="ns-archiveName" data-focus="ns-archive" autocomplete="off"></label>
          <label><span>New season’s name</span><input class="field" type="text" maxlength="80" value="${esc(f.name)}" placeholder="e.g. HPL - Season 2" data-input="ns-name" data-focus="ns-name" autocomplete="off"></label>
        </div>
        <h3 class="sub">Match format</h3>
        <div class="size-grid ns-format" role="radiogroup" aria-label="Match format">
          ${fmtOpt(6, 'T20', '20 overs · 6 balls an over')}${fmtOpt(5, 'The Hundred', '100 balls · 5 balls an over')}
        </div>
        <div class="form-grid">
          <label><span>League fee (per team)</span><input class="field" type="text" inputmode="numeric" value="${esc(f.fee)}" placeholder="e.g. 85000" data-input="ns-fee" data-focus="ns-fee" autocomplete="off"></label>
          <label><span>Each player pays up front</span><input class="field" type="text" inputmode="numeric" value="${esc(f.advance)}" placeholder="e.g. 8000" data-input="ns-advance" data-focus="ns-advance" autocomplete="off"></label>
        </div>
        <label class="ns-url"><span>Tournament page on Zooter <small class="muted">optional, you can add it later in Settings</small></span>
          <input class="field" type="url" value="${esc(f.leagueUrl)}" placeholder="https://zooter.live/tournaments/…" data-input="ns-leagueUrl" data-focus="ns-url" autocomplete="off"></label>
        <h3 class="sub">Who’s available for ${esc(f.name.trim() || 'the new season')}? <span class="muted">${n} of ${state.players.length}</span></h3>
        <p class="muted">Ticked players carry on with their profiles and photos. You can also leave everyone unticked and add players later from Team → Add players from past seasons.</p>
        <div class="ns-all"><button class="btn btn-ghost small" data-action="ns-all">Select all</button><button class="btn btn-ghost small" data-action="ns-none">Clear</button></div>
        <ul class="ns-list">${state.players.map(p => `<li><label class="ns-pick ${f.keep.has(p.id) ? 'on' : ''}">
            <input type="checkbox" ${f.keep.has(p.id) ? 'checked' : ''} data-action="ns-keep" data-id="${esc(p.id)}">${avatar(p, 30)}
            <span><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span></label></li>`).join('')}</ul>
        <div class="ns-clears"><strong>Starts empty</strong><small>No history comes along: attendance, payments and balances, expenses, matches, Playing XIs, stats, orders and payments to management all start fresh. Trainings start again at Training 1.${/season\s*0?2$/i.test(f.name.trim()) ? ' A pinned welcome post with the HPL poster and the squad goes up on News.' : ''}</small></div>
        ${f.err ? `<p class="login-error">${esc(f.err)}</p>` : ''}
        <button class="btn btn-gold btn-block" data-action="ns-start" ${f.busy ? 'disabled' : ''}>${f.busy ? 'Starting…' : `Keep ${esc(f.archiveName.trim() || 'this season')} &amp; start ${esc(f.name.trim() || 'the new season')}`}</button>
      </div>`;
  }

  async function startNewSeason() {
    const f = nsForm;
    if (!f || f.busy) return;
    f.err = !f.name.trim() ? 'Give the new season a name.'
      : f.leagueUrl.trim() && !LEAGUE_PAGE.test(f.leagueUrl.trim()) ? 'Paste the tournament’s page link from zooter.live, or leave it empty.'
 : '';
    if (f.err) { render(); return; }
    const ok = await confirmDialog(`Start ${f.name.trim()}?`, `${f.archiveName.trim() || 'This season'} is kept under Seasons, then the ledger starts empty for ${f.name.trim()} with ${f.keep.size ? `${f.keep.size} player${f.keep.size === 1 ? '' : 's'}` : 'no players yet (add them from Team)'}. Nothing from ${f.archiveName.trim() || 'this season'}’s money or history comes along.`, 'Start new season');
    if (!ok) return;
    f.busy = true;
    render();
    try {
      if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
      const d = await api('POST', '/api/seasons/new', { archiveName: f.archiveName.trim(), name: f.name.trim(), ballsPerOver: f.ballsPerOver,
        leagueUrl: f.leagueUrl.trim(), keep: [...f.keep], fee: cleanNumber(f.fee), advance: cleanNumber(f.advance) });
      state = normalize(d);
      nsForm = null;
      sheet = null;
      pastPlayers = null;
      tab = 'summary';
      resetLeague();
      await loadSeasons();
      animateView();
      toast(`${state.tournament.name} has started. ${f.archiveName.trim()} is under Seasons.`);
    } catch (e) {
      f.busy = false;
      f.err = e.message || 'Could not start the new season. Nothing was changed.';
      render();
    }
  }

  // ---------- previous squad members (admin): players of past seasons who aren't in this squad ----------
  let pastPlayers = null;     // [{ player, seasons: [names] }] from the server; null until loaded
  let pastLoading = false;
  const pastPick = new Set();  // ticked in Team → Add players from past seasons

  async function loadPastPlayers() {
    if (pastLoading) return;
    pastLoading = true;
    try { pastPlayers = await api('GET', '/api/seasons/past-players'); } catch { pastPlayers = pastPlayers || []; }
    pastLoading = false;
    if (tab === 'players') render();
  }

  function pastPlayersPanel() {
    if (!liveAdmin() || !(seasons || []).length) return '';
    if (pastPlayers === null) { loadPastPlayers(); return ''; }
    const ids = new Set(state.players.map(p => p.id));
    const list = pastPlayers.filter(x => !ids.has(x.player.id));
    [...pastPick].forEach(id => { if (!list.some(x => x.player.id === id)) pastPick.delete(id); });
    if (!list.length) return '';
    const n = pastPick.size;
    return `<section class="panel past-panel">
      <div class="panel-head"><h3>Add players from past seasons <span class="muted">${list.length} not in ${esc(liveSeasonName())}</span></h3>
        <p class="muted">Tick who’s available for ${esc(liveSeasonName())} and add them. Their profile, photo and sign-in come back with them; nothing from earlier seasons’ money comes along.</p></div>
      <div class="ns-all"><button class="btn btn-ghost small" data-action="past-pick-all">Select all</button><button class="btn btn-ghost small" data-action="past-pick-none" ${n ? '' : 'disabled'}>Clear</button></div>
      <ul class="ns-list">${list.map(x => {
        const p = normalize({ players: [x.player] }).players[0];
        const on = pastPick.has(p.id);
        return `<li><label class="ns-pick ${on ? 'on' : ''}"><input type="checkbox" ${on ? 'checked' : ''} data-action="past-pick" data-id="${esc(p.id)}">${avatar(p, 30)}
          <span><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'} · ${x.seasons.map(esc).join(', ')}</small></span></label></li>`;
      }).join('')}</ul>
      <button class="btn btn-primary btn-block" data-action="past-add-picked" ${n ? '' : 'disabled'}>${n ? `Add ${n} player${n === 1 ? '' : 's'} to ${esc(liveSeasonName())}` : 'Tick players to add them'}</button>
    </section>`;
  }

  function addPastPlayers(ids) {
    const want = new Set(ids);
    const have = new Set(state.players.map(p => p.id));
    const back = (pastPlayers || []).filter(x => want.has(x.player.id) && !have.has(x.player.id))
      .map(x => ({ ...normalize({ players: [x.player] }).players[0], att: {}, payments: [], divide: false }));
    if (!back.length) return;
    back.forEach(p => pastPick.delete(p.id));
    state.players.push(...back);
    commit();
    toast(back.length === 1 ? `${back[0].name} is back in the squad.` : `${back.length} players are back in the squad.`);
  }

  function seasonPanel() {
    const list = seasons || [];
    const admin = isAdmin();
    return `<section class="panel season-panel">
      <div class="panel-head"><h3>Season archive</h3><p class="muted">Past seasons, kept read-only. ${admin ? 'Starting a new series archives the current one first.' : ''}</p></div>
      ${seasons === null ? '<p class="muted">Loading…</p>' : list.length ? `<ul class="season-list">${list.map(x => `<li>
          <span class="season-icon">${icon('<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>', 18)}</span>
          <span class="season-text"><strong>${esc(x.name)}</strong><small>Archived ${esc(formatDate(localDay(x.archivedAt)))}</small></span>
          <button class="btn btn-ghost small" data-action="open-season" data-id="${esc(x.id)}">View</button>
          ${admin ? `<button class="icon-btn danger" data-action="delete-season" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.name)}">${X_ICON}</button>` : ''}
        </li>`).join('')}</ul>` : '<p class="muted season-empty">No archived seasons yet.</p>'}
      ${admin ? `<div class="season-new">
        <input class="field" type="text" maxlength="120" value="${esc(seasonDraft === null ? seasonName() : seasonDraft)}" data-input="season-name" data-focus="season-name" aria-label="Season name">
        <button class="btn btn-ghost" data-action="archive-season">Archive current season</button>
      </div>` : ''}
    </section>`;
  }

  // ---------- manager access ----------
  // A manager whose manager role the admin took away goes back to the sign-in screen.
  function dropManager() {
    session = null;
    saveSession(null);
    writeStore(ME_KEY, null);
    acctMe = null;
    state = null;
    showSplash('signin');
    setAcct({ err: 'Your manager rights were ended. Please sign in again.' });
  }

  // Is the manager's session still valid?
  let myManagerId = '';
  async function refreshManager() {
    if (!(session && session.managerToken)) return;
    let ok = true;
    try { const r = await api('GET', '/api/manager/session'); ok = r.manager; myManagerId = r.id || ''; } catch { return; }
    if (!ok) dropManager();
  }

  async function loadInbox() {
    if (!realAdmin()) return;
    let next;
    try { next = await api('GET', '/api/manager/inbox'); } catch { return; }
    try { next.resets = await api('GET', '/api/account/requests'); } catch { next.resets = []; }
    try { next.links = await api('GET', '/api/account/links'); } catch { next.links = []; }
    resetRequests = next.resets;
    linkRequests = next.links;
    if (JSON.stringify(next) === JSON.stringify(inbox)) return;
    const was = inbox ? inboxCount() : null;
    inbox = next;
    if (was !== null && inboxCount() > was) toast('New request waiting — tap the bell.');
    render();
  }

  // Things players did that the admin should know about (like saving their profile).
  let adminUpdates = null;
  const ADMIN_SEEN_KEY = 'rf.adminSeen';
  const adminUnread = () => {
    if (!adminUpdates) return 0;
    const seen = readStore(ADMIN_SEEN_KEY);
    return seen == null ? 0 : adminUpdates.filter(n => n.createdAt > seen).length;
  };
  const markAdminSeen = () => { if (adminUpdates) writeStore(ADMIN_SEEN_KEY, adminUpdates.length ? adminUpdates[0].createdAt : ''); };
  async function loadAdminUpdates() {
    if (!realAdmin()) return;
    let next;
    try { next = await api('GET', '/api/notifications/admin'); } catch { return; }
    if (JSON.stringify(next) === JSON.stringify(adminUpdates)) return;
    const first = adminUpdates === null;
    const before = adminUpdates && adminUpdates.length ? adminUpdates[0].createdAt : '';
    adminUpdates = next;
    if (readStore(ADMIN_SEEN_KEY) == null) markAdminSeen();
    if (sheet && sheet.type === 'inbox') markAdminSeen();
    else if (!first && next.length && next[0].createdAt > before) toast(`${next[0].title}: ${next[0].body}`);
    render();
  }

  const inboxCount = () => inbox ? inbox.lineups.length + (inbox.resets || []).length + (inbox.links || []).length : 0;

  // ---------- announcements (admin and managers) ----------
  async function loadAnnouncements() {
    if (!isStaff()) return;
    let next;
    try { next = await api('GET', '/api/announcements'); } catch { return; }
    if (JSON.stringify(next) === JSON.stringify(announcements)) return;
    announcements = next;
    if (tab === 'announce') render();
  }

  // "Match 3 vs Lahore Lions on Sat, 24 Oct 2026 at Model Town"
  const matchLine = m => `${m.label}${m.opponent ? ` vs ${m.opponent}` : ''}${m.date ? ` on ${formatMatchDate(m.date)}${m.time ? ` at ${fmtClock(m.time)}` : ''}` : ''}${m.venue ? ` (${m.venue})` : ''}`;

  // A local date-time (for the picker) the given number of days before the match, or '' when that is already past.
  function suggestAt(m, daysBefore, hour) {
    if (!m || !m.date) return '';
    const d = new Date(`${m.date}T${String(hour).padStart(2, '0')}:00`);
    d.setDate(d.getDate() - daysBefore);
    if (d.getTime() <= Date.now()) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const ANN_TEMPLATES = [
    { id: 'reminder', label: 'Match reminder', title: 'Match reminder', make: m => m ? `Reminder: ${matchLine(m)}. Please be ready and on time.` : 'Reminder: we have a match coming up. Please be ready and on time.', at: m => suggestAt(m, 0, 8) },
    { id: 'before', label: 'Day before', title: 'Match tomorrow', make: m => m ? `${matchLine(m)} is tomorrow. Get some rest and bring your kit.` : 'We have a match tomorrow. Get some rest and bring your kit.', at: m => suggestAt(m, 1, 18) },
    { id: 'report', label: 'Report time', title: 'Report time', make: m => m ? `Please report for ${m.label}${m.venue ? ` at ${m.venue}` : ''} by __ (time).${m.time ? ` Kick-off is ${fmtClock(m.time)}.` : ''}` : 'Please report at __ (time).', at: () => '' },
    { id: 'xi', label: 'XI announced', title: 'Playing XI announced', make: m => m ? `The playing XI for ${m.label}${m.opponent ? ` vs ${m.opponent}` : ''} is out. Check the app.` : 'The playing XI is out. Check the app.', at: () => '' },
    { id: 'profile', label: 'Update profile', title: 'Update your profile', make: () => 'Please update your profile: add your photo, jersey name and number, and your batting and bowling details. Tap here to fill it in.', at: () => '', action: 'profile' },
    { id: 'kit', label: 'Shirt sizes', title: 'Choose your shirt size', make: () => 'Please choose your shirt size from the chart and add your jersey name and number. Tap here to fill it in.', at: () => '', action: 'kit' },
    { id: 'update', label: 'Match update', title: 'Match update', make: m => m ? `Update for ${m.label}: ` : 'Match update: ', at: () => '' }
  ];

  // ---------- News: everyone reads, the admin writes ----------
  let news = null;                            // posts from the server, pinned first
  let newsDraft = null;                       // { id (null for new), title, tag, body, pinned } while editing

  // ---------- HPL live (from Zooter or Crickslab, via our server) ----------
  let hpl = null;                             // the server's summary of the league page
  let hplView = 'table';
  let hplRefreshing = false;
  let scorecardReport = [];                   // admin: what the last refresh did with our match scorecards

  // The league of the season on screen: the live one, or an archived season's copy.
  const leaguePath = path => archive ? `/api/seasons/${encodeURIComponent(archive.id)}${path}` : `/api/hpl${path}`;

  async function loadHpl() {
    const want = archive && archive.id;
    let got;
    try { got = await api('GET', archive ? leaguePath('/league') : '/api/hpl'); } catch { got = hpl || { available: false }; }
    if ((archive && archive.id) !== want) return; // switched season meanwhile
    hpl = got;
    // The admin also sees what the last refresh did with the match scorecards, even after a reload.
    if (liveAdmin() && !scorecardReport.length) {
      try { const r = await api('GET', '/api/hpl/scorecards'); scorecardReport = r.report || []; } catch { /* keep what we have */ }
    }
    if (tab === 'summary' || tab === 'news' || tab === 'tournament') render();
    else if (sheet && sheet.type === 'hpl-match') render();
  }

  // Crickslab's square team logos suit this small size; our crest for Red Falcons.
  const hplLogo = (name, remote) => /red\s*falcons/i.test(name) ? 'img/logo.jpeg' : (remote || teamLogo(name) || '');
  const isUs = name => /red\s*falcons/i.test(name || '');
  const titleCase = n => String(n || '').toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase()).replace(/\bPak\b/, 'Pak');

  // The league panel (Home, News); with {@code only} just that view and no switch (the Tournament tab).
  function hplPanel(only) {
    const view = only || hplView;
    if (hpl === null) { loadHpl(); return `<section class="panel hpl"><p class="muted">Loading the league…</p></section>`; }
    if (!hpl.available) return '';
    const logo = (name, remote, size = 28) => {
      const src = hplLogo(name, remote);
      return src ? `<img class="hpl-logo" src="${esc(src)}" alt="" width="${size}" height="${size}" loading="lazy">` : `<span class="hpl-logo ph" style="width:${size}px;height:${size}px">${esc((name || '?').slice(0, 2))}</span>`;
    };
    const seg = [['table', 'Table'], ['results', 'Fixtures'], ['leaders', 'Leaders']].map(([id, label]) =>
      `<button class="seg-btn ${view === id ? 'on' : ''}" data-action="hpl-view" data-id="${id}">${label}</button>`).join('');
    let body = '';
    if (view === 'table') {
      const rows = (hpl.pointsTable || []).filter(r => r.round === (hpl.pointsTable[0] || {}).round);
      body = rows.length ? `<div class="table-wrap"><table class="sheet-table hpl-table">
          <thead><tr><th>#</th><th class="hpl-team-col">Team</th><th>P</th><th>W</th><th>L</th><th>T</th><th>NR</th><th>Pts</th><th>NRR</th><th>Form</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr class="hpl-open ${isUs(r.team) ? 'us' : ''}" data-action="hpl-team" data-team="${esc(r.team)}" data-logo="${esc(r.logo || '')}" title="See the ${esc(titleCase(r.team))} squad"><td>${i + 1}</td>
            <td class="hpl-team-col"><span class="hpl-team">${logo(r.team, r.logo)}<strong>${esc(titleCase(r.team))}</strong></span></td>
            <td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.tie}</td><td>${r.noResult}</td><td class="strong">${r.points}</td><td>${esc(r.nrr)}</td>
            <td><span class="hpl-form">${(r.form || []).slice(-5).map(f => `<i class="f-${esc(String(f).toLowerCase())}">${esc(f)}</i>`).join('') || '—'}</span></td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="muted">The table appears once matches are played.</p>';
    } else if (view === 'results') {
      const all = hpl.results || [];
      const card = m => {
        const when = m.start ? new Date(m.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
        const won = t => m.result && m.result.toUpperCase().startsWith((t.name || '').toUpperCase());
        const side = t => `<div class="hpl-side hpl-open ${won(t) ? 'won' : ''} ${isUs(t.name) ? 'us' : ''}" data-action="hpl-team" data-team="${esc(t.name)}" data-logo="${esc(t.logo || '')}" title="See the squad">
            ${logo(t.name, t.logo, 34)}<strong>${esc(titleCase(t.name))}</strong>
            <span class="hpl-score">${t.runs == null ? '—' : `${t.runs}/${t.wickets}`}<small>${t.overs ? `(${esc(t.overs)} ov)` : ''}</small></span></div>`;
        const done = !m.live && (/complete/i.test(m.status) || !!m.result);
        return `<article class="hpl-match">
          <header><span class="day-kind">${esc(m.title)}</span>${m.live ? '<span class="hpl-live">LIVE</span>' : `<span class="muted">${esc(m.status)}</span>`}</header>
          <p class="muted hpl-when">${esc([when, m.ground].filter(Boolean).join(' · '))}</p>
          ${(m.teams || []).map(side).join('')}
          ${m.result ? `<p class="hpl-result">${esc(m.result)}</p>` : ''}
          <footer>${m.playerOfMatch ? `<span>${icon('<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>', 14)} Player of the match: <strong>${esc(m.playerOfMatch)}</strong></span>` : '<span></span>'}
            <button class="btn btn-ghost small" data-action="hpl-match" data-id="${esc(m.id)}">${done ? 'Full scorecard' : 'Match details'}</button></footer>
        </article>`;
      };
      const isDone = m => !m.live && (/complete/i.test(m.status) || !!m.result);
      const coming = all.filter(m => !isDone(m)).sort((a, b) => String(a.start).localeCompare(String(b.start)));
      const finished = all.filter(isDone);
      const group = (title, list) => list.length ? `<h4 class="fx-group">${title} <span>${list.length}</span></h4><div class="hpl-results">${list.map(card).join('')}</div>` : '';
      body = all.length ? `${group('Live & upcoming', coming)}${group('Results', finished)}` : '<p class="muted">No fixtures yet.</p>';
    } else {
      const col = (title, list) => `<div class="hpl-lead"><h4>${title}</h4>${(list || []).length ? `<ol>${list.map(l => `<li class="${isUs(l.team) ? 'us' : ''}">
          <span><strong>${esc(l.name)}</strong><small>${esc(titleCase(l.team))}</small></span><b>${esc(l.value)}</b></li>`).join('')}</ol>` : '<p class="muted">—</p>'}</div>`;
      body = `<div class="hpl-leaders">${col('Most runs', hpl.leaders && hpl.leaders.batting)}${col('Most wickets', hpl.leaders && hpl.leaders.bowling)}${col('Fielding', hpl.leaders && hpl.leaders.fielding)}</div>`;
    }
    const ago = hpl.updatedAt ? Math.max(0, Math.round((Date.now() - new Date(hpl.updatedAt)) / 60000)) : null;
    return `<section class="panel hpl">
      <div class="hpl-head">
        <span class="hpl-title">${hpl.logo ? `<img class="hpl-logo big" src="${esc(hpl.logo)}" alt="">` : ''}<span><span class="day-kind">${archive ? esc(archive.name) : 'HPL live'}</span><h3>${esc(hpl.title)}</h3></span></span>
        <div class="hpl-controls">
          ${only ? '' : `<div class="seg hpl-seg">${seg}</div>`}
          ${liveAdmin() ? `<button class="icon-btn hpl-refresh ${hplRefreshing ? 'spinning' : ''}" data-action="hpl-refresh" ${hplRefreshing ? 'disabled' : ''}
            title="Get the latest from ${leagueSite()}" aria-label="Refresh league results">${icon('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>', 18)}</button>` : ''}
        </div>
      </div>
      ${body}
      ${liveAdmin() && scorecardReport.length ? `<div class="hpl-cards">${scorecardReport.map(c => `<p class="hpl-card ${esc(c.status)}"><strong>${esc(c.match)}</strong> · ${esc(c.message)}${c.sample ? `<details><summary>What the scorecard page looked like</summary><pre>${esc(c.sample)}</pre></details>` : ''}</p>`).join('')}</div>` : ''}
      <p class="hpl-source">From <a href="${esc(hpl.source)}" target="_blank" rel="noopener">${leagueSite()}</a>${ago != null ? ` · updated ${ago < 1 ? 'just now' : ago === 1 ? '1 min ago' : ago + ' min ago'}` : ''}</p>
    </section>`;
  }

  // A league match inside the app: the scoreboard from the league feed, and (when the Red Falcons played) our own
  // batting, bowling and fielding tables from the stats we record. Nothing here opens another website.
  // ---------- Matches for players: our matches (with the Playing XI or XII) and trainings, view only, no money ----------
  function viewGames() {
    const all = C.matches(state).filter(m => !m.test);
    const upcoming = all.filter(m => !m.finished).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    const played = all.filter(m => m.finished).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const chip = (p, n, extra = '') => `<li class="gx-p ${extra}"><span class="gx-n">${n}</span>${avatar(p, 30)}
        <span class="gx-name"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span><span class="lu-tags">${roleTags(p)}${extra === 'twelfth' ? '<span class="lu-tag twelfth">12th</span>' : ''}</span></li>`;
    const card = m => {
      const xi = battingOrderOf(m.id);
      const twelfth = findPlayer(state.twelfth[m.id]);
      const show = m.finished ? xi.length > 0 : xiPublic(m);
      const status = m.finished ? (resultChip(m) || '<span class="res-chip">Played</span>') : '<span class="res-chip up">Upcoming</span>';
      const when = [formatMatchDate(m.date) + (m.date && m.time ? ', ' + fmtClock(m.time) : ''), m.venue].filter(Boolean).join(' · ');
      return `<article class="gx-card ${m.finished ? 'done' : 'next'}">
        <header class="gx-head">
          <div><span class="day-kind">${esc(m.label)}</span>
            <h3>Red Falcons <span class="gx-v">v</span> ${m.opponent ? esc(m.opponent) : 'TBC'}</h3>
            <p class="muted">${esc(when) || 'Date to be confirmed'}</p></div>
          <span class="gx-right">${teamLogo(m.opponent) ? `<img class="gx-logo" src="${teamLogo(m.opponent)}" alt="">` : ''}${status}</span>
        </header>
        ${show ? `<h4 class="gx-sub">Playing ${twelfth ? 'XII' : 'XI'} <span class="muted">${m.finished ? 'batting order' : 'announced'}</span></h4>
          <ol class="gx-list">${xi.map((p, i) => chip(p, i + 1)).join('')}${twelfth ? chip(twelfth, 12, 'twelfth') : ''}</ol>`
          : `<p class="gx-wait">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 16)} Playing XI not announced yet.</p>`}
        <div class="gx-foot"><button class="btn btn-ghost small" data-action="open-scorecard" data-id="${esc(m.id)}">${m.finished ? 'Scorecard' : 'Match details'} ›</button></div>
      </article>`;
    };
    const trainings = C.days(state).filter(d => d.type === 'training');
    const tRow = t => {
      const came = state.players.filter(p => p.att[t.id]);
      return `<li class="gx-train"><div class="gx-train-head"><strong>${esc(t.label)}</strong><span class="muted">${came.length} came</span></div>
        ${t.desc ? `<p class="muted">${esc(t.desc)}</p>` : ''}
        ${came.length ? `<div class="gx-came">${came.map(p => `<span class="gx-who">${avatar(p, 22)}${esc(p.name)}</span>`).join('')}</div>` : ''}</li>`;
    };
    return `${pageHead('Matches', 'Our matches, Playing XIs and trainings. View only.')}
      ${upcoming.length ? `<section class="panel"><div class="panel-head"><h3>Upcoming</h3></div><div class="gx-grid">${upcoming.map(card).join('')}</div></section>` : ''}
      <section class="panel"><div class="panel-head"><h3>Played <span class="muted">${played.length}</span></h3><p>Tap Scorecard for the full card.</p></div>
        ${played.length ? `<div class="gx-grid">${played.map(card).join('')}</div>` : '<p class="muted">No matches played yet.</p>'}</section>
      <section class="panel"><div class="panel-head"><h3>Trainings <span class="muted">${trainings.length}</span></h3></div>
        ${trainings.length ? `<ul class="gx-trains">${trainings.slice().reverse().map(tRow).join('')}</ul>` : '<p class="muted">No trainings yet.</p>'}</section>`;
  }

  // ---------- Tournament tab: every fixture and result of the league, each with its full scorecard ----------
  let tourView = 'fixtures';
  const hplCards = {};                        // match id -> scorecard from /api/hpl/matches/{id}/scorecard (or { loading })

  async function loadHplCard(id) {
    if (hplCards[id] && (hplCards[id].loading || (hplCards[id].available && hplCards[id].finished))) return;
    hplCards[id] = { loading: true };
    try { hplCards[id] = await api('GET', archive ? leaguePath(`/scorecards/${encodeURIComponent(id)}`) : `/api/hpl/matches/${encodeURIComponent(id)}/scorecard`); }
    catch (e) { hplCards[id] = { available: false, message: 'Couldn’t load the scorecard. Try again in a minute.' }; }
    if (sheet && sheet.type === 'hpl-match' && String(sheet.id) === String(id)) render();
  }

  function viewTournament() {
    const guestNote = isGuest() ? `<section class="panel guest-note">${icon(PERSON_ICON, 22)}
        <div><strong>Welcome, ${esc((session.name || '').split(' ')[0] || 'there')}!</strong>
        <small>You’re signed in as a guest: follow the league here and make your profile. If you play for Red Falcons, the admin will link your account to the squad.</small></div></section>` : '';
    const head = guestNote + pageHead('Tournament', hpl && hpl.available ? `${esc(hpl.title)} · every fixture and result, with full scorecards` : `Fixtures, results and scorecards from ${leagueSite()}`);
    if (hpl === null) { loadHpl(); return `${head}<section class="panel"><p class="muted">Loading the league…</p></section>`; }
    if (!hpl.available) return `${head}<section class="panel"><p class="muted">${archive ? 'No tournament table was kept for this season.'
      : !state.settings.leagueUrl ? (isAdmin() ? 'Add this season’s tournament page from Zooter in Settings → Preferences, and the table, fixtures and scorecards appear here.' : 'The tournament table appears here once the league starts.')
      : 'The league isn’t available right now.'}</p></section>`;
    const seg = `<div class="seg tour-seg">${[['fixtures', 'Fixtures'], ['table', 'Table'], ['leaders', 'Leaders']].map(([id, label]) =>
      `<button class="seg-btn ${tourView === id ? 'on' : ''}" data-action="tour-view" data-id="${id}">${label}</button>`).join('')}</div>`;
    if (tourView !== 'fixtures') return head + seg + hplPanel(tourView === 'table' ? 'table' : 'leaders');
    const logo = (t, size = 30) => {
      const src = hplLogo(t.name, t.logo);
      return src ? `<img class="hpl-logo" src="${esc(src)}" alt="" width="${size}" height="${size}" loading="lazy">` : `<span class="hpl-logo ph" style="width:${size}px;height:${size}px">${esc((t.name || '?').slice(0, 2))}</span>`;
    };
    const all = (hpl.results || []).slice();
    const done = m => !m.live && (/complete/i.test(m.status) || !!m.result);
    // A match from an earlier day that never finished on the league's site (left at "toss done", say) is a past one, not upcoming.
    const today = new Date().toLocaleDateString('en-CA');
    const stale = m => !done(m) && !m.live && m.start && String(m.start).slice(0, 10) < today;
    const upcoming = all.filter(m => !done(m) && !stale(m)).sort((a, b) => String(a.start).localeCompare(String(b.start)));
    const results = all.filter(m => done(m) || stale(m)).sort((a, b) => String(b.start).localeCompare(String(a.start)));
    const row = m => {
      const when = m.start ? new Date(m.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
      const won = t => m.result && m.result.toUpperCase().startsWith((t.name || '').toUpperCase());
      const side = t => `<span class="tf-team ${won(t) ? 'won' : ''} ${isUs(t.name) ? 'us' : ''}">${logo(t)}<strong>${esc(titleCase(t.name))}</strong>
          <b>${t.runs == null || (!done(m) && !m.live) ? '' : `${t.runs}/${t.wickets}`}<small>${t.overs && (done(m) || m.live) ? ` (${esc(t.overs)})` : ''}</small></b></span>`;
      return `<button class="tf-row ${(m.teams || []).some(t => isUs(t.name)) ? 'ours' : ''}" data-action="hpl-match" data-id="${esc(m.id)}">
          <span class="tf-meta"><span>${esc((m.title || '').replace(/^HPL - /, ''))}</span>${m.live ? '<span class="hpl-live">LIVE</span>' : `<span class="muted">${esc(when)}</span>`}</span>
          ${(m.teams || []).map(side).join('')}
          <span class="tf-foot">${m.result ? esc(m.result) : m.live ? 'In progress' : stale(m) ? 'No result' : esc(m.ground || 'Not played yet')}<span class="tf-go">${done(m) || m.live ? 'Scorecard ›' : 'Details ›'}</span></span>
        </button>`;
    };
    return `${head}${seg}
      ${upcoming.length ? `<section class="panel"><div class="panel-head"><h3>Upcoming</h3></div><div class="tf-list">${upcoming.map(row).join('')}</div></section>` : ''}
      <section class="panel"><div class="panel-head"><h3>Results <span class="muted">${results.length}</span></h3><p>Tap a match for its full scorecard.</p></div>
        ${results.length ? `<div class="tf-list">${results.map(row).join('')}</div>` : '<p class="muted">No results yet.</p>'}</section>
      ${upcoming.length ? '' : `<p class="muted tf-note">New fixtures appear here as soon as the league adds them on ${leagueSite()}.</p>`}`;
  }

  // One innings of a league scorecard (Zooter or Crickslab): batting, extras and total, fall of wickets, did not bat, then bowling.
  function hplInnings(inn) {
    const us = isUs(inn.team);
    return `<div class="tsc ${us ? 'us' : ''}">
      <div class="sc-title"><h3>${esc(titleCase(inn.team))} <small>${esc(inn.title)}</small></h3><strong>${inn.runs}/${inn.wickets} <small>(${esc(inn.overs)} ov)</small></strong></div>
      <div class="table-wrap"><table class="sc-table">
        <thead><tr><th class="sc-name">Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
        <tbody>${(inn.batting || []).map(b => `<tr><td class="sc-name"><strong>${esc(titleCase(b.name))}${b.out ? '' : '*'}</strong><small>${esc(b.how)}</small></td>
          <td class="sc-main">${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td><td>${esc(b.sr)}</td></tr>`).join('')}
          <tr class="sc-extras"><td class="sc-name">Extras</td><td class="sc-main">${inn.extras}</td><td colspan="4">${inn.extrasDetail ? `(${esc(inn.extrasDetail)})` : ''}</td></tr>
          <tr class="sc-total"><td class="sc-name">Total</td><td class="sc-main">${inn.runs}</td><td colspan="4">${inn.wickets} wkts · ${esc(inn.overs)} overs${inn.runRate ? ` · RR ${esc(inn.runRate)}` : ''}</td></tr></tbody>
      </table></div>
      ${(inn.didNotBat || []).length ? `<p class="sc-dnb"><strong>Did not bat:</strong> ${inn.didNotBat.map(n => esc(titleCase(n))).join(', ')}</p>` : ''}
      ${(inn.fallOfWickets || []).length ? `<p class="sc-dnb"><strong>Fall of wickets:</strong> ${inn.fallOfWickets.map(esc).join(', ')}</p>` : ''}
      <div class="table-wrap"><table class="sc-table">
        <thead><tr><th class="sc-name">Bowler ${inn.bowlingTeam ? `<small>${esc(titleCase(inn.bowlingTeam))}</small>` : ''}</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th><th>WD</th><th>NB</th></tr></thead>
        <tbody>${(inn.bowling || []).map(b => `<tr><td class="sc-name"><strong>${esc(titleCase(b.name))}</strong></td><td>${esc(b.overs)}</td><td>${b.maidens}</td><td>${b.runs}</td>
          <td class="sc-main">${b.wickets}</td><td>${esc(b.econ)}</td><td>${b.wides}</td><td>${b.noBalls}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  function sheetHplMatch() {
    const m = (hpl && hpl.results || []).find(x => String(x.id) === String(sheet.id));
    if (!m) return '';
    const teams = m.teams || [];
    const us = teams.find(t => isUs(t.name));
    const other = teams.find(t => !isUs(t.name)) || teams[1];
    const done = !m.live && (/complete/i.test(m.status) || !!m.result);
    const when = m.start ? new Date(m.start).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '';
    const logoOf = (t, size) => {
      const src = hplLogo(t.name, t.logo);
      return src ? `<img class="hpl-logo" src="${esc(src)}" alt="" width="${size}" height="${size}">` : `<span class="hpl-logo ph" style="width:${size}px;height:${size}px">${esc((t.name || '?').slice(0, 2))}</span>`;
    };
    const won = t => m.result && m.result.toUpperCase().startsWith((t.name || '').toUpperCase());
    const board = teams.map(t => `<div class="sc-side ${won(t) ? 'won' : ''} ${isUs(t.name) ? 'us' : ''}">${logoOf(t, 44)}
        <span class="sc-side-name"><strong>${esc(titleCase(t.name))}</strong>${won(t) ? '<small>Winner</small>' : ''}</span>
        <span class="sc-side-score">${t.runs == null ? '—' : `${t.runs}/${t.wickets}`}<small>${t.overs ? `(${esc(t.overs)} ov)` : ''}</small></span></div>`).join('');
    // The same match in our own records: matched on the opponent's name.
    const ours = us && other ? C.matches(state).find(x => !x.test && teamKey(x.opponent) && (teamKey(x.opponent) === teamKey(other.name) || teamKey(other.name).includes(teamKey(x.opponent)) || teamKey(x.opponent).includes(teamKey(other.name)))) : null;
    let own = '';
    const card = hplCards[m.id];
    if (!card && (done || m.live)) loadHplCard(m.id);
    if (card && card.available && (card.innings || []).length) {
      own = `<div class="sc tsc-all">${card.innings.map(hplInnings).join('')}
        <p class="hpl-source">Scorecard from <a href="${esc(card.source)}" target="_blank" rel="noopener">${esc(card.site || (/crickslab\.com/.test(card.source || '') ? 'Crickslab' : leagueSite()))}</a></p></div>`;
    } else if ((done || m.live) && (!card || card.loading)) {
      own = '<p class="muted center sc-note">Loading the full scorecard…</p>';
    } else if (card && card.available === false && !us) {
      own = `<p class="muted sc-note">${esc(card.message)}</p>`;
    } else if (us) {
      const src = ours && scorecardSource(ours);
      const real = src && !src.sample;
      if (ours && real && statsVisible() && statsMatchVisible(ours)) {
        own = `<div class="sc"><p class="sc-from">Red Falcons batting, bowling and fielding — from our own match records (${esc(ours.label)}).</p>${ourInnings(ours, src)}</div>`;
      } else if (ours && real) {
        own = '<p class="muted sc-note">Our batting and bowling details haven’t been shared with players yet.</p>';
      } else {
        own = `<p class="muted sc-note">Our batting and bowling tables appear here once the stats for this match are added${ours ? '' : ' — set the opponent’s name on the match in Days so it can be matched'}.</p>`;
      }
    } else {
      own = '<p class="muted sc-note">The full scorecard appears here once the match has been played.</p>';
    }
    return `<header class="sheet-head">
        <div><span class="day-kind">${esc(m.title)} ${m.live ? '<span class="hpl-live">LIVE</span>' : ''}</span>
          <h2>${teams.map(t => esc(titleCase(t.name))).join(' v ')}</h2>
          <p class="muted">${esc([when, m.ground].filter(Boolean).join(' · '))}</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body sc">
        <div class="sc-board">${board}</div>
        ${m.result ? `<p class="hpl-result sc-result">${esc(m.result)}</p>` : `<p class="muted center">${m.live ? 'The match is in progress.' : done ? '' : 'Not played yet.'}</p>`}
        ${m.playerOfMatch ? `<p class="sc-pom">${icon('<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>', 16)} Player of the match: <strong>${esc(m.playerOfMatch)}</strong></p>` : ''}
        ${own}
        <div class="sc-teams">${teams.map(t => `<button class="btn btn-ghost small" data-action="hpl-team" data-team="${esc(t.name)}" data-logo="${esc(t.logo || '')}">${esc(titleCase(t.name))} squad</button>`).join('')}</div>
      </div>`;
  }

  // ---------- HPL team squads: tap a team to see its players ----------
  let hplSquads = null;                       // [{ key, team, players: ["Name (c) - Batsman", …], updatedAt }]
  let squadDraft = null;                      // the admin's text while editing the open team's squad

  async function loadSquads() {
    try { hplSquads = await api('GET', leaguePath('/squads')); } catch { hplSquads = hplSquads || []; }
    if (sheet && sheet.type === 'hpl-team') render();
  }

  const teamKey = n => String(n || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // "Ali Khan (c) - Batsman" → { name: 'Ali Khan', role: 'Batsman', tags: ['c'] }. (wk) and (vc) work too.
  function squadLine(line) {
    const tags = [];
    let s = String(line).replace(/\(([a-z&\s]+)\)|†/gi, (all, t) => {
      (t || 'wk').toLowerCase().split(/\s*&\s*|\s+/).filter(x => ['c', 'vc', 'wk'].includes(x)).forEach(x => tags.includes(x) || tags.push(x));
      return ' ';
    });
    const [name, ...rest] = s.split(/\s+[-–—|]\s+|\s*,\s*/);
    return { name: name.replace(/\s+/g, ' ').trim(), role: rest.join(', ').trim(), tags };
  }

  const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const squadTags = tags => tags.map(t => `<span class="lu-tag ${t}">${t.toUpperCase()}</span>`).join('');

  function sheetHplTeam() {
    const name = sheet.team;
    const key = teamKey(name);
    const us = isUs(name);
    const table = (hpl && hpl.pointsTable || []).filter(r => r.round === ((hpl.pointsTable || [])[0] || {}).round);
    const pos = table.findIndex(r => teamKey(r.team) === key);
    const row = table[pos];
    const src = hplLogo(name, (row && row.logo) || sheet.logo);
    const logo = src ? `<img class="hpl-logo sq-logo" src="${esc(src)}" alt="" width="56" height="56">` : `<span class="hpl-logo ph sq-logo">${esc(initials(name))}</span>`;

    const tile = (label, value) => `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`;
    const tiles = row ? `<div class="prof-tiles sq-tiles">${tile('Position', pos + 1)}${tile('Played', row.played)}${tile('Won', row.won)}${tile('Lost', row.lost)}${tile('Points', row.points)}${tile('NRR', esc(row.nrr))}</div>` : '';

    const games = (hpl && hpl.results || []).filter(m => (m.teams || []).some(t => teamKey(t.name) === key));
    const gamesHtml = games.length ? `<h3 class="sub">Matches</h3><ul class="sq-games">${games.map(m => {
        const [a, b] = (m.teams || []).slice().sort((x, y) => (teamKey(y.name) === key) - (teamKey(x.name) === key));
        const sc = t => t.runs == null ? '—' : `${t.runs}/${t.wickets}`;
        const won = m.result && teamKey(m.result).startsWith(key);
        const done = /completed/i.test(m.status || '');
        return `<li><span class="sq-res ${!done ? 'up' : won ? 'w' : 'l'}">${!done ? (m.live ? 'LIVE' : '•') : won ? 'W' : 'L'}</span>
          <span class="sq-vs"><strong>v ${esc(titleCase(b ? b.name : ''))}</strong><small>${esc(m.result || m.status || '')}</small></span>
          <span class="sq-score">${sc(a)}${b ? ` <small>v ${sc(b)}</small>` : ''}</span></li>`;
      }).join('')}</ul>` : '';

    const stars = [];
    const lead = hpl && hpl.leaders || {};
    [['batting', 'runs'], ['bowling', 'wkts'], ['fielding', '']].forEach(([k]) => (lead[k] || []).forEach(l => {
      if (teamKey(l.team) === key) stars.push({ name: l.name, value: l.value, label: l.label || k });
    }));
    const starsHtml = stars.length ? `<h3 class="sub">In the league leaders</h3><ul class="sq-stars">${stars.map(s =>
      `<li><strong>${esc(s.name)}</strong><span>${esc(s.value)} <small>${esc(s.label)}</small></span></li>`).join('')}</ul>` : '';

    let squadHtml;
    if (us) {
      const squad = state.players.filter(C.inTournament);
      squadHtml = `<h3 class="sub first">Squad <span class="muted">${squad.length} players</span></h3>
        <ul class="lu-list squad">${squad.map(p => `<li class="lu-row">
          ${avatar(p, 40)}<span class="lu-name"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span>
          <span class="lu-tags">${roleTags(p)}</span></li>`).join('')}</ul>`;
    } else if (liveAdmin() && squadDraft !== null) {
      squadHtml = `<h3 class="sub first">Edit squad</h3>
        <p class="muted sq-hint">One player per line. Add a role after a dash, and (c), (vc) or (wk) for captain, vice-captain and keeper — e.g. <code>Ali Khan (c) - Batsman</code>.</p>
        <textarea class="field textarea sq-text" rows="12" maxlength="2400" placeholder="Ali Khan (c) - Batsman&#10;Bilal Ahmed (wk) - Wicket-keeper&#10;Hamza - Bowler" data-input="squad-text" data-focus="squad-text" aria-label="Squad">${esc(squadDraft)}</textarea>
        <div class="settings-actions">
          <button class="btn btn-primary" data-action="squad-save">Save squad</button>
          <button class="btn btn-ghost" data-action="squad-cancel">Cancel</button>
        </div>`;
    } else if (hplSquads === null) {
      squadHtml = `<h3 class="sub first">Squad</h3><p class="muted">Loading…</p>`;
    } else {
      const saved = hplSquads.find(s => s.key === key);
      const list = saved ? saved.players.map(squadLine).filter(p => p.name) : [];
      const edit = liveAdmin() ? `<button class="btn btn-ghost small" data-action="squad-edit">${list.length ? 'Edit squad' : 'Add squad'}</button>` : '';
      squadHtml = list.length ? `<h3 class="sub first sq-head"><span>Squad <span class="muted">${list.length} players</span></span>${edit}</h3>
        <ul class="lu-list squad">${list.map(p => `<li class="lu-row">
          <span class="avatar ph sq-ini" style="--s:40px">${esc(initials(p.name))}</span>
          <span class="lu-name"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span>
          <span class="lu-tags">${squadTags(p.tags)}</span></li>`).join('')}</ul>`
        : `<h3 class="sub first">Squad</h3><div class="sq-empty">${icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 26)}
            <p>${isAdmin() ? 'No squad yet. Paste it in once and everyone will see it.' : 'The squad hasn’t been added yet.'}</p>${edit}</div>`;
    }

    return `<header class="sheet-head">
        <div class="sq-title">${logo}<span><span class="day-kind">${us ? 'Our team' : 'HPL team'}</span><h2>${esc(titleCase(name))}</h2></span></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body lu">${squadHtml}${tiles ? `<h3 class="sub">League</h3>${tiles}` : ''}${gamesHtml}${starsHtml}</div>`;
  }

  // News is per season: the current season's, or the open archived season's.
  async function loadNews() {
    const want = archive && archive.id;
    let got;
    try { got = await api('GET', '/api/news' + (want ? '?season=' + encodeURIComponent(want) : '')); } catch { got = news || []; }
    if ((archive && archive.id) !== want) return; // switched season meanwhile
    news = got;
    if (tab === 'news') render();
  }

  // Plain text to HTML: blank lines split paragraphs, "1. …" lines become a numbered list, and a
  // "Heading: text" list item gets its heading in bold.
  function newsBody(text) {
    const blocks = [];
    let list = null;
    String(text || '').split('\n').forEach(raw => {
      const line = raw.trim();
      const item = /^\d+[.)]\s+(.*)$/.exec(line);
      if (item) {
        if (!list) { list = []; blocks.push({ list }); }
        const m = /^([^:]{2,40}):\s+(.*)$/.exec(item[1]);
        list.push(m ? `<strong>${esc(m[1])}:</strong> ${esc(m[2])}` : esc(item[1]));
        return;
      }
      list = null;
      if (line) blocks.push({ p: esc(line) });
    });
    return blocks.map(b => b.list ? `<ol class="news-list">${b.list.map(x => `<li>${x}</li>`).join('')}</ol>` : `<p>${b.p}</p>`).join('');
  }

  // The squad player a post is about, when they have a profile picture.
  const newsPlayer = n => { const p = n.playerId && (state.players || []).find(x => x.id === n.playerId); return p && p.photoAt ? p : null; };

  function newsEditor() {
    const d = newsDraft;
    return `<section class="panel news-editor">
      <div class="panel-head"><h3>${d.id ? 'Edit news' : 'New post'}</h3><p class="muted">Lines starting “1.”, “2.” … become a numbered list; “Heading: text” makes the heading bold.</p></div>
      <div class="news-ai">
        <label for="news-brief"><strong>${icon('<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>', 16)} Write it for me</strong>
          <small class="muted">Say what the news is for; AI writes a draft below for you to check and edit.</small></label>
        <textarea id="news-brief" class="field textarea" rows="2" maxlength="1000" placeholder="e.g. Well played on Saturday against Rage Rovers, next match is Tuesday, nets on Friday at 7"
          data-input="news-brief" data-focus="news-brief">${esc(d.brief || '')}</textarea>
        <button class="btn btn-gold small" data-action="news-generate" ${d.generating ? 'disabled' : ''}>${d.generating ? 'Writing…' : 'Generate'}</button>
      </div>
      <div class="news-form">
        <input class="field" type="text" maxlength="120" placeholder="Title" value="${esc(d.title)}" data-input="news-title" data-focus="news-title" aria-label="Title">
        <input class="field" type="text" maxlength="30" placeholder="Tag (e.g. Rules, Fixtures)" value="${esc(d.tag)}" list="news-tags" data-input="news-tag" data-focus="news-tag" aria-label="Tag">
        <datalist id="news-tags"><option value="Rules"><option value="Fixtures"><option value="Team"><option value="Results"><option value="League"></datalist>
        <textarea class="field textarea news-text" maxlength="8000" placeholder="Write the news…" data-input="news-body" data-focus="news-body" aria-label="Text">${esc(d.body)}</textarea>
        <label class="trust-row news-pin"><input type="checkbox" ${d.pinned ? 'checked' : ''} data-input="news-pinned"> Pin to the top</label>
        <div class="settings-actions">
          <button class="btn btn-primary" data-action="news-save">${d.id ? 'Save changes' : 'Publish'}</button>
          <button class="btn btn-ghost" data-action="news-cancel">Cancel</button>
        </div>
      </div>
    </section>`;
  }

  function viewNews() {
    if (news === null) loadNews();
    const admin = isAdmin();
    const posts = news || [];
    const fmtWhen = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const card = n => `<article class="panel news-card ${n.pinned ? 'pinned' : ''}">
      <header class="news-head">
        <div class="news-meta">
          ${n.pinned ? `<span class="news-pinned">${icon('<path d="M12 17v5"/><path d="M9 10.76V6h6v4.76l2 3.24H7z"/><path d="M8 6h8"/>', 13)} Pinned</span>` : ''}
          ${n.tag ? `<span class="news-tag">${esc(n.tag)}</span>` : ''}
          <span class="muted">${esc(fmtWhen(n.createdAt))}${n.updatedAt && n.updatedAt.slice(0, 16) !== n.createdAt.slice(0, 16) ? ' · edited' : ''}</span>
        </div>
        ${admin ? `<span class="news-admin">
          <button class="btn btn-ghost small news-pin-btn ${n.pinned ? 'on' : ''}" data-action="news-pin" data-id="${esc(n.id)}" aria-pressed="${n.pinned}"
            title="${n.pinned ? 'Unpin: stop keeping this at the top' : 'Pin to the top'}">${icon('<path d="M12 17v5"/><path d="M9 10.76V6h6v4.76l2 3.24H7z"/><path d="M8 6h8"/>', 16)} ${n.pinned ? 'Unpin' : 'Pin'}</button>
          <button class="btn btn-ghost small" data-action="news-edit" data-id="${esc(n.id)}">Edit</button>
          <button class="icon-btn danger" data-action="news-delete" data-id="${esc(n.id)}" aria-label="Delete ${esc(n.title)}">${X_ICON}</button>
        </span>` : ''}
      </header>
      ${newsPlayer(n) ? `<div class="news-photo">${avatar(newsPlayer(n), 120)}</div>` : ''}
      ${n.image ? `<a class="news-image" href="${esc(n.image)}" target="_blank" rel="noopener"><img src="${esc(n.image)}" alt="" loading="lazy"></a>` : ''}
      <h3 class="news-title">${esc(n.title)}</h3>
      <div class="news-body">${newsBody(n.body)}</div>
      <div class="news-share"><button class="btn btn-whatsapp small" data-action="news-share" data-id="${esc(n.id)}">${WA_ICON} Share as image</button></div>
    </article>`;
    return `${pageHead('News', 'League rules and team updates.',
        liveAdmin() && !newsDraft ? `<button class="btn btn-primary" data-action="news-new">${icon('<path d="M12 5v14M5 12h14"/>', 18)} Add news</button>` : '')}
      ${admin && newsDraft && !newsDraft.id ? newsEditor() : ''}
      <div class="news-feed">
        ${news === null ? '<p class="muted">Loading…</p>' : posts.length ? posts.map(n => admin && newsDraft && newsDraft.id === n.id ? newsEditor() : card(n)).join('')
          : `<div class="empty st-empty"><p>No news yet.${admin ? ' Add the first post.' : ''}</p></div>`}
      </div>`;
  }

  function viewAnnounce() {
    const d = annDraft;
    const realMatches = C.matches(state).filter(m => !m.test);
    const when = a => a.status === 'scheduled' ? `for ${esc(new Date(a.sendAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}` : `${ago(a.sendAt || a.createdAt)}`;
    const item = a => {
      const m = a.matchId ? realMatches.find(x => x.id === a.matchId) : null;
      const mine = realAdmin() || a.author === session.name;
      return `<article class="note-card ${a.status === 'scheduled' ? 'is-scheduled' : ''}">
        <div class="note-head"><strong>${esc(a.title)}</strong>
          <small><span class="ann-status ${a.status}">${a.status === 'scheduled' ? 'Scheduled' : 'Sent'}</span> ${when(a)} · by ${esc(a.author || 'Admin')}</small></div>
        <p class="note-detail">${esc(a.body)}</p>
        ${a.action === 'kit' ? `<span class="ann-chip">Shirt sizes · ${state.players.filter(pl => pl.kitAt && pl.kitAt >= a.createdAt).length} of ${state.players.length} answered</span>` : ''}
        ${a.action === 'profile' ? `<span class="ann-chip">Profile request · ${state.players.filter(pl => pl.profileAt && pl.profileAt >= a.createdAt).length} of ${state.players.length} done</span>` : ''}
        ${m ? `<span class="ann-chip">${m.label}${m.opponent ? ` · vs ${esc(m.opponent)}` : ''}</span>` : ''}
        <div class="note-actions">
          <button class="btn btn-ghost small" data-action="ann-duplicate" data-id="${esc(a.id)}">${COPY_ICON} Duplicate</button>
          ${mine ? `<button class="btn btn-ghost small" data-action="ann-delete" data-id="${esc(a.id)}">Delete</button>` : ''}
        </div></article>`;
    };
    return `
      ${pageHead('Announcements', 'Write a message for the team. It shows in everyone’s notifications, and goes to the phones that have notifications on.')}
      <section class="panel ann-composer" id="ann-composer">
        <div class="panel-head"><h3>New announcement</h3><p class="muted">Start from a template, or write your own. Pick a match to fill in its details.</p></div>
        <label class="ann-field"><span>About match <small class="muted">(optional)</small></span>
          <select class="field select" data-input="ann-match" data-focus="ann-match">
            <option value="">No particular match</option>
            ${realMatches.map(m => `<option value="${esc(m.id)}" ${d.matchId === m.id ? 'selected' : ''}>${esc(matchLine(m))}</option>`).join('')}
          </select></label>
        <div class="ann-templates"><span class="muted">Templates</span>
          ${ANN_TEMPLATES.filter(x => x.id !== 'kit' || shirtsOn()).map(x => `<button class="chip" data-action="ann-template" data-t="${x.id}">${x.label}</button>`).join('')}</div>
        <label class="ann-field"><span>Title</span>
          <input class="field" type="text" maxlength="80" value="${esc(d.title)}" placeholder="e.g. Match reminder" data-input="ann-title" data-focus="ann-title"></label>
        <label class="ann-field"><span>Message <small class="muted" id="ann-count">${d.body.length}/300</small></span>
          <textarea class="field" rows="4" maxlength="300" placeholder="What should the team know?" data-input="ann-body" data-focus="ann-body">${esc(d.body)}</textarea></label>
        ${d.action === 'kit' ? `<p class="ann-action-note">${icon('<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>', 16)} <span>Players who tap this open the shirt sheet: the size chart, jersey name and number. You see every answer under Kit sizes and get a notification as each one saves.</span>
          <button class="chip" data-action="ann-action-clear" title="Send as a plain message">Plain message</button></p>` : ''}
        ${d.action === 'profile' ? `<p class="ann-action-note">${icon(PERSON_PATH, 16)} <span>Players who tap this open the profile editor (photo, jersey, batting and bowling). You get a notification as each one saves.</span>
          <button class="chip" data-action="ann-action-clear" title="Send as a plain message">Plain message</button></p>` : ''}
        <div class="ann-when">
          <button class="tog ${d.later ? '' : 'on'}" data-action="ann-mode" data-later="0" aria-pressed="${!d.later}">Send now</button>
          <button class="tog ${d.later ? 'on' : ''}" data-action="ann-mode" data-later="1" aria-pressed="${d.later}">Send later</button>
          ${d.later ? `<input class="field" type="datetime-local" value="${esc(d.at)}" data-input="ann-at" data-focus="ann-at" aria-label="Send at">` : ''}
        </div>
        <div class="ann-actions">
          <button class="btn btn-gold" data-action="ann-send">${icon('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', 18)} ${d.later ? 'Schedule' : 'Send'}</button>
          <button class="btn btn-ghost" data-action="ann-clear">Clear</button>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Sent</h3><p class="muted">Duplicate one to reuse it, for example for the next match.</p></div>
        ${announcements === null ? '<p class="muted">Loading…</p>' : announcements.length ? announcements.map(item).join('') : '<p class="muted season-empty">Nothing sent yet.</p>'}
      </section>`;
  }

  // The admin's kit order: every player's shirt size, jersey name and number, with totals per size.
  function viewKit() {
    const list = state.players.filter(p => C.inTournament(p) && C.inShirt(p));
    const counts = SIZE_CHART.map(([sz, c, l]) => ({ sz, c, l, n: list.filter(p => p.shirtSize === sz).length }));
    const answered = list.filter(p => p.shirtSize).length;
    const rows = list.map((p, i) => `<tr>
        <td class="sticky">${i + 1}</td>
        <td class="sticky sticky-2 name-cell"><button class="pl-name" data-action="open-profile" data-id="${esc(p.id)}">${esc(p.name)}</button></td>
        <td><select class="field select kit-sel" data-input="shirt-size-set" data-id="${esc(p.id)}" aria-label="Shirt size for ${esc(p.name)}">
          <option value="">—</option>${SIZE_CHART.map(([sz]) => `<option value="${sz}" ${p.shirtSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}</select></td>
        <td><input class="field" type="text" maxlength="24" value="${esc(p.jerseyName)}" data-input="p-jersey-name" data-id="${esc(p.id)}" data-focus="kjn-${esc(p.id)}" aria-label="Jersey name for ${esc(p.name)}"></td>
        <td><input class="field kit-num" type="text" inputmode="numeric" maxlength="3" value="${esc(p.jersey)}" data-input="p-jersey" data-id="${esc(p.id)}" data-focus="kjx-${esc(p.id)}" aria-label="Jersey number for ${esc(p.name)}"></td>
        <td>${p.kitAt ? `<span class="prof-tag ok">${icon('<path d="M20 6 9 17l-5-5"/>', 13)} Answered</span>` : p.shirtSize ? '<span class="prof-tag todo">Set by you</span>' : '<span class="prof-tag todo">Waiting</span>'}</td></tr>`).join('');
    return `${pageHead('Kit sizes', 'Shirt sizes, jersey names and numbers for the order.',
        `<div class="share-row"><button class="btn btn-gold" data-action="kit-ask">${icon('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/>', 18)} Ask players for their sizes</button>
          <button class="btn btn-ghost" data-action="kit-copy">${COPY_ICON} Copy the list</button></div>`)}
      <section class="panel">
        <div class="panel-head"><h3>Size chart</h3><p class="muted">Chest × Length. ${answered} of ${list.length} players have a size.</p></div>
        <div class="size-totals">${counts.map(x => `<div class="size-tot ${x.n ? 'has' : ''}"><strong>${x.sz}</strong><small>${x.c} × ${x.l}</small><b>${x.n}</b></div>`).join('')}</div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Players</h3><p class="muted">You can fill in or change anyone’s details here. Players choose their own from the announcement.</p></div>
        ${list.length ? `<div class="table-wrap"><table class="sheet-table kit-table">
          <thead><tr><th class="sticky">#</th><th class="sticky sticky-2">Player</th><th>Size</th><th>Jersey name</th><th>No.</th><th>Status</th></tr></thead>
          <tbody>${rows}</tbody></table></div>` : '<p class="muted">No players yet.</p>'}
      </section>`;
  }

  let shirtUnpaidOnly = false;               // Shirt money: show only who hasn't sent their money yet

  // Who on an order hasn't sent their money yet.
  const unpaidOn = x => { const got = new Set(x.received || []); return x.players.map(id => findPlayer(id)).filter(p => p && !got.has(p.id)); };

  // The admin's tracker: for each order (a shirt), who on it has sent their money. It doesn't change balances.
  function viewShirtMoney() {
    const list = C.charges(state);
    const due = list.reduce((n, x) => n + unpaidOn(x).length, 0);
    const head = pageHead('Shirt money', 'Who has sent their money for the order.', list.length ? `<div class="share-row">
        <button class="btn ${shirtUnpaidOnly ? 'btn-primary' : 'btn-gold'}" data-action="shirt-unpaid" aria-pressed="${shirtUnpaidOnly}">
          ${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 18)} ${shirtUnpaidOnly ? 'Show everyone' : `Who hasn’t paid (${due})`}</button></div>` : '');
    if (!list.length) {
      return `${head}<section class="panel"><p class="muted">No orders yet. Add one (for example a shirt) under Money → Orders &amp; extra charges, and pick the players on it.</p>
        <button class="btn btn-gold" data-action="tab" data-tab="money">Go to Money</button></section>`;
    }
    return head + shirtBlock() + list.map(x => {
      const got = new Set(x.received || []);
      const people = x.players.map(id => findPlayer(id)).filter(Boolean);
      const amt = C.num(x.amount);
      const unpaid = unpaidOn(x);
      const shown = shirtUnpaidOnly ? unpaid : people;
      const rows = shown.map((p, i) => {
        const on = got.has(p.id);
        return `<div class="paid-line ${on ? 'on' : ''}">
          <span class="sr">${i + 1}</span>
          <span class="pl-namecell">${avatar(p, 30)}<button class="pl-name" data-action="open-profile" data-id="${esc(p.id)}">${esc(p.name) || '<em>Unnamed</em>'}</button></span>
          <button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-action="charge-received" data-id="${esc(x.id)}" data-player="${esc(p.id)}" aria-label="${esc(p.name)} has sent the money for ${esc(x.title || 'the order')}"><span></span></button>
          <span class="paid-state">${on ? 'Sent' : 'Not yet'}</span>
        </div>`;
      }).join('');
      return `<section class="panel">
        <div class="panel-head"><h3>${esc(x.title || 'Order')}${amt > 0 ? ` <span class="muted">${fmt(amt)} each</span>` : ''}</h3>
          <p class="muted">${got.size} of ${people.length} sent${amt > 0 ? ` · ${fmt(C.round2(amt * got.size))} of ${fmt(C.chargeTotal(state, x))} received` : ''}${unpaid.length ? ` · <strong class="neg">${unpaid.length} still to pay${amt > 0 ? ` (${fmt(C.round2(amt * unpaid.length))})` : ''}</strong>` : ''}</p>
          ${unpaid.length ? `<button class="btn btn-ghost small" data-action="shirt-copy-unpaid" data-id="${esc(x.id)}">${COPY_ICON} Copy reminder</button>` : ''}</div>
        ${shirtUnpaidOnly && people.length && !unpaid.length ? '<p class="muted">Everyone on this order has paid. 🎉</p>'
          : rows || '<p class="muted">Nobody is on this order yet. Pick the players under Money → Orders &amp; extra charges.</p>'}
      </section>`;
    }).join('');
  }

  function viewPolls() {
    return `${pageHead('Polls', 'Ask the team a quick question and see who answered.')}${pollsAdmin()}`;
  }

  const realMatchesById = id => id ? C.matches(state).find(m => m.id === id && !m.test) : null;

  // ---------- notifications (viewers and managers) ----------
  const newestFeed = () => (feed && feed.length ? feed[0].createdAt : '');
  const unreadCount = () => {
    if (!feed) return 0;
    const seen = readStore(FEED_SEEN_KEY);
    return seen == null ? 0 : feed.filter(n => n.createdAt > seen).length;
  };
  const markFeedSeen = () => { if (feed) writeStore(FEED_SEEN_KEY, newestFeed()); };

  // Fetches what the admin has announced; a new one pops up as a toast while the app is open.
  async function loadFeed() {
    // Guests (not linked to a player yet) have no team notifications.
    if (realAdmin() || isGuest()) return;
    let next;
    try { next = await api('GET', '/api/notifications'); } catch { return; }
    if (JSON.stringify(next) === JSON.stringify(feed)) return;
    const first = feed === null;
    const before = feed && feed.length ? feed[0].createdAt : '';
    feed = next;
    // A device that has never looked starts from now, so old announcements don't pile up as unread.
    if (readStore(FEED_SEEN_KEY) == null) markFeedSeen();
    if (sheet && sheet.type === 'feed') markFeedSeen();
    else if (!first && next.length && next[0].createdAt > before) toast(`${next[0].title}: ${next[0].body}`);
    render();
  }

  function sheetFeed() {
    const items = feed || [];
    return `<header class="sheet-head">
        <div><span class="day-kind">Updates</span><h2>Notifications</h2>
          <p class="muted">Announcements from the team, the Playing XI, and expenses the admin records.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body">${feed === null ? '<p class="muted center">Loading…</p>' : items.length
        ? items.map(n => {
          const m = n.matchId ? C.matches(state).find(x => x.id === n.matchId) : null;
          return `<article class="note-card ${n.kind === 'announcement' || n.kind === 'notice' ? 'is-ann' : ''}"><div class="note-head"><strong>${esc(n.title)}</strong>
            <small>${n.kind === 'announcement' && n.author ? `${esc(n.author)} · ` : ''}${ago(n.createdAt)}</small></div>
            <p class="note-detail">${esc(n.body)}</p>
            ${n.action === 'kit' && shirtsOn() ? `<button class="btn btn-gold small" data-action="open-kit-form">${icon('<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>', 16)} Choose my shirt size</button>` : ''}
            ${n.action === 'profile' ? `<button class="btn btn-gold small" data-action="open-profile-form">${icon(PERSON_PATH, 16)} Update my profile</button>` : ''}
            ${m && matchVisible(m) ? `<span class="ann-chip">${m.label}${m.opponent ? ` · vs ${esc(m.opponent)}` : ''}</span>` : ''}</article>`;
        }).join('')
        : '<p class="muted center">Nothing new yet. Announcements and new expenses will show up here.</p>'}</div>`;
  }

  // ---------- notifications (admin) ----------
  const ago = iso => {
    const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return `${Math.floor(s / 86400)} d ago`;
  };

  // The admin's requests: in the bell's sheet, or (asPage) on the Requests tab without the player updates.
  function sheetInbox(asPage = false) {
    const items = [
      ...(inbox ? inbox.lineups.map(l => ({ kind: 'lineup', at: l.createdAt, l })) : [])
    ].sort((a, b) => a.at.localeCompare(b.at));
    const taken = new Set((accountList || []).map(x => x.playerId).filter(Boolean));
    const links = (inbox && inbox.links || []).map(a => {
      const pick = linkPick[a.id] !== undefined ? linkPick[a.id] : (a.suggested || '');
      return `<article class="note-card">
        <div class="note-head"><strong>${esc(a.name)} signed up</strong><small>${esc(a.email)} · ${ago(a.createdAt)}</small></div>
        <p class="note-detail muted">They’re a guest (Tournament and their profile only) until you link them to a squad player.</p>
        <label class="link-pick"><span>Link to</span><select class="field select" data-input="link-pick" data-id="${esc(a.id)}" aria-label="Squad player for ${esc(a.name)}">
          <option value="">Choose a squad player…</option>
          ${state.players.map(p => `<option value="${esc(p.id)}" ${pick === p.id ? 'selected' : ''} ${taken.has(p.id) ? 'disabled' : ''}>${esc(p.name)}${taken.has(p.id) ? ' (has an account)' : p.id === a.suggested ? ' (name match)' : ''}</option>`).join('')}</select></label>
        <div class="note-actions"><button class="btn btn-gold small" data-action="link-approve" data-id="${esc(a.id)}" ${pick ? '' : 'disabled'}>Link</button>
          <button class="btn btn-ghost small" data-action="link-decline" data-id="${esc(a.id)}">Not in the squad</button></div>
      </article>`;
    }).join('');
    const resets = (inbox && inbox.resets || []).map(r => `<article class="note-card">
        <div class="note-head"><strong>${esc(r.name || r.email)} forgot their password</strong><small>${esc(r.email || '')} · ${ago(r.createdAt)}</small></div>
        ${r.note ? `<p class="note-detail">“${esc(r.note)}”</p>` : ''}
        <p class="note-detail muted">Reset gives them a temporary password to sign in with; they choose a new one straight away.</p>
        <div class="note-actions"><button class="btn btn-gold small" data-action="acc-reset" data-id="${esc(r.userId)}">Reset password</button>
          <button class="btn btn-ghost small" data-action="reset-decline" data-id="${esc(r.id)}">Decline</button></div>
      </article>`).join('');
    const card = it => {
      const id = it.l.id;
      const key = `${it.kind}:${id}`;
      let title, sub, detail = '';
      {
        const l = it.l;
        const match = C.matches(state).find(x => x.id === l.matchId);
        const now = state.players.filter(p => p.att[l.matchId]).map(p => p.id);
        const add = l.playing.filter(x => !now.includes(x)).map(playerName);
        const drop = now.filter(x => !l.playing.includes(x)).map(playerName);
        title = `${esc(l.managerName)} proposes the lineup for ${esc(match ? match.label : 'a match')}`;
        sub = ago(it.at);
        detail = `<p class="note-detail"><strong>Playing (${l.playing.length}):</strong> ${l.playing.map(x => esc(playerName(x))).join(', ') || '—'}</p>
          <p class="note-detail"><strong>12th man:</strong> ${l.twelfth ? esc(playerName(l.twelfth)) : '—'}</p>
          ${l.batting && l.batting.length ? `<p class="note-detail"><strong>Batting order</strong> <span class="nf-note">(not finalized)</span><strong>:</strong> ${l.batting.map((x, i) => `${i + 1}. ${esc(playerName(x))}`).join(' · ')}</p>` : ''}
          <p class="note-detail muted">${add.length || drop.length ? [...add.map(n => `+ ${esc(n)}`), ...drop.map(n => `− ${esc(n)}`)].join(' · ') : 'Same XI as now.'}</p>`;
      }
      const declining = key in declineDraft;
      return `<article class="note-card">
        <div class="note-head"><strong>${title}</strong><small>${sub}</small></div>
        ${detail}
        ${declining ? `<label class="note-label">Note for ${esc(it.l.managerName)} (optional)
            <textarea class="field" rows="2" maxlength="300" data-input="decline-note" data-key="${esc(key)}" data-focus="dn-${esc(key)}" placeholder="Why it was declined">${esc(declineDraft[key])}</textarea></label>
          <div class="note-actions">
            <button class="btn btn-danger small" data-action="inbox-decline-send" data-kind="${it.kind}" data-id="${esc(id)}">Send decline</button>
            <button class="btn btn-ghost small" data-action="inbox-decline-cancel" data-key="${esc(key)}">Cancel</button>
          </div>`
          : `<div class="note-actions">
            <button class="btn btn-gold small" data-action="inbox-approve" data-kind="${it.kind}" data-id="${esc(id)}">Approve</button>
            <button class="btn btn-ghost small" data-action="inbox-decline-open" data-key="${esc(key)}">Decline</button>
          </div>`}
      </article>`;
    };
    if (asPage) {
      const waiting = inboxCount();
      return `${pageHead('Requests', 'Everything waiting for your decision: new accounts to link, password resets and lineup changes.')}
        <div class="req-page">${links}${resets}${inbox === null ? '<p class="muted">Loading…</p>' : items.map(card).join('')}
          ${inbox !== null && !waiting ? `<section class="panel req-empty">${icon('<path d="M20 6 9 17l-5-5"/>', 28)}<p>Nothing waiting. You’re all caught up.</p></section>` : ''}</div>`;
    }
    return `<header class="sheet-head">
        <div><span class="day-kind">Admin</span><h2>Notifications</h2>
          <p class="muted">New accounts to link, password resets and lineup changes wait here for your decision, and you see when players update their profile.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body">${links}${resets}${inbox === null ? '<p class="muted center">Loading…</p>' : items.length ? items.map(card).join('') : (links || resets || (adminUpdates && adminUpdates.length) ? '' : '<p class="muted center">Nothing waiting. You’re all caught up.</p>')}
        ${adminUpdates && adminUpdates.length ? `<h3 class="sub ${items.length ? '' : 'first'}">Player updates</h3>${adminUpdates.map(n => `<article class="note-card is-ann"><div class="note-head"><strong>${esc(n.title)}</strong><small>${ago(n.createdAt)}</small></div><p class="note-detail">${esc(n.body)}</p></article>`).join('')}` : ''}</div>`;
  }

  // ---------- polling (viewers) ----------
  // Signed out from elsewhere (or everyone was signed out): back to the start screen to sign in again.
  async function sessionEnded() {
    const end = (mode, msg) => {
      clearInterval(pollTimer);
      session = null;
      saveSession(null);
      acctMe = null;
      state = null;
      showSplash(mode);
      if (mode === 'staff') $('#login-error').textContent = msg; else setAcct({ err: msg });
      return true;
    };
    if (session && session.token) {
      const s = await api('GET', '/api/session').catch(() => null);
      if (s && !s.admin) return session.viaAccount ? end('signin', 'Your admin rights have ended. Please sign in again.') : end('staff', 'Your admin sign-in has ended. Enter the admin key again.');
    } else if (session && session.managerToken) {
      const s = await api('GET', '/api/manager/session').catch(() => null);
      if (s && !s.manager) return end('signin', 'Your manager rights have ended. Please sign in again.');
    } else if (isUser()) {
      let me;
      try { me = await api('GET', '/api/account/me'); } catch (e) {
        if (e.status === 401) return end('signin', 'You’ve been logged out. Please sign in again.');
        return false;
      }
      if ((me.role || '') !== (session.role || '')) return end('signin', 'The admin changed your rights. Please sign in again.');
      if ((me.playerId || '') !== (session.playerId || '')) {
        if (me.playerId) toast(`You’re in! Linked to ${me.playerName}.`);
        await enterApp();
        return true;
      }
    }
    return false;
  }

  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      if (archive || document.visibilityState !== 'visible') return;
      if (await sessionEnded()) return;
      loadGallery();
      loadEngage();
      if (isStaff() && tab === 'announce') loadAnnouncements();
      if (liveAdmin()) { loadInbox(); loadAdminUpdates(); syncProfiles(); return; }
      await refreshManager();
      if (isManager()) await loadMyLineups();
      await loadFeed();
      if (Object.keys(xiDirty).length) return; // a manager's unsent lineup must not be overwritten
      try {
        const d = await fetchLedger();
        if (comparable(d) !== comparable(state)) { state = d; render(); }
      } catch { /* try again next tick */ }
    }, POLL_MS);
  }

  // ---------- loading screen ----------
  let loaderSlow = null;
  function showLoader() {
    const el = $('#loader');
    el.hidden = false;
    el.classList.remove('done');
    $('#loader-text').textContent = 'Loading the ledger…';
    clearTimeout(loaderSlow);
    // Railway can take a few seconds to wake after a quiet spell.
    loaderSlow = setTimeout(() => { $('#loader-text').textContent = 'Waking up the server…'; }, 4000);
  }
  function hideLoader() {
    clearTimeout(loaderSlow);
    const el = $('#loader');
    if (el.hidden) return;
    el.classList.add('done');
    setTimeout(() => { el.hidden = true; }, 450);
  }

  // ---------- splash / login ----------
  function showSplash(mode = 'signin') {
    resetView();
    hideLoader();
    hideCodeStep();
    acct.mode = mode;
    acct.busy = false;
    renderAcct();
    clearInterval(pollTimer);
    $('#app').hidden = true;
    $('#splash').hidden = false;
    $('#sheet-root').innerHTML = '';
    const cont = $('#continue-btn');
    if (session && !session.user) {
      cont.hidden = false;
      cont.textContent = `Continue as ${session.admin ? 'Admin' : session.name}`;
    } else {
      cont.hidden = true;
    }
    $('#login-error').textContent = '';
    $('#login-name').value = '';
  }

  // The last tab is remembered per signed-in person, so someone else signing in on this device never
  // lands on the previous person's tab.
  const whoKey = () => !session ? '' : session.admin ? 'admin' : session.user ? 'user:' + session.email : (session.managerToken ? 'manager:' : 'viewer:') + (session.name || '');
  function saveTab() { writeStore(TAB_KEY, { who: whoKey(), tab }); }
  function restoreTab() {
    const saved = readStore(TAB_KEY);
    tab = saved && typeof saved === 'object' && saved.who === whoKey() && saved.tab ? saved.tab : 'summary';
  }

  // A new user starts on Summary with nothing open.
  function resetView() {
    tab = 'summary';
    saveTab();
    sheet = null;
    draftNames = '';
    $('#dialog-root').innerHTML = '';
    window.scrollTo({ top: 0 });
  }

  // A short label for this browser in the admin's list of signed-in / trusted browsers.
  function deviceLabel() {
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
    return os ? `${browser} on ${os}` : browser;
  }

  let codeChallenge = null;

  function showCodeStep(challenge) {
    codeChallenge = challenge;
    $('#login-form').hidden = true;
    $('#code-form').hidden = false;
    $('#code-error').textContent = '';
    $('#login-code').value = '';
    setTimeout(() => $('#login-code').focus(), 50);
  }

  function hideCodeStep() {
    codeChallenge = null;
    $('#code-form').hidden = true;
    $('#login-form').hidden = acct.mode !== 'staff';
  }

  async function verifyCode(code) {
    const err = $('#code-error');
    err.textContent = '';
    try {
      const r = await api('POST', '/api/login/verify', { challenge: codeChallenge, code, trust: $('#login-trust').checked, label: deviceLabel() });
      if (r.device) writeStore(DEVICE_KEY, r.device);
      session = { name: r.name, admin: r.admin, token: r.token };
      saveSession(session);
      writeStore(ME_KEY, null);
      resetView();
      hideCodeStep();
      if (r.recoveryLeft != null && r.recoveryLeft <= 2) setTimeout(() => toast(`Only ${r.recoveryLeft} recovery code${r.recoveryLeft === 1 ? '' : 's'} left — make new ones in Settings.`), 1500);
      await enterApp();
    } catch (e) {
      err.textContent = e.message || 'That code didn’t work.';
      if (/Too many|expired/i.test(err.textContent)) setTimeout(() => { hideCodeStep(); $('#login-error').textContent = err.textContent; }, 1600);
    }
  }

  async function login(name) {
    const err = $('#login-error');
    err.textContent = '';
    try {
      const r = await api('POST', '/api/login', { name, device: readStore(DEVICE_KEY), label: deviceLabel() });
      if (r.needCode) { showCodeStep(r.challenge); return; }
      if (!r.admin) {
        // Players and managers sign in with their email and password.
        err.textContent = 'That isn’t the admin key. Players and managers: go back and sign in with your email.';
        return;
      }
      session = { name: r.name, admin: r.admin, token: r.token };
      saveSession(session);
      writeStore(ME_KEY, null); // a new name may be a different person on this device
      resetView();
      await enterApp();
    } catch (e) {
      err.textContent = 'Could not reach the server. Is it running?';
    }
  }

  // ---------- player accounts: sign in, create an account, forgot password ----------
  // mode: signin | signup | forgot | sent | newpass | staff (the admin key form)
  let acct = { mode: 'signin', err: '', email: '', name: '', busy: false };
  let acctMe = null;                          // GET /api/account/me for the signed-in player

  const PERSON_ICON = '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>';
  const FINGER_ICON = '<path d="M12 11c0 3.5-1 6.5-3 9"/><path d="M8.5 8.5A4 4 0 0 1 16 11c0 2-.3 4-1 6"/><path d="M5 9a7 7 0 0 1 14 1.5c0 1.5-.1 3-.4 4.5"/><path d="M12 15c-.3 2-1 3.8-2 5.5"/><path d="M18 19c.4-1 .7-2 .9-3"/>';

  function setAcct(next) {
    acct = { ...acct, err: '', ...next };
    renderAcct();
  }

  function renderAcct() {
    const root = $('#acct');
    if (!root) return;
    const staff = acct.mode === 'staff';
    $('#login-form').hidden = !staff || !$('#code-form').hidden;
    root.hidden = staff;
    if (staff) { setTimeout(() => $('#login-name').focus(), 50); return; }
    const bio = readStore(PASSKEY_KEY);
    const err = `<p class="login-error acct-error" role="alert">${esc(acct.err)}</p>`;
    const remember = `<label class="trust-row"><input type="checkbox" name="remember" checked> Remember me on this device</label>`;
    const pw = (name, label, auto) => `<label class="acct-label">${label}
        <span class="pw-wrap"><input class="field" name="${name}" type="password" autocomplete="${auto}" minlength="6" maxlength="200" required>
        <button type="button" class="pw-eye" data-action="acct-eye" aria-label="Show password">${icon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 18)}</button></span></label>`;
    const email = `<label class="acct-label">Email<input class="field" name="email" type="email" autocomplete="email" maxlength="120" value="${esc(acct.email)}" required></label>`;
    const busy = acct.busy ? 'disabled' : '';
    let html = '';
    if (acct.mode === 'signin') {
      html = `<form class="login acct-form" data-acct-form="signin" novalidate>
        <h2 class="acct-title">Sign in</h2>
        ${bio ? `<button type="button" class="btn btn-gold btn-block bio-btn" data-action="acct-bio" ${busy}>${icon(FINGER_ICON, 20)} Sign in with Face ID / fingerprint
            <small>${esc(bio.email)}</small></button><div class="acct-or"><span>or use your password</span></div>` : ''}
        ${email}${pw('password', 'Password', 'current-password')}
        ${remember}
        <button type="submit" class="btn btn-primary btn-block" ${busy}>${acct.busy ? 'Signing in…' : 'Sign in'}</button>
        ${err}
        <div class="acct-links"><button type="button" data-action="acct-mode" data-mode="forgot">Forgot password?</button>
          <button type="button" data-action="acct-mode" data-mode="signup">Create an account</button></div>
        <button type="button" class="lang-link staff-link" data-action="acct-mode" data-mode="staff">Admin key sign in</button>
      </form>`;
    } else if (acct.mode === 'signup') {
      html = `<form class="login acct-form" data-acct-form="signup" novalidate>
        <h2 class="acct-title">Create your account</h2>
        <label class="acct-label">Full name <small>as in the Red Falcons squad, e.g. Ehtisham Badar</small>
          <input class="field" name="name" type="text" autocomplete="name" autocapitalize="words" maxlength="60" value="${esc(acct.name)}" required></label>
        ${email}${pw('password', 'Password <small>at least 6 characters</small>', 'new-password')}
        ${remember}
        <button type="submit" class="btn btn-primary btn-block" ${busy}>${acct.busy ? 'Creating…' : 'Create account'}</button>
        ${err}
        <div class="acct-links"><span class="muted">Already have an account?</span> <button type="button" data-action="acct-mode" data-mode="signin">Sign in</button></div>
      </form>`;
    } else if (acct.mode === 'forgot') {
      html = `<form class="login acct-form" data-acct-form="forgot" novalidate>
        <h2 class="acct-title">Forgot your password?</h2>
        <p class="acct-note">Send a request to the admin. They’ll reset it and give you a temporary password; you choose a new one when you sign in with it.</p>
        ${email}
        <label class="acct-label">Message for the admin <small>optional</small><input class="field" name="note" type="text" maxlength="200" placeholder="e.g. New phone"></label>
        <button type="submit" class="btn btn-primary btn-block" ${busy}>Send request</button>
        ${err}
        <div class="acct-links"><button type="button" data-action="acct-mode" data-mode="signin">← Back to sign in</button></div>
      </form>`;
    } else if (acct.mode === 'sent') {
      html = `<div class="login acct-form acct-done">
        <h2 class="acct-title">Request sent</h2>
        <p class="acct-note">The admin has your request. Once they reset your password they’ll send you a temporary one — sign in with it and you’ll be asked to choose a new password.</p>
        <button type="button" class="btn btn-primary btn-block" data-action="acct-mode" data-mode="signin">Back to sign in</button></div>`;
    } else if (acct.mode === 'newpass') {
      html = `<form class="login acct-form" data-acct-form="newpass" novalidate>
        <h2 class="acct-title">Choose a new password</h2>
        <p class="acct-note">The admin reset your password. Pick a new one to carry on.</p>
        ${pw('next', 'New password <small>at least 6 characters</small>', 'new-password')}
        ${pw('again', 'New password again', 'new-password')}
        <button type="submit" class="btn btn-primary btn-block" ${busy}>Save and continue</button>
        ${err}
        <div class="acct-links"><button type="button" data-action="acct-signout">Log out</button></div>
      </form>`;
    }
    root.innerHTML = html;
    const first = root.querySelector('input[name="email"]:not([value]), input[name="email"][value=""], input[name="name"][value=""], input[name="next"]');
    if (first && !acct.busy) setTimeout(() => first.focus(), 50);
  }

  // A player has signed in (password, biometrics or a new account): keep the session, then go where they belong.
  // An account the admin made an admin or manager also gets a staff session; it then works like the admin key's
  // (or a manager's) did, and shows the app as that player when the account is linked to one.
  function staffSessionOf(r) {
    const base = { name: r.name, email: r.email, playerId: r.playerId || '', viaAccount: true };
    if (r.adminToken) return { ...base, admin: true, token: r.adminToken };
    if (r.managerToken) return { ...base, admin: false, token: null, managerToken: r.managerToken };
    return null;
  }

  async function startUserSession(r, remember) {
    const staff = staffSessionOf(r);
    session = staff || { name: r.name, user: true, userToken: r.token, email: r.email, playerId: r.playerId || '', role: r.role || '', remember: !!remember };
    saveSession(session);
    writeStore(ME_KEY, staff && staff.playerId ? staff.playerId : null);
    resetView();
    await enterApp();
  }

  async function onAcctSubmit(e) {
    const form = e.target.closest('[data-acct-form]');
    if (!form) return;
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form).entries());
    const remember = !!form.querySelector('input[name="remember"]:checked');
    const kind = form.dataset.acctForm;
    const fail = msg => setAcct({ busy: false, err: msg });
    if (kind !== 'newpass') acct.email = (f.email || '').trim();
    if (kind === 'signup') acct.name = (f.name || '').trim();
    if ((kind === 'signin' || kind === 'signup' || kind === 'forgot') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(acct.email)) return fail('Enter your email address.');
    if (kind === 'signup' && !acct.name) return fail('Enter your full name.');
    if ((kind === 'signin' || kind === 'signup') && !(f.password || '').length) return fail('Enter your password.');
    if (kind === 'signup' && f.password.length < 6) return fail('Use a password of at least 6 characters.');
    if (kind === 'newpass' && (f.next || '').length < 6) return fail('Use a password of at least 6 characters.');
    if (kind === 'newpass' && f.next !== f.again) return fail('The two passwords don’t match.');
    setAcct({ busy: true });
    try {
      if (kind === 'signin') {
        const r = await api('POST', '/api/account/login', { email: acct.email, password: f.password, remember, label: deviceLabel() });
        acct.busy = false;
        await startUserSession(r, remember);
      } else if (kind === 'signup') {
        const r = await api('POST', '/api/account/signup', { email: acct.email, password: f.password, name: acct.name, remember, label: deviceLabel() });
        acct.busy = false;
        if (r.taken) toast('That squad player already has an account. The admin will sort it out.');
        await startUserSession(r, remember);
      } else if (kind === 'forgot') {
        await api('POST', '/api/account/forgot', { email: acct.email, note: f.note || '' });
        setAcct({ busy: false, mode: 'sent' });
      } else if (kind === 'newpass') {
        const r = await api('PUT', '/api/account/password', { next: f.next });
        // An admin or manager who had to choose a new password gets their staff session now.
        const staff = staffSessionOf({ ...r, name: session.name, email: session.email, playerId: session.playerId });
        if (staff) { session = staff; saveSession(session); writeStore(ME_KEY, staff.playerId || null); }
        acct.busy = false;
        toast('New password saved.');
        await enterApp();
      }
    } catch (err) {
      fail(err.status === 0 || !err.status ? 'Could not reach the server. Try again.' : err.message);
    }
  }

  // ---------- biometric sign-in (WebAuthn with the device's own Face ID / Touch ID / fingerprint) ----------
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  let bioAvailable = null;                    // whether this device can do it (checked once)

  async function checkBio() {
    if (bioAvailable !== null) return bioAvailable;
    try {
      bioAvailable = !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable
        && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch { bioAvailable = false; }
    return bioAvailable;
  }

  async function enableBio() {
    const o = await api('POST', '/api/account/passkey/register-options');
    const cred = await navigator.credentials.create({ publicKey: {
      ...o, challenge: unb64u(o.challenge), user: { ...o.user, id: unb64u(o.user.id) },
      excludeCredentials: (o.excludeCredentials || []).map(c => ({ type: 'public-key', id: unb64u(c.id) }))
    } });
    const r = cred.response;
    const key = r.getPublicKey ? r.getPublicKey() : null;
    if (!key) throw new Error('This browser can’t turn on biometric sign-in. Try Chrome or Safari.');
    const saved = await api('POST', '/api/account/passkey/register', {
      id: cred.id, clientDataJSON: b64u(r.clientDataJSON), authenticatorData: b64u(r.getAuthenticatorData()),
      publicKey: b64u(key), publicKeyAlgorithm: r.getPublicKeyAlgorithm(), label: deviceLabel()
    });
    writeStore(PASSKEY_KEY, { id: saved.id, email: session.email, name: session.name });
  }

  async function disableBio() {
    const mine = readStore(PASSKEY_KEY);
    if (mine) await api('DELETE', '/api/account/passkey/' + encodeURIComponent(mine.id)).catch(() => {});
    writeStore(PASSKEY_KEY, null);
  }

  async function bioSignIn() {
    const mine = readStore(PASSKEY_KEY);
    if (!mine) return;
    setAcct({ busy: true });
    try {
      const o = await api('POST', '/api/account/passkey/login-options');
      const cred = await navigator.credentials.get({ publicKey: {
        challenge: unb64u(o.challenge), rpId: o.rpId, timeout: o.timeout, userVerification: 'required',
        allowCredentials: [{ type: 'public-key', id: unb64u(mine.id) }]
      } });
      const r = cred.response;
      const res = await api('POST', '/api/account/passkey/login', {
        id: cred.id, clientDataJSON: b64u(r.clientDataJSON), authenticatorData: b64u(r.authenticatorData),
        signature: b64u(r.signature), remember: true, label: deviceLabel()
      });
      acct.busy = false;
      await startUserSession(res, true);
    } catch (e) {
      if (/isn.t on for this device|no longer exists/.test(e.message || '')) writeStore(PASSKEY_KEY, null);
      setAcct({ busy: false, err: e.name === 'NotAllowedError' ? 'Biometric sign-in was cancelled. Try again or use your password.' : (e.message || 'Biometric sign-in didn’t work.') });
    }
  }

  async function enterApp() {
    showLoader();
    restoreTab();
    if (session && !session.token && !session.managerToken && !isUser()) {
      session = null;
      saveSession(null);
      showSplash('signup');
      setAcct({ err: 'Players now sign in with an email and password. Create your account (or sign in if you already have one).' });
      return;
    }
    if (isUser()) {
      try {
        acctMe = await api('GET', '/api/account/me');
      } catch (e) {
        if (e.status === 401) {
          session = null;
          saveSession(null);
          showSplash();
          setAcct({ err: 'Your sign-in has ended. Please sign in again.' });
        } else {
          showSplash();
          setAcct({ err: 'Could not reach the server. Try again in a moment.' });
        }
        return;
      }
      session = { ...session, name: acctMe.name, email: acctMe.email, playerId: acctMe.playerId, pastPlayerId: acctMe.pastPlayerId || '' };
      saveSession(session);
      // Biometric sign-in turned off elsewhere (or by a password reset): this device forgets it too.
      const mine = readStore(PASSKEY_KEY);
      if (mine && mine.email === acctMe.email && !(acctMe.passkeys || []).some(p => p.id === mine.id)) writeStore(PASSKEY_KEY, null);
      if (acctMe.mustChange) { showSplash('newpass'); return; }
    }
    try {
      if (session.token) {
        const s = await api('GET', '/api/session');
        if (!s.admin) {
          // The admin session ended (signed out elsewhere, or two-factor was turned on): sign in again.
          const via = session.viaAccount;
          session = null;
          saveSession(null);
          if (via) { showSplash('signin'); setAcct({ err: 'Your admin rights have ended. Please sign in again.' }); }
          else { showSplash('staff'); $('#login-error').textContent = 'Your admin sign-in has ended. Enter the admin key again.'; }
          return;
        }
      }
      if (session.managerToken) {
        const s = await api('GET', '/api/manager/session');
        if (!s.manager) {
          session = null;
          saveSession(null);
          showSplash('signin');
          setAcct({ err: 'Your manager rights have ended. Please sign in again.' });
          return;
        }
      }
      state = await fetchLedger();
      // A private ledger only sends a viewer their own payments: once we know who they are, ask again.
      const me = ownOnly() && myPlayer();
      if (me && readStore(ME_KEY) !== me.id) { writeStore(ME_KEY, me.id); state = await fetchLedger(); }
    } catch (e) {
      showSplash(session && session.token && !session.viaAccount ? 'staff' : 'signin');
      $('#login-error').textContent = 'Could not load the ledger. Is the server running?';
      if (isUser()) setAcct({ err: 'Could not load the ledger. Try again in a moment.' });
      return;
    }
    $('#splash').hidden = true;
    $('#app').hidden = false;
    setSaveStatus('');
    render();
    hideLoader();
    animateView();
    loadSeasons();
    refreshPush();
    loadTfa();
    loadInbox();
    loadAdminUpdates();
    loadFeed();
    loadBirthdays();
    loadGallery();
    loadEngage();
    loadAnnouncements();
    refreshManager().then(loadMyLineups);
    if (isUser()) checkBio().then(() => { if (tab === 'settings' || tab === 'profile') render(); });
    if (realAdmin()) loadAccounts();
    // The league is ready before anyone opens the Tournament tab (no "Loading the league…" on the first visit).
    if (hpl === null) loadHpl();
    startPolling();
  }

  // ---------- rendering ----------
  // Highlights the Settings section in view in the side menu.
  function markSettingsNav() {
    const btns = document.querySelectorAll('.set-nav-btn');
    if (!btns.length) return;
    const offset = window.innerWidth <= 960 ? 150 : 110;
    let current = null;
    document.querySelectorAll('.set-section').forEach(sec => { if (sec.getBoundingClientRect().top - offset <= 0) current = sec.id.replace(/^set-/, ''); });
    if (!current) current = (btns[0].dataset.id);
    btns.forEach(b => b.classList.toggle('on', b.dataset.id === current));
  }
  let navTick = false;
  window.addEventListener('scroll', () => {
    if (navTick) return;
    navTick = true;
    requestAnimationFrame(() => { navTick = false; markSettingsNav(); });
  }, { passive: true });

  // Scrollable areas whose position should survive a re-render (render() rebuilds the page on every change).
  const KEEP_SCROLL = '.sheet-body, .table-wrap, .seg, [data-keep-scroll]';
  function scrollState() {
    const list = {};
    document.querySelectorAll(KEEP_SCROLL).forEach((el, i) => { list[(el.closest('#sheet-root') ? 's' : 'v') + i + el.className] = [el.scrollTop, el.scrollLeft]; });
    return { y: window.scrollY, sheetKey: sheet ? JSON.stringify(sheet) : '', list };
  }
  function restoreScroll(before) {
    const sheetKey = sheet ? JSON.stringify(sheet) : '';
    document.querySelectorAll(KEEP_SCROLL).forEach((el, i) => {
      const inSheet = !!el.closest('#sheet-root');
      if (inSheet && sheetKey !== before.sheetKey) return;      // a different sheet opened: start at its top
      const pos = before.list[(inSheet ? 's' : 'v') + i + el.className];
      if (pos) { el.scrollTop = pos[0]; el.scrollLeft = pos[1]; }
    });
    if (Math.abs(window.scrollY - before.y) > 1) window.scrollTo(0, before.y);
  }

  function setTopbarHeight() {
    const bar = document.querySelector('.topbar');
    if (bar && bar.offsetHeight) document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px');
  }

  function render() {
    if (!state) return;
    C.setBallsPerOver(state.settings.ballsPerOver);
    const scroll = scrollState();
    const active = document.activeElement;
    const focusKey = active && active.dataset ? active.dataset.focus : null;
    let sel = null;
    if (focusKey && typeof active.selectionStart === 'number') sel = [active.selectionStart, active.selectionEnd];

    document.body.classList.toggle('is-admin', isAdmin());
    document.body.classList.toggle('no-shirt', !shirtsOn());
    document.body.classList.toggle('no-divide', !divideOn());
    const bell = $('#bell');
    const bellCount = realAdmin() ? inboxCount() + adminUnread() : unreadCount();
    bell.hidden = isGuest();
    bell.dataset.count = bellCount;
    bell.setAttribute('aria-label', bellCount ? `Notifications, ${bellCount} new` : 'Notifications');
    const shown = t => (!isGuest() || t.id === 'tournament' || t.id === 'profile') && (!t.adminTab || realAdmin()) && (!t.userTab || isUser()) && (!t.playerTab || (!realAdmin() && !isManager())) && (!t.staffTab || isStaff()) && (!t.statsTab || statsVisible()) && (!t.daysTab || daysVisible()) && (!t.shirtTab || shirtsOn()) && !(archive && LIVE_TABS.includes(t.id));
    if (TABS.some(t => t.id === tab && !shown(t))) tab = isGuest() ? 'tournament' : 'summary';
    const tabDef = id => TABS.find(t => t.id === id);
    const visibleIn = g => g.tabs.filter(id => shown(tabDef(id)));
    const here = GROUPS.find(g => g.tabs.includes(tab));
    if (here) lastIn[here.id] = tab;
    // Phones show the first four entries and a More button; the rest open in the More sheet. Wide screens show them all.
    const groups = GROUPS.filter(g => visibleIn(g).length);
    const extras = groups.slice(4);
    const groupBtn = (g, cls) => {
      const open = visibleIn(g);
      const target = open.includes(lastIn[g.id]) ? lastIn[g.id] : open[0];
      const on = g === here;
      const waiting = g.id === 'requests' ? inboxCount() : 0;
      return `<button class="${cls} ${on ? 'active' : ''}" data-action="tab" data-tab="${target}" title="${g.label}" aria-label="${waiting ? `${g.label}, ${waiting} waiting` : g.label}" ${on ? 'aria-current="page"' : ''}>
        ${icon(g.icon || tabDef(g.tabs[0]).icon)}<span>${g.label}</span>${waiting ? `<b class="tab-count">${waiting}</b>` : ''}</button>`;
    };
    const extraWaiting = extras.some(g => g.id === 'requests') ? inboxCount() : 0;
    $('#tabs').innerHTML = groups.map((g, i) => groupBtn(g, i < 4 ? 'tab' : 'tab tab-extra')).join('')
      + `<button class="tab tab-more ${moreMenu || extras.includes(here) ? 'active' : ''}" data-action="open-more" aria-haspopup="menu" aria-expanded="${moreMenu}" aria-label="More">
        ${icon('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')}<span>More</span>${extraWaiting ? `<b class="tab-count">${extraWaiting}</b>` : ''}</button>`;
    const more = $('#more-menu');
    more.hidden = !moreMenu;
    more.innerHTML = moreMenu ? `<div class="more-panel" role="menu" aria-label="More">
        <div class="more-grip" aria-hidden="true"></div>
        <div class="more-who"><span class="more-avatar">${esc((isAdmin() ? 'Admin' : session.name || '?').slice(0, 1).toUpperCase())}</span>
          <div><strong>${esc(isAdmin() ? 'Admin' : session.name || '')}</strong><small>${isAdmin() ? 'Full access' : isManager() ? 'Manager' : isUser() ? 'Player' : 'View only'}</small></div>
          <button class="btn btn-ghost small" data-action="lang">${window.I18N && I18N.lang === 'ur' ? 'English' : 'اردو'}</button></div>
        ${extras.length ? `<div class="more-grid">${extras.map(g => groupBtn(g, 'more-tile')).join('')}</div>` : ''}
        <button class="more-out" data-action="logout">${icon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>', 18)}<span>Log out</span></button>
      </div>` : '';
    // Related screens share an entry in the bar; this switch moves between them.
    const groupSeg = () => {
      const open = here ? visibleIn(here) : [];
      if (open.length < 2) return '';
      const openPolls = engage ? engage.polls.filter(x => !x.closed).length : 0;
      return `<div class="seg-tabs" role="tablist">${open.map(id => `<button class="seg-btn ${id === tab ? 'on' : ''}" role="tab" aria-selected="${id === tab}" data-action="tab" data-tab="${id}">${SEG_LABEL[id]}${id === 'polls' && openPolls ? ` <span>${openPolls}</span>` : ''}</button>`).join('')}</div>`;
    };
    const chip = $('#season-chip');
    if (chip) {
      chip.hidden = false;
      chip.setAttribute('aria-expanded', String(seasonMenu));
      chip.innerHTML = `${icon('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 14)}<span>${esc(archive ? archive.name : liveSeasonName())}</span>${icon('<path d="m6 9 6 6 6-6"/>', 14)}`;
      chip.classList.toggle('past', !!archive);
    }
    const menu = $('#season-menu');
    if (menu) {
      menu.hidden = !seasonMenu;
      menu.innerHTML = seasonMenu ? seasonMenuHtml() : '';
      if (seasonMenu && chip) {
        const r = chip.getBoundingClientRect();
        menu.style.top = Math.round(r.bottom + 8) + 'px';
        menu.style.right = Math.max(12, Math.round(window.innerWidth - r.right)) + 'px';
      }
    }
    $('#who-badge').innerHTML = isAdmin()
      ? `<span class="badge badge-admin">${icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 14)} Admin</span>`
      : isUser() ? `<span class="badge badge-view">${icon(PERSON_ICON, 14)} ${esc(session.name)}</span>`
      : `<span class="badge badge-view">${icon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 14)} ${esc(session.name)} · ${isManager() ? 'manager' : 'view only'}</span>`;

    const views = { news: viewNews, summary: viewHome, money: viewMoney, contrib: viewContrib, days: viewDays, stats: viewStats, players: viewPlayers, announce: viewAnnounce, polls: viewPolls, kit: viewKit, shirtpay: viewShirtMoney, accounts: viewAccounts, tournament: viewTournament, games: viewGames, requests: () => sheetInbox(true), profile: viewProfile, settings: viewSettings };
    // Every screen gets the flat, Cricbuzz-style look (.cb).
    $('#fab-root').innerHTML = tab === 'days' && isAdmin() ? daysFab() : '';
    $('#view').innerHTML = `<div class="cb cb-${tab}">${archiveBar()}${groupSeg()}${(views[tab] || viewHome)()}</div>`;
    $('#sheet-root').innerHTML = sheet ? renderSheet() : '';
    document.body.classList.toggle('sheet-open', !!sheet);
    markSettingsNav();

    setTopbarHeight();
    restoreScroll(scroll);

    if (focusKey) {
      const el = document.querySelector(`[data-focus="${CSS.escape(focusKey)}"]`);
      if (el) {
        el.focus({ preventScroll: true });
        if (sel && el.setSelectionRange) { try { el.setSelectionRange(sel[0], sel[1]); } catch { /* ignore */ } }
      }
    }
  }

  // Fades the page in on tab changes only; render() also runs on every keystroke.
  function animateView() {
    const v = $('#view');
    v.classList.remove('enter');
    void v.offsetWidth;
    v.classList.add('enter');
    setTimeout(() => v.classList.remove('enter'), 700);
  }

  function pageHead(title, sub, actions = '') {
    return `<div class="page-head"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${actions}</div>`;
  }

  function warningBanner() {
    const w = C.warnings(state);
    if (!w.length) return '';
    return `<div class="banner">${icon('<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>')}
      <span><strong>${esc(w.join(', '))}</strong>: amount entered but no players marked — that cost isn't assigned to anyone yet.</span></div>`;
  }

  // Admins see the ledger from the manager's side; viewers from the player's side.
  function netText(n) {
    if (n > 0) return 'Pay back';
    if (n < 0) return isAdmin() ? 'Owes you' : 'Balance due';
    return 'Settled';
  }

  // ---------- WhatsApp messages (WhatsApp shows *text* as bold) ----------
  // The account players send money to, as label/value pairs; empty when none is set.
  function payTo() {
    const s = state.settings;
    return [
      { label: 'Bank', value: s.payBank.trim() },
      { label: 'Account title', value: s.payTitle.trim() },
      { label: 'Account #', value: s.payAccount.trim() }
    ].filter(f => f.value);
  }

  function payToLines() {
    const f = payTo();
    return f.length ? ['', '*Pay to*', ...f.map(x => `${x.label}: ${x.value}`)] : [];
  }

  // The part of a player's balance due to ask for now: their unpaid advance, capped at what they owe.
  function advanceNow(p, net) {
    return Math.min(C.advanceDue(state, p), Math.max(-net, 0));
  }

  function playerMessage(p) {
    const c = C.playerCalc(state, p, null, fmt);
    const out = [`*Red Falcons CC* — ${p.name || 'Player'}`, ''];
    out.push('*Cost*');
    if (c.lines.length) c.lines.forEach(l => out.push('• ' + l.text)); else out.push('• No cost yet');
    out.push(`Total: ${fmt(c.cost)}`, '');
    out.push('*Paid*');
    if (p.payments.length) {
      p.payments.forEach(x => out.push(`• ${formatDate(x.date) || 'Earlier'}${x.refund ? ' paid back to you' : ''}${x.method ? ' (' + x.method + ')' : ''}: ${x.refund ? '−' : ''}${fmt(C.num(x.amount))}`));
    } else {
      out.push('• Nothing yet');
    }
    out.push(`Total: ${fmt(c.paid)}`);
    if (c.creditLines.length) {
      out.push('', '*Bought for the team*');
      c.creditLines.forEach(l => out.push('• ' + l.text));
    }
    out.push('');
    if (c.net < 0) out.push(`*Balance due: ${fmt(-c.net)}*`);
    else if (c.net > 0) out.push(`*To be paid back to you: ${fmt(c.net)}*`);
    else out.push('*All settled ✅*');
    const adv = advanceNow(p, c.net);
    if (adv > 0) out.push(`*Advance to pay now: ${fmt(adv)}*`);
    if (c.net < 0) out.push(...payToLines());
    out.push('', `Full ledger: ${location.origin}`);
    return out.join('\n');
  }


  // ---------- balances picture ----------
  async function balanceImage() {
    const t = C.totals(state, fmt);
    const tour = C.tournamentStats(state);
    const stats = C.allStats(state);
    const showAdvance = C.advancePerPlayer(state) > 0;
    const rows = state.players.map(p => {
      const net = C.playerCalc(state, p, stats, fmt, tour).net;
      const adv = advanceNow(p, net);
      return {
        name: p.name,
        net,
        cells: showAdvance ? [adv > 0 ? { text: fmt(adv), color: '#ff6b6b' } : { text: '—', color: '#8d8a85' }] : []
      };
    });
    const chips = [];
    if (t.owed > 0) chips.push({ text: `Still to pay ${fmt(t.owed)}`, color: '#ff6b6b', bg: 'rgba(208,34,44,0.18)' });
    if (t.payBack > 0) chips.push({ text: `To pay back ${fmt(t.payBack)}`, color: '#e2b65c', bg: 'rgba(226,182,92,0.14)' });
    if (tour.fee > 0) chips.push({ text: state.players.some(C.dividesMoney) ? `League ${fmt(tour.fee)} ÷ ${tour.n} players` : `League ${fmt(tour.perMatch)} per match ÷ XI`, color: '#f5eee2', bg: 'rgba(255,255,255,0.07)' });
    const league = t.tournamentFee > 0 || state.tournament.payments.length ? {
      name: leagueName(),
      figures: [
        { label: 'League fee', value: t.tournamentFee > 0 ? fmt(t.tournamentFee) : '—', color: '#f5eee2' },
        { label: 'Paid to management', value: fmt(t.sentToManagement), color: '#e2b65c' },
        { label: 'Still owed to mgmt', value: fmt(t.managementDue), color: t.managementDue > 0 ? '#ff6b6b' : '#f5eee2' },
        { label: 'In my account', value: fmtNet(t.cashInHand).replace(/^\+/, ''), color: t.cashInHand < 0 ? '#ff6b6b' : '#f5eee2' }
      ]
    } : null;
    return window.RFBalanceImage.render({
      league,
      columns: showAdvance ? [{ label: 'Advance', width: 170 }] : [],
      rows,
      payTo: payTo(),
      money: fmt,
      chips,
      dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      link: location.host,
      logoSrc: 'img/logo.jpeg'
    });
  }

  // Season dues: what each player in this season's squad pays — the per-head share, less what the team owed them
  // at the end of the last season (their pay back), plus what they still owed it. Whole rupees.
  async function duesImage() {
    const last = (seasons || [])[0];
    if (!last) throw new Error('No past season');
    if (!seasonData[last.id]) seasonData[last.id] = normalize(await api('GET', '/api/seasons/' + encodeURIComponent(last.id)));
    const prev = seasonData[last.id];
    const stats = C.allStats(prev), tour = C.tournamentStats(prev, stats);
    const net = {};
    prev.players.forEach(p => { net[p.id] = Math.round(C.playerCalc(prev, p, stats, fmt, tour).net); });
    const share = Math.round(C.num(state.tournament.advance)) || 8000;
    const whole = n => fmt(Math.abs(n)).replace(/\.\d+$/, '');
    // Payments recorded this season count towards it, so the picture shows where everyone stands right now.
    const rows = state.players.map(p => {
      const n = net[p.id];
      const paid = Math.round(C.paidTotal(p));
      const left = share - (n || 0) - paid;
      return {
        name: p.name,
        last: n == null ? { text: 'New this season', color: '#8d8a85' }
          : n > 0 ? { text: `Pay back ${whole(n)} (−)`, color: '#e2b65c' }
          : n < 0 ? { text: `Owes ${whole(n)} (+)`, color: '#ff6b6b' }
          : { text: 'Settled', color: '#8d8a85' },
        paid: paid > 0 ? { text: whole(paid), color: '#7fd18b' } : { text: '—', color: '#8d8a85' },
        due: left > 0 ? { text: whole(left), color: '#ff6b6b' }
          : left < 0 ? { text: `${whole(left)} back`, color: '#e2b65c' }
          : { text: 'Paid ✓', color: '#7fd18b' },
        left
      };
    }).sort((a, b) => (b.left > 0) - (a.left > 0) || b.left - a.left);
    const pending = rows.filter(r => r.left > 0).length;
    return window.RFBalanceImage.renderDues({
      title: liveSeasonName(),
      note: [`Each player's share is ${whole(share)}. Paid in full before the league starts.`,
        `Pay back from ${last.name} and what you have paid come off it; anything still owed is added.`,
        pending ? `${pending} of ${rows.length} players still to pay.` : `Everyone has paid. Thank you!`],
      lastLabel: last.name.toUpperCase().replace(/^HPL - /, ''),
      rows,
      payTo: payTo(),
      dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      link: location.host,
      logoSrc: 'img/logo.jpeg'
    });
  }
  const DUES_IMAGE = { title: 'Season dues picture', alt: 'Season dues', shareTitle: 'Red Falcons season dues', fileName: () => `red-falcons-season-dues-${today()}.png` };

  const BALANCES_IMAGE = { title: 'Balances picture', alt: 'Team balances', shareTitle: 'Red Falcons balances', fileName: () => `red-falcons-balances-${today()}.png` };

  // ---------- Squad list for management ----------
  // Name, role and jersey number of the players taking part in the league, in squad order.
  function squadImage() {
    return window.RFBalanceImage.renderSquad({
      players: state.players.filter(C.inTournament).map(p => ({
        name: p.name, jersey: p.jersey,
        // The C, VC and WK badges say it, so a "Captain" in the role text isn't repeated.
        role: (p.role || '').replace(/\s*\+?\s*captain\s*/i, '').trim(),
        captain: isCaptain(p), viceCaptain: !!p.viceCaptain, keeper: isKeeper(p)
      })),
      dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      logoSrc: 'img/logo.jpeg'
    });
  }

  // The squad with an icon for each player's role, to share with the team.
  function squadIconsImage() {
    return window.RFBalanceImage.renderSquadIcons({
      players: state.players.filter(C.inTournament).map(p => ({
        name: p.name, jersey: p.jersey,
        role: (p.role || '').replace(/\s*\+?\s*captain\s*/i, '').trim(),
        captain: isCaptain(p), viceCaptain: !!p.viceCaptain, keeper: isKeeper(p)
      })),
      seasonLabel: (state.tournament.name || '').trim() || 'Season 2',
      dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      logoSrc: 'img/logo.jpeg'
    });
  }

  // ---------- Playing XI picture ----------
  const XI_FIELDS = [
    { key: 'opponent', label: 'Opponent', placeholder: 'e.g. Lahore Lions' },
    { key: 'when', label: 'Date & time', placeholder: 'e.g. Sat 18 Oct · 3 pm' },
    { key: 'report', label: 'Reporting time', placeholder: 'e.g. 2:30 pm' },
    { key: 'venue', label: 'Venue', placeholder: 'e.g. Model Town ground' }
  ];

  // The players marked as playing this match, in batting order, with captain and keeper from their role.
  function playingXI(dayId) {
    return battingOrderOf(dayId).map((p, i) => {
      const keeper = isKeeper(p);
      return {
        opener: i < 2,
        name: p.name,
        role: keeper ? '' : p.role.replace(/\s*\+?\s*captain\s*/i, '').trim(),
        captain: isCaptain(p), viceCaptain: !!p.viceCaptain,
        keeper
      };
    });
  }

  function twelfthMan(dayId) {
    const p = findPlayer(state.twelfth[dayId]);
    return p ? { name: p.name, role: isKeeper(p) ? 'Wicket-keeper' : p.role.replace(/\s*\+?\s*captain\s*/i, '').trim(),
      captain: isCaptain(p), viceCaptain: !!p.viceCaptain } : null;
  }

  // The XI and the 12th man together in a random order, so the batting order isn't given away.
  function playingXII(dayId) {
    return shuffle(batOrderOf(dayId)).map(p => {
      const keeper = isKeeper(p);
      return {
        name: p.name,
        role: keeper ? '' : p.role.replace(/\s*\+?\s*captain\s*/i, '').trim(),
        captain: isCaptain(p), viceCaptain: !!p.viceCaptain,
        keeper
      };
    });
  }

  function xiImage(day, details) {
    return window.RFBalanceImage.renderXI({
      matchLabel: day.label,
      leagueName: leagueName(),
      ...details,
      players: playingXI(day.id),
      twelfth: twelfthMan(day.id),
      link: location.host,
      logoSrc: 'img/logo.jpeg'
    });
  }

  // Preview with Share (phones: straight into WhatsApp), Download and Copy. With opts.fields, the
  // typed details redraw the picture.
  function showImageDialog(blob, opts = BALANCES_IMAGE) {
    let file = new File([blob], opts.fileName(), { type: 'image/png' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const canCopy = !!(navigator.clipboard && window.ClipboardItem);
    let url = URL.createObjectURL(blob);
    const root = $('#dialog-root');
    const fields = opts.fields || [];
    root.innerHTML = `<div class="dialog-backdrop"></div>
      <div class="dialog image-dialog" role="dialog" aria-modal="true" aria-labelledby="img-title">
        <h3 id="img-title">${esc(opts.title)}</h3>
        ${fields.length ? `<div class="image-fields">${fields.map(f => `<label><span>${esc(f.label)}</span>
          <input class="field" type="text" maxlength="60" placeholder="${esc(f.placeholder)}" value="${esc(f.value || '')}" data-img-field="${f.key}"></label>`).join('')}</div>` : ''}
        <div class="image-preview"><img src="${url}" alt="${esc(opts.alt)}"></div>
        <div class="dialog-actions">
          <button class="btn btn-ghost" data-img="close">Close</button>
          ${canCopy ? `<button class="btn btn-ghost" data-img="copy">${COPY_ICON} Copy image</button>` : ''}
          <button class="btn ${canShare ? 'btn-ghost' : 'btn-primary'}" data-img="download">Download</button>
          ${canShare ? `<button class="btn btn-whatsapp" data-img="share">${WA_ICON} Share</button>` : ''}
        </div>
      </div>`;
    const close = () => { root.innerHTML = ''; URL.revokeObjectURL(url); document.removeEventListener('keydown', onKey); };
    let redrawTimer;
    root.querySelectorAll('[data-img-field]').forEach(input => input.addEventListener('input', () => {
      clearTimeout(redrawTimer);
      redrawTimer = setTimeout(async () => {
        const values = {};
        root.querySelectorAll('[data-img-field]').forEach(i => { values[i.dataset.imgField] = i.value; });
        blob = await opts.redraw(values);
        if (!root.querySelector('.image-preview img')) return; // closed meanwhile
        URL.revokeObjectURL(url);
        url = URL.createObjectURL(blob);
        file = new File([blob], opts.fileName(), { type: 'image/png' });
        root.querySelector('.image-preview img').src = url;
      }, 350);
    }));
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.dialog-backdrop').addEventListener('click', close);
    root.querySelector('[data-img="close"]').addEventListener('click', close);
    root.querySelector('[data-img="download"]').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = url;
      a.download = opts.fileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
    const copyBtn = root.querySelector('[data-img="copy"]');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('Image copied — paste it into WhatsApp.');
      } catch {
        toast('Copy isn’t allowed here — use Download instead.');
      }
    });
    const shareBtn = root.querySelector('[data-img="share"]');
    if (shareBtn) shareBtn.addEventListener('click', () => {
      navigator.share({ files: [file], title: opts.shareTitle }).catch(() => { /* user cancelled */ });
    });
  }

  // A Pakistani mobile number (0300 1234567, +92 300…) in the international form wa.me expects.
  function waNumber(phone) {
    const d = String(phone || '').replace(/\D/g, '');
    if (/^03\d{9}$/.test(d)) return '92' + d.slice(1);
    if (/^923\d{9}$/.test(d)) return d;
    return '';
  }

  // Opens the player's own chat when they have a valid number, otherwise WhatsApp's chat picker.
  function openWhatsApp(text, phone) {
    window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('Copied — paste it into WhatsApp.');
  }

  // ---------- "My balance" for viewers ----------
  const norm = s => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  // The player this viewer is: their own pick, else a unique match on full name or first name.
  function myPlayer() {
    if (realAdmin()) return null;
    if (isUser()) return findPlayer(session.playerId) || (pastMe() ? findPlayer(session.pastPlayerId) : null) || null;
    const chosen = readStore(ME_KEY);
    if (chosen === NOT_ME) return null;
    if (chosen && findPlayer(chosen)) return findPlayer(chosen);
    const n = norm(session.name);
    const full = state.players.filter(p => norm(p.name) === n);
    if (full.length === 1) return full[0];
    const first = state.players.filter(p => norm(p.name).split(' ')[0] === n);
    return first.length === 1 ? first[0] : null;
  }

  function myBalance() {
    if (realAdmin() || !state.players.length) return '';
    const me = myPlayer();
    if (!me) {
      return `<section class="me-card me-pick">
        <div><span class="day-kind">Your balance</span><h3>Which player are you?</h3></div>
        <select class="field select" data-input="pick-me" aria-label="Choose your name">
          <option value="">Choose your name…</option>
          ${state.players.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
        </select>
      </section>`;
    }
    const c = C.playerCalc(state, me, null, fmt);
    return `<section class="me-card ${netClass(c.net)}">
      <div class="me-text">
        <span class="day-kind">Your balance · ${esc(me.name)}</span>
        <strong class="me-net">${c.net < 0 ? fmt(-c.net) : fmt(c.net)}</strong>
        <span class="me-label">${c.net < 0 ? 'Still to pay' : c.net > 0 ? 'To be paid back to you' : 'All settled'}</span>
        <small class="muted">Paid ${fmt(c.paid)}${c.credit > 0 ? ` + bought ${fmt(c.credit)}` : ''} · Cost ${fmt(c.cost)}</small>
        ${advanceNow(me, c.net) > 0 ? `<small class="adv-due">Advance to pay now: ${fmt(advanceNow(me, c.net))}</small>` : ''}
        ${c.net < 0 && payTo().length ? `<small class="pay-to-line">Pay to ${payTo().map(f => esc(f.value)).join(' · ')}</small>` : ''}
      </div>
      <div class="me-actions">
        <button class="btn btn-gold" data-action="open-player" data-id="${esc(me.id)}">See breakdown</button>
      </div>
    </section>`;
  }

  function leagueName() {
    return state.tournament.name.trim() || 'Tournament';
  }

  // Share of the league fee already paid to management, as a round progress around the club crest.
  function pctRing(pct) {
    const R = 52, C = 2 * Math.PI * R;
    return `<div class="pct-ring" role="img" aria-label="${pct}% of the league fee paid to management" title="${pct}% paid to management">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><linearGradient id="pctGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--gold-light)"/><stop offset="1" style="stop-color:var(--gold-deep)"/></linearGradient></defs>
        <circle class="track" cx="60" cy="60" r="${R}"/>
        ${pct > 0 ? `<circle class="fill" cx="60" cy="60" r="${R}" transform="rotate(-90 60 60)" stroke-dasharray="${(C * pct / 100).toFixed(2)} ${C.toFixed(2)}"/>` : ''}
      </svg>
      <img class="pct-logo" src="img/logo.jpeg" alt="">
      <span class="pct-badge">${pct}%</span>
    </div>`;
  }

  function leagueBlock() {
    const t = C.totals(state, fmt);
    const admin = isAdmin();
    if (!(t.tournamentFee > 0) && !state.tournament.payments.length && !admin) return '';
    const pct = t.tournamentFee > 0 ? Math.min(100, Math.round(t.sentToManagement / t.tournamentFee * 100)) : 0;
    return `<section class="panel league">
      <div class="league-head">
        <div><span class="day-kind">League</span><h3>${esc(leagueName())}</h3>
          ${t.tournamentFee > 0 ? `<span class="league-pct">${pct}% paid to management</span>` : ''}</div>
        ${t.tournamentFee > 0 ? pctRing(pct) : ''}
      </div>
      <div class="league-figs">
        <div><span>League fee</span><strong>${t.tournamentFee > 0 ? fmt(t.tournamentFee) : '—'}</strong>
          ${t.tournamentFee > 0 ? '' : `<small>${admin ? 'Set it on the Days tab' : 'Not set'}</small>`}</div>
        <div><span>${admin ? 'I have paid management' : 'Paid to management'}</span><strong class="pos">${fmt(t.sentToManagement)}</strong></div>
        <div><span>Still owed to management</span><strong class="${t.managementDue > 0 ? 'neg' : ''}">${fmt(t.managementDue)}</strong></div>
        <div ${ownOnly() ? 'hidden' : ''}><span>${admin ? 'In my account' : 'With the manager'}</span><strong class="${t.cashInHand < 0 ? 'neg' : ''}">${fmtNet(t.cashInHand).replace(/^\+/, '')}</strong>
          <small>Collected ${fmt(t.collected)} − management ${fmt(t.sentToManagement)}${t.teamSpent > 0 ? ` − team expenses ${fmt(t.teamSpent)}` : ''}${t.sentToShirt > 0 ? ' (incl. shirt maker)' : ''}</small></div>
      </div>
      <h4 class="league-sub">Payments to management</h4>
      ${paymentEditor(MGMT, state.tournament.payments, '+ Add payment to management')}
    </section>`;
  }

  // Money sent to the shirt maker for the orders (shirts): kept apart from the league's management.
  function shirtBlock() {
    if (!shirtsOn()) return '';
    const t = C.totals(state, fmt);
    const admin = isAdmin();
    if (!(t.chargesSpent > 0) && !state.shirtPayments.length) return '';
    const pct = t.chargesSpent > 0 ? Math.min(100, Math.round(t.sentToShirt / t.chargesSpent * 100)) : 0;
    const got = C.charges(state).reduce((n, x) => n + C.num(x.amount) * (x.received || []).length, 0);
    const names = C.charges(state).map(x => x.title).filter(Boolean);
    return `<section class="panel league shirt-maker">
      <div class="league-head">
        <div><span class="day-kind">Shirts</span><h3>Shirt maker</h3>
          ${t.chargesSpent > 0 ? `<span class="league-pct">${pct}% paid to the shirt maker</span>` : ''}</div>
        ${t.chargesSpent > 0 ? pctRing(pct) : ''}
      </div>
      <div class="league-figs">
        <div><span>Order total</span><strong>${fmt(t.chargesSpent)}</strong><small>${esc(names.join(', ')) || 'Orders'}</small></div>
        <div><span>${admin ? 'I have paid the shirt maker' : 'Paid to the shirt maker'}</span><strong class="pos">${fmt(t.sentToShirt)}</strong></div>
        <div><span>Still owed to the shirt maker</span><strong class="${t.shirtDue > 0 ? 'neg' : ''}">${fmt(t.shirtDue)}</strong></div>
        ${admin ? `<div><span>Collected from players</span><strong>${fmt(C.round2(got))}</strong><small>Marked as sent on Team → Shirt money</small></div>` : ''}
      </div>
      <h4 class="league-sub">Payments to the shirt maker</h4>
      ${paymentEditor(SHIRT, state.shirtPayments, '+ Add payment to shirt maker')}
    </section>`;
  }

  let chargePicker = null;                   // the charge whose player list is open (admin)

  // Admin only: season-wide charges on chosen players (a shirt order). Each gets its own column on the season sheet.
  function chargesBlock() {
    if (!isAdmin() || !state.players.length) return '';
    const rows = C.charges(state).map(x => {
      const chosen = new Set(x.players);
      const open = chargePicker === x.id;
      const attrs = `data-id="${esc(x.id)}"`;
      return `<div class="exp-row">
        <input class="field" type="text" placeholder="Title (e.g. Shirt)" value="${esc(x.title)}" maxlength="80"
          data-input="charge-title" ${attrs} data-focus="cht-${esc(x.id)}" aria-label="Title">
        <span class="money-input"><em>${esc(cur().trim())}</em><input type="text" inputmode="decimal" placeholder="0" value="${esc(x.amount)}"
          data-input="charge-amount" ${attrs} data-focus="cha-${esc(x.id)}" aria-label="Amount for each player"></span>
        <button class="icon-btn danger" data-action="remove-charge" ${attrs} aria-label="Remove ${esc(x.title || 'charge')}">${X_ICON}</button>
        <div class="exp-share ${open ? 'open' : ''}">
          <button class="exp-share-btn ${chosen.size ? 'on' : ''}" data-action="charge-open" ${attrs} aria-expanded="${open}">
            ${icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 15)}
            Charged to: <strong>${chosen.size ? `${chosen.size} player${chosen.size === 1 ? '' : 's'}` : 'nobody yet'}</strong>${chosen.size && C.num(x.amount) > 0 ? ` · ${fmt(C.chargeTotal(state, x))} in all` : ''}</button>
          ${open ? `<div class="exp-pick">
            <p class="muted">Tap the players to charge. Each of them is charged ${C.num(x.amount) > 0 ? fmt(C.num(x.amount)) : 'the amount'}.</p>
            <div class="exp-pick-quick">
              <button class="chip" data-action="charge-set" ${attrs} data-who="squad">Whole squad</button>
              <button class="chip" data-action="charge-set" ${attrs} data-who="none">Nobody</button>
            </div>
            <div class="exp-pick-people">${state.players.filter(p => !isShirtCharge(x) || C.inShirt(p) || chosen.has(p.id)).map(p => `<button class="exp-person ${chosen.has(p.id) ? 'on' : ''}" data-action="charge-toggle" ${attrs} data-player="${esc(p.id)}" aria-pressed="${chosen.has(p.id)}">
              ${chosen.has(p.id) ? icon('<path d="M20 6 9 17l-5-5"/>', 14) : ''}${esc(p.name || 'Unnamed')}</button>`).join('')}</div>
            <button class="btn btn-ghost small" data-action="charge-open" ${attrs}>Done</button>
          </div>` : ''}
        </div>
      </div>`;
    }).join('');
    return `<section class="panel">
      <div class="panel-head"><h3>Orders &amp; extra charges</h3><p class="muted">Charge chosen players for something${shirtsOn() ? ' like a shirt' : ''}. It adds to their balance and gets its own column on the season sheet.</p></div>
      ${rows ? `<div class="exp-rows charge-rows"><div class="exp-head"><span>Title</span><span>Each</span><span></span></div>${rows}</div>` : ''}
      <div class="quick-add"><span class="muted">Add:</span>
        ${shirtsOn() ? '<button class="chip" data-action="add-charge" data-title="Shirt">+ Shirt</button>' : ''}
        <button class="chip" data-action="add-charge" data-title="">+ Other</button>
      </div>
    </section>`;
  }

  // ---------- fixtures: next match, countdown, calendar ----------
  const fmtClock = hhmm => {
    const m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
    if (!m) return '';
    const h = +m[1];
    return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`;
  };
  // Players report half an hour before the match time ("" until the match time is set).
  const reportTime = hhmm => {
    const m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
    if (!m) return '';
    const mins = ((+m[1] * 60 + +m[2] - 30) % 1440 + 1440) % 1440;
    return fmtClock(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
  };
  const dayDiff = iso => Math.round((new Date(`${iso}T00:00:00`) - new Date(`${today()}T00:00:00`)) / 86400000);

  // Real matches the admin hasn't finished, soonest first; ones with no date yet come last.
  function upcomingFixtures() {
    return C.matches(state).filter(m => !m.test && !m.finished)
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '99:99').localeCompare(b.time || '99:99'))
      .filter(m => !m.date || dayDiff(m.date) >= 0);
  }

  // How long to go, live to the second. Without a confirmed time it counts down to the start of match day.
  function countdownHtml(m) {
    const block = (n, label, pad) => `<div class="nm-block"><strong>${pad ? String(n).padStart(2, '0') : n}</strong><span>${label}</span></div>`;
    if (!m.date) return '<p class="nm-msg">Date to be confirmed</p>';
    const confirmed = !!m.time;
    const ms = new Date(`${m.date}T${m.time || '00:00'}:00`) - new Date();
    if (ms <= 0) {
      if (!confirmed) return '<div class="nm-blocks"><div class="nm-block wide"><strong>Today</strong><span>match day</span></div></div>';
      return `<p class="nm-msg">${-ms < 4 * 3600000 ? 'It’s match time' : 'Awaiting the result'}</p>`;
    }
    const s = Math.floor(ms / 1000);
    const sep = '<i class="nm-sep" aria-hidden="true">:</i>';
    return `<div class="nm-blocks">${block(Math.floor(s / 86400), 'days')}${sep}${block(Math.floor(s / 3600) % 24, 'hours', true)}${sep}${block(Math.floor(s / 60) % 60, 'mins', true)}${sep}${block(s % 60, 'secs', true).replace('nm-block', 'nm-block secs')}</div>
      ${confirmed ? '' : '<p class="nm-sub">until match day · time to be confirmed</p>'}`;
  }

  // The admin decides in Settings whether players see these two cards. The admin sees them too, except
  // the fixtures calendar, which they can also hide from themselves.
  const cardShown = key => realAdmin() ? (key !== 'showFixtures' || state.settings.adminShowFixtures) : !!state.settings[key];
  const hiddenNote = key => !state.settings[key] ? '<span class="card-hidden">Hidden from players</span>' : '';

  // Which stats to show for a match: its own, or (until real ones are added) the first test match's, as a sample.
  function scorecardSource(m) {
    const has = id => state.stats[id] && Object.keys(state.stats[id]).length > 0;
    if (has(m.id)) return { id: m.id, sample: null };
    const test = C.matches(state).find(x => x.test && has(x.id));
    return test ? { id: test.id, sample: test } : null;
  }

  // ---------- other league teams ----------
  // Their logos, matched on the opponent's name ignoring case, spaces and punctuation.
  const TEAMS = [
    { name: 'Pak 11', keys: ['pak11', 'pakistan11'], logo: 'img/teams/pak11.png' },
    { name: 'Anggler', keys: ['anggler', 'angler'], logo: 'img/teams/anggler.png' },
    { name: 'Rage Rovers', keys: ['ragerovers', 'rage'], logo: 'img/teams/rage-rovers.png' },
    { name: 'Raptors', keys: ['raptors', 'raptor'], logo: 'img/teams/raptors.png' },
    { name: 'Galacticos', keys: ['galacticos', 'galactico'], logo: 'img/teams/galacticos.png' }
  ];
  function teamLogo(name) {
    const n = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!n) return '';
    const t = TEAMS.find(x => x.keys.some(k => n === k || n.includes(k)));
    return t ? t.logo : '';
  }

  // ---------- Playing XI announcement ----------
  function setAnnounced(matchId, on) {
    const m = state.matches.find(x => x.id === matchId);
    if (m) m.announced = !!on;
  }
  const xiOf = m => state.players.filter(p => p.att[m.id]);
  // Whether this viewer may see a match's XI: once announced, or (as a preview) the admin.
  const xiPublic = m => !!m.announced && xiOf(m).length > 0;

  function announceButton(m, cls = 'btn-gold') {
    if (!isAdmin() || m.finished || !xiOf(m).length) return '';
    return m.announced
      ? `<button class="btn btn-ghost small" data-action="unannounce-xi" data-id="${esc(m.id)}">Hide Playing XI</button>`
      : `<button class="btn ${cls}" data-action="announce-xi" data-id="${esc(m.id)}">${icon('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>', 18)} Announce Playing XI</button>`;
  }

  // "See details" for a match: the scorecard once finished, else the announced XI, else the full squad.
  const opponentLogo = m => teamLogo(m.opponent) ? `<img class="sheet-opp-logo" src="${teamLogo(m.opponent)}" alt="${esc(m.opponent)} logo">` : '';

  function sheetMatchInfo() {
    const m = C.matches(state).find(x => x.id === sheet.id);
    if (!m) return '';
    const preview = !m.announced && isAdmin() && xiOf(m).length > 0;
    const html = m.finished ? sheetScorecard() : xiPublic(m) || preview ? sheetLineup(m, preview) : sheetSquad(m);
    return html.replace(/<\/div>\s*$/, `${matchExtras(m)}</div>`);
  }

  function lineupHead(m, kind) {
    return `<header class="sheet-head">
        <div>${opponentLogo(m)}<span class="day-kind">${kind}</span><h2>Red Falcons v ${m.opponent ? esc(m.opponent) : 'TBC'}</h2>
          <p class="muted">${esc(matchInfo(m)) || m.label}</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>`;
  }

  const roleTags = p => [isCaptain(p) && 'c', p.viceCaptain && 'vc', isKeeper(p) && 'wk'].filter(Boolean)
    .map(t => `<span class="lu-tag ${t}">${t.toUpperCase()}</span>`).join('');

  function sheetLineup(m, preview) {
    const xi = battingOrderOf(m.id);
    const twelfth = findPlayer(state.twelfth[m.id]);
    const row = (p, n, extra = '') => `<li class="lu-row ${extra}">
        <span class="lu-n">${n}</span>${avatar(p, 40)}
        <span class="lu-name"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span>
        <span class="lu-tags">${roleTags(p)}</span>
      </li>`;
    return `${lineupHead(m, preview ? 'Playing XI · not announced' : 'Playing XI')}
      <div class="sheet-body lu">
        ${preview ? `<div class="finish-box"><span>${icon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 18)}<span><strong>Only you can see this</strong><small>Players see the full squad until you announce the XI.</small></span></span>${announceButton(m)}</div>` : ''}
        <h3 class="sub first">Batting order <span class="nf-note">(not finalized)</span> <span class="muted">${xi.length} players</span></h3>
        <ol class="lu-list">${xi.map((p, i) => row(p, i + 1, i < 2 ? 'opener' : '')).join('')}</ol>
        ${twelfth ? `<h3 class="sub">12th man</h3><ol class="lu-list">${row(twelfth, 12, 'twelfth')}</ol>` : ''}
        ${!preview && isAdmin() ? `<p class="lu-admin">${announceButton(m)}</p>` : ''}
      </div>`;
  }

  function sheetSquad(m) {
    const squad = state.players.filter(C.inTournament);
    return `${lineupHead(m, 'Squad')}
      <div class="sheet-body lu">
        <p class="lu-note">${icon('<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/>', 16)} The Playing XI will be announced before match day.</p>
        <h3 class="sub first">Red Falcons squad <span class="muted">${squad.length} players</span></h3>
        <ul class="lu-list squad">${squad.map(p => `<li class="lu-row">
            ${avatar(p, 40)}<span class="lu-name"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span>
            <span class="lu-tags">${roleTags(p)}</span></li>`).join('')}</ul>
      </div>`;
  }

  // How each of our batters got out, in the usual scorecard words.
  const HOW_OUT = [['', 'How out…'], ['bowled', 'Bowled'], ['caught', 'Caught'], ['lbw', 'LBW'], ['runout', 'Run out'], ['stumped', 'Stumped'],
    ['hitwicket', 'Hit wicket'], ['retired', 'Retired'], ['other', 'Other']];
  function dismissalText(e) {
    if (!e.out) return 'not out';
    const b = (e.bowler || '').trim(), f = (e.fielder || '').trim();
    switch (e.dismissal) {
      case 'bowled': return b ? `b ${b}` : 'bowled';
      case 'caught': return f && b && f.toLowerCase() === b.toLowerCase() ? `c & b ${b}` : `c ${f || 'sub'}${b ? ` b ${b}` : ''}`;
      case 'lbw': return b ? `lbw b ${b}` : 'lbw';
      case 'runout': return f ? `run out (${f})` : 'run out';
      case 'stumped': return `st ${f || 'keeper'}${b ? ` b ${b}` : ''}`;
      case 'hitwicket': return b ? `hit wicket b ${b}` : 'hit wicket';
      case 'retired': return 'retired';
      default: return 'out';
    }
  }
  // Extras the opposition gave in our innings: byes, leg byes, wides, no-balls.
  const extrasOfMatch = m => {
    const n = String((m && m.extras) || '').split(',').map(x => parseInt(x, 10) || 0);
    const [b, lb, w, nb] = [n[0] || 0, n[1] || 0, n[2] || 0, n[3] || 0];
    return { b, lb, w, nb, total: b + lb + w + nb, any: !!(m && m.extras) };
  };

  // The Red Falcons' own batting, bowling and fielding tables for a match, from the stats we record.
  function ourInnings(m, src) {
    const name = p => `${esc(p.name)}${isCaptain(p) ? ' (c)' : ''}${isKeeper(p) ? ' †' : ''}`;
    const tw = findPlayer(state.twelfth[src.id]);
    const order = batOrderOf(src.id).filter(p => p !== tw || C.twelfthPlays(state, src.id));
    const rows = order.map(p => ({ p, e: C.statOf(state, src.id, p.id) }));
    const batters = rows.filter(r => C.batted(r.e));
    const dnb = order.filter(p => !batters.some(r => r.p.id === p.id));
    const runs = batters.reduce((s, r) => s + C.runsOf(r.e), 0);
    const balls = batters.reduce((s, r) => s + r.e.balls, 0);
    const outs = batters.filter(r => r.e.out).length;
    const bowlers = rows.filter(r => C.bowled(r.e));
    const catchers = rows.filter(r => r.e.catches > 0);
    const matchRow = C.matches(state).find(x => x.id === src.id);
    const ex = extrasOfMatch(matchRow);
    // Wickets at the same score go in the order they fell: "1.0" before "1.2".
    const ballOf = o => { const m = /^(\d+)(?:\.(\d))?$/.exec(String(o || '').trim()); return m ? +m[1] * C.ballsPerOver() + (+m[2] || 0) : Infinity; };
    const fall = batters.filter(r => r.e.out && r.e.fowScore != null).sort((a, b) => a.e.fowScore - b.e.fowScore || ballOf(a.e.fowOver) - ballOf(b.e.fowOver))
      .map((r, i) => `${i + 1}-${r.e.fowScore} (${esc(r.p.name)}${r.e.fowOver ? `, ${esc(r.e.fowOver)} ov` : ''})`);
    const batRows = batters.map(r => `<tr><td class="sc-name"><strong>${name(r.p)}</strong><small>${esc(dismissalText(r.e))}</small></td>
      <td class="sc-main">${C.runsOf(r.e)}</td><td>${r.e.balls}</td><td>${r.e.fours}</td><td>${r.e.sixes}</td><td>${SR(C.runsOf(r.e), r.e.balls)}</td></tr>`).join('');
    const bowlRows = bowlers.map(r => `<tr><td class="sc-name"><strong>${name(r.p)}</strong></td>
      <td>${C.oversOf(r.e.bowlBalls)}</td><td>${C.concededOf(r.e)}</td><td class="sc-main">${r.e.wickets}</td><td>${ECON(C.concededOf(r.e), r.e.bowlBalls)}</td><td>${r.e.wides}</td><td>${r.e.noBalls}</td></tr>`).join('');
    return `
        <div class="sc-title"><h3>Red Falcons innings</h3><strong>${runs + ex.total}/${outs} <small>(${C.oversOf(balls)} ov)</small></strong></div>
        <div class="table-wrap"><table class="sc-table">
          <thead><tr><th class="sc-name">Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
          <tbody>${batRows || '<tr><td colspan="6" class="muted">Nobody batted.</td></tr>'}
            <tr class="sc-extras"><td class="sc-name">Extras</td><td class="sc-main">${ex.any ? ex.total : '—'}</td><td colspan="4">${ex.any ? `(b ${ex.b}, lb ${ex.lb}, w ${ex.w}, nb ${ex.nb})` : 'not recorded'}</td></tr>
            <tr class="sc-total"><td class="sc-name">Total</td><td class="sc-main">${runs + ex.total}</td><td colspan="4">${outs} wkts · ${C.oversOf(balls)} overs</td></tr></tbody>
        </table></div>
        ${dnb.length ? `<p class="sc-dnb"><strong>Did not bat:</strong> ${dnb.map(name).join(', ')}</p>` : ''}
        ${fall.length ? `<p class="sc-dnb"><strong>Fall of wickets:</strong> ${fall.join(', ')}</p>` : ''}
        <div class="sc-title"><h3>Red Falcons bowling</h3></div>
        <div class="table-wrap"><table class="sc-table">
          <thead><tr><th class="sc-name">Bowler</th><th>O</th><th>R</th><th>W</th><th>Econ</th><th>Wd</th><th>NB</th></tr></thead>
          <tbody>${bowlRows || '<tr><td colspan="7" class="muted">No bowling recorded.</td></tr>'}</tbody>
        </table></div>
        ${catchers.length ? `<p class="sc-dnb"><strong>Catches:</strong> ${catchers.map(r => `${name(r.p)} (${r.e.catches})`).join(', ')}</p>` : ''}
        <p class="muted sc-note">${ex.any ? 'Total is the batters’ runs plus extras.' : 'Total is the batters’ runs; extras haven’t been entered.'} The opposition’s batting isn’t recorded here.</p>
    `;
  }

  // A scorecard in the usual cricket layout: batting, bowling and fielding for the Red Falcons.
  function sheetScorecard() {
    const m = C.matches(state).find(x => x.id === sheet.id);
    if (!m) return '';
    const src = scorecardSource(m);
    const head = `<header class="sheet-head">
        <div>${opponentLogo(m)}<span class="day-kind">Scorecard</span><h2>Red Falcons v ${m.opponent ? esc(m.opponent) : 'TBC'}</h2>
          <p class="muted">${esc(matchInfo(m)) || m.label} ${resultChip(m)}</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>`;
    if (!src) {
      // The admin sees here what the last refresh did about this scorecard, and can ask for it again.
      const tried = liveAdmin() ? `<div class="hpl-cards">
          <button class="btn btn-gold small" data-action="hpl-refresh" ${hplRefreshing ? 'disabled' : ''}>Fetch the scorecard from ${leagueSite()}</button>
          ${scorecardReport.length ? scorecardReport.map(c => `<p class="hpl-card ${esc(c.status)}"><strong>${esc(c.match)}</strong> · ${esc(c.message)}${c.sample ? `<details><summary>What the page looked like</summary><pre>${esc(c.sample)}</pre></details>` : ''}</p>`).join('')
            : '<p class="hpl-card">Not tried yet since the server started. Tap the button.</p>'}</div>` : '';
      return `${head}<div class="sheet-body"><p class="muted center">The scorecard appears here once the match stats are added.</p>${tried}</div>`;
    }
    return `${head}
      <div class="sheet-body sc">
        ${src.sample ? `<p class="sc-sample">Sample scorecard, taken from ${src.sample.label}. It is replaced by ${m.label}’s own stats once they are added.</p>` : ''}
        ${ourInnings(m, src)}
      </div>`;
  }

  // ---------- match-day weather ----------
  // Free forecast from Open-Meteo (no key): the venue name is looked up once, then the match day's forecast, which
  // only exists up to 16 days ahead. Anything that fails just leaves the weather line out.
  const wxCache = {};          // "venue|date" -> { ok, ... } | { ok: false }
  const wxBusy = {};
  const WX_CODES = [
    [[0], 'Clear sky', '☀️'], [[1], 'Mostly clear', '🌤️'], [[2], 'Partly cloudy', '⛅'], [[3], 'Overcast', '☁️'],
    [[45, 48], 'Foggy', '🌫️'], [[51, 53, 55, 56, 57], 'Drizzle', '🌦️'], [[61, 63, 65, 66, 67], 'Rain', '🌧️'],
    [[71, 73, 75, 77, 85, 86], 'Snow', '❄️'], [[80, 81, 82], 'Rain showers', '🌦️'], [[95, 96, 99], 'Thunderstorm', '⛈️']
  ];
  const wxInfo = code => WX_CODES.find(c => c[0].includes(code)) || [[], 'Weather', '🌡️'];

  async function geocodeVenue(venue) {
    const key = 'rf.geo.' + venue.toLowerCase();
    const hit = readStore(key);
    if (hit) return hit;
    const tries = [venue, ...venue.split(',').map(x => x.trim()).filter(Boolean).reverse()];
    for (const q of [...new Set(tries)]) {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en`).then(x => x.json());
      const g = r && r.results && r.results[0];
      if (g) { const loc = { lat: g.latitude, lon: g.longitude, place: g.name }; writeStore(key, loc); return loc; }
    }
    return null;
  }

  function ensureWeather(m) {
    if (!m || !m.date || !(m.venue || '').trim()) return;
    const n = dayDiff(m.date);
    if (n < 0 || n > 15) return;
    const key = `${m.venue.trim()}|${m.date}`;
    if (wxCache[key] || wxBusy[key]) return;
    wxBusy[key] = true;
    (async () => {
      try {
        const loc = await geocodeVenue(m.venue.trim());
        if (!loc) throw new Error('place');
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&timezone=auto&start_date=${m.date}&end_date=${m.date}`
          + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max';
        const d = (await fetch(u).then(x => x.json())).daily;
        if (!d || !d.time || !d.time.length) throw new Error('range');
        wxCache[key] = { ok: true, code: d.weather_code[0], hi: Math.round(d.temperature_2m_max[0]), lo: Math.round(d.temperature_2m_min[0]),
          rain: d.precipitation_probability_max[0], wind: Math.round(d.wind_speed_10m_max[0]), place: loc.place };
      } catch { wxCache[key] = { ok: false }; }
      delete wxBusy[key];
      render();
    })();
  }

  function weatherLine(m) {
    if (!m || !m.date || !(m.venue || '').trim()) return '';
    ensureWeather(m);
    const w = wxCache[`${m.venue.trim()}|${m.date}`];
    if (!w || !w.ok) return '';
    const [, label, emoji] = wxInfo(w.code);
    const wet = w.rain != null && w.rain >= 60;
    return `<div class="nm-weather ${wet ? 'wet' : ''}" title="Forecast for ${esc(w.place)}">
      <span class="wx-emoji" aria-hidden="true">${emoji}</span>
      <span class="wx-main"><strong>${label}</strong><small>${w.hi}° / ${w.lo}° · ${w.rain == null ? '—' : w.rain}% chance of rain · wind ${w.wind} km/h</small></span>
      ${wet ? '<em class="wx-warn">Rain likely</em>' : ''}
    </div>`;
  }

  // The Summary's match-day poster: crest vs opponent, a scoreboard countdown, details and the XI if announced.
  function nextMatchCard() {
    if (!cardShown('showNextMatch')) return '';
    const m = upcomingFixtures()[0];
    if (!m) return '';
    const ic = (d, n = 16) => icon(d, n);
    const days = m.date ? dayDiff(m.date) : null;
    const status = days == null ? 'Date to be confirmed' : days === 0 ? 'Match day!' : days === 1 ? 'Tomorrow' : `In ${days} days`;
    const opp = (m.opponent || '').trim();
    const initials = opp ? opp.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '?';
    const xi = xiPublic(m) ? xiOf(m) : [];
    const pending = !m.announced && isAdmin() && xiOf(m).length > 0;
    const chips = [
      `<span class="nm-chip">${ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>')} ${esc(m.date ? formatMatchDate(m.date) : 'Date to be confirmed')}</span>`,
      `<span class="nm-chip ${m.time ? '' : 'tbc'}">${ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')} ${m.time ? esc(fmtClock(m.time)) : 'Time to be confirmed'}</span>`,
      m.venue ? `<span class="nm-chip">${ic('<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>')} ${esc(m.venue)}</span>` : ''
    ].join('');
    const squad = xi.length
      ? `<div class="nm-xi"><span class="nm-xi-faces">${xi.slice(0, 11).map(p => `<span title="${esc(p.name)}">${avatar(p, 34)}</span>`).join('')}</span>
          <span class="nm-xi-text"><strong>Playing XI announced</strong><small>${xi.length} player${xi.length === 1 ? '' : 's'}${state.twelfth[m.id] ? ' + 12th man' : ''}</small></span></div>`
      : pending
        ? `<div class="nm-xi none">${ic('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 18)}<span class="nm-xi-text"><strong>XI picked · not announced</strong><small>Players see “XI not announced yet”</small></span></div>`
        : `<div class="nm-xi none">${ic('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>', 18)}<span class="nm-xi-text"><strong>XI not announced yet</strong><small>Watch this space before match day</small></span></div>`;
    return `<section class="panel nm-card ${days === 0 ? 'today' : ''}" data-nm="${esc(m.id)}">
      <span class="nm-sweep" aria-hidden="true"></span>
      <div class="nm-top">
        <span class="nm-kicker">${ic('<path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.4 7.2 16.9l.9-5.4L4.2 7.7l5.4-.8z"/>', 14)} Next match · ${m.label} ${hiddenNote('showNextMatch')}</span>
        <span class="nm-status">${esc(status)}</span>
      </div>
      <p class="nm-league">${esc(leagueName())}</p>
      <div class="nm-face">
        <div class="nm-team us"><span class="nm-badge crest"><img src="img/logo.jpeg" alt=""></span><strong>Red Falcons</strong></div>
        <div class="nm-vs"><span>VS</span></div>
        <div class="nm-team them">${teamLogo(opp)
          ? `<span class="nm-badge logo"><img src="${teamLogo(opp)}" alt="${esc(opp)} logo"></span>`
          : `<span class="nm-badge opp">${esc(initials)}</span>`}<strong>${opp ? esc(opp) : 'Opponent TBC'}</strong></div>
      </div>
      <div class="nm-count" data-id="${esc(m.id)}">${countdownHtml(m)}</div>
      <div class="nm-chips">${chips}</div>
      ${weatherLine(m)}
      ${predictBlock(m, true)}
      <div class="nm-foot">
        ${squad}
        <div class="nm-actions">
          ${m.venue ? `<a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.venue)}" target="_blank" rel="noopener">${ic('<path d="m3 11 19-9-9 19-2-8-8-2z"/>', 18)} Directions</a>` : ''}
          ${pending ? announceButton(m) : ''}
          <button class="btn ${pending ? 'btn-ghost' : 'btn-gold'} nm-details" data-action="open-scorecard" data-id="${esc(m.id)}">See details</button>
        </div>
      </div>
    </section>`;
  }

  // Every league fixture with its date: upcoming first, then the ones already played.
  function fixturesPanel() {
    if (!cardShown('showFixtures')) return '';
    const real = C.matches(state).filter(m => !m.test);
    if (!real.length) return '';
    const byDate = (a, b) => (a.date || '9999').localeCompare(b.date || '9999');
    const open = real.filter(m => !m.finished).sort(byDate);
    const done = real.filter(m => m.finished).sort(byDate).reverse();
    const badge = x => {
      const lg = teamLogo(x.opponent);
      const ini = x.opponent ? x.opponent.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() : '?';
      return lg ? `<span class="fx-badge"><img src="${lg}" alt=""></span>` : `<span class="fx-badge ini">${esc(ini)}</span>`;
    };
    const tag = x => {
      if (x.finished) { const r = RESULTS.find(q => q[0] === x.result); return r ? `<em class="fx-tag res ${x.result}">${r[1]}</em>` : '<em class="fx-tag done">Played</em>'; }
      if (!x.date) return '<em class="fx-tag">Date TBC</em>';
      const n = dayDiff(x.date);
      return `<em class="fx-tag ${n === 0 ? 'now' : ''}">${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 ? `In ${n} days` : 'Awaiting result'}</em>`;
    };
    const row = x => {
      const dt = x.date ? new Date(`${x.date}T00:00:00`) : null;
      return `<li><button type="button" class="fx-row ${x.finished ? 'played' : ''}" data-action="open-scorecard" data-id="${esc(x.id)}">
        <span class="fx-day">${dt ? `<b>${dt.getDate()}</b><small>${dt.toLocaleDateString('en-GB', { month: 'short' })}</small>` : '<b>—</b><small>TBC</small>'}</span>
        ${badge(x)}
        <span class="fx-what"><strong>${x.opponent ? `vs ${esc(x.opponent)}` : 'Opponent TBC'}</strong>
          <small>${esc(x.label)}${dt ? ` · ${dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</small></span>
        ${tag(x)}
      </button></li>`;
    };
    const group = (title, list) => list.length ? `<h4 class="fx-group">${title} <span>${list.length}</span></h4><ul class="fx-list">${list.map(row).join('')}</ul>` : '';
    return `<section class="panel fx-panel">
      <div class="fx-top">
        <span class="fx-kicker">${icon('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 14)} Our fixtures ${hiddenNote('showFixtures')}</span>
        <strong class="fx-heading">${esc(leagueName())}</strong>
      </div>
      ${group('Upcoming', open)}${group('Played', done)}
    </section>`;
  }

  // Keeps the countdown ticking while the Summary screen is open.
  setInterval(() => {
    document.querySelectorAll('.nm-count').forEach(el => {
      const m = C.matches(state || { matches: [], trainings: [] }).find(x => x.id === el.dataset.id);
      if (m) el.innerHTML = countdownHtml(m);
    });
  }, 1000);

  const realMatchCount = () => state.matches.filter(m => !m.test && matchVisible(m)).length;

  // Settings → Who can see what → "Only their own": a player's Money tab is just their own balance, payments and costs.
  function viewMyMoney() {
    const me = myPlayer();
    if (!me) return `${pageHead('My money', '')}<section class="panel"><p class="muted">Your account isn’t linked to a squad player yet.</p></section>`;
    const c = C.playerCalc(state, me, C.allStats(state), fmt);
    const to = payTo();
    return `${pageHead('My money', 'Your own balance, payments and costs.')}
      <section class="panel">
        <div class="net-hero ${netClass(c.net)}"><span>${netText(c.net)}</span><strong>${fmtNet(c.net)}</strong>
          <small>Paid ${fmt(c.paid)}${c.credit > 0 ? ` + Bought ${fmt(c.credit)}` : ''} − Cost ${fmt(c.cost)}</small></div>
        ${c.usedSoFar < c.cost ? `<div class="so-far">
          <div><span>Used so far</span><strong>${fmt(c.usedSoFar)}</strong><small>Matches played, trainings and expenses</small></div>
          <div class="${netClass(c.left)}"><span>${c.left >= 0 ? 'Left of your money' : 'Short so far'}</span><strong>${fmtNet(c.left)}</strong><small>${c.left > 0 ? 'Paid back if you leave now' : c.left < 0 ? 'Owed even without future matches' : 'All used'}</small></div>
        </div>` : ''}
        ${advanceStatus(me, c.net)}
        ${c.net < 0 && to.length ? `<p class="pay-to-line">Pay to ${to.map(f => esc(f.value)).join(' · ')}</p>` : ''}
      </section>
      <section class="panel"><div class="panel-head"><h3>Payments <span class="muted">${fmt(c.paid)}</span></h3></div>${paymentEditor(me.id, me.payments, '')}</section>
      <section class="panel"><div class="panel-head"><h3>Costs <span class="muted">${fmt(c.cost)}</span></h3><p>How your share is worked out.</p></div>
        <ul class="breakdown">${c.lines.length ? c.lines.map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join('') : '<li class="none">No cost yet</li>'}</ul></section>
      ${c.creditLines.length ? `<section class="panel"><div class="panel-head"><h3>Bought for the team <span class="muted">${fmt(c.credit)}</span></h3></div>
        <ul class="breakdown credit">${c.creditLines.map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join('')}</ul></section>` : ''}`;
  }

  // ---------- Contributions: what each player cost, match by match ----------
  let contribView = 'all';   // 'all' | 'fee' (the league match money only) | 'exp' (expenses only)
  // What the table and the picture both show: the days, each player's costs, and the view's cell and total values.
  function contribModel() {
    const stats = C.allStats(state);
    const tour = C.tournamentStats(state, stats);
    const ms = C.days(state).filter(d => C.isCharged(d) && (d.type !== 'match' || matchVisible(d)));
    const players = state.players.filter(seesMoneyOf);
    if (!ms.length || !players.length) return { ms, players, rows: [] };
    const rows = players.map(p => ({ p, c: C.matchCosts(state, p, stats, tour), credit: C.playerCalc(state, p, stats, fmt, tour).credit }));
    const sum = f => C.round2(rows.reduce((t, r) => t + f(r.c), 0));
    const hasOther = contribView !== 'exp' && rows.some(r => Math.abs(r.c.leagueOther) >= 0.005), hasCharge = contribView !== 'fee' && rows.some(r => r.c.charges > 0);
    // The view picks what the cells and totals count: everything, only the league match money, or only expenses.
    const val = m => !m ? 0 : contribView === 'fee' ? m.league : contribView === 'exp' ? C.round2(m.total - m.league) : m.total;
    const rowTotal = c => contribView === 'fee' ? C.round2(Object.values(c.matches).reduce((t, m) => t + m.league, 0) + c.leagueOther)
      : contribView === 'exp' ? C.round2(Object.values(c.matches).reduce((t, m) => t + m.total - m.league, 0) + c.charges) : c.total;
    // Paid till today = what the player transferred plus what they paid out of pocket for the team (lunch, balls…).
    const paidOf = r => C.round2(C.paidTotal(r.p) + r.credit);
    const paidAll = C.round2(rows.reduce((t, r) => t + paidOf(r), 0));
    // Remaining = what the player cost (this view's total) − paid till today.
    const remaining = r => C.round2(rowTotal(r.c) - paidOf(r));
    const remainingAll = C.round2(rows.reduce((t, r) => t + remaining(r), 0));
    return { ms, players, rows, sum, hasOther, hasCharge, val, rowTotal, remaining, remainingAll, paidOf, paidAll };
  }

  function viewContrib() {
    const { ms, players, rows, sum, hasOther, hasCharge, val, rowTotal, remaining, remainingAll, paidOf, paidAll } = contribModel();
    if (!rows.length) {
      return `${pageHead('Contributions', 'What each player cost, match by match.')}<section class="panel"><p class="muted">${players.length ? 'No finished matches yet.' : 'Nothing to show yet.'}</p></section>`;
    }
    const cell = m => {
      const v = val(m);
      if (!m || v <= 0) return `<td class="league-cell">${m && m.played ? '<span class="muted">0</span>' : '—'}</td>`;
      return `<td class="league-cell"><strong>${fmt(v)}</strong></td>`;
    };
    // Remaining = total − paid till today: red while the player still owes, green once they are ahead.
    const remCell = v => `<td class="strong ${v > 0.005 ? 'neg' : v < -0.005 ? 'pos' : ''}">${fmt(v)}</td>`;
    const seg = `<div class="seg-tabs">${[['all', 'All'], ['fee', 'Match fee'], ['exp', 'Expenses']].map(([id, l]) => `<button class="seg-btn ${contribView === id ? 'on' : ''}" data-action="contrib-view" data-id="${id}">${l}</button>`).join('')}</div>`;
    return `${pageHead('Contributions', 'What each player cost per match and training. Tap a player for the details.',
      isAdmin() ? `<div class="share-row"><button class="btn btn-gold" data-action="share-contrib">${IMAGE_ICON} Share as image</button>
        <button class="btn btn-gold" data-action="share-contrib-pdf">${icon('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>', 18)} Share as PDF</button></div>` : '')}
      <section class="panel">${seg}<div class="table-wrap"><table class="sheet-table">
        <thead><tr><th class="sticky">#</th><th class="sticky sticky-2">Player</th>
          ${ms.map(m => `<th class="day-col ${m.type}" title="${esc(m.label)}${m.opponent ? ' vs ' + esc(m.opponent) : ''}">${m.short}<small>${esc(m.opponent || m.desc || '')}</small></th>`).join('')}
          ${hasOther ? '<th class="day-col tour" title="League fee not tied to a played match: matches still to come, divided fee, rounding">Unplayed match due</th>' : ''}${hasCharge ? '<th class="day-col charge">Shirt Price</th>' : ''}
          <th title="Money the player transferred plus what they paid out of pocket for the team (lunch, balls…)">Paid till today</th><th>Total</th><th title="Total − paid till today. Negative: the team owes them.">Remaining</th></tr></thead>
        <tbody>${rows.map((r, i) => { const { p, c } = r; return `<tr data-action="open-contrib" data-id="${esc(p.id)}"><td class="sticky">${i + 1}</td><td class="sticky sticky-2 name-cell"><span class="pl-namecell">${avatar(p, 30)}<button class="pl-name">${esc(p.name)}</button><button class="icon-btn exp-btn mini" data-action="open-player" data-id="${esc(p.id)}" aria-label="Expense card for ${esc(p.name)}" title="Expenses and payments">${WALLET_ICON}</button></span></td>
          ${ms.map(m => cell(c.matches[m.id])).join('')}
          ${hasOther ? `<td class="league-cell">${Math.abs(c.leagueOther) >= 0.005 ? fmt(c.leagueOther) : '—'}</td>` : ''}${hasCharge ? `<td class="league-cell">${c.charges > 0 ? fmt(c.charges) : '—'}</td>` : ''}
          <td>${fmt(paidOf(r))}</td><td class="strong">${fmt(rowTotal(c))}</td>${remCell(remaining(r))}</tr>`; }).join('')}</tbody>
        <tfoot><tr><td class="sticky"></td><td class="sticky sticky-2">Total</td>
          ${ms.map(m => `<td>${fmt(sum(c => val(c.matches[m.id])))}</td>`).join('')}
          ${hasOther ? `<td>${fmt(sum(c => c.leagueOther))}</td>` : ''}${hasCharge ? `<td>${fmt(sum(c => c.charges))}</td>` : ''}
          <td>${fmt(paidAll)}</td><td>${fmt(sum(rowTotal))}</td>${remCell(remainingAll)}</tr></tfoot>
      </table></div></section>`;
  }

  // The contributions table as a picture for the group, in whichever view (All / Match fee / Expenses) is open.
  function contribImage() {
    const { ms, rows, sum, hasOther, hasCharge, val, rowTotal, remaining, remainingAll, paidOf, paidAll } = contribModel();
    const cell = v => v > 0 ? fmt(v) : '';
    const cols = ms.map(m => ({ label: m.short, sub: m.opponent || m.desc || '', type: m.type }));
    if (hasOther) cols.push({ label: 'Unplayed', sub: 'match due', type: 'tour' });
    if (hasCharge) cols.push({ label: shirtsOn() ? 'Shirt Price' : 'Orders', sub: '', type: 'charge' });
    return window.RFBalanceImage.renderTable({
      viewLabel: { all: 'All contributions', fee: 'Match fee only', exp: 'Expenses only' }[contribView],
      cols,
      rows: rows.map(r => { const { p, c } = r; return ({
        name: p.name,
        cells: [...ms.map(m => cell(val(c.matches[m.id]))), ...(hasOther ? [Math.abs(c.leagueOther) >= 0.005 ? fmt(c.leagueOther) : ''] : []), ...(hasCharge ? [cell(c.charges)] : [])],
        total: fmt(rowTotal(c)),
        paid: fmt(paidOf(r)),
        remaining: fmt(remaining(r))
      }); }),
      totals: { cells: [...ms.map(m => fmt(sum(c => val(c.matches[m.id])))), ...(hasOther ? [fmt(sum(c => c.leagueOther))] : []), ...(hasCharge ? [fmt(sum(c => c.charges))] : [])], total: fmt(sum(rowTotal)), paid: fmt(paidAll), remaining: fmt(remainingAll) },
      dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      link: location.host,
      logoSrc: 'img/logo.jpeg'
    });
  }

  // ---------- Contributions as a PDF: every player's costing, match by match, and what they have paid ----------
  let pdfLibs = null;
  function loadPdfLibs() {
    if (window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API.autoTable) return Promise.resolve();
    if (pdfLibs) return pdfLibs;
    const load = src => new Promise((ok, fail) => {
      const el = document.createElement('script');
      el.src = src; el.onload = ok; el.onerror = () => fail(new Error('Could not load ' + src));
      document.head.appendChild(el);
    });
    pdfLibs = load('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
      .then(() => load('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'))
      .catch(e => { pdfLibs = null; throw e; });
    return pdfLibs;
  }

  async function contribPdf() {
    await loadPdfLibs();
    const prevView = contribView;
    contribView = 'all';   // the PDF always has the full costing
    let model;
    try { model = contribModel(); } finally { contribView = prevView; }
    const { ms, rows } = model;
    const stats = C.allStats(state), tour = C.tournamentStats(state, stats);
    // The PDF's built-in font has no rupee sign or non-Latin letters.
    const ascii = t => String(t == null ? '' : t).replace(/[^\x20-\x7E]/g, c => (c === '–' || c === '—' || c === '−') ? '-' : c === '·' ? '|' : '?');
    const money = n => 'Rs ' + C.round2(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(C.round2(n)) ? 0 : 2, maximumFractionDigits: 2 });
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const W = doc.internal.pageSize.getWidth(), M = 36;
    const RED = [140, 20, 30], GOLD = [168, 124, 20];
    const heading = (text, y, size = 16) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(size); doc.setTextColor(...RED); doc.text(ascii(text), M, y); doc.setTextColor(0); };
    const when = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const head = { fillColor: RED, textColor: 255, fontStyle: 'bold' };
    const rightCols = idx => Object.fromEntries(idx.map(i => [i, { halign: 'right' }]));

    // Page 1: everyone at a glance.
    heading('Red Falcons - Contributions', 52, 20);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90);
    doc.text(ascii('What each player cost, what they have paid till today and what remains. Updated ' + when), M, 70);
    doc.setTextColor(0);
    const data = rows.map(r => ({ p: r.p, c: r.c, credit: r.credit, paid: C.paidTotal(r.p), paidAll: C.round2(C.paidTotal(r.p) + r.credit) }));
    const totalAll = C.round2(data.reduce((t, r) => t + r.c.total, 0)), paidSum = C.round2(data.reduce((t, r) => t + r.paidAll, 0));
    doc.autoTable({
      startY: 84, margin: { left: M, right: M }, theme: 'striped', styles: { fontSize: 10, cellPadding: 5 }, headStyles: head,
      head: [['#', 'Player', 'Total', 'Paid till today', 'Remaining']],
      body: data.map((r, i) => [i + 1, r.p.name || 'Unnamed', money(r.c.total), money(r.paidAll), money(r.c.total - r.paidAll)]),
      foot: [['', 'Total', money(totalAll), money(paidSum), money(totalAll - paidSum)]], footStyles: { fillColor: [235, 228, 210], textColor: 0, fontStyle: 'bold' },
      columnStyles: rightCols([2, 3, 4]),
      didParseCell: h => { if (h.section === 'body' && h.column.index === 4) { const v = C.round2(data[h.row.index].c.total - data[h.row.index].paidAll); h.cell.styles.textColor = v > 0.005 ? [190, 30, 30] : v < -0.005 ? [20, 120, 60] : 0; } }
    });
    doc.setFontSize(8); doc.setTextColor(110);
    doc.text('Remaining = Total - Paid till today. Negative means the team owes the player.', M, doc.lastAutoTable.finalY + 14);
    doc.setTextColor(0);

    // One page per player: costing per match and training, other charges, payments and expenses paid for the team.
    data.forEach(r => {
      const { p, c } = r;
      const calc = C.playerCalc(state, p, stats, fmt, tour);
      doc.addPage();
      heading(p.name || 'Unnamed', 50, 20);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90);
      doc.text(ascii(`Total ${money(c.total)}   |   Paid till today ${money(r.paidAll)}   |   Remaining ${money(c.total - r.paidAll)}`), M, 68);
      doc.setTextColor(0);
      const dayRows = ms.filter(d => c.matches[d.id]).map(d => {
        const m = c.matches[d.id];
        return [ascii(d.label + (d.opponent ? ' vs ' + d.opponent : d.desc ? ' - ' + d.desc : '')), d.date ? ascii(formatDate(d.date)) : '', m.played ? (d.type === 'match' ? 'Played' : 'Arrived') : 'Not played',
          m.league > 0 ? money(m.league) : '-', m.shared > 0 ? money(m.shared) : '-', m.items.length ? ascii(m.items.map(x => x.item + ' ' + money(x.amount)).join(', ')) : '-', money(m.total)];
      });
      const other = [];
      if (Math.abs(c.leagueOther) >= 0.005) other.push(['Unplayed match due', '', '', money(c.leagueOther), '-', '-', money(c.leagueOther)]);
      if (c.charges > 0) other.push([shirtsOn() ? 'Shirt Price' : 'Orders', '', '', '-', '-', '-', money(c.charges)]);
      doc.autoTable({
        startY: 82, margin: { left: M, right: M }, theme: 'grid', styles: { fontSize: 8.5, cellPadding: 4 }, headStyles: head,
        head: [['Match / training', 'Date', 'Status', 'Match fee', 'Shared', 'Items', 'Total']],
        body: [...dayRows, ...other].length ? [...dayRows, ...other] : [['No finished matches or trainings yet', '', '', '', '', '', '']],
        foot: [['Total cost', '', '', '', '', '', money(c.total)]], footStyles: { fillColor: [235, 228, 210], textColor: 0, fontStyle: 'bold' },
        columnStyles: { ...rightCols([3, 4, 6]), 5: { cellWidth: 110 } }
      });
      const pay = (p.payments || []).filter(x => C.num(x.amount) !== 0).map(x => [ascii([x.refund ? 'Paid back to player' : 'Transferred', x.method, x.note].filter(Boolean).join(' | ')), x.date ? ascii(formatDate(x.date)) : '', money(x.refund ? -C.num(x.amount) : C.num(x.amount))]);
      const bought = calc.creditLines.map(x => [ascii(x.text.replace(/: [^:]*$/, '')), '', ascii(x.text.replace(/^.*: /, ''))]);
      doc.autoTable({
        startY: doc.lastAutoTable.finalY + 18, margin: { left: M, right: M }, theme: 'grid', styles: { fontSize: 9, cellPadding: 4 }, headStyles: { ...head, fillColor: GOLD },
        head: [['Paid till today', 'Date', 'Amount']],
        body: [...pay, ...(bought.length ? [[{ content: 'Paid for the team (out of pocket)', colSpan: 2, styles: { fontStyle: 'bold' } }, { content: money(calc.credit), styles: { fontStyle: 'bold' } }], ...bought] : [])]
          .concat(pay.length || bought.length ? [] : [['Nothing paid yet', '', '']]),
        foot: [['Paid till today', '', money(r.paidAll)], ['Remaining (Total - Paid till today)', '', money(c.total - r.paidAll)]], footStyles: { fillColor: [235, 228, 210], textColor: 0, fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' } }
      });
    });
    // Page numbers.
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120);
      doc.text(`Red Falcons | ${when} | Page ${i} of ${n}`, W / 2, doc.internal.pageSize.getHeight() - 20, { align: 'center' });
    }
    return doc.output('blob');
  }

  function viewMoney() {
    if (ownOnly()) return viewMyMoney();
    const t = C.totals(state, fmt);
    const stats = C.allStats(state);
    const tour = C.tournamentStats(state);
    const days = C.days(state);
    const admin = isAdmin();
    const cards = [
      { label: 'Collected', value: fmt(t.collected), cls: '', note: 'Paid in by players' },
      { label: 'League fee', value: t.tournamentFee > 0 ? fmt(t.tournamentFee) : '—', cls: '', note: tour.fee > 0 ? `${fmt(t.sentToManagement)} sent to management · ${fmt(t.managementDue)} still owed` : 'Not set' },
      { label: 'Team expenses', value: fmt(t.teamSpent), cls: '', note: [`Days ${fmt(t.daySpent - t.fronted)}`, t.sentToShirt > 0 ? `shirt maker ${fmt(t.sentToShirt)}` : '', t.fronted > 0 ? `+ ${fmt(t.fronted)} bought by players` : ''].filter(Boolean).join(' · ') },
      { label: admin ? 'In my account' : 'With the manager', value: fmtNet(t.cashInHand).replace(/^\+/, ''), cls: t.cashInHand < 0 ? 'neg' : '', note: `Collected ${fmt(t.collected)} − management ${fmt(t.sentToManagement)} − team expenses ${fmt(t.teamSpent)}` },
      { label: admin ? 'You pay back' : 'To be paid back', value: fmt(t.payBack), cls: 'pos', note: 'Players in credit' },
      { label: admin ? 'Still owed to you' : 'Balance due', value: fmt(t.owed), cls: 'neg', note: 'Players still to pay' }
    ];

    const rows = state.players.map((p, i) => {
      const c = C.playerCalc(state, p, stats, fmt, tour);
      const shown = seesMoneyOf(p);
      const adv = shown ? advanceNow(p, c.net) : 0;
      const row = `<button class="prow" data-net="${shown ? netClass(c.net) : 'zero'}" data-action="open-profile" data-id="${esc(p.id)}">
        <span class="sr">${i + 1}</span>${avatar(p, 34)}
        <span class="pname"><strong>${esc(p.name) || '<em>Unnamed</em>'}</strong><small>${esc(p.role) || '—'}${C.inTournament(p) ? '' : ' · not in tournament'}${adv > 0 ? ` · <span class="adv-due">advance ${fmt(adv)}</span>` : ''}</small></span>
        ${shown ? `<span class="pnet ${netClass(c.net)}"><strong>${fmtNet(c.net)}</strong><small>${netText(c.net)}</small></span>` : '<span class="pnet zero"><small>Private</small></span>'}
      </button>`;
      return row;
    }).join('');

    // Matches the admin hasn't finished yet stay off the sheet.
    const sheetDays = days.filter(C.isCharged);
    const charges = C.charges(state);
    const table = state.players.length ? `
      <section class="panel">
        <div class="panel-head"><h3>Season sheet</h3><p class="muted">Who attended what, and where everyone stands.</p></div>
        <div class="table-wrap">
          <table class="sheet-table">
            <thead>
              <tr><th class="sticky">#</th><th class="sticky sticky-2">Player</th>
                ${sheetDays.map(d => `<th class="day-col ${d.type}" title="${esc(d.label)}${d.desc ? ' — ' + esc(d.desc) : ''}">${d.short}<small>${!C.isCharged(d) ? 'pending' : stats[d.id].n > 0 && stats[d.id].common > 0 ? fmt(stats[d.id].share) : '—'}</small></th>`).join('')}
                <th class="day-col tour" title="League fee for the matches each player played">League<small>${tour.fee > 0 ? fmt(tour.perMatch) + '/match' : '—'}</small></th>
                ${charges.map(x => `<th class="day-col charge" title="${esc(x.title || 'Charge')}: ${fmt(C.num(x.amount))} for each player on it">${esc(x.title || 'Charge')}<small>${C.num(x.amount) > 0 ? fmt(C.num(x.amount)) + ' each' : '—'}</small></th>`).join('')}
                <th>Cost</th><th>Paid</th><th title="Items bought for the team">Bought</th><th class="spent-col" title="What the matches played, trainings and expenses have cost so far — without the share of league matches still to come">Used so far</th><th class="spent-col" title="Paid + bought − used so far: what is left of their money (paid back if they leave)">Left</th><th>Balance</th></tr>
            </thead>
            <tbody>
              ${state.players.map((p, i) => {
                const c = C.playerCalc(state, p, stats, fmt, tour);
                return `<tr data-action="open-player" data-id="${esc(p.id)}">
                  <td class="sticky">${i + 1}</td><td class="sticky sticky-2 name-cell"><button class="pl-name" data-action="open-profile" data-id="${esc(p.id)}">${esc(p.name)}</button><button class="icon-btn exp-btn mini" data-action="open-player" data-id="${esc(p.id)}" aria-label="Expense card for ${esc(p.name)}" title="Expenses and payments">${WALLET_ICON}</button></td>
                  ${sheetDays.map(d => `<td class="dot-cell">${p.att[d.id] ? `<span class="dot ${d.type}" title="${d.type === 'match' ? 'Played' : 'Arrived'}"></span>` : isTwelfth(p, d) ? '<span class="dot twelfth" title="12th man"></span>' : '<span class="dot-empty"></span>'}</td>`).join('')}
                  <td class="league-cell">${tour.charges[p.id].amount > 0 ? fmt(tour.charges[p.id].amount) : '—'}</td>
                  ${charges.map(x => `<td class="league-cell">${C.chargeOf(x, p.id) > 0 ? fmt(C.chargeOf(x, p.id)) : '—'}</td>`).join('')}
                  ${seesMoneyOf(p) ? `<td>${fmt(c.cost)}</td><td>${fmt(c.paid)}</td><td>${c.credit > 0 ? fmt(c.credit) : '—'}</td>
                  <td class="spent-col">${c.usedSoFar > 0 ? fmt(c.usedSoFar) : '—'}</td><td class="spent-col ${netClass(c.left)}">${fmtNet(c.left)}</td>
                  <td class="${netClass(c.net)} strong">${fmtNet(c.net)}</td>` : '<td>—</td><td>—</td><td>—</td><td class="spent-col">—</td><td class="spent-col">—</td><td class="zero">Private</td>'}</tr>`;
              }).join('')}
            </tbody>
            <tfoot><tr><td class="sticky"></td><td class="sticky sticky-2">Attended</td>
              ${sheetDays.map(d => `<td>${stats[d.id].n}</td>`).join('')}<td>${fmt(Object.values(tour.charges).reduce((x, c) => x + c.amount, 0))}</td>
              ${charges.map(x => `<td>${fmt(C.chargeTotal(state, x))}</td>`).join('')}
              <td>${fmt(t.spent)}</td><td>${ownOnly() ? '—' : fmt(t.collected)}</td><td>${t.fronted > 0 ? fmt(t.fronted) : '—'}</td>${(() => { if (ownOnly()) return '<td class="spent-col">—</td><td class="spent-col">—</td>'; const cs = state.players.map(p => C.playerCalc(state, p, stats, fmt, tour)); const used = C.round2(cs.reduce((x, c) => x + c.usedSoFar, 0)); const left = C.round2(cs.reduce((x, c) => x + c.left, 0)); return `<td class="spent-col">${fmt(used)}</td><td class="spent-col">${fmtNet(left)}</td>`; })()}<td></td></tr></tfoot>
          </table>
        </div>
      </section>` : '';

    return `<div class="cb cb-money">
      ${pageHead('Money', `${C.leagueMatchCount(state) ? leagueName() + ' · ' : ''}${state.players.length} player${state.players.length === 1 ? '' : 's'} · ${realMatchCount()} match${realMatchCount() === 1 ? '' : 'es'}`,
        admin && state.players.length ? `<div class="share-row">
          ${(seasons || []).length ? `<button class="btn btn-ghost" data-action="share-dues">${IMAGE_ICON} Season dues picture</button>` : ''}
          <button class="btn btn-gold" data-action="share-image">${IMAGE_ICON} Share as image</button></div>` : '')}
      ${myBalance()}
      ${ownOnly() ? '' : moneyHero(t, admin)}
      ${warningBanner()}
      <div class="summary-grid">
        <section class="panel">
          <div class="panel-head"><h3>Players</h3><p class="muted">Tap a player for the full breakdown.</p></div>
          ${rows ? `<div class="plist">${rows}</div>` : emptyPlayers()}
        </section>
        ${table}
      </div>
      ${leagueBlock()}
      ${shirtBlock()}
      ${chargesBlock()}
      <div class="stats" ${ownOnly() ? 'hidden' : ''}>${cards.map(c => `<div class="stat ${c.cls}"><span>${c.label}</span><strong>${c.value}</strong><small>${esc(c.note)}</small></div>`).join('')}</div></div>`;
  }

  // Money: where the team stands at a glance — what is still to come in, how much is in, and where it sits.
  function moneyHero(t, admin) {
    const due = t.collected + t.owed;
    const pct = due > 0 ? Math.round(t.collected / due * 100) : 100;
    return `<section class="panel money-hero">
      <div class="mh-top"><small>${t.owed > 0 ? (admin ? 'Still owed to you' : 'Still to collect') : 'Everyone has paid'}</small><span class="mh-pct">${pct}% in</span></div>
      <strong class="mh-big ${t.owed > 0 ? 'neg' : ''}">${fmt(t.owed)}</strong>
      <div class="mh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Collected"><span style="width:${pct}%"></span></div>
      <div class="mh-figs">
        <div><small>Collected</small><b>${fmt(t.collected)}</b></div>
        <div><small>${admin ? 'In my account' : 'With the manager'}</small><b class="${t.cashInHand < 0 ? 'neg' : ''}">${fmtNet(t.cashInHand).replace(/^\+/, '')}</b></div>
        <div><small>${admin ? 'You pay back' : 'To be paid back'}</small><b class="pos">${fmt(t.payBack)}</b></div>
      </div>
    </section>`;
  }

  // ---------- Home: what's coming up, and anything that needs you ----------
  // Things waiting for this person, shown as one short card instead of separate banners.
  function todoCard() {
    if (archive) return '';
    const items = [];
    const item = (iconHtml, title, note, buttons) => `<li class="todo-item"><span class="pp-ico">${iconHtml}</span>
      <div class="pp-text"><strong>${title}</strong><small>${note}</small></div><div class="pp-actions">${buttons}</div></li>`;
    if (realAdmin()) {
      const n = inboxCount();
      if (n) items.push(item(BELL_ICON, `${n} request${n === 1 ? '' : 's'} waiting`, 'New accounts, password resets or lineup changes need your decision.', '<button class="btn btn-gold" data-action="open-inbox">Open</button>'));
    } else if (state.players.length && !myPlayer()) {
      items.push(item(icon(PERSON_PATH, 22), 'Which player are you?', 'Choose your squad name to vote, predict, answer polls and see your balance.', '<button class="btn btn-gold" data-action="go-settings">Choose name</button>'));
    }
    if (!realAdmin() && feed) {
      const me = myPlayer();
      const req = feed.find(n => n.action === 'profile');
      if (req && !(me && me.profileAt && me.profileAt >= req.createdAt)) {
        items.push(item(icon(PERSON_PATH, 22), 'Update your profile', 'Add a photo, jersey name and number, and batting and bowling details.', '<button class="btn btn-gold" data-action="open-profile-form">Update now</button>'));
      }
    }
    if (!realAdmin() && feed) {
      const me = myPlayer();
      const req = shirtsOn() && feed.find(n => n.action === 'kit');
      if (req && !(me && me.kitAt && me.kitAt >= req.createdAt)) {
        items.push(item(icon('<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>', 22), 'Choose your shirt size', 'Pick your size from the chart and add your jersey name and number.', '<button class="btn btn-gold" data-action="open-kit-form">Choose now</button>'));
      }
    }
    const canPush = push.ready && push.supported && push.enabled && !push.subscribed && push.permission !== 'denied' && !(isIOS() && !isInstalled()) && !readStore(PUSH_PROMPT_KEY);
    if (canPush) {
      items.push(item(BELL_ICON, 'Never miss the team news', 'Get a notification when the Playing XI is announced or the team posts an update.',
        '<button class="btn btn-gold" data-action="push-on">Turn on</button><button class="btn btn-ghost" data-action="push-dismiss">Not now</button>'));
    }
    return items.length ? `<section class="panel todo-card"><h3 class="todo-title">${icon('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>', 18)} For you <span>${items.length}</span></h3><ul class="todo-list">${items.join('')}</ul></section>` : '';
  }

  // A small money line, with the full picture one tap away on the Money tab.
  function moneyGlance() {
    if (!state.players.length) return '';
    const open = '<button class="btn btn-ghost small" data-action="tab" data-tab="money">Open Money</button>';
    if (realAdmin()) {
      const t = C.totals(state, fmt);
      const due = t.collected + t.owed;
      const pct = due > 0 ? Math.round(t.collected / due * 100) : 100;
      return `<button class="panel glance home-money" data-action="tab" data-tab="money">
        <span class="mh-top"><small>Collected so far</small><span class="mh-link">Open Money ›</span></span>
        <strong class="hm-big">${fmt(t.collected)} <small>of ${fmt(due)}</small></strong>
        <span class="mh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Collected"><span style="width:${pct}%"></span></span>
        <small class="${t.owed > 0 ? 'neg' : 'muted'}">${t.owed > 0 ? `${fmt(t.owed)} still owed to you` : 'Everyone has paid'}</small>
      </button>`;
    }
    const me = myPlayer();
    if (!me) return '';
    const c = C.playerCalc(state, me, null, fmt);
    // The ring: how much of their cost so far is covered by what they paid (and bought for the team).
    const pct = c.cost > 0 ? Math.min(100, Math.round((c.paid + c.credit) / c.cost * 100)) : 100;
    const R = 34, L = 2 * Math.PI * R;
    return `<section class="panel me-player ${netClass(c.net)}">
      <div class="mp-who">${avatar(me, 58)}
        <div class="mp-name"><strong>${esc(me.name)}</strong><small>${[me.jersey ? '#' + esc(me.jersey) : '', esc(me.role)].filter(Boolean).join(' · ') || 'Red Falcons'}</small></div>
      </div>
      <div class="mp-money">
        <svg class="mp-ring" viewBox="0 0 80 80" role="img" aria-label="${pct}% of your cost paid">
          <circle cx="40" cy="40" r="${R}" class="mp-track"/>
          <circle cx="40" cy="40" r="${R}" class="mp-fill" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L * (1 - pct / 100)).toFixed(1)}"/>
          <text x="40" y="45" text-anchor="middle">${pct}%</text>
        </svg>
        <div class="mp-figs">
          <small>${c.net < 0 ? 'Still to pay' : c.net > 0 ? 'To be paid back to you' : 'All settled'}</small>
          <strong class="${c.net < 0 ? 'neg' : c.net > 0 ? 'pos' : ''}">${c.net < 0 ? fmt(-c.net) : fmt(c.net)}</strong>
          <span>Paid ${fmt(c.paid)} · Cost ${fmt(c.cost)}</span>
        </div>
        ${open}
      </div>
    </section>`;
  }

  // A player's own orders (a shirt): what each costs them and whether the admin has marked their money as sent.
  function myOrdersCard() {
    if (realAdmin()) return '';
    const me = myPlayer();
    const mine = me ? C.charges(state).filter(x => x.players.includes(me.id) && C.num(x.amount) > 0) : [];
    if (!mine.length) return '';
    const due = mine.filter(x => !(x.received || []).includes(me.id));
    const rows = mine.map(x => {
      const sent = (x.received || []).includes(me.id);
      return `<div class="order-line ${sent ? 'on' : ''}"><span><strong>${esc(x.title || 'Order')}</strong><small>${fmt(C.num(x.amount))}</small></span>
        <span class="prof-tag ${sent ? 'ok' : 'todo'}">${sent ? `${icon('<path d="M20 6 9 17l-5-5"/>', 13)} Sent` : 'Not sent yet'}</span></div>`;
    }).join('');
    return `<section class="panel order-card">
      <div class="order-top"><span class="pp-ico">${icon('<path d="M20.4 3.6 16 2l-4 3-4-3-4.4 1.6L2 8l3 2v10h14V10l3-2z"/>', 22)}</span>
        <div class="pp-text"><strong>Your order${mine.length === 1 ? '' : 's'}</strong>
          <small>${due.length ? `${fmt(C.round2(due.reduce((s, x) => s + C.num(x.amount), 0)))} to send` : 'All sent. Thank you!'}</small></div></div>
      ${rows}
      ${due.length && payTo().length ? `<small class="pay-to-line">Pay to ${payTo().map(f => esc(f.value)).join(' · ')}</small>` : ''}
    </section>`;
  }

  // The top of Home: the crest, a greeting, and how the season is going (record, form, league position).
  // Home: who's signed in, then (further down) the season record and form.
  function homeHello() {
    const hour = new Date().getHours();
    const hello = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const me = !realAdmin() ? myPlayer() : null;
    const first = ((me ? me.name : session && session.name) || '').trim().split(/\s+/)[0];
    return `<div class="home-hello"><span class="hero-hello">${esc(hello)}${first ? `, ${esc(first)}` : ''}</span>
      <h2>Red Falcons</h2><span class="muted">${esc(leagueName())} · ${state.players.length} in the squad</span></div>`;
  }

  function homeRecord() {
    const played = C.matches(state).filter(m => !m.test && m.finished && matchVisible(m));
    const won = played.filter(m => m.result === 'win').length;
    const lost = played.filter(m => m.result === 'loss').length;
    const tied = played.filter(m => m.result === 'tie').length;
    const form = played.filter(m => m.result).slice(-5);
    const table = hpl && hpl.available ? (hpl.pointsTable || []).filter(r => r.round === (hpl.pointsTable[0] || {}).round) : [];
    const pos = table.findIndex(r => isUs(r.team));
    const fig = (value, label, cls = '') => `<div class="hero-fig ${cls}"><strong>${value}</strong><span>${label}</span></div>`;
    return `<section class="home-hero home-record">
      <div class="hero-strip">
        ${fig(played.length, played.length === 1 ? 'Match' : 'Matches')}
        ${fig(won, won === 1 ? 'Win' : 'Wins', 'win')}
        ${fig(lost, lost === 1 ? 'Loss' : 'Losses', 'loss')}
        ${tied ? fig(tied, tied === 1 ? 'Tie' : 'Ties') : ''}
        ${pos >= 0 ? fig(`#${pos + 1}`, `of ${table.length}`, 'pos') : ''}
      </div>
      <div class="hero-form"><span>Form</span>${form.length
        ? form.map(m => `<i class="f-${m.result}" title="${esc(m.label)}${m.opponent ? ' v ' + esc(m.opponent) : ''}">${m.result === 'win' ? 'W' : m.result === 'loss' ? 'L' : 'T'}</i>`).join('')
        : '<em>The season is just getting started. Fly high, Falcons! 🦅</em>'}</div>
    </section>`;
  }

  function viewHome() {
    const next = nextMatchCard();
    return `
      ${homeHello()}
      ${birthdayBanner()}
      ${todoCard()}
      ${next || `<section class="panel empty-next"><span class="pp-ico">${icon('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 22)}</span>
        <div class="pp-text"><strong>No upcoming match yet</strong><small>${isAdmin() ? 'Add one on the Days tab and it shows here with a countdown.' : 'When the next match is added, it shows here with a countdown.'}</small></div></section>`}
      ${moneyGlance()}
      ${homeRecord()}
      ${myOrdersCard()}
      ${pollsPanel()}
      ${fixturesPanel()}
      ${galleryStrip()}`;
  }

  // Squad players whose birthday it is today: a banner on Home with a WhatsApp wish.
  function birthdayBanner() {
    const today = (squadBdays || []).filter(b => b.inDays === 0);
    if (!today.length) return '';
    const names = today.map(b => esc(firstName(b.name)));
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    return `<section class="bday-banner"><span class="bday-confetti" aria-hidden="true"></span>
      <span class="bday-faces">${today.map(b => findPlayer(b.playerId) ? avatar(findPlayer(b.playerId), 52) : '').join('')}</span>
      <div class="bday-text"><span class="bday-kicker">🎂 Birthday today</span><strong>Happy birthday, ${list}!</strong>
        <small>${today.some(b => b.playerId === (session && session.playerId)) ? 'From all of us at the Red Falcons, have a great day!' : 'Send a wish from the team.'}</small></div>
      <span class="bday-actions">${today.filter(b => b.playerId !== (session && session.playerId)).map(b =>
        `<button class="btn btn-whatsapp small" data-action="bday-wish" data-id="${esc(b.playerId)}">${WA_ICON} Wish ${esc(firstName(b.name))}</button>`).join('')}</span>
    </section>`;
  }

  function emptyPlayers() {
    return `<div class="empty">${icon('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>', 32)}
      <p>No players yet.</p>${isAdmin() ? '<button class="btn btn-primary" data-action="tab" data-tab="players">Add players</button>' : ''}</div>`;
  }

  function playerName(id) {
    const p = id && state.players.find(x => x.id === id);
    return p ? (p.name || 'Unnamed') : 'Team fund';
  }

  function tournamentPanel() {
    const admin = isAdmin();
    const tour = C.tournamentStats(state);
    const count = C.leagueMatchCount(state);
    const played = count - tour.unplayed;
    const xi = state.settings.maxPerMatch;
    const out = state.players.length - tour.n;
    const unit = esc(cur().trim());

    const advance = C.advancePerPlayer(state);
    const pending = state.players.filter(p => advanceNow(p, C.playerCalc(state, p, null, fmt).net) > 0).length;
    const advStatus = advance > 0 ? (pending ? `${pending} still to pay it` : 'Everyone has paid it') : 'No advance asked';
    const suggested = C.advanceShare(state);

    const money = (key, value, placeholder, label) => `<span class="money-input"><em>${unit}</em>
      <input type="text" inputmode="decimal" placeholder="${placeholder}" value="${esc(value)}" data-input="${key}" data-focus="${key}" aria-label="${label}"></span>`;
    const tile = (label, body, note, cls = '') => `<div class="lg-tile ${cls}"><span class="lg-label">${label}</span>${body}<small>${note}</small></div>`;
    const segs = `<span class="lg-segs">${Array.from({ length: count }, (_, i) => `<i class="${i < played ? 'on' : ''}"></i>`).join('')}</span>`;

    // Folded (the default) it is one line; the fee, matches and advance open on a tap. Remembered on this device.
    if (!(readStore(COLLAPSED_KEY) || {}).leagueOpen) {
      return `<button class="tour-panel lg-folded" data-action="fold-league" aria-expanded="false" title="Show the league fee, matches and advance">
        <span class="lg-f-main"><span class="day-kind">League</span><strong>${esc(leagueName())}</strong>
          <small>${played} of ${count} played${tour.fee > 0 ? ` · ${fmt(tour.perMatch)} per match` : admin ? ' · set the league fee' : ''}</small></span>
        ${segs}
        <i class="fold-icon">${icon('<path d="m6 9 6 6 6-6"/>', 18)}</i>
      </button>`;
    }

    return `<section class="tour-panel">
      <button class="icon-btn lg-fold" data-action="fold-league" aria-expanded="true" aria-label="Fold the league panel" title="Fold">${icon('<path d="m18 15-6-6-6 6"/>', 18)}</button>
      <div class="lg-head">
        <div class="lg-title">
          <span class="day-kind">League · whole series</span>
          ${admin
            ? `<input class="lg-name" type="text" placeholder="League name" value="${esc(state.tournament.name)}" maxlength="80" data-input="tournament-name" data-focus="tour-name" aria-label="League name">`
            : `<h3>${esc(leagueName())}</h3>`}
        </div>
        <div class="lg-progress" title="${played} of ${count} matches played">
          <span class="lg-pill">${played} of ${count} played</span>
          ${segs}
        </div>
      </div>

      <div class="lg-tiles">
        ${tile('League fee',
          admin ? money('tournament-fee', state.tournament.fee, 'e.g. 65000', 'League fee') : `<strong>${tour.fee > 0 ? fmt(tour.fee) : '—'}</strong>`,
          'Total for the series')}
        ${tile('League matches',
          admin ? `<input class="field lg-count" type="text" inputmode="numeric" value="${esc(state.tournament.matchCount)}" data-input="tournament-matches" data-focus="tour-matches" aria-label="Matches the league fee covers">` : `<strong>${count}</strong>`,
          tour.fee > 0 ? `${fmt(tour.perMatch)} per match` : 'Set the league fee')}
        ${tile('Advance each',
          admin ? money('tournament-advance', state.tournament.advance, suggested > 0 ? suggested : '0', 'Advance per player') : `<strong>${advance > 0 ? fmt(advance) : '—'}</strong>`,
          advStatus)}
        ${tile('Each player per match',
          `<strong>${tour.fee > 0 ? fmt(C.round2(tour.perMatch / xi)) : '—'}</strong>`,
          tour.fee > 0 ? `${fmt(tour.perMatch)} ÷ ${xi} in the XI` : '—', 'lg-result')}
      </div>

      <p class="lg-note">${icon('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', 16)}
        <span>Each match is paid by the XI who played it, not the 12th man. Matches not played yet are shared by everyone taking part${out ? ` (${out} left out on the Players page)` : ''}.</span></p>
    </section>`;
  }

  // Days: the floating Add day button and its menu (admin). Drawn outside the page so the page's entry
  // animation doesn't pin it to the content instead of the screen.
  function daysFab() {
    return `<div class="fab-wrap">
        ${addMenu ? `<div class="fab-menu" role="menu">
          <button role="menuitem" data-action="add-match">${icon('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 18)} Match</button>
          <button role="menuitem" data-action="add-training">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 18)} Training</button>
          <button role="menuitem" data-action="add-test-matches" title="Adds 5 matches with a random playing XI and random stats, for trying the app out">${DICE_ICON} 5 test matches</button>
        </div>` : ''}
        <button class="fab" data-action="toggle-add" aria-haspopup="menu" aria-expanded="${addMenu}">${icon(addMenu ? '<path d="M18 6 6 18M6 6l12 12"/>' : '<path d="M12 5v14M5 12h14"/>', 20)} ${addMenu ? 'Close' : 'Add day'}</button>
      </div>`;
  }

  function viewDays() {
    const admin = isAdmin();
    const stats = C.allStats(state);
    const max = state.settings.maxPerMatch;
    // One row per day: a date badge, what it is, who came and the split; tapping it opens the day.
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const row = d => {
      const s = stats[d.id];
      const isMatch = d.type === 'match';
      const dt = isMatch && d.date ? new Date(`${d.date}T00:00:00`) : null;
      const badge = dt ? `<small>${MON[dt.getMonth()]}</small><b>${dt.getDate()}</b>` : `<small>${isMatch ? 'Match' : 'Training'}</small><b>${d.short.replace(/^\D+/, '')}</b>`;
      const count = isMatch ? `${s.n} / ${max} played${state.twelfth[d.id] ? ' + 12th' : ''}` : `${s.n} arrived`;
      const share = s.n > 0 && s.common > 0 ? `${fmt(s.share)} each${s.common < s.amount ? ' + extras' : ''}` : s.amount > s.common ? 'Chosen players' : '';
      const title = isMatch ? (d.opponent ? `vs ${esc(d.opponent)}` : d.label) : (esc(d.desc) || d.label);
      const sub = (isMatch ? [d.opponent || d.test ? d.label : '', d.time ? fmtClock(d.time) : '', esc(d.venue), count] : [d.desc ? d.label : '', count, share]).filter(Boolean).join(' · ');
      const days = dt ? dayDiff(d.date) : null;
      const tag = d.test ? ['test', 'Test']
        : !isMatch ? (s.amount > 0 ? ['spent', fmt(s.amount)] : null)
        : d.finished ? (d.result === 'win' ? ['win', 'Won'] : d.result === 'loss' ? ['loss', 'Lost'] : d.result === 'tie' ? ['spent', 'Tied'] : ['done', 'Played'])
        : days === 0 ? ['soon', 'Today'] : days === 1 ? ['soon', 'Tomorrow'] : days > 1 ? ['soon', `In ${days} days`] : ['open', 'Not charged yet'];
      return `<button class="day-row ${d.type} ${d.finished ? 'played' : ''}" data-action="open-day" data-id="${esc(d.id)}">
        <span class="dr-date">${badge}</span>
        <span class="dr-main"><strong>${title}</strong><small>${sub}</small></span>
        ${tag ? `<span class="dr-tag t-${tag[0]}">${tag[1]}</span>` : ''}
        ${icon('<path d="m9 18 6-6-6-6"/>', 16)}
      </button>`;
    };
    const all = C.days(state);
    const folded = readStore(COLLAPSED_KEY) || {};
    const trainings = all.filter(d => d.type === 'training');
    const matches = all.filter(d => d.type === 'match' && !d.test && matchVisible(d));
    const tests = all.filter(d => d.test && matchVisible(d));
    const upcoming = matches.filter(d => !d.finished);
    const played = matches.filter(d => d.finished).reverse();

    return `
      ${pageHead('Days', 'Each day’s expenses are split among the players who attended. Whoever paid for an item gets it credited.')}

      ${warningBanner()}
      ${tournamentPanel()}
      ${trainings.length ? `<section class="day-group ${folded.training ? 'folded' : ''}">
        <div class="group-row">${groupHead('training', 'Trainings', trainings.length)}</div>
        ${folded.training ? '' : `<div class="day-list">${trainings.map(row).join('')}</div>`}
      </section>` : ''}
      ${upcoming.length ? `<section class="day-group ${folded.match ? 'folded' : ''}">
        <div class="group-row">${groupHead('match', 'Coming up', upcoming.length)}</div>
        ${folded.match ? '' : `<div class="day-list">${upcoming.map(row).join('')}</div>`}
      </section>` : ''}
      ${played.length ? `<section class="day-group ${folded.played ? 'folded' : ''}">
        <div class="group-row">${groupHead('played', 'Played', played.length)}</div>
        ${folded.played ? '' : `<div class="day-list">${played.map(row).join('')}</div>`}
      </section>` : ''}
      ${!trainings.length && !matches.length && !tests.length ? `<div class="empty st-empty"><p>No trainings or matches yet.${admin ? ' Add one with the Add day button.' : ''}</p></div>` : ''}
      ${tests.length ? `<section class="day-group ${folded.test ? 'folded' : ''}">
        <div class="group-row">
          ${groupHead('test', 'Test matches', tests.length)}
          ${admin ? `<button class="btn btn-danger" data-action="remove-test-matches">${X_ICON} Delete test matches</button>` : ''}
        </div>
        ${folded.test ? '' : `<div class="day-list">${tests.map(row).join('')}</div>`}
      </section>` : ''}`;
  }

  // A Days section heading that folds its cards away (remembered on this device).
  function groupHead(type, title, count) {
    const open = !(readStore(COLLAPSED_KEY) || {})[type];
    return `<button class="group-head ${type}" data-action="fold-group" data-type="${type}" aria-expanded="${open}"
      title="${open ? 'Minimise' : 'Expand'} ${title.toLowerCase()}">${title} <span>${count}</span>
      <i class="fold-icon">${icon(open ? '<path d="m18 15-6-6-6 6"/>' : '<path d="m6 9 6 6 6-6"/>', 18)}</i></button>`;
  }

  function formatMatchDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  // "Sat, 24 Oct 2026 · vs Lahore Lions · Model Town" — whatever is set.
  function matchInfo(d) {
    return [formatMatchDate(d.date) + (d.date && d.time ? ', ' + fmtClock(d.time) : ''), d.opponent && 'vs ' + d.opponent, d.venue].filter(Boolean).join(' · ');
  }

  function tourToggle(p) {
    const on = C.inTournament(p);
    return `<button class="tog tour-tog ${on ? 'on' : ''} ${isAdmin() ? '' : 'ro'}" data-action="toggle-tournament" data-id="${esc(p.id)}"
      ${isAdmin() ? '' : 'disabled'} aria-pressed="${on}" title="Taking part in the league">${on ? 'In' : 'Out'}</button>`;
  }

  // "Divide money": the player shares the league fee equally with the others who have it on.
  function divideToggle(p) {
    if (!divideOn()) return '<span class="pl-off"></span>';
    const on = C.dividesMoney(p);
    return `<button class="tog divide-tog ${on ? 'on' : ''} ${isAdmin() ? '' : 'ro'}" data-action="toggle-divide" data-id="${esc(p.id)}"
      ${isAdmin() ? '' : 'disabled'} aria-pressed="${on}" title="Divide the league fee equally with the others who have this on">${on ? 'On' : 'Off'}</button>`;
  }

  // "Shirt": whether the player is on the shirt orders (picked for shirts, listed on the kit sizes).
  function shirtToggle(p) {
    if (!shirtsOn()) return '<span class="pl-off"></span>';
    const on = C.inShirt(p);
    return `<button class="tog shirt-tog ${on ? 'on' : ''} ${isAdmin() ? '' : 'ro'}" data-action="toggle-shirt" data-id="${esc(p.id)}"
      ${isAdmin() ? '' : 'disabled'} aria-pressed="${on}" title="Include this player in the shirt orders">${on ? 'On' : 'Off'}</button>`;
  }
  const isShirtCharge = c => /shirt/i.test(c.title || '');

  // ---------- stats (admin) ----------
  const SR = (runs, balls) => { const v = C.strikeRate(runs, balls); return v == null ? '—' : v.toFixed(2); };
  const ECON = (runs, balls) => { const v = C.economy(runs, balls); return v == null ? '—' : v.toFixed(2); };

  // Which seasons' stats are on screen: the open season (live or archived), or every season added up.
  let statsAll = false;
  const seasonData = {};                      // archived season id -> its ledger (for the all-seasons totals)

  function seasonSeg() {
    if (!(seasons || []).length) return '';
    const btn = (on, action, id, label) => `<button class="seg-btn ${on ? 'on' : ''}" data-action="${action}" ${id ? `data-id="${esc(id)}"` : ''}>${esc(label)}</button>`;
    return `<div class="seg st-seasons" role="tablist" aria-label="Season">
      ${btn(!statsAll && !archive, 'stats-season', '', liveSeasonName())}
      ${seasons.map(x => btn(!statsAll && !!archive && archive.id === x.id, 'stats-season', x.id, x.name)).join('')}
      ${btn(statsAll, 'stats-all', '', 'All seasons')}
    </div>`;
  }

  // Every season's totals per player, added up. Overs differ between seasons (5 or 6 balls), so bowling is
  // counted in balls and the economy uses each season's own overs.
  function combinedStats() {
    const ledgers = [liveState || state, ...(seasons || []).map(x => seasonData[x.id])];
    const missing = (seasons || []).filter(x => !seasonData[x.id]);
    if (missing.length) { loadSeasonData(missing.map(x => x.id)); return null; }
    const sum = ['matches', 'innings', 'outs', 'runs', 'balls', 'ones', 'twos', 'threes', 'fours', 'sixes', 'bowlBalls', 'bowlRuns',
      'conceded', 'wides', 'noBalls', 'wickets', 'catches', 'drops', 'misfields', 'goodFielding'];
    const byId = {};
    ledgers.forEach(d => {
      const bpo = d.settings.ballsPerOver;
      C.setBallsPerOver(bpo);
      C.leagueStats(d, statsMatchVisible).filter(t => t.matches > 0).forEach(t => {
        const now = findPlayer(t.player.id);
        const c = byId[t.player.id] || (byId[t.player.id] = { player: now || t.player, seasons: 0, overs: 0, high: null, best: null,
          ...Object.fromEntries(sum.map(k => [k, 0])) });
        c.seasons += 1;
        sum.forEach(k => { c[k] += t[k]; });
        c.overs += t.bowlBalls / bpo;
        if (t.high && (!c.high || t.high.runs > c.high.runs || (t.high.runs === c.high.runs && !t.high.out && c.high.out))) c.high = t.high;
        if (t.best && (!c.best || t.best.wickets > c.best.wickets || (t.best.wickets === c.best.wickets && t.best.runs < c.best.runs))) c.best = t.best;
      });
    });
    C.setBallsPerOver(state.settings.ballsPerOver);
    return Object.values(byId).map(c => ({ ...c, strikeRate: C.strikeRate(c.runs, c.balls),
      average: c.outs > 0 ? C.round2(c.runs / c.outs) : null, economy: c.overs > 0 ? C.round2(c.conceded / c.overs) : null }));
  }

  let seasonDataLoading = false;
  async function loadSeasonData(ids) {
    if (seasonDataLoading) return;
    seasonDataLoading = true;
    await Promise.all(ids.map(async id => {
      if (archive && archive.id === id) { seasonData[id] = state; return; }
      try { seasonData[id] = normalize(await api('GET', '/api/seasons/' + encodeURIComponent(id))); }
      catch { seasonData[id] = normalize({ players: [], matches: [] }); }
    }));
    seasonDataLoading = false;
    if (tab === 'stats') render();
  }

  function viewStats() {
    if (statsAll) {
      const all = combinedStats();
      const n = (seasons || []).length + 1;
      return `<div class="cb cb-stats">${pageHead('Stats', `All ${n} seasons added up. Bowling is counted in balls, since Season 1 had 5-ball overs.`)}
        ${seasonSeg()}${all === null ? '<p class="muted">Loading every season…</p>' : leagueStatsView(all.filter(t => t.matches > 0))}</div>`;
    }
    const ms = C.matches(state).filter(statsMatchVisible);
    if (statsSel !== 'league' && !ms.some(m => m.id === statsSel)) statsSel = 'league';
    const seg = `<div class="seg" role="tablist" aria-label="Stats view">
      <button class="seg-btn ${statsSel === 'league' ? 'on' : ''}" data-action="stats-sel" data-id="league">League</button>
      ${ms.map(m => `<button class="seg-btn ${statsSel === m.id ? 'on' : ''}" data-action="stats-sel" data-id="${esc(m.id)}">${m.label}${m.date ? `<small>${esc(formatDate(m.date).replace(/ \d{4}$/, ''))}</small>` : ''}</button>`).join('')}
    </div>`;
    const body = statsSel === 'league' ? leagueStatsView() : matchStatsView(ms.find(m => m.id === statsSel));
    const sub = (state.settings.ballsPerOver === 6 ? 'T20: 6-ball overs, 20 overs an innings.' : 'The Hundred: 5-ball overs, 20 overs an innings.') + (isAdmin() ? (state.settings.statsVisibility === 'all' ? ' Players can see these too.' : ' Only you can see these — change it in Settings.') : '');
    return `<div class="cb cb-stats">${pageHead('Stats', sub)}
      ${seasonSeg()}${seg}${body}</div>`;
  }

  function stepper(m, pid, key, label, value) {
    if (!isAdmin()) return `<div class="step"><span class="step-label">${label}</span><span class="step-ro">${value}</span></div>`;
    const attrs = `data-m="${esc(m)}" data-p="${esc(pid)}" data-k="${key}"`;
    return `<div class="step">
      <span class="step-label">${label}</span>
      <span class="step-ctl">
        <button type="button" data-action="stat-step" ${attrs} data-d="-1" aria-label="${label} minus one" ${value > 0 ? '' : 'disabled'}>−</button>
        <input type="text" inputmode="numeric" value="${value}" data-input="stat" ${attrs} data-focus="st-${esc(m)}-${esc(pid)}-${key}" aria-label="${label}">
        <button type="button" data-action="stat-step" ${attrs} data-d="1" aria-label="${label} plus one">+</button>
      </span>
    </div>`;
  }

  // Out: how, who bowled, who caught, and where the team score stood — for the traditional scorecard.
  function howOutEditor(m, pid, e) {
    const key = k => `data-input="stat-how" data-m="${esc(m)}" data-p="${esc(pid)}" data-k="${k}" data-focus="how-${esc(m)}-${esc(pid)}-${k}"`;
    const needsBowler = ['bowled', 'caught', 'lbw', 'stumped', 'hitwicket'].includes(e.dismissal);
    const needsFielder = ['caught', 'runout', 'stumped'].includes(e.dismissal);
    return `<div class="st-how">
      <select class="field select" ${key('dismissal')} aria-label="How out">${HOW_OUT.map(([v, l]) => `<option value="${v}" ${e.dismissal === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      ${needsBowler ? `<input class="field" type="text" maxlength="40" placeholder="Bowler" value="${esc(e.bowler)}" ${key('bowler')} aria-label="Bowler" autocomplete="off">` : ''}
      ${needsFielder ? `<input class="field" type="text" maxlength="40" placeholder="${e.dismissal === 'stumped' ? 'Keeper' : 'Fielder'}" value="${esc(e.fielder)}" ${key('fielder')} aria-label="Fielder" autocomplete="off">` : ''}
      <span class="st-fow"><input class="field" type="text" inputmode="numeric" maxlength="3" placeholder="Score" value="${e.fowScore == null ? '' : e.fowScore}" ${key('fowScore')} aria-label="Team score when out">
        <input class="field" type="text" maxlength="8" placeholder="Over" value="${esc(e.fowOver)}" ${key('fowOver')} aria-label="Over when out"></span>
    </div>`;
  }

  function statCard(d, p, pos, twelfthMan) {
    const e = C.statOf(state, d.id, p.id);
    const runs = C.runsOf(e);
    const st = (key, label) => stepper(d.id, p.id, key, label, e[key]);
    const bat = C.batted(e) ? `${runs}${e.out ? '' : '*'} (${e.balls}) · SR ${SR(runs, e.balls)}` : 'Did not bat';
    const bowl = C.bowled(e) ? `${e.wickets}/${C.concededOf(e)} (${C.oversOf(e.bowlBalls)})` : '';
    const field = [e.catches && `${e.catches} ct`, e.drops && `${e.drops} drop${e.drops > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
    const tooFew = C.shotsOf(e) > e.balls;
    const folded = statFolded(d.id, p.id);
    return `<article class="st-card ${twelfthMan ? 'twelfth' : ''} ${folded ? 'folded' : ''}">
      <button class="st-head" data-action="stat-fold" data-m="${esc(d.id)}" data-p="${esc(p.id)}" aria-expanded="${!folded}" title="${folded ? 'Show' : 'Minimise'} ${esc(p.name)}’s stats">
        <span class="bat-pos ${pos <= 2 && !twelfthMan ? 'opener' : ''}">${twelfthMan ? '12' : pos}</span>
        <span class="pname"><strong>${esc(p.name)}</strong><small>${twelfthMan ? `12th man · ${d.twelfthShares ? 'shares the costs (switched on)' : 'not charged'}${[bat, bowl, field].filter(x => x && x !== 'Did not bat').length ? ' · ' + esc([bat, bowl, field].filter(x => x && x !== 'Did not bat').join('  ·  ')) : ''}` : esc([bat, bowl, field].filter(Boolean).join('  ·  '))}</small></span>
        <span class="st-fold-ico">${icon(folded ? '<path d="m6 9 6 6 6-6"/>' : '<path d="m18 15-6-6-6 6"/>', 18)}</span>
      </button>
      ${folded ? '' : `<div class="st-body">`}
      ${folded ? '' : `<div class="st-group bat">
        <div class="st-title"><span>Batting</span><strong>${runs} runs · SR ${SR(runs, e.balls)}</strong>
          <button class="tog st-out ${e.out ? 'on' : ''} ${isAdmin() ? '' : 'ro'}" data-action="stat-out" data-m="${esc(d.id)}" data-p="${esc(p.id)}" aria-pressed="${e.out}" ${isAdmin() ? '' : 'disabled'}>${e.out ? 'Out' : 'Not out'}</button></div>
        <div class="st-steps">${st('balls', 'Balls')}${st('ones', '1s')}${st('twos', '2s')}${st('threes', '3s')}${st('fours', '4s')}${st('sixes', '6s')}</div>
        ${tooFew ? '<p class="st-warn">More scoring shots than balls faced.</p>' : ''}
        ${e.out && isAdmin() ? howOutEditor(d.id, p.id, e) : ''}
      </div>
      <div class="st-group bowl">
        <div class="st-title"><span>Bowling</span><strong>${C.oversOf(e.bowlBalls)} ov · ${e.wickets}/${C.concededOf(e)} · Econ ${ECON(C.concededOf(e), e.bowlBalls)}</strong></div>
        <div class="st-steps">${st('bowlBalls', 'Balls')}${st('bowlRuns', 'Runs off bat')}${st('wickets', 'Wickets')}${st('wides', 'Wides')}${st('noBalls', 'No-balls')}</div>
        ${C.extrasOf(e) > 0 ? `<p class="st-extra">Extras ${C.extrasOf(e)} · conceded ${e.bowlRuns} + ${C.extrasOf(e)} = ${C.concededOf(e)}</p>` : ''}
      </div>`}
      ${folded ? '' : `<div class="st-group field">
        <div class="st-title"><span>Fielding</span></div>
        <div class="st-steps">${st('catches', 'Catches')}${st('drops', 'Drops')}${st('misfields', 'Misfields')}${st('goodFielding', 'Good fielding')}</div>
      </div>
      </div>`}
    </article>`;
  }

  // Minimised player cards per match, remembered on this device.
  function statFolded(matchId, playerId) {
    const f = readStore(STATS_FOLD_KEY) || {};
    return (f[matchId] || []).includes(playerId);
  }
  function setStatFolded(matchId, ids) {
    const f = readStore(STATS_FOLD_KEY) || {};
    if (ids.length) f[matchId] = ids; else delete f[matchId];
    writeStore(STATS_FOLD_KEY, f);
  }

  // Extras the opposition gave in our innings, for the scorecard total.
  function extrasEditor(d) {
    const ex = extrasOfMatch(state.matches.find(x => x.id === d.id));
    const ctl = (k, label, n) => `<span class="ex-ctl"><span>${label}</span>
      <button type="button" data-action="extras-step" data-m="${esc(d.id)}" data-k="${k}" data-d="-1" aria-label="${label} minus one" ${n > 0 ? '' : 'disabled'}>−</button><b>${n}</b>
      <button type="button" data-action="extras-step" data-m="${esc(d.id)}" data-k="${k}" data-d="1" aria-label="${label} plus one">+</button></span>`;
    return `<div class="st-extras"><strong>Extras in our innings <small class="muted">(given by the opposition) · total ${ex.total}</small></strong>
      <div>${ctl('b', 'Byes', ex.b)}${ctl('lb', 'Leg byes', ex.lb)}${ctl('w', 'Wides', ex.w)}${ctl('nb', 'No-balls', ex.nb)}</div></div>`;
  }

  function matchStatsView(d) {
    const xi = battingOrderOf(d.id);
    const twelfth = findPlayer(state.twelfth[d.id]);
    const info = matchInfo(d);
    if (!xi.length) {
      return `<div class="empty st-empty"><p>Pick the XI for ${d.label} first, then add its stats here.</p>
        <button class="btn btn-gold" data-action="open-day" data-id="${esc(d.id)}">Pick the XI</button></div>`;
    }
    const all = xi.concat(twelfth ? [twelfth] : []).map(p => C.statOf(state, d.id, p.id));
    const sum = k => all.reduce((x, e) => x + e[k], 0);
    const runs = all.reduce((x, e) => x + C.runsOf(e), 0);
    const outs = all.filter(e => e.out).length;
    const conceded = all.reduce((x, e) => x + C.concededOf(e), 0);
    return `<section class="st-match">
      <div class="st-summary">
        <div><span>${d.label}${info ? ` · ${esc(info)}` : ''}</span>
          <strong>${runs}/${outs}</strong><small>${sum('balls')} balls (${C.oversOf(sum('balls'))} ov) · SR ${SR(runs, sum('balls'))}</small></div>
        <div><span>Bowling</span><strong>${sum('wickets')}/${conceded}</strong><small>${C.oversOf(sum('bowlBalls'))} of 20 ov · Econ ${ECON(conceded, sum('bowlBalls'))} · Extras ${sum('wides') + sum('noBalls')} (${sum('wides')} wd, ${sum('noBalls')} nb)</small></div>
        <div><span>Fielding</span><strong>${sum('catches')} ct</strong><small>${sum('drops')} dropped · ${sum('misfields')} misfields · ${sum('goodFielding')} good</small></div>
      </div>
      ${isAdmin() ? extrasEditor(d) : ''}
      ${isAdmin() ? `<div class="st-tools"><p class="muted st-hint">Tapping + on a 1, 2, 3, 4 or 6 also adds a ball faced. A bowler’s balls are legal balls; wides and no-balls count as extras in runs conceded.</p>
        <button class="btn btn-ghost" data-action="random-stats" data-id="${esc(d.id)}">${DICE_ICON} Random stats</button></div>` : ''}
      <div class="st-list-tools">
        <span class="muted">${xi.length + (twelfth ? 1 : 0)} players · tap a name to minimise or show their stats</span>
        <span class="st-fold-all">
          <button class="btn btn-ghost small" data-action="stat-fold-all" data-m="${esc(d.id)}" data-mode="open">Expand all</button>
          <button class="btn btn-ghost small" data-action="stat-fold-all" data-m="${esc(d.id)}" data-mode="fold">Minimise all</button>
        </span>
      </div>
      <div class="st-list">
        ${xi.map((p, i) => statCard(d, p, i + 1, false)).join('')}
        ${twelfth ? statCard(d, twelfth, 12, true) : ''}
      </div>
    </section>`;
  }

  // Man of the Match wins per player, from the closed votes.
  function momWins() {
    if (!engage) return null;
    const wins = {};
    engage.mom.filter(r => r.closed).forEach(r => (r.winners || []).forEach(id => { wins[id] = (wins[id] || 0) + 1; }));
    return wins;
  }

  const seasonAwards = () => C.seasonAwards(state, statsMatchVisible, momWins());

  // Award cards, the training attendance table, and a button to share the awards as a picture.
  function awardsPanel() {
    const awards = seasonAwards();
    const att = C.attendance(state).filter(a => a.trainings > 0)
      .sort((a, b) => b.trainings - a.trainings || b.longest - a.longest);
    if (!awards.length && !att.length) return '';
    const share = awards.length && isAdmin() ? `<button class="btn btn-gold" data-action="share-awards">${IMAGE_ICON} Share awards as image</button>` : '';
    return `<section class="panel st-table">
      <div class="panel-head"><h3>Season awards</h3><p class="muted">Leaders so far, including who turns up.</p></div>
      ${awards.length ? `<div class="st-leaders aw-grid">${awards.map(a => `<div class="stat pos"><span>${esc(a.title)}</span>
        <strong>${esc(a.value)}</strong><small>${esc(a.name)}${a.note ? ` · ${esc(a.note)}` : ''}</small></div>`).join('')}</div>` : ''}
      ${share ? `<div class="share-row">${share}</div>` : ''}
      ${att.length ? `<div class="table-wrap"><table class="sheet-table"><thead><tr><th class="st-name">Attendance</th><th>Trainings</th><th>Best streak</th><th>Streak now</th></tr></thead>
        <tbody>${att.map(a => `<tr><td class="st-name"><button class="pl-name" data-action="open-profile" data-id="${esc(a.player.id)}">${esc(a.player.name)}</button></td>
          <td class="strong">${a.trainings}/${a.trainingsTotal}</td><td>${a.longest}</td><td>${a.current}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </section>`;
  }

  // The season's totals; {@code combined}: every season's, added up (see combinedStats).
  function leagueStatsView(combined) {
    const all = combined || C.leagueStats(state, statsMatchVisible).filter(t => t.matches > 0);
    if (!all.length) {
      return `<div class="empty st-empty"><p>No stats yet. Pick a match above and add them as you play — the season totals build up here.</p></div>`;
    }
    const top = (list, key, fmtFn) => { const t = list.slice().sort((a, b) => b[key] - a[key])[0]; return t && t[key] > 0 ? { t, v: fmtFn(t) } : null; };
    const srList = all.filter(t => t.balls >= 20 && t.strikeRate != null);
    const leaders = [
      { label: 'Most runs', x: top(all, 'runs', t => `${t.runs}`) },
      { label: 'Most wickets', x: top(all, 'wickets', t => `${t.wickets}`) },
      { label: 'Most catches', x: top(all, 'catches', t => `${t.catches}`) },
      { label: 'Best strike rate', note: 'min 20 balls', x: top(srList, 'strikeRate', t => SR(t.runs, t.balls)) }
    ];
    const name = t => `<td class="st-name">${!combined || findPlayer(t.player.id) ? `<button class="pl-name" data-action="open-profile" data-id="${esc(t.player.id)}">${esc(t.player.name)}</button>` : esc(t.player.name)}${combined ? `<small class="st-seasons-n">${t.seasons} season${t.seasons === 1 ? '' : 's'}</small>` : ''}</td>`;
    const batting = all.filter(t => t.innings > 0).sort((a, b) => b.runs - a.runs || (b.strikeRate || 0) - (a.strikeRate || 0));
    const bowling = all.filter(t => t.bowlBalls > 0 || t.conceded > 0).sort((a, b) => b.wickets - a.wickets || (a.economy || 99) - (b.economy || 99));
    const fielding = all.filter(t => t.catches + t.drops + t.misfields + t.goodFielding > 0).sort((a, b) => b.catches - a.catches || a.drops - b.drops);
    const table = (title, head, rows) => `<section class="panel st-table">
      <div class="panel-head"><h3>${title}</h3></div>
      ${rows.length ? `<div class="table-wrap"><table class="sheet-table"><thead><tr>${head.map((h, i) => `<th ${i === 0 ? 'class="st-name"' : ''}>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody></table></div>` : '<p class="muted">Nothing yet.</p>'}
    </section>`;
    const tests = combined ? 0 : state.matches.filter(m => m.test && statsMatchVisible(m)).length;
    return `${tests ? `<p class="test-note">These totals include ${tests} generated test match${tests === 1 ? '' : 'es'}. Delete them from the Days tab when you are done trying things out.</p>` : ''}
      ${combined ? '' : awardsPanel()}
      <div class="st-leaders">${leaders.map(l => `<div class="stat ${l.x ? 'pos' : ''}"><span>${l.label}</span>
        <strong>${l.x ? l.x.v : '—'}</strong><small>${l.x ? esc(l.x.t.player.name) : (l.note || 'No one yet')}</small></div>`).join('')}</div>
      ${table('Batting', ['Player', 'M', 'Inns', 'Runs', 'Balls', 'SR', 'HS', 'Avg', '4s', '6s', '1s', '2s', '3s'], batting.map(t => `<tr>${name(t)}
        <td>${t.matches}</td><td>${t.innings}</td><td class="strong">${t.runs}</td><td>${t.balls}</td><td>${SR(t.runs, t.balls)}</td>
        <td>${t.high ? t.high.runs + (t.high.out ? '' : '*') : '—'}</td><td>${t.average == null ? '—' : t.average.toFixed(2)}</td>
        <td>${t.fours}</td><td>${t.sixes}</td><td>${t.ones}</td><td>${t.twos}</td><td>${t.threes}</td></tr>`))}
      ${table('Bowling', ['Player', combined ? 'Balls' : 'Overs', 'Runs', 'Wkts', 'Econ', 'Wd', 'NB', 'Best'], bowling.map(t => `<tr>${name(t)}
        <td>${combined ? t.bowlBalls : C.oversOf(t.bowlBalls)}</td><td>${t.conceded}</td><td class="strong">${t.wickets}</td><td>${combined ? (t.economy == null ? '—' : t.economy.toFixed(2)) : ECON(t.conceded, t.bowlBalls)}</td>
        <td>${t.wides}</td><td>${t.noBalls}</td>
        <td>${t.best ? `${t.best.wickets}/${t.best.runs}` : '—'}</td></tr>`))}
      ${table('Fielding', ['Player', 'Catches', 'Drops', 'Misfields', 'Good fielding'], fielding.map(t => `<tr>${name(t)}
        <td class="strong">${t.catches}</td><td>${t.drops}</td><td>${t.misfields}</td><td>${t.goodFielding}</td></tr>`))}`;
  }

  // ---------- team activity: man of the match, polls, predictions, captain's notes ----------
  let engage = null;                 // GET /api/engage: { mom, polls, predictions, leaderboard, me }
  const pollDraft = { q: '', opts: ['Yes', 'No', 'Maybe'] };
  const notesCache = {};             // matchId -> { fieldPlan, battingPlan, opposition, updatedBy, updatedAt }
  const notesDraft = {};             // matchId -> edited copy
  const notesBusy = {};

  async function loadEngage() {
    let next;
    try { next = await api('GET', '/api/engage'); } catch { return; }
    if (JSON.stringify(next) === JSON.stringify(engage)) return;
    engage = next;
    render();
  }

  async function engageCall(method, path, body, done) {
    try {
      await api(method, path, body);
      await loadEngage();
      if (done) toast(done);
    } catch (e) { toast(e.message || 'That didn’t work.'); }
  }

  const RESULTS = [['win', 'Won'], ['loss', 'Lost'], ['tie', 'Tie']];
  const resultChip = m => {
    const r = RESULTS.find(x => x[0] === m.result);
    return r ? `<span class="res-chip ${m.result}">${r[1]}</span>` : '';
  };
  const momRow = id => engage && engage.mom.find(x => x.matchId === id);
  const predRow = id => engage && engage.predictions.find(x => x.matchId === id);
  const canAct = () => !!myPlayer();
  // Shown wherever someone has to be a real squad member to take part (votes, predictions, polls, photos).
  const needName = what => `<span class="need-name">${what} <button class="chip" data-action="go-settings">Choose your name in Settings</button></span>`;
  const pctBar = (n, total) => `<span class="eg-bar"><i style="width:${total ? Math.round(n * 100 / total) : 0}%"></i></span>`;

  // Man of the match: players who played vote once finished; the admin closes the voting and the winner is announced.
  function momSection(m) {
    if (!m.finished || m.test || !engage) return '';
    const row = momRow(m.id) || { closed: false, mine: '', counts: {}, winners: [] };
    const xi = xiOf(m);
    const total = Object.values(row.counts || {}).reduce((a, b) => a + b, 0);
    let body;
    if (row.closed && row.winners.length) {
      body = row.winners.map(id => {
        const p = findPlayer(id);
        return p ? `<div class="mom-winner">${avatar(p, 52)}<span><strong>${esc(p.name)}</strong><small>${row.counts[id] || 0} vote${(row.counts[id] || 0) === 1 ? '' : 's'}</small></span><span class="mom-star">⭐</span></div>` : '';
      }).join('');
    } else {
      const me = myPlayer();
      body = canAct()
        ? `<p class="muted eg-note">${row.mine ? 'Your vote is in — you can change it until the admin announces the winner.' : 'Tap the player who stood out. Results show after you vote.'}</p>
          <div class="mom-list">${xi.filter(p => p.id !== me.id).map(p => `<button type="button" class="mom-opt ${row.mine === p.id ? 'on' : ''}" data-action="mom-vote" data-match="${esc(m.id)}" data-player="${esc(p.id)}" aria-pressed="${row.mine === p.id}">
              ${avatar(p, 36)}<span class="mom-name">${esc(p.name)}</span>
              ${row.counts && row.counts[p.id] != null ? `<span class="mom-n">${row.counts[p.id]}</span>` : ''}</button>`).join('')}</div>`
        : `<p class="muted eg-note">${isStaff() ? 'Players vote here once the match is finished.' : needName('To vote,')}</p>`;
      if (isStaff() && total) {
        body += `<div class="mom-tally">${Object.entries(row.counts).sort((a, b) => b[1] - a[1]).map(([id, n]) => { const p = findPlayer(id); return p ? `<div class="tally-row"><span>${esc(p.name)}</span>${pctBar(n, total)}<b>${n}</b></div>` : ''; }).join('')}</div>`;
      }
    }
    const admin = isAdmin() ? (row.closed
      ? `<button class="btn btn-ghost small" data-action="mom-reopen" data-match="${esc(m.id)}">Reopen voting</button>`
      : `<button class="btn btn-gold small" data-action="mom-close" data-match="${esc(m.id)}" ${total ? '' : 'disabled'}>Close voting &amp; announce winner</button>`) : '';
    return `<h3 class="sub gal-title">Man of the match</h3>${body}${admin ? `<div class="eg-actions">${admin}</div>` : ''}`;
  }

  // Who will win? Open until the match starts.
  function predictBlock(m, compact) {
    if (m.finished || m.test || !engage) return '';
    const row = predRow(m.id) || { locked: false, mine: '', counts: {} };
    const opp = m.opponent || 'Opponent';
    const total = (row.counts.win || 0) + (row.counts.loss || 0);
    const btn = (pick, label) => `<button type="button" class="pred-opt ${row.mine === pick ? 'on' : ''}" data-action="predict" data-match="${esc(m.id)}" data-pick="${pick}" ${row.locked || !canAct() || row.mine ? 'disabled' : ''} aria-pressed="${row.mine === pick}">${label}</button>`;
    const staff = isStaff();
    const identified = canAct();
    let note;
    if (row.mine) note = 'Locked in. A prediction can’t be changed.';
    else if (row.locked) note = 'Predictions are closed — the match has started.';
    else if (!identified && !staff) note = needName('To predict,');
    else if (!identified) note = 'Players can guess the winner until the match starts.';
    else note = 'Guess the winner — once you pick, it’s locked. One point for every right guess.';
    // Players see how the team guessed once the match has started; the admin and managers open the full list instead.
    const tally = total && row.locked && !staff ? `<div class="mom-tally">
        <div class="tally-row"><span>Red Falcons</span>${pctBar(row.counts.win || 0, total)}<b>${row.counts.win || 0}</b></div>
        <div class="tally-row"><span>${esc(opp)}</span>${pctBar(row.counts.loss || 0, total)}<b>${row.counts.loss || 0}</b></div></div>` : '';
    const list = staff ? `<div class="eg-actions"><button class="btn btn-ghost small" data-action="open-predictions" data-match="${esc(m.id)}">${icon(PERSON_PATH, 16)} See who predicted${total ? ` (${total})` : ''}</button></div>` : '';
    return `<div class="pred ${compact ? 'compact' : ''}">
      <div class="pred-head"><strong>Who will win?</strong><small class="muted">${note}</small></div>
      <div class="pred-btns">${btn('win', 'Red Falcons')}${btn('loss', esc(opp))}</div>${tally}${list}</div>`;
  }

  // Admin and managers: who guessed what for one match (and who was right, once it is finished), on its own screen.
  function sheetPredictions() {
    const m = C.matches(state).find(x => x.id === sheet.id);
    if (!m || !isStaff()) return '';
    const row = predRow(m.id) || { picks: [], finished: false, result: '' };
    const picks = row.picks || [];
    const opp = m.opponent || 'Opponent';
    const names = pick => picks.filter(x => x.pick === pick).map(x => findPlayer(x.playerId)).filter(Boolean);
    const mark = pick => {
      if (!(row.finished && (row.result === 'win' || row.result === 'loss'))) return '';
      const right = pick === row.result;
      return `<b class="pr-mark ${right ? 'ok' : 'no'}">${right ? '✓ Right' : '✗ Wrong'}</b>`;
    };
    const group = (pick, label) => {
      const ps = names(pick);
      return `<div class="pick-group"><b>${label} · ${ps.length}</b>${ps.length
        ? `<ul class="pick-results">${ps.map(p => `<li>${avatar(p, 28)}<span class="pr-name">${esc(p.name)}</span>${mark(pick)}</li>`).join('')}</ul>`
        : '<p class="muted">Nobody.</p>'}</div>`;
    };
    const waiting = state.players.filter(p => C.inTournament(p) && !picks.some(x => x.playerId === p.id));
    const res = RESULTS.find(r => r[0] === m.result);
    return `<header class="sheet-head">
        <div><span class="day-kind">Predictions</span><h2>${esc(m.label)}${m.opponent ? ` · vs ${esc(m.opponent)}` : ''}</h2>
          <p class="muted">${picks.length} player${picks.length === 1 ? '' : 's'} predicted${res ? ` · result: ${res[1]}` : ''}. Only you and managers see this.</p></div>
        <button class="icon-btn" data-action="sheet-back" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body pick-sheet">
        ${group('win', 'Red Falcons win')}
        ${group('loss', `${esc(opp)} win`)}
        ${waiting.length ? `<div class="pick-group dim"><b>No prediction yet · ${waiting.length}</b><div>${waiting.map(p => `<span class="pick-chip off">${esc(p.name)}</span>`).join('')}</div></div>` : ''}
        ${m.finished && !m.result ? '<p class="muted eg-note">Set the match result (Won, Lost or Tie) to score these.</p>' : ''}
      </div>`;
  }

  // On a finished match the admin and managers get a button to the list of predictions.
  function predictResults(m) {
    if (!isStaff() || !m.finished || m.test || !engage) return '';
    const row = predRow(m.id);
    if (!row || !row.finished || !(row.picks || []).length) return '';
    return `<h3 class="sub gal-title">Predictions</h3>
      <div class="eg-actions"><button class="btn btn-ghost small" data-action="open-predictions" data-match="${esc(m.id)}">${icon(PERSON_PATH, 16)} See who predicted (${row.picks.length})</button></div>`;
  }
  const predictSection = m => (m.finished || m.test || !engage) ? '' : `<h3 class="sub gal-title">Prediction</h3>${predictBlock(m, false)}`;

  // The captain's plan for a match: the admin and managers only.
  function notesSection(m) {
    if (!isStaff() || m.test) return '';
    if (!notesCache[m.id] && !notesBusy[m.id]) {
      notesBusy[m.id] = true;
      api('GET', `/api/engage/notes/${encodeURIComponent(m.id)}`).then(n => { notesCache[m.id] = n; delete notesBusy[m.id]; render(); }).catch(() => { delete notesBusy[m.id]; });
    }
    const n = notesDraft[m.id] || notesCache[m.id];
    if (!n) return `<h3 class="sub gal-title">Captain’s notes</h3><p class="muted">Loading…</p>`;
    const field = (key, label, hint) => `<label class="ann-field"><span>${label}</span>
      <textarea class="field" rows="3" maxlength="1500" placeholder="${hint}" data-input="note-${key}" data-match="${esc(m.id)}" data-focus="note-${key}-${esc(m.id)}">${esc(n[key])}</textarea></label>`;
    return `<h3 class="sub gal-title">Captain’s notes <span class="note-lock">${icon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 13)} Only admin and managers</span></h3>
      ${field('fieldPlan', 'Field plan', 'e.g. two slips, long-on back')}
      ${field('battingPlan', 'Batting plan', 'e.g. Babar and Rizwan open, hit out from over 15')}
      ${field('opposition', 'About the opposition', 'e.g. strong spinners, weak in the field')}
      <div class="eg-actions"><button class="btn btn-gold small" data-action="notes-save" data-match="${esc(m.id)}">Save notes</button>
        ${n.updatedAt ? `<small class="muted">Last saved by ${esc(n.updatedBy)} · ${ago(n.updatedAt)}</small>` : ''}</div>`;
  }

  const matchExtras = m => `${momSection(m)}${predictResults(m)}${predictSection(m)}${notesSection(m)}${matchGallery(m)}`;

  // Quick polls on Summary: answer once, see results after.
  function pollCard(p) {
    const can = canAct() || isStaff();
    const total = p.total;
    return `<article class="poll ${p.closed ? 'closed' : ''}">
      <div class="poll-head"><strong>${esc(p.question)}</strong><small class="muted">${esc(p.author)} · ${ago(p.createdAt)}${p.closed ? ' · Closed' : ''}</small></div>
      <div class="poll-opts">${p.options.map((o, i) => `<button type="button" class="poll-opt ${p.mine === i ? 'on' : ''}" data-action="poll-vote" data-id="${esc(p.id)}" data-i="${i}" ${p.closed || !can ? 'disabled' : ''} aria-pressed="${p.mine === i}">
          <span class="poll-text">${esc(o.text)}</span>${o.count != null ? `${pctBar(o.count, total)}<b>${o.count}</b>` : ''}</button>`).join('')}</div>
      ${!can ? `<small class="muted">${needName('To answer,')}</small>` : p.mine == null && !p.closed ? '<small class="muted">Answer to see how the team voted.</small>' : `<small class="muted">${total} answer${total === 1 ? '' : 's'}</small>`}
    </article>`;
  }

  function pollsPanel() {
    const list = (engage ? engage.polls : []).filter(p => !p.closed).concat((engage ? engage.polls : []).filter(p => p.closed).slice(0, 1)).slice(0, 4);
    if (!list.length) return '';
    return `<section class="panel polls-panel"><div class="panel-head"><h3>Quick polls</h3><p class="muted">Tap an answer. Results show once you have voted.</p></div>${list.map(pollCard).join('')}</section>`;
  }

  // For the admin and managers on the Announce tab: ask a poll, then close or delete it.
  function pollsAdmin() {
    const mine = p => realAdmin() || p.authorId === myManagerId;
    const list = engage ? engage.polls : [];
    return `<section class="panel ann-composer" id="poll-composer">
        <div class="panel-head"><h3>Ask a quick poll</h3><p class="muted">Everyone gets a notification. Players answer once and see the result after they vote.</p></div>
        <label class="ann-field"><span>Question</span>
          <input class="field" type="text" maxlength="120" value="${esc(pollDraft.q)}" placeholder="e.g. Nets on Friday evening?" data-input="poll-q" data-focus="poll-q"></label>
        <div class="poll-draft">${pollDraft.opts.map((o, i) => `<input class="field" type="text" maxlength="40" value="${esc(o)}" placeholder="Answer ${i + 1}" data-input="poll-opt" data-i="${i}" data-focus="poll-opt-${i}" aria-label="Answer ${i + 1}">`).join('')}</div>
        <div class="ann-actions">
          <button class="btn btn-gold" data-action="poll-ask">${icon('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', 18)} Ask</button>
          ${pollDraft.opts.length < 5 ? '<button class="btn btn-ghost" data-action="poll-add-opt">Add an answer</button>' : ''}
        </div>
      </section>
      <section class="panel"><div class="panel-head"><h3>Polls</h3></div>
        ${list.length ? list.map(p => `<article class="note-card"><div class="note-head"><strong>${esc(p.question)}</strong>
            <small>${p.closed ? 'Closed' : 'Open'} · ${p.total} answer${p.total === 1 ? '' : 's'} · by ${esc(p.author)}</small></div>
          ${p.options.map(o => `<div class="tally-row"><span>${esc(o.text)}</span>${pctBar(o.count || 0, p.total)}<b>${o.count || 0}</b></div>`).join('')}
          ${p.voters.length ? `<p class="muted poll-voters">${p.voters.map(v => `${esc(v.name)}: ${esc(v.option)}`).join(' · ')}</p>` : ''}
          ${mine(p) ? `<div class="note-actions"><button class="btn btn-ghost small" data-action="poll-toggle" data-id="${esc(p.id)}">${p.closed ? 'Reopen' : 'Close'}</button>
            <button class="btn btn-ghost small" data-action="poll-delete" data-id="${esc(p.id)}">Delete</button></div>` : ''}</article>`).join('') : '<p class="muted season-empty">No polls yet.</p>'}
      </section>`;
  }

  // ---------- match photos ----------
  let gallery = null;               // [{ id, matchId, byId, by, createdAt }], newest first
  let galleryTarget = '';
  const matchPhotoSrc = id => `${API}/api/match-photos/${encodeURIComponent(id)}`;
  const photosOf = matchId => (gallery || []).filter(p => p.matchId === matchId);
  const canAddPhotos = () => isAdmin() || isManager() || !!myPlayer();
  const canRemovePhoto = p => isAdmin() || (isManager() ? p.byId === myManagerId : (myPlayer() || {}).id === p.byId);

  async function loadGallery() {
    let next;
    try { next = await api('GET', '/api/match-photos?limit=500'); } catch { return; }
    if (JSON.stringify(next) === JSON.stringify(gallery)) return;
    gallery = next;
    render();
  }

  // Shrinks to at most 1280 px on the long side, lowering the quality until it is small enough to send.
  async function shrinkMatchPhoto(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * k));
    canvas.height = Math.max(1, Math.round(bmp.height * k));
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.7, 0.55, 0.4]) {
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', q));
      if (blob && blob.size <= 480000) return blob;
    }
    throw new Error('That picture is too big.');
  }

  async function uploadMatchPhotos(files) {
    const matchId = galleryTarget;
    if (!matchId || !files.length) return;
    let done = 0;
    for (const f of files) {
      try {
        toast(files.length > 1 ? `Uploading photo ${done + 1} of ${files.length}…` : 'Uploading photo…');
        const headers = { 'Content-Type': 'image/jpeg' };
        if (session && session.token) headers['X-Admin-Token'] = session.token;
        if (session && session.managerToken) headers['X-Manager-Token'] = session.managerToken;
        if (session && session.userToken) headers['X-User-Token'] = session.userToken;
        const me = myPlayer();
        if (me && !isUser()) headers['X-Viewer'] = me.id;
        const res = await fetch(`${API}/api/matches/${encodeURIComponent(matchId)}/photos`, { method: 'POST', headers, body: await shrinkMatchPhoto(f) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
        gallery = [data, ...(gallery || [])];
        done++;
        render();
      } catch (e) { toast(e.message || 'Could not upload that photo.'); }
    }
    if (done) toast(done === 1 ? 'Photo added.' : `${done} photos added.`);
  }

  // The photos of one match, shown at the foot of its details sheet.
  function matchGallery(m) {
    const list = photosOf(m.id);
    if (!list.length && !canAddPhotos()) return '';
    return `<h3 class="sub gal-title">Photos <span class="muted">${list.length || ''}</span></h3>
      ${list.length ? `<div class="gal-grid">${list.map(p => `<button type="button" class="gal-thumb" data-action="open-photo" data-id="${esc(p.id)}" aria-label="Photo by ${esc(p.by)}">
          <img src="${matchPhotoSrc(p.id)}" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="muted gal-empty">No photos yet. Be the first to add one.</p>'}
      ${canAddPhotos() ? `<button class="btn btn-ghost gal-add" data-action="gallery-add" data-match="${esc(m.id)}">${icon('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', 18)} Add photos</button>`
        : `<p class="muted gal-empty">${needName('To add photos,')}</p>`}`;
  }

  // Latest photos across matches, on Summary.
  function galleryStrip() {
    const list = (gallery || []).slice(0, 10);
    if (!list.length) return '';
    return `<section class="panel gal-panel">
      <div class="panel-head"><h3>Match photos</h3><p class="muted">${gallery.length} photo${gallery.length === 1 ? '' : 's'} from the matches. Tap one to open it.</p></div>
      <div class="gal-strip" data-keep-scroll>${list.map(p => `<button type="button" class="gal-thumb" data-action="open-photo" data-id="${esc(p.id)}" aria-label="Photo by ${esc(p.by)}">
        <img src="${matchPhotoSrc(p.id)}" alt="" loading="lazy"></button>`).join('')}</div>
    </section>`;
  }

  function sheetPhoto() {
    const p = (gallery || []).find(x => x.id === sheet.id);
    if (!p) return '';
    const m = C.matches(state).find(x => x.id === p.matchId);
    const sibs = photosOf(p.matchId);
    const i = sibs.findIndex(x => x.id === p.id);
    return `<header class="sheet-head">
        <div><span class="day-kind">Photo${sibs.length > 1 ? ` · ${i + 1} of ${sibs.length}` : ''}</span>
          <h2>${m ? `${esc(m.label)}${m.opponent ? ` · vs ${esc(m.opponent)}` : ''}` : 'Match photo'}</h2>
          <p class="muted">Added by ${esc(p.by)} · ${ago(p.createdAt)}</p></div>
        <button class="icon-btn" data-action="photo-back" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body gal-view">
        <img class="gal-big" src="${matchPhotoSrc(p.id)}" alt="Match photo">
        <div class="gal-actions">
          ${sibs.length > 1 ? `<button class="btn btn-ghost" data-action="photo-nav" data-dir="-1">${icon('<path d="m15 18-6-6 6-6"/>', 18)} Previous</button>
            <button class="btn btn-ghost" data-action="photo-nav" data-dir="1">Next ${icon('<path d="m9 18 6-6-6-6"/>', 18)}</button>` : ''}
          ${canRemovePhoto(p) ? `<button class="btn btn-danger" data-action="photo-delete" data-id="${esc(p.id)}">Remove</button>` : ''}
        </div>
      </div>`;
  }

  // ---------- shirt sizes (opened from the "Choose your shirt size" announcement) ----------
  const SIZE_CHART = [['XS', 18, 26], ['S', 19, 27], ['M', 20, 28], ['L', 21, 29], ['XL', 22, 30], ['2XL', 23, 31], ['3XL', 24, 32]];
  let kForm = null;   // { id, size, jerseyName, jersey }
  const kitFormFor = p => ({ id: p ? p.id : '', size: p ? p.shirtSize || '' : '', jerseyName: p ? p.jerseyName || '' : '', jersey: p ? p.jersey || '' : '' });
  function openKitForm() {
    kForm = kitFormFor(myPlayer());
    sheet = { type: 'kit-form' };
    render();
  }

  function sheetKitForm() {
    if (!kForm) return '';
    const me = findPlayer(kForm.id);
    const typed = norm(session && session.name);
    const words = typed.split(' ').filter(Boolean);
    const near = state.players.filter(p => words.some(w => norm(p.name).split(/[\s()]+/).includes(w)) || (typed && norm(p.name).includes(typed)));
    const opt = p => `<option value="${esc(p.id)}" ${me && me.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`;
    const rest = state.players.filter(p => !near.includes(p));
    const chooser = `<select class="field select" data-input="pf-who" aria-label="Choose your name">
      ${me ? '' : '<option value="">Choose your name…</option>'}
      ${near.length ? `<optgroup label="Matching “${esc(session.name)}”">${near.map(opt).join('')}</optgroup>` : ''}
      <optgroup label="${near.length ? 'Everyone in the squad' : 'The squad'}">${rest.map(opt).join('')}</optgroup></select>`;
    const head = `<header class="sheet-head">
        <div><span class="day-kind">Kit</span><h2>Shirt size and jersey</h2>
          <p class="muted">Pick your size from the chart, then add the name and number for your jersey.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>`;
    if (!me) {
      return `${head}<div class="sheet-body pf"><div class="pf-who"><strong>Which player are you?</strong>
        <p class="muted">${typed ? `We couldn’t tell which squad player “${esc(session.name)}” is. ` : ''}Pick your name from the squad first.</p>${chooser}</div></div>`;
    }
    return `${head}
      <div class="sheet-body pf">
        <div class="pf-who inline"><span>Ordering for <strong>${esc(me.name)}</strong></span></div>
        <h3 class="sub first">Size chart <span class="muted">Chest × Length</span></h3>
        <div class="size-grid" role="radiogroup" aria-label="Shirt size">${SIZE_CHART.map(([sz, c, l]) => `<button type="button" class="size-opt ${kForm.size === sz ? 'on' : ''}" role="radio" aria-checked="${kForm.size === sz}" data-action="kit-size" data-size="${sz}">
            <strong>${sz}</strong><small>${c} × ${l}</small></button>`).join('')}</div>
        <div class="form-grid">
          <label><span>Name on your jersey</span><input class="field" type="text" maxlength="24" value="${esc(kForm.jerseyName)}" placeholder="e.g. BABAR" data-input="kit-jerseyName" data-focus="kit-jname" autocomplete="off"></label>
          <label><span>Jersey number</span><input class="field" type="text" inputmode="numeric" maxlength="3" value="${esc(kForm.jersey)}" placeholder="e.g. 56" data-input="kit-jersey" data-focus="kit-jnum" autocomplete="off"></label>
        </div>
        <button class="btn btn-gold btn-block" data-action="kit-form-save" ${kForm.size ? '' : 'disabled'}>${icon('<path d="M20 6 9 17l-5-5"/>', 18)} ${kForm.size ? 'Save' : 'Pick a size first'}</button>
      </div>`;
  }

  // ---------- profile form (opened from the "Update your profile" announcement) ----------
  let pForm = null;   // the draft: { id, name, jerseyName, jersey, bat, arm, style }; id '' until they say who they are
  const formFor = p => ({ id: p ? p.id : '', name: p ? p.name : '', jerseyName: p ? p.jerseyName || '' : '', jersey: p ? p.jersey || '' : '',
    bat: p ? p.battingHand || '' : '', arm: p ? p.bowlingArm || '' : '', style: p ? p.bowlingStyle || '' : '' });
  function openProfileForm() {
    pForm = formFor(myPlayer());
    sheet = { type: 'profile-form' };
    render();
  }

  // They tell the app which squad player they are (also remembered for votes, photos and notifications).
  function chooseWho(id) {
    const p = findPlayer(id);
    if (!p) return;
    writeStore(ME_KEY, p.id);
    if (sheet && sheet.type === 'kit-form') kForm = kitFormFor(p); else pForm = formFor(p);
    refetchForViewer();
    refreshPush();
    loadEngage();
    render();
  }

  function sheetProfileForm() {
    if (!pForm) return '';
    const me = findPlayer(pForm.id);
    const typed = norm(session && session.name);
    const words = typed.split(' ').filter(Boolean);
    const near = state.players.filter(p => words.some(w => norm(p.name).split(/[\s()]+/).includes(w)) || (typed && norm(p.name).includes(typed)));
    const opt = p => `<option value="${esc(p.id)}" ${me && me.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`;
    const rest = state.players.filter(p => !near.includes(p));
    const chooser = `<select class="field select" data-input="pf-who" aria-label="Choose your name">
      ${me ? '' : '<option value="">Choose your name…</option>'}
      ${near.length ? `<optgroup label="Matching “${esc(session.name)}”">${near.map(opt).join('')}</optgroup>` : ''}
      <optgroup label="${near.length ? 'Everyone in the squad' : 'The squad'}">${rest.map(opt).join('')}</optgroup></select>`;
    const head = `<header class="sheet-head">
        <div><span class="day-kind">Your profile</span><h2>Update your profile</h2>
          <p class="muted">Your teammates see this on your player card. Press Save when you’re done and the admin is told.</p></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>`;
    if (!me) {
      return `${head}<div class="sheet-body pf"><div class="pf-who">
        <strong>Which player are you?</strong>
        <p class="muted">${typed ? `We couldn’t tell which squad player “${esc(session.name)}” is. ` : ''}Pick your name from the squad and you can edit your details.</p>
        ${chooser}</div></div>`;
    }
    return `${head}
      <div class="sheet-body pf">
        ${profileFields(me)}
      </div>`;
  }

  // The photo, name, jersey and cricket details form (in the profile sheet and on the Profile tab).
  function profileFields(me, photo = true) {
    const sel = (key, label, options) => `<label><span>${label}</span><select class="field select" data-input="pf-${key}">
      ${options.map(([v, l]) => `<option value="${esc(v)}" ${pForm[key] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    return `${photo ? `
        <div class="pf-photo">
          <button class="avatar-btn" data-action="photo-pick" data-id="${esc(me.id)}" title="Change photo" aria-label="Change photo">${avatar(me, 112)}<span class="cam">${CAMERA_ICON}</span></button>
          <div><strong>${esc(me.name)}</strong><small class="muted">${me.photoAt ? 'Tap the photo to change it.' : 'Tap the camera to add a photo.'}</small></div>
        </div>` : ''}
        <div class="form-grid">
          <label class="pf-wide"><span>Full name <small class="muted">(as shown in the squad, e.g. Ehtisham Badar (Roxy))</small></span>
            <input class="field" type="text" maxlength="60" value="${esc(pForm.name)}" placeholder="e.g. Ehtisham Badar (Roxy)" data-input="pf-name" data-focus="pf-name" autocomplete="off"></label>
          <label><span>Name on your jersey</span><input class="field" type="text" maxlength="24" value="${esc(pForm.jerseyName)}" placeholder="e.g. BABAR" data-input="pf-jerseyName" data-focus="pf-jname" autocomplete="off"></label>
          <label><span>Jersey number</span><input class="field" type="text" inputmode="numeric" maxlength="3" value="${esc(pForm.jersey)}" placeholder="e.g. 56" data-input="pf-jersey" data-focus="pf-jnum" autocomplete="off"></label>
          ${sel('bat', 'Batting hand', [['', 'Not set'], ['right', 'Right-hand'], ['left', 'Left-hand']])}
          ${sel('arm', 'Bowling arm', [['', 'Not set'], ['right', 'Right-arm'], ['left', 'Left-arm']])}
          ${sel('style', 'Bowling style', BOWL_STYLES.map(x => [x, x || 'Not set']))}
        </div>
        <button class="btn btn-gold btn-block" data-action="profile-form-save">${icon('<path d="M20 6 9 17l-5-5"/>', 18)} Save profile</button>`;
  }

  // ---------- player photos ----------
  let photoTarget = null;

  // The photo calls speak raw bytes, not JSON. The admin may change anyone's; a player only their own.
  async function photoApi(method, id, blob) {
    const headers = { 'X-Viewer': id };
    if (blob) headers['Content-Type'] = 'image/jpeg';
    if (session && session.token) headers['X-Admin-Token'] = session.token;
    if (session && session.userToken) headers['X-User-Token'] = session.userToken;
    const res = await fetch(`${API}/api/players/${encodeURIComponent(id)}/photo`, { method, headers, body: blob });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  // Centre-crops to a square and shrinks to 320 px, so uploads stay small whatever the phone's camera gives.
  async function shrinkPhoto(file) {
    const bmp = await createImageBitmap(file);
    const size = Math.min(bmp.width, bmp.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    canvas.getContext('2d').drawImage(bmp, (bmp.width - size) / 2, (bmp.height - size) / 2, size, size, 0, 0, 320, 320);
    return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not read that picture.')), 'image/jpeg', 0.85));
  }

  // Reads the chosen picture into a canvas no bigger than 1600 px (phone cameras give huge files), upright as the camera meant.
  async function loadPicture(file) {
    let source;
    try {
      source = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      const url = URL.createObjectURL(file);
      try {
        source = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('decode'));
          img.src = url;
        });
      } finally { URL.revokeObjectURL(url); }
    }
    const w = source.width || source.naturalWidth, h = source.height || source.naturalHeight;
    if (!w || !h) throw new Error('decode');
    const k = Math.min(1, 1600 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    if (source.close) source.close();
    return c;
  }

  // A crop box over the picture: drag to move, use the slider, wheel or a pinch to zoom, rotate if it is sideways.
  // Resolves with a 320 px square JPEG, or null if cancelled.
  async function cropPhoto(file) {
    let pic;
    try { pic = await loadPicture(file); } catch {
      toast('Could not open that picture. Try another one (JPEG or PNG).');
      return null;
    }
    const BOX = 280, OUT = 320;
    const st = { zoom: 1, x: 0, y: 0 };       // x, y: image centre relative to the box centre, in box pixels
    const minScale = () => Math.max(BOX / pic.width, BOX / pic.height);
    return new Promise(resolve => {
      const root = $('#dialog-root');
      root.innerHTML = `<div class="dialog-backdrop"></div>
        <div class="dialog crop-dialog" role="dialog" aria-modal="true" aria-labelledby="crop-title">
          <h3 id="crop-title">Crop your photo</h3>
          <p class="muted">Drag to move the picture, and zoom so your face fills the circle.</p>
          <div class="crop-box" id="crop-box"><canvas width="${BOX}" height="${BOX}"></canvas><span class="crop-guide"></span></div>
          <div class="crop-tools">
            <button class="icon-btn" type="button" data-crop-zoom="-0.25" aria-label="Zoom out">−</button>
            <input type="range" min="1" max="4" step="0.01" value="1" id="crop-zoom" aria-label="Zoom">
            <button class="icon-btn" type="button" data-crop-zoom="0.25" aria-label="Zoom in">+</button>
            <button class="icon-btn" type="button" id="crop-rotate" aria-label="Rotate" title="Rotate">${icon('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>', 18)}</button>
          </div>
          <div class="dialog-actions"><button class="btn btn-ghost" data-crop="0">Cancel</button><button class="btn btn-primary" data-crop="1">Use photo</button></div>
        </div>`;
      const box = $('#crop-box');
      const ctx = box.querySelector('canvas').getContext('2d');
      const setZoom = z => { st.zoom = Math.max(1, Math.min(4, z)); $('#crop-zoom').value = st.zoom; };
      const clamp = () => {
        const sc = minScale() * st.zoom;
        const lx = Math.max(0, (pic.width * sc - BOX) / 2), ly = Math.max(0, (pic.height * sc - BOX) / 2);
        st.x = Math.max(-lx, Math.min(lx, st.x));
        st.y = Math.max(-ly, Math.min(ly, st.y));
      };
      const draw = (c, size) => {
        const k = size / BOX, sc = minScale() * st.zoom;
        c.fillStyle = '#111';
        c.fillRect(0, 0, size, size);
        c.drawImage(pic, (BOX / 2 + st.x - pic.width * sc / 2) * k, (BOX / 2 + st.y - pic.height * sc / 2) * k, pic.width * sc * k, pic.height * sc * k);
      };
      const paint = () => { clamp(); draw(ctx, BOX); };
      paint();
      const pts = new Map();
      let pinch = 0;
      box.addEventListener('pointerdown', e => { e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch { /* ignore */ } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0; });
      box.addEventListener('pointermove', e => {
        const prev = pts.get(e.pointerId);
        if (!prev) return;
        e.preventDefault();
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch) setZoom(st.zoom * d / pinch);
          pinch = d;
        } else {
          st.x += e.clientX - prev.x;
          st.y += e.clientY - prev.y;
        }
        paint();
      });
      const up = e => { pts.delete(e.pointerId); pinch = 0; };
      box.addEventListener('pointerup', up);
      box.addEventListener('pointercancel', up);
      box.addEventListener('wheel', e => { e.preventDefault(); setZoom(st.zoom * (e.deltaY < 0 ? 1.08 : 0.92)); paint(); }, { passive: false });
      $('#crop-zoom').addEventListener('input', e => { setZoom(Number(e.target.value)); paint(); });
      root.querySelectorAll('[data-crop-zoom]').forEach(b => b.addEventListener('click', () => { setZoom(st.zoom + Number(b.dataset.cropZoom)); paint(); }));
      $('#crop-rotate').addEventListener('click', () => {
        const c = document.createElement('canvas');
        c.width = pic.height;
        c.height = pic.width;
        const x = c.getContext('2d');
        x.translate(c.width, 0);
        x.rotate(Math.PI / 2);
        x.drawImage(pic, 0, 0);
        pic = c;
        st.x = st.y = 0;
        setZoom(1);
        paint();
      });
      const done = async ok => {
        document.removeEventListener('keydown', onKey);
        let out = null;
        if (ok) {
          const c = document.createElement('canvas');
          c.width = c.height = OUT;
          draw(c.getContext('2d'), OUT);
          out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
        }
        root.innerHTML = '';
        resolve(out);
      };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      root.querySelectorAll('[data-crop]').forEach(b => b.addEventListener('click', () => done(b.dataset.crop === '1')));
      root.querySelector('.dialog-backdrop').addEventListener('click', () => done(false));
    });
  }

  async function uploadPhoto(file) {
    const p = findPlayer(photoTarget);
    if (!p || !file) return;
    try {
      const cropped = await cropPhoto(file);
      if (!cropped) return;
      const r = await photoApi('PUT', p.id, cropped);
      p.photoAt = r.photoAt;
      render();
      toast('Photo updated.');
    } catch (e) { toast(e.message || 'Could not upload the photo.'); }
  }

  // A player's own batting hand, bowling arm and bowling type save as soon as they are picked.
  async function saveMyProfile(el) {
    const me = myPlayer();
    if (!me) return;
    const key = { 'me-bat': 'battingHand', 'me-arm': 'bowlingArm', 'me-style': 'bowlingStyle' }[el.dataset.input];
    if (!key) return;
    const prev = me[key];
    me[key] = el.value;
    try {
      const res = await fetch(`${API}/api/players/${encodeURIComponent(me.id)}/profile`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Viewer': me.id, ...(isUser() ? { 'X-User-Token': session.userToken } : {}) },
        body: JSON.stringify({ battingHand: me.battingHand, bowlingArm: me.bowlingArm, bowlingStyle: me.bowlingStyle })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save that.');
      toast('Saved.');
    } catch (e) {
      me[key] = prev;
      toast(e.message || 'Could not save that.');
      render();
    }
  }

  // Players change their own photo and cricket details; the admin's open screen picks those up
  // without touching anything the admin is editing.
  async function syncProfiles() {
    if (!isAdmin() || saveTimer) return;
    const started = Date.now();
    let live;
    try { live = await fetchLedger(); } catch { return; }
    if (saveTimer || editedAt > started) return;
    let changed = false;
    live.players.forEach(lp => {
      const p = findPlayer(lp.id);
      if (!p) return;
      ['name', 'battingHand', 'bowlingArm', 'bowlingStyle', 'photoAt', 'jersey', 'jerseyName', 'profileAt', 'shirtSize', 'kitAt'].forEach(k => { if (p[k] !== lp[k]) { p[k] = lp[k]; changed = true; } });
    });
    if (changed) render();
  }

  // ---------- player profile ----------
  const CAMERA_ICON = icon('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', 16);
  const TROPHY_ICON = icon('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 14);
  // The admin may change anyone's picture; everyone else only their own.
  const canEditPhoto = p => !archive && (isAdmin() || (!!myPlayer() && myPlayer().id === p.id));
  const photoUrl = p => `${API}/api/players/${encodeURIComponent(p.id)}/photo?v=${encodeURIComponent(p.photoAt)}`;
  // A player's picture, or a red placeholder with a silhouette when none was uploaded.
  const avatar = (p, size = 44) => `<span class="avatar ${p.photoAt ? '' : 'ph'}" style="--s:${size}px">${p.photoAt
    ? `<img src="${esc(photoUrl(p))}" alt="" loading="lazy" decoding="async">` : icon(PERSON_PATH, Math.round(size * 0.56))}</span>`;
  const isCaptain = p => p.captain || /captain/i.test(p.role);
  const isKeeper = p => p.keeper || /keeper/i.test(p.role);
  const battingText = p => p.battingHand ? `${p.battingHand === 'left' ? 'Left' : 'Right'}-hand bat` : '—';
  const bowlingText = p => [p.bowlingArm ? `${p.bowlingArm === 'left' ? 'Left' : 'Right'}-arm` : '', p.bowlingStyle.toLowerCase()].filter(Boolean).join(' ') || '—';

  function profileStats(p, played) {
    const t = C.leagueStats(state, statsMatchVisible).find(x => x.player.id === p.id);
    if (!t || !t.matches) return '';
    const tile = (label, value) => `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`;
    const bat = t.innings > 0 ? `<h3 class="sub">Batting</h3><div class="prof-tiles">
        ${tile('Matches', played)}${tile('Runs', t.runs)}${tile('Highest', t.high ? t.high.runs + (t.high.out ? '' : '*') : '—')}
        ${tile('Average', t.average == null ? '—' : t.average.toFixed(2))}${tile('Strike rate', SR(t.runs, t.balls))}
        ${tile('Fours', t.fours)}${tile('Sixes', t.sixes)}${tile('Innings', t.innings)}</div>` : '';
    const bowl = t.bowlBalls > 0 || t.conceded > 0 ? `<h3 class="sub">Bowling</h3><div class="prof-tiles">
        ${tile('Overs', C.oversOf(t.bowlBalls))}${tile('Wickets', t.wickets)}${tile('Runs', t.conceded)}
        ${tile('Economy', ECON(t.conceded, t.bowlBalls))}${tile('Best', t.best ? `${t.best.wickets}/${t.best.runs}` : '—')}</div>` : '';
    const field = t.catches + t.drops + t.misfields + t.goodFielding > 0 ? `<h3 class="sub">Fielding</h3><div class="prof-tiles">
        ${tile('Catches', t.catches)}${tile('Drops', t.drops)}${tile('Misfields', t.misfields)}${tile('Good fielding', t.goodFielding)}</div>` : '';
    return `<div class="prof-stats">${bat}${bowl}${field}</div>`;
  }

  // Every match the admin has finished, with this player's part in it (and their score when stats are shown).
  function matchHistory(p) {
    const rows = C.matches(state).filter(m => m.finished || (m.test && isAdmin()));
    if (!rows.length) return '';
    const item = m => {
      const took = p.att[m.id], twelfth = state.twelfth[m.id] === p.id;
      const status = took ? ['played', 'Played'] : twelfth ? ['twelfth', '12th man'] : ['out', 'Did not play'];
      const shown = statsMatchVisible(m) && state.stats[m.id] && state.stats[m.id][p.id];
      const e = shown ? C.statOf(state, m.id, p.id) : null;
      const line = e ? [C.batted(e) ? `${C.runsOf(e)}${e.out ? '' : '*'} (${e.balls})` : '', C.bowled(e) ? `${e.wickets}/${C.concededOf(e)}` : '',
        e.catches ? `${e.catches} ct` : ''].filter(Boolean).join(' · ') : '';
      const when = [m.opponent && `vs ${m.opponent}`, m.date && formatDate(m.date).replace(/ \d{4}$/, '')].filter(Boolean).join(' · ');
      return `<li class="mh-row ${status[0]}">
        <span class="mh-main"><strong>${m.label}${m.test ? ' <em class="mh-test">test</em>' : ''}</strong>${when ? `<small>${esc(when)}</small>` : ''}</span>
        <span class="mh-end"><span class="mh-status ${status[0]}">${status[1]}</span>${line ? `<small>${esc(line)}</small>` : ''}</span>
      </li>`;
    };
    return `<h3 class="sub">Matches</h3><ul class="mh-list">${rows.map(item).join('')}</ul>`;
  }

  function sheetProfile() {
    const idx = state.players.findIndex(x => x.id === sheet.id);
    const p = state.players[idx];
    if (!p) return '';
    const admin = isAdmin();
    // A real match only counts once the admin has finished it. Test matches count for the admin only.
    const playedIn = C.matches(state).filter(m => p.att[m.id] && (m.finished || (m.test && isAdmin())));
    const played = playedIn.length;
    const playedTests = playedIn.filter(m => m.test).length;
    const moms = engage ? engage.mom.filter(r => r.winners.includes(p.id)).length : 0;
    const badges = [isCaptain(p) ? 'Captain' : '', p.viceCaptain ? 'Vice-captain' : '', isKeeper(p) ? 'Wicket-keeper' : '', moms ? `⭐ Man of the match${moms > 1 ? ` ×${moms}` : ''}` : '']
      .filter(Boolean).map(b => `<span class="prof-badge">${b}</span>`).join('');
    const editor = admin ? `<div class="prof-edit">
        <h3 class="sub">Edit profile</h3>
        <div class="form-grid">
          <label><span>Batting hand</span><select class="field select" data-input="p-bat" data-id="${esc(p.id)}">
            ${[['', 'Not set'], ['right', 'Right-hand'], ['left', 'Left-hand']].map(([v, l]) => `<option value="${v}" ${p.battingHand === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label><span>Bowling arm</span><select class="field select" data-input="p-bowl-arm" data-id="${esc(p.id)}">
            ${[['', 'Not set'], ['right', 'Right-arm'], ['left', 'Left-arm']].map(([v, l]) => `<option value="${v}" ${p.bowlingArm === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label><span>Bowling style</span><select class="field select" data-input="p-bowl-style" data-id="${esc(p.id)}">
            ${BOWL_STYLES.map(s => `<option value="${esc(s)}" ${p.bowlingStyle === s ? 'selected' : ''}>${s || 'Not set'}</option>`).join('')}</select></label>
          <label><span>Jersey name</span><input class="field" type="text" maxlength="24" value="${esc(p.jerseyName)}" data-input="p-jersey-name" data-id="${esc(p.id)}" data-focus="pjname-${esc(p.id)}"></label>
          <label><span>Jersey number</span><input class="field" type="text" inputmode="numeric" maxlength="3" value="${esc(p.jersey)}" data-input="p-jersey" data-id="${esc(p.id)}" data-focus="pjersey-${esc(p.id)}"></label>
          <div class="form-row"><span>Roles</span><span class="prof-flags">
            ${[['captain', 'Captain'], ['viceCaptain', 'Vice-captain'], ['keeper', 'Wicket-keeper']].map(([k, l]) =>
              `<button class="tog ${p[k] ? 'on' : ''}" data-action="p-flag" data-id="${esc(p.id)}" data-flag="${k}" aria-pressed="${!!p[k]}">${l}</button>`).join('')}</span></div>
          <div class="form-row"><span>Photo</span><span class="prof-flags">
            <button class="btn btn-ghost small" data-action="photo-pick" data-id="${esc(p.id)}">${p.photoAt ? 'Change photo' : 'Upload photo'}</button>
            ${p.photoAt ? `<button class="btn btn-ghost small" data-action="photo-remove" data-id="${esc(p.id)}">Remove</button>` : ''}</span></div>
        </div></div>` : '';
    return `
      <header class="sheet-head">
        <div><span class="day-kind">Player #${idx + 1}</span></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body">
        <div class="prof-card">
          ${canEditPhoto(p)
            ? `<button class="avatar-btn" data-action="photo-pick" data-id="${esc(p.id)}" title="Change photo" aria-label="Change photo">${avatar(p, 112)}<span class="cam">${CAMERA_ICON}</span></button>`
            : avatar(p, 112)}
          <div class="prof-main">
            <div class="prof-namerow"><h2 class="prof-name">${esc(p.name) || 'Unnamed'}</h2>
              <button class="icon-btn exp-btn" data-action="open-player" data-id="${esc(p.id)}" title="Expenses and payments" aria-label="Expense card for ${esc(p.name)}">${WALLET_ICON}</button></div>
            ${p.jersey || p.jerseyName ? `<span class="prof-jersey">${p.jerseyName ? `${esc(p.jerseyName)} ` : ''}${p.jersey ? `#${esc(p.jersey)}` : ''}</span>` : ''}
            <div class="prof-badges">${badges}</div>
            <span class="muted">${esc(p.role) || '—'}</span>
            ${state.tournament.name ? `<span class="prof-tour">${TROPHY_ICON} ${esc(state.tournament.name)}${C.inTournament(p) ? '' : ' · not taking part'}</span>` : ''}
          </div>
        </div>
        <dl class="kv prof-kv">
          <dt>Batting</dt><dd>${battingText(p)}</dd>
          <dt>Bowling</dt><dd>${bowlingText(p)}</dd>
          <dt>Matches played</dt><dd>${played}${playedTests ? ` <small class="muted">(incl. ${playedTests} test)</small>` : ''}</dd>
          <dt>Tournament</dt><dd>${state.tournament.name ? `${esc(state.tournament.name)} · ` : ''}${C.inTournament(p) ? 'Taking part' : 'Not taking part'}</dd>
        </dl>
        ${profileStats(p, played)}
        ${matchHistory(p)}
        ${editor}
      </div>`;
  }

  function viewPlayers() {
    const admin = isAdmin();
    const tag = p => !realAdmin() ? '' : p.profileAt ? `<span class="pl-dot ok" title="Profile updated" aria-label="Profile updated">${icon('<path d="M20 6 9 17l-5-5"/>', 11)}</span>` : `<span class="pl-dot todo" title="Profile not updated yet" aria-label="Profile not updated yet"></span>`;
    const list = state.players.map((p, i) => `
      <div class="player-line">
        <span class="sr">${i + 1}</span>
        <span class="pl-namecell">${avatar(p, 30)}<button class="pl-name" data-action="open-profile" data-id="${esc(p.id)}">${esc(p.name) || '<em>Unnamed</em>'}</button>${tag(p)}<button class="icon-btn exp-btn mini" data-action="open-player" data-id="${esc(p.id)}" aria-label="Expense card for ${esc(p.name)}" title="Expenses and payments">${WALLET_ICON}</button></span>
        ${admin
          ? `<select class="field select" data-input="role" data-id="${esc(p.id)}" aria-label="Role for ${esc(p.name)}">${ROLES.map(r => `<option value="${esc(r)}" ${r === p.role ? 'selected' : ''}>${r || 'No role'}</option>`).join('')}</select>
             ${tourToggle(p)}${divideToggle(p)}${shirtToggle(p)}
             <button class="icon-btn danger" data-action="remove-player" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">${X_ICON}</button>`
          : `<span class="muted role">${esc(p.role) || '—'}</span>${tourToggle(p)}${divideToggle(p)}${shirtToggle(p)}`}
      </div>`).join('');

    return `
      ${pageHead('Team', `${state.players.length} in the squad`, admin && state.players.length ? `<div class="share-row">
          ${divideOn() && state.players.some(C.dividesMoney) ? '<button class="btn btn-ghost" data-action="divide-off-all">Turn off Divide money for everyone</button>' : ''}
          <button class="btn btn-ghost" data-action="share-squad-icons">${IMAGE_ICON} Squad picture</button>
          <button class="btn btn-gold" data-action="share-squad">${IMAGE_ICON} Send squad list to management</button></div>` : '')}
      ${pastPlayersPanel()}
      <div class="players-layout">
        <section class="panel">
          <div class="player-head"><span>Sr.</span><span>Name</span><span>Role</span><span>Tournament</span><span>${divideOn() ? 'Divide' : ''}</span><span>${shirtsOn() ? 'Shirt' : ''}</span></div>
          ${list || emptyPlayers()}
        </section>
        ${admin ? `<section class="panel add-panel">
          <div class="panel-head"><h3>Add players</h3><p class="muted">Paste names separated by new lines or commas.</p></div>
          <textarea id="add-names" class="field textarea" rows="7" placeholder="Babar&#10;Rizwan&#10;Shaheen, Naseem" data-focus="add-names">${esc(draftNames)}</textarea>
          <button class="btn btn-primary btn-block" data-action="add-players">Add to squad</button>
        </section>` : ''}
      </div>`;
  }

  function viewSettings() {
    const admin = isAdmin();
    const s = state.settings;
    const I = {
      save: icon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', 18),
      open: icon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>', 18),
      xis: icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>', 18),
      stats: icon('<path d="M18 20V10M12 20V4M6 20v-6"/><path d="m3 3 18 18"/>', 18),
      series: icon('<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>', 18),
      trash: icon('<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>', 18)
    };
    const backupPanel = `
      <section class="panel">
        <div class="panel-head"><h3>Backups</h3><p class="muted">${admin ? 'Save a copy of everything, or restore one. Same file format as the original HTML ledger.' : 'Download a copy of the current ledger.'}</p></div>
        <div class="settings-actions">
          <button class="btn btn-ghost" data-action="export">${I.save} Save backup</button>
          ${admin ? `<button class="btn btn-ghost" data-action="import">${I.open} Open backup</button>` : ''}
        </div>
      </section>`;
    const cleanupPanel = admin ? `
      <section class="panel">
        <div class="panel-head"><h3>Clean up</h3><p class="muted">Start match selections or stats again. Players and money stay as they are.</p></div>
        <div class="settings-actions">
          <button class="btn btn-ghost" data-action="clear-all-xis" ${xiCount() ? '' : 'disabled'}>${I.xis} Clear all playing XIs</button>
          <button class="btn btn-ghost" data-action="clear-all-stats" ${statCount() ? '' : 'disabled'}>${I.stats} Clear all stats</button>
        </div>
      </section>` : '';
    const dangerPanel = admin ? `
      <section class="panel danger-zone">
        <div class="panel-head"><h3>Danger zone</h3><p class="muted">These can’t be undone — save a backup first.</p></div>
        <div class="danger-grid">
          <div class="danger-row"><span><strong>New season</strong><small>Keeps this season in full under Seasons, then starts the next with the players you pick and an empty ledger.</small></span>
            <button class="btn btn-ghost" data-action="new-series">${I.series} Start new season</button></div>
          <div class="danger-row"><span><strong>Clear everything</strong><small>Removes all players and data. No archive is made.</small></span>
            <button class="btn btn-danger" data-action="clear-all">${I.trash} Clear all</button></div>
        </div>
      </section>` : '';

    const prefs = admin ? `
      <section class="panel">
        <div class="panel-head"><h3>Preferences</h3></div>
        <div class="pref">
          <label for="pref-currency">Currency</label>
          <select id="pref-currency" class="field select" data-input="currency">
            ${CURRENCIES.map(c => `<option value="${esc(c)}" ${c === s.currency ? 'selected' : ''}>${esc(c.trim())}</option>`).join('')}
          </select>
        </div>
        <div class="pref">
          <label for="pref-max">Max players per match</label>
          <input id="pref-max" class="field small" type="text" inputmode="numeric" value="${s.maxPerMatch}" data-input="max" data-focus="pref-max">
        </div>
        <div class="pref">
          <span>Round shares up<small class="muted">Whole numbers, rounded up</small></span>
          <button class="switch ${s.roundUp ? 'on' : ''}" role="switch" aria-checked="${s.roundUp}" data-action="toggle-roundup" aria-label="Round shares up"><span></span></button>
        </div>
        <div class="pref">
          <span>Shirts &amp; kit<small class="muted">Shirt orders, kit sizes, shirt money and the shirt maker. Off hides them everywhere.</small></span>
          <button class="switch ${s.shirts ? 'on' : ''}" role="switch" aria-checked="${s.shirts}" data-action="toggle-shirts" aria-label="Shirts and kit"><span></span></button>
        </div>
        <div class="pref">
          <label for="pref-format">Match format<small class="muted">Overs and economy in the stats</small></label>
          <select id="pref-format" class="field select" data-input="balls-per-over">
            <option value="6" ${s.ballsPerOver === 6 ? 'selected' : ''}>T20 · 6 balls an over</option>
            <option value="5" ${s.ballsPerOver === 5 ? 'selected' : ''}>The Hundred · 5 balls an over</option>
          </select>
        </div>
        <div class="pref pref-wide">
          <label for="pref-league">Tournament page on Zooter<small class="muted">The Tournament tab’s table, fixtures and scorecards come from here</small></label>
          <div class="pref-url"><input id="pref-league" class="field" type="url" value="${esc(leagueDraft === null ? s.leagueUrl : leagueDraft)}" placeholder="https://zooter.live/tournaments/…" data-input="league-url" data-focus="pref-league" autocomplete="off">
          <button class="btn btn-ghost small" data-action="save-league-url">Save</button></div>
        </div>
      </section>` : `
      <section class="panel">
        <div class="panel-head"><h3>View-only access</h3>
        <p class="muted">You can see everything, but only the team admin can make changes. This page refreshes automatically.</p></div>
        <dl class="kv"><dt>Currency</dt><dd>${esc(s.currency.trim())}</dd><dt>Max players per match</dt><dd>${s.maxPerMatch}</dd><dt>Round shares up</dt><dd>${s.roundUp ? 'On' : 'Off'}</dd></dl>
      </section>`;

    const field = (label, key, input, placeholder) => admin
      ? `<div class="pref"><label for="pay-${input}">${label}</label>
          <input id="pay-${input}" class="field" type="text" value="${esc(s[key])}" placeholder="${placeholder}" maxlength="60" data-input="pay-${input}" data-focus="pay-${input}"></div>`
      : `<dt>${label}</dt><dd>${esc(s[key]) || '—'}</dd>`;
    const fields = [['Bank / wallet', 'payBank', 'bank', 'e.g. NayaPay'], ['Account title', 'payTitle', 'title', 'Name on the account'],
      ['Account #', 'payAccount', 'account', 'Account or IBAN']].map(f => field(...f)).join('');
    const payPanel = `
      <section class="panel">
        <div class="panel-head"><h3>Payment account</h3><p class="muted">${admin ? 'Shown on the balances picture and in WhatsApp reminders.' : 'Where to send your payments.'}</p></div>
        ${admin ? fields : `<dl class="kv">${fields}</dl>`}
      </section>`;

    const current = currentTheme();
    const themePanel = `
      <section class="panel">
        <div class="panel-head"><h3>Theme</h3><p class="muted">Changes the look on this device only.</p></div>
        <div class="theme-list theme-grid" role="radiogroup" aria-label="Theme">
          ${THEMES.map(t => `<button class="theme-opt ${t.id === current ? 'on' : ''}" role="radio" aria-checked="${t.id === current}" data-action="set-theme" data-theme="${t.id}">
            <span class="theme-swatch" style="background:${t.colors[0]}"><i style="background:${t.colors[1]}"></i><i style="background:${t.colors[2]}"></i></span>
            <span class="theme-text"><strong>${t.name}</strong><small>${t.note}</small></span>
            <span class="theme-check">${icon('<path d="M20 6 9 17l-5-5"/>', 16)}</span>
          </button>`).join('')}
        </div>
      </section>`;

    const access = [
      { id: 'all', name: 'Everyone’s balances', note: 'Players see the whole team’s money' },
      { id: 'own', name: 'Only their own', note: 'Players see just their own balance, payments and costs' }
    ];
    const accessPanel = admin ? `
      <section class="panel">
        <div class="panel-head"><h3>Players’ money</h3><p class="muted">What players see on the Money tab once you’ve linked their account. Guests never see any money.</p></div>
        <div class="theme-list" role="radiogroup" aria-label="Viewer access">
          ${access.map(a => `<button class="theme-opt access-opt ${s.viewerAccess === a.id ? 'on' : ''}" role="radio" aria-checked="${s.viewerAccess === a.id}" data-action="set-access" data-access="${a.id}">
            <span class="access-icon">${icon(a.id === 'all' ? '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' : '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 20)}</span>
            <span class="theme-text"><strong>${a.name}</strong><small>${a.note}</small></span>
            <span class="theme-check">${icon('<path d="M20 6 9 17l-5-5"/>', 16)}</span>
          </button>`).join('')}
        </div>
        <p class="muted access-hint">With “Only their own”, each player’s Money tab shows just their balance, payments and the costs that make up their share. The server only sends them their own payments.</p>
      </section>` : '';

    const tabRows = [
      { key: 'daysVisibility', label: 'Days', path: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
      { key: 'statsVisibility', label: 'Stats', path: '<path d="M18 20V10M12 20V4M6 20v-6"/>' }
    ];
    const cardRows = [
      { key: 'showNextMatch', label: 'Next match card', note: 'The countdown and “See details” on the Home screen', path: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
      { key: 'showFixtures', label: 'Fixtures calendar', note: 'Every fixture with its date, on the Home screen', path: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' }
    ];
    const cardsPanel = admin ? `
      <section class="panel">
        <div class="panel-head"><h3>Home cards</h3><p class="muted">Show or hide these for all players. When they’re hidden from players you still see them, marked “Hidden from players”.</p></div>
        ${cardRows.map(r => {
          const on = !!s[r.key];
          return `<div class="pref switch-row">
            <span class="sw-ico">${icon(r.path, 18)}</span>
            <span class="sw-text">${r.label}<small class="muted">${on ? 'Shown to players' : 'Hidden from players'}</small></span>
            <button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-action="set-summary-card" data-key="${r.key}" aria-label="Show ${r.label} to players"><span></span></button>
          </div>`;
        }).join('')}
        <div class="pref switch-row">
          <span class="sw-ico">${icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 18)}</span>
          <span class="sw-text">Fixtures calendar for me<small class="muted">${s.adminShowFixtures ? 'You see it on Home' : 'Hidden on your Home too'}</small></span>
          <button class="switch ${s.adminShowFixtures ? 'on' : ''}" role="switch" aria-checked="${s.adminShowFixtures}" data-action="set-admin-fixtures" aria-label="Show the fixtures calendar to me"><span></span></button>
        </div>
      </section>` : '';

    const statsPanel = admin ? `
      <section class="panel">
        <div class="panel-head"><h3>Tabs for players</h3><p class="muted">Choose which tabs view-only players can open. You always see all of them.</p></div>
${tabRows.map(r => {
          const on = s[r.key] === 'all';
          return `<div class="pref switch-row">
            <span class="sw-ico">${icon(r.path, 18)}</span>
            <span class="sw-text">${r.label}<small class="muted">${on ? 'Players can open it' : 'Only you can open it'}</small></span>
            <button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-action="set-tab-visibility" data-key="${r.key}" aria-label="Show ${r.label} to players"><span></span></button>
          </div>`;
        }).join('')}
      </section>` : '';

    const me = !realAdmin() ? myPlayer() : null;
    const pick = (input, label, prop, options) => `<label><span>${label}</span><select class="field select" data-input="${input}">
      ${options.map(([v, l]) => `<option value="${esc(v)}" ${me[prop] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    const photoPanel = !realAdmin() ? `
      <section class="panel photo-panel">
        <div class="panel-head"><p class="muted">Shown on your player profile for everyone in the team. Changes save as soon as you pick them.</p></div>
        <label class="me-who ${me ? '' : 'needed'}"><span>${me ? 'You are' : 'Which player are you?'}${me ? '' : ' <small class="muted">Choose your squad name to vote, predict, answer polls and add photos.</small>'}</span>
          <select class="field select" data-input="pick-me" aria-label="Choose your name">
            ${me ? '' : '<option value="">Choose your name…</option>'}
            ${state.players.map(p => `<option value="${esc(p.id)}" ${me && me.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select></label>
        ${me ? `<div class="photo-row">${avatar(me, 84)}<div class="photo-actions">
            <button class="btn btn-gold" data-action="photo-pick" data-id="${esc(me.id)}">${me.photoAt ? 'Change photo' : 'Upload photo'}</button>
            ${me.photoAt ? `<button class="btn btn-ghost" data-action="photo-remove" data-id="${esc(me.id)}">Remove</button>` : ''}</div></div>
          <div class="form-grid me-grid">
            ${pick('me-bat', 'Batting hand', 'battingHand', [['', 'Not set'], ['right', 'Right-hand'], ['left', 'Left-hand']])}
            ${pick('me-arm', 'Bowling arm', 'bowlingArm', [['', 'Not set'], ['right', 'Right-arm'], ['left', 'Left-arm']])}
            ${pick('me-style', 'Bowling type', 'bowlingStyle', BOWL_STYLES.map(s => [s, s || 'Not set']))}
          </div>
          <div class="settings-actions"><button class="btn btn-ghost" data-action="open-profile-form">Jersey name and number, and send to admin</button>
            ${shirtsOn() ? '<button class="btn btn-ghost" data-action="open-kit-form">Shirt size</button>' : ''}</div>`
          : ''}
      </section>` : '';

    const accountPanel = `
      <section class="panel account-card">
        <span class="account-avatar">${admin ? icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 22) : esc((session.name || '?').trim().charAt(0).toUpperCase())}</span>
        <span class="account-text"><strong>${admin ? 'Admin' : esc(session.name)}</strong><small>${admin ? 'Can change everything' : isManager() ? 'App manager · can set the playing XI' : 'View only · this page refreshes by itself'}</small></span>
        <button class="btn btn-ghost" data-action="logout">Log out</button>
      </section>`;

    // Each section lays its cards out on a 12-column grid: [html, span]. A cell can hold a stack of cards.
    const SI = {
      look: icon('<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.4c3 0 5.6-2.5 5.6-5.5C23 6 18 2 12 2z"/>', 18),
      team: icon('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>', 18),
      access: icon('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 18),
      manager: icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>', 18),
      notify: icon('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>', 18),
      data: icon('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>', 18),
      account: icon('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 18),
      profile: icon(PERSON_PATH, 18)
    };
    const meP = !realAdmin() ? myPlayer() : null;
    const heroName = realAdmin() ? 'Admin' : esc(session.name);
    const heroSub = realAdmin() ? 'Can change everything' : isManager() ? 'App manager · can set the playing XI' : isUser() ? esc(session.email || '') : 'View only · this page refreshes by itself';
    const hero = `<section class="set-hero">
      <span class="set-hero-av">${realAdmin() ? icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 28)
        : meP ? avatar(meP, 56) : esc((session.name || '?').trim().charAt(0).toUpperCase())}</span>
      <span class="set-hero-text"><strong>${heroName}</strong><small>${heroSub}</small></span>
      <span class="set-hero-chips">
        <span class="hero-chip"><b>${state.players.length}</b> player${state.players.length === 1 ? '' : 's'}</span>
        <span class="hero-chip"><b>${realMatchCount()}</b> match${realMatchCount() === 1 ? '' : 'es'}</span>
        <span class="hero-chip">${icon('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/>', 14)} ${esc(THEMES.find(x => x.id === currentTheme()).name)}</span>
      </span>
 <button class="btn btn-ghost" data-action="logout">Log out</button>
    </section>`;
    const cell = (html, span) => html ? `<div class="set-cell span-${span}">${html}</div>` : '';
    const stack = (...cards) => cards.filter(Boolean).join('');
    const notify = notifyPanels();
    const sections = [
      { id: 'look', icon: SI.look, title: 'Appearance', note: 'How the app looks on this device.', top: true,
        cells: cell(themePanel, 7) + cell(installPanel(), 5) },
      { id: 'team', icon: SI.team, title: 'Team & payments', note: admin ? 'Where players pay and how shares are worked out.' : 'Where to send your payments.',
        cells: admin ? cell(payPanel, 6) + cell(prefs, 6) : cell(payPanel, 12) },
      admin && { id: 'access', icon: SI.access, title: 'Who can see what', note: 'What players see once they’re signed in.',
        cells: cell(accessPanel, 6) + cell(statsPanel, 6) + cell(cardsPanel, 12) },
      { id: 'notify', icon: SI.notify, title: 'Notifications', note: realAdmin() ? 'Turn them on for this device, and message the team.' : 'Turn them on for this device.', top: true,
        cells: liveAdmin() ? cell(notify.device, 5) + cell(notify.compose, 7) : cell(notify.device, 12) },
      // Players and managers get no backups or admin preferences; past seasons appear once there are some.
      admin
        ? { id: 'data', icon: SI.data, title: 'Data', note: 'Backups, the season archive and resets.', top: true,
            cells: cell(seasonPanel(), 7) + cell(`<div class="set-stack">${stack(backupPanel, cleanupPanel)}</div>`, 5) + cell(dangerPanel, 12) }
        : (seasons || []).length > 0 && { id: 'data', icon: SI.data, title: 'Past seasons', note: 'Look back at earlier seasons, read-only.', top: true,
            cells: cell(seasonPanel(), 12) },
      admin
        ? { id: 'account', icon: SI.account, title: 'Security', note: 'Protect the admin sign-in.', top: true, cells: cell(tfaPanel(), 12) }
        : isUser()
          ? { id: 'account', icon: SI.account, title: 'Sign-in & security', note: 'How you sign in on this device. Your profile is on the Profile tab.', top: true, cells: cell(securityPanel(), 12) }
          : { id: 'account', icon: SI.profile, title: 'My profile', note: 'Your photo and cricket details.', top: true, cells: cell(photoPanel, 12) }
    ].filter(Boolean);
    // Players and managers see their own profile first.
    if (!admin) sections.unshift(...sections.splice(sections.findIndex(x => x.id === 'account'), 1));

    return `
      ${pageHead('Settings', admin ? 'Team, money, access and data — grouped by what they change.' : 'Your view of the Red Falcons ledger.')}
      ${hero}
      <div class="set-layout">
        <nav class="set-nav" aria-label="Settings sections">
          ${sections.map(x => `<button class="set-nav-btn" data-action="set-jump" data-id="${x.id}">${x.icon}<span>${x.title}</span></button>`).join('')}
        </nav>
        <div class="set-sections">
          ${sections.map(x => `<section class="set-section" id="set-${x.id}">
            <header class="set-head"><span class="set-ico">${x.icon}</span><div><h3>${x.title}</h3><p class="muted">${x.note}</p></div></header>
            <div class="set-cards ${x.top ? 'top' : ''}">${x.cells}</div>
          </section>`).join('')}
        </div>
      </div>`;
  }

  // ---------- Profile tab (signed-in players and guests) ----------
  let pwDraft = { current: '', next: '', again: '' };
  let pwOpen = false;                         // the Password & sign-in card on the Profile tab
  let dobDraft = null;                        // the date being typed, until saved
  let squadBdays = null;                      // GET /api/account/birthdays: squad players' birthdays in the next 30 days

  let gForm = null;                           // a guest's profile draft

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dobParts = iso => (iso || '').split('-').map(Number);
  const dobLong = iso => { const [y, m, d] = dobParts(iso); return iso ? `${d} ${MONTHS[m - 1]} ${y}` : ''; };
  const dayMonth = (d, m) => `${d} ${MONTHS[m - 1]}`;
  const todayLocal = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
  function ageOf(iso) {
    if (!iso) return null;
    const [y, m, d] = dobParts(iso), t = todayLocal();
    return t.getFullYear() - y - (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d) ? 1 : 0);
  }
  // Days until the next birthday (0 on the day); 29 February counts on the 28th in other years.
  function daysToBirthday(iso) {
    if (!iso) return null;
    const [, m, d] = dobParts(iso), t = todayLocal();
    const on = y => { const leap = new Date(y, 1, 29).getMonth() === 1; return new Date(y, m - 1, m === 2 && d === 29 && !leap ? 28 : d); };
    let next = on(t.getFullYear());
    if (next < t) next = on(t.getFullYear() + 1);
    return Math.round((next - t) / 86400000);
  }
  const inDaysText = n => n === 0 ? 'today 🎉' : n === 1 ? 'tomorrow' : `in ${n} days`;
  const firstName = name => (name || '').replace(/\s*\(.*\)/, '').trim().split(' ')[0];

  async function loadBirthdays() {
    if (isGuest() || (!isUser() && !isStaff())) return;
    try { squadBdays = await api('GET', '/api/account/birthdays'); } catch { return; }
    if (tab === 'summary' || tab === 'profile') render();
  }

  async function saveDob(dob, el) {
    if (dob == null) return;
    if (el) el.disabled = true;
    try {
      acctMe = { ...acctMe, ...(await api('PUT', '/api/account/dob', { dob })) };
      dobDraft = null;
      toast(dob ? 'Birthday saved.' : 'Birthday removed.');
      loadBirthdays();
      render();
    } catch (e) { toast(e.message || 'Could not save that.'); if (el) el.disabled = false; }
  }

  const CAKE_ICON = '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3M12 8v3M17 8v3"/><path d="M7 4h.01M12 4h.01M17 4h.01"/>';
  const LOCK_ICON = '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';
  const CHEVRON = '<path d="m6 9 6 6 6-6"/>';

  // The big card at the top of the Profile tab: cover, photo, name, badges and a strip of numbers.
  function profileHero({ ava, name, sub, badges, figs, jersey }) {
    return `<section class="pf-hero">
      <div class="pf-cover">${jersey ? `<span class="pf-num">${esc(jersey)}</span>` : ''}<span class="pf-stripes"></span></div>
      <div class="pf-hero-body">
        <div class="pf-ava">${ava}</div>
        <div class="pf-id"><h2>${esc(name)}</h2>${sub ? `<span class="pf-sub">${sub}</span>` : ''}${badges ? `<div class="prof-badges">${badges}</div>` : ''}</div>
      </div>
      ${figs.length ? `<div class="pf-strip">${figs.map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>` : ''}
    </section>`;
  }

  // Your date of birth: a countdown when it's set, the date box to set or change it.
  function birthdayPanel(squad) {
    const dob = (acctMe && acctMe.dob) || '';
    const val = dobDraft ?? dob;
    const n = daysToBirthday(dob), age = ageOf(dob);
    const max = (() => { const t = todayLocal(); t.setFullYear(t.getFullYear() - 5); return t.toISOString().slice(0, 10); })();
    const big = dob ? `<div class="bd-big ${n === 0 ? 'today' : ''}">
        <span class="bd-cake">${n === 0 ? '🎂' : icon(CAKE_ICON, 28)}</span>
        <div><strong>${n === 0 ? `Happy birthday, ${esc(firstName(session.name))}!` : dayMonth(dobParts(dob)[2], dobParts(dob)[1])}</strong>
          <small>${n === 0 ? `You’re ${age} today.` : `You turn ${age + 1} ${inDaysText(n)}.`}</small></div>
        ${n ? `<span class="bd-count"><b>${n}</b>day${n === 1 ? '' : 's'}</span>` : ''}</div>`
      : `<div class="bd-big empty"><span class="bd-cake">${icon(CAKE_ICON, 28)}</span><div><strong>When’s your birthday?</strong>
          <small>${squad ? 'Add it and the whole squad gets a reminder to wish you on the day.' : 'Add it to your profile if you like.'}</small></div></div>`;
    return `<section class="panel bd-panel">
      <div class="panel-head"><h3>Birthday</h3></div>
      ${big}
      <div class="bd-form"><label><span>Date of birth</span><input class="field" type="date" min="1925-01-01" max="${max}" value="${esc(val)}" data-input="dob" data-focus="dob"></label>
        <button class="btn ${dob ? 'btn-ghost' : 'btn-gold'}" data-action="dob-save" ${val === dob ? 'disabled' : ''}>${dob ? 'Update' : 'Save'}</button>
        ${dob ? '<button class="btn btn-ghost" data-action="dob-clear">Remove</button>' : ''}</div>
      <p class="muted bd-note">${squad ? 'Teammates see only the day and month, never the year. The admin sees the full date.' : 'Only the admin sees it.'}</p>
    </section>`;
  }

  // Squad birthdays coming up in the next 30 days.
  function squadBirthdaysPanel() {
    const list = squadBdays || [];
    return `<section class="panel bd-list-panel">
      <div class="panel-head"><h3>Squad birthdays</h3><p class="muted">The next 30 days.</p></div>
      ${list.length ? `<ul class="bd-list">${list.map(b => {
        const p = findPlayer(b.playerId);
        return `<li class="${b.inDays === 0 ? 'today' : ''}">${p ? avatar(p, 36) : ''}<span><strong>${esc(b.name)}</strong><small>${dayMonth(b.day, b.month)}</small></span>
          <span class="bd-when">${b.inDays === 0 ? '🎂 Today' : b.inDays === 1 ? 'Tomorrow' : `${b.inDays} days`}</span>
          ${b.inDays === 0 && b.playerId !== session.playerId ? `<button class="btn btn-whatsapp small" data-action="bday-wish" data-id="${esc(b.playerId)}">${WA_ICON} Wish</button>` : ''}</li>`;
      }).join('')}</ul>` : `<p class="muted bd-none">${squadBdays === null ? 'Loading…' : 'No squad birthdays in the next 30 days.'}</p>`}
    </section>`;
  }

  // Password and sign-in, folded away until opened.
  function passwordCard(guest) {
    const pw = (k, label, auto) => `<label><span>${label}</span><input class="field" type="password" maxlength="200" autocomplete="${auto}" value="${esc(pwDraft[k])}" data-input="pw-${k}" data-focus="pw-${k}"></label>`;
    return `<section class="panel pf-fold ${pwOpen ? 'open' : ''}">
      <button class="pf-fold-head" data-action="pf-fold" aria-expanded="${pwOpen}"><span class="pf-fold-ico">${icon(LOCK_ICON, 18)}</span>
        <span><strong>Password &amp; sign-in</strong><small class="muted">${esc(session.email || '')}</small></span><span class="pf-chev">${icon(CHEVRON, 18)}</span></button>
      ${pwOpen ? `<div class="pf-fold-body">
        <h3 class="sub">Change password</h3>
        <div class="form-grid pw-grid">${pw('current', 'Current password', 'current-password')}${pw('next', 'New password', 'new-password')}${pw('again', 'New password again', 'new-password')}</div>
        <div class="settings-actions"><button class="btn btn-primary" data-action="pw-save">Save new password</button></div>
        ${guest ? securityPanel(true) : `${securityPanel(true)}`}
      </div>` : ''}
    </section>`;
  }

  function guestProfile() {
    const prof = (acctMe && acctMe.profile) || {};
    if (!gForm) gForm = { name: session.name || '', role: prof.role || '', bat: prof.battingHand || '', arm: prof.bowlingArm || '', style: prof.bowlingStyle || '', about: prof.about || '' };
    const since = acctMe && acctMe.createdAt ? new Date(acctMe.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '—';
    const sel = (key, label, options) => `<label><span>${label}</span><select class="field select" data-input="gp-${key}">
      ${options.map(([v, l]) => `<option value="${esc(v)}" ${gForm[key] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    const dob = acctMe && acctMe.dob;
    const hero = profileHero({
      ava: `<span class="avatar ph" style="--s:104px">${icon(PERSON_ICON, 48)}</span>`, name: session.name || '',
      sub: esc([prof.role, session.email].filter(Boolean).join(' · ')), badges: '<span class="prof-badge">Guest</span>',
      figs: [['Member since', since], ['Birthday', dob ? dayMonth(dobParts(dob)[2], dobParts(dob)[1]) : '—'], ['Role', esc(prof.role || '—')]]
    });
    return `${pageHead('My profile', 'You’re signed in as a guest.')}
      ${hero}
      <div class="pf-grid">
        <div class="pf-col">
          <section class="panel">
            <div class="panel-head"><h3>About you</h3><p class="muted">Optional. Fill in as much as you like; the admin sees it with your account.</p></div>
            <div class="pf"><div class="form-grid">
              <label class="pf-wide"><span>Full name</span><input class="field" type="text" maxlength="60" value="${esc(gForm.name)}" data-input="gp-name" data-focus="gp-name" autocomplete="name"></label>
              ${sel('role', 'Playing role', [['', 'Not set'], ['Batsman', 'Batsman'], ['Bowler', 'Bowler'], ['All-rounder', 'All-rounder'], ['Wicket-keeper', 'Wicket-keeper']])}
              ${sel('bat', 'Batting hand', [['', 'Not set'], ['right', 'Right-hand'], ['left', 'Left-hand']])}
              ${sel('arm', 'Bowling arm', [['', 'Not set'], ['right', 'Right-arm'], ['left', 'Left-arm']])}
              ${sel('style', 'Bowling style', BOWL_STYLES.map(x => [x, x || 'Not set']))}
              <label class="pf-wide"><span>About you <small class="muted">(optional)</small></span><input class="field" type="text" maxlength="200" value="${esc(gForm.about)}" placeholder="e.g. Weekend cricketer, open to play" data-input="gp-about" data-focus="gp-about"></label>
            </div>
            <button class="btn btn-gold btn-block" data-action="guest-profile-save">${icon('<path d="M20 6 9 17l-5-5"/>', 18)} Save profile</button></div>
          </section>
        </div>
        <div class="pf-col">${birthdayPanel(false)}${passwordCard(true)}</div>
      </div>`;
  }

  function viewProfile() {
    const me = myPlayer();
    if (isGuest()) return guestProfile();
    if (!me) return `${pageHead('My profile', '')}<section class="panel"><p class="muted">Your account isn’t linked to a squad player yet.</p></section>`;
    if (!pForm || pForm.id !== me.id) pForm = formFor(me);
    if (squadBdays === null) loadBirthdays();
    const played = C.matches(state).filter(m => me.att[m.id] && m.finished).length;
    const trained = (state.trainings || []).filter(t => me.att[t.id]).length;
    const t = C.leagueStats(state, statsMatchVisible).find(x => x.player.id === me.id);
    const moms = engage ? engage.mom.filter(r => r.winners.includes(me.id)).length : 0;
    const dob = acctMe && acctMe.dob;
    const badges = [isCaptain(me) && 'Captain', me.viceCaptain && 'Vice-captain', isKeeper(me) && 'Wicket-keeper', moms && `⭐ Man of the match${moms > 1 ? ` ×${moms}` : ''}`,
      dob && daysToBirthday(dob) === 0 && '🎂 Birthday today'].filter(Boolean).map(b => `<span class="prof-badge">${b}</span>`).join('');
    const hero = profileHero({
      ava: `<button class="avatar-btn" data-action="photo-pick" data-id="${esc(me.id)}" title="Change photo" aria-label="Change photo">${avatar(me, 104)}<span class="cam">${CAMERA_ICON}</span></button>`,
      name: me.name, jersey: me.jersey ? `#${me.jersey}` : '',
      sub: [me.jerseyName && `<b>${esc(me.jerseyName)}</b>`, esc(me.role || ''), battingText(me) !== '—' && battingText(me), bowlingText(me) !== '—' && bowlingText(me)].filter(Boolean).join(' · '),
      badges,
      figs: [['Matches', played], ['Runs', t ? t.runs : 0], ['Wickets', t ? t.wickets : 0], ['Catches', t ? t.catches : 0], ['Trainings', trained]]
    });
    const stats = profileStats(me, played);
    return `${pageHead('My profile', 'How you appear in the Red Falcons squad.')}
      ${hero}
      <div class="pf-grid">
        <div class="pf-col">
          <section class="panel"><div class="panel-head"><h3>My season</h3></div>
            ${stats || '<p class="muted">Your batting, bowling and fielding numbers show here once a match you played has stats.</p>'}</section>
          <section class="panel">
            <div class="panel-head"><h3>Cricket profile</h3><p class="muted">Your teammates see this on your player card, and it updates the squad list.</p></div>
            <div class="pf">${profileFields(me, false)}</div>
            ${shirtsOn() ? '<div class="settings-actions"><button class="btn btn-ghost" data-action="open-kit-form">Shirt size</button></div>' : ''}
          </section>
        </div>
        <div class="pf-col">${birthdayPanel(true)}${squadBirthdaysPanel()}${passwordCard(false)}</div>
      </div>`;
  }

  // Settings → Sign-in & security, for players: biometrics on this device, password, signing out.
  function securityPanel(onProfile = false) {
    const mine = readStore(PASSKEY_KEY);
    const on = !!(mine && acctMe && (acctMe.passkeys || []).some(p => p.id === mine.id));
    const others = acctMe ? (acctMe.passkeys || []).filter(p => !mine || p.id !== mine.id) : [];
    const row = (title, note, control) => `<div class="sec-row"><div><strong>${title}</strong><small class="muted">${note}</small></div>${control}</div>`;
    return `<section class="panel sec-panel">
      ${row('Face ID / fingerprint sign-in', bioAvailable === false ? 'This device or browser can’t do biometric sign-in.'
        : on ? 'On for this device: sign in with one touch, no password.' : 'Sign in on this device without typing your password.',
        bioAvailable === false ? '' : `<button class="switch ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-action="bio-toggle" aria-label="Face ID or fingerprint sign-in"><span></span></button>`)}
      ${others.length ? `<ul class="sec-devices">${others.map(p => `<li><span>${icon(FINGER_ICON, 16)} ${esc(p.label)}<small class="muted">added ${ago(p.createdAt)}${p.lastUsedAt ? ` · used ${ago(p.lastUsedAt)}` : ''}</small></span>
          <button class="btn btn-ghost small" data-action="passkey-remove" data-id="${esc(p.id)}">Remove</button></li>`).join('')}</ul>` : ''}
      ${onProfile ? '' : row('Password', 'Change it on your Profile tab.', '<button class="btn btn-ghost small" data-action="tab" data-tab="profile">Change password</button>')}
      ${row(esc(session.email || ''), session.remember ? 'Remembered on this device.' : 'Signed in until you close the browser.', '<button class="btn btn-ghost small" data-action="logout">Log out</button>')}
    </section>`;
  }

  // ---------- Accounts (admin): who has signed up, their sign-in record, resets ----------
  let accountList = null;                     // GET /api/account/users
  let resetRequests = [];                     // open "forgot password" requests
  let linkRequests = [];                      // new accounts not linked to a squad player yet
  const linkPick = {};                        // account id -> the squad player chosen for it in Requests
  let accOpen = null;                         // the account whose sign-in history is open
  const accExpanded = new Set();              // Accounts: the cards opened up
  let accFilter = 'all';                      // Accounts: all | players | guests | tolink

  async function loadAccounts() {
    if (!realAdmin()) return;
    try { accountList = await api('GET', '/api/account/users'); } catch { accountList = accountList || []; }
    if (tab === 'accounts') render();
  }

  const METHOD = { password: 'Password', biometric: 'Face ID / fingerprint', signup: 'Signed up' };
  const when = iso => iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

  const accFlags = a => [a.resetRequested && '<span class="acc-flag warn">Forgot password</span>', a.mustChange && '<span class="acc-flag">Setting a new password</span>',
    a.passkeys > 0 && `<span class="acc-flag ok">${icon(FINGER_ICON, 12)} Biometrics on ${a.passkeys} device${a.passkeys === 1 ? '' : 's'}</span>`,
    !a.playerId && (a.dismissed ? '<span class="acc-flag">Not in the squad</span>' : '<span class="acc-flag warn">Waiting for you to link</span>')].filter(Boolean).join('');

  // Everything about one account, for the admin: who they are, their sign-in record and their cricket details.
  function sheetAccount() {
    const a = (accountList || []).find(x => x.id === sheet.id);
    if (!a) return '';
    const p = a.playerId ? findPlayer(a.playerId) : null;
    const prof = a.profile || {};
    const kv = rows => `<dl class="kv acc-kv">${rows.filter(r => r && r[1] !== '' && r[1] != null).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const n = a.dob ? daysToBirthday(a.dob) : null;
    const hand = h => h ? `${h === 'left' ? 'Left' : 'Right'}` : '';
    const cricket = p
      ? [['Squad name', esc(p.name)], ['Role', esc(p.role || '—')], ['Batting', battingText(p)], ['Bowling', bowlingText(p)],
         ['Jersey', [p.jerseyName && esc(p.jerseyName), p.jersey && `#${esc(p.jersey)}`].filter(Boolean).join(' ') || '—'], ['Phone', p.phone ? esc(p.phone) : '—']]
      : [['Playing role', esc(prof.role || '—')], ['Batting', prof.battingHand ? `${hand(prof.battingHand)}-hand bat` : '—'],
         ['Bowling', [prof.bowlingArm && `${hand(prof.bowlingArm)}-arm`, prof.bowlingStyle && esc(prof.bowlingStyle.toLowerCase())].filter(Boolean).join(' ') || '—'],
         ['About', prof.about ? `“${esc(prof.about)}”` : '—']];
    return `<header class="sheet-head">
        <div><span class="day-kind">Account</span></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body acc-sheet">
        <div class="acc-sheet-head">${p ? avatar(p, 72) : `<span class="avatar ph" style="--s:72px">${icon(PERSON_ICON, 34)}</span>`}
          <div><h2>${esc(a.name)}</h2><small class="muted">${esc(a.email)}</small>
            <div class="acc-flags"><span class="acc-cat ${a.playerId ? 'player' : 'guest'}">${a.playerId ? 'Player' : 'Guest'}</span>${a.role ? `<span class="acc-cat staff">${a.role === 'admin' ? 'Admin' : 'Manager'}</span>` : ''}${accFlags(a)}</div></div></div>
        <h3 class="sub">Personal</h3>
        ${kv([['Date of birth', a.dob ? dobLong(a.dob) : '<span class="muted">Not added</span>'], a.dob && ['Age', `${ageOf(a.dob)}`],
          a.dob && ['Next birthday', n === 0 ? '🎂 Today' : `${dayMonth(dobParts(a.dob)[2], dobParts(a.dob)[1])} · ${inDaysText(n)}`],
          a.dob && ['Birthday wish', a.playerId ? 'The squad is reminded on the day' : 'None (guests aren’t announced)']].filter(Boolean))}
        <h3 class="sub">${p ? 'Cricket (from the squad)' : 'Cricket (their profile)'}</h3>
        ${kv(cricket)}
        <h3 class="sub">Account</h3>
        ${kv([['Joined', `${when(a.createdAt)} <small class="muted">(${ago(a.createdAt)})</small>`],
          ['Last sign-in', a.lastLoginAt ? `${when(a.lastLoginAt)} <small class="muted">(${ago(a.lastLoginAt)}${a.lastLoginMethod ? ` · ${esc(METHOD[a.lastLoginMethod] || a.lastLoginMethod)}` : ''})</small>` : 'Never'],
          ['Sign-ins', `${a.loginCount}`], ['Wrong passwords', a.failedSinceLogin ? `<span class="neg">${a.failedSinceLogin} since the last sign-in</span>` : 'None'],
          ['Biometrics', a.passkeys ? `On ${a.passkeys} device${a.passkeys === 1 ? '' : 's'}` : 'Off'],
          ['Squad player', p ? esc(p.name) : a.dismissed ? 'Not in the squad' : 'Not linked yet'],
          ['Rights', a.role === 'admin' ? 'Admin' : a.role === 'manager' ? 'Manager' : a.playerId ? 'Player' : 'None (guest)']])}
        <h3 class="sub">Sign-in record</h3>
        <ol class="acc-history">${(a.recent || []).length ? a.recent.map(e => `<li class="${e.ok ? '' : 'bad'}"><span>${when(e.at)}</span><span>${esc(METHOD[e.method] || e.method)}${e.ok ? '' : ' · failed'}</span><span class="muted">${esc(e.label)}</span></li>`).join('') : '<li class="muted">No sign-ins yet.</li>'}</ol>
        <div class="acc-btns acc-sheet-btns">
          ${p ? `<button class="btn btn-ghost small" data-action="open-profile" data-id="${esc(p.id)}">Player card</button>` : ''}
          <button class="btn btn-ghost small" data-action="acc-reset" data-id="${esc(a.id)}">Reset password</button>
          <button class="btn btn-danger small" data-action="acc-remove" data-id="${esc(a.id)}">Remove</button>
        </div>
      </div>`;
  }

  function viewAccounts() {
    const list = accountList || [];
    const linked = list.filter(a => a.playerId).length;
    const head = pageHead('Accounts', 'Players who have signed up, when they last signed in, password resets, and who has manager or admin rights.');
    if (accountList === null) return `${head}<section class="panel"><p class="muted">Loading…</p></section>`;
    const linkFirst = list.some(a => !a.playerId && !a.dismissed) ? `<p class="muted acc-hint">New accounts are linked from the Requests tab, or with the Squad player box on each card.</p>` : '';
    const taken = new Set(list.map(a => a.playerId).filter(Boolean));
    const requests = resetRequests.length ? `<section class="panel acc-requests">
        <div class="panel-head"><h3>Password reset requests <span class="muted">${resetRequests.length}</span></h3></div>
        ${resetRequests.map(r => `<div class="acc-req"><span><strong>${esc(r.name || r.email)}</strong><small class="muted">${esc(r.email || '')} · ${ago(r.createdAt)}${r.note ? ` · “${esc(r.note)}”` : ''}</small></span>
          <span class="acc-btns"><button class="btn btn-gold small" data-action="acc-reset" data-id="${esc(r.userId)}">Reset password</button>
          <button class="btn btn-ghost small" data-action="reset-decline" data-id="${esc(r.id)}">Decline</button></span></div>`).join('')}
      </section>` : '';
    const card = a => {
      const open = accExpanded.has(a.id);
      const p = a.playerId ? findPlayer(a.playerId) : null;
      const opts = `<option value="">Not linked</option>${state.players.map(x => `<option value="${esc(x.id)}" ${a.playerId === x.id ? 'selected' : ''} ${taken.has(x.id) && a.playerId !== x.id ? 'disabled' : ''}>${esc(x.name)}${taken.has(x.id) && a.playerId !== x.id ? ' (has an account)' : ''}</option>`).join('')}`;
      const flags = accFlags(a);
      const warn = a.resetRequested || (!a.playerId && !a.dismissed);
      const bd = a.dob ? daysToBirthday(a.dob) : null;
      return `<article class="acc-card ${a.playerId ? '' : 'unlinked'} ${open ? 'open' : ''}">
        <div class="acc-row">
          <button class="acc-row-main" data-action="acc-toggle" data-id="${esc(a.id)}" aria-expanded="${open}">
            <span class="acc-who">${p ? avatar(p, 42) : `<span class="avatar ph" style="--s:42px">${icon(PERSON_ICON, 20)}</span>`}
              <span><strong>${esc(a.name)} <span class="acc-cat ${a.playerId ? 'player' : 'guest'}">${a.playerId ? 'Player' : 'Guest'}</span>${a.role ? ` <span class="acc-cat staff">${a.role === 'admin' ? 'Admin' : 'Manager'}</span>` : ''}${warn ? ' <span class="acc-dot" aria-label="Needs you"></span>' : ''}</strong>
                <small class="muted">${a.lastLoginAt ? `Signed in ${ago(a.lastLoginAt)}` : 'Never signed in'}${bd === 0 ? ' · 🎂 birthday today' : ''}</small></span></span>
            <span class="pf-chev">${icon(CHEVRON, 18)}</span>
          </button>
          <button class="btn btn-ghost small acc-detail-btn" data-action="acc-details" data-id="${esc(a.id)}">Details</button>
        </div>
        ${open ? `<div class="acc-body">
          <small class="muted acc-mail">${esc(a.email)}</small>
          ${flags ? `<div class="acc-flags">${flags}</div>` : ''}
          <div class="acc-top">
            <label class="acc-link"><span>Squad player</span><select class="field select" data-input="acc-link" data-id="${esc(a.id)}" aria-label="Squad player for ${esc(a.name)}">${opts}</select></label>
            <label class="acc-link"><span>Rights</span><select class="field select" data-input="acc-role" data-id="${esc(a.id)}" aria-label="Rights for ${esc(a.name)}">
              <option value="" ${!a.role ? 'selected' : ''}>Player</option><option value="manager" ${a.role === 'manager' ? 'selected' : ''}>Manager</option><option value="admin" ${a.role === 'admin' ? 'selected' : ''}>Admin</option></select></label>
          </div>
          <div class="acc-figs">
            <div><span>Last sign-in</span><strong>${a.lastLoginAt ? ago(a.lastLoginAt) : '—'}</strong><small class="muted">${esc(METHOD[a.lastLoginMethod] || '')}</small></div>
            <div><span>Sign-ins</span><strong>${a.loginCount}</strong>${a.failedSinceLogin ? `<small class="neg">${a.failedSinceLogin} wrong password${a.failedSinceLogin === 1 ? '' : 's'} since</small>` : '<small class="muted">&nbsp;</small>'}</div>
            <div><span>Birthday</span><strong>${a.dob ? dayMonth(dobParts(a.dob)[2], dobParts(a.dob)[1]) : '—'}</strong><small class="muted">${a.dob ? `${ageOf(a.dob)} years` : 'Not added'}</small></div>
          </div>
          <div class="acc-btns">
            <button class="btn btn-primary small" data-action="acc-details" data-id="${esc(a.id)}">All details</button>
            <button class="btn btn-ghost small" data-action="acc-reset" data-id="${esc(a.id)}">Reset password</button>
            <button class="btn btn-danger small" data-action="acc-remove" data-id="${esc(a.id)}">Remove</button>
          </div>
        </div>` : ''}
      </article>`;
    };
    const cats = { all: list, players: list.filter(a => a.playerId), guests: list.filter(a => !a.playerId), tolink: list.filter(a => !a.playerId && !a.dismissed) };
    const shownList = cats[accFilter] || list;
    const filters = `<div class="seg acc-filter">${[['all', 'All'], ['players', 'Players'], ['guests', 'Guests'], ['tolink', 'To link']].map(([id, label]) =>
      `<button class="seg-btn ${accFilter === id ? 'on' : ''}" data-action="acc-filter" data-id="${id}">${label} <span class="muted">${cats[id].length}</span></button>`).join('')}</div>`;
    return `${head}${filters}
      <div class="acc-chips"><span class="hero-chip"><b>${list.length}</b> account${list.length === 1 ? '' : 's'}</span>
        <span class="hero-chip"><b>${linked}</b> linked to the squad</span><span class="hero-chip"><b>${list.length - linked}</b> not linked</span>
        <span class="hero-chip"><b>${state.players.filter(p => !taken.has(p.id)).length}</b> squad players without an account</span></div>
      ${requests}${linkFirst}
      ${shownList.length ? `<div class="acc-list">${shownList.map(card).join('')}</div>` : list.length ? '<section class="panel"><p class="muted">No accounts in this group.</p></section>' : '<section class="panel"><p class="muted">Nobody has signed up yet. Players create an account on the start screen with their email and full name.</p></section>'}`;
  }

  // The admin gives an account manager or admin rights, or takes them away. They apply the next time the person signs in.
  async function setAccountRole(id, role) {
    const a = (accountList || []).find(x => x.id === id);
    const name = a ? a.name : 'this account';
    if (role === 'admin') {
      const ok = await confirmDialog(`Make ${name} an admin?`, 'An admin can change everything, including who else has rights.', 'Make admin', true);
      if (!ok) { render(); return; }
    }
    try {
      await api('PUT', `/api/account/users/${encodeURIComponent(id)}/role`, { role });
      toast(role ? `${name} is now ${role === 'admin' ? 'an admin' : 'a manager'}. They get it the next time they sign in.` : `${name} is a player again.`);
    } catch (e) { toast(e.message || 'Could not change that.'); }
    loadAccounts();
  }

  async function linkAccount(id, playerId) {
    try {
      const r = await api('PUT', `/api/account/users/${encodeURIComponent(id)}/player`, { playerId });
      toast(playerId ? `Linked to ${r.playerName}.` : 'Unlinked: they’ll see the coming soon screen.');
    } catch (e) { toast(e.message || 'Could not change that.'); }
    loadAccounts();
  }

  // The signed-in player's account again (after turning biometrics on or off, say).
  async function refreshMe() {
    if (!isUser()) return;
    try { acctMe = await api('GET', '/api/account/me'); } catch { return; }
    await checkBio();
    if (tab === 'settings' || tab === 'profile') render();
  }

  // The temporary password after a reset, once, for the admin to pass on (WhatsApp if we have their number).
  function showTempPassword(a, temp) {
    const p = a.playerId ? findPlayer(a.playerId) : null;
    const msg = `Hi ${(a.name || '').split(' ')[0]}, your Red Falcons app password has been reset.\nSign in with your email (${a.email}) and this temporary password:\n\n${temp}\n\nYou’ll be asked to choose a new password straight away.`;
    const root = $('#dialog-root');
    root.innerHTML = `<div class="dialog-backdrop"></div>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
        <h3 id="dlg-title">Password reset for ${esc(a.name)}</h3>
        <p>Give them this temporary password. It works once; they choose a new one when they sign in. Biometric sign-in was turned off.</p>
        <p class="temp-pw">${esc(temp)}</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" data-dlg="copy">${COPY_ICON} Copy message</button>
          ${p && p.phone ? `<button class="btn btn-whatsapp" data-dlg="wa">${WA_ICON} Send on WhatsApp</button>` : ''}
          <button class="btn btn-primary" data-dlg="close">Done</button></div></div>`;
    const done = () => { root.innerHTML = ''; };
    root.querySelector('[data-dlg="copy"]').addEventListener('click', () => copyText(msg));
    const wa = root.querySelector('[data-dlg="wa"]');
    if (wa) wa.addEventListener('click', () => openWhatsApp(msg, p.phone));
    root.querySelector('[data-dlg="close"]').addEventListener('click', done);
    root.querySelector('.dialog-backdrop').addEventListener('click', done);
  }

  // ---------- sheets ----------
  function renderSheet() {
    let body = '';
    if (sheet.type === 'day') body = sheetDay();
    if (sheet.type === 'player') body = sheetPlayer();
    if (sheet.type === 'contrib') body = sheetContrib();
    if (sheet.type === 'profile') body = sheetProfile();
    if (sheet.type === 'inbox') body = sheetInbox();
    if (sheet.type === 'scorecard') body = sheetMatchInfo();
    if (sheet.type === 'feed') body = sheetFeed();
    if (sheet.type === 'photo') body = sheetPhoto();
    if (sheet.type === 'profile-form') body = sheetProfileForm();
    if (sheet.type === 'kit-form') body = sheetKitForm();
    if (sheet.type === 'predictions') body = sheetPredictions();
    if (sheet.type === 'hpl-team') body = sheetHplTeam();
    if (sheet.type === 'hpl-match') body = sheetHplMatch();
    if (sheet.type === 'account') body = sheetAccount();
    if (sheet.type === 'seasons') body = sheetSeasons();
    if (sheet.type === 'new-season') body = sheetNewSeason();
    if (!body) { sheet = null; return ''; }
    return `<div class="sheet-backdrop" data-action="close-sheet"></div>
      <div class="sheet cb" role="dialog" aria-modal="true">${body}</div>`;
  }

  const isTwelfth = (p, d) => d.type === 'match' && state.twelfth[d.id] === p.id;

  // plain: always Played / Not played (the match sheet shows the 12th man with its own button).
  function toggleButton(p, d, stats, plain = false) {
    const on = !!p.att[d.id];
    const isMatch = d.type === 'match';
    if (!on && !plain && isTwelfth(p, d)) {
      return `<button class="tog match twelfth ${!canPickXi(d) ? 'ro' : ''}" data-action="toggle-att" data-player="${esc(p.id)}" data-day="${esc(d.id)}"
        ${!canPickXi(d) && !isAdmin() ? 'disabled' : ''} title="12th man — not charged for ${d.label}">12th man</button>`;
    }
    const max = state.settings.maxPerMatch;
    const full = isMatch && !on && stats[d.id].n >= max;
    const editable = isMatch ? canPickXi(d) : isAdmin();
    const disabled = !editable || full;
    const label = isMatch ? (on ? 'Played' : 'Not played') : (on ? 'Arrived' : 'Not arrived');
    return `<button class="tog ${d.type} ${on ? 'on' : ''} ${!editable ? 'ro' : ''}" data-action="toggle-att" data-player="${esc(p.id)}" data-day="${esc(d.id)}"
      ${disabled ? 'disabled' : ''} ${full ? `title="${max} players already played ${d.label}"` : ''} aria-pressed="${on}">${label}</button>`;
  }

  const QUICK_ITEMS = ['Ground fee', 'Balls', 'Water', 'Breakfast', 'Lunch', 'Other'];
  let expPicker = null;                      // the expense whose "shared by" player list is open (admin)

  // Who shares an expense, in words: "Everyone who played" or "6 players".
  function sharedText(e) {
    const only = C.sharedOf(state, e);
    return only ? `${only.length} player${only.length === 1 ? '' : 's'}` : 'Everyone who played';
  }

  // Admin: narrow an expense to the players who had it (a breakfast only some were at); the rest don't pay for it.
  function expShare(d, e) {
    const only = C.sharedOf(state, e);
    const open = expPicker === e.id;
    const each = only && C.num(e.amount) > 0 ? ` · ${fmt(C.round2(C.num(e.amount) / only.length))} each` : '';
    const btn = `<button class="exp-share-btn ${only ? 'on' : ''}" data-action="exp-share-open" data-id="${esc(e.id)}" aria-expanded="${open}">
        ${icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 15)}
        Shared by: <strong>${sharedText(e)}</strong>${each}</button>`;
    if (!open) return `<div class="exp-share">${btn}</div>`;
    const chosen = new Set(only || []);
    const xi = state.players.filter(p => C.pays(state, p, d.id));
    const people = state.players.filter(C.inTournament).concat(state.players.filter(p => !C.inTournament(p) && chosen.has(p.id)));
    return `<div class="exp-share open">${btn}
      <div class="exp-pick">
        <p class="muted">Tap the players who had this. Only they split it${d.type === 'match' ? ', whether or not they played' : ''}; leave everyone off to share it with all who ${d.type === 'match' ? 'played' : 'came'}.</p>
        <div class="exp-pick-quick">
          <button class="chip ${!only ? 'on' : ''}" data-action="exp-share-set" data-day="${esc(d.id)}" data-id="${esc(e.id)}" data-who="everyone">Everyone who ${d.type === 'match' ? 'played' : 'came'}</button>
          ${xi.length ? `<button class="chip" data-action="exp-share-set" data-day="${esc(d.id)}" data-id="${esc(e.id)}" data-who="xi">Start from the ${d.type === 'match' ? 'XI' : 'attendees'} (${xi.length})</button>` : ''}
        </div>
        <div class="exp-pick-people">${people.map(p => `<button class="exp-person ${chosen.has(p.id) ? 'on' : ''}" data-action="exp-share-toggle" data-day="${esc(d.id)}" data-id="${esc(e.id)}" data-player="${esc(p.id)}" aria-pressed="${chosen.has(p.id)}">
          ${chosen.has(p.id) ? icon('<path d="M20 6 9 17l-5-5"/>', 14) : ''}${esc(p.name || 'Unnamed')}${C.pays(state, p, d.id) ? '<i title="Played">•</i>' : ''}</button>`).join('')}</div>
        <button class="btn btn-ghost small" data-action="exp-share-open" data-id="${esc(e.id)}">Done</button>
      </div>
    </div>`;
  }

  function expenseRows(d) {
    const list = C.dayExpenses(state, d.id);
    if (!isAdmin()) {
      if (!list.length) return '<p class="muted">No expenses recorded.</p>';
      return `<ul class="exp-list">${list.map(e => {
        const only = C.sharedOf(state, e);
        return `<li><span><strong>${esc(e.item) || 'Item'}</strong><small>Paid by ${esc(playerName(e.paidBy))}</small>
          ${only ? `<small class="exp-for">Only for ${only.map(id => esc(playerName(id))).join(', ')} · ${fmt(C.round2(C.num(e.amount) / only.length))} each</small>` : ''}</span>
        <span class="amt">${fmt(C.num(e.amount))}</span></li>`;
      }).join('')}</ul>`;
    }
    const payers = state.players.map(p => ({ id: p.id, name: p.name || 'Unnamed' }));
    const rows = list.map(e => `
      <div class="exp-row">
        <input class="field" type="text" placeholder="Item (e.g. Water)" value="${esc(e.item)}" maxlength="80"
          data-input="exp-item" data-day="${esc(d.id)}" data-id="${esc(e.id)}" data-focus="exi-${esc(e.id)}" aria-label="Item">
        <span class="money-input"><em>${esc(cur().trim())}</em><input type="text" inputmode="decimal" placeholder="0" value="${esc(e.amount)}"
          data-input="exp-amount" data-day="${esc(d.id)}" data-id="${esc(e.id)}" data-focus="exa-${esc(e.id)}" aria-label="Amount"></span>
        <select class="field select" data-input="exp-paidby" data-day="${esc(d.id)}" data-id="${esc(e.id)}" aria-label="Paid by">
          <option value="">Team fund</option>
          ${payers.map(p => `<option value="${esc(p.id)}" ${p.id === e.paidBy ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
        <button class="icon-btn danger" data-action="remove-expense" data-day="${esc(d.id)}" data-id="${esc(e.id)}" aria-label="Remove ${esc(e.item || 'item')}">${X_ICON}</button>
        ${expShare(d, e)}
      </div>`).join('');
    return `${rows ? `<div class="exp-rows"><div class="exp-head"><span>Item</span><span>Amount</span><span>Paid by</span></div>${rows}</div>` : ''}
      <div class="quick-add"><span class="muted">Add:</span>
        ${QUICK_ITEMS.map(item => `<button class="chip" data-action="add-expense" data-day="${esc(d.id)}" data-item="${item === 'Other' ? '' : esc(item)}">+ ${item}</button>`).join('')}
      </div>`;
  }

  function battingSection(d) {
    const order = batOrderOf(d.id);
    const tw = state.twelfth[d.id];
    const edit = canPickXi(d);
    const UP = icon('<path d="m18 15-6-6-6 6"/>', 18);
    const DOWN = icon('<path d="m6 9 6 6 6-6"/>', 18);
    const GRIP = icon('<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>', 18);
    return `<section class="bat">
      <h3 class="sub first">Batting order${tw ? ' · playing 12' : ''} <span class="nf-note">(not finalized)</span>
        ${edit && state.battingOrder[d.id] ? `<button class="chip small-chip" data-action="bat-reset" data-day="${esc(d.id)}">Reset</button>` : ''}</h3>
      ${edit ? '<p class="muted bat-hint">Drag a player by the handle to any position, or use the arrows.</p>' : ''}
      <ol class="bat-list" data-day="${esc(d.id)}">
        ${order.map((p, i) => `<li class="${i < 2 ? 'opener' : ''} ${p.id === tw ? 'twelfth' : ''}" data-id="${esc(p.id)}">
          ${edit ? `<span class="bat-grip" title="Drag to reorder" aria-hidden="true">${GRIP}</span>` : ''}
          <span class="bat-pos">${i + 1}</span>
          <span class="pname"><strong>${esc(p.name)}</strong><small>${[i < 2 ? 'Opener' : '', p.id === tw ? '12th man' : '', i < 2 || p.id === tw ? '' : esc(p.role) || '—'].filter(Boolean).join(' · ')}</small></span>
          ${edit ? `<span class="bat-moves">
            <button class="icon-btn" data-action="bat-move" data-day="${esc(d.id)}" data-id="${esc(p.id)}" data-dir="up" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(p.name)} up">${UP}</button>
            <button class="icon-btn" data-action="bat-move" data-day="${esc(d.id)}" data-id="${esc(p.id)}" data-dir="down" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(p.name)} down">${DOWN}</button>
          </span>` : ''}
        </li>`).join('')}
      </ol>
    </section>`;
  }

  // Drag a batter by the handle to any position (mouse or touch). Nothing re-renders until the drop.
  function startBatDrag(e) {
    const grip = e.target.closest('.bat-grip');
    if (!grip || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const li = grip.closest('li'), ol = li.parentElement, day = ol.dataset.day;
    if (!canPickXi(findMatch(day))) return;
    e.preventDefault();
    const items = [...ol.children];
    const from = items.indexOf(li);
    const rects = items.map(x => x.getBoundingClientRect());
    const step = rects[from].height + 6;
    const startY = e.clientY;
    let to = from;
    grip.setPointerCapture(e.pointerId);
    li.classList.add('dragging');
    items.forEach(x => { if (x !== li) x.classList.add('shifting'); });
    const move = ev => {
      const dy = ev.clientY - startY;
      li.style.transform = `translateY(${dy}px)`;
      const centre = rects[from].top + rects[from].height / 2 + dy;
      to = items.filter((x, i) => i !== from && rects[i].top + rects[i].height / 2 < centre).length;
      items.forEach((x, i) => {
        if (i === from) return;
        const shift = from < to && i > from && i <= to ? -step : from > to && i >= to && i < from ? step : 0;
        x.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    const end = ev => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', end);
      grip.removeEventListener('pointercancel', end);
      items.forEach(x => { x.style.transform = ''; x.classList.remove('dragging', 'shifting'); });
      if (ev.type === 'pointercancel' || to === from) return;
      const ids = batOrderOf(day).map(p => p.id);
      ids.splice(to, 0, ids.splice(from, 1)[0]);
      state.battingOrder[day] = ids;
      touchXi(day);
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }

  // Admin only: what a match cost the team in all, its part of the league fee plus every expense.
  function matchCost(d, s, tour) {
    const league = tour && tour.fee > 0 ? tour.perMatch : 0;
    return { league, expenses: s.amount, total: C.round2(league + s.amount) };
  }

  function matchCostBox(d, s) {
    if (!isAdmin() || d.type !== 'match' || d.test) return '';
    const c = matchCost(d, s, C.tournamentStats(state));
    if (!(c.total > 0)) return '';
    const extra = C.round2(s.amount - s.common);
    return `<div class="match-cost">
      <span class="mc-label">${icon('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>', 18)}<span><strong>Total match cost</strong><small>Only you can see this</small></span></span>
      <span class="mc-parts">${c.league > 0 ? `<span>League ${fmt(c.league)}</span>` : ''}${s.common > 0 ? `<span>Shared expenses ${fmt(s.common)}</span>` : ''}${extra > 0 ? `<span>Chosen-player extras ${fmt(extra)}</span>` : ''}</span>
      <strong class="mc-total">${fmt(c.total)}</strong>
    </div>`;
  }

  function leagueLine(d, s) {
    const tour = C.tournamentStats(state);
    if (!(tour.fee > 0)) return '';
    const split = s.payers ? `${fmt(tour.perMatch)} ÷ ${s.payers} = ${fmt(C.round2(tour.perMatch / s.payers))} each` : fmt(tour.perMatch);
    const when = d.finished ? '' : s.n ? ' · charged to the XI when you finish the match' : ' · split across everyone until the match is finished';
    return `<p class="league-line">League fee for ${d.label}: <strong>${split}</strong>${when}</p>`;
  }

  // Finish a match to charge its XI (league share and expenses); until then nothing in it touches balances.
  function finishBox(d, s) {
    const admin = isAdmin();
    if (d.finished) {
      return `<div class="finish-box done">
        <span>${icon('<path d="M20 6 9 17l-5-5"/>', 18)}<span><strong>Finished · charged</strong><small>${s.amount > 0 ? 'The XI’s league share and the expenses are' : 'The XI’s league share is'} in everyone’s balances.</small></span></span>
        ${admin ? `<button class="btn btn-ghost small" data-action="reopen-match" data-id="${esc(d.id)}">Reopen</button>` : ''}
      </div>${admin && d.type === 'match' ? `<div class="result-row"><span>Result</span>${RESULTS.map(([v, l]) => `<button class="tog ${d.result === v ? 'on' : ''}" data-action="set-result" data-id="${esc(d.id)}" data-result="${v}" aria-pressed="${d.result === v}">${l}</button>`).join('')}
        ${d.result ? `<button class="btn btn-ghost small" data-action="set-result" data-id="${esc(d.id)}" data-result="">Clear</button>` : ''}</div>` : ''}`;
    }
    return `<div class="finish-box">
      <span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 18)}<span><strong>Not charged yet</strong><small>${admin
        ? 'Pick the XI, add stats and expenses freely — balances only change when you finish the match.'
        : 'Balances update once the admin finishes this match.'}</small></span></span>
      ${admin ? `<button class="btn btn-gold" data-action="finish-match" data-id="${esc(d.id)}" ${s.n ? '' : 'disabled title="Pick the XI first"'}>${icon('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>', 18)} Finish match</button>` : ''}
    </div>`;
  }

  // What a manager sees above the attendance list: Share, and where their proposal stands.
  function lineupBox(d, s) {
    const share = s.n > 0 ? `<div class="xi-actions"><button class="btn btn-gold" data-action="share-xi" data-id="${esc(d.id)}">${IMAGE_ICON} Share Playing XI</button>
      <button class="btn btn-gold" data-action="share-xii" data-id="${esc(d.id)}">${IMAGE_ICON} Share Playing XII</button></div>` : '';
    let status;
    const last = lastLineup(d.id);
    if (xiDirty[d.id]) {
      status = `<div class="lineup-note dirty"><span>Changes below haven’t been sent. The admin has to approve them.</span>
        <span class="lineup-btns"><button class="btn btn-gold small" data-action="xi-send" data-id="${esc(d.id)}">Send to admin</button>
        <button class="btn btn-ghost small" data-action="xi-discard" data-id="${esc(d.id)}">Discard</button></span></div>`;
    } else if (last && last.status === 'pending') {
      status = `<div class="lineup-note">Waiting for the admin to approve your lineup (${last.playing.length} playing). Change it below to send a new one.</div>`;
    } else if (last && last.status === 'declined') {
      status = `<div class="lineup-note declined">The admin declined your last lineup${last.note ? `: “${esc(last.note)}”` : '.'}</div>`;
    } else if (last && last.status === 'approved') {
      status = `<div class="lineup-note ok">The admin approved your last lineup.</div>`;
    } else {
      status = '<p class="muted xi-hint">Mark who’s playing below, then send it to the admin for approval.</p>';
    }
    return share + status;
  }

  function sheetDay() {
    const d = C.days(state).find(x => x.id === sheet.dayId);
    if (!d) return '';
    const stats = C.allStats(state);
    const s = stats[d.id];
    const isMatch = d.type === 'match';
    const max = state.settings.maxPerMatch;
    const full = isMatch && s.n >= max;
    const twelfthId = isMatch ? state.twelfth[d.id] : null;
    // Players set to Out of the tournament aren't listed, unless already marked for this day (so it can be undone).
    const listed = state.players.filter(p => C.inTournament(p) || p.att[d.id] || twelfthId === p.id);
    const rows = listed.map((p, i) => `
      <div class="att-row ${p.att[d.id] ? 'is-on' : ''} ${twelfthId === p.id ? 'is-twelfth' : ''}">
        <span class="sr">${i + 1}</span>
        <span class="pname"><strong>${esc(p.name)}</strong><small>${esc(p.role) || '—'}</small></span>
        <span class="att-btns">
          ${canPickXi(d) ? `<button class="tog twelfth-tog ${twelfthId === p.id ? 'on' : ''}" data-action="toggle-twelfth" data-player="${esc(p.id)}" data-day="${esc(d.id)}"
            aria-pressed="${twelfthId === p.id}" title="${twelfthId === p.id ? 'Remove as 12th man' : 'Make 12th man (not charged)'}">12th</button>` : ''}
          ${toggleButton(p, d, stats, isMatch ? canPickXi(d) : isAdmin())}
        </span>
      </div>`).join('');
    return `
      <header class="sheet-head ${d.type}">
        <div>
          <span class="day-kind">${d.test ? 'Test match' : isMatch ? 'Match' : 'Training'}</span>
          <h2>${d.label}</h2>
          ${d.desc ? `<p class="muted">${esc(d.desc)}</p>` : ''}
          ${isMatch && matchInfo(d) ? `<p class="muted">${esc(matchInfo(d))}</p>` : ''}
        </div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="counter">
        <div><strong>${isMatch ? `${s.n} / ${max}` : s.n}</strong><span>${isMatch ? 'played' : 'arrived'}</span></div>
        <div><strong>${s.amount > 0 ? fmt(s.amount) : '—'}</strong><span>spent</span></div>
        <div><strong>${s.n > 0 && s.common > 0 ? fmt(s.share) : '—'}</strong><span>${s.common < s.amount ? 'each + extras' : 'each'}</span></div>
      </div>
      <div class="sheet-body">
        ${isAdmin() && !d.test ? `<div class="day-edit">
          ${isMatch ? `<div class="match-fields">
            <input class="field" type="date" value="${esc(d.date)}" data-input="match-date" data-id="${esc(d.id)}" aria-label="Match date">
            <input class="field" type="time" value="${esc(d.time)}" data-input="match-time" data-id="${esc(d.id)}" aria-label="Kick-off time (leave empty until confirmed)" title="Kick-off time — leave empty until it is confirmed">
            <input class="field" type="text" placeholder="Opponent" value="${esc(d.opponent)}" maxlength="80" list="hpl-teams" data-input="match-opponent" data-id="${esc(d.id)}" data-focus="mopp-${esc(d.id)}" aria-label="Opponent">
            <input class="field" type="text" placeholder="Venue" value="${esc(d.venue)}" maxlength="80" data-input="match-venue" data-id="${esc(d.id)}" data-focus="mven-${esc(d.id)}" aria-label="Venue">
          </div>` : `<input class="field" type="text" placeholder="Description (e.g. Nets at club)" value="${esc(d.desc)}" data-input="training-desc" data-id="${esc(d.id)}" data-focus="desc-${esc(d.id)}" maxlength="200" aria-label="Description">`}
          <button class="btn btn-ghost small danger-text" data-action="remove-${d.type}" data-id="${esc(d.id)}">${X_ICON} Remove ${d.label}</button>
        </div>` : ''}
 ${isMatch && !isAdmin() && canPickXi(d) ? lineupBox(d, s) : ''}
        ${isMatch && isAdmin() ? `<div class="xi-actions">
          <button class="btn btn-ghost" data-action="random-xi" data-id="${esc(d.id)}">${DICE_ICON} Random XI + 12th</button>
          ${s.n > 0 || twelfthId ? `<button class="btn btn-danger" data-action="clear-xi" data-id="${esc(d.id)}">${X_ICON} Clear XI</button>` : ''}
          ${s.n > 0 ? `<button class="btn btn-gold" data-action="share-xi" data-id="${esc(d.id)}">${IMAGE_ICON} Share Playing XI</button>
          <button class="btn btn-gold" data-action="share-xii" data-id="${esc(d.id)}">${IMAGE_ICON} Share Playing XII</button>` : ''}
          ${announceButton(d, 'btn-primary')}
        </div>
        ${s.n > 0 ? '' : '<p class="muted xi-hint">Mark who’s playing below, or pick at random, to share the Playing XI picture.</p>'}` : ''}
        ${isMatch && !d.test ? finishBox(d, s) : ''}
        ${d.test ? '<p class="test-note">A generated test match: it never changes anyone’s balance or the league fee.</p>' : ''}
        ${isMatch ? leagueLine(d, s) : ''}
        ${isMatch ? matchCostBox(d, s) : ''}
        ${twelfthId ? `<p class="twelfth-line">12th man: <strong>${esc(playerName(twelfthId))}</strong> · ${d.twelfthShares
          ? 'shares the match fee and the expenses (÷12) because you switched it on'
          : 'not charged — the match fee and expenses are split among the 11 who played'}</p>` : ''}
        ${isMatch && !d.test && twelfthId && isAdmin() ? `<div class="twelfth-opt"><span><strong>Share the match fee and expenses with the 12th man</strong>
          <small class="muted">${d.twelfthShares ? `The match fee and expenses are split among ${s.payers} players, including ${esc(playerName(twelfthId))}.` : 'Off: they are split among the players who played.'}</small></span>
          <button class="switch ${d.twelfthShares ? 'on' : ''}" role="switch" aria-checked="${!!d.twelfthShares}" data-action="twelfth-shares" data-id="${esc(d.id)}" aria-label="Share the match fee and expenses with the 12th man"><span></span></button></div>` : ''}
        ${isMatch && s.n > 0 ? battingSection(d) : ''}
        <h3 class="sub first">Expenses <span class="muted">${fmt(s.amount)}</span></h3>
        ${expenseRows(d)}
        <h3 class="sub">Attendance <span class="muted">${s.n}${isMatch ? ` / ${max}` : ''}</span></h3>
        ${full && (isMatch ? canPickXi(d) : isAdmin()) ? `<p class="hint">${max} players already played ${d.label}</p>` : ''}
        ${rows || '<p class="muted center">No players yet.</p>'}
      </div>`;
  }

  function formatDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

  // Payments made by a player, or sent by the admin to the tournament management (owner MGMT) or the shirt maker (SHIRT).
  const MGMT = '__mgmt';
  const SHIRT = '__shirt';
  function paymentsOf(ownerId) {
    if (ownerId === MGMT) return state.tournament.payments;
    if (ownerId === SHIRT) return state.shirtPayments;
    const p = findPlayer(ownerId);
    return p ? p.payments : null;
  }

  function paymentRows(p, net) {
    return paymentEditor(p.id, p.payments, '+ Add payment', net);
  }

  // net: the player's balance; when it's in credit the admin can record paying it back.
  function paymentEditor(ownerId, list, addLabel, net = 0) {
    const p = { id: ownerId, payments: list };
    if (!isAdmin()) {
      if (!p.payments.length) return '<p class="muted">No payments yet.</p>';
      return `<ul class="exp-list">${p.payments.map(x => `<li class="${x.refund ? 'pay-back' : ''}"><span><strong>${formatDate(x.date) || 'Earlier'}${x.refund ? ' · Paid back' : ''}</strong>
        <small>${[x.method, x.note].filter(Boolean).map(esc).join(' · ') || '—'}</small></span>
        <span class="amt">${x.refund ? '−' : ''}${fmt(C.num(x.amount))}</span></li>`).join('')}</ul>`;
    }
    const attrs = x => `data-player="${esc(p.id)}" data-id="${esc(x.id)}"`;
    const rows = p.payments.map(x => `
      <div class="pay-row ${x.refund ? 'pay-back' : ''}">
        ${x.refund ? '<span class="pay-back-tag" title="Money you paid back to the player">Paid back</span>' : ''}
        <input class="field" type="date" value="${esc(x.date)}" max="${today()}" data-input="pay-date" ${attrs(x)} aria-label="Date">
        <span class="money-input"><em>${esc(cur().trim())}</em><input type="text" inputmode="decimal" placeholder="0" value="${esc(x.amount)}"
          data-input="pay-amount" ${attrs(x)} data-focus="pya-${esc(x.id)}" aria-label="Amount"></span>
        <select class="field select" data-input="pay-method" ${attrs(x)} aria-label="Method">
          ${x.method ? '' : '<option value="" selected>Method</option>'}
          ${PAYMENT_METHODS.map(m => `<option ${m === x.method ? 'selected' : ''}>${m}</option>`).join('')}
        </select>
        <input class="field note" type="text" placeholder="Note (optional)" value="${esc(x.note)}" maxlength="200"
          data-input="pay-note" ${attrs(x)} data-focus="pyn-${esc(x.id)}" aria-label="Note">
        <button class="icon-btn danger" data-action="remove-payment" ${attrs(x)} aria-label="Remove payment">${X_ICON}</button>
      </div>`).join('');
    return `${rows ? `<div class="exp-rows">${rows}</div>` : ''}
      <button class="chip" data-action="add-payment" data-id="${esc(p.id)}">${addLabel}</button>
      ${ownerId !== MGMT && ownerId !== SHIRT ? `<button class="chip pay-back-chip" data-action="add-payment" data-id="${esc(p.id)}" data-refund="1"
        title="Record money you gave back to the player to settle their balance">− Pay back${net > 0 ? ` ${fmt(net)}` : ''}</button>` : ''}`;
  }

  function advanceStatus(p, net) {
    const advance = C.advancePerPlayer(state);
    if (!(advance > 0) || !C.inTournament(p)) return '';
    const now = advanceNow(p, net);
    return now > 0
      ? `<p class="adv-status due">Advance: <strong>${fmt(now)}</strong> to pay now (of ${fmt(advance)})</p>`
      : `<p class="adv-status">Advance of ${fmt(advance)} paid ✓</p>`;
  }

  // One player's contributions in full: for each match and training, the match fee, shared expenses and each item.
  function sheetContrib() {
    const p = state.players.find(x => x.id === sheet.id);
    if (!p || !seesMoneyOf(p)) return '';
    const c = C.matchCosts(state, p);
    const days = C.days(state).filter(d => c.matches[d.id] && (d.type !== 'match' || matchVisible(d)));
    const line = (label, amt) => `<li><span>${esc(label)}</span><strong>${fmt(amt)}</strong></li>`;
    const card = d => {
      const m = c.matches[d.id];
      const lines = [m.league > 0 ? line('Match fee', m.league) : '', m.shared > 0 ? line('Shared expenses', m.shared) : '', ...m.items.map(x => line(x.item, x.amount))].filter(Boolean);
      return `<section class="panel"><div class="panel-head"><h3>${esc(d.label)}${d.opponent ? ' · vs ' + esc(d.opponent) : d.desc ? ' · ' + esc(d.desc) : ''} <span class="muted">${fmt(m.total)}</span></h3>
        <p class="muted">${[d.date ? formatDate(d.date) : '', m.played ? (d.type === 'match' ? 'Played' : 'Arrived') : 'Not played'].filter(Boolean).join(' · ')}</p></div>
        <ul class="breakdown">${lines.length ? lines.join('') : '<li class="none">No cost</li>'}</ul></section>`;
    };
    // Everything the player has paid so far: money they transferred, and expenses they paid for out of pocket.
    const calc = C.playerCalc(state, p, undefined, fmt);
    const payLines = (p.payments || []).filter(x => C.num(x.amount) !== 0)
      .map(x => line([x.refund ? 'Paid back to player' : 'Transferred', x.date ? formatDate(x.date) : '', x.method, x.note].filter(Boolean).join(' · '), x.refund ? -C.num(x.amount) : C.num(x.amount)));
    const boughtLines = calc.creditLines.map(x => `<li><span>${esc(x.text.replace(/: [^:]*$/, ''))}</span><strong>${esc(x.text.replace(/^.*: /, ''))}</strong></li>`);
    const paidAll = C.round2(calc.paid + calc.credit), left = C.round2(c.total - paidAll);
    const paidPanel = `<section class="panel"><div class="panel-head"><h3>Paid till today <span class="muted">${fmt(paidAll)}</span></h3>
        <p class="muted">Money transferred${calc.credit > 0 ? ' plus expenses paid out of pocket (lunch, balls…)' : ''}</p></div>
        <ul class="breakdown">${payLines.join('')}${boughtLines.length ? `<li><span><strong>Paid for the team</strong></span><strong>${fmt(calc.credit)}</strong></li>${boughtLines.join('')}` : ''}${payLines.length || boughtLines.length ? '' : '<li class="none">Nothing paid yet</li>'}</ul>
        <ul class="breakdown"><li><span>Total cost</span><strong>${fmt(c.total)}</strong></li><li><span>Paid till today</span><strong>${fmt(paidAll)}</strong></li>
          <li><span><strong>Remaining</strong></span><strong class="${left > 0.005 ? 'neg' : left < -0.005 ? 'pos' : ''}">${fmt(left)}</strong></li></ul>
      </section>`;
    const rest = [Math.abs(c.leagueOther) >= 0.005 ? line('League fee (matches still to come, rounding)', c.leagueOther) : '', c.charges > 0 ? line('Season charges', c.charges) : ''].filter(Boolean);
    return `<header class="sheet-head">
        <div><span class="day-kind">Contributions</span><h2>${esc(p.name) || 'Unnamed'}</h2></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body">
        <div class="net-hero zero"><span>Total cost</span><strong>${fmt(c.total)}</strong><small>Match fee, shared expenses and items such as breakfast and lunch</small></div>
        ${days.length ? days.map(card).join('') : '<section class="panel"><p class="muted">No finished matches or trainings yet.</p></section>'}
        ${rest.length ? `<section class="panel"><div class="panel-head"><h3>Other</h3></div><ul class="breakdown">${rest.join('')}</ul></section>` : ''}
        ${paidPanel}
      </div>`;
  }

  function sheetPlayer() {
    const idx = state.players.findIndex(x => x.id === sheet.id);
    const p = state.players[idx];
    if (!p) return '';
    const admin = isAdmin();
    const stats = C.allStats(state);
    const c = C.playerCalc(state, p, stats, fmt);
    // Test matches only exist for the stats; they never show in a player's attendance.
    const inTour = C.inTournament(p);
    // A player Out of the tournament only shows the days they were already marked for.
    const days = C.days(state).filter(d => (d.type === 'training' || (!d.test && matchVisible(d))) && (inTour || p.att[d.id] || isTwelfth(p, d)));

    const fields = admin ? `
      <div class="form-grid">
        <label><span>Name</span><input class="field" type="text" value="${esc(p.name)}" data-input="name" data-id="${esc(p.id)}" data-focus="pname-${esc(p.id)}" maxlength="60"></label>
        <label><span>Role</span><select class="field select" data-input="role" data-id="${esc(p.id)}">${ROLES.map(r => `<option value="${esc(r)}" ${r === p.role ? 'selected' : ''}>${r || 'No role'}</option>`).join('')}</select></label>
        <label><span>WhatsApp</span><input class="field ${p.phone && !waNumber(p.phone) ? 'invalid' : ''}" type="tel" inputmode="tel" placeholder="03xx xxxxxxx" value="${esc(p.phone)}" data-input="phone" data-id="${esc(p.id)}" data-focus="pphone-${esc(p.id)}" maxlength="20"></label>
        ${p.phone && !waNumber(p.phone) ? '<p class="field-hint">Not a valid mobile number, so reminders open the chat picker.</p>' : ''}
        <div class="form-row"><span>Tournament</span>
          <span class="tour-row">${tourToggle(p)}<small class="muted">${inTour ? 'Taking part · pays league fee for matches played' : 'Not taking part in the league'}</small></span></div>
        ${divideOn() ? `<div class="form-row"><span>Divide money</span>
          <span class="tour-row">${divideToggle(p)}<small class="muted">${C.dividesMoney(p) ? 'Shares the league fee equally with the others who divide' : 'League fee not divided to this player'}</small></span></div>` : ''}
        ${shirtsOn() ? `<div class="form-row"><span>Shirt order</span>
          <span class="tour-row">${shirtToggle(p)}<small class="muted">${C.inShirt(p) ? 'On the shirt orders' : 'Left out of the shirt orders'}</small></span></div>` : ''}
      </div>` : `
      <dl class="kv"><dt>Role</dt><dd>${esc(p.role) || '—'}</dd>
        <dt>Tournament</dt><dd>${inTour ? 'Taking part' : 'Not taking part'}</dd></dl>`;

    const sumLine = `Paid ${fmt(c.paid)}${c.credit > 0 ? ` + Bought ${fmt(c.credit)}` : ''} − Cost ${fmt(c.cost)}`;

    return `
      <header class="sheet-head">
        <div><span class="day-kind">Player #${idx + 1}</span><h2>${esc(p.name) || 'Unnamed'}</h2></div>
        <button class="icon-btn" data-action="close-sheet" aria-label="Close">${X_ICON}</button>
      </header>
      <div class="sheet-body">
        ${seesMoneyOf(p) ? `<div class="net-hero ${netClass(c.net)}">
          <span>${netText(c.net)}</span>
          <strong>${fmtNet(c.net)}</strong>
          <small>${sumLine}</small>
        </div>
        ${c.usedSoFar < c.cost ? `<div class="so-far">
          <div><span>Used so far</span><strong>${fmt(c.usedSoFar)}</strong><small>Matches played, trainings and expenses</small></div>
          <div class="${netClass(c.left)}"><span>${c.left >= 0 ? 'Left of their money' : 'Short so far'}</span><strong>${fmtNet(c.left)}</strong><small>${c.left > 0 ? 'Paid back if they leave now' : c.left < 0 ? 'Owed even without future matches' : 'All used'}</small></div>
        </div>` : ''}
        ${advanceStatus(p, c.net)}` : '<p class="private-note">Balances are private — you can only see your own.</p>'}
        ${admin ? `<div class="share-row">
          <button class="btn btn-whatsapp" data-action="share-player" data-id="${esc(p.id)}">${WA_ICON} ${c.net < 0 ? 'Send reminder' : 'Send on WhatsApp'}</button>
          <button class="btn btn-ghost" data-action="copy-player" data-id="${esc(p.id)}">${COPY_ICON} Copy</button>
        </div>` : ''}
        ${fields}
        ${seesMoneyOf(p) ? `<h3 class="sub">Payments <span class="muted">${fmt(c.paid)}</span></h3>
        ${paymentRows(p, c.net)}` : ''}
        <h3 class="sub">Attendance</h3>
        ${!inTour ? '<p class="muted">Out of the tournament — not listed for matches or trainings.</p>' : ''}
        <div class="att-grid">
          ${days.map(d => `<div class="att-cell ${d.type}"><span>${d.label}</span>${toggleButton(p, d, stats)}</div>`).join('')}
        </div>
        <h3 class="sub">Cost <span class="muted">${fmt(c.cost)}</span></h3>
        <ul class="breakdown">${c.lines.length ? c.lines.map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join('') : '<li class="none">No cost</li>'}</ul>
        ${c.creditLines.length ? `<h3 class="sub">Bought for the team <span class="muted">${fmt(c.credit)}</span></h3>
        <ul class="breakdown credit">${c.creditLines.map(l => `<li class="${l.type}">${esc(l.text)}</li>`).join('')}</ul>` : ''}
      </div>`;
  }

  // ---------- dialogs & toast ----------
  function confirmDialog(title, message, okLabel = 'Confirm', danger = false) {
    return new Promise(resolve => {
      const root = $('#dialog-root');
      root.innerHTML = `<div class="dialog-backdrop"></div>
        <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
          <h3 id="dlg-title">${esc(title)}</h3><p>${esc(message)}</p>
          <div class="dialog-actions"><button class="btn btn-ghost" data-dlg="0">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-dlg="1">${esc(okLabel)}</button></div></div>`;
      const done = v => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); resolve(v); };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      root.querySelectorAll('[data-dlg]').forEach(b => b.addEventListener('click', () => done(b.dataset.dlg === '1')));
      root.querySelector('.dialog-backdrop').addEventListener('click', () => done(false));
      root.querySelector('[data-dlg="1"]').focus();
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  // ---------- backup ----------
  function exportBackup() {
    // Version 3 adds expenses and tournament; amounts (per-day totals) keep older readers working.
    const amounts = {};
    C.days(state).forEach(d => {
      if (C.dayExpenses(state, d.id).length) amounts[d.id] = String(C.dayAmount(state, d.id));
    });
    const data = {
      app: 'cricket-ledger',
      version: 3,
      savedAt: new Date().toISOString(),
      players: state.players.map(p => ({
        id: p.id, name: p.name, role: p.role, paid: String(C.paidTotal(p) || ''), tournament: p.tournament, divide: p.divide === true, shirt: p.shirt !== false, att: p.att, payments: p.payments,
        phone: p.phone
      })),
      amounts,
      trainings: state.trainings,
      matches: state.matches,
      expenses: state.expenses,
      tournament: state.tournament,
      twelfth: state.twelfth,
      battingOrder: state.battingOrder,
      stats: state.stats
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cricket-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importBackup(file) {
    let data;
    try {
      data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.players)) throw new Error();
    } catch {
      toast('This file is not a valid ledger save file.');
      return;
    }
    const ok = await confirmDialog('Open backup?', `This replaces all current data with “${file.name}” (${data.players.length} players).`, 'Replace data', true);
    if (!ok) return;
    state = normalize({ ...data, settings: state.settings });
    sheet = null;
    commit();
    toast('Backup restored.');
  }

  // The XI in batting order: the saved order first, then anyone playing who isn't in it, in squad order.
  function battingOrderOf(dayId) {
    const playing = state.players.filter(p => p.att[dayId]);
    const saved = (state.battingOrder[dayId] || []).map(findPlayer).filter(p => p && p.att[dayId]);
    return saved.concat(playing.filter(p => !saved.includes(p)));
  }

  // The batting order with the 12th man in it (a playing 12): where he was put, or last.
  function batOrderOf(dayId) {
    const xi = battingOrderOf(dayId);
    const tw = findPlayer(state.twelfth[dayId]);
    if (!tw) return xi;
    const saved = state.battingOrder[dayId] || [];
    const at = saved.indexOf(tw.id);
    if (at < 0) return xi.concat([tw]);
    const before = saved.slice(0, at).filter(id => xi.some(p => p.id === id)).length;
    return xi.slice(0, before).concat([tw], xi.slice(before));
  }

  // Fisher–Yates with crypto randomness, so every player has the same chance.
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const r = new Uint32Array(1);
      crypto.getRandomValues(r);
      const j = r[0] % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------- events ----------
  function findPlayer(id) { return state.players.find(p => p.id === id); }
  // Believable stats for a match's XI: 20 overs batted and bowled (100 balls in the Hundred, 120 in T20; at most
  // 4 overs a bowler), wickets matched by outs and catches, a few extras and fielding moments. For trying things out.
  function randomStats(dayId) {
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const xi = battingOrderOf(dayId);
    const twelfth = findPlayer(state.twelfth[dayId]);
    const out = {};
    const entry = p => (out[p.id] = out[p.id] || C.statOf({}, '', ''));
    xi.forEach(entry);
    if (twelfth) entry(twelfth);

    // Batting: wickets lost decide how many batted; the top order faces more of the innings' balls.
    const innings = 20 * C.ballsPerOver();
    const lost = rnd(3, Math.min(9, xi.length - 2));
    const batters = xi.slice(0, Math.min(xi.length, lost + 2));
    const weights = batters.map((_, i) => (i < 2 ? 1.6 : i < 5 ? 1.25 : 0.6) * (0.5 + Math.random()));
    const total = weights.reduce((x, w) => x + w, 0);
    let left = innings;
    const ballsFaced = weights.map((w, i) => {
      const b = i === weights.length - 1 ? left : Math.max(1, Math.min(left - (weights.length - 1 - i), Math.round(innings * w / total)));
      left -= b;
      return b;
    });
    // The last batter in is always not out, plus one other; everyone else was dismissed.
    const notOut = new Set([batters.length - 1, rnd(0, batters.length - 2)]);
    batters.forEach((p, i) => {
      const e = entry(p);
      e.balls = ballsFaced[i];
      for (let b = 0; b < e.balls; b++) {
        const r = Math.random();
        if (r < 0.36) continue;                 // dot
        else if (r < 0.70) e.ones++;
        else if (r < 0.80) e.twos++;
        else if (r < 0.82) e.threes++;
        else if (r < 0.94) e.fours++;
        else e.sixes++;
      }
      e.out = !notOut.has(i);
    });

    // Bowling: 20 overs over 5–6 bowlers (bowlers and all-rounders first), max 4 overs each.
    const keen = xi.filter(p => /bowler|all-rounder/i.test(p.role));
    const others = xi.filter(p => !keen.includes(p));
    const bowlers = keen.concat(others).slice(0, Math.min(xi.length, rnd(5, 6)));
    const sets = bowlers.map(() => 1);
    for (let n = bowlers.length; n < 20; n++) {
      const open = sets.map((c, i) => c < 4 ? i : -1).filter(i => i >= 0);
      if (!open.length) break;
      sets[pick(open)]++;
    }
    const taken = rnd(3, 9);
    const credited = Math.max(0, taken - rnd(0, 1));   // the odd run-out isn't the bowler's
    bowlers.forEach((p, i) => {
      const e = entry(p);
      e.bowlBalls = sets[i] * C.ballsPerOver();
      e.bowlRuns = Math.round(e.bowlBalls * (0.95 + Math.random() * 0.6));
      e.wides = Math.random() < 0.6 ? rnd(0, 3) : 0;
      e.noBalls = Math.random() < 0.25 ? 1 : 0;
    });
    for (let w = 0; w < credited; w++) {
      const byBalls = bowlers.flatMap((p, i) => Array(sets[i]).fill(p));
      entry(pick(byBalls)).wickets++;
    }

    // Fielding: about half the wickets are catches (keepers a little more often), plus drops and misfields.
    const keeper = xi.find(p => /keeper/i.test(p.role));
    const fielders = xi.concat(twelfth ? [twelfth] : []);
    for (let c = 0; c < Math.round(taken * (0.4 + Math.random() * 0.3)); c++) {
      entry(keeper && Math.random() < 0.3 ? keeper : pick(fielders)).catches++;
    }
    for (let i = rnd(0, 2); i > 0; i--) entry(pick(fielders)).drops++;
    for (let i = rnd(0, 3); i > 0; i--) entry(pick(fielders)).misfields++;
    for (let i = rnd(1, 4); i > 0; i--) entry(pick(fielders)).goodFielding++;
    return out;
  }

  function statEntry(m, pid) {
    state.stats[m] = state.stats[m] || {};
    if (!state.stats[m][pid]) state.stats[m][pid] = C.statOf(state, m, pid);
    return state.stats[m][pid];
  }
  // Matches that have an XI, 12th man or batting order; and how many stats entries exist.
  const xiCount = () => state.matches.filter(m => state.players.some(p => p.att[m.id]) || state.twelfth[m.id] || state.battingOrder[m.id]).length;
  const statCount = () => Object.values(state.stats).reduce((n, byPlayer) => n + Object.keys(byPlayer).length, 0);

  // Takes matches out of the ledger along with everything recorded against them.
  function dropMatches(ids) {
    const gone = new Set(ids);
    state.matches = state.matches.filter(m => !gone.has(m.id));
    ids.forEach(id => {
      delete state.expenses[id];
      delete state.twelfth[id];
      delete state.battingOrder[id];
      delete state.stats[id];
      state.players.forEach(p => { delete p.att[id]; });
    });
    if (sheet && gone.has(sheet.dayId)) sheet = null;
  }

  function findMatch(id) { return C.matches(state).find(m => m.id === id); }
  function findPayment(el) {
    const list = paymentsOf(el.dataset.player);
    return list && list.find(x => x.id === el.dataset.id);
  }
  function findCharge(el) { return C.charges(state).find(x => x.id === el.dataset.id); }
  function findExpense(el) { return (state.expenses[el.dataset.day] || []).find(e => e.id === el.dataset.id); }

  const actions = {
    tab(el) { moreMenu = false; tab = el.dataset.tab; saveTab(); sheet = null; render(); animateView(); window.scrollTo({ top: 0 }); if (tab === 'announce') loadAnnouncements(); if (tab === 'news' || tab === 'tournament') { loadNews(); loadHpl(); } if (tab === 'accounts') loadAccounts(); if (tab === 'requests') { loadInbox(); loadAccounts(); } if (tab === 'settings' && isUser()) refreshMe(); },
    'ann-template'(el) {
      const x = ANN_TEMPLATES.find(y => y.id === el.dataset.t);
      if (!x) return;
      const m = realMatchesById(annDraft.matchId);
      annDraft.title = x.title;
      annDraft.body = x.make(m);
      annDraft.action = x.action || '';
      const at = x.at(m);
      if (at) { annDraft.later = true; annDraft.at = at; toast('Timed for the right moment — change it if you like.'); }
      render();
    },
    'ann-mode'(el) {
      annDraft.later = el.dataset.later === '1';
      if (annDraft.later && !annDraft.at) {
        const d = new Date(Date.now() + 3600000);
        d.setMinutes(0, 0, 0);
        const pad = n => String(n).padStart(2, '0');
        annDraft.at = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
      }
      render();
    },
    'ann-action-clear'() { annDraft.action = ''; render(); },
    'ann-clear'() { annDraft = { title: '', body: '', matchId: '', later: false, at: '', action: '' }; render(); },
    async 'ann-send'() {
      if (!isStaff()) return;
      const d = annDraft;
      if (!d.body.trim()) { toast('Write a message first.'); return; }
      let sendAt = '';
      if (d.later) {
        const when = new Date(d.at);
        if (!d.at || isNaN(when.getTime())) { toast('Pick when to send it.'); return; }
        sendAt = when.toISOString();
      }
      try {
        await api('POST', '/api/announcements', { title: d.title, body: d.body, matchId: d.matchId, sendAt, action: d.action });
        const later = d.later;
        annDraft = { title: '', body: '', matchId: '', later: false, at: '', action: '' };
        await loadAnnouncements();
        render();
        toast(later ? 'Scheduled. It will appear for everyone at that time.' : 'Sent. It now shows in everyone’s notifications.');
      } catch (e) { toast(e.message || 'Could not send it.'); }
    },
    'ann-duplicate'(el) {
      const a = (announcements || []).find(x => x.id === el.dataset.id);
      if (!a) return;
      annDraft = { title: a.title, body: a.body, matchId: a.matchId || '', later: false, at: '', action: a.action || '' };
      render();
      const box = $('#ann-composer');
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('Copied into the form — edit it and send.');
    },
    async 'ann-delete'(el) {
      const a = (announcements || []).find(x => x.id === el.dataset.id);
      if (!a) return;
      const ok = await confirmDialog('Delete this announcement?', a.status === 'scheduled' ? 'It will not be sent.' : 'It disappears from everyone’s notifications.', 'Delete', true);
      if (!ok) return;
      try { await api('DELETE', '/api/announcements/' + encodeURIComponent(a.id)); } catch (e) { toast(e.message || 'Could not delete it.'); }
      await loadAnnouncements();
    },
    'mom-vote'(el) { engageCall('PUT', `/api/engage/mom/${encodeURIComponent(el.dataset.match)}`, { candidateId: el.dataset.player }, 'Vote saved.'); },
    async 'mom-close'(el) {
      if (!await confirmDialog('Announce the winner?', 'Voting closes and everyone gets a notification with the man of the match.', 'Announce')) return;
      engageCall('POST', `/api/engage/mom/${encodeURIComponent(el.dataset.match)}/close`, null, 'Winner announced.');
    },
    'mom-reopen'(el) { engageCall('POST', `/api/engage/mom/${encodeURIComponent(el.dataset.match)}/reopen`, null, 'Voting reopened.'); },
    async 'predict'(el) {
      const m = C.matches(state).find(x => x.id === el.dataset.match);
      const label = el.dataset.pick === 'win' ? 'Red Falcons to win' : `${(m && m.opponent) || 'The opponent'} to win`;
      if (!await confirmDialog('Lock in your prediction?', `${label}. Once you lock it in, it can’t be changed.`, 'Lock it in')) return;
      engageCall('PUT', `/api/engage/predict/${encodeURIComponent(el.dataset.match)}`, { pick: el.dataset.pick }, 'Prediction locked in.');
    },
    'open-predictions'(el) { sheet = { type: 'predictions', id: el.dataset.match, back: sheet && sheet.type !== 'predictions' ? sheet : null }; render(); },
    'sheet-back'() { sheet = (sheet && sheet.back) || null; render(); },
    'go-settings'() {
      sheet = null;
      tab = 'settings';
      render();
      const t = document.getElementById('set-account');
      if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - (window.innerWidth <= 960 ? 140 : 90), behavior: 'smooth' });
    },
    'poll-vote'(el) { engageCall('PUT', `/api/engage/polls/${encodeURIComponent(el.dataset.id)}/vote`, { option: Number(el.dataset.i) }); },
    'poll-add-opt'() { if (pollDraft.opts.length < 5) { pollDraft.opts.push(''); render(); } },
    async 'poll-ask'() {
      const opts = pollDraft.opts.map(o => o.trim()).filter(Boolean);
      if (!pollDraft.q.trim() || opts.length < 2) { toast('Write a question and at least two answers.'); return; }
      try {
        await api('POST', '/api/engage/polls', { question: pollDraft.q.trim(), options: opts });
        pollDraft.q = ''; pollDraft.opts = ['Yes', 'No', 'Maybe'];
        await loadEngage();
        render();
        toast('Poll sent to the team.');
      } catch (e) { toast(e.message || 'Could not send the poll.'); }
    },
    'poll-toggle'(el) { engageCall('POST', `/api/engage/polls/${encodeURIComponent(el.dataset.id)}/toggle`, null); },
    async 'poll-delete'(el) {
      if (!await confirmDialog('Delete this poll?', 'The answers go with it.', 'Delete', true)) return;
      engageCall('DELETE', `/api/engage/polls/${encodeURIComponent(el.dataset.id)}`, null, 'Poll deleted.');
    },
    'set-result'(el) {
      if (!isAdmin()) return;
      const m = state.matches.find(x => x.id === el.dataset.id);
      if (!m) return;
      m.result = el.dataset.result || '';
      commit();
      setTimeout(loadEngage, 900);
    },
    async 'notes-save'(el) {
      const id = el.dataset.match;
      const n = notesDraft[id] || notesCache[id];
      try {
        notesCache[id] = await api('PUT', `/api/engage/notes/${encodeURIComponent(id)}`, { fieldPlan: n.fieldPlan, battingPlan: n.battingPlan, opposition: n.opposition });
        delete notesDraft[id];
        render();
        toast('Notes saved.');
      } catch (e) { toast(e.message || 'Could not save the notes.'); }
    },
    'open-profile-form'() { openProfileForm(); },
    'open-kit-form'() { openKitForm(); },
    'kit-size'(el) { if (kForm) { kForm.size = el.dataset.size; render(); } },
    async 'kit-form-save'() {
      const me = kForm && findPlayer(kForm.id);
      if (!me || !kForm.size) return;
      try {
        await api('PUT', `/api/players/${encodeURIComponent(me.id)}/profile`, { shirtSize: kForm.size, jersey: kForm.jersey, jerseyName: kForm.jerseyName, kit: true });
        Object.assign(me, { shirtSize: kForm.size, jersey: kForm.jersey.replace(/\D/g, '').slice(0, 3), jerseyName: kForm.jerseyName.trim().slice(0, 24), kitAt: new Date().toISOString() });
        kForm = null;
        sheet = null;
        render();
        toast('Thanks! Your size and jersey details are saved and the admin has been told.');
      } catch (e) { toast(e.message || 'Could not save that.'); }
    },
    'kit-ask'() {
      const x = ANN_TEMPLATES.find(y => y.id === 'kit');
      annDraft = { title: x.title, body: x.make(), matchId: '', later: false, at: '', action: 'kit' };
      tab = 'announce';
      render();
      toast('Review the message, then press Send.');
    },
    'shirt-unpaid'() { shirtUnpaidOnly = !shirtUnpaidOnly; render(); },
    'shirt-copy-unpaid'(el) {
      const x = C.charges(state).find(c => c.id === el.dataset.id);
      if (!x) return;
      const amt = C.num(x.amount);
      const names = unpaidOn(x).map((p, i) => `${i + 1}. ${p.name}`);
      copyText(`*${x.title || 'Shirt'} money still due*${amt > 0 ? ` (${fmt(amt)} each)` : ''}\n${names.join('\n')}\n\nPlease send it as soon as you can. Thanks! 🦅`);
    },
    async 'kit-copy'() {
      const list = state.players.filter(p => C.inTournament(p) && C.inShirt(p));
      const lines = list.map((p, i) => `${i + 1}. ${p.name} — ${p.shirtSize || 'no size'}${p.jerseyName || p.jersey ? ` — ${p.jerseyName || ''}${p.jersey ? ` #${p.jersey}` : ''}`.replace('—  #', '— #') : ''}`);
      const counts = SIZE_CHART.map(([sz]) => [sz, list.filter(p => p.shirtSize === sz).length]).filter(x => x[1]);
      copyText(`Red Falcons shirt sizes\n${lines.join('\n')}\n\nTotals: ${counts.map(([sz, n]) => `${sz} × ${n}`).join(', ') || '—'}`);
    },
    async 'profile-form-save'() {
      const me = pForm && findPlayer(pForm.id);
      if (!me) return;
      try {
        await api('PUT', `/api/players/${encodeURIComponent(me.id)}/profile`, {
          battingHand: pForm.bat, bowlingArm: pForm.arm, bowlingStyle: pForm.style, jersey: pForm.jersey, jerseyName: pForm.jerseyName, name: pForm.name, submit: true
        });
        Object.assign(me, { name: pForm.name.trim().replace(/\s+/g, ' '), battingHand: pForm.bat, bowlingArm: pForm.arm, bowlingStyle: pForm.style, jersey: pForm.jersey.replace(/\D/g, '').slice(0, 3),
          jerseyName: pForm.jerseyName.trim().slice(0, 24), profileAt: new Date().toISOString() });
        pForm = null;
        sheet = null;
        render();
        toast('Thanks! Your profile is saved and the admin has been told.');
      } catch (e) { toast(e.message || 'Could not save your profile.'); }
    },
    'gallery-add'(el) { galleryTarget = el.dataset.match; $('#gallery-file').click(); },
    'open-photo'(el) { sheet = { type: 'photo', id: el.dataset.id, back: sheet && sheet.type !== 'photo' ? sheet : (sheet && sheet.back) || null }; render(); },
    'photo-back'() { sheet = sheet.back || null; render(); },
    'photo-nav'(el) {
      const p = (gallery || []).find(x => x.id === sheet.id);
      const sibs = p ? photosOf(p.matchId) : [];
      if (sibs.length < 2) return;
      const i = sibs.findIndex(x => x.id === sheet.id);
      sheet = { ...sheet, id: sibs[(i + Number(el.dataset.dir) + sibs.length) % sibs.length].id };
      render();
    },
    async 'photo-delete'(el) {
      if (!await confirmDialog('Remove this photo?', 'It will be taken down for everyone.', 'Remove', true)) return;
      try {
        await api('DELETE', `/api/match-photos/${encodeURIComponent(el.dataset.id)}`);
        gallery = (gallery || []).filter(x => x.id !== el.dataset.id);
        sheet = sheet.back || null;
        render();
        toast('Photo removed.');
      } catch (e) { toast(e.message || 'Could not remove it.'); }
    },
    'open-scorecard'(el) { sheet = { type: 'scorecard', id: el.dataset.id }; render(); },
    'cal-prev'() { calMonth = calMonth.m === 0 ? { y: calMonth.y - 1, m: 11 } : { y: calMonth.y, m: calMonth.m - 1 }; render(); },
    'cal-next'() { calMonth = calMonth.m === 11 ? { y: calMonth.y + 1, m: 0 } : { y: calMonth.y, m: calMonth.m + 1 }; render(); },
    'cal-today'() { calMonth = null; render(); },
    'p-flag'(el) {
      const p = findPlayer(el.dataset.id);
      const k = el.dataset.flag;
      if (!isAdmin() || !p || !['captain', 'viceCaptain', 'keeper'].includes(k)) return;
      p[k] = !p[k];
      commit();
    },
    'photo-pick'(el) { photoTarget = el.dataset.id; $('#photo-file').click(); },
    async 'photo-remove'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p) return;
      try {
        await photoApi('DELETE', p.id);
        p.photoAt = '';
        render();
        toast('Photo removed.');
      } catch (e) { toast(e.message || 'Could not remove the photo.'); }
    },
    'open-profile'(el) { sheet = { type: 'profile', id: el.dataset.id }; render(); },
    'open-contrib'(el) { sheet = { type: 'contrib', id: el.dataset.id }; render(); },
    'open-player'(el) { sheet = { type: 'player', id: el.dataset.id }; render(); },
    'open-day'(el) { sheet = { type: 'day', dayId: el.dataset.id }; render(); },
    'close-sheet'() { sheet = null; render(); },
    'acct-mode'(el) {
      hideCodeStep();
      setAcct({ mode: el.dataset.mode });
      if (el.dataset.mode === 'staff') { $('#login-error').textContent = ''; $('#login-name').value = ''; }
    },
    'acct-eye'(el) {
      const input = el.parentElement.querySelector('input');
      input.type = input.type === 'password' ? 'text' : 'password';
      el.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
    },
    'acct-bio'() { bioSignIn(); },
    'pf-fold'() { pwOpen = !pwOpen; render(); },
    async 'dob-save'(el) { await saveDob(dobDraft, el); },
    async 'dob-clear'(el) {
      if (!(await confirmDialog('Remove your date of birth?', 'The squad won’t be reminded of your birthday.', 'Remove', true))) return;
      await saveDob('', el);
    },
    'bday-wish'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p) return;
      openWhatsApp(`Happy birthday ${firstName(p.name)}! 🎂🎉 Have a great day — from all the Red Falcons 🦅`, p.phone);
    },
    'acc-toggle'(el) { if (accExpanded.has(el.dataset.id)) accExpanded.delete(el.dataset.id); else accExpanded.add(el.dataset.id); render(); },
    'acc-details'(el) { sheet = { type: 'account', id: el.dataset.id }; render(); },
    async 'guest-profile-save'(el) {
      if (!isGuest() || !gForm) return;
      if (!gForm.name.trim()) { toast('Enter your name.'); return; }
      el.disabled = true;
      try {
        acctMe = { ...acctMe, ...(await api('PUT', '/api/account/profile', { name: gForm.name, role: gForm.role, battingHand: gForm.bat, bowlingArm: gForm.arm, bowlingStyle: gForm.style, about: gForm.about })) };
        session = { ...session, name: acctMe.name };
        saveSession(session);
        gForm = null;
        toast('Profile saved.');
        render();
      } catch (e) { toast(e.message || 'Could not save your profile.'); el.disabled = false; }
    },
    async 'pw-save'() {
      if (pwDraft.next.length < 6) { toast('Use a new password of at least 6 characters.'); return; }
      if (pwDraft.next !== pwDraft.again) { toast('The two new passwords don’t match.'); return; }
      try {
        await api('PUT', '/api/account/password', { current: pwDraft.current, next: pwDraft.next });
        pwDraft = { current: '', next: '', again: '' };
        toast('Password changed.');
        render();
      } catch (e) { toast(e.message || 'Could not change your password.'); }
    },
    async 'bio-toggle'() {
      const mine = readStore(PASSKEY_KEY);
      const on = !!(mine && acctMe && (acctMe.passkeys || []).some(p => p.id === mine.id));
      try {
        if (on) {
          const ok = await confirmDialog('Turn off Face ID / fingerprint?', 'You’ll sign in on this device with your email and password.', 'Turn off');
          if (!ok) return;
          await disableBio();
          toast('Biometric sign-in is off for this device.');
        } else {
          await enableBio();
          toast('Done! Next time, sign in with Face ID or your fingerprint.');
        }
      } catch (e) {
        toast(e.name === 'NotAllowedError' ? 'Cancelled.' : e.name === 'InvalidStateError' ? 'It’s already on for this device.' : (e.message || 'Could not change biometric sign-in.'));
      }
      await refreshMe();
    },
    async 'passkey-remove'(el) {
      const ok = await confirmDialog('Remove this device?', 'It won’t be able to sign in with biometrics any more.', 'Remove', true);
      if (!ok) return;
      await api('DELETE', '/api/account/passkey/' + encodeURIComponent(el.dataset.id)).catch(() => {});
      const mine = readStore(PASSKEY_KEY);
      if (mine && mine.id === el.dataset.id) writeStore(PASSKEY_KEY, null);
      await refreshMe();
    },
    'acc-filter'(el) { accFilter = el.dataset.id; render(); },
    'acc-history'(el) { accOpen = accOpen === el.dataset.id ? null : el.dataset.id; render(); },
    async 'acc-reset'(el) {
      const a = (accountList || []).find(x => x.id === el.dataset.id) || (resetRequests.find(r => r.userId === el.dataset.id) && { id: el.dataset.id, ...resetRequests.find(r => r.userId === el.dataset.id) });
      if (!a || !realAdmin()) return;
      const ok = await confirmDialog(`Reset ${a.name || a.email}’s password?`, 'They get a temporary password to sign in with, and must choose a new one. They’re signed out everywhere and biometric sign-in is turned off.', 'Reset password', true);
      if (!ok) return;
      try {
        const r = await api('POST', `/api/account/users/${encodeURIComponent(el.dataset.id)}/reset`);
        showTempPassword({ ...a, id: el.dataset.id }, r.tempPassword);
        loadInbox();
        loadAccounts();
      } catch (e) { toast(e.message || 'Could not reset the password.'); }
    },
    async 'link-approve'(el) {
      const a = (linkRequests || []).find(x => x.id === el.dataset.id);
      const pick = linkPick[el.dataset.id] !== undefined ? linkPick[el.dataset.id] : (a && a.suggested) || '';
      if (!pick) { toast('Choose the squad player first.'); return; }
      el.disabled = true;
      try { const r = await api('PUT', `/api/account/users/${encodeURIComponent(el.dataset.id)}/player`, { playerId: pick }); toast(`Linked: ${r.email} is now ${r.playerName}.`); delete linkPick[el.dataset.id]; }
      catch (e) { toast(e.message || 'Could not link it.'); el.disabled = false; }
      loadInbox();
      loadAccounts();
    },
    async 'link-decline'(el) {
      const ok = await confirmDialog('Not in the squad?', 'They stay a guest (Tournament and their profile only) and leave your requests. You can still link them later on the Accounts screen.', 'Not in the squad');
      if (!ok) return;
      try { await api('POST', `/api/account/users/${encodeURIComponent(el.dataset.id)}/dismiss`); toast('Done.'); } catch (e) { toast(e.message || 'Could not change that.'); }
      loadInbox();
      loadAccounts();
    },
    async 'reset-decline'(el) {
      try { await api('POST', `/api/account/requests/${encodeURIComponent(el.dataset.id)}/decline`); toast('Request declined.'); } catch { toast('Could not decline it.'); }
      loadInbox();
      loadAccounts();
    },
    async 'acc-remove'(el) {
      const a = (accountList || []).find(x => x.id === el.dataset.id);
      if (!a || !realAdmin()) return;
      const ok = await confirmDialog(`Remove ${a.name}’s account?`, `${a.email} will be signed out and can sign up again. Their player stays in the squad.`, 'Remove', true);
      if (!ok) return;
      try { await api('DELETE', `/api/account/users/${encodeURIComponent(a.id)}`); toast('Account removed.'); } catch (e) { toast(e.message || 'Could not remove it.'); }
      loadAccounts();
    },
    async 'acct-signout'() {
      if (isUser()) await api('POST', '/api/account/logout').catch(() => {});
      session = null;
      saveSession(null);
      acctMe = null;
      showSplash();
    },
    async logout() {
      const ok = await confirmDialog('Log out?', 'You’ll go back to the sign-in screen.', 'Log out');
      if (!ok) return;
      if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
      if (session && session.token) await api('POST', '/api/logout').catch(() => {});
      if (session && session.managerToken) await api('POST', '/api/manager/logout').catch(() => {});
      if (isUser()) await api('POST', '/api/account/logout').catch(() => {});
      session = null;
      saveSession(null);
      writeStore(ME_KEY, null);
      resetView();
      showSplash();
    },
    'toggle-att'(el) {
      const p = findPlayer(el.dataset.player);
      const day = C.days(state).find(d => d.id === el.dataset.day);
      if (!p || !day) return;
      if (day.type === 'match' ? !canPickXi(day) : !isAdmin()) return;
      if (p.att[day.id]) {
        delete p.att[day.id];
      } else {
        if (!C.inTournament(p)) { toast(`${p.name || 'This player'} is Out of the tournament, so can’t be added to ${day.label}.`); return; }
        const n = C.dayStats(state, day).n;
        if (day.type === 'match' && n >= state.settings.maxPerMatch) {
          toast(`${state.settings.maxPerMatch} players already played ${day.label}`);
          return;
        }
        p.att[day.id] = true;
        if (state.twelfth[day.id] === p.id) delete state.twelfth[day.id];
      }
      touchXi(day.id);
    },
    'toggle-twelfth'(el) {
      const p = findPlayer(el.dataset.player);
      const day = el.dataset.day;
      if (!p || !canPickXi(findMatch(day))) return;
      if (state.twelfth[day] === p.id) {
        delete state.twelfth[day];
      } else {
        if (!C.inTournament(p)) { toast(`${p.name || 'This player'} is Out of the tournament.`); return; }
        delete p.att[day];
        state.twelfth[day] = p.id;
      }
      touchXi(day);
    },
    'open-inbox'() {
      if (realAdmin()) { sheet = { type: 'inbox' }; markAdminSeen(); loadInbox(); loadAdminUpdates(); } else { sheet = { type: 'feed' }; markFeedSeen(); loadFeed(); }
      render();
    },
    async 'inbox-approve'(el) {
      if (!liveAdmin()) return;
      // Anything I have changed but not saved goes first, so approving a lineup doesn't clobber it.
      if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
      const path = '/api/manager/lineups/';
      try {
        await api('POST', path + encodeURIComponent(el.dataset.id) + '/approve');
        if (el.dataset.kind === 'lineup') state = await fetchLedger();
        toast('Lineup approved and applied.');
      } catch (e) { toast(e.message || 'Could not approve it.'); }
      await loadInbox();
      render();
    },
    'inbox-decline-open'(el) { declineDraft[el.dataset.key] = ''; render(); },
    'inbox-decline-cancel'(el) { delete declineDraft[el.dataset.key]; render(); },
    async 'inbox-decline-send'(el) {
      if (!realAdmin()) return;
      const key = `${el.dataset.kind}:${el.dataset.id}`;
      const path = '/api/manager/lineups/';
      try {
        await api('POST', path + encodeURIComponent(el.dataset.id) + '/decline', { note: (declineDraft[key] || '').trim() });
        toast('Declined.');
      } catch (e) { toast(e.message || 'Could not decline it.'); }
      delete declineDraft[key];
      await loadInbox();
      render();
    },
    async 'xi-send'(el) {
      if (!isManager()) return;
      const matchId = el.dataset.id;
      const playing = state.players.filter(p => p.att[matchId]).map(p => p.id);
      try {
        await api('POST', '/api/manager/lineups', { matchId, playing, twelfth: state.twelfth[matchId] || '',
          batting: state.battingOrder[matchId] ? batOrderOf(matchId).map(p => p.id) : [] });
        delete xiDirty[matchId];
        await revertMatch(matchId);
        await loadMyLineups();
        toast('Sent to the admin for approval.');
      } catch (e) {
        if (e.status === 403) { await refreshManager(); return; }
        toast(e.message || 'Could not send it.');
      }
    },
    async 'xi-discard'(el) {
      delete xiDirty[el.dataset.id];
      try { await revertMatch(el.dataset.id); } catch { render(); }
    },
    'bat-move'(el) {
      const day = el.dataset.day;
      if (!canPickXi(findMatch(day))) return;
      const order = batOrderOf(day).map(p => p.id);
      const i = order.indexOf(el.dataset.id);
      const j = i + (el.dataset.dir === 'up' ? -1 : 1);
      if (i < 0 || j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j], order[i]];
      state.battingOrder[day] = order;
      touchXi(day);
    },
    'bat-reset'(el) {
      if (!canPickXi(findMatch(el.dataset.day))) return;
      delete state.battingOrder[el.dataset.day];
      touchXi(el.dataset.day);
    },
    async 'announce-xi'(el) {
      if (!isAdmin()) return;
      const m = findMatch(el.dataset.id);
      if (!m || !xiOf(m).length) return;
      const ok = await confirmDialog(`Announce the Playing XI for ${m.label}?`,
        `The ${xiOf(m).length} players${state.twelfth[m.id] ? ' and the 12th man' : ''} show on everyone’s home screen and in See details. Picking a new XI hides it again until you announce.`,
        'Announce');
      if (!ok) return;
      setAnnounced(m.id, true);
      commit();
      toast(`${m.label} Playing XI announced.`);
    },
    async 'unannounce-xi'(el) {
      if (!isAdmin()) return;
      const m = findMatch(el.dataset.id);
      if (!m) return;
      const ok = await confirmDialog(`Hide the Playing XI for ${m.label}?`, 'Players will see the full squad again until you announce.', 'Hide XI');
      if (!ok) return;
      setAnnounced(m.id, false);
      commit();
      toast(`${m.label} Playing XI hidden.`);
    },
    async 'finish-match'(el) {
      if (!isAdmin()) return;
      const d = findMatch(el.dataset.id);
      const m = d && state.matches.find(x => x.id === d.id);
      if (!m) return;
      const stats = C.allStats(state);
      const s = stats[d.id];
      if (!s.n) { toast('Pick the XI first.'); return; }
      const tour = C.tournamentStats(state, stats);
      const parts = [];
      if (tour.fee > 0) parts.push(`League ${fmt(tour.perMatch)} ÷ ${s.payers} = ${fmt(C.round2(tour.perMatch / s.payers))} each`);
      if (s.common > 0) parts.push(`expenses ${fmt(s.common)} ÷ ${s.expPayers} = ${fmt(s.share)} each`);
      C.dayExpenses(state, d.id).forEach(e => {
        const only = C.sharedOf(state, e);
        if (only && C.num(e.amount) > 0) parts.push(`${e.item || 'an expense'} ${fmt(C.num(e.amount))} ÷ ${only.length} chosen players`);
      });
      const ok = await confirmDialog(`Finish ${d.label}?`,
        `${parts.length ? parts.join(', and ') + ' — charged' : 'Charged'} to the ${s.payers} who played${state.twelfth[d.id] ? (d.twelfthShares ? ' (including the 12th man, as you switched on)' : ' (not the 12th man)') : ''}. Balances update straight away; you can reopen it if needed.`,
        'Finish & charge');
      if (!ok) return;
      m.finished = true;
      commit();
      toast(`${d.label} finished — balances updated.`);
    },
    async 'reopen-match'(el) {
      if (!isAdmin()) return;
      const d = findMatch(el.dataset.id);
      const m = d && state.matches.find(x => x.id === d.id);
      if (!m) return;
      const ok = await confirmDialog(`Reopen ${d.label}?`, 'Its league share and expenses come off the XI’s balances until you finish it again.', 'Reopen');
      if (!ok) return;
      m.finished = false;
      commit();
      toast(`${d.label} reopened — not charged until you finish it.`);
    },
    async 'clear-xi'(el) {
      const day = findMatch(el.dataset.id);
      if (!day || !isAdmin()) return;
      const n = state.players.filter(p => p.att[day.id]).length;
      const ok = await confirmDialog(`Clear the XI for ${day.label}?`,
        `Removes the ${n} playing${state.twelfth[day.id] ? ' and the 12th man' : ''}. Until a new XI is picked, this match's league fee${C.dayAmount(state, day.id) > 0 ? ' is split across everyone taking part, and its expenses aren\'t assigned to anyone' : ' is split across everyone taking part'}.`,
        'Clear XI', true);
      if (!ok) return;
      state.players.forEach(p => { delete p.att[day.id]; });
      delete state.twelfth[day.id];
      delete state.battingOrder[day.id];
      setAnnounced(day.id, false);
      commit();
      toast(`${day.label} XI cleared.`);
    },
    async 'random-xi'(el) {
      const day = findMatch(el.dataset.id);
      if (!day || !isAdmin()) return;
      const pool = state.players.filter(C.inTournament);
      if (!pool.length) { toast('No players in the tournament to pick from.'); return; }
      const picked = state.players.some(p => p.att[day.id]) || state.twelfth[day.id];
      if (picked) {
        const ok = await confirmDialog(`Pick a random XI for ${day.label}?`,
          'This replaces who is playing and the 12th man. Any expenses for this match are split among the new XI.', 'Pick at random');
        if (!ok) return;
      }
      const shuffled = shuffle(pool);
      const xi = shuffled.slice(0, state.settings.maxPerMatch);
      state.players.forEach(p => { delete p.att[day.id]; });
      delete state.battingOrder[day.id];
      setAnnounced(day.id, false);   // a new XI isn't public until it's announced again
      xi.forEach(p => { p.att[day.id] = true; });
      if (shuffled[xi.length]) state.twelfth[day.id] = shuffled[xi.length].id; else delete state.twelfth[day.id];
      commit();
      toast(`Picked ${xi.length} players${shuffled[xi.length] ? ` and ${shuffled[xi.length].name} as 12th man` : ''}.`);
    },
    async 'clear-all-xis'() {
      if (!isAdmin()) return;
      const n = xiCount();
      if (!n) return;
      const ok = await confirmDialog('Clear all playing XIs?',
        `Removes the XI, 12th man and batting order from ${n} match${n === 1 ? '' : 'es'}. League fees go back to being split across everyone until new XIs are picked, and match expenses aren’t charged to anyone. Stats stay.`,
        'Clear all XIs', true);
      if (!ok) return;
      state.matches.forEach(m => { state.players.forEach(p => { delete p.att[m.id]; }); });
      state.twelfth = {};
      state.battingOrder = {};
      commit();
      toast(`Playing XIs cleared from ${n} match${n === 1 ? '' : 'es'}.`);
    },
    async 'clear-all-stats'() {
      if (!isAdmin()) return;
      const n = statCount();
      if (!n) return;
      const matchesWithStats = Object.keys(state.stats).filter(m => Object.keys(state.stats[m]).length).length;
      const ok = await confirmDialog('Clear all stats?',
        `Removes ${n} player stat${n === 1 ? '' : 's'} across ${matchesWithStats} match${matchesWithStats === 1 ? '' : 'es'} — batting, bowling, extras and fielding. Players, matches and money aren’t affected.`,
        'Clear all stats', true);
      if (!ok) return;
      state.stats = {};
      commit();
      toast('All stats cleared.');
    },
    async 'tfa-start'() {
      try {
        const r = await api('POST', '/api/2fa/setup');
        let qr = '';
        try {
          await loadQrLib();
          const q = window.qrcode(0, 'M');
          q.addData(r.uri);
          q.make();
          qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
        } catch { /* the manual key and link still work */ }
        tfaSetup = { ...r, qr };
        tfaDraft.code = '';
        render();
      } catch { toast('Could not start setup. Try again.'); }
    },
    'tfa-cancel'() { tfaSetup = null; render(); },
    async 'tfa-confirm'() {
      try {
        const r = await api('POST', '/api/2fa/confirm', { code: tfaDraft.code.replace(/\s/g, ''), label: deviceLabel() });
        writeStore(DEVICE_KEY, r.device);
        tfaCodes = r.recoveryCodes;
        tfaSetup = null;
        tfaDraft.code = '';
        render();
        loadTfa();
      } catch (e) { toast(e.message || 'That code didn’t match.'); }
    },
    'tfa-copy'() { copyText('Red Falcons admin recovery codes\n' + tfaCodes.join('\n')); },
    'tfa-done'() { tfaCodes = null; render(); },
    async 'tfa-revoke'(el) {
      const current = el.dataset.current === 'true';
      const ok = await confirmDialog('Stop trusting this browser?', current
        ? 'This browser will ask for a code next time you sign in as admin.'
        : 'That browser will need a code next time it signs in as admin.', 'Stop trusting', true);
      if (!ok) return;
      try {
        await api('DELETE', '/api/2fa/devices/' + encodeURIComponent(el.dataset.id));
        if (current) writeStore(DEVICE_KEY, null);
      } catch { toast('Could not do that.'); }
      loadTfa();
    },
    async 'tfa-disable'() {
      const ok = await confirmDialog('Turn two-factor off?', 'Signing in as admin will only need the admin key again. Trusted browsers and recovery codes are removed.', 'Turn off', true);
      if (!ok) return;
      try {
        await api('POST', '/api/2fa/disable', { code: tfaDraft.off.replace(/\s/g, '') });
        tfaDraft.off = '';
        writeStore(DEVICE_KEY, null);
        toast('Two-factor is off.');
      } catch (e) { toast(e.message || 'That code didn’t work.'); }
      loadTfa();
    },
    'push-on'() { enablePush(); },
    'push-dismiss'() { writeStore(PUSH_PROMPT_KEY, 1); render(); },
    'push-off'() { disablePush(); },
    'push-template'(el) { pushDraft.title = el.dataset.title; pushDraft.body = el.dataset.body; render(); },
    async 'push-send'(el) {
      if (!liveAdmin() || !pushDraft.body.trim()) return;
      const aud = pushAudience();
      if (aud.ids && !aud.ids.length) { toast('Nobody to send to.'); return; }
      el.disabled = true;
      try {
        const r = await api('POST', '/api/push/send', { title: pushDraft.title, body: pushDraft.body, playerIds: aud.ids });
        toast(r.devices ? `Sent to ${r.devices} device${r.devices === 1 ? '' : 's'}.` : 'No one in that group has notifications on yet.');
        if (r.devices) { pushDraft.body = ''; render(); }
      } catch {
        toast('Could not send. Try again.');
      } finally {
        el.disabled = false;
      }
    },
    'open-season'(el) { seasonMenu = false; if (archive && archive.id === el.dataset.id) { sheet = null; render(); } else openSeason(el.dataset.id); },
    'leave-season'() { seasonMenu = false; if (!archive) { sheet = null; render(); } else leaveSeason(); },
    'open-seasons'() { seasonMenu = !seasonMenu; render(); },
    'toggle-add'() { addMenu = !addMenu; render(); },
    'open-more'() { moreMenu = !moreMenu; seasonMenu = false; render(); },
    lang() { I18N.toggle(); },
    async 'season-all-stats'() {
      seasonMenu = false;
      if (archive) await leaveSeason();
      statsAll = true;
      tab = 'stats';
      render();
      animateView();
    },
    'ns-format'(el) { if (nsForm) { nsForm.ballsPerOver = +el.dataset.v; render(); } },
    'ns-all'() { if (nsForm) { state.players.forEach(p => nsForm.keep.add(p.id)); render(); } },
    'ns-none'() { if (nsForm) { nsForm.keep.clear(); render(); } },
    'ns-keep'(el) { if (!nsForm) return; const id = el.dataset.id; nsForm.keep.has(id) ? nsForm.keep.delete(id) : nsForm.keep.add(id); render(); },
    'ns-start'() { startNewSeason(); },
    'past-pick'(el) { const id = el.dataset.id; pastPick.has(id) ? pastPick.delete(id) : pastPick.add(id); render(); },
    'past-pick-all'() { (pastPlayers || []).forEach(x => pastPick.add(x.player.id)); render(); },
    'past-pick-none'() { pastPick.clear(); render(); },
    'past-add-picked'() { if (liveAdmin()) addPastPlayers([...pastPick]); },
    async 'save-league-url'() {
      if (!isAdmin() || leagueDraft === null) return;
      const v = leagueDraft.trim();
      if (v && !LEAGUE_PAGE.test(v)) { toast('Paste the tournament’s page link from zooter.live.'); return; }
      state.settings.leagueUrl = v;
      leagueDraft = null;
      commit();
      clearTimeout(saveTimer);
      await flushSave();
      resetLeague();
      toast(v ? 'Saved. The league is read from this page at the next update, or tap refresh on the Tournament tab.' : 'The tournament page is cleared.');
    },
    async 'archive-season'() {
      if (!isAdmin()) return;
      const name = (seasonDraft === null ? seasonName() : seasonDraft).trim() || seasonName();
      try {
        await archiveSeason(name);
        seasonDraft = null;
        render();
        toast(`“${name}” saved to the archive. The current season carries on.`);
      } catch {
        toast('Could not archive the season. Try again.');
      }
    },
    async 'delete-season'(el) {
      if (!isAdmin()) return;
      const x = (seasons || []).find(s => s.id === el.dataset.id);
      if (!x) return;
      const ok = await confirmDialog(`Delete “${x.name}”?`, 'This archived season is removed for good.', 'Delete', true);
      if (!ok) return;
      try { await api('DELETE', '/api/seasons/' + encodeURIComponent(x.id)); } catch { toast('Could not delete it.'); }
      await loadSeasons();
    },
    'set-jump'(el) {
      const target = document.getElementById('set-' + el.dataset.id);
      // On phones the section menu sticks under the header, so leave room for both.
      const offset = window.innerWidth <= 960 ? 140 : 90;
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
    },
    'set-admin-fixtures'() {
      if (!isAdmin()) return;
      state.settings.adminShowFixtures = !state.settings.adminShowFixtures;
      commit();
      toast(`Fixtures calendar is now ${state.settings.adminShowFixtures ? 'shown' : 'hidden'} on your Home.`);
    },
    'set-summary-card'(el) {
      const key = el.dataset.key;
      if (!isAdmin() || !['showNextMatch', 'showFixtures'].includes(key)) return;
      state.settings[key] = !state.settings[key];
      commit();
      toast(`${key === 'showNextMatch' ? 'Next match card' : 'Fixtures calendar'} is now ${state.settings[key] ? 'shown to players' : 'hidden from players'}.`);
    },
    'set-tab-visibility'(el) {
      if (!isAdmin()) return;
      const key = el.dataset.key;
      if (key !== 'statsVisibility' && key !== 'daysVisibility') return;
      state.settings[key] = state.settings[key] === 'all' ? 'admin' : 'all';
      commit();
      const name = key === 'daysVisibility' ? 'Days' : 'Stats';
      toast(state.settings[key] === 'all' ? `Players can now see the ${name} tab.` : `${name} is now admin only.`);
    },
    async 'random-stats'(el) {
      const d = findMatch(el.dataset.id);
      if (!d || !isAdmin()) return;
      const has = Object.keys(state.stats[d.id] || {}).length > 0;
      if (has) {
        const ok = await confirmDialog(`Random stats for ${d.label}?`, 'This replaces every stat already entered for this match.', 'Replace with random', true);
        if (!ok) return;
      }
      state.stats[d.id] = randomStats(d.id);
      commit();
      toast(`${d.label}: random stats added.`);
    },
    'set-access'(el) {
      if (!isAdmin()) return;
      state.settings.viewerAccess = el.dataset.access === 'own' ? 'own' : 'all';
      commit();
    },
    async 'install-app'() {
      if (!installPrompt) return;
      // The browser's prompt can only be shown once; it offers a fresh one later if dismissed.
      const prompt = installPrompt;
      installPrompt = null;
      prompt.prompt();
      await prompt.userChoice.catch(() => null);
      render();
    },
    'hpl-match'(el) { sheet = { type: 'hpl-match', id: el.dataset.id }; render(); },
    'contrib-view'(el) { contribView = el.dataset.id; render(); },
    'hpl-view'(el) { hplView = el.dataset.id; render(); },
    'tour-view'(el) { tourView = el.dataset.id; render(); },
    'hpl-team'(el) {
      sheet = { type: 'hpl-team', team: el.dataset.team, logo: el.dataset.logo };
      squadDraft = null;
      render();
      loadSquads();
    },
    'squad-edit'() {
      if (!liveAdmin() || !sheet || sheet.type !== 'hpl-team') return;
      const saved = (hplSquads || []).find(s => s.key === teamKey(sheet.team));
      squadDraft = saved ? saved.players.join('\n') : '';
      render();
    },
    'squad-cancel'() { squadDraft = null; render(); },
    async 'squad-save'(el) {
      if (!liveAdmin() || squadDraft === null || !sheet) return;
      const players = squadDraft.split('\n').map(x => x.trim()).filter(Boolean);
      el.disabled = true;
      try {
        await api('PUT', '/api/hpl/squads', { team: titleCase(sheet.team), players });
        squadDraft = null;
        toast(players.length ? `Squad saved — ${players.length} players.` : 'Squad removed.');
        await loadSquads();
      } catch (e) {
        toast(e.message || 'Could not save the squad.');
        el.disabled = false;
      }
    },
    async 'hpl-refresh'() {
      if (!liveAdmin() || hplRefreshing) return;
      hplRefreshing = true;
      render();
      try {
        // Anything I have changed but not saved goes first, so the imported stats don't clash with it.
        if (saveTimer) { clearTimeout(saveTimer); await flushSave(); }
        const r = await api('POST', '/api/hpl/refresh');
        if (r.available) hpl = r;
        scorecardReport = r.scorecards || [];
        const done = scorecardReport.filter(c => c.status === 'imported'), bad = scorecardReport.filter(c => c.status === 'failed');
        if (done.length) state = await fetchLedger();
        let msg = r.fetchOk === false ? `Couldn’t reach ${leagueSite()} — showing the last results.` : r.refreshed ? `League updated from ${leagueSite()}.` : 'Already up to date.';
        if (done.length) msg += ` Scorecard stats imported for ${done.length} match${done.length === 1 ? '' : 'es'}.`;
        if (bad.length) msg += ' A scorecard couldn’t be read — details are under the table.';
        toast(msg);
      } catch {
        toast('Couldn’t refresh the league.');
      } finally {
        hplRefreshing = false;
        render();
      }
    },
    'news-new'() { if (!liveAdmin()) return; newsDraft = { id: null, title: '', tag: '', body: '', pinned: false }; render(); },
    'news-edit'(el) {
      const n = (news || []).find(x => x.id === el.dataset.id);
      if (!n || !isAdmin()) return;
      newsDraft = { id: n.id, title: n.title, tag: n.tag, body: n.body, pinned: n.pinned };
      render();
    },
    async 'news-share'(el) {
      const n = (news || []).find(x => x.id === el.dataset.id);
      if (!n) return;
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        let photo = null;
        const pl = newsPlayer(n);
        if (pl) {
          try { photo = await createImageBitmap(await (await fetch(photoUrl(pl))).blob()); } catch { /* picture without the photo */ }
        }
        showImageDialog(await window.RFBalanceImage.renderNews({
          photo, title: n.title, tag: n.tag, body: n.body, link: location.host, logoSrc: 'img/logo.jpeg',
          dateText: new Date(n.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
        }), {
          title: 'Share news', alt: n.title, shareTitle: n.title,
          fileName: () => `red-falcons-news-${today()}.png`
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    'news-cancel'() { newsDraft = null; render(); },
    async 'news-pin'(el) {
      const n = (news || []).find(x => x.id === el.dataset.id);
      if (!n || !isAdmin()) return;
      el.disabled = true;
      try {
        await api('PUT', '/api/news/' + encodeURIComponent(n.id) + '/pin', { pinned: !n.pinned });
        toast(n.pinned ? 'Unpinned.' : 'Pinned to the top.');
        await loadNews();
      } catch (e) {
        toast(e.message || 'Could not change that.');
        el.disabled = false;
      }
    },
    async 'news-generate'() {
      if (!isAdmin() || !newsDraft || newsDraft.generating) return;
      const d = newsDraft;
      if (!(d.brief || '').trim()) { toast('Say what the news is for first.'); return; }
      if ((d.title.trim() || d.body.trim()) && !(await confirmDialog('Replace what’s written?', 'The new draft takes the place of the title, tag and text below.', 'Replace'))) return;
      d.generating = true;
      render();
      try {
        const r = await api('POST', '/api/news/draft', { brief: d.brief });
        if (newsDraft === d) Object.assign(d, { title: r.title || '', tag: r.tag || d.tag, body: r.body || '' });
        toast('Draft written. Check it before you publish.');
      } catch (e) {
        toast(e.message || 'Couldn’t write a draft.');
      } finally {
        d.generating = false;
        if (newsDraft === d) render();
      }
    },
    async 'news-save'(el) {
      if (!isAdmin() || !newsDraft) return;
      const d = newsDraft;
      if (!d.title.trim() || !d.body.trim()) { toast('Add a title and some text.'); return; }
      el.disabled = true;
      try {
        await api(d.id ? 'PUT' : 'POST', '/api/news' + (d.id ? '/' + encodeURIComponent(d.id) : ''), { title: d.title, tag: d.tag, body: d.body, pinned: d.pinned });
        newsDraft = null;
        toast(d.id ? 'News updated.' : 'News published.');
        await loadNews();
      } catch (e) {
        toast(e.message || 'Could not save the news.');
        el.disabled = false;
      }
    },
    async 'news-delete'(el) {
      const n = (news || []).find(x => x.id === el.dataset.id);
      if (!n || !isAdmin()) return;
      const ok = await confirmDialog('Delete this news?', `“${n.title}” will be removed for everyone.`, 'Delete', true);
      if (!ok) return;
      try { await api('DELETE', '/api/news/' + encodeURIComponent(n.id)); toast('News deleted.'); } catch { toast('Could not delete it.'); }
      await loadNews();
    },
    'stat-fold'(el) {
      const m = el.dataset.m, pid = el.dataset.p;
      const ids = ((readStore(STATS_FOLD_KEY) || {})[m] || []).filter(x => x !== pid);
      if (!statFolded(m, pid)) ids.push(pid);
      setStatFolded(m, ids);
      render();
    },
    'stat-fold-all'(el) {
      const m = el.dataset.m;
      const ids = battingOrderOf(m).map(p => p.id).concat(state.twelfth[m] ? [state.twelfth[m]] : []);
      setStatFolded(m, el.dataset.mode === 'fold' ? ids : []);
      render();
    },
    'stats-sel'(el) { statsSel = el.dataset.id; render(); },
    'stats-season'(el) {
      statsAll = false;
      const id = el.dataset.id;
      if (!id) { if (archive) leaveSeason(); else render(); }
      else if (!archive || archive.id !== id) openSeason(id);
      else render();
    },
    'stats-all'() { statsAll = true; render(); },
    'stat-step'(el) {
      if (!isAdmin()) return;
      const e = statEntry(el.dataset.m, el.dataset.p);
      const d = parseInt(el.dataset.d, 10);
      const k = el.dataset.k;
      if (e[k] + d < 0) return;
      e[k] += d;
      // A scoring shot is a ball faced, so live scoring only needs one tap.
      if (['ones', 'twos', 'threes', 'fours', 'sixes'].includes(k)) e.balls = Math.max(0, e.balls + d);
      commit();
    },
    'twelfth-shares'(el) {
      if (!isAdmin()) return;
      const m = state.matches.find(x => x.id === el.dataset.id);
      if (!m) return;
      m.twelfthShares = !m.twelfthShares;
      commit();
      toast(m.twelfthShares ? 'The 12th man now shares this match’s expenses.' : 'The 12th man no longer shares this match’s expenses.');
    },
    'extras-step'(el) {
      if (!isAdmin()) return;
      const m = state.matches.find(x => x.id === el.dataset.m);
      if (!m) return;
      const ex = extrasOfMatch(m);
      ex[el.dataset.k] = Math.max(0, Math.min(999, ex[el.dataset.k] + Number(el.dataset.d)));
      m.extras = ex.b + ex.lb + ex.w + ex.nb ? `${ex.b},${ex.lb},${ex.w},${ex.nb}` : '';
      commit();
    },
    'stat-out'(el) {
      if (!isAdmin()) return;
      const e = statEntry(el.dataset.m, el.dataset.p);
      e.out = !e.out;
      if (!e.out) Object.assign(e, { dismissal: '', bowler: '', fielder: '', fowScore: null, fowOver: '' });
      commit();
    },
    'set-theme'(el) {
      writeStore(THEME_KEY, el.dataset.theme);
      applyTheme(el.dataset.theme);
      render();
    },
    'fold-league'() {
      const folded = readStore(COLLAPSED_KEY) || {};
      folded.leagueOpen = !folded.leagueOpen;
      writeStore(COLLAPSED_KEY, folded);
      render();
    },
    'fold-group'(el) {
      const folded = readStore(COLLAPSED_KEY) || {};
      folded[el.dataset.type] = !folded[el.dataset.type];
      writeStore(COLLAPSED_KEY, folded);
      render();
    },
    'add-match'() {
      if (!isAdmin()) return;
      const folded = readStore(COLLAPSED_KEY) || {};
      if (folded.match) { folded.match = false; writeStore(COLLAPSED_KEY, folded); }
      const id = 'm' + rid();
      state.matches.push({ id, date: today(), time: '', opponent: '', venue: '', finished: false, announced: false });
      sheet = { type: 'day', dayId: id };
      commit();
      toast(`Match ${realMatchCount()} added — set its date and opponent.`);
    },
    // Five generated matches, each with a random playing XI, 12th man and stats, to try the app out.
    // They are flagged as test matches: never charged, kept apart, and removed in one go.
    async 'add-test-matches'() {
      if (!isAdmin()) return;
      const pool = state.players.filter(C.inTournament);
      if (pool.length < 5) { toast('Add at least 5 players taking part in the league first.'); return; }
      const old = state.matches.filter(m => m.test).length;
      const ok = await confirmDialog('Add 5 test matches?',
        `${old ? `The ${old} test matches already here are replaced. ` : ''}Each gets a random playing XI, 12th man and random stats. They never change anyone’s balance or the league fee, and you can delete them all with one button.`,
        'Add test matches');
      if (!ok) return;
      dropMatches(state.matches.filter(m => m.test).map(m => m.id));
      const folded = readStore(COLLAPSED_KEY) || {};
      if (folded.test) { folded.test = false; writeStore(COLLAPSED_KEY, folded); }
      for (let i = 0; i < 5; i++) {
        const id = 'x' + rid();
        const when = new Date(Date.now() - (5 - i) * 7 * 86400000).toLocaleDateString('en-CA');
        state.matches.push({ id, date: when, opponent: `Test XI ${i + 1}`, venue: 'Test ground', finished: false, test: true });
        const shuffled = shuffle(pool);
        const xi = shuffled.slice(0, state.settings.maxPerMatch);
        xi.forEach(p => { p.att[id] = true; });
        if (shuffled[xi.length]) state.twelfth[id] = shuffled[xi.length].id;
        state.stats[id] = randomStats(id);
      }
      commit();
      toast('5 test matches added, with random XIs and stats.');
    },
    async 'remove-test-matches'() {
      if (!isAdmin()) return;
      const ids = state.matches.filter(m => m.test).map(m => m.id);
      if (!ids.length) return;
      const ok = await confirmDialog(`Delete all ${ids.length} test matches?`, 'Their playing XIs, 12th men, batting orders and stats are removed. Real matches and money are not touched.', 'Delete test matches', true);
      if (!ok) return;
      dropMatches(ids);
      commit();
      toast('Test matches deleted.');
    },
    async 'remove-match'(el) {
      const day = findMatch(el.dataset.id);
      if (!day) return;
      const ok = await confirmDialog(`Remove ${day.label}?`, 'Its XI, 12th man, batting order and expenses will be removed. Later matches are renumbered.', 'Remove', true);
      if (!ok) return;
      state.matches = state.matches.filter(m => m.id !== day.id);
      delete state.expenses[day.id];
      delete state.twelfth[day.id];
      delete state.battingOrder[day.id];
      delete state.stats[day.id];
      state.players.forEach(p => { delete p.att[day.id]; });
      if (sheet && sheet.dayId === day.id) sheet = null;
      commit();
    },
    'add-training'() {
      if (!isAdmin()) return;
      const id = 't' + rid();
      state.trainings.push({ id, desc: '' });
      sheet = { type: 'day', dayId: id };
      commit();
      toast(`Training ${state.trainings.length} added.`);
    },
    async 'remove-training'(el) {
      const idx = state.trainings.findIndex(t => t.id === el.dataset.id);
      if (idx < 0) return;
      const ok = await confirmDialog(`Remove Training ${idx + 1}?`, 'Its expenses and attendance will be removed.', 'Remove', true);
      if (!ok) return;
      const id = state.trainings[idx].id;
      state.trainings.splice(idx, 1);
      delete state.expenses[id];
      state.players.forEach(p => { delete p.att[id]; });
      if (sheet && sheet.dayId === id) sheet = null;
      commit();
    },
    'add-players'() {
      const ta = $('#add-names');
      const names = ta.value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      if (!names.length) { toast('Type or paste at least one name.'); return; }
      names.forEach(name => state.players.push({ id: rid(), name, role: '', tournament: true, att: {}, payments: [], phone: '' }));
      draftNames = '';
      commit();
      toast(`${names.length} player${names.length === 1 ? '' : 's'} added.`);
    },
    async 'remove-player'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p) return;
      const bought = Object.values(state.expenses).flat().filter(e => e.paidBy === p.id).length;
      const ok = await confirmDialog(`Remove ${p.name || 'this player'}?`,
        'Their attendance, payments and stats will be removed.' + (bought ? ` ${bought} item${bought === 1 ? '' : 's'} they paid for will be marked as paid by the team fund.` : ''),
        'Remove', true);
      if (!ok) return;
      state.players = state.players.filter(x => x.id !== p.id);
      Object.keys(state.twelfth).forEach(m => { if (state.twelfth[m] === p.id) delete state.twelfth[m]; });
      Object.values(state.stats).forEach(byPlayer => { delete byPlayer[p.id]; });
      Object.values(state.expenses).forEach(list => list.forEach(e => { if (e.paidBy === p.id) e.paidBy = ''; }));
      commit();
    },
    export() { exportBackup(); },
    import() { $('#import-file').click(); },
    'new-series'() { seasonMenu = false; if (liveAdmin()) openNewSeason(); },
    async 'clear-all'() {
      const ok = await confirmDialog('Clear everything?', 'This removes all players, trainings, expenses, the tournament fee and payments. Save a backup first if you might need it.', 'Clear all', true);
      if (!ok) return;
      const settings = state.settings;
      state = { ...emptyState(), settings };
      sheet = null;
      commit();
      toast('All data cleared.');
    },
    'toggle-roundup'() { state.settings.roundUp = !state.settings.roundUp; commit(); },
    'toggle-shirts'() {
      if (!isAdmin()) return;
      state.settings.shirts = !state.settings.shirts;
      commit();
      toast(state.settings.shirts ? 'Shirts & kit are back on.' : 'Shirts & kit are hidden everywhere.');
    },
    'toggle-tournament'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p || !isAdmin()) return;
      p.tournament = !C.inTournament(p);
      commit();
    },
    async 'divide-off-all'() {
      if (!isAdmin()) return;
      const n = state.players.filter(C.dividesMoney).length;
      if (!n) return;
      const ok = await confirmDialog('Turn off Divide money for everyone?', `${n} player${n === 1 ? '' : 's'} will no longer share the league fee equally. The fee is then charged per match, to the Playing XI of each finished match.`, 'Turn off');
      if (!ok) return;
      state.players.forEach(p => { p.divide = false; });
      commit();
    },
    'toggle-divide'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p || !isAdmin()) return;
      p.divide = !C.dividesMoney(p);
      commit();
    },
    'toggle-shirt'(el) {
      const p = findPlayer(el.dataset.id);
      if (!p || !isAdmin()) return;
      p.shirt = !C.inShirt(p);
      if (!p.shirt) {
        // Leaving the shirt orders takes the player off every shirt order they were on.
        let was = 0;
        C.charges(state).filter(isShirtCharge).forEach(c => {
          if (c.players.includes(p.id)) was += 1;
          c.players = c.players.filter(id => id !== p.id);
          c.received = (c.received || []).filter(id => id !== p.id);
        });
        toast(`${p.name || 'This player'} is left out of the shirt orders${was ? ` and taken off ${was} order${was === 1 ? '' : 's'}` : ''}.`);
      }
      commit();
    },
    'add-payment'(el) {
      const list = paymentsOf(el.dataset.id);
      if (!list || !isAdmin()) return;
      const x = { id: rid(), date: today(), amount: '', method: el.dataset.id === MGMT || el.dataset.id === SHIRT ? 'Bank transfer' : 'Cash', note: '' };
      if (el.dataset.refund) {
        // Paying back a player in credit: start from what they are owed, so their balance comes to zero.
        const net = C.playerCalc(state, findPlayer(el.dataset.id), null, fmt).net;
        Object.assign(x, { refund: true, amount: net > 0 ? String(net) : '', note: 'Paid back' });
      }
      list.push(x);
      commit();
      const target = document.querySelector(`[data-focus="pya-${x.id}"]`);
      if (target) target.focus();
    },
    async 'remove-payment'(el) {
      const owner = el.dataset.player;
      const list = paymentsOf(owner);
      const x = list && list.find(y => y.id === el.dataset.id);
      if (!x) return;
      if (C.num(x.amount) > 0) {
        const whose = owner === MGMT ? 'the payments to management' : owner === SHIRT ? 'the payments to the shirt maker' : `${findPlayer(owner).name}'s payments`;
        const ok = await confirmDialog(x.refund ? 'Remove this pay back?' : 'Remove this payment?', `${fmt(C.num(x.amount))}${x.date ? ' on ' + formatDate(x.date) : ''} will be removed from ${whose}.`, 'Remove', true);
        if (!ok) return;
      }
      list.splice(list.indexOf(x), 1);
      commit();
    },
    'share-player'(el) { const p = findPlayer(el.dataset.id); if (p) openWhatsApp(playerMessage(p), p.phone); },
    'copy-player'(el) { const p = findPlayer(el.dataset.id); if (p) copyText(playerMessage(p)); },
    async 'share-dues'(el) {
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await duesImage(), DUES_IMAGE);
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-image'(el) {
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await balanceImage());
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-contrib-pdf'(el) {
      if (!isAdmin()) return;
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating PDF…';
      try {
        const blob = await contribPdf();
        const file = new File([blob], `red-falcons-contributions-${today()}.pdf`, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: 'Red Falcons contributions' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        toast('PDF downloaded — send it on WhatsApp.');
      } catch (e) {
        toast('Could not create the PDF. Check your internet connection and try again.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-contrib'(el) {
      if (!isAdmin()) return;
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await contribImage(), {
          title: 'Contributions picture', alt: 'Contributions per match', shareTitle: 'Red Falcons contributions',
          fileName: () => `red-falcons-contributions-${today()}.png`
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-awards'(el) {
      if (!isAdmin()) return;
      const awards = seasonAwards();
      if (!awards.length) { toast('No awards yet.'); return; }
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await window.RFBalanceImage.renderAwards({
          awards, leagueName: leagueName(), link: location.host, logoSrc: 'img/logo.jpeg',
          dateText: 'Updated ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
        }), {
          title: 'Season awards', alt: 'Red Falcons season awards', shareTitle: 'Red Falcons season awards',
          fileName: () => `red-falcons-awards-${today()}.png`
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-squad'(el) {
      if (!isAdmin()) return;
      if (!state.players.filter(C.inTournament).length) { toast('There are no players in the squad yet.'); return; }
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await squadImage(), {
          title: 'Squad list for management', alt: 'Red Falcons squad list', shareTitle: 'Red Falcons squad list',
          fileName: () => `red-falcons-squad-${today()}.png`
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-squad-icons'(el) {
      if (!isAdmin()) return;
      if (!state.players.filter(C.inTournament).length) { toast('There are no players in the squad yet.'); return; }
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        showImageDialog(await squadIconsImage(), {
          title: 'Squad picture', alt: 'Red Falcons squad with player roles', shareTitle: 'Red Falcons squad',
          fileName: () => `red-falcons-squad-roles-${today()}.png`
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    async 'share-xi'(el) {
      const day = C.days(state).find(d => d.id === el.dataset.id);
      if (!day) return;
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        const details = { opponent: day.opponent, when: [formatMatchDate(day.date), fmtClock(day.time)].filter(Boolean).join(' · '),
          venue: day.venue, report: reportTime(day.time) };
        showImageDialog(await xiImage(day, details), {
          title: `${day.label} · Playing XI`, alt: `${day.label} Playing XI`, shareTitle: `Red Falcons · ${day.label} Playing XI`,
          fileName: () => `red-falcons-${day.short.toLowerCase()}-playing-xi.png`,
          fields: XI_FIELDS.map(f => ({ ...f, value: details[f.key] })), redraw: values => xiImage(day, values)
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    // For the whole team: the 12 in a random order, without the batting order.
    async 'share-xii'(el) {
      const day = C.days(state).find(d => d.id === el.dataset.id);
      if (!day) return;
      const label = el.innerHTML;
      el.disabled = true;
      el.textContent = 'Creating…';
      try {
        const players = playingXII(day.id); // shuffled once, so typing details doesn't reshuffle
        const draw = details => window.RFBalanceImage.renderXI({
          matchLabel: day.label, leagueName: leagueName(), ...details,
          players, unordered: true, link: location.host, logoSrc: 'img/logo.jpeg'
        });
        const details = { opponent: day.opponent, when: [formatMatchDate(day.date), fmtClock(day.time)].filter(Boolean).join(' · '),
          venue: day.venue, report: reportTime(day.time) };
        showImageDialog(await draw(details), {
          title: `${day.label} · Playing XII`, alt: `${day.label} Playing XII`, shareTitle: `Red Falcons · ${day.label} Playing XII`,
          fileName: () => `red-falcons-${day.short.toLowerCase()}-playing-xii.png`,
          fields: XI_FIELDS.map(f => ({ ...f, value: details[f.key] })), redraw: draw
        });
      } catch (e) {
        toast('Could not create the picture.');
      } finally {
        el.disabled = false;
        el.innerHTML = label;
      }
    },
    'add-expense'(el) {
      if (!isAdmin()) return;
      const day = el.dataset.day;
      const e = { id: rid(), item: el.dataset.item || '', amount: '', paidBy: '' };
      (state.expenses[day] = state.expenses[day] || []).push(e);
      commit();
      // Jump to the field that still needs filling in.
      const target = document.querySelector(`[data-focus="${e.item ? 'exa' : 'exi'}-${e.id}"]`);
      if (target) target.focus();
    },
    'exp-share-open'(el) { if (!isAdmin()) return; expPicker = expPicker === el.dataset.id ? null : el.dataset.id; render(); },
    'exp-share-toggle'(el) {
      const e = findExpense(el);
      if (!e || !isAdmin()) return;
      const set = new Set(C.sharedOf(state, e) || []);
      set.has(el.dataset.player) ? set.delete(el.dataset.player) : set.add(el.dataset.player);
      e.sharedBy = state.players.map(p => p.id).filter(id => set.has(id));
      commit();
    },
    'exp-share-set'(el) {
      const e = findExpense(el);
      if (!e || !isAdmin()) return;
      e.sharedBy = el.dataset.who === 'xi' ? state.players.filter(p => C.pays(state, p, el.dataset.day)).map(p => p.id) : [];
      commit();
    },
    'add-charge'(el) {
      if (!isAdmin()) return;
      const x = { id: rid(), title: el.dataset.title || '', amount: '', players: [], received: [] };
      (state.charges = state.charges || []).push(x);
      chargePicker = x.id;
      commit();
      const target = document.querySelector(`[data-focus="${x.title ? 'cha' : 'cht'}-${x.id}"]`);
      if (target) target.focus();
    },
    'charge-open'(el) { if (!isAdmin()) return; chargePicker = chargePicker === el.dataset.id ? null : el.dataset.id; render(); },
    'charge-toggle'(el) {
      const x = findCharge(el);
      if (!x || !isAdmin()) return;
      const set = new Set(x.players);
      set.has(el.dataset.player) ? set.delete(el.dataset.player) : set.add(el.dataset.player);
      x.players = state.players.map(p => p.id).filter(id => set.has(id));
      x.received = (x.received || []).filter(id => set.has(id));
      commit();
    },
    'charge-set'(el) {
      const x = findCharge(el);
      if (!x || !isAdmin()) return;
      // "Whole squad" on a shirt order leaves out the players switched off for shirts.
      x.players = el.dataset.who === 'squad' ? state.players.filter(p => C.inTournament(p) && (!isShirtCharge(x) || C.inShirt(p))).map(p => p.id) : [];
      x.received = (x.received || []).filter(id => x.players.includes(id));
      commit();
    },
    'charge-received'(el) {
      const x = findCharge(el);
      if (!x || !isAdmin() || !x.players.includes(el.dataset.player)) return;
      const set = new Set(x.received || []);
      set.has(el.dataset.player) ? set.delete(el.dataset.player) : set.add(el.dataset.player);
      x.received = x.players.filter(id => set.has(id));
      commit();
    },
    async 'remove-charge'(el) {
      const x = findCharge(el);
      if (!x || !isAdmin()) return;
      if (x.players.length && C.num(x.amount) > 0) {
        const ok = await confirmDialog('Remove this charge?', `${x.title || 'This charge'} (${fmt(C.chargeTotal(state, x))}) will come off ${x.players.length} player${x.players.length === 1 ? '' : 's'}' balances.`, 'Remove', true);
        if (!ok) return;
      }
      state.charges = state.charges.filter(y => y.id !== x.id);
      commit();
    },
    'remove-expense'(el) {
      const list = state.expenses[el.dataset.day];
      if (!list) return;
      state.expenses[el.dataset.day] = list.filter(e => e.id !== el.dataset.id);
      if (!state.expenses[el.dataset.day].length) delete state.expenses[el.dataset.day];
      commit();
    }
  };

  const inputs = {
    'p-bat'(el) { const p = findPlayer(el.dataset.id); if (p) p.battingHand = el.value; },
    'p-bowl-arm'(el) { const p = findPlayer(el.dataset.id); if (p) p.bowlingArm = el.value; },
    'p-bowl-style'(el) { const p = findPlayer(el.dataset.id); if (p) p.bowlingStyle = el.value; },
    'shirt-size-set'(el) { const p = findPlayer(el.dataset.id); if (p) p.shirtSize = el.value; },
    'p-jersey-name'(el) { const p = findPlayer(el.dataset.id); if (p) p.jerseyName = el.value.slice(0, 24); },
    'p-jersey'(el) { el.value = el.value.replace(/\D/g, '').slice(0, 3); const p = findPlayer(el.dataset.id); if (p) p.jersey = el.value; },
    'training-desc'(el) { const t = state.trainings.find(x => x.id === el.dataset.id); if (t) t.desc = el.value; },
    'charge-title'(el) { const x = findCharge(el); if (x) x.title = el.value; },
    'charge-amount'(el) { el.value = cleanNumber(el.value); const x = findCharge(el); if (x) x.amount = el.value; },
    'exp-item'(el) { const e = findExpense(el); if (e) e.item = el.value; },
    'exp-amount'(el) { el.value = cleanNumber(el.value); const e = findExpense(el); if (e) e.amount = el.value; },
    'exp-paidby'(el) { const e = findExpense(el); if (e) e.paidBy = el.value; },
    'tournament-fee'(el) { el.value = cleanNumber(el.value); state.tournament.fee = el.value; },
    'tournament-name'(el) { state.tournament.name = el.value; },
    'stat-how'(el) {
      const e = statEntry(el.dataset.m, el.dataset.p);
      const k = el.dataset.k;
      if (k === 'fowScore') {
        el.value = el.value.replace(/\D/g, '').slice(0, 3);
        e.fowScore = el.value === '' ? null : parseInt(el.value, 10);
      } else {
        e[k] = el.value.slice(0, k === 'fowOver' ? 8 : 40);
      }
    },
    stat(el) {
      el.value = el.value.replace(/\D/g, '').slice(0, 3);
      statEntry(el.dataset.m, el.dataset.p)[el.dataset.k] = parseInt(el.value, 10) || 0;
    },
    'tournament-matches'(el) {
      el.value = el.value.replace(/\D/g, '').slice(0, 2);
      const n = parseInt(el.value, 10);
      if (n > 0) state.tournament.matchCount = n;
    },
    'match-time'(el) { const m = state.matches.find(x => x.id === el.dataset.id); if (m) m.time = el.value; },
    'match-date'(el) { const m = state.matches.find(x => x.id === el.dataset.id); if (m) m.date = el.value; },
    'match-opponent'(el) { const m = state.matches.find(x => x.id === el.dataset.id); if (m) m.opponent = el.value; },
    'match-venue'(el) { const m = state.matches.find(x => x.id === el.dataset.id); if (m) m.venue = el.value; },
    'tournament-advance'(el) { el.value = cleanNumber(el.value); state.tournament.advance = el.value; },
    'pay-bank'(el) { state.settings.payBank = el.value; },
    'pay-title'(el) { state.settings.payTitle = el.value; },
    'pay-account'(el) { state.settings.payAccount = el.value; },
    name(el) { const p = findPlayer(el.dataset.id); if (p) p.name = el.value; },
    phone(el) { el.value = el.value.replace(/[^\d+ -]/g, ''); const p = findPlayer(el.dataset.id); if (p) p.phone = el.value; },
    'pay-date'(el) { const x = findPayment(el); if (x) x.date = el.value; },
    'pay-amount'(el) { el.value = cleanNumber(el.value); const x = findPayment(el); if (x) x.amount = el.value; },
    'pay-method'(el) { const x = findPayment(el); if (x) x.method = el.value; },
    'pay-note'(el) { const x = findPayment(el); if (x) x.note = el.value; },
    role(el) { const p = findPlayer(el.dataset.id); if (p) p.role = el.value; },
    currency(el) { state.settings.currency = el.value; },
    'balls-per-over'(el) { state.settings.ballsPerOver = el.value === '6' ? 6 : 5; },
    max(el) {
      el.value = el.value.replace(/\D/g, '').slice(0, 2);
      const n = parseInt(el.value, 10);
      if (n > 0) state.settings.maxPerMatch = n;
    }
  };

  function wireEvents() {
    document.addEventListener('pointerdown', startBatDrag);
    document.addEventListener('click', e => {
      // A tap anywhere outside the season dropdown closes it.
      if (seasonMenu && !e.target.closest('#season-menu, #season-chip')) { seasonMenu = false; render(); }
      // A tap on the dimmed page around the More sheet closes it.
      if (moreMenu && !e.target.closest('.more-panel, .tab-more')) { moreMenu = false; render(); }
      // The Add day menu closes on any tap outside it, and after picking from it.
      if (addMenu && (!e.target.closest('.fab-wrap') || e.target.closest('.fab-menu'))) { addMenu = false; render(); }
      const el = e.target.closest('[data-action]');
      if (!el || el.disabled) return;
      const fn = actions[el.dataset.action];
      if (fn) { e.preventDefault(); fn(el); }
    });

    const onInput = e => {
      const el = e.target;
      const fn = el.dataset && inputs[el.dataset.input];
      if (el.id === 'add-names') { draftNames = el.value; return; }
      if (el.dataset && el.dataset.input === 'season-name') { seasonDraft = el.value; return; }
      if (el.dataset && /^ns-/.test(el.dataset.input || '')) {
        if (nsForm) nsForm[el.dataset.input.slice(3)] = el.value;
        const h = document.querySelector('.sheet .sheet-head h2');
        if (h && nsForm) h.textContent = `Start ${nsForm.name.trim() || 'the next season'}`;
        return;
      }
      if (el.dataset && el.dataset.input === 'league-url') { leagueDraft = el.value; return; }
      if (el.dataset && /^ann-/.test(el.dataset.input || '')) {
        const k = el.dataset.input;
        if (k === 'ann-title') annDraft.title = el.value;
        else if (k === 'ann-body') { annDraft.body = el.value; const c = $('#ann-count'); if (c) c.textContent = `${el.value.length}/300`; }
        else if (k === 'ann-at') annDraft.at = el.value;
        else if (k === 'ann-match') { annDraft.matchId = el.value; render(); }
        return;
      }
      if (el.dataset && /^kit-/.test(el.dataset.input || '')) {
        const k = el.dataset.input.slice(4);
        if (k === 'jersey') el.value = el.value.replace(/\D/g, '').slice(0, 3);
        if (kForm) kForm[k] = el.value;
        return;
      }
      if (el.dataset && /^pf-/.test(el.dataset.input || '')) {
        const k = el.dataset.input.slice(3);
        if (k === 'who') { chooseWho(el.value); return; }
        if (k === 'jersey') el.value = el.value.replace(/\D/g, '').slice(0, 3);
        if (pForm) pForm[k] = el.value;
        return;
      }
      if (el.dataset && /^poll-/.test(el.dataset.input || '')) {
        if (el.dataset.input === 'poll-q') pollDraft.q = el.value;
        else if (el.dataset.input === 'poll-opt') pollDraft.opts[Number(el.dataset.i)] = el.value;
        return;
      }
      if (el.dataset && /^note-/.test(el.dataset.input || '')) {
        const id = el.dataset.match;
        if (!notesDraft[id]) notesDraft[id] = { ...(notesCache[id] || { fieldPlan: '', battingPlan: '', opposition: '', updatedBy: '', updatedAt: '' }) };
        notesDraft[id][el.dataset.input.slice(5)] = el.value;
        return;
      }
      if (el.dataset && /^me-/.test(el.dataset.input || '')) { saveMyProfile(el); return; }
      if (el.dataset && el.dataset.input === 'decline-note') { declineDraft[el.dataset.key] = el.value; return; }
      if (el.dataset && /^tfa-/.test(el.dataset.input || '')) { tfaDraft[el.dataset.input.slice(4)] = el.value; return; }
      if (el.dataset && /^pw-/.test(el.dataset.input || '')) { pwDraft[el.dataset.input.slice(3)] = el.value; return; }
      if (el.dataset && /^gp-/.test(el.dataset.input || '')) { if (gForm) gForm[el.dataset.input.slice(3)] = el.value; return; }
      if (el.dataset && el.dataset.input === 'dob') {
        dobDraft = el.value;
        const b = document.querySelector('[data-action="dob-save"]');
        if (b) b.disabled = !el.value || el.value === ((acctMe && acctMe.dob) || '');
        return;
      }
      if (el.dataset && el.dataset.input === 'acc-link') { linkAccount(el.dataset.id, el.value); return; }
      if (el.dataset && el.dataset.input === 'acc-role') { setAccountRole(el.dataset.id, el.value); return; }
      if (el.dataset && el.dataset.input === 'link-pick') { linkPick[el.dataset.id] = el.value; render(); return; }
      if (el.dataset && el.dataset.input === 'squad-text') { squadDraft = el.value; return; }
      if (el.dataset && /^news-/.test(el.dataset.input || '')) {
        const key = el.dataset.input.slice(5);
        newsDraft[key] = el.type === 'checkbox' ? el.checked : el.value;
        return;
      }
      if (el.dataset && /^push-/.test(el.dataset.input || '')) {
        const key = el.dataset.input.slice(5);
        pushDraft[key] = el.value;
        if (key !== 'title') render();
        return;
      }
      if (el.dataset && el.dataset.input === 'pick-me') { writeStore(ME_KEY, el.value || NOT_ME); refetchForViewer(); refreshPush(); loadEngage(); return; }
      if (!fn || !isAdmin()) return;
      fn(el);
      commit();
    };
    document.addEventListener('input', onInput);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && sheet && !$('#dialog-root').innerHTML) { sheet = null; render(); }
    });

    $('#gallery-file').addEventListener('change', e => {
      const files = [...e.target.files];
      e.target.value = '';
      uploadMatchPhotos(files);
    });

    $('#photo-file').addEventListener('change', e => {
      const f = e.target.files[0];
      e.target.value = '';
      uploadPhoto(f);
    });

    $('#import-file').addEventListener('change', e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (f) importBackup(f);
    });

    $('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#login-name').value.trim();
      if (!name) { $('#login-error').textContent = 'Please enter your name.'; return; }
      login(name);
    });
    $('#continue-btn').addEventListener('click', () => enterApp());
    $('#acct').addEventListener('submit', onAcctSubmit);
    $('#code-form').addEventListener('submit', e => {
      e.preventDefault();
      const code = $('#login-code').value.trim();
      if (!code) { $('#code-error').textContent = 'Enter the 6-digit code.'; return; }
      verifyCode(code);
    });
    $('#code-back').addEventListener('click', () => { hideCodeStep(); $('#login-name').focus(); });
  }

  applyTheme(currentTheme());
  // The top bar is fixed to the screen; the page starts below it whatever its height. It is measured
  // again on every render too, since it has no height while the app is still hidden behind the loader.
  const topbarEl = document.querySelector('.topbar');
  if (topbarEl) {
    if (window.ResizeObserver) new ResizeObserver(setTopbarHeight).observe(topbarEl);
    window.addEventListener('resize', setTopbarHeight);
  }

  wireEvents();
  // Returning visitors go straight back in; the sign-in screen is only for first visits and after "Log out".
  if (session) enterApp(); else showSplash();
})();
