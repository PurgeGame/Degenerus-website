export const TUTORIAL_STORAGE_KEY = 'degenerus:tutorial:v23';
export const TUTORIAL_STATE_VERSION = 23;
export const TUTORIAL_LEVEL = 3;
export const TUTORIAL_PURCHASE_DAY = 14;
export const TUTORIAL_HISTORICAL_DAY = 15;
export const TUTORIAL_TICKET_PRICE_ETH = 0.01;
// The prize pools as one run of the contracts would leave them on the mornings of Level 3's
// first two purchase days. The anchor is Lesson 1's draw: purchase-day ETH is 0.92% of the future
// pool (JackpotModule._startDailyEth: a 4% slice, 23% of it as ETH), so its 26 ETH means a
// 2,826.09 ETH future pool. Played forward from Degenesis under AdvanceModule's rules (a level's
// target is the last level's final pool; at each fill the 30-45% next-to-future skim with its mean
// 5% roll, the 1% insurance cut, then 15% of the future pool seeding the next level; three jackpot
// days each moving a fifth of their budget into the next pool), that future pool comes from about
// 9,400 ETH of Degenesis volume and 120 ETH a day of Degenesis-week tickets, with ~35 ETH of daily
// buying after launch. Level 1 fills at launch with 838.70 ETH, Level 2 in three days with
// 942.74 ETH, and Level 3 opens at 68% of its target; a day's drip (75% of the slice) and buys
// add about 100 ETH.
export const TUTORIAL_LEVEL_POOLS_ETH = Object.freeze([50, 838.70, 942.74]); // bootstrap, Levels 1-2
export const TUTORIAL_POOL_TARGET_ETH = TUTORIAL_LEVEL_POOLS_ETH[2];
// Parimutuel growth line for Level 3: ratchet(2)^2 / ratchet(1).
export const TUTORIAL_POOL_GROWTH_TARGET_ETH = 1059.69;
export const TUTORIAL_POOLS_BY_DAY = Object.freeze({
  1: Object.freeze({ next: 643.08, future: 2826.09, yield: 2371.04 }),
  2: Object.freeze({ next: 743.36, future: 2758.54, yield: 2373.31 }),
});
export const TUTORIAL_PURCHASE_POOL_ETH = TUTORIAL_POOLS_BY_DAY[1].next;
// The end of the second day, before its draw: about 275 ETH of buys took Level 3 past its target.
export const LESSON_4_POOLS = Object.freeze({ next: 961.87, future: 2815.22, yield: 2373.31 });
export const tutorialPools = lesson => lesson >= 4 ? LESSON_4_POOLS : TUTORIAL_POOLS_BY_DAY[lesson >= 2 ? 2 : 1];
// Level 3's own jackpot pool for the jackpot-phase view, if it fills on purchase day 4 at about
// 1,022 ETH and the same skim leaves roughly two thirds of it.
export const TUTORIAL_PRIZE_POOL_ETH = 690.4;
export const TUTORIAL_GRAND_PRIZE_ETH = 33.63;
// Golden Ticket headline = current + next + future + yieldAccumulator (polling.js). The current
// pool is empty between Level 2's last jackpot day and Level 3's fill.
export const tutorialHeadlineEth = lesson => {
  const pools = tutorialPools(lesson);
  return Math.round((pools.next + pools.future + pools.yield) * 100) / 100;
};
export const TUTORIAL_HEADLINE_ETH = tutorialHeadlineEth(1);
export const TUTORIAL_COINFLIP_PERCENT = 210;
export const TUTORIAL_MAIN_WIN_ETH = 0.145;
// GamePurchase: 100 FLIP per ticket bought (coinCost / 10), plus the 100 FLIP
// daily MINT_ETH quest reward one 0.01 ETH ticket completes (target 1x price).
export const TUTORIAL_TICKET_FLIP = 100;
export const TUTORIAL_QUEST_FLIP = 100;
export const TUTORIAL_DRAW_WIN_ETH = 2.6;
export const TUTORIAL_PLAYER = '0x0000000000000000000000000000000000000001';

