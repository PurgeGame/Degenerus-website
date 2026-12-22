// Replaces /app/app/coinflip.js in the demo: the app's own helpers, with every chain read
// and write answered by the in-memory game.
export * from 'demo-app-coinflip';
import { reverseFlipCostWei } from 'demo-app-coinflip';
import { reads, queuedReversals, placeBet, buyReverse, setRebuy } from '/learn/demos/coinflip-game.js';

export const readLatestCoinflipResult = reads.latest;
export const readResolvedCoinflipStake = reads.resolvedStake;
export const readResolvedFlipBonus = reads.resolvedBonus;
export const readCoinflipDisplaySnapshot = reads.snapshot;
export const readBafFlipEve = async () => null;
export const readUpcomingFlipBonus = async () => null;
export const readReverseFlipQuote = async () => ({
  queued: queuedReversals(), costWei: reverseFlipCostWei(queuedReversals()), locked: false,
});
export async function playCoinflip({ amount }) { placeBet(amount); return { receipt: null }; }
export async function reverseFlip() { buyReverse(reverseFlipCostWei(queuedReversals())); return { receipt: null }; }
export async function setCoinflipAutoRebuy({ enabled, takeProfit }) { setRebuy(enabled, takeProfit); return { receipt: null }; }
export async function setCoinflipAutoRebuyTakeProfit({ takeProfit }) { setRebuy(true, takeProfit); return { receipt: null }; }
