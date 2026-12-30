import { syncVerticalPoolScale } from '/app/two-widget-hub/vertical-pool.js?v=goal-complete-20261218';
import { poolProgressModel, poolTargetMarkerLabel } from '/app/components/app-pool-progress.js';
import { ETH_DIVISOR } from '/app/app/chain-config.js';
import { boxReference } from '/app/chain/box-queue.js';
import { subscribe, update, getViewedAddress } from '/app/app/store.js';
import {
  TUTORIAL_LEVEL, TUTORIAL_PURCHASE_DAY, TUTORIAL_HISTORICAL_DAY,
  TUTORIAL_TICKET_PRICE_ETH, TUTORIAL_POOL_TARGET_ETH,
  TUTORIAL_PRIZE_POOL_ETH, TUTORIAL_PLAYER, tutorialPools, TUTORIAL_LEVEL_POOLS_ETH, tutorialHeadlineEth,
  TUTORIAL_COINFLIP_PERCENT, tutorialScoreBreakdown, tutorialLesson, tutorialDay,
  LESSON_2_BOX_ETH, LESSON_2_BOXES_ETH, LESSON_2_LOOTBOX_QUEST_TYPE, LESSON_2_TICKET_LEVEL, LESSON_2_TICKETS,
  LESSON_2_DGNRS, LESSON_2_BOX_FLIP, LESSON_2_CRAPS_PASSES, LESSON_2_SPIN_WEI, LESSON_2_WHALE_DISCOUNT,
  TUTORIAL_LESSON_2_DAY, LESSON_2_DGN_STAKE_FLIP, LESSON_2_DGN_CARD_FLIP, LESSON_2_WHALE_BOON_PRICE_ETH,
  ACTIVE_TICKET_TRAITS, LESSON_3_PASS_TICKET_TRAITS, LESSON_4_HOLDINGS,
  LESSON_3_LAZY_PRICE_ETH, LESSON_3_DEITY_PRICE_ETH, LESSON_3_PASS_BOX_ETH, PASS_STREAK_POINTS, PASS_COUNT_POINTS, PASS_BONUS_POINTS,
} from './tutorial-state.js?v=86';

const tokenWei = amount => BigInt(Math.round(amount * 1e6)) * 10n ** 12n;
const ethWei = amount => tokenWei(amount) / ETH_DIVISOR;
const painted = new Map();
const pendingPaint = new Map();

export function ensureLazyStyle(fragment) {
  if (typeof document === 'undefined') return;
  for (const link of document.querySelectorAll(`link[data-href*="${fragment}"]`)) {
    if (link.hasAttribute('href')) continue;
    const href = link.getAttribute('data-href');
    if (!href) continue;
    const rev = String(link.dataset.rev || '').trim();
    link.setAttribute('href', rev && !href.includes('?') ? `${href}?v=${encodeURIComponent(rev)}` : href);
  }
}

function paint(tag, key, fixture) {
  if (painted.get(tag) === key) return;
  const host = document.querySelector(tag);
  if (typeof host?.setTutorialFixture === 'function') {
    if (!host.dataset.tutorialDisconnected) {
      host.dataset.tutorialDisconnected = '';
      try { host.disconnectedCallback?.(); } catch (_error) {}
    }
    if (host.setTutorialFixture(fixture)) {
      painted.set(tag, key);
      if (tag === 'app-reveal-tray') {
        host.querySelector('[data-action-id="tutorial-pack"]')?.setAttribute('data-tutorial-pending', 'pack');
      }
    }
    return;
  }
  const waiting = pendingPaint.has(tag);
  pendingPaint.set(tag, { key, fixture });
  if (!waiting && typeof customElements?.whenDefined === 'function') {
    customElements.whenDefined(tag).then(() => {
      const latest = pendingPaint.get(tag);
      pendingPaint.delete(tag);
      if (!latest) return;
      paint(tag, latest.key, latest.fixture);
      document.dispatchEvent(new CustomEvent('degenerus:tutorial-panel-painted', { detail: tag }));
    });
  }
}

