import {
  ACTIVE_TICKET_TRAITS, TUTORIAL_LEVEL, TUTORIAL_PLAYER, TUTORIAL_STORAGE_KEY, TUTORIAL_STEPS, TUTORIAL_LESSONS,
  TUTORIAL_TICKET_PRICE_ETH, TUTORIAL_COINFLIP_PERCENT, TUTORIAL_STATE_VERSION, applyTutorialEvent, createInitialTutorialState,
  hydrateTutorialState, previousTutorialPage, CENTER_POP, tutorialDrawFixture, tutorialLesson4DrawFixture, tutorialPopQuadrants,
  tutorialStepOpened, tutorialLesson, tutorialLessonStart, tutorialDay, tutorialMoreLinks, SILVER_QUADRANT, LESSON_4_WIN_QUADRANT, LESSON_4_EXAMPLE_BETS, cleanCrapsBets, LESSON_2_BOX_COUNT, LESSON_2_RECYCLE_FLIP, LESSON_2_DGN_STAKE_FLIP } from './tutorial-state.js?v=86';
import { renderBadgeLesson, badgeDetail } from './tutorial-traits.js?v=86';
import { PASS_PAGES, renderPassPage } from './tutorial-rating.js?v=86';
import { createControlLockPainter } from './control-locks.js?v=86';

// The published page (/tutorial/) sets these on <html>: how many lessons are open, whether Play leads
// to the game yet, and the page that serves the practice game. Locally everything is open and the game
// is the app at /app/.
const RELEASED_LESSONS = Number(document.documentElement.dataset.tutorialLessons) || TUTORIAL_LESSONS.length;
const PLAY_LOCKED = !!document.documentElement.dataset.tutorialLessons && document.documentElement.dataset.tutorialPlay !== 'open';
const FRAME_URL = (document.documentElement.dataset.tutorialFrame || '/app/') + '?as=0x000000000000000000000000000000000000dead&tutorial=1&feature=degenerette&lesson=86';
const syncControlLocks = createControlLockPainter();
const frame = document.querySelector('[data-bind="app-frame"]');
const outer = name => document.querySelector('[data-bind="' + name + '"]');
// Closeup pages: Lesson 1's ticket and badges, and Lesson 3's pass and Degen Rating tables.
const BADGE_STEPS = new Set(['pack', 'badge-symbols', 'badge-colors', ...PASS_PAGES]);
const QUICK_BUY = 'ticket-quick-buy .site-ticket-buy';
const DRAW_BOARD = '#site-draw-board';
const SPIN_BUTTON = DRAW_BOARD + ' [data-bind="reveal-btn"]';
const QUEST_TOAST = '[data-bind="qst-complete-toast"]';
// Currency names in the coach carry their coin: FLIP's flame, green ETH and red WWXRP (the
// reveal overlay's own payout-currency faces), and DGNRS's purple coin.
const CURRENCY_ICONS = Object.freeze({
  FLIP: '/whitepaper/flame-logo-split.svg', ETH: '/shared/coinflip-face-eth.svg', WWXRP: '/shared/coinflip-face-red.svg',
  DGNRS: '/app/assets/degenerette/sdgnrs-logo.svg',
});
const DGN_QUICK_PLAY = '.site-degenerette-quickplay';
// Clicks on these pages go through to the production draw board.
const JACKPOT_STEPS = new Set(['spin', 'bubbles', 'pop-common', 'pop-silver', 'pop-rest', 'l4-spin', 'l4-win', 'l4-gold', 'l4-center', 'l4-battle']);
const SPIN_STEPS = new Set(['spin', 'l4-spin']);
const stepAt = id => TUTORIAL_STEPS.findIndex(step => step.id === id);
// From Lesson 1's quest page on, the cabinet shows the day's draw, not Buy In. Lesson 2
// buys on the Buy In face; Lesson 4 turns to the same day's draw at the spin.
const DRAW_FROM_STEP = stepAt('quest');
const DAY_2_DRAW_FROM = stepAt('l4-spin');
const onDrawFace = () => tutorialLesson(state) === 1 ? state.step >= DRAW_FROM_STEP : state.step >= DAY_2_DRAW_FROM;
// Lesson 2's luckbox purchase runs through the cabinet's own Buy In popup and desk.
const LUCKBOXES = '[data-dgx-kind="luckboxes"]';
const LARGE_BOX = '[data-dgx-piece="large"] .dec-box-card__add';
const BOX_CONFIRM = '[data-bind="dgx-confirm"]';
const BOX_CLOSE = '[data-bind="dgx-dialog"] [data-bind="dgx-close"]';
// Lesson 3's pass purchase runs through the board's PASSES tile and the app's own pass shop.
const PASSES = '[data-dgx-kind="passes"]';
const PASS_SHOP = '#panel-passes .panel-popup__window';
const PASS_BUY = '#panel-passes [data-bind="pass-whale-buy"]';
const PASS_CLOSE = '#panel-passes [data-panel-close]';
// Lesson 4's ticket section: the desktop rail's TICKETS tab (a phone keeps it on the dock's MORE page),
// its LEVEL 3 button, and the list of tickets that opens.
const TICKETS_TAB = '[data-info-tab="tickets"]';
const MORE_TAB = '[data-mpager-tab="more"]';
const LEVEL_TAB = 'app-tickets-inventory [data-bind="inv-level-tab"][data-level-offset="0"]';
const LEVEL_POPUP = '#panel-tickets .panel-popup__window';
const LEVEL_CLOSE = '#panel-tickets [data-panel-close]';
// Lesson 4's craps section: the desktop's GAMES button (a phone has CRAPS on its dock), then the bet
// table and the CHANGE BET button on tomorrow's battles (tutorial-presentation.js paintCraps).
const GAMES_LINK = '[data-desktop-page-link]';
const CRAPS_TAB = '[data-mpager-tab="craps"]';
const CRAPS_SECTION = 'app-craps-entry .craps-entry';
const CRAPS_SPOTS = 'app-craps-entry [data-craps-bet]';
const CRAPS_RANDOM = 'app-craps-entry [data-craps-random]';
const CRAPS_SET = 'app-craps-entry [data-tutorial-craps-set]';
// The popup's pieces click the desk's own controls, so those clicks must pass too.
const DESK_LARGE = 'app-decimator-panel [data-bind="dec-box-add-large"]';
const COIN_FLIP_STEPS = new Set(['coin', 'l4-coin']);
const BOX_STEPS = new Set(TUTORIAL_STEPS.filter(step => step.box).map(step => step.id));
// Pages that open a production reveal: each Luckbox, then the order's boon.
// Each box, and the Degenerette card bought before them, plays in the reveal overlay.
// Lesson 4's whale pass tickets open there too, as the app's own ticket pack.
const REVEAL_STEPS = new Set([...TUTORIAL_STEPS.filter(step => step.box).map(step => step.id), 'l2-dgn-ticket', 'l4-pack']);
const BATTLE_CENTER = DRAW_BOARD + ' [data-bind="center"]';
// Desktop shows the cabinet with its own face keys; phones show its Buy In
// face on the dock's BUY page.
const cabinetLayout = () => !!frameWindow?.matchMedia('(min-width: 1100px)').matches;
let state = loadState();
let frameDocument = null, frameWindow = null, frameReady = false;
let activeRevealKind = null, revealCompleted = false, revealWasOpen = false, revealAborted = false;
let revealMonitorTimer = 0, loadGeneration = 0, audioContext = null;
let lastScrolledStep = null;
let restoringPage = false;
let popObserver = null, buyObserver = null, faceRetries = 0;
let coinAnimating = false, coinTimer = 0;
const COIN = 'app-daily-flip .df-coin';
const COIN_STEPS = new Set(['coin', 'complete', 'l4-coin']);
const SKIP_STEPS = new Set(['buy-ticket', 'pack', 'spin', 'pop-common', 'pop-silver', 'pop-rest', 'coin',
  'l2-buy', 'l2-dgn-buy', 'l3-buy', ...REVEAL_STEPS, 'l4-tickets', 'l4-spin', 'l4-win', 'l4-gold', 'l4-center', 'l4-battle', 'l4-coin', 'l4-bets']);
let revealAttempt = 0;
let scriptedClick = false;

function loadState() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.has('restart')) {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
      params.delete('restart');
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
    }
    // ?lesson=N opens Lesson N fresh, from the previous lesson's ending.
    const lesson = Number(params.get('lesson'));
    if (TUTORIAL_LESSONS.some(entry => entry.lesson === lesson) && lesson <= RELEASED_LESSONS) {
      params.delete('lesson');
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
      const start = tutorialLessonStart(lesson);
      const entry = hydrateTutorialState({ version: TUTORIAL_STATE_VERSION, step: start, furthestStep: start });
      localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(entry));
      return entry;
    }
    const saved = hydrateTutorialState(JSON.parse(localStorage.getItem(TUTORIAL_STORAGE_KEY)));
    return (TUTORIAL_STEPS[saved.step]?.lesson || 1) > RELEASED_LESSONS ? createInitialTutorialState() : saved;
  } catch { return createInitialTutorialState(); }
}
function saveState() {
  try { localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(state)); } catch {}
}
function currentStep() { return TUTORIAL_STEPS[state.step]; }
function reviewingPage() { return state.step < state.furthestStep; }
function nextLessonLocked(step = currentStep()) { return step.action === 'next-lesson' && step.lesson >= RELEASED_LESSONS; }
function dispatch(event, payload = {}) {
  const previous = state.step;
  state = applyTutorialEvent(state, event, payload);
  saveState();
  render(state.step !== previous);
}
function render(scroll = false) {
  const step = currentStep();
  const lessonSteps = TUTORIAL_STEPS.filter(candidate => candidate.lesson === step.lesson);
  const page = lessonSteps.indexOf(step);
  const welcome = page === 0, complete = page === lessonSteps.length - 1;
  document.body.dataset.step = step.id;
  document.body.dataset.lesson = String(step.lesson);
  document.body.classList.toggle('is-welcome', welcome);
  // A lesson's ending is framed like its welcome: the game dims behind a centered summary. Endings on a
  // coinflip result keep pointing at the bet that won or lost instead.
  document.body.classList.toggle('is-finale', complete && ['next-lesson', 'finish'].includes(step.action) && !COIN_STEPS.has(step.id));
  document.body.classList.toggle('is-badges', BADGE_STEPS.has(step.id));
  // Closeup pages (the ticket and its badges) hide the game's own menus (tutorial-frame.css).
  frameDocument?.documentElement.classList.toggle('tutorial-closeup', BADGE_STEPS.has(step.id));
  document.body.classList.toggle('is-frame-battle', battleTableOpen());
  setOuterText('coach-subject', TUTORIAL_LESSONS.find(entry => entry.lesson === step.lesson).subject);
  // Each lesson counts its own pages: the welcome is not a step, the last page completes it.
  // The lesson and step open the lesson menu.
  setOuterText('coach-step', 'LESSON ' + step.lesson + (welcome ? '' : complete ? ' · COMPLETE' : ' · STEP ' + page + ' OF ' + (lessonSteps.length - 2)));
  outer('coach-step').hidden = false;
  if (!outer('lesson-menu').hidden) renderLessonMenu();
  // A lesson's last page continues to the next; Play stays one click away.
  outer('coach-play').hidden = !(complete && step.action === 'next-lesson');
  // Before the game opens, Play is greyed out.
  outer('coach-play').disabled = PLAY_LOCKED;
  if (PLAY_LOCKED) outer('coach-play').title = 'Coming soon';
  // Pack and pop pages teach the action first: sealed copy until it is done.
  const sealed = !!step.sealedTitle && !reviewingPage() && !tutorialStepOpened(state);
  // The unopened ticket pack is ringed until it is clicked (tutorial-frame.css).
  frameDocument?.documentElement.classList.toggle('tutorial-pack-sealed', (step.id === 'pack' || step.id === 'l4-pack') && sealed);
  // The battle's result waits until its replay finishes.
  const playing = step.playingTitle && state.battleOpened && !reviewingPage() && battleTableOpen() && !battleFinished();
  // The luckbox purchase and the Degenerette card speak to whichever control is next.
  const phaseKey = step.id === 'l2-buy' ? boxBuyPhase() : step.id === 'l3-buy' ? passBuyPhase() : step.id === 'l4-tickets' ? ticketPhase() : step.id === 'l4-bets' ? crapsPhase() : DGN_GUIDES[step.id] ? degenPhase() : null;
  const phase = step.phases && !reviewingPage() && frameReady
    ? (DGN_GUIDES[step.id] ? degenPhaseText(step, phaseKey) : step.id === 'l4-bets' ? crapsPhaseText(step, phaseKey) : step.phases[phaseKey]) : null;
  setCoachText('coach-title', phase ? phase.title : sealed ? step.sealedTitle : playing ? step.playingTitle : step.title);
  outer('coach-title').hidden = welcome;
  setCoachText('coach-copy', phase ? phase.copy.replace('{count}', String(Math.min(largeBoxCount(), LESSON_2_BOX_COUNT)))
    : sealed ? sealedCopy(step) : playing ? step.playingCopy : step.copy);
  renderCoachMore(step);
  setOuterText('coach-hint', step.hint);
  outer('coach-hint-area').hidden = !step.hint;
  outer('coach-progress').style.width = (page / (lessonSteps.length - 1) * 100) + '%';
  const cta = outer('coach-cta');
  // A page still waiting on its own action (buy, open, spin, pop, flip) still offers Next:
  // it does that action for the player and shows its result, as if they had done it.
  const skip = !reviewingPage() && SKIP_STEPS.has(step.id) && (!step.action || sealed || phaseKey === 'save');
  cta.disabled = (!step.action && !reviewingPage() && !skip) || !frameReady || restoringPage;
  cta.dataset.action = reviewingPage() ? 'next-page' : skip ? 'skip' : step.action || '';
  cta.textContent = skip ? 'Next' : step.cta || 'Continue';
  // The welcome card is up before the game has loaded: its button and lesson menu wait for it.
  const loading = welcome && !frameReady;
  cta.classList.toggle('is-loading', loading);
  if (loading) cta.textContent = 'Loading the game…';
  outer('coach-step').disabled = !frameReady;
  // The last released lesson's ending names what comes next (the next lesson, or the game), greyed
  // out until it is open.
  const lockedEnding = nextLessonLocked() ? 'Lesson ' + (step.lesson + 1) : step.action === 'finish' && PLAY_LOCKED ? 'Play' : '';
  cta.classList.toggle('is-coming-soon', !!lockedEnding);
  if (lockedEnding) { cta.disabled = true; cta.textContent = lockedEnding + ': Coming soon'; }
  // A held Degenerette draw plays on Next.
  if (drawHold && DGN_GUIDES[step.id] && !reviewingPage()) {
    cta.disabled = false; cta.dataset.action = 'release-draw'; cta.textContent = 'Next';
  } else if (drawHold || drawHoldObserver) releaseDraw();
  const nextLabel = lockedEnding || loading ? cta.textContent : step.cta || (reviewingPage() ? 'Next tutorial page' : 'Complete the highlighted action to continue');
  cta.setAttribute('aria-label', nextLabel);
  cta.title = nextLabel;
  outer('coach-back').disabled = !frameReady || restoringPage || previousTutorialPage(state) == null;
  outer('coach-navigation').hidden = false;
  const badges = frameQuery('[data-bind="badges"]');
  if (badges) {
    badges.hidden = !BADGE_STEPS.has(step.id);
    if (BADGE_STEPS.has(step.id)) {
      if (PASS_PAGES.includes(step.id)) renderPassPage(badges, step.id, state);
      else renderBadgeLesson(badges, step.id, state.selectedBadgeId, frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.buildPaperTicket, { opened: !sealed });
      fitBadgePanel();
    }
  }
  paintDgnChart();
  syncTicketPeek();
  if (frameReady) {
    applyFramePresentation();
    if (scroll) scrollToCurrentTarget();
  }
  syncCoachHeight();
}
let renderedMoreKey = '';
// Pop the rest speaks to whichever of its bubbles are still covered: the draw pops in any order.
function sealedCopy(step) {
  if (step.id !== 'pop-rest') return step.sealedCopy;
  const all = tutorialPopQuadrants(step.id);
  const left = all.filter(quadrant => !state.popped.includes(quadrant));
  if (left.length === all.length) return step.sealedCopy;
  return left.length ? 'Pop the other Red bubble.' : step.sealedCopy;
}
function renderCoachMore(step) {
  const host = outer('coach-more');
  if (!host) return;
  const links = tutorialMoreLinks(step);
  const key = links.map(link => link.href + '|' + link.label).join(';');
  if (key === renderedMoreKey) return;
  renderedMoreKey = key;
  host.textContent = '';
  host.hidden = links.length === 0;
  if (!links.length) return;
  if (links.length > 1) {
    const prefix = document.createElement('span');
    prefix.textContent = 'More detail:';
    host.append(prefix);
  }
  links.forEach((link, index) => {
    if (index > 0) {
      const sep = document.createElement('span');
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '·';
      host.append(sep);
    }
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = link.label;
    host.append(anchor);
  });
}
// The closeup panel never scrolls: when a phone's coach leaves it too little room, its content is
// scaled down to fit (the art and fonts load late, so it is fitted again once they have).
let badgeFitTimers = [];
function fitBadgePanel() {
  const panel = frameQuery('[data-bind="badges"]');
  badgeFitTimers.forEach(clearTimeout);
  const fit = () => {
    if (!panel || panel.hidden) return;
    for (const child of panel.children) child.style.zoom = '';
    for (let pass = 0; pass < 3 && panel.scrollHeight > panel.clientHeight + 1; pass++) {
      const zoom = Number(panel.firstElementChild?.style.zoom || 1) * panel.clientHeight / panel.scrollHeight * 0.99;
      for (const child of panel.children) child.style.zoom = String(Math.max(0.55, zoom));
    }
  };
  fit();
  badgeFitTimers = [300, 1200].map(delay => setTimeout(fit, delay));
}
function syncCoachHeight() {
  const coachHeight = outer('coach').getBoundingClientRect().height + 'px';
  document.documentElement.style.setProperty('--tut-coach-height', coachHeight);
  frameDocument?.documentElement.style.setProperty('--tut-coach-height', coachHeight);
}