// ---- Lesson 2: Luckboxes and Degenerette; Lesson 3: passes and Degen Rating; Lesson 4: Craps Battles ----
// Lesson 3 is the same day's afternoon, before its draw; Lesson 4 plays the end of Lesson 2's day: its draw, craps battle and coinflip.
// Lesson 2 is the next day of the Level 3 purchase phase and starts from Lesson 1's end:
// 0.99 ETH in the wallet, 2.6 ETH of winnings, 420 FLIP, quest streak 1, one Level 3 ticket.
export const TUTORIAL_LESSON_2_DAY = TUTORIAL_PURCHASE_DAY + 1;
export const LESSON_2_BOX_COUNT = 5;
// A Large box is 25 ticket prices (reveal-overlay _lootboxSpecsFromOrders, BOX_ORDER_LARGE_MULTIPLE).
export const LESSON_2_BOX_ETH = 0.25;
export const LESSON_2_BOXES_ETH = 1.25;
// DegenerusQuests.sol:249-252, 275, 292, 343-344, 2110-2118: slot 0 is MINT_ETH (target one
// ticket price, box ETH counts: :1332-1353); slot 1 is LOOTBOX (target 2x the price). Each pays
// 100 FLIP and each completion adds one to the streak (:2299-2321), so the streak goes 1 -> 3.
export const LESSON_2_QUEST_FLIP = 200;
export const LESSON_2_LOOTBOX_QUEST_TYPE = 6;
// GamePurchase.sol:915-925: spending at least 3 ticket prices of claimable winnings earns 10% of
// the recycled value back as FLIP credit: 1.25 ETH x 1,000 FLIP / (0.01 ETH x 10) = 12,500.
export const LESSON_2_RECYCLE_FLIP = 12500;
// The box score is frozen post-purchase (GamePurchase.sol:840-853, 879-882): mint streak 1 +
// mint count floor(25 x 1 / 2) = 12 + floor(quest streak 3 / 2) = 1 -> 14 points.
export const LESSON_2_SCORE = 14;
// DegenerusGameStorage.sol:3574-3582: 9,000 + 14 x 1,000 / 60 = 9,233 bps (below neutral, so
// the whole box scales: DegenerusGameLootboxModule.sol:491-494).
export const LESSON_2_EV_BPS = 9233;
// DegenerusGameLootboxModule.sol:247-248, 765-770, 828-829: 10% of the scaled box (cap 0.315 ETH)
// is the boon budget; the box's one roll uses the rest. 0.25 x 0.9233 = 0.230825 ETH scaled,
// 0.0230825 boon budget, 0.2077425 ETH main amount.
export const LESSON_2_BOX_MAIN_ETH = 0.2077425;
// The five boxes, one roll each (roll % 20, DegenerusGameLootboxModule.sol:1010-1085).
// Tickets (rolls 0-7): 80% of target rolls are near, 0-4 levels ahead (:748-759); offset 2 from
// the open level 3 is Level 5, above _mintCeiling() so it joins the battle draw. Near budget =
// main x 1.9678 x 0.875 (:1091-1094) = 0.35770 ETH; variance roll 5,000 lands in the 45% tier
// at 0.8145x (:1236-1276); / 0.02 ETH Level 5 price (PriceLookupLib) = 14.56 tickets, collapsed
// by its Bernoulli roll (:926-936) to 14 tickets.
export const LESSON_2_TICKET_LEVEL = 5;
export const LESSON_2_TICKETS = 14;
// DGNRS (rolls 8-10): tier roll in the 36.7% medium band, 390 ppm of the Luckbox pool per ETH
// (:166-172, 1286-1311). The pool started at 20% of supply (sDGNRS.sol:658-669); with
// 196.5B left, 196.5B x 390e-6 x 0.2077425 = 15.92M, floored to three figures: 15.9M.
export const LESSON_2_DGNRS_POOL = 196_500_000_000;
export const LESSON_2_DGNRS = 15_900_000;
// FLIP (roll 14): _largeFlipOut (:1101-1113), low-path step 10 = 79.88% of main, at 1,000 FLIP
// per 0.01 ETH = 16,594.47 FLIP, collapsed to a whole 100 (:905-912) = 16,600 FLIP.
export const LESSON_2_BOX_FLIP = 16600;
// Craps passes (rolls 15-16): the same FLIP budget, low-path step 12 = 18,090.22 FLIP, over a
// 24,800 FLIP normal pass (CrapsPriceLib.NORMAL_VALUE) = 0.73, which its round-up roll made
// one pass (:1132-1165). The table books it on tomorrow (CrapsBattleCore.sol:892-912).
export const LESSON_2_CRAPS_PASSES = 1;
// ETH spin (roll 19): stake = near ticket budget main x 1.9678 x 0.875 x variance 0.7923 =
// 0.28340 ETH (:1057-1081). Score 3 pays 0.5x x ROI 90.40% at score 14 (Degenerette module
// :732-789) = 0.1281 ETH, all of it ETH because it is under 3x the stake (:588-604).
export const LESSON_2_SPIN_WEI = 128098030831490475n;
export const LESSON_2_SPIN_ETH = Number(LESSON_2_SPIN_WEI) / 1e18;
// The Degenerette Quick Play: one 100 FLIP card (the FLIP minimum, degenerette.js DEGENERETTE_LIMITS)
// on the default symbol, Ethereum (degenerette-default.js DEGENERETTE_FALLBACK_SYMBOL 6), which makes
// Ethereum the Champion: the ticket carries it with a wild color in the crypto quadrant, and the other
// three badges are random (dgn-reels.js dgnPlayerTicket). The card scores 5 with no wilds drawn, so it
// pays the base 10x x ROI 90.40% at activity score 14 (degenerette.js degenerettePayoutTable; FLIP has
// no ETH bonus) = 9.04x = 904 FLIP. Every FLIP payout then rides one fair double-or-nothing survival
// flip before it mints (degenerus-protocol DegenerusGameDegeneretteModule.sol:451-492); this one
// loses, so the bet pays nothing. The 100 FLIP stake is burned from the player's FLIP, which may
// spend claimable coinflip winnings (GameDegeneretteBet.sol:368-369; IDegenerusCoin balanceOfWithClaimable).
export const LESSON_2_DGN_STAKE_FLIP = 100;
export const LESSON_2_DGN_CARD_FLIP = 904;
// The order's boon draw (GameBoonActions.sol:154-158, 262-280): 20% off the 2.4 ETH whale pass
// at levels 1-4 (DegenerusGameWhaleModule.sol:143, 354-364), valid 4 more days (:340-348).
export const LESSON_2_WHALE_DISCOUNT = 20;
export const LESSON_2_WHALE_PRICE_ETH = 2.4;
export const LESSON_2_WHALE_BOON_PRICE_ETH = 1.92;
// ---- Lesson 3: the whale pass, bought with Lesson 2's boon, and the Degen Rating ----
// DegenerusGameWhaleModule._deliverWhalePass at contract level 2 (passLevel 3): 20 entries (5 tickets)
// on each of Levels 3-9, then WHALE_HALF_PASSES_PER_PASS 2 = one ticket every 2nd level over the other
// 93 levels (_queueHalfPassAward: (93 + 1) / 2 = 47, Levels 10-102): 35 + 47 = 82 tickets. Its bonus
// Luckbox is 10% of the price paid (WHALE_LOOTBOX_BPS), it takes 1% of the whale sDGNRS pool
// (DGNRS_WHALE_MINTER_PPM), and below Level 10 it banks one Craps day pass. The first pass on an account
// mints its afKing subscription token (_grantSeatCoin; 5,000 free). A pass earns no recycling bonus.
export const LESSON_3_PASS_TICKETS = 82;
export const LESSON_3_PASS_BOX_ETH = 0.192;
export const LESSON_3_CRAPS_PASSES = 1;
// The other two passes as the shop shows them that day: the lazy pass's flat early price, and a deity
// pass after six sales, 24 + 6 x 7 / 2 ETH, with its 5% early Luckbox.
export const LESSON_3_LAZY_PRICE_ETH = 0.24;
export const LESSON_3_DEITY_PRICE_ETH = 45;
// An active pass counts at least 50 for the level streak and 25 for participation
// (PASS_STREAK_FLOOR_POINTS, PASS_MINT_COUNT_FLOOR_POINTS), plus 10 lazy, 40 whale or 80 deity.
export const PASS_STREAK_POINTS = 50;
export const PASS_COUNT_POINTS = 25;
export const PASS_BONUS_POINTS = Object.freeze({ lazy: 10, whale: 40, deity: 80 });
// Rating after the pass: 50 + 25 + 40 + floor(quest streak 3 / 2) = 116.
export const LESSON_3_SCORE = 116;
// What the rating changes, at 0, 116 and 300 (the 0 and 300 columns are the Degen Rating guide's):
// Luckbox 10,000 + 56 x 3,950 / 340 = 10,650 bps (_lootboxEvMultiplierFromScore); Degenerette ROI
// 9,000 + 116 x 891 / 305 = 9,338 bps (_roiBpsFromScore), ETH 5 points more; Decimator
// 10,000 + 116 x 7,049 / 235 = 13,479 bps (decBattleMultBps); foil 20,000 + 116 x 100 = 31,600 bps
// (foilBoostBps); WWXRP 1 + 2 x 3,479 / 7,833 = 1.89x (WWXRP.drawMultBps); century tickets
// 116 x 9,000 / 305 = 34.2% (centuryBps).
export const LESSON_3_RATING_EFFECTS = Object.freeze([
  { name: 'Luckbox value', values: ['90%', '106.5%', '128%'], tones: ['low', 'better', 'best'] },
  { name: 'Degenerette payback, ETH', values: ['95%', '98%', '104%'], tones: ['low', 'even', 'better'] },
  { name: 'Degenerette payback, FLIP', values: ['90%', '93%', '99%'], tones: ['low', 'even', 'even'] },
  { name: 'Decimator burn multiplier', link: { text: 'Decimator', href: '/learn/decimator/' }, values: ['1x', '1.35x', '1.75x'] },
  { name: 'Rare colors in foil packs', link: { text: 'foil packs', href: '/learn/foil-packs/' }, values: ['2x', '3.2x', '5x'] },
  { name: 'WWXRP daily draw odds', values: ['1x', '1.9x', '2.8x'] },
  { name: 'Bonus tickets at levels 100, 200, 300…', values: ['None', '+34%', '+89%'] },
]);
// What the rating never touches: the coinflip, craps, jackpot and Over/Under contracts do not read it.
export const LESSON_3_NO_EFFECT = Object.freeze([
  { name: 'Regular tickets', why: 'Every ticket gets its badges at the same odds.', icon: '/badges-circular/cards_05_heart_pink.svg' },
  { name: 'Daily Drawings', why: 'Winners are picked at random from the matching tickets.', icon: '/app/assets/jackpot/flame-center-silver.svg' },
  { name: 'Community Coinflip', why: 'One 50/50 flip a day. Everyone wins or loses together.', icon: '/whitepaper/flame-logo-split.svg' },
  { name: 'Big Ass Flip', why: 'Uses your BAF score, which everyone builds by winning coinflips.', icon: '/app/assets/baf-mark.svg' },
  { name: 'Craps', why: 'Everyone in a battle plays the same dice.', icon: '/badges-circular/dice_05_6_blue.svg' },
  { name: 'Over/Under', why: 'Everyone bets 1,000 FLIP, and the winning side splits it all.', icon: '/badges-circular/crypto_06_ethereum_green.svg' },
]);
// The pass's five Level 3 tickets, in Lesson 4's draw with the player's own. The second has the
// Purple Bitcoin that wins there, and the third the Gold Ace that is drawn but not picked.
export const LESSON_3_PASS_TICKET_TRAITS = Object.freeze([
  2, 85, 139, 196, 15, 67, 158, 208, 16, 102, 191, 205, 25, 79, 149, 218, 43, 64, 143, 195]);
// Today's coinflip bet: quests + recycling bonus + the FLIP box.
export const LESSON_2_TODAY_BET = LESSON_2_QUEST_FLIP + LESSON_2_RECYCLE_FLIP + LESSON_2_BOX_FLIP;

// Ticket 1 owns both matches: green Ethereum loses; silver heart wins twice.
export const ACTIVE_TICKET_TRAITS = Object.freeze([22, 73, 178, 219]);
export const SECOND_ACTIVE_TICKET_TRAITS = Object.freeze([47, 64, 166, 207]);
export const MAIN_DRAW_TRAITS = Object.freeze([22, 66, 178, 205]);
export const COMMON_QUADRANT = 0;
export const SILVER_QUADRANT = 2;
// The purchase-day draw: green Ethereum and silver heart match ticket 1; the
// other two do not. Bottom right is gold (symbol 2, never the gold six), so it
// takes the solo (JackpotModule._pickSoloQuadrant).
export const DRAW_TRAITS = Object.freeze([22, 66, 178, 250]);
export const OTHER_QUADRANTS = Object.freeze([1, 3]);
// The board's center flame pops like a quadrant; the lesson numbers it 4.
export const CENTER_POP = 4;

// Lesson 4's draw, the end of Lesson 2's day (day 2 of the purchase phase). Two badges match the
// player's tickets: Purple Bitcoin (15), one of whose 16 winners is a whale pass ticket, and Gold Ace
// (191), whose one winner is somebody else. Red Leo and Blue 4 match none of the player's tickets.
export const LESSON_4_DRAW_TRAITS = Object.freeze([15, 92, 191, 227]);
export const LESSON_4_WIN_QUADRANT = 0;
export const LESSON_4_GOLD_QUADRANT = 2;
export const LESSON_4_RED_QUADRANTS = Object.freeze([1, 3]);
export const LESSON_4_DRAW_WIN_ETH = 0.3;
// Lesson 4's look ahead: what Level 3's three jackpot days should pay, from the purchase phase it ends
// with. Tonight's draw moves 84.46 ETH into the next pool and the last purchase day adds about 60, so it
// closes near 1,106 ETH; consolidation keeps 34.5% + a mean 5% for the future pool and 1% insurance
// (_consolidatePoolsAndRewardJackpots, skim age 2), which leaves about 650 ETH. _startDailyEth: day 1
// pays 10% on average (6-14%), day 2 twice that of what is left and day 3 the rest, each four fifths
// ETH; the solo takes 40% of it, or 60% on day 3 (FINAL_DAY_SHARES_PACKED). A share of 18 ETH or more
// pays 4.5 ETH of every 18 as a whale pass (_passCost).
export const LESSON_4_JACKPOT_POOL_ETH = 650;
// A craps board is up to seven chips, three to a spot (five on Don't Pass), and never both lines
// (CrapsBattleCore._upToSeven, _packChips); the draw places the rest of ten. The example Next places is
// one chip on each number with no house edge.
export const LESSON_4_EXAMPLE_BETS = Object.freeze(['place-4', 'place-5', 'place-9', 'place-10']);
const CRAPS_SPOTS = ['pass', 'dont-pass', 'place-4', 'place-5', 'place-6', 'place-8', 'place-9', 'place-10', 'hard-4', 'hard-8'];
export function cleanCrapsBets(bets) {
  const list = Array.isArray(bets) ? bets.filter(bet => CRAPS_SPOTS.includes(bet)) : [];
  const fits = list.length <= 7 && !(list.includes('pass') && list.includes('dont-pass'))
    && CRAPS_SPOTS.every(spot => list.filter(bet => bet === spot).length <= (spot === 'dont-pass' ? 5 : 3));
  return fits ? [...list].sort((a, b) => CRAPS_SPOTS.indexOf(a) - CRAPS_SPOTS.indexOf(b)) : [];
}
export const LESSON_4_JACKPOT_DAYS = Object.freeze([
  { name: 'Today’s drawing', eth: 25.9, top: 13.1 },
  { name: 'Jackpot day 1', eth: 52, top: 20.8 },
  { name: 'Jackpot day 2', eth: 93.6, top: 37.4 },
  { name: 'Jackpot day 3', eth: 374.4, top: 224.6 },
]);
// The tickets held at the start of Lesson 4: the bought one, Luckbox 1's 14 on Level 5 and the
// whale pass's (five on each of Levels 3-9, then one on every second level to 102).
export const LESSON_4_HOLDINGS = Object.freeze([
  ...[3, 4, 5, 6, 7, 8, 9].map(level => ({ level, tickets: 5 + (level === 3 ? 1 : level === LESSON_2_TICKET_LEVEL ? LESSON_2_TICKETS : 0) })),
  ...Array.from({ length: 47 }, (_, index) => ({ level: 10 + index * 2, tickets: 1 })),
]);
// JackpotBattle: the viewer's run plus the pot less the hottest shooter's 10%
// (TUTORIAL_BATTLE.totalFlip in tutorial-battle-fixture.js).
export const LESSON_4_BATTLE_FLIP = 94957;