// The cabinet's prize-pool thermometer reads the live store, which the lesson never fills, so it
// would sit on its loading state. It is drawn here from the lesson's pool figures with the
// production scale (vertical-pool.js) and model (app-pool-progress.js), as site-preview.js does:
// the next level's pool filling toward its target while tickets sell, and the current pool being
// paid out over the jackpot days.
const TUTORIAL_JACKPOT_REMAINING_PERCENT = 38;
let paintedThermometer = null, thermometerHold = null;
const poolHistory = () => [{ level: 1, poolWei: ethWei(TUTORIAL_LEVEL_POOLS_ETH[1]) }, { level: 2, poolWei: ethWei(TUTORIAL_LEVEL_POOLS_ETH[2]) }];
function paintThermometer(key, { jackpot, purchaseDay, pools, level }) {
  const thermo = document.querySelector('.concept-thermo'), progress = document.querySelector('app-pool-progress');
  if (!thermo || !progress || paintedThermometer === key) return;
  paintedThermometer = key;
  // The game still answers its own chain reads (the public testnet's real pool can arrive after the
  // lesson has painted) and site-preview.js repaints the thermometer with them: hold the lesson's
  // figures by repainting whenever the game touches it, as tutorial.js holds the cabinet readouts.
  thermometerHold?.observer.disconnect();
  const hold = thermometerHold = { observer: new MutationObserver(() => repaint()) };
  const repaint = () => {
    hold.observer.disconnect();
    drawThermometer(thermo, progress, { jackpot, purchaseDay, pools, level });
    if (thermometerHold === hold) hold.observer.observe(thermo, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'title', 'aria-busy', 'aria-valuenow'] });
  };
  repaint();
}
function drawThermometer(thermo, progress, { jackpot, purchaseDay, pools, level }) {
  const set = (selector, text) => { const node = thermo.querySelector(selector); if (node && node.textContent !== text) node.textContent = text; };
  const show = (selector, shown) => { const node = thermo.querySelector(selector); if (node) node.hidden = !shown; };
  let preview = null;
  if (!jackpot) {
    preview = poolProgressModel({ nextWei: ethWei(pools.next), targetWei: ethWei(TUTORIAL_POOL_TARGET_ETH),
      history: poolHistory(), currentLevel: level + 1 });
    preview.targetTitle = poolTargetMarkerLabel({ level: level + 1, targetWei: preview.target, complete: preview.levelReady });
    preview.growthTitle = '';
  }
  const scale = syncVerticalPoolScale(progress, thermo, { jackpot, jackpotPercent: TUTORIAL_JACKPOT_REMAINING_PERCENT, purchasePreview: preview });
  thermo.dataset.phase = jackpot ? 'jackpot' : 'purchase';
  const whole = eth => Math.round(eth).toLocaleString('en-US');
  show('.site-pool-peak', jackpot); set('.site-pool-peak strong', whole(TUTORIAL_PRIZE_POOL_ETH));
  show('.site-pool-phase', jackpot);
  show('.site-pool-win-label', jackpot); set('.site-pool-win-label', 'WIN UP TO');
  set('.site-pool-day b', String(jackpot ? 3 : purchaseDay));
  const amount = jackpot ? whole(TUTORIAL_PRIZE_POOL_ETH * TUTORIAL_JACKPOT_REMAINING_PERCENT / 100) : whole(pools.next);
  set('.concept-pool-amount strong', amount);
  set('.concept-pool-amount > span', jackpot ? 'ETH' : 'ETH IN POOL');
  thermo.style.setProperty('--site-win-size', amount.length > 5 ? '16px' : '25px');
  const track = thermo.querySelector('.concept-track');
  track.style.setProperty('--site-pool-fill', Math.max(0, Math.min(100, scale.percent)) + '%');
  track.setAttribute('aria-valuemax', '100'); track.setAttribute('aria-valuenow', String(scale.percent));
  const label = jackpot ? 'Jackpot day 3; win up to ' + amount + ' ETH; ' + TUTORIAL_JACKPOT_REMAINING_PERCENT + '% of the prize pool remaining'
    : 'Purchase day ' + purchaseDay + '; prize pool ' + amount + ' ETH; ' + (scale.targetTitle || '');
  thermo.title = label; thermo.setAttribute('aria-label', label); track.setAttribute('aria-valuetext', label);
  thermo.classList.remove('is-pool-initializing'); thermo.removeAttribute('aria-busy');
}