async function onFrameLoad() {
  const doc = frame.contentDocument;
  if (!doc || !doc.URL.includes('tutorial=1') || doc.readyState === 'loading' || !doc.body || doc.__tutorialAttached) return;
  doc.__tutorialAttached = true;
  const generation = ++loadGeneration;
  try {
    frameDocument = doc; frameWindow = frame.contentWindow;
    frameDocument.documentElement.setAttribute('data-degenerus-tutorial', '');
    // Hiding the first-visit dialog with CSS leaves its body scroll lock active.
    // Removal also cancels a pending show timer, including in cached app code.
    frameDocument.querySelector('app-onboarding')?.remove();
    if (!frameDocument.querySelector('link[href^="/learn/tutorial/tutorial-frame.css"]')) {
      const style = frameDocument.createElement('link');
      style.rel = 'stylesheet'; style.href = '/learn/tutorial/tutorial-frame.css?v=86';
      frameDocument.head.appendChild(style);
    }
    if (!frameDocument.querySelector('link[href^="/learn/tutorial/tutorial-traits.css"]')) {
      const traitStyle = frameDocument.createElement('link');
      traitStyle.rel = 'stylesheet'; traitStyle.href = '/learn/tutorial/tutorial-traits.css?v=86';
      frameDocument.head.appendChild(traitStyle);
    }
    frameDocument.body.appendChild(frameDocument.importNode(outer('badges'), true));
    // The published practice page carries the bridge itself, so it loads alongside the game.
    if (!frameWindow.__DEGENERUS_TUTORIAL_REVEAL__ && !frameDocument.querySelector('script[data-tutorial-bridge], script[src^="/learn/tutorial/tutorial-frame.js"]')) {
      const bridgeScript = frameDocument.createElement('script');
      bridgeScript.type = 'module'; bridgeScript.src = '/learn/tutorial/tutorial-frame.js?v=86';
      frameDocument.head.appendChild(bridgeScript);
    }
    const purchaseReady = () => frameQuery(QUICK_BUY);
    for (let i = 0; i < 1875 && !(frameWindow.__DEGENERUS_TUTORIAL_REVEAL__ && purchaseReady()); i++) {
      await new Promise(resolve => setTimeout(resolve, 16));
      if (generation !== loadGeneration) return;
    }
    if (!frameWindow.__DEGENERUS_TUTORIAL_REVEAL__ || !purchaseReady()) throw Error('The game components did not load.');
    freezeLiveFrame();
    // The lesson has no AUTO REVEAL (tutorial-frame.css hides it): the frame reads the player's
    // saved Degenerette auto-reveal as off, without changing what the app has saved.
    const storage = frameWindow.Storage.prototype, readItem = storage.getItem;
    storage.getItem = function (key) {
      const value = readItem.call(this, key);
      if (key !== 'degenerus:degenerette-preferences:v1' || !value) return value;
      try { return JSON.stringify({ ...JSON.parse(value), autoReveal: false }); } catch { return value; }
    };
    frameDocument.addEventListener('click', handleFrameClick, true);
    for (const type of ['pointerdown', 'mousedown', 'mousemove', 'touchstart', 'touchmove', 'keydown', 'submit', 'input', 'change']) {
      frameDocument.addEventListener(type, guardFrameEvent, { capture: true, passive: false });
    }
    frameWindow.addEventListener('scroll', updateSpotlight, { passive: true });
    frameDocument.addEventListener('scroll', updateSpotlight, true);
    frameDocument.addEventListener('degenerus:tutorial-craps-ready', () => { if (currentStep().id === 'l4-bets') render(); });
    frameDocument.addEventListener('degenerus:tutorial-panel-painted', () => {
      if (frameReady && !restoringPage) { paintQuestToast(); paintControlLocks(); updateSpotlight(); }
    });
    frameDocument.addEventListener('degenerus:pack-reveal-complete', event => {
      if (String(event.detail?.address).toLowerCase() === TUTORIAL_PLAYER) revealCompleted = true;
    });
    // The live cabinet turns back to Buy In a few seconds after a board is cleared.
    // The lesson keeps the draw face up, so stop that notice before the cabinet hears it.
    frameDocument.addEventListener('replay:scratch-complete', event => {
      if (event.target?.id === 'site-draw-board') event.stopImmediatePropagation();
    }, true);
    frameDocument.addEventListener('replay:spin-complete', event => {
      if (restoringPage || reviewingPage() || !SPIN_STEPS.has(currentStep().id)) return;
      if (String(event.detail?.player).toLowerCase() !== TUTORIAL_PLAYER || event.detail?.bonusPhase) return;
      dispatch('spin-complete');
    });
    // A pop counts once its bubble is gone and the quadrant's result shows.
    const board = frameQuery(DRAW_BOARD);
    popObserver = new frameWindow.MutationObserver(() => {
      if (restoringPage || reviewingPage()) return;
      if (currentStep().id !== 'bubbles' && !tutorialPopQuadrants(currentStep().id).length) return;
      for (const quadrant of [0, 1, 2, 3, CENTER_POP]) {
        if (state.popped.includes(quadrant)) continue;
        const tile = quadrant === CENTER_POP ? board.querySelector('[data-bind="center"]') : board.querySelectorAll('.replay-tq')[quadrant];
        const shown = quadrant === CENTER_POP ? tile?.classList.contains('revealed') : tile?.classList.contains('q-result-revealed');
        if (shown && !tile.querySelector('.replay-bubble-trigger')) {
          const winner = quadrant === (tutorialLesson(state) === 1 ? SILVER_QUADRANT : LESSON_4_WIN_QUADRANT);
          dispatch('pop', { quadrant });
          tone(winner ? 'reveal' : 'tap');
        }
      }
    });
    if (board) popObserver.observe(board, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    // A layout change (a resize across the phone breakpoint) rebuilds the Buy In
    // board and mounts a live BUY ONE: freeze it and reapply the practice price and locks.
    let repaintQueued = false;
    buyObserver = new frameWindow.MutationObserver(records => {
      const mounted = records.some(record => [...record.addedNodes].some(node =>
        node.nodeType === 1 && (node.matches('ticket-quick-buy') || node.querySelector('ticket-quick-buy'))));
      if (!mounted || repaintQueued) return;
      repaintQueued = true;
      frameWindow.requestAnimationFrame(() => { repaintQueued = false; if (frameReady) applyFramePresentation(); });
    });
    const buyBoard = frameQuery('#site-buy-board');
    if (buyBoard) buyObserver.observe(buyBoard, { subtree: true, childList: true });
    // Reload the exact visited page, including its spun board and popped bubbles.
    restoringPage = true;
    if (currentStep().id !== 'welcome') {
      await frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.ensureStep?.(currentStep().id, currentStep().lesson);
      if (generation !== loadGeneration) return;
    }
    await restoreDrawBoard();
    if (generation !== loadGeneration) return;
    restoringPage = false;
    frameReady = true;
    render(true);
    outer('loading').classList.add('is-ready');
    window.dispatchEvent(new Event('degenerus:tutorial-ready'));
    // Allow future on-demand section/popup clicks without triggering the 25-panel IDLE_MODULES flood.
    frameWindow.__DEGENERUS_TUTORIAL_READY__ = true;
    frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.setSound?.(state.sound);
  } catch (error) {
    if (generation !== loadGeneration) return;
    frameReady = false;
    restoringPage = false;
    window.dispatchEvent(new CustomEvent('degenerus:tutorial-error', { detail: error.message }));
  }
}

// Seven-segment glyphs, matching the cabinet's own readout painter.
const SEGMENTS = ['abcdef', 'bc', 'abged', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
function paintReadout(svg, digits, showBlank = false) {
  if (!svg) return;
  [...svg.children].forEach((group, index) => {
    const glyph = digits[digits.length - svg.children.length + index];
    const blank = glyph == null || glyph === ' ';
    group.style.visibility = blank && !showBlank ? 'hidden' : '';
    const lit = blank ? '' : SEGMENTS[Number(glyph)] || '';
    group.querySelectorAll('[data-segment]').forEach(segment => segment.classList.toggle('is-lit', lit.includes(segment.dataset.segment)));
  });
}
// The cabinet repaints its own readouts (segments and label) from live store
// updates. Hold the practice values by repainting whenever either changes.
const heldReadouts = new Map();
const HELD_ATTRIBUTES = { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'aria-label'] };
function holdReadout(host, digits, { showBlank = false, label = null } = {}) {
  const svg = host?.querySelector('.concept-degen-digits');
  if (!svg) return;
  let entry = heldReadouts.get(host);
  if (!entry) {
    entry = { observer: null };
    entry.paint = () => {
      entry.observer.disconnect();
      paintReadout(svg, entry.digits, entry.showBlank);
      if (entry.label) host.setAttribute('aria-label', entry.label);
      entry.observer.observe(host, HELD_ATTRIBUTES);
    };
    entry.observer = new frameWindow.MutationObserver(entry.paint);
    heldReadouts.set(host, entry);
  }
  Object.assign(entry, { digits, showBlank, label });
  entry.paint();
}
function paintCabinet() {
  // The lesson starts on the Buy In face of the cabinet (the BUY IN key on
  // desktop, the dock's BUY tab on a phone) and turns to the draw after the reveal.
  // Phones show the coin on the dock's FLIP page; desktop shows it beside the cabinet.
  const face = onDrawFace() ? 'draw' : 'buy';
  const machine = frameQuery('.jackpot-hero__machine');
  // Quest pages show the quest cards: on a phone they are the dock's QUESTS page.
  const page = COIN_STEPS.has(currentStep().id) ? 'flip' : QUEST_STEPS.has(currentStep().id) || currentStep().id === 'l3-rating' ? 'quests' : ticketsWanted() ? 'more' : crapsWanted() ? 'craps' : face;
  const control = cabinetLayout()
    ? machine && machine.dataset.hubFace !== face && frameQuery('[data-cabinet-view="' + face + '"]')
    : frameDocument.body.dataset.mobilePage !== page && frameQuery('[data-mpager-tab="' + page + '"]');
  if (control) {
    // The cabinet locks its draw key until a fresh jackpot is ready or watched. A board
    // restored past its spin is neither, so the lesson turns the key itself.
    if (cabinetLayout() && control.disabled) control.disabled = false;
    scriptedClick = true;
    try { control.click(); } finally { scriptedClick = false; }
    // On a reload the draw key enables a moment after its board gets the day: try again.
    const stuck = cabinetLayout() ? machine?.dataset.hubFace !== face : frameDocument.body.dataset.mobilePage !== page;
    if (stuck && faceRetries++ < 40) setTimeout(() => { if (frameReady) paintCabinet(); }, 100);
    else if (!stuck) faceRetries = 0;
  }
  // The desktop keeps craps on its second page.
  const section = crapsWanted() ? 'games' : 'daily';
  if (cabinetLayout() && frameDocument.body.dataset.desktopPage !== section) {
    scriptedClick = true;
    try { frameQuery(GAMES_LINK)?.click(); } finally { scriptedClick = false; }
  }
  // A late live quote (or a remounted button) must not replace the practice price.
  const holder = frameQuery('ticket-quick-buy');
  if (holder && !holder.dataset.tutorialFrozen) {
    holder.dataset.tutorialFrozen = '';
    try { holder.disconnectedCallback?.(); } catch (_error) {}
    const hold = () => {
      const button = holder.querySelector('.site-ticket-buy');
      const price = button?.querySelector('.site-ticket-buy__price');
      const label = TUTORIAL_TICKET_PRICE_ETH + ' ETH';
      if (!button) return;
      if (price && price.textContent !== label) price.textContent = label;
      button.setAttribute('aria-label', 'BUY ONE – ' + label);
      button.title = 'Buy one practice ticket';
    };
    new frameWindow.MutationObserver(hold).observe(holder, { subtree: true, childList: true, characterData: true });
    hold();
  }
  // Quick Play repeats the account's last manual bet, and with no wallet it offers 1,000 FLIP.
  // The practice bet is one 100 FLIP card on Ethereum.
  const quickPlay = frameQuery(DGN_QUICK_PLAY);
  if (quickPlay && !('tutorialFrozen' in quickPlay.dataset)) {
    quickPlay.dataset.tutorialFrozen = '';
    const label = 'QUICK PLAY – ' + LESSON_2_DGN_STAKE_FLIP + ' FLIP';
    const hold = () => {
      if (quickPlay.textContent !== label) quickPlay.textContent = label;
      quickPlay.setAttribute('aria-label', 'Quick Play – ' + LESSON_2_DGN_STAKE_FLIP + ' FLIP · Ethereum');
      quickPlay.title = 'Play one practice Degenerette card';
      // The app disables Quick Play while it settles its own bet state, which can land after the
      // page's render has unlocked it. A disabled button gets the pointer but never the click, so
      // the press would do nothing: keep it enabled whenever the page allows it.
      if (quickPlay.disabled && allowedSelectorsForStep(currentStep().id).includes(DGN_QUICK_PLAY)) quickPlay.disabled = false;
    };
    new frameWindow.MutationObserver(hold).observe(quickPlay, { subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['disabled'] });
    hold();
  }
  // The desktop bottom rail stays on QUESTS (TICKETS while Lesson 4 shows them): a tab click holds it
  // there instead of rotating.
  const railName = ticketsWanted() ? 'tickets' : 'quests', railTab = frameQuery('[data-info-tab="' + railName + '"]');
  if (railTab && !railTab.hidden
    && (frameDocument.body.dataset.desktopInfo !== railName || !('tutorialHeld' in railTab.dataset))) {
    scriptedClick = true;
    try { railTab.click(); railTab.dataset.tutorialHeld = ''; } finally { scriptedClick = false; }
  }
  holdReadout(frameQuery('.site-level-display'), String(TUTORIAL_LEVEL), { showBlank: true, label: 'Level ' + TUTORIAL_LEVEL });
  const score = Math.round(state.degenScore);
  const readout = frameQuery('.concept-degen-score');
  holdReadout(readout, String(score).padStart(2, '0'), { label: 'Degen rating: ' + score + '%' });
  // activity-score.js degenScoreLootTier: white below 60, green below 150.
  if (readout) readout.dataset.scoreTier = score < 60 ? 'white' : 'green';
}

// The rating table's links to the Learn pages open in a new tab.
const LEARN_LINK = '[data-bind="badges"] a[data-learn-link]';
function allowedSelectorsForStep(id) {
  if (restoringPage) return [];
  if (id === 'l3-rating-affects') return [LEARN_LINK];
  // A revisited purchase stays clickable: confirming it replays the reveal
  // (next-page) without buying a second ticket.
  // A revisited spin also stays clickable and moves on to the board it already drew.
  // A revisited Quick Play moves on to the card it already bought.
  if (reviewingPage()) return id === 'buy-ticket' ? [QUICK_BUY] : id === 'l2-dgn-buy' ? [DGN_QUICK_PLAY] : SPIN_STEPS.has(id) ? [SPIN_BUTTON] : [];
  if (SPIN_STEPS.has(id)) return [SPIN_BUTTON];
  if (id === 'coin') return coinAnimating || state.coinWon ? [] : [COIN, 'app-daily-flip [data-bind="df-reveal-hint"]'];
  if (id === 'l4-coin') return coinAnimating || state.coinLost ? [] : [COIN, 'app-daily-flip [data-bind="df-reveal-hint"]'];
  if (id === 'l2-buy') return boxBuySelectors();
  if (id === 'l3-buy') return passBuySelectors();
  if (id === 'l4-tickets') return [ticketControl()];
  if (id === 'l4-level') return [LEVEL_CLOSE];
  if (id === 'l4-bets') return !crapsWanted() ? [cabinetLayout() ? GAMES_LINK : CRAPS_TAB] : crapsPlacing ? []
    : crapsPhase() === 'save' ? [CRAPS_SPOTS, CRAPS_RANDOM, CRAPS_SET] : [CRAPS_SPOTS, CRAPS_RANDOM];
  // The battle opens from the craps dice in the center, or the cabinet's battle key.
  if (id === 'l4-battle') return state.battleOpened || battleOpening ? [] : [BATTLE_CENTER, SPIN_BUTTON];
  // Any remaining bubble of the draw pops from the bubble-color page or any pop page.
  // Lesson 1 leaves the center flame for later lessons.
  const pops = (id === 'bubbles' || tutorialPopQuadrants(id).length ? [0, 1, 2, 3, ...(tutorialLesson(state) === 1 ? [] : [CENTER_POP])] : [])
    .filter(quadrant => !state.popped.includes(quadrant));
  if (pops.length) return pops.map(quadrant => quadrant === CENTER_POP ? DRAW_BOARD + ' .replay-bubble-trigger--center'
    : DRAW_BOARD + ' [data-tutorial-quadrant="' + quadrant + '"] .replay-bubble-trigger');
  return ({ 'buy-ticket': [QUICK_BUY], pack: ['[data-tut-open-pack]'], 'l2-dgn-buy': [DGN_QUICK_PLAY] })[id] || [];
}
// The practice draw goes on the cabinet's draw face once the lesson reaches it.
// Navigation rebuilds the board from the fixture and replays the spin and the
// pops the page had, through the panel's own instant restore.
// Still badges behind the quest page; the attract reel starts on the spin page.
const STILL_TRAITS = [33, 93, 168, 204];
// Lesson 4's draw carries the day's craps battle, opened from the lesson's own replay.
function drawFixture() {
  if (tutorialLesson(state) === 1) return tutorialDrawFixture();
  const bridge = frameWindow.__DEGENERUS_TUTORIAL_REVEAL__;
  return { ...tutorialLesson4DrawFixture(), coinDrawBattle: bridge.coinDrawBattle(TUTORIAL_PLAYER, tutorialDay(state)),
    coinDrawReplay: bridge.battleReplay(TUTORIAL_PLAYER) };
}
const drawFixtureKey = () => 'draw-' + tutorialLesson(state);
function installDrawFixture() {
  const board = frameQuery(DRAW_BOARD);
  if (!board || !board.setTutorialFixture?.({ ...drawFixture(), stillTraits: STILL_TRAITS })) return null;
  board.dataset.tutorialFixture = drawFixtureKey();
  tagDrawQuadrants();
  return board;
}
async function restoreDrawBoard() {
  if (!onDrawFace()) return;
  // A battle seen on an earlier visit would come back marked as viewed.
  if (tutorialLesson(state) !== 1) forgetBattleViews();
  const board = installDrawFixture();
  if (!board) return;
  if (state.mainSpinComplete) {
    await board.restoreTutorialProgress({ mainSpinComplete: true,
      scratchedQuadrants: state.popped.filter(quadrant => quadrant !== CENTER_POP), centerPopped: state.popped.includes(CENTER_POP) });
    tagDrawQuadrants();
  }
}
function tagDrawQuadrants() {
  frameDocument.querySelectorAll(DRAW_BOARD + ' .replay-tq').forEach((tile, quadrant) => {
    if (tile.dataset.tutorialQuadrant !== String(quadrant)) tile.dataset.tutorialQuadrant = String(quadrant);
  });
}
// The quest toast normally fades after four seconds; the lesson holds it on
// its page. It moves to the body so a phone shows it from the DRAW page.
function paintQuestToast() {
  const toast = frameQuery(QUEST_TOAST);
  if (!toast) return;
  if (toast.parentElement !== frameDocument.body) frameDocument.body.appendChild(toast);
  const id = currentStep().id;
  const show = id === 'quest' || id === 'l2-quests-done';
  if (show) {
    const set = (name, text) => { const node = toast.querySelector('[data-bind="' + name + '"]'); if (node && node.textContent !== text) node.textContent = text; };
    const both = id === 'l2-quests-done';
    set('qst-complete-toast-kicker', both ? 'DAILY QUESTS COMPLETE' : 'DAILY QUEST COMPLETE');
    set('qst-complete-toast-title', both ? 'Both daily quests' : 'Buy Tickets or a Luckbox');
    set('qst-complete-toast-detail', both ? '+200 FLIP · +2 STREAK' : '+100 FLIP · +1 STREAK');
  }
  if (toast.hidden === show) toast.hidden = !show;
  toast.classList.toggle('tutorial-held', show);
}
function paintControlLocks() {
  syncControlLocks(frameDocument, allowedSelectorsForStep(currentStep().id), { tableOpen: battleTableOpen() });
}
// ---- Lessons 2 to 4: the Luckbox purchase, the box reveals and the battle ----------------
let battleOpening = false, activeRevealKey = null, watchTimer = 0, watchKey = '';
function visible(node) { return !!node && !node.hidden && node.getBoundingClientRect().width > 0; }
function boxDialogOpen() { return visible(frameQuery('[data-bind="dgx-dialog"] [data-bind="dgx-card"]')); }
function largeBoxCount() { return Number(frameQuery('app-decimator-panel [name="dec-box-large"]')?.value || 0); }
// The popup rewrites its bonus row from the desk's live quote, which the practice desk
// lacks. An observer puts the order's recycling bonus back before the frame paints.
let bonusObserver = null, bonusObserved = null;
function syncBoxBonus() {
  const bonus = currentStep().id === 'l2-buy' && frameQuery('[data-bind="dgx-dialog"] [data-bind="dgx-bonus"]');
  if (!bonus) return;
  const row = bonus.closest('.dgx-bonus');
  if (bonusObserved !== bonus) {
    bonusObserver?.disconnect();
    bonusObserver = new frameWindow.MutationObserver(syncBoxBonus);
    bonusObserver.observe(bonus, { childList: true, characterData: true, subtree: true });
    if (row) bonusObserver.observe(row, { attributes: true, attributeFilter: ['hidden'] });
    bonusObserved = bonus;
  }
  const flip = Math.min(largeBoxCount(), LESSON_2_BOX_COUNT) * (LESSON_2_RECYCLE_FLIP / LESSON_2_BOX_COUNT);
  const text = '+' + flip.toLocaleString('en-US') + ' FLIP';
  if (row && row.hidden === (flip > 0)) row.hidden = !(flip > 0);
  if (bonus.textContent !== text) bonus.textContent = text;
}
// Degenerette cards speak to their bubbles as they open, in any order. The bought card explains
// each quadrant as it is popped ('q0'-'q3') and is popped by hand; the box card has one 'pop' page
// and its own REVEAL CARD. Once all four are open the draw waits on Next ('ready', holdDraw), then
// plays ('draw').
const DGN_GUIDES = {
  'l2-dgn-ticket': { perQuadrant: true },
  'l2-box-spin': { perQuadrant: false },
};
function dgnOpenBubbles() {
  const cells = [0, 1, 2, 3].map(quadrant => frameQuery('reveal-overlay .dgn-pop__cell--q' + quadrant));
  return cells.every(visible) ? cells.map(cell => cell.classList.contains('is-open')) : null;
}
// The quadrant opened most recently on the card showing now.
let dgnPopTrack = null;
function lastDgnPop(open) {
  const cell = frameQuery('reveal-overlay .dgn-pop__cell--q0');
  if (!dgnPopTrack || dgnPopTrack.cell !== cell) dgnPopTrack = { cell, open: [false, false, false, false], last: null };
  open.forEach((isOpen, quadrant) => { if (isOpen && !dgnPopTrack.open[quadrant]) dgnPopTrack.last = quadrant; });
  dgnPopTrack.open = open;
  return dgnPopTrack.last;
}
function degenPhase() {
  const guide = DGN_GUIDES[currentStep().id];
  if (!guide || !frameReady || reviewingPage() || tutorialStepOpened(state)) return null;
  const open = dgnOpenBubbles();
  if (!open) return drawHold ? 'ready' : null;
  const last = lastDgnPop(open);
  if (drawHold) return 'ready';
  if (open.every(Boolean)) return 'draw';
  return guide.perQuadrant && last != null ? 'q' + last : 'pop';
}
function degenPhaseText(step, key) {
  const phases = step.phases;
  if (/^q\d$/.test(key)) return { title: phases[key].title, copy: phases[key].copy + ' Pop another bubble.' };
  const last = dgnPopTrack?.last;
  if (key === 'ready' && DGN_GUIDES[step.id]?.perQuadrant && last != null) {
    return { title: phases.ready.title, copy: phases['q' + last].copy + ' ' + phases.ready.copy };
  }
  return phases[key] || null;
}
// The bought card's covered bubbles, ringed; null when the card's own buttons may reveal it.
function degenTargets() {
  if (!DGN_GUIDES[currentStep().id]?.perQuadrant || !degenPhase()) return null;
  const open = dgnOpenBubbles();
  return open ? [0, 1, 2, 3].filter(quadrant => !open[quadrant]) : null;
}
function boxBuyPhase() {
  if (currentStep().id !== 'l2-buy' || state.boxesBought) return null;
  if (!boxDialogOpen()) return 'open';
  return largeBoxCount() >= LESSON_2_BOX_COUNT ? 'confirm' : 'add';
}
// One control at a time: LUCKBOXES, then the Large box until five are in, then BUY IN.
function boxBuySelectors() {
  if (state.boxesBought) return [];
  if (!boxDialogOpen()) return [LUCKBOXES];
  return largeBoxCount() >= LESSON_2_BOX_COUNT ? [BOX_CONFIRM, BOX_CLOSE] : [LARGE_BOX, DESK_LARGE, BOX_CLOSE];
}
// Lesson 3's purchase, one control at a time: PASSES, then BUY WHALE PASS in the shop.
function passShopOpen() { return visible(frameQuery(PASS_SHOP)); }
function passBuyPhase() {
  if (currentStep().id !== 'l3-buy' || state.whalePass) return null;
  return passShopOpen() ? 'confirm' : 'open';
}
function passBuySelectors() {
  return { open: [PASSES], confirm: [PASS_BUY, PASS_CLOSE] }[passBuyPhase()] || [];
}
function closePassShop() {
  if (!passShopOpen()) return;
  scriptedClick = true;
  try { frameQuery(PASS_CLOSE)?.click(); } finally { scriptedClick = false; }
}
async function advancePassBuy() {
  if (passBuyPhase() === 'confirm') { buyPass(); return; }
  await frameWindow?.__DEGENERUS_TUTORIAL_REVEAL__?.ensureStep?.(currentStep().id, currentStep().lesson);
  scriptedClick = true;
  try { frameQuery(PASSES)?.click(); } finally { scriptedClick = false; }
  render();
}
function buyPass() {
  if (!passBuyPhase()) return;
  closePassShop();
  dispatch('buy-pass'); tone('reveal');
}
// Lesson 4's ticket section, one control at a time: its tab, then LEVEL 3. The level's tickets open on
// the page after, however the player gets there.
let ticketsShown = false;
function ticketsWanted() { return currentStep().id === 'l4-level' || (currentStep().id === 'l4-tickets' && ticketsShown); }
function ticketPhase() { return ticketsShown ? 'level' : cabinetLayout() ? 'open' : 'openPhone'; }
function ticketControl() { return ticketsShown ? LEVEL_TAB : cabinetLayout() ? TICKETS_TAB : MORE_TAB; }
function advanceTickets() {
  if (ticketsShown) { dispatch('open-level'); tone('tap'); return; }
  ticketsShown = true; tone('tap');
  lastScrolledStep = null; render(true);
}
let levelPopupTimer = 0;
function syncLevelPopup() {
  if (currentStep().id !== 'l4-tickets') ticketsShown = false;
  clearTimeout(levelPopupTimer);
  const want = currentStep().id === 'l4-level' && !restoringPage, open = visible(frameQuery(LEVEL_POPUP));
  if (want === open) return;
  const control = frameQuery(want ? LEVEL_TAB : LEVEL_CLOSE);
  scriptedClick = true;
  try { control?.click(); } finally { scriptedClick = false; }
  // The section can still be loading when the page opens on it (a reload, or a jump from the menu).
  if (want && !visible(frameQuery(LEVEL_POPUP))) levelPopupTimer = setTimeout(() => { if (frameReady) applyFramePresentation(); }, 150);
}
// Lesson 4's bets: the craps section, then the bet table, where every change needs CHANGE BET.
let crapsShown = false, crapsPlacing = false, crapsSynced = false;
function crapsWanted() { return currentStep().id === 'l4-bets' && (crapsShown || state.betsSet); }
function crapsBoard() {
  return cleanCrapsBets([...frameDocument.querySelectorAll(CRAPS_SPOTS)]
    .flatMap(spot => Array(Number(spot.dataset.count) || 0).fill(spot.dataset.crapsBet)));
}
function crapsPhase() {
  if (!crapsWanted()) return cabinetLayout() ? 'open' : 'openPhone';
  // Saved bets show as saved while the game loads and until the table has its chips back.
  if (!crapsSynced) return state.betsSet ? 'done' : 'place';
  const board = crapsBoard();
  if (state.betsSet && board.join() === state.crapsBets.join()) return 'done';
  return board.length || state.betsSet ? 'save' : 'place';
}
function crapsPhaseText(step, phase) {
  if (phase === 'done') return { title: step.title, copy: step.copy };
  const placed = crapsBoard().length;
  return { title: step.phases[phase].title, copy: step.phases[phase].copy.replace('{placed}', String(placed)).replace('{random}', String(10 - placed))
    .replace('{hot}', frameQuery('app-craps-entry [data-bind="craps-hot-shooter-percent"]')?.textContent || '30') };
}
function scriptedSpot(selector) {
  scriptedClick = true;
  try { frameQuery(selector)?.click(); } finally { scriptedClick = false; }
}
function crapsSpot(bet) { return 'app-craps-entry [data-craps-bet="' + bet + '"]'; }
// The table starts from the page's own bets: none on the way in, the saved ones after a reload.
function syncCraps() {
  if (currentStep().id !== 'l4-bets') { crapsShown = crapsPlacing = crapsSynced = false; return; }
  const button = frameQuery(CRAPS_SET);
  if (!button) return;
  if (!crapsSynced) {
    for (let chips = 0; chips < 10 && crapsBoard().length; chips++) scriptedSpot(CRAPS_RANDOM);
    for (const bet of state.crapsBets) scriptedSpot(crapsSpot(bet));
    crapsSynced = true;
  }
  const save = crapsPhase() === 'save';
  button.dataset.state = save ? 'amend' : 'entered';
  button.textContent = save ? 'CHANGE BET' : 'ENTERED';
}
async function advanceBets() {
  if (crapsPlacing) return;
  if (!crapsWanted()) { crapsShown = true; tone('tap'); lastScrolledStep = null; render(true); return; }
  if (crapsPhase() === 'save') { dispatch('set-bets', { bets: crapsBoard() }); tone('good'); return; }
  // Next puts down an example, one chip at a time.
  crapsPlacing = true;
  for (const bet of LESSON_4_EXAMPLE_BETS) {
    if (!crapsPlacing || currentStep().id !== 'l4-bets') return;
    scriptedSpot(crapsSpot(bet)); tone('tap');
    await new Promise(resolve => setTimeout(resolve, 220));
  }
  crapsPlacing = false; render();
}
// Close the Buy In popup and empty its order, through the popup's own controls.
function resetBoxOrder() {
  scriptedClick = true;
  try {
    if (largeBoxCount() > 0) frameQuery('app-decimator-panel [data-bind="dec-ticket-clear"]')?.click();
    if (boxDialogOpen()) frameQuery(BOX_CLOSE)?.click();
  } finally { scriptedClick = false; }
}
// Next on the purchase does the current control's part only, as the player would: open the
// popup, then fill the order with five Large boxes, then buy.
async function advanceBoxBuy() {
  const phase = boxBuyPhase();
  if (!phase) return;
  if (phase === 'confirm') { buyBoxes(); return; }
  if (phase === 'open') {
    await frameWindow?.__DEGENERUS_TUTORIAL_REVEAL__?.ensureStep?.(currentStep().id, currentStep().lesson);
  }
  scriptedClick = true;
  try {
    if (phase === 'open') frameQuery(LUCKBOXES)?.click();
    else for (let added = largeBoxCount(); added < LESSON_2_BOX_COUNT; added++) {
      frameQuery(LARGE_BOX)?.click();
      if (largeBoxCount() <= added) break;
    }
  } finally { scriptedClick = false; }
  render();
}
function buyBoxes() {
  if (currentStep().id !== 'l2-buy' || state.boxesBought) return;
  resetBoxOrder();
  dispatch('buy-boxes'); tone('reveal');
}
// Each box page opens its own reveal; leaving the page closes it.
function closeFrameReveal() {
  if (overlayIsOpen()) {
    scriptedClick = true;
    try { frameQuery('[data-bind="rvl-close"]')?.click(); } finally { scriptedClick = false; }
  }
  activeRevealKey = null;
  clearActiveReveal();
}
function syncReveal() {
  const id = currentStep().id;
  const want = REVEAL_STEPS.has(id) && !restoringPage ? id + ':' + state.step : null;
  if (want === activeRevealKey) return;
  if (activeRevealKey) closeFrameReveal();
  if (!want) return;
  const sequence = frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.boxReveal(id, Date.now() + '-' + (++revealAttempt));
  if (!sequence) return;
  activeRevealKey = want; activeRevealKind = 'lootbox';
  document.body.classList.add('is-frame-reveal');
  frameDocument.documentElement.classList.add('tutorial-reveal-active');
  // The overlay finishes closing the previous box first; queueing into a closing
  // overlay would drop the next one.
  let waited = 0;
  const queue = () => {
    if (activeRevealKey !== want || !frameReady) return;
    if (overlayIsOpen() && waited < 3000) { waited += 60; setTimeout(queue, 60); return; }
    frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.queueReveal(sequence);
    // The player opens the first box; Next Box opens each later one on arrival.
    if ((currentStep().box || 0) > 1) autoOpenBox(want);
  };
  queue();
}
// One tap on the reveal: the sealed case, or a Degenerette card's reveal button.
function tapBoxReveal() {
  const control = [frameQuery('reveal-overlay [data-bind="rvl-vessel"]'), frameQuery('reveal-overlay .dgn-pop__all'),
    frameQuery('reveal-overlay [data-bind="rvl-summary"] .rvl-card--spins')]
    .find(node => visible(node) && !node.disabled);
  if (!control) return false;
  scriptedClick = true;
  try { control.click(); } finally { scriptedClick = false; }
  return true;
}
function autoOpenBox(key, tries = 0) {
  if (activeRevealKey !== key || !frameReady || tries > 60) return;
  const vessel = frameQuery('reveal-overlay [data-bind="rvl-vessel"]');
  if (!visible(vessel)) { setTimeout(() => autoOpenBox(key, tries + 1), 80); return; }
  scriptedClick = true;
  try { vessel.click(); } finally { scriptedClick = false; }
}
// A box is open once its result shows: the receipt, or a spin card's TAKE THE WIN.
// The whale pass boon reads as a discount, "20% OFF", where the app's card shows "−20%". It
// points up, as a benefit, and carries the whale pass mark instead of the ETH badge.
function relabelWhaleBoon() {
  frameDocument.querySelectorAll('reveal-overlay .rvl-card--boon[data-boon-product="whale"]').forEach(card => {
    if (card.dataset.boonDirection !== 'up') card.dataset.boonDirection = 'up';
    const img = card.querySelector('.rvl-card-icon img');
    if (img && !img.src.endsWith('/app/assets/whale-pass-mark.svg')) img.src = '/app/assets/whale-pass-mark.svg';
  });
  frameDocument.querySelectorAll('reveal-overlay .rvl-card--boon .rvl-card-value').forEach(node => {
    const discount = /^[−-](\d+(?:\.\d+)?)%$/.exec(node.textContent.trim());
    if (discount && /WHALE PASS BOON/.test(node.closest('.rvl-card')?.textContent || '')) node.textContent = discount[1] + '% OFF';
  });
}
// Boxes 1-4 keep the app's own result button, labelled as in the app's box chains: it moves the
// lesson on to the next box, like the coach's Next Box. The last box's card has its own button.
function syncNextBoxButton() {
  const step = currentStep();
  const show = BOX_STEPS.has(step.id) && (step.box || 0) < LESSON_2_BOX_COUNT && tutorialStepOpened(state);
  frameDocument.documentElement.toggleAttribute('data-tutorial-next-box', show);
  if (!show) return;
  const cta = frameQuery('reveal-overlay .rvl-collect-cta:not(.rvl-dgn-spin-cta)');
  if (!cta) return;
  if (cta.textContent !== 'OPEN NEXT LUCKBOX') cta.textContent = 'OPEN NEXT LUCKBOX';
  if (cta.disabled) cta.disabled = false;
}
function revealShowsResult() {
  // The lesson hides the collect button itself, so test the overlay's own hidden flags.
  const shown = node => { for (let at = node; at && at.tagName !== 'REVEAL-OVERLAY'; at = at.parentElement) if (at.hidden) return false; return !!node; };
  // The ticket pack is open once its tickets are out.
  if (currentStep().id === 'l4-pack') return visible(frameQuery('reveal-overlay .rvl-ticket-grid-stage .rvl-paper--in'));
  // The last box holds a Degenerette card: it is open once that card has been played.
  if (currentStep().id === 'l2-box-spin' || currentStep().id === 'l2-dgn-ticket') return shown(frameQuery('reveal-overlay .rvl-dgn-spin-cta'));
  // The page turns to the box's contents as its reward card starts to flip over.
  return shown(frameQuery('reveal-overlay .rvl-lootbox-flight--revealing'))
    || visible(frameQuery('reveal-overlay [data-bind="rvl-summary"]')) || shown(frameQuery('reveal-overlay .rvl-dgn-spin-cta'));
}
function battleTableOpen() { return visible(frameQuery('app-craps-table [data-bind="craps-dialog"]')); }
// The replay has finished once the table offers REPLAY or DONE.
function battleFinished() {
  return ['craps-resolution-replay', 'craps-resolution-done'].some(name => {
    const control = frameQuery('app-craps-table [data-bind="' + name + '"]');
    return !!control && !control.hidden;
  });
}
function closeBattleTable() {
  battleOpening = false;
  if (battleTableOpen()) frameQuery('app-craps-table')?.close?.();
  document.body.classList.remove('is-frame-battle');
}
// The table writes viewed marks for the lesson's seat; a fresh visit plays it fresh.
function forgetBattleViews() {
  try {
    const storage = frameWindow.localStorage;
    for (const key of Object.keys(storage)) {
      if (key.toLowerCase().includes(TUTORIAL_PLAYER) && /craps|battle/i.test(key)) storage.removeItem(key);
    }
  } catch (_error) {}
}
function openBattle() {
  if (currentStep().id !== 'l4-battle' || state.battleOpened || battleOpening) return;
  battleOpening = true;
  scriptedClick = true;
  try { frameQuery(BATTLE_CENTER)?.click(); } finally { scriptedClick = false; }
  // A failed open (the table still loading) leaves the page ready to try again.
  setTimeout(() => { if (!state.battleOpened && !battleTableOpen()) { battleOpening = false; if (frameReady) applyFramePresentation(); } }, 15000);
}
// Pages that wait on something inside the frame poll it: the popup's order, a reveal's
// result, the battle table.
function watchStep() {
  const id = currentStep().id;
  const needed = id === 'l2-buy' || id === 'l3-buy' || REVEAL_STEPS.has(id) || id === 'l4-battle' || battleTableOpen();
  if (!needed) { clearInterval(watchTimer); watchTimer = 0; return; }
  if (watchTimer) return;
  watchTimer = setInterval(() => {
    if (!frameReady || restoringPage) return;
    const step = currentStep().id;
    if (step !== 'l4-battle' && battleTableOpen()) closeBattleTable();
    if (BOX_STEPS.has(step) && !reviewingPage() && !tutorialStepOpened(state) && revealShowsResult()) {
      dispatch('box-opened'); tone('reveal'); return;
    }
    if (step === 'l2-dgn-ticket' && !reviewingPage() && !state.dgnOpened && revealShowsResult()) {
      dispatch('dgn-opened'); tone('good'); return;
    }
    if (step === 'l4-pack' && !reviewingPage() && !state.passPackOpened && revealShowsResult()) {
      dispatch('pass-pack-opened'); tone('reveal'); return;
    }
    if (step === 'l4-battle' && !state.battleOpened && battleTableOpen()) {
      battleOpening = false; dispatch('battle-opened'); tone('good'); return;
    }
    // The popup's heading reads the live Degenesis clock; the practice day is an ordinary Buy In.
    const eyebrow = step === 'l2-buy' && frameQuery('[data-bind="dgx-dialog"] [data-bind="dgx-eyebrow"]');
    if (eyebrow && eyebrow.textContent !== 'BUY IN') eyebrow.textContent = 'BUY IN';
    // The practice desk has no live quote: show the recycling bonus the order earns
    // (GamePurchase.sol:915-925, 10% of the winnings spent, as FLIP).
    if (step === 'l2-buy') syncBoxBonus();
    if (step === 'l2-box-flip') relabelWhaleBoon();
    syncNextBoxButton();
    // The popup re-disables BUY IN from the desk's wallet gate; the practice purchase needs none.
    if (step === 'l2-buy') for (const selector of boxBuySelectors()) {
      frameDocument.querySelectorAll(selector).forEach(control => { if (control.disabled) { control.disabled = false; control.removeAttribute('title'); } });
    }
    if (step === 'l3-buy') for (const selector of passBuySelectors()) {
      const control = frameQuery(selector);
      if (control?.disabled) { control.disabled = false; control.removeAttribute('title'); }
    }
    // Repaint the locks and the ring when the popup opens, closes or its order changes.
    if (step === 'l2-dgn-ticket') paintDgnRunningWin();
    paintDgnChart();
    const key = step + ':' + boxDialogOpen() + ':' + passShopOpen() + ':' + largeBoxCount() + ':' + battleTableOpen() + ':' + battleFinished()
      + ':' + (DGN_GUIDES[step] ? degenPhase() : '');
    if (key !== watchKey) {
      watchKey = key; render();
      // On a short phone the shop scrolls: bring the whale pass's button into view.
      if (step === 'l3-buy' && passShopOpen()) frameQuery(PASS_BUY)?.scrollIntoView({ block: 'nearest' });
    }
    // The popup reflows as its order and bonus rows fill in: keep the rings on their controls.
    else if (step === 'l2-buy' || step === 'l3-buy') updateSpotlight();
    if (step !== 'l2-buy' && step !== 'l3-buy' && !REVEAL_STEPS.has(step) && step !== 'l4-battle' && !battleTableOpen()) { clearInterval(watchTimer); watchTimer = 0; }
  }, 150);
}

// The bought card's winnings count up as its bubbles open: each pop shows what the points so far
// would pay. A FLIP card at the lesson's activity score (14) with no drawn wilds pays these
// multiples of its stake by score (degenerettePayoutTable: base x 9,040 / 1,000,000), before its
// survival flip. FLIP shows in whole tokens. The overlay itself only counts a card once all four bubbles are open, so the
// lesson shows its own readout in the amount's place until the result.
const DGN_RUN_MULTIPLIERS = [0, 0, 0, 0.452, 2.712, 9.04, 90.4, 565, 16428.64512, 207920];
function dgnOpenPoints() {
  return [0, 1, 2, 3].reduce((sum, quadrant) => {
    const cell = frameQuery('reveal-overlay .dgn-pop__cell--q' + quadrant);
    return sum + (cell?.classList.contains('is-open') ? Number(cell.dataset.points) || 0 : 0);
  }, 0);
}
// Beside the card, on screens with room for it: what every score pays on this card, the row for
// the points opened so far lit.
let dgnChart = null;
function paintDgnChart() {
  const cells = frameReady && currentStep().id === 'l2-dgn-ticket' && innerWidth > 1100
    ? [0, 3].map(quadrant => frameQuery('reveal-overlay .dgn-pop__cell--q' + quadrant)) : [];
  const box = cells.length && cells.every(visible) ? frame.getBoundingClientRect() : null;
  const first = box && cells[0].getBoundingClientRect(), last = box && cells[1].getBoundingClientRect();
  const width = 250, right = first ? box.left + first.left - 40 : 0;
  if (!first || right - width < 16) { if (dgnChart) dgnChart.hidden = true; return; }
  if (!dgnChart) {
    dgnChart = document.createElement('aside');
    dgnChart.className = 'tut-dgn-chart';
    dgnChart.setAttribute('aria-label', 'Degenerette payouts');
    const rows = [9, 8, 7, 6, 5, 4, 3].map(points => {
      const pays = LESSON_2_DGN_STAKE_FLIP * DGN_RUN_MULTIPLIERS[points];
      return '<tr data-points="' + points + '"><td>' + points + '</td><td>'
        + Math.floor(pays + 1e-6).toLocaleString('en-US') + '</td></tr>';
    }).join('');
    dgnChart.innerHTML = '<h3>Payouts</h3><p><img src="' + CURRENCY_ICONS.FLIP + '" alt="">' + LESSON_2_DGN_STAKE_FLIP
      + ' FLIP card, before the survival flip</p><table><thead><tr><th>Points</th><th>Pays (FLIP)</th></tr></thead><tbody>'
      + rows + '<tr data-points="0"><td>0–2</td><td>0</td></tr></tbody></table>';
    document.body.append(dgnChart);
  }
  dgnChart.hidden = false;
  const top = box.top + (first.top + last.bottom) / 2 - dgnChart.offsetHeight / 2;
  Object.assign(dgnChart.style, { left: Math.round(right - width) + 'px', top: Math.round(Math.max(52, top)) + 'px', width: width + 'px' });
  const points = Math.min(9, dgnOpenPoints()), lit = points < 3 ? 0 : points;
  for (const row of dgnChart.querySelectorAll('tbody tr')) row.classList.toggle('is-lit', Number(row.dataset.points) === lit);
}
let dgnRun = null;
function paintDgnRunningWin() {
  const root = frameDocument?.documentElement;
  const amount = frameQuery('reveal-overlay .dgn-winnings__value:not(.tut-dgn-run)');
  const live = !reviewingPage() && !state.dgnOpened && amount && !revealShowsResult() && dgnOpenBubbles();
  if (!live) { root?.removeAttribute('data-tutorial-dgn-run'); return; }
  let run = amount.parentElement.querySelector('.tut-dgn-run');
  if (!run) {
    run = amount.cloneNode(false);
    run.classList.add('tut-dgn-run');
    run.removeAttribute('id');
    amount.after(run);
    dgnRun = { element: run, shown: 0, target: -1, frame: 0 };
  }
  root.setAttribute('data-tutorial-dgn-run', '');
  const target = LESSON_2_DGN_STAKE_FLIP * (DGN_RUN_MULTIPLIERS[Math.min(dgnOpenPoints(), 9)] || 0);
  if (dgnRun.element !== run) dgnRun = { element: run, shown: 0, target: -1, frame: 0 };
  if (target === dgnRun.target) return;
  // Count from what shows now to the new amount, as the overlay's own readout does.
  const win = frameWindow, from = dgnRun.shown, start = win.performance.now();
  dgnRun.target = target;
  win.cancelAnimationFrame(dgnRun.frame);
  const format = value => Math.floor(value + 1e-6).toLocaleString('en-US') + ' FLIP';
  const step = () => {
    const progress = Math.max(0, Math.min(1, (win.performance.now() - start) / 420)), eased = 1 - Math.pow(1 - progress, 3);
    dgnRun.shown = from + (target - from) * eased;
    run.textContent = format(progress < 1 ? dgnRun.shown : target);
    run.classList.toggle('is-win', dgnRun.shown > 0);
    if (progress < 1) dgnRun.frame = win.requestAnimationFrame(step);
  };
  dgnRun.frame = win.requestAnimationFrame(step);
}
function applyFramePresentation() {
  void frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.ensureStep?.(currentStep().id, currentStep().lesson)?.catch?.(() => {});
  frameDocument.documentElement.dataset.tutorialStep = currentStep().id;
  // The coin idles in the production pre-flip spin until it is clicked (Lessons 1 and 4).
  const coinWaiting = currentStep().id === 'coin' ? !state.coinWon : currentStep().id === 'l4-coin' ? !state.coinLost : false;
  frameDocument.documentElement.toggleAttribute('data-tutorial-coin-idle', coinWaiting && !coinAnimating && !reviewingPage());
  // The Degenerette card lets only the bubbles its phase names be popped.
  const dgnTargets = degenTargets();
  if (dgnTargets) frameDocument.documentElement.dataset.tutorialDgnTarget = dgnTargets.join(' ');
  else delete frameDocument.documentElement.dataset.tutorialDgnTarget;
  frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.paintGame(state, { step: currentStep().id, coinAnimating });
  const hint = frameQuery('app-daily-flip [data-bind="df-reveal-hint"]');
  const showHint = !reviewingPage() && !coinAnimating
    && (currentStep().id === 'coin' || (currentStep().id === 'l4-coin' && !state.coinLost));
  if (hint && hint.hidden === showHint) hint.hidden = !showHint;
  // The cabinet's draw key stays disabled until its board holds a day.
  if (onDrawFace() && frameQuery(DRAW_BOARD)?.dataset.tutorialFixture !== drawFixtureKey()) installDrawFixture();
  paintCabinet(); tagDrawQuadrants();
  if (SPIN_STEPS.has(currentStep().id) && !state.mainSpinComplete) frameQuery(DRAW_BOARD)?.startTutorialAttract?.();
  syncLevelPopup(); syncCraps(); syncReveal(); watchStep(); paintQuestToast(); paintControlLocks(); updateSpotlight();
}
function targetElement() {
  const id = currentStep().id;
  // Once the coin has won, the highlight moves from the coin to the multiplier bar.
  if (id === 'coin' && state.coinWon) return frameQuery('app-daily-flip .df-modifier-meter-slot');
  // Once Lesson 4's coin has lost, it moves to the bet that lost.
  if (id === 'l4-coin' && state.coinLost) return frameQuery('app-daily-flip [data-bind="df-bet-oval"]');
  // The purchase rings one control at a time.
  if (id === 'l2-buy') { const next = boxBuySelectors()[0]; return next ? frameQuery(next) : null; }
  if (id === 'l3-buy') { const next = passBuySelectors()[0]; return next ? frameQuery(next) : null; }
  if (id === 'l4-tickets') return frameQuery(ticketControl());
  if (id === 'l4-bets') {
    const phase = crapsPhase();
    return frameQuery(!crapsWanted() ? (cabinetLayout() ? GAMES_LINK : CRAPS_TAB) : phase === 'place' ? 'app-craps-entry .craps-entry__mini-felt' : phase === 'save' ? CRAPS_SET : CRAPS_SECTION);
  }
  // A phone shows the prize pool as a bar above the drawing.
  if (id === 'l4-target' && !cabinetLayout()) return frameQuery('app-pool-progress');
  // The rating shows on the cabinet's readout, and on a phone in the quest panel.
  if (id === 'l3-rating' && !cabinetLayout()) return frameQuery(RATING_CHIP);
  if (id === 'l4-battle' && (state.battleOpened || battleTableOpen())) return null;
  return currentStep().target ? frameQuery(currentStep().target) : null;
}
// The box around every element the page lights (pop-rest lights two quadrants).
function targetBounds(target) {
  const all = target === targetElement() && currentStep().target && target.matches(currentStep().target) ? [...frameDocument.querySelectorAll(currentStep().target)] : [target];
  const rects = all.map(node => node.getBoundingClientRect()).filter(rect => rect.width && rect.height);
  if (!rects.length) return { width: 0, height: 0 };
  const left = Math.min(...rects.map(rect => rect.left)), top = Math.min(...rects.map(rect => rect.top));
  const right = Math.max(...rects.map(rect => rect.right)), bottom = Math.max(...rects.map(rect => rect.bottom));
  return { left, top, right, bottom, width: right - left, height: bottom - top, count: rects.length };
}
function spotlightElement() {
  // Light the whole Buy In board, then ring the BUY ONE button on it.
  if (currentStep().id === 'buy-ticket') return targetElement()?.closest('.replay-ticket') || targetElement();
  // Lesson 2 lights the Buy In board, then the popup while it is open.
  if (currentStep().id === 'l2-buy') {
    if (state.boxesBought) return null;
    if (boxDialogOpen()) return frameQuery('[data-bind="dgx-dialog"] [data-bind="dgx-card"]');
    return frameQuery(LUCKBOXES) || targetElement();
  }
  // The pass purchase lights the PASSES tile, then the shop.
  if (currentStep().id === 'l3-buy') return state.whalePass ? null : passShopOpen() ? frameQuery(PASS_SHOP) : frameQuery(PASSES);
  // The ticket section is lit whole, with LEVEL 3 ringed on it.
  if (currentStep().id === 'l4-tickets' && ticketsShown) return frameQuery('app-tickets-inventory .app-tickets-inventory') || targetElement();
  // So is the craps section, with the bet table or its button ringed.
  if (currentStep().id === 'l4-bets' && crapsWanted()) return frameQuery(CRAPS_SECTION) || targetElement();
  // The Degenerette buy lights the whole Degenerette quadrant, then rings QUICK PLAY on it.
  if (currentStep().id === 'l2-dgn-buy') return frameQuery('.site-degenerette-cell') || targetElement();
  // The spin lights the whole jackpot cabinet, then rings SPIN JACKPOT on it.
  if (SPIN_STEPS.has(currentStep().id)) return frameQuery('.jackpot-hero__machine') || targetElement();
  // The coinflip page spotlights the whole widget and highlights the coin, then the bar.
  if (currentStep().id === 'coin' || currentStep().id === 'l4-coin') return frameQuery('app-daily-flip') || targetElement();
  // The last pops compare every quadrant, so the whole draw board is lit.
  if (currentStep().id === 'pop-rest') return frameQuery('#site-draw-board .replay-ticket') || targetElement();
  return targetElement();
}
// Quest pages light a second area beside the toast: the QUESTS rail (streak, rating
// and the quest cards).
const QUEST_STEPS = new Set(['quest', 'l2-quests-done']);
const RATING_CHIP = 'app-quest-panel [data-bind="qst-score-control"]';
function extraSpotlightElement() {
  // The quest panel itself: on a phone its page goes on to show the referral strip below it.
  if (QUEST_STEPS.has(currentStep().id)) return frameQuery('.quest-banner app-quest-panel') || frameQuery('.quest-banner');
  // The rating is on the cabinet's readout and in the quest rail below it.
  if (currentStep().id === 'l3-rating' && cabinetLayout()) return frameQuery(RATING_CHIP);
  return null;
}
// One dim with a rounded hole per lit box, so neither box darkens the other.
function paintSpotlightDim(boxes) {
  const dim = outer('spot-dim');
  if (!boxes.length) { dim.classList.remove('is-visible'); return; }
  const peekBox = ticketPeekBox();
  if (peekBox) boxes = [...boxes, peekBox];
  // Overlapping holes would cancel each other under the even-odd fill and dim what both light,
  // so boxes that touch are lit as one.
  boxes = boxes.map(box => ({ ...box }));
  for (let merged = true; merged;) {
    merged = false;
    for (let i = 0; i < boxes.length && !merged; i++) for (let j = i + 1; j < boxes.length && !merged; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
        boxes.splice(j, 1);
        boxes[i] = { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) };
        merged = true;
      }
    }
  }
  const hole = ({ left, top, right, bottom }) => {
    const r = Math.min(12, (right - left) / 2, (bottom - top) / 2);
    return 'M' + (left + r) + ' ' + top + 'H' + (right - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + right + ' ' + (top + r)
      + 'V' + (bottom - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (right - r) + ' ' + bottom + 'H' + (left + r)
      + 'A' + r + ' ' + r + ' 0 0 1 ' + left + ' ' + (bottom - r) + 'V' + (top + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (left + r) + ' ' + top + 'Z';
  };
  dim.style.clipPath = 'path(evenodd, "M0 0H' + innerWidth + 'V' + innerHeight + 'H0Z' + boxes.map(hole).join('') + '")';
  dim.classList.add('is-visible');
}
function scrollToCurrentTarget() {
  if (lastScrolledStep === state.step) return;
  lastScrolledStep = state.step;
  const target = spotlightElement();
  if (!target) { updateSpotlight(); return; }
  target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  if (!cabinetLayout() && getComputedStyle(target).position !== 'fixed') {
    const available = innerHeight - outer('coach').getBoundingClientRect().height - 80;
    const rect = target.getBoundingClientRect();
    const desiredTop = 52 + Math.max(0, (available - rect.height) / 2);
    frameWindow.scrollBy(0, rect.top - desiredTop);
  }
  setTimeout(updateSpotlight, 0);
  setTimeout(updateSpotlight, 180);
}
function updateSpotlight() {
  const ring = outer('focus-ring');
  const actionRing = outer('action-ring');
  const extraRing = outer('focus-ring-extra');
  actionRing.classList.remove('is-visible');
  extraRing.classList.remove('is-visible');
  ring.classList.remove('is-multi');
  paintSpotlightDim([]);
  outer('coach-pointer').hidden = true;
  if (!frameReady || activeRevealKind || BADGE_STEPS.has(currentStep().id) || document.body.classList.contains('is-welcome')
    || document.body.classList.contains('is-finale') || battleTableOpen()) {
    ring.classList.remove('is-visible'); resetCoachPosition();
    // On desktop a Degenerette card's explainer sits beside the card, where the eye is while
    // popping, rather than in the corner (its text changes with every bubble).
    const card = frameReady && activeRevealKind && innerWidth >= 1100 ? dgnCardBounds() : null;
    if (card) positionCoachNear(card);
    return;
  }
  const target = spotlightElement();
  if (!target) { ring.classList.remove('is-visible'); resetCoachPosition(); return; }
  const rect = targetBounds(target);
  if (!rect.width || !rect.height) { ring.classList.remove('is-visible'); return; }
  // A board tile is lit exactly, with the board's rounded corner where it has one;
  // anything else gets a small margin.
  const tile = target.matches('.replay-tq, .replay-ticket') && rect.count === 1;
  const pad = tile ? 0 : 8;
  // The bet oval's TODAY'S BET label sits on its top edge, above the oval's own box.
  const padTop = target.matches('[data-bind="df-bet-oval"]') ? 18 : pad;
  const left = Math.max(4, rect.left - pad), top = Math.max(44, rect.top - padTop);
  const right = Math.min(innerWidth - 4, rect.right + pad), bottom = Math.min(innerHeight - 4, rect.bottom + pad);
  Object.assign(ring.style, { left: left + 'px', top: top + 'px', width: (right - left) + 'px', height: (bottom - top) + 'px',
    borderRadius: tile ? boardCornerRadii(target, rect) : '' });
  ring.classList.toggle('is-tile', tile);
  ring.classList.add('is-visible');
  const extra = extraSpotlightElement()?.getBoundingClientRect();
  let lit = { left, top, right, bottom };
  if (extra?.width && extra?.height) {
    const box = { left: Math.max(4, extra.left - 8), top: Math.max(44, extra.top - 8),
      right: Math.min(innerWidth - 4, extra.right + 8), bottom: Math.min(innerHeight - 4, extra.bottom + 8) };
    Object.assign(extraRing.style, { left: box.left + 'px', top: box.top + 'px', width: (box.right - box.left) + 'px', height: (box.bottom - box.top) + 'px' });
    extraRing.classList.add('is-visible');
    ring.classList.add('is-multi');
    paintSpotlightDim([{ left, top, right, bottom }, box]);
    lit = { left: Math.min(left, box.left), top: Math.min(top, box.top), right: Math.max(right, box.right), bottom: Math.max(bottom, box.bottom) };
  } else if (ticketPeekBox()) {
    // The ring's own shadow would dim the ticket beside the board: dim through holes instead.
    ring.classList.add('is-multi');
    paintSpotlightDim([{ left, top, right, bottom }]);
  }
  // The multiplier bar's highlight is drawn inside the frame (tutorial-frame.css) so
  // the bar's 210% readout can sit on top of its line.
  const barLit = currentStep().id === 'coin' && state.coinWon;
  frameQuery('app-daily-flip .df-modifier-meter-slot')?.classList.toggle('tutorial-highlight', barLit);
  // Once clicked, the coin flips without its highlight.
  if (target !== targetElement() && !barLit && currentStep().id !== 'pop-rest' && !(COIN_FLIP_STEPS.has(currentStep().id) && coinAnimating)) {
    const control = targetElement();
    const action = control?.getBoundingClientRect();
    if (action?.width && action?.height) {
      const radius = parseFloat(frameWindow.getComputedStyle(control).borderTopLeftRadius) || 4;
      Object.assign(actionRing.style, { left: (action.left - 4) + 'px', top: (action.top - 4) + 'px',
        width: (action.width + 8) + 'px', height: (action.height + 8) + 'px',
        borderRadius: control.matches('.df-coin') ? '50%' : (radius + 4) + 'px' });
      actionRing.classList.add('is-visible');
    }
  }
  if ((boxBuyPhase() || passBuyPhase()) && !reviewingPage() && pointCoachAtBuyControl()) return;
  outer('coach').style.removeProperty('width');
  if (innerWidth <= 760 && bottom <= innerHeight - outer('coach').getBoundingClientRect().height - 24) {
    Object.assign(outer('coach').style, { top: 'auto', bottom: '10px', left: '10px', right: '10px' });
  } else {
    // Keep the dialogue beside the whole cabinet so it never covers the board.
    const besideCabinet = currentStep().id === 'buy-ticket' || JACKPOT_STEPS.has(currentStep().id)
      || (currentStep().id === 'l2-buy' && !boxDialogOpen()) || (currentStep().id === 'l3-buy' && !passShopOpen());
    const cabinet = besideCabinet && cabinetLayout() ? frameQuery('.jackpot-hero__machine')?.getBoundingClientRect() : null;
    // The quest toast sits under the empty board: keep the coinflip bet beside it in view.
    positionCoachNear(cabinet?.width ? cabinet : { ...lit, width: lit.right - lit.left, height: lit.bottom - lit.top },
      { vertical: currentStep().id === 'quest' || currentStep().id === 'l2-quests-done' });
  }
}
// The purchase's coach points at the next control: on desktop it sits over the board's
// fourth tile (or beside the popup) with an arrow to its left; on a phone it stays docked
// and points up when the control is above it.
function pointCoachAtBuyControl() {
  const coach = outer('coach'), pointer = outer('coach-pointer');
  const control = targetElement()?.getBoundingClientRect();
  if (!control?.width) return false;
  const size = coach.getBoundingClientRect();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const midY = control.top + control.height / 2, gap = 16;
  if (innerWidth <= 760 || (!cabinetLayout() && (boxDialogOpen() || passShopOpen()))) {
    if (innerWidth <= 760) {
      Object.assign(coach.style, { top: 'auto', bottom: '10px', left: '10px', right: '10px' });
    } else {
      const dockWidth = Math.min(560, innerWidth - 20);
      Object.assign(coach.style, { top: 'auto', bottom: '10px', left: Math.round((innerWidth - dockWidth) / 2) + 'px', right: 'auto', width: dockWidth + 'px' });
    }
    const top = coach.getBoundingClientRect().top;
    if (control.bottom + gap > top) return true;
    pointer.dataset.side = 'up';
    Object.assign(pointer.style, { left: Math.round(clamp(control.left + control.width / 2, 30, innerWidth - 30) - 9) + 'px', top: Math.round(top - 9) + 'px' });
    pointer.hidden = false;
    return true;
  }
  coach.style.removeProperty('width');
  // The pass shop is wide and sits at the top: the coach goes under it, pointing up at BUY.
  if (passShopOpen()) {
    const shop = frameQuery(PASS_SHOP).getBoundingClientRect(), x = control.left + control.width / 2;
    const top = Math.min(shop.bottom + gap, innerHeight - size.height - 10), left = clamp(x - size.width / 2, 10, innerWidth - size.width - 10);
    Object.assign(coach.style, { left: Math.round(left) + 'px', top: Math.round(top) + 'px', right: 'auto', bottom: 'auto' });
    pointer.dataset.side = 'up';
    Object.assign(pointer.style, { left: Math.round(x - 9) + 'px', top: Math.round(top - 9) + 'px' });
    pointer.hidden = false;
    return true;
  }
  let left;
  if (boxDialogOpen()) {
    const card = frameQuery('[data-bind="dgx-dialog"] [data-bind="dgx-card"]').getBoundingClientRect();
    left = card.right + gap;
    // No room beside the popup: let the normal placement handle it.
    if (left + size.width > innerWidth - 10) return false;
  } else left = control.right + gap;
  const top = clamp(midY - size.height / 2, 52, innerHeight - size.height - 10);
  Object.assign(coach.style, { left: Math.round(left) + 'px', top: Math.round(top) + 'px', right: 'auto', bottom: 'auto' });
  pointer.dataset.side = 'left';
  Object.assign(pointer.style, { left: Math.round(left - 9) + 'px', top: Math.round(clamp(midY, top + 20, top + size.height - 20) - 9) + 'px' });
  pointer.hidden = false;
  return true;
}
// Round only the spotlight corners the tile shares with the board's outer edge.
function boardCornerRadii(tile, rect) {
  const board = tile.matches('.replay-ticket') ? tile : tile.closest('.replay-ticket') || tile.parentElement;
  const outer = board.getBoundingClientRect();
  const style = frameWindow.getComputedStyle(board);
  const near = (a, b) => Math.abs(a - b) < 3;
  const corner = (name, x, y) => (near(rect[x], outer[x]) && near(rect[y], outer[y]) ? style[name] : '0px');
  return [corner('borderTopLeftRadius', 'left', 'top'), corner('borderTopRightRadius', 'right', 'top'),
    corner('borderBottomRightRadius', 'right', 'bottom'), corner('borderBottomLeftRadius', 'left', 'bottom')].join(' ');
}
function blockFrameEvent(event) { event.preventDefault(); event.stopImmediatePropagation(); }
function overlayIsOpen() { const overlay = frameQuery('reveal-overlay [data-bind="rvl-backdrop"]'); return !!overlay && !overlay.hidden; }
function eventIsAllowed(event) { return allowedSelectorsForStep(currentStep().id).some(selector => event.target.closest?.(selector)); }
function guardFrameEvent(event) {
  if (scriptedClick) return;
  // The battle table is the production replay: its own controls stay live.
  if (battleTableOpen() && event.target.closest?.('app-craps-table')) return;
  if (outer('wallet-prompt').open) { blockFrameEvent(event); return; }
  if (activeRevealKind && overlayIsOpen()) return;
  if (event.type === 'keydown' && event.key === 'Tab') return;
  // The Luckbox popup writes its order into the desk's own inputs.
  if (currentStep().id === 'l2-buy' && ['input', 'change'].includes(event.type)
    && event.target.closest?.('app-decimator-panel, [data-bind="dgx-dialog"]')) return;
  const interactive = event.target.closest?.('button,a,input,select,textarea,canvas,[role="button"]');
  if (interactive && !eventIsAllowed(event)) blockFrameEvent(event);
  if (['submit', 'input', 'change'].includes(event.type)) blockFrameEvent(event);
}
function handleFrameClick(event) {
  if (scriptedClick) return;
  if (battleTableOpen() && event.target.closest?.('app-craps-table')) return;
  if (restoringPage) {
    if (event.target.closest('[data-bind="rvl-close"]')) return;
    blockFrameEvent(event); return;
  }
  if (outer('wallet-prompt').open) { blockFrameEvent(event); return; }
  if (event.target.closest?.(LEARN_LINK)) return;
  if (activeRevealKind && overlayIsOpen()) {
    // A Luckbox opens with taps on its case and card; its result button moves the lesson on.
    if (REVEAL_STEPS.has(currentStep().id)) {
      if (DGN_GUIDES[currentStep().id] && !reviewingPage() && !tutorialStepOpened(state)) armDrawHold();
      if (!event.target.closest('.rvl-collect-cta')) return;
      blockFrameEvent(event);
      if (tutorialStepOpened(state)) { getAudioContext(); dispatch(currentStep().action); tone('tap'); }
      return;
    }
    // The native vessel opens the pack; only its visible art is a click target.
    // Keep a stray click on the backdrop from skipping the reveal animation.
    if (!event.target.closest('[data-bind="rvl-pack"], .rvl-ticket-actions button')) blockFrameEvent(event);
    return;
  }
  // The Luckbox popup and the desk behind it take the clicks; BUY IN is the practice purchase.
  if (currentStep().id === 'l2-buy' && !reviewingPage() && eventIsAllowed(event)) {
    if (!event.target.closest(BOX_CONFIRM)) return;
    blockFrameEvent(event);
    getAudioContext(); buyBoxes();
    return;
  }
  // The pass shop opens and closes by itself; BUY WHALE PASS is the practice purchase.
  if (currentStep().id === 'l3-buy' && !reviewingPage() && eventIsAllowed(event)) {
    if (!event.target.closest(PASS_BUY)) return;
    blockFrameEvent(event);
    getAudioContext(); buyPass();
    return;
  }
  // The tab and LEVEL 3 turn the lesson's page, which opens them; closing the tickets moves on.
  if (currentStep().id === 'l4-tickets' && !reviewingPage() && eventIsAllowed(event)) {
    blockFrameEvent(event); getAudioContext(); advanceTickets();
    return;
  }
  if (currentStep().id === 'l4-level' && !reviewingPage() && eventIsAllowed(event)) {
    blockFrameEvent(event); getAudioContext(); dispatch('continue-level'); tone('tap');
    return;
  }
  // The bet table takes its own chips; the lesson opens the section and saves the bets.
  if (currentStep().id === 'l4-bets' && !reviewingPage() && eventIsAllowed(event)) {
    getAudioContext();
    if (event.target.closest([CRAPS_SPOTS, CRAPS_RANDOM].join())) { tone('tap'); setTimeout(() => { if (frameReady && currentStep().id === 'l4-bets') render(); }, 0); return; }
    blockFrameEvent(event); void advanceBets();
    return;
  }
  // The draw board's own spin and bubbles run the practice draw, and its dice open the battle.
  if (JACKPOT_STEPS.has(currentStep().id) && !reviewingPage() && eventIsAllowed(event)) {
    if (currentStep().id === 'l4-battle') battleOpening = true;
    return;
  }
  // The practice purchase never reaches the production buy owner.
  blockFrameEvent(event);
  if (!eventIsAllowed(event)) return;
  if (SPIN_STEPS.has(currentStep().id)) void navigateTutorial('next-page');
  else if (currentStep().id === 'buy-ticket') openPracticeWallet();
  // The Quick Play is the practice bet: no wallet after Lesson 1, straight to the card.
  else if (currentStep().id === 'l2-dgn-buy' && reviewingPage()) { getAudioContext(); void navigateTutorial('next-page'); tone('tap'); }
  else if (currentStep().id === 'l2-dgn-buy') { getAudioContext(); dispatch('buy-dgn'); tone('reveal'); }
  else if (currentStep().id === 'pack') { dispatch('open-pack'); tone('reveal'); }
  else if (COIN_FLIP_STEPS.has(currentStep().id)) flipCoin();
}
// The production coin's reveal classes, ending on a win (Lesson 1) or a loss (Lesson 4);
// the result is scripted.
function flipCoin() {
  const inner = frameQuery('app-daily-flip .df-coin3d__inner');
  const lose = currentStep().id === 'l4-coin';
  if (coinAnimating || (lose ? state.coinLost : state.coinWon) || !COIN_FLIP_STEPS.has(currentStep().id) || !inner) return;
  coinAnimating = true;
  inner.classList.add('df-reveal-active', 'df-reveal-track--comet', lose ? 'df-reveal-bias--loss-heavy' : 'df-reveal-bias--win-heavy',
    lose ? 'df-reveal-ending--loss' : 'df-reveal-ending--win');
  inner.style.setProperty('--df-track-duration', '2400ms'); inner.style.setProperty('--df-ending-duration', '520ms');
  paintControlLocks(); updateSpotlight(); tone('spin');
  // Land on the win, hold a beat, then light the multiplier bar and run its sweep;
  // the payout page follows once the bar settles. A loss lands and stays.
  coinTimer = setTimeout(() => {
    tone(lose ? 'miss' : 'reveal');
    coinTimer = setTimeout(() => {
      coinAnimating = false;
      if (lose) { coinTimer = 0; dispatch('coin-lost'); return; }
      dispatch('coin-won');
      const panel = frameQuery('app-daily-flip');
      panel?.playTutorialWinMeter?.((BigInt(Math.round(state.coinBet * TUTORIAL_COINFLIP_PERCENT / 100)) * 10n ** 18n).toString());
      updateSpotlight();
      coinTimer = setTimeout(() => {
        coinTimer = 0;
        dispatch('coin-complete'); tone('good');
      }, 1600 + 850 + 1200);
    }, 1000);
  }, 2920);
}
function stopCoin() {
  clearTimeout(coinTimer); coinTimer = 0; coinAnimating = false;
  frameQuery('app-daily-flip .df-coin3d__inner')?.classList.remove('df-reveal-active', 'df-reveal-track--comet',
    'df-reveal-bias--win-heavy', 'df-reveal-ending--win', 'df-reveal-bias--loss-heavy', 'df-reveal-ending--loss');
}
// Next on a page waiting for its action does that action without its animation and lands
// where the player would have: on the same page with its result showing, or the page after.
async function skipStep() {
  if (!frameReady || restoringPage) return;
  const id = currentStep().id;
  getAudioContext(); tone('tap');
  if (id === 'buy-ticket') { outer('wallet-prompt').close(); document.body.classList.remove('is-wallet-open'); dispatch('buy'); return; }
  if (id === 'pack') { dispatch('open-pack'); tone('reveal'); return; }
  // The coin shows its win first; the next Next moves on.
  if (id === 'coin') { stopCoin(); if (!state.coinWon) { dispatch('coin-won'); tone('good'); } else dispatch('coin-complete'); return; }
  if (id === 'l4-coin') { stopCoin(); dispatch('coin-lost'); tone('miss'); return; }
  if (id === 'l2-buy') { await advanceBoxBuy(); return; }
  if (id === 'l3-buy') { await advancePassBuy(); return; }
  if (id === 'l4-tickets') { advanceTickets(); return; }
  if (id === 'l4-bets') { void advanceBets(); return; }
  if (id === 'l2-dgn-buy') { dispatch('buy-dgn'); tone('reveal'); return; }
  // The bought card's bubbles each have their own page text: Next pops one at a time.
  if (id === 'l4-pack') { if (!tapBoxReveal()) dispatch('pass-pack-opened'); return; }
  if (id === 'l2-dgn-ticket') { if (!popNextDgnBubble() && !tapBoxReveal()) { dispatch('dgn-opened'); tone('good'); } return; }
  // Skip opens the box on screen too; the watcher marks the page open once its result shows.
  if (BOX_STEPS.has(id)) { if (!tapBoxReveal()) { dispatch('box-opened'); tone('reveal'); } return; }
  if (id === 'l4-battle') { openBattle(); render(); return; }
  // A draw page pops its bubbles one per Next, on the board, as the player would.
  if (!SPIN_STEPS.has(id) && popNextBoardBubble(id)) return;
  restoringPage = true;
  try {
    if (SPIN_STEPS.has(id)) dispatch('spin-complete');
    else for (const quadrant of tutorialPopQuadrants(id)) if (!state.popped.includes(quadrant)) dispatch('pop', { quadrant });
    await restoreDrawBoard();
  } finally {
    restoringPage = false;
    render(true);
  }
}
// Lesson 1's bubble pages keep the player's ticket in view to compare with the board; each pop
// page brings forward the ticket's badge in the quadrants it pops.
const TICKET_PEEK = { bubbles: [], 'pop-common': [0], 'pop-silver': [2], 'pop-rest': [1, 3] };
function ticketPeek() {
  const peek = frameDocument?.querySelector('.tut-ticket-peek');
  return peek?.isConnected ? peek : null;
}
function syncTicketPeek() {
  const focus = frameReady ? TICKET_PEEK[currentStep().id] : null;
  let peek = ticketPeek();
  if (!focus) { if (peek) peek.hidden = true; return; }
  if (!peek) {
    // The app's own paper ticket, as the ticket pages show it.
    peek = frameDocument.createElement('aside');
    peek.className = 'tut-ticket-peek';
    peek.setAttribute('aria-label', 'Your ticket');
    peek.innerHTML = '<span class="tut-ticket-peek__label">Your ticket</span>';
    peek.appendChild(frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.buildPaperTicket(ACTIVE_TICKET_TRAITS, false));
    frameDocument.body.appendChild(peek);
  }
  peek.hidden = false;
  peek.classList.toggle('has-focus', focus.length > 0);
  peek.querySelectorAll('.trait-quadrant').forEach((cell, quadrant) => cell.classList.toggle('is-focus', focus.includes(quadrant)));
  placeTicketPeek();
}
// Desktop: above the explainer, beside the board. Phone: above the board, where the
// jackpot header sits. The frame fills the window, so its coordinates are the page's.
function placeTicketPeek() {
  const peek = ticketPeek();
  if (!peek || peek.hidden) return;
  const size = peek.getBoundingClientRect(), gap = 10, topEdge = 50;
  let left, top;
  const board = frameQuery('#site-draw-board .replay-ticket')?.getBoundingClientRect();
  if (innerWidth > 760) {
    const coach = outer('coach').getBoundingClientRect();
    left = coach.left; top = coach.top - size.height - gap;
    if (top < topEdge) top = coach.bottom + gap <= innerHeight - size.height - 8 ? coach.bottom + gap : topEdge;
  } else if (board?.width) {
    left = board.right - size.width; top = Math.max(topEdge, board.top - size.height - 8);
  } else { peek.hidden = true; return; }
  peek.style.left = Math.round(Math.max(8, Math.min(innerWidth - size.width - 8, left))) + 'px';
  peek.style.top = Math.round(top) + 'px';
}
// The dimming is drawn over the frame: the ticket gets its own lit hole.
function ticketPeekBox() {
  const peek = ticketPeek();
  if (!peek || peek.hidden) return null;
  const r = peek.getBoundingClientRect();
  return r.width ? { left: r.left - 2, top: r.top - 2, right: r.right + 2, bottom: r.bottom + 2 } : null;
}
function dgnCardBounds() {
  if (!DGN_GUIDES[currentStep().id]) return null;
  const cells = [0, 1, 2, 3].map(quadrant => frameQuery('reveal-overlay .dgn-pop__cell--q' + quadrant));
  if (!cells.every(visible)) return null;
  const rects = cells.map(cell => cell.getBoundingClientRect());
  const left = Math.min(...rects.map(r => r.left)), top = Math.min(...rects.map(r => r.top));
  const right = Math.max(...rects.map(r => r.right)), bottom = Math.max(...rects.map(r => r.bottom));
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}
function popNextBoardBubble(id) {
  const board = frameQuery(DRAW_BOARD);
  const next = tutorialPopQuadrants(id).find(quadrant => !state.popped.includes(quadrant));
  if (!board || next == null) return false;
  const tile = next === CENTER_POP ? board.querySelector('[data-bind="center"]') : board.querySelectorAll('.replay-tq')[next];
  const bubble = tile?.querySelector('.replay-bubble-trigger');
  if (!visible(bubble)) return false;
  // The board's pop observer counts it once its result shows.
  scriptedClick = true;
  try { bubble.click(); } finally { scriptedClick = false; }
  return true;
}
function popNextDgnBubble() {
  const open = dgnOpenBubbles();
  const quadrant = open ? open.indexOf(false) : -1;
  if (quadrant < 0) return false;
  const cell = frameQuery('reveal-overlay .dgn-pop__cell--q' + quadrant);
  // As a player's tap does, so the draw waits on the last bubble's page for Next.
  if (DGN_GUIDES[currentStep().id] && !reviewingPage() && !tutorialStepOpened(state)) armDrawHold();
  scriptedClick = true;
  try { (cell.querySelector('button') || cell).click(); } finally { scriptedClick = false; }
  return true;
}
function openPracticeWallet() {
  if (currentStep().id !== 'buy-ticket' || outer('wallet-prompt').open) return;
  outer('wallet-prompt').showModal();
  positionWalletCoach();
  tone('tap');
}
// Point the wallet explainer at Confirm: beside the wallet when there is room,
// otherwise below it with the wallet moved to the top of the screen.
function positionWalletCoach() {
  const prompt = outer('wallet-prompt');
  const box = outer('wallet-coach');
  const confirm = prompt.querySelector('.tut-wallet__actions [data-action="wallet-confirm"]');
  if (!prompt.open || !box || !confirm) return;
  const edge = 10, gap = 16;
  const beside = innerWidth - prompt.getBoundingClientRect().right >= 320 + gap + edge;
  // Below the wallet on a phone, the box spans the screen like the lesson's own coach.
  const width = beside || innerWidth > 760 ? Math.min(320, innerWidth - edge * 2) : innerWidth - edge * 2;
  document.body.classList.add('is-wallet-open');
  prompt.classList.toggle('is-coach-below', !beside);
  box.dataset.side = beside ? 'right' : 'below';
  const card = prompt.getBoundingClientRect(), target = confirm.getBoundingClientRect();
  const height = box.getBoundingClientRect().height;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  let left, top, arrow;
  if (beside) {
    const y = target.top + target.height / 2;
    left = card.right + gap;
    top = clamp(y - height + 38, edge, innerHeight - height - edge);
    arrow = y - top;
  } else {
    const x = target.left + target.width / 2;
    left = clamp(x - width / 2, edge, innerWidth - width - edge);
    top = Math.min(card.bottom + gap, innerHeight - height - edge);
    arrow = x - left;
  }
  Object.assign(box.style, { width: width + 'px', left: Math.round(left) + 'px', top: Math.round(top) + 'px' });
  box.style.setProperty('--arrow', Math.round(arrow) + 'px');
}
function closePracticeWallet(confirm = false) {
  const prompt = outer('wallet-prompt');
  if (!prompt.open) return;
  prompt.close();
  document.body.classList.remove('is-wallet-open');
  if (confirm && currentStep().id === 'buy-ticket' && reviewingPage()) {
    void navigateTutorial('next-page'); tone('reveal');
  } else if (confirm && currentStep().id === 'buy-ticket') {
    dispatch('buy'); tone('reveal');
  } else targetElement()?.focus({ preventScroll: true });
}
async function navigateTutorial(action, target = null) {
  if (!frameReady || restoringPage) return;
  const next = target || applyTutorialEvent(state, action);
  if (next.step === state.step) return;
  const generation = loadGeneration;
  restoringPage = true;
  stopCoin();
  outer('wallet-prompt').close();
  // Close through the real engine so its timers, tap waits, and scroll lock
  // are released before restoring another page or opening another pack.
  clearInterval(revealMonitorTimer);
  if (activeRevealKind) frameQuery('[data-bind="rvl-close"]')?.click();
  clearActiveReveal();
  closeBattleTable(); resetBoxOrder(); closePassShop();
  state = next; saveState();
  render(true);
  try {
    await frameWindow.__DEGENERUS_TUTORIAL_REVEAL__.ensureStep?.(TUTORIAL_STEPS[next.step].id, TUTORIAL_STEPS[next.step].lesson)?.catch?.(() => {});
    await restoreDrawBoard();
    await new Promise(resolve => setTimeout(resolve, 0));
  } finally {
    if (generation === loadGeneration) {
      restoringPage = false;
      lastScrolledStep = null;
      render(true);
    }
  }
}
// A Degenerette card's draw (box 5's currency, the bought card's survival flip) starts the moment
// its last bubble opens, and every step of it waits on the frame's setTimeout (reveal-overlay #Vt,
// #R, #s). The lesson holds those timers there so the player can read the page, and Next releases them. The bubble's DOM change queues
// the observer's microtask before the overlay's own continuation, so the hold lands after the pop
// and its sound but before the draw's first timer and its opening whoosh, which is muted with it.
const SFX_MUTE_KEY = 'degenerus.sfxMuted';
let drawHold = null, drawHoldObserver = null;
const drawHeldCards = new WeakSet();
function armDrawHold() {
  const card = frameQuery('reveal-overlay .dgn-pop__cell--q0');
  if (drawHold || drawHoldObserver || !card || drawHeldCards.has(card)) return;
  drawHoldObserver = new frameWindow.MutationObserver(() => {
    const open = dgnOpenBubbles();
    if (!open || !open.every(Boolean)) return;
    drawHoldObserver.disconnect(); drawHoldObserver = null;
    if (!DGN_GUIDES[currentStep().id] || reviewingPage() || tutorialStepOpened(state)) return;
    drawHeldCards.add(card); holdDraw();
  });
  drawHoldObserver.observe(frameQuery('reveal-overlay'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}
function holdDraw() {
  const win = frameWindow, setT = win.setTimeout, clearT = win.clearTimeout;
  const queued = new Map(), live = new Map();
  let next = 0;
  const wasMuted = win.localStorage.getItem(SFX_MUTE_KEY) === '1';
  if (!wasMuted) win.localStorage.setItem(SFX_MUTE_KEY, '1');
  win.setTimeout = (fn, ms, ...args) => { const id = -++next; queued.set(id, [fn, ms, args]); return id; };
  win.clearTimeout = id => { if (!queued.delete(id)) clearT.call(win, live.has(id) ? live.get(id) : id); };
  drawHold = { win, setT, queued, live, wasMuted };
  win.document.documentElement.setAttribute('data-tutorial-draw-held', '');
  render();
}
function releaseDraw() {
  drawHoldObserver?.disconnect(); drawHoldObserver = null;
  const hold = drawHold;
  if (!hold) return;
  drawHold = null;
  const { win, setT, queued, live, wasMuted } = hold;
  try {
    win.setTimeout = setT;
    if (!wasMuted) win.localStorage.removeItem(SFX_MUTE_KEY);
    for (const [id, [fn, ms, args]] of queued) {
      live.set(id, setT.call(win, (...rest) => { live.delete(id); if (typeof fn === 'function') fn(...rest); }, ms, ...args));
    }
    win.document.documentElement.removeAttribute('data-tutorial-draw-held');
  } catch (_error) {}
  queued.clear();
}
function clearActiveReveal() {
  clearInterval(revealMonitorTimer); revealMonitorTimer = 0; activeRevealKind = null; activeRevealKey = null;
  document.body.classList.remove('is-frame-reveal', 'is-pack-sealed');
  frameDocument?.documentElement.classList.remove('tutorial-reveal-active', 'tutorial-pack-sealed');
  frameDocument?.documentElement.removeAttribute('data-tutorial-next-box');
}
function restartTutorial() {
  restoringPage = false;
  outer('wallet-prompt').close();
  ++loadGeneration; clearActiveReveal(); stopCoin();
  state = createInitialTutorialState(); saveState();
  frameReady = false; lastScrolledStep = null;
  frameDocument = null; frameWindow = null;
  for (const { observer } of heldReadouts.values()) observer.disconnect();
  popObserver?.disconnect(); popObserver = null;
  buyObserver?.disconnect(); buyObserver = null;
  heldReadouts.clear();
  outer('loading').classList.remove('is-ready');
  window.dispatchEvent(new Event('degenerus:tutorial-loading'));
  frame.src = FRAME_URL + '&restart=' + Date.now();
  watchFrameInteractive();
  render();
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (control?.disabled) return;
  const action = control?.dataset.action;
  if (!action) return;
  if (action === 'wallet-confirm') closePracticeWallet(true);
  else if (action === 'wallet-reject') closePracticeWallet();
  else if (outer('wallet-prompt').open) return;
  else if (action === 'previous' || action === 'next-page') void navigateTutorial(action);
  else if (action === 'lesson-menu') toggleLessonMenu();
  else if (action === 'expand-lesson') { lessonMenuOpen = lessonMenuOpen === Number(control.dataset.lesson) ? 0 : Number(control.dataset.lesson); renderLessonMenu(); }
  else if (action === 'jump') { toggleLessonMenu(false); jumpToStep(Number(control.dataset.step)); }
  else if (action === 'restart') restartTutorial();
  else if (action === 'skip') void skipStep();
  else if (action === 'release-draw') { getAudioContext(); releaseDraw(); tone('spin'); render(); }
  else if (action === 'finish') { if (!PLAY_LOCKED) location.href = '/app/'; }
  else if (action === 'next-lesson') { if (nextLessonLocked()) return; getAudioContext(); dispatch(action); tone('tap'); }
  else if (action === 'toggle-sound') {
    dispatch(action); frameWindow?.__DEGENERUS_TUTORIAL_REVEAL__?.setSound?.(state.sound);
  } else if (frameReady) { getAudioContext(); dispatch(action); tone('tap'); }
});
// The lesson menu: each lesson starts from its welcome; its > lists the lesson's pages.
let lessonMenuOpen = 0;
const plainTitle = step => (step.sealedTitle || step.title || '').replace(/[.:]$/, '');
function toggleLessonMenu(open = outer('lesson-menu').hidden) {
  const menu = outer('lesson-menu');
  menu.hidden = !open;
  outer('coach-step').setAttribute('aria-expanded', String(open));
  if (open) { lessonMenuOpen = currentStep().lesson; renderLessonMenu(); }
}
function renderLessonMenu() {
  const menu = outer('lesson-menu');
  const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  menu.innerHTML = TUTORIAL_LESSONS.map(({ lesson, subject }) => {
    const locked = lesson > RELEASED_LESSONS;
    const steps = TUTORIAL_STEPS.map((step, index) => ({ step, index })).filter(entry => entry.step.lesson === lesson);
    const current = currentStep().lesson === lesson;
    const open = lessonMenuOpen === lesson && !locked;
    const head = '<div class="tut-lessons__lesson' + (current ? ' is-current' : '') + '">'
      + '<button type="button" class="tut-lessons__name" data-action="jump" data-step="' + steps[0].index + '"' + (locked ? ' disabled' : '') + '>'
      + '<span>Lesson ' + lesson + '</span>' + esc(subject) + (locked ? ' <em>Coming soon</em>' : '') + '</button>'
      + (locked ? '' : '<button type="button" class="tut-lessons__expand' + (open ? ' is-open' : '') + '" data-action="expand-lesson" data-lesson="' + lesson
        + '" aria-expanded="' + open + '" aria-label="Lesson ' + lesson + ' steps">&gt;</button>') + '</div>';
    if (!open) return head;
    return head + '<ol class="tut-lessons__steps">' + steps.map(({ step, index }, page) => {
      const label = page === 0 ? 'Welcome' : page === steps.length - 1 ? 'Lesson complete' : page + '. ' + plainTitle(step);
      return '<li><button type="button" data-action="jump" data-step="' + index + '"' + (index === state.step ? ' class="is-current" aria-current="step"' : '') + '>' + esc(label) + '</button></li>';
    }).join('') + '</ol>';
  }).join('');
  placeLessonMenu();
}
// Below the coach's header, or above it when the coach sits low (phones dock it at the bottom).
function placeLessonMenu() {
  const menu = outer('lesson-menu');
  if (menu.hidden) return;
  const anchor = outer('coach-step').getBoundingClientRect(), coach = outer('coach').getBoundingClientRect();
  const width = Math.min(340, innerWidth - 20);
  const left = Math.max(10, Math.min(innerWidth - width - 10, coach.left));
  menu.style.width = width + 'px'; menu.style.left = left + 'px';
  const below = innerHeight - anchor.bottom - 16, above = anchor.top - 16;
  if (below >= Math.min(menu.scrollHeight, 360) || below >= above) {
    menu.style.top = (anchor.bottom + 6) + 'px'; menu.style.bottom = 'auto'; menu.style.maxHeight = below + 'px';
  } else {
    menu.style.top = 'auto'; menu.style.bottom = (innerHeight - anchor.top + 6) + 'px'; menu.style.maxHeight = above + 'px';
  }
}
// A page opens as Back opens one: as if arriving for the first time, from its checkpoint.
function jumpToStep(index) {
  if (!Number.isInteger(index) || index === state.step || (TUTORIAL_STEPS[index]?.lesson || 99) > RELEASED_LESSONS) return;
  getAudioContext(); tone('tap');
  void navigateTutorial('jump', hydrateTutorialState({ version: TUTORIAL_STATE_VERSION, step: index, furthestStep: index, sound: state.sound }));
}
document.addEventListener('pointerdown', event => {
  if (!outer('lesson-menu').hidden && !event.target.closest('[data-bind="lesson-menu"], [data-bind="coach-step"]')) toggleLessonMenu(false);
});
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !outer('lesson-menu').hidden) toggleLessonMenu(false); });
outer('wallet-prompt').addEventListener('cancel', event => {
  event.preventDefault(); closePracticeWallet();
});
window.addEventListener('resize', () => { paintDgnChart(); syncCoachHeight(); updateSpotlight(); positionWalletCoach(); fitBadgePanel(); placeTicketPeek(); placeLessonMenu(); });
// The game moves things after a page renders (a toast slides in, a panel fills in): the
// spotlight follows what it lights.
let spotlightKey = '';
setInterval(() => {
  if (!frameReady || document.hidden) return;
  let key = '';
  try {
    key = [spotlightElement(), extraSpotlightElement()].map(node => {
      const box = node?.getBoundingClientRect();
      return box ? [box.left, box.top, box.width, box.height].map(Math.round).join(',') : '';
    }).join('|') + '|' + Object.values(ticketPeekBox() || {}).map(Math.round).join(',') + '|' + (activeRevealKind ? Object.values(dgnCardBounds() || {}).map(Math.round).join(',') : '');
  } catch { return; }
  if (key !== spotlightKey) { spotlightKey = key; updateSpotlight(); }
  placeTicketPeek();
}, 250);
let frameAttachTimer = 0;
function watchFrameInteractive() {
  clearInterval(frameAttachTimer);
  const check = () => {
    const doc = frame.contentDocument;
    if (doc && doc.URL.includes('tutorial=1') && doc.readyState !== 'loading' && doc.body) {
      clearInterval(frameAttachTimer);
      frameAttachTimer = 0;
      void onFrameLoad();
      return true;
    }
    return false;
  };
  if (!check()) frameAttachTimer = setInterval(check, 16);
}
window.addEventListener('pagehide', () => { releaseDraw(); clearActiveReveal(); });
frame.addEventListener('load', () => { clearInterval(frameAttachTimer); frameAttachTimer = 0; void onFrameLoad(); });
render();
// The published page (and dev index.html) starts the game loading itself; attach as soon as DOM is interactive.
if (frame.getAttribute('src') !== FRAME_URL) frame.src = FRAME_URL;
watchFrameInteractive();