const LESSON_1_STEPS = [
  { id: 'welcome', title: 'Tickets and the Daily Drawing',
    copy: 'Hi, I’m Burnie Degenerus, professional gambler and creator of Degenerus Protocol.\n\nDegenerus is a zero-rake lottery game on Ethereum. It’s simple to play, and who wins is *mostly* luck. It’s also a game of strategy, where skilled players earn small edges that compound over time.\n\nThis tutorial starts with the basics of how to play. Later lessons teach you how to WIN.\n\nNo wallet or real money needed.',
    hint: '', action: 'start', cta: 'Lesson 1: Tickets and the Daily Drawing' },
  { id: 'buy-ticket', title: 'Buy a ticket.',
    // GamePurchase._recordMintPayment: 10% future pool, the rest next pool.
    copy: 'Click BUY ONE.\n100% of ticket money goes into the prize pools.',
    hint: '', target: 'ticket-quick-buy .site-ticket-buy', more: '/learn/purchases/' },
  { id: 'pack', sealedTitle: 'Your ticket pack.', sealedCopy: 'Click the pack to open it.',
    title: 'One ticket. Four entries.',
    // Purchase days draw the level being bought (AdvanceModule: purchaseLevel), then its
    // jackpot days draw it until the final day completes the level.
    copy: 'Each badge is a separate entry in the daily drawing, and each can win on its own. Tickets are eligible to win in the drawing every day until their level is complete.',
    hint: '', action: 'collect-pack', cta: 'Next', more: '/learn/tickets/' },
  { id: 'badge-symbols', title: 'Eight symbols. 1 in 8 each.',
    copy: 'Each quadrant has 8 unique symbols. The bottom-left quadrant’s theme is Cards.\n\nThey are all equally likely to be on a ticket and equally likely to win.',
    hint: '', action: 'continue-symbols', cta: 'Next', more: '/learn/tickets/' },
  { id: 'badge-colors', title: 'Colors work differently.',
    copy: 'Common colors like Pink are much more likely to appear on your ticket than Silver. They are still equally likely to be drawn as the day’s winner.\nWhen a rare color wins, fewer tickets are vying for the same amount of prize money, so a Silver badge on your ticket is worth more than 10x a Pink one.',
    hint: '', action: 'continue-colors', cta: 'Next', more: '/learn/tickets/' },
  { id: 'quest', title: 'Quest complete.',
    copy: 'Buying a ticket completed your first daily quest. That started your quest streak and placed 200 FLIP on today’s coinflip bet: 100 for buying the ticket, 100 for completing the quest.\n\nFLIP is the protocol reward token and can be redeemed for tickets or wagered in other games.',
    hint: '', target: '[data-bind="qst-complete-toast"]', action: 'continue-quest', cta: 'Next', more: '/learn/quests/' },
  { id: 'spin', title: 'Spin the jackpot.',
    copy: 'The day is over, and the draw is in. It picks one winning badge in each quadrant. Click SPIN JACKPOT.',
    hint: '', target: '#site-draw-board [data-bind="reveal-btn"]', more: '/learn/jackpots/' },
  // replay-panel: blue (POSSIBLE_WIN_COVER_FILL) covers a quadrant the viewer's
  // entries match; red (NO_WIN_COVER_FILL) covers one they cannot win.
  { id: 'bubbles', title: 'Blue can win. Red can’t.',
    copy: 'The bubbles cover today’s winning badges. The two on the left match your ticket, so they’re blue: you can win there. The two on the right don’t, so they’re red: you can’t.',
    hint: '', target: '#site-draw-board .replay-ticket', action: 'continue-bubbles', cta: 'Next', more: '/learn/jackpots/' },
  { id: 'pop-common', sealedTitle: 'Pop the Green Ethereum.', sealedCopy: 'It matches your ticket. Pop the bubble to see if your entry won.',
    title: 'A match is a chance, not a win.',
    copy: 'Matching entries share this quadrant’s prizes. 32 Green Ethereum entries were chosen, but none of them were yours.',
    hint: '', target: '#site-draw-board [data-tutorial-quadrant="0"]', action: 'continue-pop', cta: 'Next', more: '/learn/jackpots/' },
  { id: 'pop-silver', sealedTitle: 'Now pop the Silver Heart.', sealedCopy: 'It matches your ticket too.',
    title: 'One entry. Two wins.',
    copy: 'Silver Heart selected four winners and your single entry was drawn twice for a big win.',
    hint: '', target: '#site-draw-board [data-tutorial-quadrant="2"]', action: 'continue-pop', cta: 'Next', more: '/learn/jackpots/' },
  { id: 'pop-rest', sealedTitle: 'Pop the rest.', sealedCopy: 'Neither of the other two quadrants matches your ticket. Pop them to see what they paid.',
    title: 'Every quadrant pays differently.',
    copy: 'Each quadrant has its own number of winners and prize size. One always has a single winner, who takes the biggest prize. If a Gold badge is drawn, a Gold quadrant gets that prize.',
    hint: '', target: '#site-draw-board :is([data-tutorial-quadrant="1"], [data-tutorial-quadrant="3"])', action: 'continue-pop', cta: 'Next', more: '/learn/jackpots/' },
  // Coinflip: one communal result per day (rngWord & 1); a win pays the stake plus
  // stake x rewardPercent / 100 (FlipRoundLib: 78-115 most days, 50 or 150 rarely).
  { id: 'coin', sealedTitle: 'Daily Coinflip',
    sealedCopy: 'Yesterday, you earned 200 FLIP by buying a ticket, but FLIP must survive the Community Coinflip before it can be spent or withdrawn.\nClick the coin',
    title: 'You win.', copy: 'Now find out how much.',
    hint: '', target: 'app-daily-flip .df-coin', more: '/learn/coinflip/' },
  { id: 'complete', title: 'You won. Lesson complete.',
    copy: 'Your 200 FLIP wager paid 420: your bet back plus a 110% bonus. You bought a ticket, finished a quest, and that ticket won 2.6 ETH in the daily drawing.',
    hint: '', target: 'app-daily-flip [data-bind="df-bet-oval"]',
    action: 'next-lesson', cta: 'Next: Lesson 2', more: '/learn/coinflip/' },
];

// Box pages: the reveal opens sealed; its copy explains the box once it is open.
// Box 1 is opened by the player; Next Box opens the rest on arrival, so they carry no instruction.
const BOX_STEP = (id, box, title, copy, more, sealedCopy = box === 1 ? 'Click the first box to open it.' : '') => ({ id, box,
  sealedTitle: box === 1 ? 'Your Luckboxes have arrived.' : 'Box ' + box + ' of ' + LESSON_2_BOX_COUNT + '.', sealedCopy, title, copy, hint: '', action: 'continue-box', cta: box < LESSON_2_BOX_COUNT ? 'Next Box' : 'Next', more });