// Only the data is scripted. Components retain their normal rendering paths.
export function paintTutorialGame(state, { coinAnimating = false, step } = {}) {
  const jackpot = state.phase === 'jackpot';
  const lesson = tutorialLesson(state);
  const day = jackpot ? TUTORIAL_HISTORICAL_DAY : tutorialDay(state);
  const purchaseDay = lesson >= 2 ? 2 : 1;
  const priceWei = ethWei(TUTORIAL_TICKET_PRICE_ETH);
  const pools = tutorialPools(lesson);
  const contractLevel = jackpot ? TUTORIAL_LEVEL : TUTORIAL_LEVEL - 1;
  const gameState = {
    level: contractLevel, phase: jackpot ? 'JACKPOT' : 'PURCHASE',
    jackpotPhaseFlag: jackpot, jackpotCounter: jackpot ? 2 : 0,
    purchaseDays: purchaseDay, jackpotFlags: 0, jackpotDays: 3,
    prizePools: { nextPrizePool: ethWei(pools.next),
      currentPrizePool: jackpot ? ethWei(TUTORIAL_PRIZE_POOL_ETH) : 0n,
      lastPrizePool: ethWei(jackpot ? TUTORIAL_PRIZE_POOL_ETH : TUTORIAL_LEVEL_POOLS_ETH[2]) },
  };
  const phaseClock = { level: contractLevel, jackpot, day: jackpot ? 2 : purchaseDay,
    purchaseDay, jackpotDays: 3, lastPurchaseDay: false, rngLocked: false };
  const goldRush = { headlineWei: ethWei(jackpot ? TUTORIAL_PRIZE_POOL_ETH + pools.future + pools.yield : tutorialHeadlineEth(lesson)),
    level: contractLevel, phaseClock,
    components: { nextWei: ethWei(pools.next), currentWei: jackpot ? ethWei(TUTORIAL_PRIZE_POOL_ETH) : 0n } };
  paint('gold-rush-headline', state.phase + lesson, goldRush);
  paint('app-pool-progress', state.phase + lesson, { gameState, goldRush,
    benchmarks: { level: contractLevel, targetWei: ethWei(TUTORIAL_POOL_TARGET_ETH), contractPhase: phaseClock,
      history: poolHistory() } });
  paintThermometer(state.phase + lesson, { jackpot, purchaseDay, pools, level: contractLevel });
  paint('app-decimator-panel', String(state.draftTickets), {
    level: TUTORIAL_LEVEL, priceWei, tickets: state.draftTickets,
  });

  // Lesson 1's day has the MINT_ETH quest done by one ticket; Lesson 2's day adds the
  // LOOTBOX quest (2x the price), and the box purchase completes both.
  const quest = (slot, questType, target, completed, progress) => ({ day, slot, questType,
    progress: completed ? progress.toString() : '0', target: target.toString(), completed, notStarted: !completed });
  const lootboxTarget = priceWei * 2n;
  paint('app-quest-panel', [state.phase, lesson, state.questPrimaryComplete, state.questSecondaryComplete, state.degenScore].join(':'), {
    player: TUTORIAL_PLAYER, day, gameState,
    definitions: [{ slot: 0, questType: 1, target: priceWei.toString() },
      lesson >= 2 ? { slot: 1, questType: LESSON_2_LOOTBOX_QUEST_TYPE, target: lootboxTarget.toString() }
        : { slot: 1, questType: 2, target: tokenWei(2000).toString() }],
    quests: lesson >= 2
      ? [quest(0, 1, priceWei, state.questPrimaryComplete, ethWei(LESSON_2_BOXES_ETH)),
        quest(1, LESSON_2_LOOTBOX_QUEST_TYPE, lootboxTarget, state.questSecondaryComplete, ethWei(LESSON_2_BOXES_ETH))]
      : [quest(0, 1, priceWei, state.questPrimaryComplete, priceWei * 2n)],
    streak: { baseStreak: state.questStreak, lastCompletedDay: state.questPrimaryComplete ? day : lesson >= 2 ? TUTORIAL_PURCHASE_DAY : 0 },
    score: tutorialScoreBreakdown(state),
    // The app shows pass holders their level quest, locked; the lessons leave it out.
    levelQuest: null,
  });

  // The shop is ready before the page that opens it.
  if (lesson === 3) paintPassShop(state);
  if (lesson === 4) { paintTickets(); paintCraps(); }
  paintBoons(state);

  const packVisible = step === 'pack';
  paint('app-reveal-tray', String(packVisible), packVisible ? [{
    id: 'tutorial-pack', kind: 'tickets', ticketLevel: TUTORIAL_LEVEL, ticketCount: 1,
    label: 'Level ' + TUTORIAL_LEVEL + ' ticket pack', shortLabel: 'Open tickets',
    detail: '1 ticket ready to reveal', state: 'ready', autoOpen: false, run: () => false,
  }] : []);
  document.querySelector('app-reveal-tray')?.querySelector('[data-action-id="tutorial-pack"]')?.setAttribute('data-tutorial-pending', 'pack');

  if (!coinAnimating) {
    // The purchase credit is today's bet: the lesson's day runs the draw and then the flip.
    // The coin has landed once coinWon is set; the payout commits when the meter settles.
    // The payout reaches Available Funds only on the payout page; on the win
    // itself the meter commits it (playTutorialWinMeter). Lesson 4's coin loses, and
    // the battle's credit waits on tomorrow's bet.
    const won = state.coinWon === true;
    const lost = lesson === 4 && state.coinLost === true;
    paint('app-daily-flip', [lesson, state.coinBet, state.flip, won, lost, state.tomorrowBet].join(':'), {
      player: TUTORIAL_PLAYER, day, revealed: won || lost,
      stakeWei: tokenWei(state.coinBet), tomorrowWei: tokenWei(lesson === 4 ? state.tomorrowBet : 0),
      claimableWei: tokenWei(state.flip), bafWei: tokenWei(state.baf),
      result: won ? { day, win: true, rewardPercent: TUTORIAL_COINFLIP_PERCENT - 100 }
        : lost ? { day, win: false, rewardPercent: TUTORIAL_COINFLIP_PERCENT - 100 } : null,
    });
  }
}

