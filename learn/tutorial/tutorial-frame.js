import { queueReveal, requestRevealOverlay } from '/app/components/reveal-queue.js';
import { buildPaperTicket } from './paper-ticket.js?v=86';
import { TUTORIAL_FIRST_BOX, TUTORIAL_LAST_BOX, paintTutorialGame, tutorialBoxLook, tutorialBoxReveal, ensureLazyStyle } from './tutorial-presentation.js?v=86';
import { __resetPendingActionsForTest as resetPendingActions } from '/app/app/pending-actions.js';
import { initRouter } from '/app/app/router.js?v=default-view-1';
import { warmBadgeStore } from '/app/app/badge-sprite.js';
import { setMuted } from '/app/app/jackpot-sfx.js';

// Seed viewing.address from ?as= even when main.js is omitted in the published practice shell.
initRouter();

// When framing the unstripped /app/ page in dev (/learn/tutorial/), main.js and view-mode-banner.js
// start live watchers. Stop them asynchronously without pulling the live chain graph into /tutorial/.
if (document.querySelector('script[src*="/app/app/main.js"], script[src*="-main.js"]')) {
  Promise.all([
    import('/app/components/view-mode-banner.js'),
    import('/app/app/polling.js'),
    import('/app/app/day-rollover.js'),
    import('/app/app/pack-watch.js'),
    import('/app/app/bingo-watch.js'),
    import('/app/app/whale-pass-claims.js'),
  ]).then(([viewMode, polling, rollover, pack, bingo, whale]) => {
    polling.stop();
    rollover.stopDayRollover();
    pack.stopPackWatch();
    bingo.stopBingoWatch();
    whale.stopWhalePassClaims();
    viewMode.__resetForTest();
  }).catch(() => {});
}

// Lesson 4's center craps battle and 125 KB battle fixture load only when Lesson 4 is entered.
export const TUTORIAL_BATTLE_KEY = '0x000000000000000000000000000000000000000000000000000000000000007e';
export const TUTORIAL_BATTLE_VIEWER_BET_ID = '2324289753287403503653';
let battleModule = null;
let battleModulePromise = null;
function ensureBattle() {
  return (battleModulePromise ??= import('./tutorial-battle.js?v=86').then(mod => {
    battleModule = mod;
    return mod;
  }));
}

function lazyBattleReplay(player) {
  let instance = null;
  const resolveReplay = async () => (instance ??= (await ensureBattle()).tutorialBattleReplay(player));
  return Object.freeze({
    prepareReplay: async (options) => (await resolveReplay()).prepareReplay(options),
    loadWinner: async (...args) => (await resolveReplay()).loadWinner(...args),
  });
}

function lazyCoinDrawBattle(player, day) {
  if (battleModule) return battleModule.tutorialCoinDrawBattle(player, day);
  void ensureBattle();
  return {
    kind: 'jackpot',
    day,
    key: TUTORIAL_BATTLE_KEY,
    entrants: [{ player, betId: TUTORIAL_BATTLE_VIEWER_BET_ID }],
  };
}

// Load lazy panels on demand per step/lesson so Lesson 1 cold boot avoids downloading
// reveal-overlay (327 KB + 106 KB GSAP), decimator-panel, pass-section, tickets-inventory,
// craps-entry, craps-table (303 KB), and tutorial-battle (235 KB).
const panelLoads = new Map();
const loadPanel = (src) => {
  if (!panelLoads.has(src)) {
    panelLoads.set(src, import(src).catch(error => {
      panelLoads.delete(src);
      throw error;
    }));
  }
  return panelLoads.get(src);
};
const prewarmPanel = (src) => { void loadPanel(src).catch(() => {}); };