const LESSON_2_STEPS = [
  { id: 'l2-welcome', title: 'Luckboxes and Degenerette',
    copy: 'Lesson 2 picks up the next day, where Lesson 1 left off. You’ll buy five Luckboxes, play a Degenerette ticket, then open your boxes.',
    hint: '', action: 'start', cta: 'Lesson 2: Luckboxes and Degenerette' },
  { id: 'l2-buy', title: 'Buy five Large Luckboxes.',
    copy: 'Click LUCKBOXES, add five Large boxes, then BUY IN. They cost 0.25 ETH each, 1.25 ETH in all, paid from your 2.6 ETH of winnings.',
    hint: '', target: '[data-dgx-kind="luckboxes"]', more: '/learn/lootboxes/',
    // The purchase is taught one control at a time; {count} is the Large boxes in the order.
    phases: {
      open: { title: 'Click LUCKBOXES.', copy: 'Luckboxes are sold from the Buy In board.' },
      add: { title: 'Add five Large Luckboxes.', copy: 'Click the Large box five times. Each costs 0.25 ETH. {count} of 5 added.' },
      // GamePurchase.sol:915-925: 10% of recycled winnings comes back as FLIP.
      confirm: { title: 'Click BUY IN.', copy: 'Five boxes for 1.25 ETH from your winnings. Spending winnings earns a 10% recycling bonus: +12,500 FLIP.\nLike tickets (and every other purchase), 100% of this ETH is deposited in the prize pools and will be returned to players.' },
    } },
  { id: 'l2-quests-done', title: 'Both quests complete.',
    copy: 'Your Luckbox purchases finished both daily quests: +200 FLIP in today’s coinflip bet and +2 to your quest streak.',
    hint: '', target: '[data-bind="qst-complete-toast"]', action: 'continue-quests-done', cta: 'Next', more: '/learn/quests/' },
  // Degenerette before the boxes, so the box ticket only has to teach what differs. Scoring
  // (dgn-reels.js dgnScoreWilds): per quadrant 1 for the symbol, 1 for the color; a wild matches any
  // color, and a wild drawn on a wild Champion scores 2. Each wild drawn adds a quarter to the payout
  // ((4 + wilds) / 4). Multipliers at activity score 14 (degenerette.js degenerettePayoutTable, ETH):
  // FLIP 3 = 0.45x, 4 = 2.71x, 5 = 9.04x, 6 = 90.4x, 9 = 207,920x; ETH adds a bonus from 6 up (6 = 92.8x).
  { id: 'l2-dgn-buy', title: 'Buy a Degenerette card.',
    copy: 'While your Luckboxes are being delivered, play Degenerette with some of yesterday’s FLIP winnings.\nClick QUICK PLAY.',
    hint: '', target: '.site-degenerette-quickplay', more: '/learn/degenerette/' },
  // The card is popped one bubble at a time (tutorial.js DGN_GUIDES): the symbol match, the color
  // match, the Champion, then the miss.
  { id: 'l2-dgn-ticket', sealedTitle: 'Your Degenerette card.', sealedCopy: '',
    title: 'It lost the flip.',
    copy: 'Every Degenerette FLIP win must survive a 50/50 flip: survive and it doubles, lose and it’s gone. This one lost, so the 904 FLIP is gone.',
    hint: '', action: 'continue-dgn', cta: 'Next', more: '/learn/degenerette/',
    // Bubbles pop in any order; each pop explains its quadrant ('q0'-'q3', tutorial.js adds
    // 'Pop another bubble.'). The last one's text leads the 'ready' pause before the flip.
    phases: {
      pop: { title: 'Your Degenerette card.',
        copy: 'Degenerette is a simple scratch-off style game. Click each quadrant to reveal the winning badges. The more matching colors and symbols your card has, the more you win. Cards scoring under 3 are losers.' },
      q0: { title: 'Your Champion: +2.',
        copy: 'The rainbow ring marks your Champion, the symbol shown beside QUICK PLAY. Its color is wild, so it matches any color, and it drew its own symbol: 2 points.' },
      q1: { title: 'Symbol and color: +2.',
        copy: 'A matching symbol scores 1 point and a matching color scores 1 more. Your Green Leo drew a Green Leo: both.' },
      q2: { title: 'Color only: +1.',
        copy: 'A matching color scores 1 point even when the symbol differs. Your Red Heart drew a Red Diamond.' },
      q3: { title: 'No match: 0.',
        copy: 'Your Purple 3 drew an Orange 6: neither the symbol nor the color matches.' },
      ready: { title: '5 points: 904 FLIP.',
        copy: 'That’s 5 of a possible 9 points, worth 904 FLIP. Click Next to flip for it.' },
      draw: { title: 'Flipping…', copy: 'Double or nothing.' },
    } },
  // Target level = open level + 0-4 (80%) or + 5-50 (20%) (LootboxModule._rollTargetLevel), so most
  // box tickets are for later levels than the one today's draw pays (purchaseLevel).
  BOX_STEP('l2-box-tickets', 1, '40% of boxes contain tickets.',
    'Most tickets from luckboxes are for future levels, and not eligible for today’s main drawing. They still have a chance to win prizes every day until their level is complete.',
    '/learn/tickets/'),
  // CoinflipCore._targetFlipDay: FLIP credit rides the next flip to resolve (today's bet here).
  // The order's boon (whale, 20%; tiers are 10/20/35%, DegenerusGameStorage._whaleTierToBps) shows with this box.
  BOX_STEP('l2-box-flip', 2, '5% of boxes contain FLIP directly.',
    'This Luckbox contained a large amount of FLIP. Like all FLIP awards, it is wagered on the next coinflip.\nThis box also held a rare boon. Boons can have a variety of beneficial effects; this one gives a 20% discount on a whale pass purchase.',
    Object.freeze([
      Object.freeze({ href: '/learn/flip/', label: 'FLIP' }),
      Object.freeze({ href: '/learn/boons/', label: 'Boons' }),
    ])),
  // sDGNRS.sol: soulbound (no transfer); players receive it from reward pools; 20% of supply
  // is the vault's wrapper allocation, so "earned through gameplay" describes what players hold.
  // Burns pay a share of the ETH/stETH and FLIP backing (live burns settle in redemption batches).
// Governance: sDGNRS-weighted charity vote each level (GNRUS.sol:63-72) and approve/reject on every
// VRF coordinator swap (DegenerusAdmin.sol:178-198, 624).
  BOX_STEP('l2-box-dgnrs', 3, '15% of boxes contain DGNRS.',
    'This is the players’ collective ownership token. It is non-transferable and earned almost exclusively through gameplay. DGNRS can be burned to collect its share of generated protocol revenue. It is also a voting share for decentralized protocol governance.',
    '/learn/sdgnrs/'),
  BOX_STEP('l2-box-pass', 4, '10% of boxes contain automatic entries into Craps Battles.',
    'Craps Battles are a competitive minigame that awards FLIP to the winners. These entries are for tomorrow’s battles (Lesson 4).',
    '/learn/craps/'),
  // A box ticket plays like a bought one, but every badge is random, Champion included
  // (lootbox-legs.js decodeBoxSpin), and it draws its payout currency: ETH 5%, FLIP 10%, WWXRP 15%
  // of boxes, so 1 in 6, 1 in 3 and 1 in 2 of tickets. Score 3 pays 0.45x.
  { ...BOX_STEP('l2-box-spin', 5, 'It drew ETH: 0.1281 ETH.',
    'Your 3 points paid 0.1281 ETH, added to your winnings.',
    '/learn/degenerette/', ''),
    // The draw waits on Next once the last bubble opens (tutorial.js holdDraw): 'ready'.
    phases: {
      pop: { title: '30% of boxes contain a Degenerette ticket.',
        copy: 'It plays like the one you bought, but all four badges are random, and so is the currency it pays.\n\nPop the bubbles, or click REVEAL CARD.' },
      ready: { title: 'Luckbox cards draw their currency.',
        copy: 'Degenerette cards from Luckboxes can reward ETH, FLIP or WWXRP (the first W stands for Worthless). Click Next to see which currency your 3 point win will award.' },
      draw: { title: 'Drawing the currency.', copy: 'Your 3 points pay in whichever currency it lands on.' },
    } },
  { id: 'l2-complete', title: 'Lesson complete.',
    copy: 'You spent 1.25 ETH and 100 FLIP on five large Luckboxes and a Degenerette card, and received 12,500 FLIP as a bonus for buying in with recycled winnings, plus another 200 for completing both daily quests.\nThe boxes held 14 Level 5 tickets, 16,600 FLIP and a whale pass boon, 15.9M DGNRS, entries into tomorrow’s Craps Battles, and a Degenerette card that returned 0.1281 ETH.',
    hint: '', action: 'next-lesson', cta: 'Next: Lesson 3', more: '/learn/lootboxes/' },
];
const LESSON_3_STEPS = [
  { id: 'l3-welcome', title: 'Passes and Degen Rating',
    copy: 'Lesson 3 picks up where Lesson 2 left off. You’ll use your boon to buy a whale pass, then learn what your Degen Rating is and why you want a high one.',
    hint: '', action: 'start', cta: 'Lesson 3: Passes and Degen Rating' },
  { id: 'l3-buy', title: 'Buy a whale pass.',
    copy: 'Click PASSES, then BUY WHALE PASS. Your 20% boon takes it from 2.4 ETH to 1.92 ETH.',
    hint: '', target: '[data-dgx-kind="passes"]', more: '/learn/passes/',
    // One control at a time, like the Luckbox purchase.
    phases: {
      open: { title: 'Click PASSES.', copy: 'A pass gets you tickets for many levels at once and a high Degen Rating right away.' },
      // passes.js purchaseWhaleBundle: winnings are spent first, and the wallet covers the rest.
      confirm: { title: 'Click BUY WHALE PASS.', copy: 'A whale pass costs 2.4 ETH at this level. Your boon takes 20% off, so you pay 1.92 ETH: your 1.4781 ETH of winnings first, then the rest from your wallet.' },
    } },
  { id: 'l3-pass', title: 'You own a whale pass.',
    copy: 'It gives you tickets for the next 100 levels, starting with this one.\n\nYour afKing subscription token starts a subscription that plays for you. It buys tickets or a Luckbox every day, using your winnings first, and keeps your quest streak going while you’re away.',
    hint: '', action: 'continue-pass', cta: 'Next', more: '/learn/passes/' },
  { id: 'l3-rating', title: 'Your Degen Rating is now 116%.',
    copy: 'Your Degen Rating goes up the more you play. Your whale pass took it from 14% to 116%.',
    hint: '', target: '.concept-degen-score', action: 'continue-rating', cta: 'Next', more: '/learn/degen-rating/' },
  { id: 'l3-rating-how', title: 'How your rating works.',
    copy: 'Before the pass you had 14%: your first ticket in Lesson 1 gave you 13%, and the quests you finished in Lesson 2 added 1%.\n\nPlaying every day and every level raises it. A pass is the fastest way up: it adds points of its own and maxes out both level bonuses.\n\nFrom here, your quest streak and referrals can still raise it.',
    hint: '', action: 'continue-rating', cta: 'Next', more: '/learn/degen-rating/' },
  { id: 'l3-rating-affects', title: 'Want an edge? Raise your rating.',
    copy: 'These are the games where players who want an edge can find one. The higher your rating, the better they pay.\n\nAt 116%, your Luckboxes are worth more, on average, than you pay for them. That starts at 60%. ETH Degenerette gets there at about 170%.',
    hint: '', action: 'continue-rating', cta: 'Next', more: '/learn/degen-rating/' },
  { id: 'l3-rating-fair', title: 'These are equal for everyone.',
    copy: 'Your rating does nothing here. A new player and a whale get the same odds on every ticket, draw and flip.\n\nYou never need a high rating to have a fair shot at these.',
    hint: '', action: 'continue-rating', cta: 'Next', more: '/learn/degen-rating/' },
  { id: 'l3-complete', title: 'Lesson complete.',
    copy: 'You used your boon to buy a 2.4 ETH whale pass for 1.92 ETH. It came with 82 tickets for the next 100 levels, a bonus Luckbox and a free afKing subscription token.\nIt also took your Degen Rating from 14% to 116%, high enough that Luckboxes are now worth more, on average, than they cost.',
    hint: '', action: 'next-lesson', cta: 'Next: Lesson 4', more: '/learn/degen-rating/' },
];
const LESSON_4_STEPS = [
  { id: 'l4-welcome', title: 'Craps Battles',
    copy: 'Lesson 4 is the end of the same day. You’ll open your whale pass tickets, spin the daily drawing, and follow one of your tickets into a craps battle.\n\nThen you’ll pick your own bets for tomorrow’s battles.',
    hint: '', action: 'start', cta: 'Lesson 4: Craps Battles' },
  // The reveal overlay's own ticket pack. Gold is 2 of 256 color rolls (DegenerusTraitUtils).
  { id: 'l4-pack', sealedTitle: 'Your whale pass tickets.', sealedCopy: 'Your pass came with five tickets for Level 3, the level being drawn now. Click the pack to open it.',
    title: 'Five tickets, and a Gold badge.',
    copy: 'Gold is the rarest color: only 1 badge in 128. When a Gold badge is drawn, it pays the biggest prize of the day to a single winner. You have a Gold Ace.',
    hint: '', action: 'continue-pass-pack', cta: 'Next', more: '/learn/tickets/' },
  // One control at a time: the TICKETS tab (a phone keeps it under MORE), then the level.
  { id: 'l4-tickets', title: 'Your tickets.', copy: 'See every ticket you own, level by level.',
    hint: '', more: '/learn/tickets/',
    phases: {
      open: { title: 'Click TICKETS.', copy: 'It shows every ticket you own, level by level.' },
      openPhone: { title: 'Click MORE.', copy: 'It shows every ticket you own, level by level.' },
      level: { title: 'Every ticket you own. Click LEVEL 3.', copy: 'Your whale pass put tickets in Levels 3 to 9 and in every other level up to 102. Level 3 is the one being drawn now.' },
    } },
  { id: 'l4-level', title: 'Your Level 3 tickets.',
    copy: 'The ticket you bought and the five from your pass. That’s 24 badges, and every one of them is entered in each Level 3 drawing until the level is over.',
    hint: '', target: '#panel-tickets .panel-popup__window', action: 'continue-level', cta: 'Next', more: '/learn/tickets/' },
  { id: 'l4-spin', title: 'The day is over. Spin the jackpot.',
    copy: 'You had 4 entries in yesterday’s drawing. Today you have 24. Click SPIN JACKPOT.', hint: '', target: '#site-draw-board [data-bind="reveal-btn"]', more: '/learn/jackpots/' },
  { id: 'l4-win', sealedTitle: 'Pop the Purple Bitcoin.',
    sealedCopy: 'Two bubbles are blue, so two of today’s badges match your tickets. Start with this one.',
    title: 'You won 0.3 ETH.',
    copy: 'One of your whale pass tickets has a Purple Bitcoin, and it was one of the 16 winners drawn.',
    hint: '', target: '#site-draw-board [data-tutorial-quadrant="0"]', action: 'continue-pop', cta: 'Next', more: '/learn/jackpots/' },
  // JackpotModule._pickSoloQuadrant: a drawn gold takes the solo prize. The winner is a random entry
  // of that badge's bucket (_drawBucketEntry).
  { id: 'l4-gold', sealedTitle: 'Now pop your Gold Ace.',
    sealedCopy: 'Your Gold badge was drawn, so this is the biggest prize of the day. Only one ticket gets it.',
    title: 'So close.',
    copy: 'Very few tickets have a Gold Ace, and yours is one of them. The winner is picked at random from those tickets, and it was someone else’s. They won 13.1 ETH.',
    hint: '', target: '#site-draw-board [data-tutorial-quadrant="2"]', action: 'continue-pop', cta: 'Next', more: '/learn/jackpots/' },
  // JackpotDrawModule._jackpotDrawLevels (AdvanceModule passes _mintCeiling()): on purchase days the
  // battle's awarded seats are drawn from tickets for the 99 levels after the one being sold.
  { id: 'l4-center', sealedTitle: 'Pop the center flame.',
    sealedCopy: 'The center is the day’s craps battle. Tickets for future levels can win a free seat in it.',
    title: 'You’re in the craps battle.',
    copy: 'Your Level 26 ticket won a free seat. Its own drawings are still 23 levels away, but it can keep winning you seats until then.',
    hint: '', target: '#site-draw-board [data-bind="center"]', action: 'continue-pop', cta: 'Next', more: '/learn/craps/' },
  // Craps.sol:743-805: every Goal beats every Bust; Goals rank on their high point.
  // JackpotBattle.sol:150-162: 10% of the pot to the hottest shooter, the rest to the winner.
  { id: 'l4-battle', sealedTitle: 'Watch your battle.', sealedCopy: 'Click the dice.',
    playingTitle: 'Your battle.',
    playingCopy: 'All 40 seats play the same dice from a 1,800 FLIP bankroll. Goal, 5x the bankroll, beats every Bust, and Goals rank by their high point. SKIP jumps to the end.',
    title: 'You won the battle.',
    copy: 'All 40 seats play the same dice from a 1,800 FLIP bankroll. Goal, 5x the bankroll, beats every Bust, and Goals rank by their high point. Yours peaked highest, at 18,619, and won 94,957 FLIP.',
    hint: '', target: '#site-draw-board [data-bind="center"]', action: 'continue-battle', cta: 'Next', more: '/learn/craps/' },
  // AdvanceModule._sealPurchaseDay: a day that closes with the next pool above its target latches
  // lastPurchaseDay, and the next day's draw is the level's first jackpot. Two days is past the turbo
  // window (day - purchaseStartDay <= 1), so the level gets all three jackpot days.
  { id: 'l4-target', title: 'Level 3 hit its target.',
    copy: 'It was a busy day. Everyone’s buys took the prize pool past 943 ETH, the amount Level 2 raised.\n\nThat makes this the last ordinary drawing for Level 3. Tomorrow the jackpot phase begins.',
    hint: '', target: '.concept-thermo', action: 'continue-target', cta: 'Next', more: '/learn/cycles/' },
  { id: 'l4-jackpots', title: 'Three jackpots in three days.',
    copy: 'Ordinary drawings pay a small slice of the future prize pool. The jackpot phase pays out Level 3’s whole prize pool in three days, and the last day is the biggest.\n\nYour six tickets are in all three jackpots.',
    hint: '', action: 'continue-jackpots', cta: 'Next', more: '/learn/jackpots/' },
  // CoinflipCore.sol:2037-2041: the battle's credit targets requestedDailyIdx + 1, the next unknown round.
  { id: 'l4-coin', sealedTitle: 'Daily Coinflip',
    sealedCopy: 'Today’s bet is 29,300 FLIP: 200 from quests, 12,500 recycling bonus and 16,600 from the FLIP box. Click the coin.',
    title: 'It lost.', copy: 'Today’s 29,300 FLIP is gone. Every day is a 50/50.\nYour craps winnings came in after today’s flip was set, so those 94,957 FLIP are tomorrow’s bet.',
    hint: '', target: 'app-daily-flip .df-coin', action: 'coin-complete', cta: 'Next', more: '/learn/coinflip/' },
  // The Luckbox's craps pass booked tomorrow's six battles (CrapsBattleCore.deliverPasses). amendSlip moves
  // a day ticket's chips until its first battle closes and saves them as the board later free seats play
  // (_rememberBoard). Random chips: _shooterBoostTerms.
  { id: 'l4-bets', title: 'Your bets are set.', copy: 'They play in all six battles tomorrow. You can change them until the first battle closes, and any free seat you win from now on plays them too.',
    sealedTitle: 'Pick your bets.', sealedCopy: 'The craps pass from your Luckbox entered you in all six of tomorrow’s battles.',
    hint: '', action: 'continue-bets', cta: 'Next', more: '/learn/craps/',
    phases: {
      open: { title: 'Click GAMES.', copy: 'The craps pass from your Luckbox entered you in all six of tomorrow’s battles. Now pick the bets you’ll play there.' },
      openPhone: { title: 'Click CRAPS.', copy: 'The craps pass from your Luckbox entered you in all six of tomorrow’s battles. Now pick the bets you’ll play there.' },
      place: { title: 'Pick your bets.', copy: 'Everyone gets the same dice, so your bets are the difference. You have 10 chips. Click the table to place up to 7, and the rest land at random.\n\nThe 4, 5, 9 and 10 have no house edge.' },
      save: { title: 'Click CHANGE BET to save.', copy: '{placed} placed, {random} random. The more you leave random, the bigger your Hot Shooter bonus: it adds {hot}% to your wins once a shooter lasts 12 rolls.\n\nKeep moving chips until you like them.' },
    } },
  { id: 'l4-complete', title: 'Lesson complete.',
    copy: 'Your whale pass tickets won 0.3 ETH, came one pick away from 13.1 ETH, and got you into a craps battle that paid 94,957 FLIP.\n\nTomorrow the jackpot phase begins. You’re holding six tickets, and your bets are in for six more battles.',
    hint: '', action: 'finish', cta: 'Play', more: '/learn/craps/' },
];

