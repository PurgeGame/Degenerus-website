/* Unified nav: wallet connect, Discord auth, affiliate code gen/catch */
(function () {
  'use strict';

  // The Discord + wallet session service, a Pages Function on THIS origin
  // (functions/session/). It was api.degener.us until that host was destroyed;
  // a dead hostname must never be trusted for the text a wallet is asked to sign.
  var API = '/session';
  var REFERRER_KEY = 'degenerette_referrer_code';
  var SESSION_HINT_KEY = 'dgn_nav_session';

  // State
  var address = null;
  var discord = null;
  var player = null; // server player object
  var sessionChecked = false;
  var sessionProbePromise = null;
  var linkListenerInstalled = false;

  function captureSessionReturn() {
    try {
      if (new URLSearchParams(window.location.search).get('discord') === 'connected') {
        localStorage.setItem(SESSION_HINT_KEY, '1');
        return true;
      }
    } catch (e) { /* storage disabled */ }
    return false;
  }

  function hasSessionHint() {
    if (captureSessionReturn()) return true;
    try {
      if (typeof document !== 'undefined' && /(?:^|;\s*)degenerus_session=/.test(String(document.cookie || ''))) {
        return true;
      }
    } catch (e) { /* ignore */ }
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1';
    } catch (e) { return false; }
  }

  function setSessionHint(active) {
    try {
      if (active) localStorage.setItem(SESSION_HINT_KEY, '1');
      else localStorage.removeItem(SESSION_HINT_KEY);
    } catch (e) { /* storage disabled */ }
  }

  // SVGs
  var DISCORD_SVG = '<svg viewBox="0 0 245 240"><path fill="currentColor" d="M104.4 104.9c-5.7 0-10.2 5-10.2 11.1 0 6.1 4.6 11.1 10.2 11.1 5.7 0 10.2-5 10.2-11.1.1-6.1-4.5-11.1-10.2-11.1zm36.2 0c-5.7 0-10.2 5-10.2 11.1 0 6.1 4.6 11.1 10.2 11.1 5.7 0 10.2-5 10.2-11.1 0-6.1-4.6-11.1-10.2-11.1z"/><path fill="currentColor" d="M189.5 20h-134C24.9 20 10 34.9 10 53.5v126.9C10 199 24.9 214 43.5 214h113.4l-5.3-18.5 12.8 11.9 12.1 11.2 21.4 19V53.5c0-18.6-14.9-33.5-33.4-33.5zM163 149.7s-4.6-5.5-8.4-10.3c16.7-4.7 23.1-15.1 23.1-15.1-5.2 3.4-10.1 5.8-14.5 7.4-6.3 2.7-12.3 4.5-18.2 5.5-12.2 2.3-23.4 1.7-33.1-.1-7.3-1.4-13.6-3.3-18.9-5.5-3-1.1-6.2-2.5-9.4-4.3-.4-.2-.8-.4-1.2-.6-.2-.1-.3-.2-.5-.3-2.2-1.2-3.4-2-3.4-2s6.2 10.2 22.6 15c-3.8 4.8-8.5 10.5-8.5 10.5-28.1-.9-38.8-19.3-38.8-19.3 0-41 18.4-74.2 18.4-74.2 18.4-13.8 35.9-13.4 35.9-13.4l1.3 1.5c-23 6.6-33.6 16.6-33.6 16.6s2.8-1.5 7.5-3.6c13.6-6 24.4-7.6 28.8-8 .7-.1 1.3-.2 2-.2 7.2-1 15.3-1.3 23.7-.3 11.1 1.3 23 4.7 35.2 11.8 0 0-10-9.5-31.5-16.1l1.8-2c0 .1 17.5-.4 35.9 13.4 0 0 18.4 33.2 18.4 74.2 0 0-10.8 18.4-38.9 19.3z"/></svg>';

  var WALLET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="6" width="22" height="14" rx="2"/><path d="M1 10h22"/><circle cx="18" cy="14" r="1"/><path d="M5 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/></svg>';

  var LINK_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0L4.63 4.25v8.5L12 17l7.37-4.25v-8.5L12 0zm4.9 11.32L12 14.07l-4.9-2.75V6.68L12 3.93l4.9 2.75v4.64z"/></svg>';

  // --- Helpers ---

  function api(path, opts) {
    opts = opts || {};
    return fetch(API + path, {
      method: opts.method || 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (t) {
          var msg = 'Request failed';
          try { msg = JSON.parse(t).error || msg; } catch (e) { msg = t || msg; }
          throw new Error(msg);
        });
      }
      if (res.status === 204) return null;
      return res.json();
    });
  }

  function $(id) { return document.getElementById(id); }

  function getRef() {
    try { return localStorage.getItem(REFERRER_KEY); } catch (e) { return null; }
  }

  function setRef(code) {
    try {
      if (code) localStorage.setItem(REFERRER_KEY, code.toUpperCase());
      else localStorage.removeItem(REFERRER_KEY);
    } catch (e) { /* ignore */ }
  }

  // --- Referral code catcher ---

  function captureReferrer() {
    var params = new URLSearchParams(window.location.search);
    var raw = params.get('ref') || params.get('referral') || params.get('code');
    if (!raw) return;
    var trimmed = raw.trim().toUpperCase();
    if (trimmed) setRef(trimmed);
    params.delete('ref');
    params.delete('referral');
    params.delete('code');
    var q = params.toString();
    var next = window.location.pathname + (q ? '?' + q : '') + window.location.hash;
    window.history.replaceState({}, '', next);
  }

  // --- UI updates ---

  function updateWalletBtn() {
    var btn = $('unav-wallet');
    if (!btn) return;
    var lbl = btn.querySelector('.btn-label');
    if (address) {
      if (lbl) lbl.textContent = '0x' + address.slice(-4);
      btn.classList.add('connected');
    } else {
      if (lbl) lbl.textContent = 'Connect';
      btn.classList.remove('connected');
    }
    updateAffiliate();
  }

  function updateDiscordBtn() {
    var btn = $('unav-discord');
    if (!btn) return;
    var lbl = btn.querySelector('.btn-label');
    if (discord) {
      if (lbl) lbl.textContent = '';
      btn.classList.add('connected');
    } else {
      if (lbl) lbl.textContent = 'Discord';
      btn.classList.remove('connected');
    }
    updateAffiliate();
  }

  function updateAffiliate() {
    var panel = $('unav-affiliate');
    if (!panel) return;
    var canShow = address && discord;
    panel.classList.toggle('hidden', !canShow);
    if (!canShow) return;

    var createDiv = $('unav-aff-create');
    var displayDiv = $('unav-aff-display');
    var codeVal = $('unav-aff-code');
    var code = player && player.referral_code;
    var locked = player && player.referral_locked;

    if (code && locked) {
      if (createDiv) createDiv.style.display = 'none';
      if (displayDiv) displayDiv.style.display = 'flex';
      if (codeVal) codeVal.textContent = code;
    } else {
      if (createDiv) createDiv.style.display = 'flex';
      if (displayDiv) displayDiv.style.display = 'none';
    }
  }

  function setAffStatus(msg, cls) {
    var el = $('unav-aff-status');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'aff-status' + (cls ? ' ' + cls : '');
  }

  // --- Auth flows ---

  function connectWallet() {
    var ethereum = window.ethereum;
    if (!ethereum) {
      alert('No Ethereum wallet detected. Install MetaMask to connect.');
      return;
    }
    var btn = $('unav-wallet');
    if (btn) btn.disabled = true;

    ethereum.request({ method: 'eth_requestAccounts' })
      .then(function (accounts) {
        var addr = accounts && accounts[0];
        if (!addr) throw new Error('No account');
        address = addr;
        return ethereum.request({ method: 'eth_chainId' }).catch(function () { return null; });
      })
      .then(function (chainHex) {
        // The chain id goes into the EIP-4361 sign-in text the wallet shows.
        var chainId = chainHex ? parseInt(chainHex, 16) : undefined;
        return api('/api/wallet/nonce', { method: 'POST', body: { address: address, chainId: chainId } });
      })
      .then(function (resp) {
        return window.ethereum.request({
          method: 'personal_sign',
          params: [resp.message, address],
        });
      })
      .then(function (sig) {
        var ref = getRef();
        return api('/api/wallet/verify', {
          method: 'POST',
          body: { address: address, signature: sig, referrerCode: ref },
        });
      })
      .then(function (resp) {
        player = resp.player;
        address = player.eth_address;
        sessionChecked = true;
        setSessionHint(true);
        if (player.referrer_code) setRef(null);
        updateWalletBtn();
        // Init Mint module if available (beta page)
        if (window.Mint && window.Mint.init) window.Mint.init().catch(function () {});
        // Bridge to ES module architecture
        document.dispatchEvent(new CustomEvent('wallet-connected', {
          detail: { address: player.eth_address }
        }));
      })
      .catch(function (err) {
        console.warn('Wallet connect failed', err);
        address = null;
        updateWalletBtn();
      })
      .finally(function () {
        var btn = $('unav-wallet');
        if (btn) btn.disabled = false;
      });
  }

  function disconnectWallet() {
    api('/api/wallet/logout', { method: 'POST' }).catch(function () {});
    address = null;
    player = null;
    if (!discord) setSessionHint(false);
    // Bridge to ES module architecture
    document.dispatchEvent(new CustomEvent('wallet-disconnected'));
    updateWalletBtn();
  }

  function checkDiscord() {
    return fetch(API + '/auth/discord/me', { credentials: 'include' })
      .then(function (res) {
        if (!res.ok) return { user: null, definite: res.status === 401 || res.status === 403 };
        return res.json().then(function (data) {
          return { user: data && data.user ? data.user : null, definite: true };
        });
      })
      .then(function (out) {
        discord = out.user;
        if (discord) setSessionHint(true);
        updateDiscordBtn();
        return { active: Boolean(discord), definite: Boolean(out.definite) };
      })
      .catch(function () {
        discord = null;
        updateDiscordBtn();
        return { active: false, definite: false };
      });
  }

  function checkSession() {
    return fetch(API + '/api/player', {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(function (res) {
        if (!res.ok) return { player: null, definite: res.status === 401 || res.status === 403 };
        if (res.status === 204) return { player: null, definite: true };
        return res.json().then(function (data) {
          return { player: data && data.player ? data.player : null, definite: true };
        });
      })
      .then(function (out) {
        if (out.player) {
          player = out.player;
          address = player.eth_address || null;
          if (address) setSessionHint(true);
          if (player.referrer_code) setRef(null);
          updateWalletBtn();
          return { active: Boolean(address), definite: true };
        }
        return { active: false, definite: Boolean(out.definite) };
      })
      .catch(function () {
        return { active: false, definite: false };
      });
  }

  function probeExistingSession() {
    if (sessionProbePromise) return sessionProbePromise;
    sessionProbePromise = Promise.all([checkDiscord(), checkSession()]).then(function (res) {
      sessionChecked = true;
      sessionProbePromise = null;
      var d = res[0];
      var s = res[1];
      if (!d.active && !s.active && d.definite && s.definite) {
        setSessionHint(false);
      }
      return { discord: d.active, wallet: s.active };
    });
    return sessionProbePromise;
  }

  function disconnectDiscord() {
    fetch(API + '/auth/discord/logout', { method: 'POST', credentials: 'include' }).catch(function () {});
    discord = null;
    if (!address) setSessionHint(false);
    updateDiscordBtn();
  }

  // --- Affiliate ---

  function createAffiliate() {
    var input = $('unav-aff-input');
    var select = $('unav-aff-kickback');
    if (!input) return;

    if (!address || !discord) {
      setAffStatus('Connect wallet + Discord first', 'error');
      return;
    }

    var code = input.value.trim().toUpperCase();
    if (!code || !/^[A-Z0-9]{3,12}$/.test(code)) {
      setAffStatus('3-12 letters or numbers', 'error');
      return;
    }

    var bps = select ? parseInt(select.value, 10) : 0;
    var btn = $('unav-aff-create-btn');
    if (btn) btn.disabled = true;
    setAffStatus('Saving...', '');

    api('/api/affiliate/config', { method: 'POST', body: { code: code, kickbackBps: bps } })
      .then(function (resp) {
        if (player && resp.player) {
          player.referral_code = resp.player.referral_code;
          player.referral_locked = 1;
        }
        updateAffiliate();
        setAffStatus('Saved!', 'success');
        setTimeout(function () { setAffStatus(''); }, 1600);
      })
      .catch(function (err) {
        setAffStatus(err.message || 'Failed', 'error');
      })
      .finally(function () {
        if (btn) btn.disabled = false;
      });
  }

  function copyAffLink() {
    var code = player && player.referral_code;
    if (!code) return;
    var link = window.location.origin + '/beta/?ref=' + code;
    var btn = $('unav-aff-copy');
    navigator.clipboard.writeText(link).then(function () {
      if (btn) {
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = 'Copy Link'; }, 1200);
      }
    }).catch(function () {});
  }

  // Use the app's verified deployment and native funding dialog.
  function donateVrf() {
    if (!/^\/(app|beta)(\/|$)/.test(window.location.pathname)) {
      window.location.href = '/beta/#fund-rng';
      return;
    }
    import('/app/components/app-player-funds-dialog.js').then(function () {
      var dialog = document.querySelector('app-player-funds-dialog');
      if (dialog) dialog.open('vrf');
    }).catch(function () { alert('The funding form could not load. Please refresh.'); });
  }

  // --- DOM creation ---

  function buildNav(config) {
    config = config || {};
    var currentPage = config.currentPage || '';
    var nav = document.createElement('nav');
    nav.className = 'unified-nav';

    var pages = config.pages || [
      { key: 'app', label: 'Play', href: '/beta/' },
      { key: 'whitepaper', label: 'Whitepaper', href: '/whitepaper/' },
      { key: 'theory', label: 'Game Theory', href: '/theory/' },
    ];

    // Left side
    var left = document.createElement('div');
    left.className = 'nav-left';

    var logo = document.createElement('a');
    logo.href = '/';
    logo.className = 'nav-brand';
    logo.setAttribute('aria-label', 'Degenerus home');
    var logoSrc = currentPage === 'app'
      ? '/whitepaper/flame-logo.svg'
      : '/badges-circular/flame_red.svg';
    logo.innerHTML = '<img class="nav-logo" src="' + logoSrc + '" alt="" />'
      + '<span class="nav-wordmark">DEGENERUS</span>';
    left.appendChild(logo);

    var links = document.createElement('div');
    links.className = 'nav-links';
    pages.forEach(function (p) {
      var a = document.createElement('a');
      a.href = p.href;
      a.textContent = p.label;
      if (p.key === currentPage) a.className = 'active';
      links.appendChild(a);
    });
    left.appendChild(links);

    // Right side
    var right = document.createElement('div');
    right.className = 'nav-right';

    // The app owns the actual ticking logic because its active chain profile
    // determines whether a game day is 10 minutes (testnet) or 24 hours. Keep
    // the stable mount point in the shared nav so it occupies a real top-bar
    // pill from first paint instead of jumping in after module boot.
    if (currentPage === 'app') {
      var jackpotClock = document.createElement('div');
      jackpotClock.className = 'nav-jackpot-countdown';
      jackpotClock.setAttribute('data-bind', 'nav-jackpot-countdown');
      jackpotClock.setAttribute('role', 'timer');
      jackpotClock.setAttribute('aria-live', 'off');
      jackpotClock.innerHTML = '<span class="nav-jackpot-countdown__label">NEXT RESET</span>'
        + '<strong class="nav-jackpot-countdown__value" data-bind="nav-jackpot-countdown-value">--:--</strong>';
      right.appendChild(jackpotClock);
    }

    var auth = document.createElement('div');
    auth.className = 'nav-auth';

    // Native VRF funding button
    var donateBtn = document.createElement('button');
    donateBtn.id = 'unav-donate';
    donateBtn.className = 'nav-btn nav-btn-donate';
    donateBtn.innerHTML = LINK_SVG + '<span class="btn-label">Fund VRF</span>';
    donateBtn.title = 'Donate ETH to fund Chainlink VRF — 25% RNG credit';
    donateBtn.addEventListener('click', donateVrf);
    auth.appendChild(donateBtn);

    // GitHub button
    var ghBtn = document.createElement('a');
    ghBtn.href = 'https://github.com/PurgeGame/degenerus-contracts';
    ghBtn.target = '_blank';
    ghBtn.rel = 'noopener';
    ghBtn.className = 'nav-btn nav-btn-github';
    ghBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
    auth.appendChild(ghBtn);

    // Discord button
    function startDiscordLogin() {
      setSessionHint(true);
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', function onFocus() {
          window.removeEventListener('focus', onFocus);
          probeExistingSession();
        });
      }
      window.open(API + '/auth/discord', '_blank', 'noopener');
    }

    var dBtn = document.createElement('button');
    dBtn.id = 'unav-discord';
    dBtn.className = 'nav-btn nav-btn-discord';
    dBtn.innerHTML = DISCORD_SVG + '<span class="btn-label">Discord</span>';
    dBtn.addEventListener('click', function () {
      if (discord) {
        disconnectDiscord();
      } else if (!sessionChecked && config.sessionChecks !== false) {
        // Lazy first-click discovery: an existing HttpOnly degenerus_session
        // cookie is invisible to document.cookie, so probe /session/* once
        // before opening an OAuth tab (matching /app/app/discord-link.js).
        dBtn.disabled = true;
        probeExistingSession().finally(function () {
          dBtn.disabled = false;
          if (!discord) startDiscordLogin();
        });
      } else {
        startDiscordLogin();
      }
    });
    auth.appendChild(dBtn);

    // Wallet button
    var wBtn = document.createElement('button');
    wBtn.id = 'unav-wallet';
    wBtn.className = 'nav-btn nav-btn-wallet';
    wBtn.innerHTML = WALLET_SVG + '<span class="btn-label">Connect</span>';
    wBtn.addEventListener('click', function () {
      if (address) {
        disconnectWallet();
      } else if (!sessionChecked && config.sessionChecks !== false) {
        wBtn.disabled = true;
        probeExistingSession().finally(function () {
          wBtn.disabled = false;
          if (!address) connectWallet();
        });
      } else {
        connectWallet();
      }
    });
    auth.appendChild(wBtn);
    right.appendChild(auth);

    // Affiliate panel
    var aff = document.createElement('div');
    aff.id = 'unav-affiliate';
    aff.className = 'nav-affiliate hidden';

    // Create mode
    var createDiv = document.createElement('div');
    createDiv.id = 'unav-aff-create';
    createDiv.style.display = 'flex';
    createDiv.style.alignItems = 'center';
    createDiv.style.gap = '0.4rem';

    var inp = document.createElement('input');
    inp.id = 'unav-aff-input';
    inp.type = 'text';
    inp.maxLength = 12;
    inp.placeholder = 'Affiliate code';
    inp.style.textTransform = 'uppercase';
    createDiv.appendChild(inp);

    var sel = document.createElement('select');
    sel.id = 'unav-aff-kickback';
    [0, 500, 1000, 1500, 2000, 2500].forEach(function (bps) {
      var opt = document.createElement('option');
      opt.value = bps;
      opt.textContent = (bps / 100) + '% back';
      sel.appendChild(opt);
    });
    createDiv.appendChild(sel);

    var cBtn = document.createElement('button');
    cBtn.id = 'unav-aff-create-btn';
    cBtn.textContent = 'Create';
    cBtn.addEventListener('click', createAffiliate);
    createDiv.appendChild(cBtn);

    var status = document.createElement('span');
    status.id = 'unav-aff-status';
    status.className = 'aff-status';
    createDiv.appendChild(status);
    aff.appendChild(createDiv);

    // Display mode
    var displayDiv = document.createElement('div');
    displayDiv.id = 'unav-aff-display';
    displayDiv.className = 'aff-display';
    displayDiv.style.display = 'none';

    var codeSpan = document.createElement('span');
    codeSpan.innerHTML = 'Your Code: <strong id="unav-aff-code"></strong>';
    displayDiv.appendChild(codeSpan);

    var cpBtn = document.createElement('button');
    cpBtn.id = 'unav-aff-copy';
    cpBtn.textContent = 'Copy Link';
    cpBtn.addEventListener('click', copyAffLink);
    displayDiv.appendChild(cpBtn);

    aff.appendChild(displayDiv);
    right.appendChild(aff);

    nav.appendChild(left);
    nav.appendChild(right);
    return nav;
  }

  // --- Entry point ---

  window.initNav = function (config) {
    config = config || {};
    address = null;
    discord = null;
    player = null;
    sessionChecked = false;
    sessionProbePromise = null;

    captureReferrer();
    captureSessionReturn();

    if (!linkListenerInstalled && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      linkListenerInstalled = true;
      document.addEventListener('degenerus:discord-profile-linked', function () {
        setSessionHint(true);
      });
    }

    var nav = buildNav(config);

    // Insert at top of .container or .page or body. A page may reserve the
    // nav's footprint with a #nav-slot placeholder (the app does, to avoid
    // the layout shift of a late top-of-page insertion) — swap into it.
    var slot = document.getElementById('nav-slot');
    var container = document.querySelector('.container') || document.querySelector('.page') || document.body;
    if (slot && slot.parentNode) {
      slot.parentNode.replaceChild(nav, slot);
    } else if (container.firstChild) {
      container.insertBefore(nav, container.firstChild);
    } else {
      container.appendChild(nav);
    }

    // Pages that use this nav's session-backed wallet discover existing
    // sessions eagerly when a session hint or cookie is present, while keeping
    // cold anonymous page loads free of guaranteed 401 /session/* probes (the
    // first click on Discord/Connect still probes HttpOnly cookie sessions).
    // /app/ owns a separate backend-free wallet stack and opts out; its Discord
    // bridge discovers the session on first interaction.
    if (config.sessionChecks !== false && hasSessionHint()) {
      probeExistingSession();
    }
  };

  window.openScoreInfo = function () {
    window.open('/shared/score-info.html', 'scoreInfo', 'width=680,height=760,scrollbars=yes');
  };
})();