// The 3D box a page is about to need, fetched one page early. Each page's box is drawn from scratch,
// so the overlay waits longer for it than in the app before it shows the flat one.
document.documentElement.dataset.box3dPatience = '5000';
const NEXT_BOX = {
  'l2-buy': 'l2-box-tickets', 'l2-quests-done': 'l2-box-tickets', 'l2-dgn-buy': 'l2-box-tickets', 'l2-dgn-ticket': 'l2-box-flip',
  'l2-box-tickets': 'l2-box-flip', 'l2-box-flip': 'l2-box-dgnrs', 'l2-box-dgnrs': 'l2-box-pass', 'l2-box-pass': 'l2-box-spin',
};
function warmNextBox(stepId) {
  if (!NEXT_BOX[stepId] || navigator.connection?.saveData) return;
  requestRevealOverlay().then(() => import('/app/components/reveal-box3d.js'))
    .then(({ warmBox3d }) => warmBox3d(tutorialBoxLook(NEXT_BOX[stepId]), { soon: true })).catch(() => {});
}

// The first box and the last, the slowest look, are also drawn once, unseen, on the still pages after
// the purchase: a browser needs seconds to prepare a drawing the first time, and hardly any the second.
let boxesDrawn = false;
async function drawBoxesAhead() {
  if (boxesDrawn || navigator.connection?.saveData) return;
  boxesDrawn = true;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;z-index:-1;visibility:hidden;pointer-events:none';
  let stage = null;
  try {
    const { box3dAllowed } = await import('/app/components/reveal-box3d.js');
    if (!box3dAllowed()) return;
    const { BoxStage } = await import('/app/luckbox/stage.js');
    document.body.append(host);
    stage = new BoxStage(host);
    const cards = [{ type: 'tickets', value: '×14', label: 'TICKETS', level: 5, tone: 'plain' }];
    for (const number of [TUTORIAL_FIRST_BOX, TUTORIAL_LAST_BOX]) await stage.load({ size: 'large', number, cards });
  } catch (_error) { /* the overlay makes its own attempt */ } finally { stage?.dispose(); host.remove(); }
}

export function ensureTutorialStep(stepId, lesson = 1) {
  if (stepId === 'welcome') return Promise.resolve();
  void warmBadgeStore();
  warmNextBox(stepId);
  if (stepId === 'l2-quests-done') void drawBoxesAhead();

  if (lesson === 1) {
    if (stepId === 'buy-ticket') {
      prewarmPanel('/app/components/app-reveal-tray.js');
      prewarmPanel('/app/components/app-quest-panel.js');
      prewarmPanel('/app/components/app-daily-flip.js');
      return Promise.resolve();
    }
    if (stepId === 'pack') return loadPanel('/app/components/app-reveal-tray.js');
    if (stepId === 'quest') return loadPanel('/app/components/app-quest-panel.js');
    if (stepId === 'coin' || stepId === 'complete') return loadPanel('/app/components/app-daily-flip.js');
    return Promise.resolve();
  }

  if (lesson === 2) {
    if (stepId === 'l2-welcome') {
      prewarmPanel('/app/components/app-decimator-panel.js');
      prewarmPanel('/app/components/app-quest-panel.js');
      void requestRevealOverlay();
      return Promise.resolve();
    }
    if (stepId === 'l2-buy') {
      return Promise.all([
        loadPanel('/app/components/app-decimator-panel.js'),
        loadPanel('/app/components/app-quest-panel.js'),
      ]);
    }
    if (stepId === 'l2-quests-done') {
      void requestRevealOverlay();
      return loadPanel('/app/components/app-quest-panel.js');
    }
    if (stepId === 'l2-dgn-buy') {
      void requestRevealOverlay();
      return Promise.resolve();
    }
    return requestRevealOverlay();
  }

  if (lesson === 3) {
    ensureLazyStyle('deity-pass-purchase.css');
    if (stepId === 'l3-welcome') {
      prewarmPanel('/app/components/app-pass-section.js');
      prewarmPanel('/app/components/app-quest-panel.js');
      return Promise.resolve();
    }
    if (stepId === 'l3-buy') {
      return Promise.all([
        loadPanel('/app/components/app-pass-section.js'),
        loadPanel('/app/components/app-quest-panel.js'),
      ]);
    }
    if (stepId === 'l3-rating') return loadPanel('/app/components/app-quest-panel.js');
    return Promise.resolve();
  }

  if (lesson >= 4) {
    ensureLazyStyle('craps-table.css');
    if (stepId === 'l4-welcome') {
      void requestRevealOverlay();
      prewarmPanel('/app/components/app-tickets-inventory.js');
      prewarmPanel('/app/components/app-craps-entry.js');
      prewarmPanel('/app/components/app-daily-flip.js');
      void ensureBattle().catch(() => {});
      return Promise.resolve();
    }
    if (stepId === 'l4-pack') return requestRevealOverlay();
    if (stepId === 'l4-tickets' || stepId === 'l4-level') return loadPanel('/app/components/app-tickets-inventory.js');
    if (stepId === 'l4-coin') return loadPanel('/app/components/app-daily-flip.js');
    if (stepId === 'l4-bets') return loadPanel('/app/components/app-craps-entry.js');
    return Promise.all([ensureBattle(), loadPanel('/app/components/app-craps-entry.js')]);
  }

  return Promise.resolve();
}