export function tutorialMoreLinks(step) {
  if (!step?.more) return [];
  if (typeof step.more === 'string') return [{ href: step.more, label: 'More detail' }];
  return step.more.map(entry => typeof entry === 'string' ? { href: entry, label: 'More detail' } : entry);
}

export const TUTORIAL_LESSONS = Object.freeze([
  { lesson: 1, subject: 'Tickets and the Daily Drawing', first: 'welcome' },
  { lesson: 2, subject: 'Luckboxes and Degenerette', first: 'l2-welcome' },
  { lesson: 3, subject: 'Passes and Degen Rating', first: 'l3-welcome' },
  { lesson: 4, subject: 'Craps Battles', first: 'l4-welcome' },
]);
export const TUTORIAL_STEPS = Object.freeze([
  ...LESSON_1_STEPS.map(step => Object.freeze({ ...step, lesson: 1 })),
  ...LESSON_2_STEPS.map(step => Object.freeze({ ...step, lesson: 2 })),
  ...LESSON_3_STEPS.map(step => Object.freeze({ ...step, lesson: 3 })),
  ...LESSON_4_STEPS.map(step => Object.freeze({ ...step, lesson: 4 })),
]);


export function previousTutorialPage(state) {
  return state.step > 0 ? state.step - 1 : null;
}