function setCoachText(name, value) {
  const element = outer(name), text = String(value);
  if (!element || element.dataset.text === text) return;
  element.dataset.text = text;
  element.replaceChildren(...text.split(/\b(FLIP|ETH|WWXRP|DGNRS)\b/).flatMap((part, index) => {
    if (index % 2 === 0) return emphasisNodes(part);
    const word = document.createElement('span');
    word.className = 'tut-currency';
    const icon = document.createElement('img');
    icon.className = 'tut-currency__icon'; icon.src = CURRENCY_ICONS[part]; icon.alt = '';
    word.append(icon, part);
    return word;
  }));
}
// Coach copy marks emphasis with *asterisks*.
function emphasisNodes(text) {
  return text.split(/\*([^*\n]+)\*/).map((part, index) => {
    if (index % 2 === 0) return document.createTextNode(part);
    const em = document.createElement('em');
    em.textContent = part;
    return em;
  });
}
function setOuterText(name, value) {
  const element = outer(name);
  if (element && element.textContent !== String(value)) element.textContent = String(value);
}

function freezeLiveFrame() {
  try {
    frameWindow?.__DEGENERUS_TUTORIAL_FREEZE__?.freeze?.();
  } catch (_error) {}

  // These production elements own additional subscriptions or one-off fetch
  // controllers beyond the app-wide polling loop. Their rendered DOM stays in
  // place after disconnection; only their background writers are released.
  // The reveal overlay deliberately remains connected.
  const stablePanels = [
    'gold-rush-headline',
    'app-pool-progress',
    'last-day-jackpot',
    'replay-panel',
    'ticket-quick-buy',
    'app-decimator-panel',
    'app-daily-flip',
    'app-quest-panel',
    'app-degenerette-panel',
    'app-parimutuel-panel',
    'app-tickets-inventory',
    'app-pass-section',
    'app-reveal-tray',
  ];
  for (const selector of stablePanels) {
    for (const panel of frameDocument?.querySelectorAll(selector) || []) {
      try { panel.disconnectedCallback?.(); } catch (_error) {}
    }
  }
}

