// Learn-page Degenerette demo. Random cards at the contract's odds, played through the app's own
// reveal overlay, with a payout chart beside the card that follows the points as they open.
// No wallet, no RPC.
import { queueReveal, REVEAL_OVERLAY_IDLE_EVENT } from '/app/components/reveal-queue.js';
import '/app/components/reveal-overlay.js';
import { dgnHouseLanes, dgnPlayerTicket, dgnScoreWilds } from '/app/app/dgn-reels.js';
import { degenerettePayoutTable, degeneretteSpinPayout } from '/app/app/degenerette.js';
import { SFX_MUTE_KEY, warmup } from '/app/app/jackpot-sfx.js';
import { initButtonFeedback } from '/app/app/button-feedback.js';

initButtonFeedback();

// The app's mute flag lives in localStorage on this origin. The demo is always muted, in memory
// only, so it never reads or overwrites the player's app setting.
const storageGet = Storage.prototype.getItem;
const storageSet = Storage.prototype.setItem;
const storageRemove = Storage.prototype.removeItem;
Storage.prototype.getItem = function (key) {
  return key === SFX_MUTE_KEY ? '1' : storageGet.call(this, key);
};
Storage.prototype.setItem = function (key, value) {
  if (key !== SFX_MUTE_KEY) storageSet.call(this, key, value);
};
Storage.prototype.removeItem = function (key) {
  if (key !== SFX_MUTE_KEY) storageRemove.call(this, key);
};

const FLIP = 1;
const TOKEN = 10n ** 18n;
const STAKE = 100n * TOKEN;
const CHAMPIONS = 24; // Crypto, Zodiac and Cards; dice can't be a Champion
const NARROW = matchMedia('(max-width: 599px)');

const overlay = document.querySelector('reveal-overlay');
const spinBtn = document.getElementById('spin');
const resultEl = document.getElementById('result');
const wildEl = document.getElementById('wild');
const rowsEl = document.getElementById('rows');

const amountText = value => value.toLocaleString('en-US');

function randomWord() {
  return crypto.getRandomValues(new Uint8Array(32)).reduce((word, byte) => (word << 8n) | BigInt(byte), 0n);
}

function dealCard() {
  const symbol = Number(randomWord() % BigInt(CHAMPIONS));
  const player = dgnPlayerTicket(randomWord(), symbol);
  const house = dgnHouseLanes(randomWord());
  const { score, wilds } = dgnScoreWilds(player, house);
  const payout = degeneretteSpinPayout({ currency: FLIP, amountPerSpin: STAKE, score, wilds });
  // One double-or-nothing flip on the card's winnings. Above 1,000 FLIP the result is a multiple
  // of 100, rounded at fair odds.
  let total = payout > 0n && (randomWord() & 1n) === 1n ? payout * 2n : 0n;
  const whole = total / TOKEN;
  if (whole > 1000n) {
    const rest = whole % 100n;
    total = (whole - rest + (randomWord() % 100n < rest ? 100n : 0n)) * TOKEN;
  }
  return { hero: symbol >> 3, player, house, score, payout, total };
}

// ---- payout chart ----

// What each score pays on this card with `wilds` house wilds open. Nine points always includes a
// house wild on the Champion, so its row never shows less than one.
function pays(score, wilds) {
  const count = score === 9 ? Math.max(1, wilds) : wilds;
  const row = degenerettePayoutTable({ currency: FLIP, activityScore: 0, wilds: count }).rows[score];
  return Number((100n * row.multiplierNumerator) / row.multiplierDenominator);
}

for (const score of [9, 8, 7, 6, 5, 4, 3, 0]) {
  const row = document.createElement('tr');
  row.dataset.score = String(score);
  row.append(document.createElement('td'), document.createElement('td'));
  row.cells[0].textContent = score || '0–2';
  rowsEl.append(row);
}

function paintChart(points, wilds, started) {
  wildEl.textContent = wilds ? `House wild: +${wilds * 25}%` : '100 FLIP card';
  wildEl.classList.toggle('is-wild', wilds > 0);
  const lit = points < 3 ? 0 : points;
  for (const row of rowsEl.rows) {
    const score = Number(row.dataset.score);
    row.cells[1].textContent = amountText(score ? pays(score, wilds) : 0);
    row.classList.toggle('is-lit', started && score === lit);
  }
}