export function createInitialTutorialState() {
  return { version: TUTORIAL_STATE_VERSION, step: 0, furthestStep: 0, eth: 1, claimableEth: 0,
    flip: 0, level: TUTORIAL_LEVEL, day: 1, phase: 'purchase', poolEth: TUTORIAL_PURCHASE_POOL_ETH,
    coinBet: 0, baf: 0, bafRank: null, degenScore: 0, questStreak: 0, mintStreakLevels: 0,
    questPrimaryComplete: false, questSecondaryComplete: false, tickets: 0, draftTickets: 0, pending: [],
    selectedBadgeId: ACTIVE_TICKET_TRAITS[SILVER_QUADRANT], packOpened: false,
    mainSpinComplete: false, popped: [], poppedSeen: [], coinWon: false,
    boxesBought: false, dgnOpened: false, boxesOpened: 0, futureTickets: 0, dgnrs: 0, crapsPasses: 0, whalePass: false, passPackOpened: false,
    betsSet: false, crapsBets: [],
    battleOpened: false, coinLost: false, tomorrowBet: 0, sound: true };
}

const stepIndex = id => TUTORIAL_STEPS.findIndex(step => step.id === id);
export function tutorialLesson(state) { return TUTORIAL_STEPS[state.step]?.lesson || 1; }
export function tutorialLessonStart(lesson) {
  return stepIndex(TUTORIAL_LESSONS.find(entry => entry.lesson === lesson)?.first || 'welcome');
}
// The day each lesson plays: Lesson 1 is day 1 of the Level 3 purchase phase; Lessons 2 to 4 day 2.
export function tutorialDay(state) { return tutorialLesson(state) >= 2 ? TUTORIAL_LESSON_2_DAY : TUTORIAL_PURCHASE_DAY; }

// Each lesson's draw: its pop pages, the quadrants each page uncovers, the bubbles that can be
// popped from any of its pages without turning the page, and where Next goes once all are open.
const DRAWS = Object.freeze([
  { entry: 'bubbles', entryEvent: 'continue-bubbles', after: 'coin',
    pages: { 'pop-common': [COMMON_QUADRANT], 'pop-silver': [SILVER_QUADRANT], 'pop-rest': [...OTHER_QUADRANTS] },
    free: [], visit: new Set(['bubbles', 'pop-common', 'pop-silver', 'pop-rest']) },
  { entry: 'l4-spin', entryEvent: 'spin-complete', after: 'l4-battle',
    pages: { 'l4-win': [LESSON_4_WIN_QUADRANT], 'l4-gold': [LESSON_4_GOLD_QUADRANT], 'l4-center': [CENTER_POP] },
    free: [...LESSON_4_RED_QUADRANTS], visit: new Set(['l4-win', 'l4-gold', 'l4-center']) },
]);
const drawOf = stepId => DRAWS.find(draw => draw.visit.has(stepId) || stepId in draw.pages) || null;
const BOX_PAGES = TUTORIAL_STEPS.filter(step => step.box).map(step => step.id);
export function tutorialBoxNumber(stepId) { return TUTORIAL_STEPS.find(step => step.id === stepId)?.box || 0; }

// The quadrants a pop page uncovers; the page is open once all are popped.
export function tutorialPopQuadrants(stepId) { return drawOf(stepId)?.pages[stepId] || []; }
// Bubbles a draw page can pop without turning to another page (Lesson 2's red quadrants).
export function tutorialFreePops(stepId) { return drawOf(stepId)?.free || []; }
export function tutorialStepOpened(state, stepId = TUTORIAL_STEPS[state.step]?.id) {
  if (stepId === 'pack') return !!state.tickets;
  if (stepId === 'coin') return !!state.coinWon;
  if (stepId === 'l4-coin') return !!state.coinLost;
  if (stepId === 'l4-battle') return !!state.battleOpened;
  if (stepId === 'l4-pack') return !!state.passPackOpened;
  if (stepId === 'l4-bets') return !!state.betsSet;
  if (stepId === 'l2-dgn-ticket') return !!state.dgnOpened;
  if (BOX_PAGES.includes(stepId)) return state.boxesOpened >= tutorialBoxNumber(stepId);
  const quadrants = tutorialPopQuadrants(stepId);
  return quadrants.length > 0 && quadrants.every(quadrant => state.popped.includes(quadrant));
}

export function tutorialScoreBreakdown(state) {
  // The first ETH purchase counts ONE minted level, even with two tickets.
  // Completing its purchase quest starts a one-level mint streak; Lesson 2's
  // boxes buy on the same level, so it stays one. Match
  // DegenerusGameLens.activityScoreBreakdown: participation uses the contract
  // level (2 while buying Level 3 tickets, then 3 in the jackpot phase), and
  // quest streak credit is floor(streak / 2).
  const mintedLevels = state.mintStreakLevels;
  const contractLevel = state.phase === 'jackpot' ? TUTORIAL_LEVEL : TUTORIAL_LEVEL - 1;
  // An active pass lifts both level bonuses to its minimums and adds its own points.
  const pass = state.whalePass ? { kind: 'whale', points: PASS_BONUS_POINTS.whale } : null;
  const mintLevelStreakPoints = Math.max(mintedLevels, pass ? PASS_STREAK_POINTS : 0);
  const mintCountPoints = Math.max(Math.min(25, Math.floor(mintedLevels * 25 / contractLevel)), pass ? PASS_COUNT_POINTS : 0);
  const questStreakCreditedPoints = Math.floor(state.questStreak / 2);
  return {
    totalBps: mintLevelStreakPoints + mintCountPoints + questStreakCreditedPoints + (pass?.points || 0),
    mintLevelStreakPoints, mintCountPoints,
    questStreakPoints: state.questStreak, questStreakCreditedPoints,
    affiliatePoints: 0, passBonus: pass, cursePoints: 0,
  };
}

const ethRound = value => Math.round(value * 1e9) / 1e9;
// What each box adds once it is open.
const BOX_REWARDS = {
  'l2-box-tickets': state => { state.futureTickets = LESSON_2_TICKETS; },
  'l2-box-dgnrs': state => { state.dgnrs = LESSON_2_DGNRS; },
  'l2-box-flip': state => { state.coinBet += LESSON_2_BOX_FLIP; },
  'l2-box-pass': state => { state.crapsPasses = LESSON_2_CRAPS_PASSES; },
  'l2-box-spin': state => { state.claimableEth = ethRound(state.claimableEth + LESSON_2_SPIN_ETH); },
};