function frameQuery(selector) {
  try { return frameDocument && frameDocument.querySelector(selector); }
  catch (_error) { return null; }
}

function resetCoachPosition() {
  const coach = outer('coach');
  if (!coach) return;
  for (const property of ['top', 'right', 'bottom', 'left', 'width']) {
    coach.style.removeProperty(property);
  }
}

function positionCoachNear(rect, { vertical: preferVertical = false } = {}) {
  const coach = outer('coach');
  if (!coach || !rect) return;
  const viewportWidth = document.documentElement.clientWidth || innerWidth;
  const viewportHeight = document.documentElement.clientHeight || innerHeight;
  const size = coach.getBoundingClientRect();
  const width = Math.min(size.width || 370, viewportWidth - 16);
  const height = Math.min(size.height || 180, viewportHeight - 52);
  const edge = 10;
  const topEdge = 44;
  const gap = 14;
  const centeredLeft = rect.left + rect.width / 2 - width / 2;
  const centeredTop = rect.top + rect.height / 2 - height / 2;
  const horizontal = rect.left + rect.width / 2 > viewportWidth / 2
    ? [
        { left: rect.left - width - gap, top: centeredTop },
        { left: rect.right + gap, top: centeredTop },
      ]
    : [
        { left: rect.right + gap, top: centeredTop },
        { left: rect.left - width - gap, top: centeredTop },
      ];
  const vertical = [
    { left: centeredLeft, top: rect.bottom + gap },
    { left: centeredLeft, top: rect.top - height - gap },
  ];
  const candidates = viewportWidth <= 760 || preferVertical ? vertical : [...horizontal, ...vertical];
  const fits = function (candidate) {
    return candidate.left >= edge
      && candidate.top >= topEdge
      && candidate.left + width <= viewportWidth - edge
      && candidate.top + height <= viewportHeight - edge;
  };
  let chosen = candidates.find(fits);
  if (!chosen) {
    const clamp = function (value, min, max) {
      return Math.max(min, Math.min(max, value));
    };
    const roomBelow = viewportHeight - rect.bottom;
    const roomAbove = rect.top - topEdge;
    chosen = {
      left: clamp(centeredLeft, edge, viewportWidth - width - edge),
      top: clamp(
        roomBelow >= roomAbove ? rect.bottom + gap : rect.top - height - gap,
        topEdge,
        viewportHeight - height - edge,
      ),
    };
  }
  coach.style.removeProperty('width');
  coach.style.top = Math.round(chosen.top) + 'px';
  coach.style.left = Math.round(chosen.left) + 'px';
  coach.style.right = 'auto';
  coach.style.bottom = 'auto';
}

