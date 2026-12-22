// The in-memory game behind the Community Coinflip demo. coinflip.js points the app's
// coinflip and API modules here through the page's import map, so the real panel runs
// against this instead of a chain. Odds, payouts and prices match the contracts.
const FLIP = 10n ** 18n;
export const PLAYER = '0x0000000000000000000000000000000000000001';
const DAILY_EARNINGS = 1000n * FLIP;   // FLIP earned by playing, staked on the next flip
const LEVEL = 23;

// FlipRoundLib.coinflipRewardPercent on a normal day.
function rollReward() {
  const roll = Math.floor(Math.random() * 20);
  if (roll === 0) return 50;
  if (roll === 1) return 150;
  return 78 + Math.floor(Math.random() * 38);
}

const game = {
  day: 212, wins: 0, losses: 0, results: new Map(), stakes: new Map(),
  wallet: 5000n * FLIP, claimable: 0n, tomorrow: DAILY_EARNINGS,
  queued: 0n, reversedToday: 0n, baf: 12400n * FLIP,
  rebuy: { enabled: false, takeProfitWei: 0n, carryWei: 0n, startDay: 0 },
};

function settle(day) {
  const win = (Math.random() < 0.5) !== ((game.queued & 1n) === 1n);
  const result = { day, win, rewardPercent: win ? rollReward() : 0, resolved: true };
  game.reversedToday = game.queued;
  game.queued = 0n;
  game.results.set(day, result);
  if (win) game.wins += 1; else game.losses += 1;
  return result;
}

for (let day = 1; day < game.day; day += 1) settle(day);
game.stakes.set(game.day, DAILY_EARNINGS);
credit(settle(game.day));

function credit(result) {
  const stake = game.stakes.get(result.day) || 0n;
  let carry = 0n;
  if (result.win) {
    const payout = stake + (stake * BigInt(result.rewardPercent)) / 100n;
    if (game.rebuy.enabled) {
      const goal = game.rebuy.takeProfitWei;
      const banked = goal > 0n ? (payout / goal) * goal : 0n;
      carry = payout - banked;
      game.claimable += banked;
    } else {
      game.claimable += payout;
    }
  }
  game.rebuy.carryWei = carry;
}

/** Close the day: tomorrow's bet becomes today's, and its flip is decided. */
export function nextDay() {
  // Collect past winnings: they join the wallet and count toward the BAF score.
  game.wallet += game.claimable;
  game.baf += game.claimable;
  game.claimable = 0n;
  const carry = game.rebuy.carryWei;
  game.day += 1;
  game.stakes.set(game.day, game.tomorrow + carry + (carry * 75n) / 10000n);
  game.tomorrow = DAILY_EARNINGS;
  credit(settle(game.day));
  return daySync();
}

export function daySync() {
  return {
    day: game.day, rngRequested: true, rngLocked: false, jackpotReady: true, coinflipReady: true,
    coinflipResult: { ...game.results.get(game.day) }, reverseQueued: game.reversedToday,
  };
}

export const gameState = () => ({ level: LEVEL, phase: 'PURCHASE', phaseCurrentDay: game.day, gameOver: false });

function spend(amount) {
  if (amount > game.wallet + game.claimable) throw new Error('Not enough FLIP.');
  const fromClaimable = amount < game.claimable ? amount : game.claimable;
  game.claimable -= fromClaimable;
  game.wallet -= amount - fromClaimable;
  return fromClaimable;
}

// ---- stand-ins for /app/app/coinflip.js ------------------------------------
export const reads = {
  latest: async () => ({ ...game.results.get(game.day), source: 'chain' }),
  resolvedStake: async ({ day }) => game.stakes.get(Number(day)) ?? 0n,
  resolvedBonus: async ({ day, rewardPercent }) => ({ day: Number(day), rewardPercent: Number(rewardPercent), points: 0, key: day + ':' + rewardPercent }),
  snapshot: async () => ({
    blockTag: null,
    balances: { flipBalance: game.wallet, wwxrpBalance: 0n, sdgnrsBalance: 0n },
    currentStakeWei: game.tomorrow + game.rebuy.carryWei,
    autoRebuyInfo: { ...game.rebuy, storedCarryWei: game.rebuy.carryWei },
    claimableWei: game.claimable,
    backingWei: game.claimable + game.rebuy.carryWei,
    ledgerComplete: true,
  }),
};
export const queuedReversals = () => game.queued;
export function placeBet(amount) {
  const recycled = spend(BigInt(amount));
  game.tomorrow += BigInt(amount) + (recycled * 75n) / 10000n;
}
export function buyReverse(costWei) { spend(BigInt(costWei)); game.queued += 1n; }
export function setRebuy(enabled, takeProfitWei) {
  if (!enabled) { game.claimable += game.rebuy.carryWei; game.rebuy.carryWei = 0n; }
  Object.assign(game.rebuy, { enabled, takeProfitWei: BigInt(takeProfitWei || 0), startDay: enabled ? game.day : 0 });
}

// ---- stand-in for /app/app/api.js ------------------------------------------
export async function apiJSON(path) {
  const url = String(path);
  const row = (day) => ({ day, win: game.results.get(day).win, rewardPercent: game.results.get(day).rewardPercent });
  if (url.startsWith('/game/coinflip/stats')) {
    const recent = [];
    for (let day = game.day; day > 0 && recent.length < 40; day -= 1) recent.push(row(day));
    return { wins: game.wins, losses: game.losses, recent };
  }
  const dayMatch = url.match(/^\/game\/coinflip\/day\/(\d+)/);
  if (dayMatch && game.results.has(Number(dayMatch[1]))) return row(Number(dayMatch[1]));
  if (url.startsWith('/game/state')) return gameState();
  if (/^\/player\/0x[0-9a-f]+\/baf/i.test(url)) return { score: String(game.baf), rank: 14 };
  if (/^\/player\/0x[0-9a-f]+$/i.test(url)) {
    return { flipBalance: String(game.wallet), sdgnrsBalance: '0', coinflip: { claimablePreview: String(game.claimable) } };
  }
  const error = new Error('Not in the demo'); error.status = 404; throw error;
}
