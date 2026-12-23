// Builds the battle for the /learn/craps/ demo: random dice, a field of players with random
// boards and the visitor's own chips, all settled by the app's own replay engine. Nothing leaves the page.

import { loadCrapsProducer } from '/app/chain/replay-producer.js';
import { crapsReplayFinalRankings, materializeReplay } from '/app/chain/craps-worker.js';

const FLIP = 10n ** 18n;
const ENGINE = 'craps-p7a-domains-v6';
// Placeholder deployment: the replay code only needs the pieces to agree with each other.
const RULESET = Object.freeze({
  chainId: 31337,
  contract: '0x00000000000000000000000000000000000c4a95',
  runtimeCodeHash: '0xd1e8e6c3d5e67e621607b282d5a132c177ac57470d9de8454a82befd5b864d70',
  engineVersion: ENGINE,
});
const LEGS = 10;
const DONT_PASS = 9;

function randomWord() {
  let word = 0n;
  for (const byte of crypto.getRandomValues(new Uint8Array(32))) word = (word << 8n) | BigInt(byte);
  return word;
}

function below(limit) { return Number(randomWord() % BigInt(limit)); }

/** A board an ordinary player might set: often all random, otherwise a few chips on favourite spots. */
function rivalBoard() {
  if (below(10) < 4) return 0;
  const counts = Array(LEGS).fill(0);
  const line = below(5) === 0 ? DONT_PASS : 0;
  let chips = 1 + below(7);
  while (chips > 0) {
    const leg = below(3) === 0 ? line : 1 + below(8);
    if (counts[leg] >= (leg === DONT_PASS ? 5 : 3)) continue;
    counts[leg] += 1;
    chips -= 1;
  }
  return counts.reduce((packed, count, leg) => packed | (count << (3 * leg)), 0) >>> 0;
}

/** The game's boost on a regular pot: usually a quarter of the battle's share, rarely 10 or 100 times it. */
function boostMultiple() {
  const roll = below(1000);
  return roll < 768 ? 0.25 : roll < 976 ? 1 : roll < 996 ? 10 : 100;
}

async function build({ chips, bankroll, battle, share, runItUp, players }) {
  const engine = await loadCrapsProducer(ENGINE);
  const word = randomWord();
  const slot = 122n; // a regular battle
  const battleKey = '0x' + slot.toString(16).padStart(64, '0');
  const viewerSeat = below(players.length);
  // The visitor is players[0]; everyone else keeps their order around the seat drawn for them.
  const order = players.slice(1);
  order.splice(viewerSeat, 0, players[0]);
  const terms = {
    bankroll: BigInt(bankroll), goal: BigInt(bankroll) * 5n,
    boardStake: BigInt(bankroll) * 2n / 5n, battleStake: BigInt(battle),
  };
  let seats = order.map((player, index) => ({
    betId: (slot << 64n) | BigInt(index + 1), player, playerId: index + 1,
    chips: index === viewerSeat ? chips : rivalBoard(),
    standing: 0, multiple: 1, lane: 'window', chainWon: 0n, chainPaid: 0n,
  }));
  const { entries } = engine.replayField({ ...terms, boundSlot: slot, word, entrants: seats.length }, seats);
  // Only a run that reaches its goal is paid; whatever a busted run had left is gone.
  const paid = entries.map((entry) => entry.result.stop === 1 ? BigInt(entry.won) : 0n);
  seats = seats.map((seat, index) => ({ ...seat, chainWon: entries[index].won, chainPaid: paid[index] }));

  const winnerBetId = crapsReplayFinalRankings(entries, word, slot, engine.rankOf).main[0];
  const winner = entries.find((entry) => String(entry.betId) === winnerBetId);
  const reachedGoal = winner.result.stop === 1;
  const score = winner.result.peakBankroll * 10_000n / (terms.bankroll * FLIP);
  const multiple = boostMultiple();
  const boost = BigInt(Math.round(share * multiple / 100) * 100);
  const pot = terms.battleStake * BigInt(seats.length) + boost;

  // Longest shared hand: the engine packs its length above its (inverted) position in the shooter order.
  const heat = entries.reduce((most, entry) => entry.result.hottestHand > most ? entry.result.hottestHand : most, 0n);
  const count = BigInt(seats.length);
  const turn = (511n - (heat & 511n)) % count;
  const seed = engine.crapsSeed(word, slot);
  const shooter = entries.find((_entry, index) => engine.rotationTurn(seed, count, BigInt(index + 1)) - 1n === turn);
  const shooterShare = heat && shooter ? pot / 10n : 0n;
  const payout = pot - shooterShare;

  const jackpotShare = !reachedGoal || score < 250_000n ? 0n : score < 1_200_000n ? 20n : 10n;
  const jackpot = jackpotShare ? BigInt(runItUp) / jackpotShare : 0n;

  const prize = {
    mainPotWei: String(pot * FLIP), mainPayoutWei: String(payout * FLIP),
    jackpotMultiplierBps: null, bonusMultiplier: multiple, progressivePoolWei: String(BigInt(runItUp) * FLIP),
  };
  const publishedAt = new Date().toISOString();
  const bundle = await materializeReplay({
    battleKey, word, winnerSeat: seats.findIndex((seat) => String(seat.betId) === winnerBetId) + 1,
    ruleset: RULESET, terms, seats, prize, publishedAt,
    settlement: { boundSlot: slot, boundIndex: 1n, finalizedBlock: 1n, finalizedBlockHash: '0x' + '11'.repeat(32) },
    progressive: {
      scoreBpsBefore: score, thresholdScoreBps: 250_000n,
      amountWei: jackpot || BigInt(runItUp), winnerBetId: jackpot ? winner.betId : null,
      wonAtScoreBps: jackpot ? Number(score) : null, status: jackpot ? 'won' : 'not-awarded',
    },
  });
  const pointer = {
    ...engine.buildCrapsReplayPointer({
      battleKey, deployment: RULESET, status: 'ready', entrants: bundle.entrants, resolved: bundle.entrants,
      finalizedBlock: 1n, publishedAt, digest: bundle.digest,
    }),
    prize, rankings: bundle.rankings,
  };
  return {
    battleKey, chainId: RULESET.chainId, contract: RULESET.contract, runtimeCodeHash: RULESET.runtimeCodeHash,
    pointer,
    files: [...bundle.children, bundle.manifest].map((child) => [child.path, child.body.toString('utf8')]),
    viewerBetId: String(seats[viewerSeat].betId),
    winnerBetId, winner: winner.player, winningStop: reachedGoal ? 1 : 0,
    hottest: shooterShare ? {
      betId: String(shooter.betId), winner: shooter.player, rolls: Number(heat >> 9n), amountWei: String(shooterShare * FLIP), passValueWei: '0',
    } : null,
  };
}

self.onmessage = async ({ data }) => {
  try { self.postMessage({ id: data.id, battle: await build(data.request) }); }
  catch (error) { self.postMessage({ id: data.id, error: String(error?.message ?? error) }); }
};
