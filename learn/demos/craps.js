// The /learn/craps/ demo: set your chips under the app's own rules, then play one battle with them on fresh
// random dice. BUY IN opens the app's real table (craps-table.html) full size over the page, as the app does.
// All frames are same-origin. This one reports its drawn height to the embedding page by postMessage.
(function () {
  'use strict';

  // Contract order, three bits per spot.
  var LEGS = ['pass', 'place-4', 'place-5', 'place-6', 'place-8', 'place-9', 'place-10', 'hard-4', 'hard-8', 'dont-pass'];
  var NAMES = { pass: 'Pass', 'dont-pass': 'Don\'t Pass', 'hard-4': 'Hard 4', 'hard-8': 'Hard 8' };
  var HOT = [30, 25, 20, 18, 14, 10, 7, 5];
  var CHIPS = 10;
  var MAX_PLACED = 7;
  var ART = [null, 'coin-high-red', 'stack-2-high-red', 'stack-3-high-red', 'stack-4-high-red', 'stack-5-high-red'];
  // One made-up battle at the middle of the three sizes the game draws. `share` is what a 1x boost adds.
  var BATTLE = { bankroll: 1800, battle: 1200, share: 6000, entrants: 28, runItUp: 1284350 };
  var ADDED = '86.4K';

  var root = document.querySelector('.demo');
  var counts = {};
  var history = [];
  var busy = false;
  var promptTimer = null;

  function bind(name) { return document.querySelector('[data-bind="' + name + '"]'); }
  function limit(id) { return id === 'dont-pass' ? 5 : 3; }
  function placed() { return LEGS.reduce(function (sum, id) { return sum + (counts[id] || 0); }, 0); }
  function art(count) { return '/shared/flip-chips/' + ART[count] + '.svg'; }
  function flip(amount) { return amount.toLocaleString('en-US'); }

  /* The board */

  function prompt(top, bottom) {
    clearTimeout(promptTimer);
    bind('prompt-top').textContent = top || 'PLACE';
    bind('prompt-bottom').textContent = bottom || 'YOUR BETS';
    if (top) promptTimer = setTimeout(prompt, 1200);
  }

  function pulse(element) {
    if (element.animate) element.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.055)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
  }

  function clear(id) {
    delete counts[id];
    history = history.filter(function (entry) { return entry !== id; });
  }

  function tap(id) {
    var count = counts[id] || 0;
    var rival = id === 'pass' ? 'dont-pass' : id === 'dont-pass' ? 'pass' : null;
    if (count >= limit(id)) {
      clear(id);
      prompt('MAX ' + limit(id), 'PER SLOT');
    } else {
      if (rival) clear(rival);
      if (placed() >= MAX_PLACED) {
        prompt('MINIMUM 3', 'RANDOM');
        pulse(bind('random-slot'));
        return;
      }
      counts[id] = count + 1;
      history.push(id);
      prompt();
    }
    paintBoard();
  }

  function takeBack() {
    var id = history.pop();
    if (!id) return;
    counts[id] -= 1;
    if (!counts[id]) delete counts[id];
    prompt();
    paintBoard();
    pulse(bind('random-slot'));
  }

  function paintBoard() {
    var random = CHIPS - placed();
    document.querySelectorAll('[data-craps-bet]').forEach(function (spot) {
      var id = spot.dataset.crapsBet;
      var count = counts[id] || 0;
      spot.dataset.count = String(count);
      spot.classList.toggle('has-chip', count > 0);
      spot.classList.toggle('is-full', count >= limit(id));
      if (count) spot.querySelector('[data-craps-stack]').src = art(count);
      spot.setAttribute('aria-label', (NAMES[id] || id.replace('place-', 'Place ')) + ', ' + count + (count === 1 ? ' chip. ' : ' chips. ') +
        (count >= limit(id) ? 'Tap to clear.' : 'Tap to add a chip.'));
    });
    bind('random').textContent = String(random);
    bind('hot').textContent = String(HOT[placed()]);
    var slot = bind('random-slot');
    slot.dataset.randomCount = String(random);
    slot.setAttribute('aria-label', random + ' random chips.' + (history.length ? ' Tap to take back your last chip.' : ''));
    slot.querySelectorAll('[data-random-stack]').forEach(function (stack, index) {
      var count = index === 0 ? Math.min(5, random) : Math.max(0, random - 5);
      stack.hidden = !count;
      if (count) stack.src = art(count);
    });
  }

  function packed() {
    return LEGS.reduce(function (sum, id, index) { return (sum | ((counts[id] || 0) << (3 * index))) >>> 0; }, 0);
  }

  /* The battle */

  // The table loads hidden over the embedding page (or this one, opened alone), ready for BUY IN.
  var page = window.parent.document;
  var frame = page.createElement('iframe');
  frame.src = '/learn/demos/craps-table.html';
  frame.title = 'Your craps battle';
  frame.style.cssText = 'position:fixed;inset:0;z-index:2147483000;width:100%;height:100%;max-width:none;margin:0;border:0;background:transparent;visibility:hidden';

  function table() { return frame.contentWindow && frame.contentWindow.crapsDemo; }

  function cover(open) {
    var html = page.documentElement;
    // Keep the page still behind the table, and in place while its scrollbar is gone.
    html.style.paddingRight = open ? page.defaultView.innerWidth - html.clientWidth + 'px' : '';
    html.style.overflow = open ? 'hidden' : '';
    frame.style.visibility = open ? 'visible' : 'hidden';
    if (open) frame.contentWindow.focus();
  }

  function paintBuy() {
    var buy = bind('buy');
    buy.disabled = busy || !table();
    buy.innerHTML = '<b>' + (busy ? 'ENTERING…' : 'BUY IN') + '</b><small>' + flip(BATTLE.bankroll + BATTLE.battle) + ' FLIP</small>';
  }

  function leave() {
    busy = false;
    cover(false);
    paintBuy();
    bind('buy').focus({ preventScroll: true });
  }

  function buyIn() {
    busy = true;
    bind('note').hidden = true;
    paintBuy();
    table().prepare({
      chips: packed(), bankroll: BATTLE.bankroll, battle: BATTLE.battle, share: BATTLE.share,
      runItUp: BATTLE.runItUp, entrants: BATTLE.entrants + 1
    }).then(function (open) {
      cover(true);
      open(leave);
    }).catch(function (error) {
      console.error('craps demo', error);
      bind('note').hidden = false;
      leave();
    });
  }

  document.addEventListener('click', function (event) {
    var target = event.target.closest('button');
    if (!target || busy) return;
    if (target.dataset.crapsBet) tap(target.dataset.crapsBet);
    else if (target.dataset.bind === 'random-slot') takeBack();
    else if (target.dataset.bind === 'buy') buyIn();
    else if (target.dataset.bind === 'how-to-play') {
      var guide = page.getElementById('how-to-play');
      if (guide) guide.scrollIntoView({ behavior: 'smooth' }); else window.location.href = '/learn/craps/';
    }
  });

  frame.addEventListener('load', function () {
    // The table's modules finish a moment after the document does.
    var wait = setInterval(function () { if (table()) { clearInterval(wait); paintBuy(); } }, 50);
  });
  page.body.appendChild(frame);

  function report() {
    window.parent.postMessage({ source: 'craps-demo-embed', height: root.offsetHeight }, window.location.origin);
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(report).observe(root); else report();

  bind('added').textContent = ADDED;
  bind('run-it-up').textContent = flip(BATTLE.runItUp);
  bind('bankroll').textContent = flip(BATTLE.bankroll);
  bind('battle').textContent = flip(BATTLE.battle);
  bind('entrants').textContent = String(BATTLE.entrants);
  paintBoard();
  paintBuy();
})();