// Lesson 3's pass shop is the app's own (app-pass-section.js), which reads its prices from the chain.
// It loads when the lesson opens, stops its live reads, and shows the lesson's prices in the
// component's own words; anything it writes late is written over.
let passShop = null, passShopPaint = null;
function passShopText(state) {
  const score = tutorialScoreBreakdown(state);
  // app-pass-section.js projectedPassScoreGain: what the rating would gain, not its minimum.
  const gain = kind => '+' + (PASS_STREAK_POINTS + PASS_COUNT_POINTS + PASS_BONUS_POINTS[kind] + score.questStreakCreditedPoints - score.totalBps) + '% DEGEN RATING';
  return {
    'pass-lazy-score': gain('lazy'), 'pass-whale-score': gain('whale'), 'pass-deity-score': gain('deity'),
    'pass-lazy-lootbox': 'BONUS LUCKBOX · ' + LESSON_3_LAZY_PRICE_ETH / 10 + ' ETH',
    'pass-whale-lootbox': 'BONUS LUCKBOX · ' + LESSON_3_PASS_BOX_ETH + ' ETH',
    'pass-deity-lootbox': 'BONUS LUCKBOX · ' + LESSON_3_DEITY_PRICE_ETH * 0.05 + ' ETH',
    'pass-lazy-buy': 'BUY LAZY PASS\n' + LESSON_3_LAZY_PRICE_ETH + ' ETH',
    'pass-whale-buy': 'BUY WHALE PASS\n' + LESSON_2_WHALE_BOON_PRICE_ETH + ' ETH · BOON −' + LESSON_2_WHALE_DISCOUNT + '% 1ST',
    'pass-deity-open': 'BUY DEITY PASS\n' + LESSON_3_DEITY_PRICE_ETH + ' ETH',
  };
}
function paintPassShop(state) {
  passShopPaint = passShopText(state);
  if (passShop) { passShop.repaint?.(); return; }
  passShop = { repaint: null };
  ensureLazyStyle('deity-pass-purchase.css');
  import('/app/components/app-pass-section.js').then(() => {
    const host = document.querySelector('app-pass-section');
    try { host.disconnectedCallback?.(); } catch (_error) {}
    const observer = new MutationObserver(() => passShop.repaint());
    passShop.repaint = () => {
      observer.disconnect();
      for (const [name, text] of Object.entries(passShopPaint)) {
        const node = host.querySelector('[data-bind="' + name + '"]');
        if (node && node.textContent !== text) node.textContent = text;
      }
      // The token's own name, where the app's tags say AFKING SEAT.
      host.querySelectorAll('span, li, b, strong, small').forEach(node => { if (!node.children.length && node.textContent.trim() === 'AFKING SEAT') node.textContent = 'AFKING SUBSCRIPTION TOKEN'; });
      const lazy = host.querySelector('[data-bind="pass-lazy-row"]');
      if (lazy?.hidden) lazy.hidden = false;
      observer.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    };
    passShop.repaint();
  }).catch(() => { passShop = null; });
}
// Lesson 4's TICKETS section is the app's own (app-tickets-inventory.js). It shows whatever the app last
// saved for the viewed account and then refreshes that from the chain: the lesson saves its tickets
// there first, puts them back over any chain read that lands later, and stops the section's own
// refreshes once it has them.
const paper = traits => Array.from({ length: traits.length / 4 }, (_, index) => traits.slice(index * 4, index * 4 + 4));
const LEVEL_TICKETS = [...paper(ACTIVE_TICKET_TRAITS), ...paper(LESSON_3_PASS_TICKET_TRAITS)];
function ticketSnapshots(address) {
  const holdings = LESSON_4_HOLDINGS.map(({ level, tickets }) => ({ level, entryCount: tickets * 4, wholeTickets: tickets,
    generatedEntries: level === TUTORIAL_LEVEL ? tickets * 4 : 0, pendingEntries: level === TUTORIAL_LEVEL ? 0 : tickets * 4 }));
  const path = 'ticket:/player/' + address;
  return new Map([
    ['ticket-view:' + address, { activeLevel: TUTORIAL_LEVEL, holdings }],
    [path + '/holdings', { tickets: holdings }],
    [path + '/tickets/by-trait?level=' + TUTORIAL_LEVEL, { totalEntries: LEVEL_TICKETS.length * 4,
      cards: LEVEL_TICKETS.map((traits, cardIndex) => ({ cardIndex, status: 'opened',
        entries: traits.map((traitId, entry) => ({ entryId: cardIndex * 4 + entry, traitId })) })) }],
    [path + '/foil?level=' + TUTORIAL_LEVEL, { present: false, lines: [] }],
  ]);
}
let ticketSection = null;
function paintTickets() {
  if (ticketSection) return;
  ticketSection = true;
  const snapshots = ticketSnapshots(String(getViewedAddress() || TUTORIAL_PLAYER).toLowerCase());
  // They are practice tickets: the browser does not keep them.
  window.addEventListener('pagehide', () => {
    try { for (const key of Object.keys(localStorage)) if ([...snapshots.keys()].some(name => key.endsWith(name))) localStorage.removeItem(key); } catch (_error) {}
  });
  import('/app/app/local-display-cache.js').then(({ readDisplaySnapshot, writeDisplaySnapshot, subscribeDisplayCache }) => {
    const restore = key => {
      const value = snapshots.get(key);
      if (value && JSON.stringify(readDisplaySnapshot(key)?.value) !== JSON.stringify(value)) writeDisplaySnapshot(key, value);
    };
    ticketSection = subscribeDisplayCache(key => key == null ? snapshots.forEach((_value, name) => restore(name)) : restore(key));
    snapshots.forEach((_value, key) => restore(key));
    return import('/app/components/app-tickets-inventory.js');
  }).then(async () => {
    const host = document.querySelector('app-tickets-inventory');
    const ready = () => host.querySelector('[data-bind="inv-level-tab"]')?.disabled === false;
    for (let tries = 0; tries < 60 && !ready(); tries++) await new Promise(resolve => setTimeout(resolve, 100));
    host.disconnectedCallback?.();
  }).catch(() => { ticketSection = null; });
}
// Lesson 4's craps section is the app's own (app-craps-entry.js), with its battle list cut to the one
// entry the player has: tomorrow's six battles, booked by the Luckbox's craps pass. The bet table below it
// works as in the app; tutorial.js reads it and answers the row's button.
let crapsSection = null;
function paintCraps() {
  ensureLazyStyle('craps-table.css');
  crapsSection ||= import('/app/components/app-craps-entry.js').then(() => {
    const host = document.querySelector('app-craps-entry'), body = host?.querySelector('.craps-entry__listing tbody');
    if (!body) { crapsSection = null; return; }
    // The app works out the day's wager range from the contract's terms.
    const range = host.querySelector('[data-bind="craps-tomorrow-range"]').textContent;
    // Its reads and repaints stop; its clicks still work.
    host.disconnectedCallback?.();
    // The entrants column has nothing to show: BUY IN takes its width.
    const heads = host.querySelector('.craps-entry__listing thead tr');
    heads.lastElementChild.remove(); heads.lastElementChild.colSpan = 2;
    body.insertAdjacentHTML('afterbegin', '<tr class="craps-entry__day-buy craps-entry__day-buy--tomorrow" data-tutorial-craps-row data-state="open">'
      + '<th scope="row"><time>TOMORROW</time></th>'
      + '<td class="craps-entry__money craps-entry__tomorrow-range" colspan="3"><span class="craps-entry__tomorrow-layout"><strong>' + range + '</strong><small>6 BATTLES</small></span></td>'
      + '<td class="craps-entry__action" colspan="2"><button type="button" data-tutorial-craps-set data-state="entered">ENTERED</button></td></tr>');
    document.dispatchEvent(new CustomEvent('degenerus:tutorial-craps-ready'));
  }).catch(() => { crapsSection = null; });
}
// The whale pass boon, in the store the app's own boon badges read, until the pass is bought.
let heldBoons = null, boonHold = null;
function paintBoons(state) {
  const held = tutorialLesson(state) === 3 && !state.whalePass;
  if (!held && !heldBoons) return;
  heldBoons = held ? heldBoons || { address: null, day: TUTORIAL_LESSON_2_DAY, boons: [{ boonType: 23, consumed: false, day: TUTORIAL_LESSON_2_DAY }] } : null;
  update('app.boons', heldBoons);
  boonHold ||= subscribe('app.boons', value => { if (heldBoons && value !== heldBoons) update('app.boons', heldBoons); });
}

