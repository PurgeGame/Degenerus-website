// /learn/demos/coinflip.js: embeddable demo of the app's Community Coinflip.
//
// It mounts the app's real <app-daily-flip> panel and answers its reads and writes from
// a small in-memory game (coinflip-game.js). No wallet, no RPC, no indexer.
//
// Classic script on purpose: an import map is ignored once any module has started
// loading, and this page needs the app's own map first (same approach as jackpot.js).
(function () {
  'use strict';

  var $ = function (bind) { return document.querySelector('[data-bind="' + bind + '"]'); };
  var demo = $('demo'), hero = $('hero'), runBtn = $('run');
  var styleTag = document.getElementById('demo-style');

  // Same-origin storage is shared with /app/. Keep the demo's reveals and settings in memory.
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
    Object.defineProperty(window, 'localStorage', { configurable: true, value: shim });
  })();

  // Static files only: anything cross-origin, or not a GET/HEAD, is refused.
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      var url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.href);
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (url.origin === location.origin && (method === 'GET' || method === 'HEAD')) return realFetch(input, init);
    } catch (e) { /* refused below */ }
    return Promise.reject(new TypeError('Offline demo: network request blocked'));
  };

  function loadShell() {
    return realFetch('/app/index.html').then(function (res) {
      if (!res.ok) throw new Error('shell ' + res.status);
      return res.text();
    }).then(function (html) { return new DOMParser().parseFromString(html, 'text/html'); });
  }

  function installImportMap(doc) {
    var map = JSON.parse(doc.querySelector('script[type="importmap"]').textContent);
    var swap = { '/app/app/coinflip.js': ['demo-app-coinflip', '/learn/demos/coinflip-reads.js'],
      '/app/app/api.js': ['demo-app-api', '/learn/demos/coinflip-api.js'] };
    Object.keys(swap).forEach(function (path) {
      map.imports[swap[path][0]] = map.imports[path] || path;
      Object.keys(map.imports).concat(path).forEach(function (key) {
        if (key.split('?')[0] === path) map.imports[key] = swap[path][1];
      });
    });
    map.imports['/app/chain/router.js'] = '/learn/demos/jackpot-offline.js';
    var tag = document.createElement('script');
    tag.type = 'importmap';
    tag.textContent = JSON.stringify(map);
    document.head.appendChild(tag);
  }

  // The app's stylesheets, in the app's order, so the panel looks the way it does there.
  function loadStyles(doc) {
    var waits = Array.prototype.map.call(doc.querySelectorAll('link[rel="stylesheet"]'), function (source) {
      var href = source.getAttribute('href');
      if (!href) return null;
      return new Promise(function (resolve) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.onload = link.onerror = resolve;
        styleTag.parentNode.insertBefore(link, styleTag);
      });
    });
    return Promise.all(waits);
  }

  // The app's desktop layout starts at 1100px and this embed is narrower. Reapply the
  // app's own desktop rules for this one panel, so it matches the desktop game.
  function applyDesktopRules() {
    var css = [];
    function visit(rules, desktop) {
      Array.prototype.forEach.call(rules || [], function (rule) {
        if (rule.styleSheet) {
          visit(readRules(rule.styleSheet), desktop || isDesktop(rule.media));
        } else if (rule.selectorText !== undefined) {
          if (desktop && /app-daily-flip|\.df-/.test(rule.selectorText)) css.push(rule.cssText);
        } else if (rule.media) {
          visit(rule.cssRules, desktop || isDesktop(rule.media));
        } else if (desktop && rule.cssRules && /app-daily-flip|\.df-/.test(rule.cssText)) {
          css.push(rule.cssText);
        }
      });
    }
    function isDesktop(media) { return /min-width:\s*1100px/.test(media ? media.mediaText : ''); }
    function readRules(sheet) { try { return sheet.cssRules; } catch (e) { return []; } }
    Array.prototype.forEach.call(document.styleSheets, function (sheet) { visit(readRules(sheet), isDesktop(sheet.media)); });
    var tag = document.createElement('style');
    tag.media = '(min-width: 460px)';
    tag.textContent = css.join('\n');
    styleTag.parentNode.insertBefore(tag, styleTag);
  }

  // Match the iframe to the content so there is no empty space or scrollbar.
  function measure() {
    try {
      if (window.frameElement) window.frameElement.style.height = Math.ceil(demo.getBoundingClientRect().height) + 2 + 'px';
    } catch (e) { /* opened from another origin: keep the set height */ }
  }

  function start(store, sfx, game, pending) {
    var panel = document.createElement('app-daily-flip');
    var phase = 'ready';

    function setPhase(next) {
      phase = next;
      runBtn.disabled = next === 'flipping';
      runBtn.textContent = next === 'done' ? 'Next day' : 'Flip';
    }

    function publishDay(sync) {
      store.batch({ updates: [
        { path: 'app.gameState', value: game.gameState() },
        { path: 'app.daySync', value: sync },
      ] });
      document.dispatchEvent(new CustomEvent('jackpot:revealed', { detail: { day: sync.day, complete: true } }));
      setPhase('ready');
    }

    sfx.setMuted(true);
    pending.publishPendingActions('lootboxes', []);
    pending.publishPendingActions('sdgnrs-redemptions', []);
    store.update('ui.chainOk', true);
    store.update('connected.address', game.PLAYER);
    hero.appendChild(panel);
    publishDay(game.daySync());

    // The button and the coin do the same thing.
    panel.addEventListener('click', function (event) {
      if (phase === 'ready' && event.target.closest && event.target.closest('.df-coin')) setPhase('flipping');
    }, true);
    document.addEventListener('flip:revealed', function () {
      setTimeout(function () { setPhase('done'); }, 1900);
    });
    runBtn.addEventListener('click', function () {
      if (phase === 'done') { publishDay(game.nextDay()); return; }
      var coin = panel.querySelector('.df-coin');
      if (coin) coin.click();
    });
  }

  function fail(error) {
    if (window.console) console.error('Coinflip demo failed to load', error);
    var p = document.createElement('p');
    p.className = 'demo-fail';
    p.innerHTML = 'The demo could not load. <a href="/app/" target="_top">Open the game</a> to see the real thing.';
    demo.replaceChildren(p);
  }

  loadShell().then(function (doc) {
    installImportMap(doc);
    return loadStyles(doc);
  }).then(function () {
    applyDesktopRules();
    return import('/app/app/store.js').then(function (store) {
      return Promise.all([
        import('/app/app/jackpot-sfx.js'), import('/learn/demos/coinflip-game.js'),
        import('/app/app/pending-actions.js'), import('/app/components/app-daily-flip.js'),
      ]).then(function (mods) { start(store, mods[0], mods[1], mods[2]); });
    });
  }).catch(fail).then(function () {
    document.body.classList.remove('is-booting');
    measure();
    if (window.ResizeObserver) new ResizeObserver(measure).observe(demo);
  });
}());