// On desktop viewports, hydrate the two background hero neighbors after initial ready
// without blocking the Lesson 1 Welcome CTA.
if (window.matchMedia('(min-width: 1100px)').matches) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      prewarmPanel('/app/components/app-daily-flip.js');
      prewarmPanel('/app/components/app-quest-panel.js');
    }, 200);
  }, { once: true });
}

let revealGuard = null;
let lidObserverWired = false;

// Scope the Luckbox lid MutationObserver strictly to <reveal-overlay> instead of
// document.documentElement so page-wide control lock & readout updates fire 0 records here.
function wireLidObserver() {
  if (lidObserverWired) return;
  const overlay = document.querySelector('reveal-overlay');
  if (!overlay) return;
  lidObserverWired = true;
  new MutationObserver(records => {
    for (const { target } of records) {
      if (target.classList?.contains('rvl-charging')) target.querySelector('.rvl-vessel--lootbox')?.setAttribute('data-tut-lid-open', '');
      if (target.classList?.contains('rvl-vessel--lootbox') && target.hidden) target.removeAttribute('data-tut-lid-open');
    }
  }).observe(overlay, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
}
wireLidObserver();

function queueTutorialReveal(sequence) {
  wireLidObserver();
  resetPendingActions();
  if (revealGuard != null) window.clearInterval(revealGuard);
  revealGuard = window.setInterval(() => {
    if (!document.documentElement.classList.contains('tutorial-reveal-active')) {
      window.clearInterval(revealGuard);
      revealGuard = null;
      return;
    }
    resetPendingActions();
  }, 120);
  return queueReveal(sequence);
}

const vrfWatched = new WeakSet();
function keepVrfLit() {
  for (const button of document.querySelectorAll('replay-panel [data-bind="reveal-btn"]')) {
    if (vrfWatched.has(button)) continue;
    vrfWatched.add(button);
    const sync = () => {
      if (button.textContent.trim().startsWith('SPINNING') && !button.classList.contains('is-spinning')) button.classList.add('is-spinning');
    };
    new MutationObserver(sync).observe(button, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
}
keepVrfLit();
if (typeof customElements?.whenDefined === 'function') {
  customElements.whenDefined('replay-panel').then(keepVrfLit);
}

window.__DEGENERUS_TUTORIAL_REVEAL__ = Object.freeze({
  queueReveal: queueTutorialReveal,
  paintGame: paintTutorialGame,
  buildPaperTicket,
  clearLivePending: resetPendingActions,
  setSound: enabled => setMuted(!enabled),
  boxReveal: tutorialBoxReveal,
  ensureStep: ensureTutorialStep,
  ensureBattle,
  battleReplay: lazyBattleReplay,
  coinDrawBattle: lazyCoinDrawBattle,
});
window.dispatchEvent(new CustomEvent('degenerus:tutorial-reveal-ready'));