// Lesson 2's five Large boxes, one reveal each, in the reveal overlay's lootbox legs
// (reveal-overlay normalizeSequence; app/app/lootbox-legs.js). A box order of one Large box
// is quantity 1 | kind 2 << 7. ETH amounts use the display scale, like the rest of the lesson.
const LARGE_BOX_ORDER = String(1n | (2n << 7n));
const TOKEN = 10n ** 18n;
// Score 3 (Degenerette _score): the hero lane (top right) matches symbol and its wild color, and
// bottom left matches color. Packed one byte per quadrant: symbol bits 0-2, color 3-5, wild 6.
const SPIN_PLAYER_TICKET = 403588386;
const SPIN_RESULT_TICKET = 873141511;
// The overlay remembers each spin it has shown, by bet id, and skips it when shown again
// (reveal-overlay #me/#fe). Each showing of the box gets its own id, so returning to the box
// with Back or Next plays the card again.
const SPIN_BET_ID = 9918476789771525977n;
let spinShowings = 0;
// BOON_WHALE_20 (GameBoonActions.sol:277); reward type 9 is the whale boon. The FLIP box shows it.
// It reads as a discount, "20% OFF", where the app's card shows "−20%". It points up, as a benefit,
// and carries the whale pass mark instead of the ETH badge.
const WHALE_BOON_LEG = () => ({ legType: 'reward', rewardType: 9, amount: BigInt(LESSON_2_WHALE_DISCOUNT * 100), boonType: 23,
  card: { value: LESSON_2_WHALE_DISCOUNT + '% OFF', icon: '/app/assets/whale-pass-mark.svg', boonDirection: 'up' } });