export function applyTutorialEvent(previous, event, payload = {}) {
  const furthestStep = Math.max(previous.step, previous.furthestStep || 0);
  // Back opens the previous page as if arriving for the first time: its action
  // (buy, open, spin, pop, flip) plays again and later progress is forgotten.
  // Balances come from the page checkpoint, so nothing is ever paid twice.
  if (event === 'previous' && previous.step > 0) {
    const target = previous.step - 1;
    const forget = new Set(TUTORIAL_STEPS.slice(target).filter(step => step.lesson === TUTORIAL_STEPS[target].lesson)
      .flatMap(step => [...tutorialPopQuadrants(step.id), ...(step.id in (drawOf(step.id)?.pages || {}) ? tutorialFreePops(step.id) : [])]));
    const keep = list => (list || []).filter(quadrant => !forget.has(quadrant));
    return hydrateTutorialState({ ...previous, step: target, furthestStep: target, packOpened: false, boxesOpened: 0,
      battleOpened: false, coinLost: false, dgnOpened: false, passPackOpened: false, betsSet: false, crapsBets: [],
      popped: keep(previous.popped), poppedSeen: keep(previous.poppedSeen) });
  }
  if (event === 'next-page' && previous.step < furthestStep) {
    return hydrateTutorialState({ ...previous, step: previous.step + 1, furthestStep });
  }
  // Completed pages are restored from their checkpoints, never played twice.
  if (previous.step < furthestStep && event !== 'toggle-sound') return previous;
  const state = { ...previous, pending: previous.pending.map(item => ({ ...item })), popped: [...previous.popped], poppedSeen: [...previous.poppedSeen] };
  const step = TUTORIAL_STEPS[state.step]?.id;
  const advance = () => {
    state.step = Math.min(state.step + 1, TUTORIAL_STEPS.length - 1);
    state.furthestStep = Math.max(furthestStep, state.step);
  };
  // The draw's pages are visited in any order, so the furthest page is the current one.
  const goTo = index => { state.step = index; state.furthestStep = index; };
  const draw = drawOf(step);
  const popOwner = quadrant => draw && Object.keys(draw.pages).find(id => draw.pages[id].includes(quadrant));
  // Next in the draw goes to the first page, top-left first, that still has a bubble.
  const nextDrawStep = () => stepIndex(Object.keys(draw.pages).find(id => !tutorialStepOpened(state, id)) || draw.after);
  if (event === 'toggle-sound') state.sound = !state.sound;
  else if (event === 'start' && step === 'welcome') advance();
  else if (event === 'buy' && step === 'buy-ticket') {
    state.eth = Math.round((state.eth - TUTORIAL_TICKET_PRICE_ETH) * 1e6) / 1e6;
    state.pending = [{ id: 'tutorial-pack', kind: 'pack', count: 1, status: 'ready' }];
    advance();
  } else if (event === 'open-pack' && step === 'pack') {
    state.pending = [];
    state.tickets = 1;
    state.packOpened = true;
  } else if (event === 'collect-pack' && step === 'pack') {
    state.pending = [];
    state.tickets = 1;
    state.packOpened = true;
    advance();
  } else if (event === 'continue-symbols' && step === 'badge-symbols') advance();
  else if (event === 'continue-colors' && step === 'badge-colors') {
    // The purchase completed the daily MINT_ETH quest; the lesson shows it on return.
    state.questPrimaryComplete = true;
    state.questStreak = 1;
    state.mintStreakLevels = 1;
    state.coinBet = TUTORIAL_TICKET_FLIP + TUTORIAL_QUEST_FLIP;
    advance();
  } else if (event === 'continue-quest' && step === 'quest') advance();
  else if (event === 'continue-bubbles' && step === 'bubbles') goTo(nextDrawStep());
  else if (event === 'spin-complete' && (step === 'spin' || step === 'l4-spin')) {
    state.mainSpinComplete = true; advance();
  } else if (event === 'pop' && draw && !state.popped.includes(payload.quadrant)
    && (popOwner(payload.quadrant) || draw.free.includes(payload.quadrant))) {
    // Any bubble can be popped from any page of the draw; the lesson turns to its page.
    state.popped.push(payload.quadrant);
    if (!state.poppedSeen.includes(payload.quadrant)) state.poppedSeen = [...state.poppedSeen, payload.quadrant].sort();
    if (draw.entry === 'bubbles' && payload.quadrant === SILVER_QUADRANT) state.claimableEth = TUTORIAL_DRAW_WIN_ETH;
    if (draw.entry === 'l4-spin' && payload.quadrant === LESSON_4_WIN_QUADRANT) state.claimableEth = ethRound(state.claimableEth + LESSON_4_DRAW_WIN_ETH);
    const owner = popOwner(payload.quadrant);
    if (owner) goTo(stepIndex(owner));
  } else if (event === 'continue-pop' && draw && tutorialStepOpened(state, step)) goTo(nextDrawStep());
  else if (event === 'coin-won' && step === 'coin') state.coinWon = true;
  else if (event === 'coin-complete' && step === 'coin' && state.coinWon) {
    state.flip = state.coinBet * TUTORIAL_COINFLIP_PERCENT / 100; advance();
  } else if (event === 'next-lesson' && (step === 'complete' || step === 'l2-complete' || step === 'l3-complete')) advance();
  // ---- Lesson 2 ----
  else if (event === 'start' && step === 'l2-welcome') {
    // A new day: yesterday's bet has paid, the quests reset and the board waits for a new draw.
    Object.assign(state, { questPrimaryComplete: false, questSecondaryComplete: false, coinBet: 0,
      mainSpinComplete: false, popped: [], poppedSeen: [], coinWon: false });
    advance();
  } else if (event === 'buy-boxes' && step === 'l2-buy') {
    // Paid from winnings; one purchase completes both quests and earns the recycling bonus.
    state.claimableEth = ethRound(state.claimableEth - LESSON_2_BOXES_ETH);
    state.boxesBought = true;
    state.questPrimaryComplete = true;
    state.questSecondaryComplete = true;
    state.questStreak += 2;
    state.coinBet += LESSON_2_QUEST_FLIP + LESSON_2_RECYCLE_FLIP;
    advance();
  } else if (event === 'continue-quests-done' && step === 'l2-quests-done') advance();
  else if (event === 'buy-dgn' && step === 'l2-dgn-buy') {
    state.flip -= LESSON_2_DGN_STAKE_FLIP;
    advance();
  } else if (event === 'dgn-opened' && step === 'l2-dgn-ticket' && !state.dgnOpened) {
    state.dgnOpened = true;
  } else if (event === 'continue-dgn' && step === 'l2-dgn-ticket' && state.dgnOpened) advance();
  else if (event === 'box-opened' && BOX_PAGES.includes(step) && !tutorialStepOpened(state, step)) {
    state.boxesOpened = tutorialBoxNumber(step);
    BOX_REWARDS[step](state);
  } else if (event === 'continue-box' && BOX_PAGES.includes(step) && tutorialStepOpened(state, step)) advance();
  // ---- Lesson 3: the whale pass and the rating it buys ----
  else if (event === 'start' && step === 'l3-welcome') advance();
  else if (event === 'buy-pass' && step === 'l3-buy') {
    // Winnings pay first and the wallet covers the rest.
    const winnings = Math.min(state.claimableEth, LESSON_2_WHALE_BOON_PRICE_ETH);
    state.claimableEth = ethRound(state.claimableEth - winnings);
    state.eth = ethRound(state.eth - (LESSON_2_WHALE_BOON_PRICE_ETH - winnings));
    state.whalePass = true;
    state.crapsPasses += LESSON_3_CRAPS_PASSES;
    advance();
  } else if (event === 'continue-pass' && step === 'l3-pass') advance();
  else if (event === 'continue-rating' && ['l3-rating', 'l3-rating-how', 'l3-rating-affects', 'l3-rating-fair'].includes(step)) advance();
  // ---- Lesson 4: the same day's draw, battle and coinflip ----
  else if (event === 'start' && step === 'l4-welcome') advance();
  else if (event === 'pass-pack-opened' && step === 'l4-pack' && !state.passPackOpened) {
    state.passPackOpened = true;
    state.tickets += LESSON_3_PASS_TICKET_TRAITS.length / 4;
  } else if (event === 'continue-pass-pack' && step === 'l4-pack' && state.passPackOpened) advance();
  else if (event === 'open-level' && step === 'l4-tickets') advance();
  else if (event === 'continue-level' && step === 'l4-level') advance();
  else if (event === 'battle-opened' && step === 'l4-battle' && !state.battleOpened) {
    // Craps pays in coinflip credit, which lands on tomorrow's flip.
    state.battleOpened = true;
    state.tomorrowBet = LESSON_4_BATTLE_FLIP;
  } else if (event === 'continue-battle' && step === 'l4-battle' && state.battleOpened) advance();
  else if (event === 'coin-lost' && step === 'l4-coin') state.coinLost = true;
  else if (event === 'coin-complete' && step === 'l4-coin' && state.coinLost) advance();
  else if (event === 'continue-target' && step === 'l4-target') advance();
  else if (event === 'continue-jackpots' && step === 'l4-jackpots') advance();
  else if (event === 'set-bets' && step === 'l4-bets') { state.betsSet = true; state.crapsBets = cleanCrapsBets(payload.bets); }
  else if (event === 'continue-bets' && step === 'l4-bets' && state.betsSet) advance();
  state.degenScore = tutorialScoreBreakdown(state).totalBps;
  return state;
}

// The event that finishes each page, and what a page needs done first.
const PAGE_EVENTS = { welcome: 'start', 'buy-ticket': 'buy', pack: 'collect-pack',
  'badge-symbols': 'continue-symbols', 'badge-colors': 'continue-colors',
  quest: 'continue-quest', spin: 'spin-complete', coin: 'coin-complete', complete: 'next-lesson',
  'l2-welcome': 'start', 'l2-buy': 'buy-boxes',
  'l2-quests-done': 'continue-quests-done', 'l2-dgn-buy': 'buy-dgn', 'l2-dgn-ticket': 'continue-dgn', 'l2-complete': 'next-lesson',
  'l3-welcome': 'start', 'l3-buy': 'buy-pass', 'l3-pass': 'continue-pass', 'l3-rating': 'continue-rating',
  'l3-rating-how': 'continue-rating', 'l3-rating-affects': 'continue-rating', 'l3-rating-fair': 'continue-rating', 'l3-complete': 'next-lesson', 'l4-welcome': 'start',
  'l4-pack': 'continue-pass-pack', 'l4-tickets': 'open-level', 'l4-level': 'continue-level',
  'l4-battle': 'continue-battle', 'l4-coin': 'coin-complete', 'l4-target': 'continue-target', 'l4-jackpots': 'continue-jackpots', 'l4-bets': 'continue-bets',
  ...Object.fromEntries(BOX_PAGES.map(id => [id, 'continue-box'])) };