// ---- the card in play ----

let card = null;
let frame = 0;
let run = null; // the winnings so far, shown in the overlay's readout until its own result lands

function openCells() {
  return [0, 1, 2, 3].filter(q => overlay.querySelector('.dgn-pop__cell--q' + q)?.classList.contains('is-open'));
}

function stopRun() {
  document.documentElement.removeAttribute('data-demo-run');
  run = null;
}

function paintRun(target, opened) {
  const own = overlay.querySelector('.dgn-winnings__value:not(.demo-run)');
  if (!own) return;
  if (!run) {
    const element = own.cloneNode(false);
    element.classList.add('demo-run');
    element.removeAttribute('id');
    own.after(element);
    run = { element, shown: 0, from: 0, target: 0, start: 0 };
    document.documentElement.setAttribute('data-demo-run', '');
  }
  if (target !== run.target) Object.assign(run, { from: run.shown, target, start: performance.now() });
  const progress = Math.min(1, (performance.now() - run.start) / 420);
  run.shown = run.from + (run.target - run.from) * (1 - (1 - progress) ** 3);
  run.element.textContent = amountText(Math.floor(progress < 1 ? run.shown : run.target)) + ' FLIP';
  // Hand over once the overlay's own amount has caught up with the finished card.
  const ownAmount = Number((/[\d,]+/.exec(own.textContent)?.[0] || '0').replaceAll(',', ''));
  if (opened === 4 && progress === 1 && ownAmount === run.target) { stopRun(); card.settled = true; }
}

function tick() {
  if (!card) return;
  const open = openCells();
  if (open.length > card.opened) {
    card.opened = open.length;
    let points = 0;
    card.wilds = 0;
    for (const q of open) {
      points += Number(overlay.querySelector('.dgn-pop__cell--q' + q).dataset.points) || 0;
      if ((card.house >>> (q * 8)) & 0x40) card.wilds += 1;
    }
    card.points = points;
    paintChart(points, card.wilds, true);
  }
  if (card.opened && !card.settled) paintRun(card.points < 3 ? 0 : pays(card.points, card.wilds), card.opened);
  frame = requestAnimationFrame(tick);
}

function describe(played) {
  const points = `${played.score} ${played.score === 1 ? 'point' : 'points'}`;
  if (played.payout === 0n) return `${points}. No win this time.`;
  const atRisk = amountText(Number(played.payout / TOKEN));
  return played.total > 0n
    ? `${points} paid ${atRisk} FLIP, and the flip doubled it to ${amountText(Number(played.total / TOKEN))}.`
    : `${points} paid ${atRisk} FLIP, but the double or nothing flip lost.`;
}

spinBtn.addEventListener('click', () => {
  if (card) return;
  card = { ...dealCard(), opened: 0, points: 0, wilds: 0, settled: false };
  spinBtn.disabled = true;
  paintChart(0, 0, false);
  warmup();
  queueReveal({
    kind: 'degenerette', currency: FLIP, heroIdx: card.hero, amountPerSpin: STAKE,
    totalWager: STAKE, totalPayout: card.total, spinCount: 1,
    spins: [{
      spinIndex: 0, playerTraits: card.player, houseTraits: card.house, score: card.score, payout: card.payout,
    }],
  });
  frame = requestAnimationFrame(tick);
});

document.addEventListener(REVEAL_OVERLAY_IDLE_EVENT, () => {
  if (!card) return;
  cancelAnimationFrame(frame);
  stopRun();
  const finished = card.opened === 4;
  resultEl.textContent = finished ? describe(card) : '100 FLIP a card.';
  if (!finished) paintChart(0, 0, false);
  spinBtn.textContent = 'Play another card';
  spinBtn.disabled = false;
  card = null;
});

// The chart sits under the card on phones, so the frame needs more height there.
function fitFrame() {
  try {
    if (window.frameElement) window.frameElement.style.height = NARROW.matches ? '776px' : '560px';
  } catch (_e) { /* opened from another origin: keep the set height */ }
}
NARROW.addEventListener('change', fitFrame);
fitFrame();
paintChart(0, 0, false);