// The five boxes' places in the box queue. The app picks a box's 3D look and opening from its place
// (app/luckbox/mix.js), so these show all five Large looks, the first one as pictured on the buy screen.
export const TUTORIAL_FIRST_BOX = 30, TUTORIAL_LAST_BOX = 34;
const BOX_PLACES = { 'l2-box-tickets': TUTORIAL_FIRST_BOX, 'l2-box-flip': 31, 'l2-box-dgnrs': 32, 'l2-box-pass': 33, 'l2-box-spin': TUTORIAL_LAST_BOX };
const boxPlace = stepId => String(boxReference(0, BOX_PLACES[stepId]));
/** What the 3D box needs to load a box's look ahead of its page (components/reveal-box3d.js). */
export const tutorialBoxLook = stepId => ({ kind: 'lootbox', lootboxCaseModel: 'large', boxIndex: boxPlace(stepId) });
const BOX_LEGS = {
  'l2-box-tickets': () => [{ legType: 'opened', amount: ethWei(LESSON_2_BOX_ETH), wholeTickets: LESSON_2_TICKETS,
    futureTickets: 1456, futureLevel: LESSON_2_TICKET_LEVEL, flip: 0n }],
  'l2-box-dgnrs': () => [{ legType: 'dgnrs', amount: BigInt(LESSON_2_DGNRS) * TOKEN }],
  'l2-box-flip': () => [{ legType: 'opened', amount: ethWei(LESSON_2_BOX_ETH), wholeTickets: 0, futureTickets: 0,
    futureLevel: TUTORIAL_LEVEL, flip: BigInt(LESSON_2_BOX_FLIP) * TOKEN }, WHALE_BOON_LEG()],
  'l2-box-pass': () => [{ legType: 'crapsPasses', crapsNormalPasses: LESSON_2_CRAPS_PASSES, crapsHighPasses: 0,
    reservedDay: TUTORIAL_LESSON_2_DAY + 1 }],
  'l2-box-spin': () => [{ legType: 'spin', spinType: 'eth', spinCount: 1, betId: String(SPIN_BET_ID + BigInt(++spinShowings)), heroQuadrant: 1,
    payout: LESSON_2_SPIN_WEI / ETH_DIVISOR, ethShare: LESSON_2_SPIN_WEI / ETH_DIVISOR,
    reels: [{ spinIndex: 0, score: 3, playerTicket: SPIN_PLAYER_TICKET, resultTicket: SPIN_RESULT_TICKET }] }],
};
// Lesson 2's Quick Play card, in the panel's own reveal shape (degenerette-replay.js
// buildDegeneretteRevealSequence). One byte per quadrant: symbol bits 0-2, color 3-5, wild 6.
// Crypto: wild Ethereum (the Champion) draws blue Ethereum, 2. Zodiac: green Leo draws green Leo, 2.
// Cards: red Heart draws red Diamond, 1. Dice: purple 3 draws orange 6, 0. Score 5, no wilds drawn.
// The card pays 904 FLIP and the bet's survival flip loses: a total payout of 0 with a paying spin
// is how the overlay shows SURVIVAL FLIP LOST.
const lanes = bytes => bytes.reduce((packed, byte, quadrant) => (packed | byte << quadrant * 8) >>> 0, 0);
const DGN_PLAYER_TICKET = lanes([64 | 6, 4 | 2 << 3, 2 | 3 << 3, 2 | 1 << 3]);
const DGN_RESULT_TICKET = lanes([6 | 4 << 3, 4 | 2 << 3, 1 | 3 << 3, 5 | 5 << 3]);
let dgnShowings = 0;
function tutorialDegeneretteReveal() {
  const stake = BigInt(LESSON_2_DGN_STAKE_FLIP) * TOKEN, card = BigInt(LESSON_2_DGN_CARD_FLIP) * TOKEN;
  // A fresh bet id each showing, like the box ticket's (the overlay skips a spin it has shown).
  const betId = String(7000 + ++dgnShowings);
  return { kind: 'degenerette', betId, betIndex: '0', headline: 'BET #' + betId, currency: 1, heroIdx: 0,
    amountPerSpin: stake, totalWager: stake, totalPayout: 0n, spinCount: 1,
    spins: [{ spinIndex: 0, playerTraits: DGN_PLAYER_TICKET, houseTraits: DGN_RESULT_TICKET, score: 5, payout: card }] };
}
export function tutorialBoxReveal(stepId, attempt = 0) {
  if (stepId === 'l2-dgn-ticket') return tutorialDegeneretteReveal();
  // The whale pass's Level 3 tickets, in the reveal the app gives a ticket pack (pack-watch.js).
  if (stepId === 'l4-pack') return { kind: 'pack', title: 'LEVEL ' + TUTORIAL_LEVEL + ' TICKETS', level: TUTORIAL_LEVEL, foilPack: false,
    tickets: paper(LESSON_3_PASS_TICKET_TRAITS).map((traitIds, cardIndex) => ({ traitIds, foil: false, cardIndex })), entries: [],
    count: String(LESSON_3_PASS_TICKET_TRAITS.length / 4), totalCount: String(LESSON_3_PASS_TICKET_TRAITS.length / 4),
    batchId: 'tutorial-pass-pack-' + attempt, packIndex: 1, packCount: 1 };
  const legs = BOX_LEGS[stepId]?.();
  if (!legs) return null;
  return { kind: 'lootbox', presentationId: 'tutorial-' + stepId + '-' + attempt, lootboxIndex: boxPlace(stepId),
    amountWei: ethWei(LESSON_2_BOX_ETH), ticketPriceWei: ethWei(TUTORIAL_TICKET_PRICE_ETH),
    boxOrders: [LARGE_BOX_ORDER], legs };
}