const PAGE_PREPARE = { coin: 'coin-won', 'l4-coin': 'coin-lost', 'l4-battle': 'battle-opened', 'l4-pack': 'pass-pack-opened', 'l4-bets': 'set-bets', 'l2-dgn-ticket': 'dgn-opened',
  ...Object.fromEntries(BOX_PAGES.map(id => [id, 'box-opened'])) };

export function hydrateTutorialState(value) {
  if (!value || value.version !== TUTORIAL_STATE_VERSION) return createInitialTutorialState();
  // Each page has a deterministic checkpoint. Navigation restores its data
  // while remembering how far the player got; balances are never trusted.
  const clampStep = step => Number.isInteger(step) ? Math.max(0, Math.min(step, TUTORIAL_STEPS.length - 1)) : 0;
  const target = clampStep(value.step);
  let state = createInitialTutorialState();
  const pop = state => tutorialPopQuadrants(TUTORIAL_STEPS[state.step].id)
    .reduce((next, quadrant) => applyTutorialEvent(next, 'pop', { quadrant }), state);
  const savedPops = [value.popped, value.poppedSeen].flatMap(list => Array.isArray(list) ? list : []);
  while (state.step < target) {
    const id = TUTORIAL_STEPS[state.step].id;
    const draw = DRAWS.find(candidate => candidate.entry === id);
    if (draw) {
      // The draw's pages are not visited in order: replay the saved pops (each turns
      // to its own page), then land on the target page, or pop the rest and move on.
      state = applyTutorialEvent(state, draw.entryEvent);
      const after = stepIndex(draw.after);
      for (const quadrant of savedPops) state = applyTutorialEvent(state, 'pop', { quadrant });
      if (target >= after) {
        for (const quadrants of Object.values(draw.pages)) for (const quadrant of quadrants) {
          state = applyTutorialEvent(state, 'pop', { quadrant });
        }
        state = { ...state, step: after, furthestStep: after };
      } else state = { ...state, step: target, furthestStep: target };
      continue;
    }
    const ready = PAGE_PREPARE[id] ? applyTutorialEvent(state, PAGE_PREPARE[id]) : PAGE_EVENTS[id] ? state : pop(state);
    state = applyTutorialEvent(ready, PAGE_EVENTS[id] || 'continue-pop');
  }
  // An opened pack, box or popped bubble stays open when the player returns to it.
  const id = TUTORIAL_STEPS[state.step].id;
  if (value.packOpened === true && id === 'pack') state = applyTutorialEvent(state, 'open-pack');
  if (BOX_PAGES.includes(id) && Number(value.boxesOpened) >= tutorialBoxNumber(id)) state = applyTutorialEvent(state, 'box-opened');
  if (id === 'l4-pack' && value.passPackOpened === true) state = applyTutorialEvent(state, 'pass-pack-opened');
  if (id === 'l4-bets' && value.betsSet === true) state = applyTutorialEvent(state, 'set-bets', { bets: value.crapsBets });
  if (id === 'l4-battle' && value.battleOpened === true) state = applyTutorialEvent(state, 'battle-opened');
  if (id === 'l2-dgn-ticket' && value.dgnOpened === true) state = applyTutorialEvent(state, 'dgn-opened');
  if (id === 'l4-coin' && value.coinLost === true) state = applyTutorialEvent(state, 'coin-lost');
  // Pops are remembered across Back, like the opened pack.
  const saved = [value.popped, value.poppedSeen].flatMap(list => Array.isArray(list) ? list : []);
  const draw = drawOf(id);
  for (const quadrant of [...tutorialPopQuadrants(id), ...(draw && id in draw.pages ? draw.free : [])]) {
    if (saved.includes(quadrant) && !state.popped.includes(quadrant)) state = applyTutorialEvent(state, 'pop', { quadrant });
  }
  state.poppedSeen = [...new Set([...state.poppedSeen, ...saved.filter(quadrant => [0, 1, 2, 3, CENTER_POP].includes(quadrant))])].sort();
  state.packOpened = value.packOpened === true || state.packOpened;
  state.furthestStep = Math.max(target, clampStep(value.furthestStep));
  state.sound = value.sound !== false;
  return state;
}

// The lesson's draw: day one of the Level 3 purchase phase. Purchase-day ETH
// (JackpotModule._startDailyEth, _ethNonSolo) gives 20% to each of three quadrants
// with winner targets 32/16/4, paid in whole 0.1 ETH prizes (fewer winners when the
// share cannot fund one each), and the rest plus rounding to the one solo winner.
// 26 ETH is the smallest budget where every quadrant differs in winners, prize and
// total: 32 x 0.1, 16 x 0.3, 4 x 1.3 and a 12.8 ETH solo. Sepolia display scales ETH by 1e6.
export function tutorialDrawFixture() {
  const rows = (traitId, count, amount, mine = 0) => Array.from({ length: count }, (_, index) => ({
    winner: index < mine ? TUTORIAL_PLAYER : '0x' + (0x100 + traitId * 16 + index).toString(16).padStart(40, '0'),
    traitId, amount, ticketIndex: 0, awardType: 'eth', level: TUTORIAL_LEVEL, sourceLevel: TUTORIAL_LEVEL,
  }));
  return { day: TUTORIAL_PURCHASE_DAY, level: TUTORIAL_LEVEL - 1, purchaseLevel: TUTORIAL_LEVEL,
    phase: 'P', dayInPhase: 1, player: TUTORIAL_PLAYER, entryCount: 4, bonusTraitDraw: false,
    mainTraits: [...DRAW_TRAITS], bonusTraits: [...DRAW_TRAITS],
    playerTraits: [...ACTIVE_TICKET_TRAITS], futureTraits: [],
    roll1Wins: [
      ...rows(DRAW_TRAITS[0], 32, '100000000000'),
      ...rows(DRAW_TRAITS[1], 16, '300000000000'),
      ...rows(DRAW_TRAITS[2], 4, '1300000000000', 2),
      ...rows(DRAW_TRAITS[3], 1, '12800000000000'),
    ], roll2Wins: [] };
}

// Lesson 4's draw, day 2 of the purchase phase, under the same purchase-day rules with the
// day's 25.9 ETH budget (0.92% of the 2,815.22 ETH future pool): shares of 5.18 ETH pay
// 32 x 0.1, 16 x 0.3 and 4 x 1.2, and the solo takes the rest plus rounding, 13.1 ETH. The drawn
// gold is bottom left and takes the solo (_soloAdjustedEntropy), which turns the others' winner
// counts with it (ethWinnerTargets at offset 1): 16 top left, 4 top right and 32 bottom right.
export function tutorialLesson4DrawFixture() {
  const rows = (traitId, count, amount, mine = 0) => Array.from({ length: count }, (_, index) => ({
    winner: index < mine ? TUTORIAL_PLAYER : '0x' + (0x100 + traitId * 16 + index).toString(16).padStart(40, '0'),
    traitId, amount, ticketIndex: 0, awardType: 'eth', level: TUTORIAL_LEVEL, sourceLevel: TUTORIAL_LEVEL,
  }));
  const traits = LESSON_4_DRAW_TRAITS;
  return { day: TUTORIAL_LESSON_2_DAY, level: TUTORIAL_LEVEL - 1, purchaseLevel: TUTORIAL_LEVEL,
    phase: 'P', dayInPhase: 2, player: TUTORIAL_PLAYER, entryCount: 4 + LESSON_3_PASS_TICKET_TRAITS.length, bonusTraitDraw: false,
    mainTraits: [...traits], bonusTraits: [...traits],
    playerTraits: [...ACTIVE_TICKET_TRAITS, ...LESSON_3_PASS_TICKET_TRAITS], futureTraits: [],
    roll1Wins: [
      ...rows(traits[0], 16, '300000000000', 1),
      ...rows(traits[1], 4, '1200000000000'),
      ...rows(traits[2], 1, '13100000000000'),
      ...rows(traits[3], 32, '100000000000'),
    ], roll2Wins: [] };
}

// db/test-jackpot-*.mjs drive replay-panel with this jackpot-phase fixture.
export function tutorialJackpotFixture() {
  const win = (winner, traitId, amount, ticketIndex = 0) => ({
    winner, traitId, amount, ticketIndex, awardType: 'eth', level: TUTORIAL_LEVEL, sourceLevel: TUTORIAL_LEVEL,
  });
  // Sepolia display scales ETH by 1e6. The two winning rows display as 0.10 and
  // 0.045 ETH, and deliberately identify the same ticketIndex (0) and trait.
  return { day: TUTORIAL_HISTORICAL_DAY, level: TUTORIAL_LEVEL, purchaseLevel: TUTORIAL_LEVEL,
    dayInPhase: 5, player: TUTORIAL_PLAYER, entryCount: 8,
    mainTraits: [...MAIN_DRAW_TRAITS], bonusTraits: [1, 115, 186, 221],
    playerTraits: [...ACTIVE_TICKET_TRAITS, ...SECOND_ACTIVE_TICKET_TRAITS], futureTraits: [],
    roll1Wins: [
      win('0x0000000000000000000000000000000000000011', 22, '42000000000'),
      win('0x0000000000000000000000000000000000000012', 66, '31000000000'),
      win(TUTORIAL_PLAYER, 178, '100000000000'),
      win(TUTORIAL_PLAYER, 178, '45000000000'),
      win('0x0000000000000000000000000000000000000013', 178, '45000000000'),
      win('0x0000000000000000000000000000000000000014', 205, '18000000000'),
    ], roll2Wins: [] };
}