function getAudioContext() {
  if (!audioContext) {
    const AudioConstructor = window.AudioContext || window.webkitAudioContext;
    if (AudioConstructor) audioContext = new AudioConstructor();
  }
  return audioContext;
}

function tone(kind) {
  if (!state.sound) return;
  const context = getAudioContext();
  if (!context) return;
  if (context.state === 'suspended') context.resume().catch(function () {});
  const presets = {
    tap: [[510, 0, 0.045]],
    tick: [[440, 0, 0.035]],
    'tick-blue': [[660, 0, 0.045]],
    good: [[660, 0, 0.08], [880, 0.07, 0.13]],
    reveal: [[430, 0, 0.07], [680, 0.06, 0.09], [980, 0.14, 0.14]],
    miss: [[255, 0, 0.075]],
    spin: [[310, 0, 0.06], [470, 0.08, 0.06], [690, 0.16, 0.08]],
  };
  (presets[kind] || presets.tap).forEach(function (note) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind === 'miss' ? 'triangle' : 'sine';
    oscillator.frequency.value = note[0];
    gain.gain.setValueAtTime(0.0001, context.currentTime + note[1]);
    gain.gain.exponentialRampToValueAtTime(0.05, context.currentTime + note[1] + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + note[1] + note[2]);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(context.currentTime + note[1]);
    oscillator.stop(context.currentTime + note[1] + note[2] + 0.02);
  });
}
