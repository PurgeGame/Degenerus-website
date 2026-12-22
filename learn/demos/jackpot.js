// /learn/demos/jackpot.js: embeddable demo of the app's current Daily Drawing.
//
// It mounts the app's real <replay-panel single-button> inside the same
// .jackpot-hero__machine markup index.html uses, and feeds it simulated draws
// through the panel's tutorial-fixture hook. No wallet, no RPC, no indexer.
//
// Classic script on purpose: an import map is ignored once any module has
// started loading, and this page needs to install the app's own map first so
// every /app/ module is requested under the same ?v= URL the app uses.
(function () {
  'use strict';

  var APP_SHELL = '/app/index.html';
  // Stylesheets of the app shell that the machine needs, in the app's order.
  // Matched by file name against the shell's own <link> list so the ?v= suffixes
  // stay identical to the app's; these bare paths are the fallback.
  var STYLES = [
    '/shared/nav.css', '/app/styles/base.css', '/app/styles/panels.css',
    '/app/styles/buttons.css', '/app/styles/skeleton.css', '/app/styles/forms.css',
    '/app/styles/jackpot.css', '/app/styles/replay.css', '/app/styles/app.min.css',
    '/app/styles/daily-drawing.css', '/app/styles/jackpot-processing.css',
  ];
  var PLAYER = '0x0000000000000000000000000000000000000001';

  var $ = function (bind) { return document.querySelector('[data-bind="' + bind + '"]'); };
  var machine = $('machine');
  var hintEl = $('hint');
  var runBtn = $('run');
  var styleTag = document.getElementById('demo-style');

  // ---- isolation -----------------------------------------------------------
  // Same-origin storage is shared with /app/. Keep this page's reads and writes
  // (sound mute, UI preferences) in memory so the demo never changes the real
  // app's settings.
  var restoreStorage = function () {};
  (function isolateStorage() {
    var data = {};
    var shim = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[String(k)] = String(v); },
      removeItem: function (k) { delete data[k]; },
      clear: function () { data = {}; },
      key: function (i) { return Object.keys(data)[i] || null; },
      get length() { return Object.keys(data).length; },
    };
    try {
      Object.defineProperty(window, 'localStorage', { configurable: true, value: shim });
      if (window.localStorage === shim) return;
    } catch (e) { /* fall through to the save-and-restore path */ }
    // Browser refused the override: touch only the mute key, and put it back.
    var KEY = 'degenerus.sfxMuted';
    var before = null;
    try { before = localStorage.getItem(KEY); } catch (e) { return; }
    restoreStorage = function () {
      try {
        if (before === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, before);
      } catch (e) { /* storage unavailable */ }
    };
    window.addEventListener('pagehide', restoreStorage);
  })();

  // Static files only: anything cross-origin, or not a GET/HEAD, is refused.
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      var url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.href);
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (url.origin !== location.origin || (method !== 'GET' && method !== 'HEAD')) {
        return Promise.reject(new TypeError('Offline demo: network request blocked'));
      }
    } catch (e) { return Promise.reject(new TypeError('Offline demo: bad request')); }
    return realFetch(input, init);
  };

  // ---- app shell: import map + stylesheet URLs -----------------------------
  function loadShell() {
    return realFetch(APP_SHELL).then(function (res) {
      if (!res.ok) throw new Error('shell ' + res.status);
      return res.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var mapEl = doc.querySelector('script[type="importmap"]');
      var map = mapEl ? JSON.parse(mapEl.textContent) : { imports: {} };
      var hrefs = {};
      doc.querySelectorAll('link[rel="stylesheet"][href]').forEach(function (l) {
        var href = l.getAttribute('href');
        hrefs[href.split('?')[0]] = href;
      });
      return { map: map, hrefs: hrefs };
    }).catch(function () { return { map: { imports: {} }, hrefs: {} }; });
  }

  function installImportMap(map) {
    map.imports = map.imports || {};
    // The panel lazily imports the chain reader for its startup day-list read.
    map.imports['/app/chain/router.js'] = '/learn/demos/jackpot-offline.js';
    var tag = document.createElement('script');
    tag.type = 'importmap';
    tag.textContent = JSON.stringify(map);
    document.head.appendChild(tag);
  }

  function loadStyles(hrefs) {
    var waits = STYLES.map(function (path) {
      return new Promise(function (resolve) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = hrefs[path] || path;
        link.onload = link.onerror = function () { resolve(); };
        styleTag.parentNode.insertBefore(link, styleTag);
      });
    });
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 6000); });
    return Promise.race([Promise.all(waits), timeout]);
  }

  // ---- simulated draws -----------------------------------------------------
  // Every press rolls a fresh draw under the contract's rules for the middle
  // jackpot day (JackpotBucketLib, DegenerusGameJackpotModule, JackpotTicketPlan):
  //   board     4 traits, every symbol and color equally likely
  //   tickets   symbols equally likely, colors weighted toward the common ones
  //   pot       12-28% of the pool; one fifth buys next-level tickets, the rest is ETH
  //   ETH       20% each to groups of up to 32, 16 and 4 winners in 0.1 ETH steps;
  //             one solo winner takes everything left
  //   tickets   up to 32 winners in each group except the solo one
  // Left out: Degenerette hero symbols, Orange King, deity entries, golden tickets.
  // The pool, field and holding are an example, not a forecast.
  var EXAMPLE = { level: 3, price: 0.01, pool: 63, tickets: 7000, mine: 25 };
  // Chance of each color on a minted ticket, out of 256 (DegenerusTraitUtils).
  var COLOR_WEIGHTS = [64, 64, 64, 32, 16, 8, 6, 2];

  function below(n) { return Math.floor(Math.random() * n); }

  function rollColor() {
    var roll = below(256);
    for (var c = 0; c < 8; c += 1) { roll -= COLOR_WEIGHTS[c]; if (roll < 0) return c; }
    return 7;
  }

  function rollTrait(q) { return q * 64 + rollColor() * 8 + below(8); }

  function simulateDraw() {
    var board = [0, 1, 2, 3].map(function (q) { return q * 64 + below(64); });
    var mine = [0, 0, 0, 0];
    var field = [0, 0, 0, 0];
    var myTraits = {};
    for (var t = 0; t < EXAMPLE.tickets; t += 1) {
      for (var q = 0; q < 4; q += 1) {
        var trait = rollTrait(q);
        if (t < EXAMPLE.mine) myTraits[trait] = true;
        if (trait !== board[q]) continue;
        field[q] += 1;
        if (t < EXAMPLE.mine) mine[q] += 1;
      }
    }

    // A drawn gold always takes the solo slot; otherwise it lands on any quadrant.
    var gold = [0, 1, 2, 3].filter(function (i) { return ((board[i] >> 3) & 7) === 7; });
    var solo = board[3] === 253 ? 3 : gold.length ? gold[below(gold.length)] : below(4);
    var pot = EXAMPLE.pool * (0.12 + Math.random() * 0.16);
    var ethPot = pot * 0.8;
    var share = ethPot * 0.2;
    var soloPrize = ethPot - share * 3;
    var ticketsEach = Math.floor(Math.floor(pot * 0.2 / EXAMPLE.price) / 96);

    var wins = [];
    function pay(q, type, amount) {
      var isMine = below(field[q]) < mine[q];
      wins.push({ quadrant: q, mine: isMine, type: type, amount: amount });
    }
    [32, 16, 4].forEach(function (target, i) {
      var q = (solo + 3 - i) % 4;
      if (!field[q]) return;
      var units = Math.floor(share / 0.1 + 1e-9);
      var count = Math.min(units, target);
      var each = count ? Math.floor(units / count) / 10 : 0;
      soloPrize += share - count * each;
      for (var n = 0; n < count; n += 1) pay(q, 'eth', each);
      if (ticketsEach) for (var k = 0; k < 32; k += 1) pay(q, 'tickets', ticketsEach * 4);
    });
    if (field[solo]) pay(solo, 'eth', soloPrize);
    return { board: board, mine: mine, field: field, solo: solo, wins: wins,
      traits: Object.keys(myTraits).map(Number) };
  }

  function describe(draw) {
    var won = draw.wins.filter(function (w) { return w.mine; });
    if (!won.length) {
      var matches = draw.mine.filter(Boolean).length;
      return matches
        ? 'You matched ' + matches + (matches === 1 ? ' badge' : ' badges') + ', but other tickets were picked.'
        : 'No match this time.';
    }
    var eth = 0, tickets = 0, solo = false;
    won.forEach(function (w) {
      if (w.type === 'eth') { eth += w.amount; if (w.quadrant === draw.solo) solo = true; }
      else tickets += w.amount / 4;
    });
    var parts = [];
    if (eth) parts.push(eth.toFixed(2) + ' ETH');
    if (tickets) parts.push(tickets + (tickets === 1 ? ' ticket' : ' tickets') + ' for the next level');
    return (solo ? 'You hit the solo prize: ' : 'You won ') + parts.join(' and ') + '.';
  }

  function makeScenario(ETH_DIVISOR) {
    var draw = simulateDraw();
    var stranger = 1;
    return {
      recap: describe(draw),
      fixture: {
        day: 42, level: EXAMPLE.level, purchaseLevel: EXAMPLE.level, player: PLAYER, dayInPhase: 2,
        entryCount: EXAMPLE.mine * 4, bonusTraitDraw: false,
        mainTraits: draw.board, bonusTraits: draw.board,
        playerTraits: draw.traits, futureTraits: [], roll2Wins: [],
        roll1Wins: draw.wins.map(function (w) {
          stranger += 1;
          return {
            winner: w.mine ? PLAYER : '0x' + stranger.toString(16).padStart(40, '0'),
            traitId: draw.board[w.quadrant], awardType: w.type,
            amount: w.type === 'eth'
              ? String(BigInt(Math.round(w.amount * 1e6)) * 10n ** 12n / ETH_DIVISOR) : String(w.amount),
          };
        }),
      },
    };
  }

  // ---- demo controller -----------------------------------------------------
  function start(sfx, nextScenario) {
    var panel = null;
    var current = null;
    var started = false;   // the current panel has been spun at least once
    var finished = false;

    function setHint(text) { hintEl.textContent = text; }

    function measure() {
      var main = document.querySelector('[data-bind="demo"]');
      var height = Math.ceil(main.getBoundingClientRect().height);
      document.documentElement.dataset.naturalHeight = String(height);
      // Fit the frame on the Learn page to the demo, so there is no gap or cut-off.
      try { if (window.frameElement) window.frameElement.style.height = (height + 2) + 'px'; } catch (e) { /* other origin */ }
    }

    function mount(scenario) {
      if (panel) panel.remove();
      current = scenario;
      started = false;
      finished = false;
      panel = document.createElement('replay-panel');
      panel.setAttribute('single-button', '');
      panel.addEventListener('replay:spin-progress', function () { started = true; });
      panel.addEventListener('replay:spin-complete', function (e) {
        started = true;
        runBtn.textContent = 'Run again';
        setHint('Tap the bubbles to pop them and see what you hit.');
        measure();
      });
      // The result shows once the four badges are open; the center flame is optional.
      panel.addEventListener('replay:quadrant-revealed', function () {
        var opened = panel;
        setTimeout(function () {
          if (opened !== panel || finished || !started) return;
          if (panel.querySelector('.replay-bubble-trigger:not(.replay-bubble-trigger--center)')) return;
          finished = true;
          setHint(current.recap + ' Press Run again for a new draw.');
          measure();
        }, 600);
      });
      panel.addEventListener('replay:scratch-complete', function (e) {
        finished = true;
        setHint(current.recap + ' Press Run again for a new draw.');
        measure();
      });
      machine.appendChild(panel);
      panel.setTutorialFixture(current.fixture);
      measure();
    }

    function pressKey(tries) {
      var key = panel && panel.querySelector('[data-bind="reveal-btn"]');
      if (key && !key.disabled && !key.hidden) { key.click(); return; }
      if (tries > 0) setTimeout(function () { pressKey(tries - 1); }, 50);
    }

    function run() {
      if (started || finished) {
        mount(nextScenario());
      }
      started = true;
      setHint('Drawing the day\'s badges...');
      pressKey(40);
    }

    runBtn.addEventListener('click', run);
    window.addEventListener('resize', measure);

    sfx.setMuted(true);
    mount(nextScenario());
    document.body.classList.remove('is-booting');
    setTimeout(measure, 800);
  }

  function fail(error) {
    if (window.console) console.error('Jackpot demo failed to load', error);
    document.body.classList.remove('is-booting');
    var p = document.createElement('p');
    p.className = 'demo-fail';
    p.innerHTML = 'The demo could not load. <a href="/app/" target="_top">Open the game</a> to see the real thing.';
    document.querySelector('[data-bind="demo"]').replaceChildren(p);
  }

  loadShell().then(function (shell) {
    installImportMap(shell.map);
    return loadStyles(shell.hrefs);
  }).then(function () {
    return Promise.all([
      import('/app/components/replay-panel.js'),
      import('/app/app/jackpot-sfx.js'),
      import('/app/app/chain-config.js'),
    ]);
  }).then(function (mods) {
    var divisor = mods[2].ETH_DIVISOR;
    start(mods[1], function () { return makeScenario(divisor); });
  }).catch(fail);
}());
