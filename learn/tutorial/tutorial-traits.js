import { DGN_COLORS, DGN_QUADRANTS, DGN_SYMBOLS, DGN_CARD_IDX, dgnBadgePath, dgnDisplaySymbol, dgnTraitIdToQSC } from '../../app/app/dgn-traits.js';
import { ACTIVE_TICKET_TRAITS } from './tutorial-state.js?v=87';

// Regular ticket color widths from DegenerusTraitUtils.weightedColorBucket.
export const COLOR_WEIGHTS = Object.freeze([64, 64, 64, 32, 16, 8, 6, 2]);
// Ring fills of the badge art (/badges-circular/*_<color>.svg), in DGN_COLORS order.
// Gold has no flat fill: its ring is metal, drawn by db/build-gold-badges.mjs.
const RING_FILLS = Object.freeze(['#f409cd', '#7c2bff', '#30d100', '#ed0e11', '#1317f7', '#f7931a', '#5e5e5e']);
// The badge rings without a symbol: the colors page compares colors alone.
const plainBadge = col => '<svg class="tut-odds__plain" viewBox="-51 -51 102 102" aria-hidden="true">'
  + (RING_FILLS[col] ? '<circle r="35.2" fill="' + RING_FILLS[col] + '"/><circle r="27.5" fill="#111"/><circle r="19.8" fill="#fff"/>'
    : '<image href="/app/assets/badge-ring-gold-v1.svg" x="-51" y="-51" width="102" height="102"/>') + '</svg>';
const CATEGORIES = ['Crypto', 'Zodiac', 'Cards', 'Dice'];
const label = value => ({ wwxrp: 'WWXRP', sui: 'SUI', cashsack: 'Cashsack' })[value]
  || value.charAt(0).toUpperCase() + value.slice(1);

export function badgeDetail(badgeId) {
  const { q, sym, col } = dgnTraitIdToQSC(badgeId);
  return { q, sym, col, color: DGN_COLORS[col], category: CATEGORIES[q],
    name: label(DGN_COLORS[col]) + ' ' + label(dgnDisplaySymbol(q, sym, col)),
    image: dgnBadgePath(q, sym, col), frequency: COLOR_WEIGHTS[col] / 256 * 100 };
}

export function badgePossibilities(badgeId) {
  const { q, sym, col } = badgeDetail(badgeId);
  return {
    symbols: Array.from({ length: 8 }, (_, symbol) => {
      const id = (q << 6) | (col << 3) | symbol;
      // Symbols are shown in the eight-color wild ring: the color is a separate roll.
      return { badgeId: id, name: label(dgnDisplaySymbol(q, symbol, col)), image: dgnBadgePath(q, symbol, null),
        frequency: 12.5, selected: symbol === sym };
    }),
    colors: DGN_COLORS.map((color, index) => {
      const id = (q << 6) | (index << 3) | sym;
      return { badgeId: id, name: label(color), image: dgnBadgePath(q, sym, index),
        frequency: COLOR_WEIGHTS[index] / 256 * 100, selected: index === col };
    }),
  };
}

// Ticket odds of each color, from DegenerusTraitUtils.weightedColorBucket.
// The daily draw rolls each quadrant's color from uniform bits
// (JackpotBucketLib.getRandomTraits), so every color is 1 in 8 there.
// Silver is 6 in 256, shown rounded as 1 in 43.
export const TICKET_ODDS = Object.freeze(['1 in 4', '1 in 4', '1 in 4', '1 in 8', '1 in 16', '1 in 32', '1 in 43', '1 in 128']);
export const WIN_ODDS = '1 in 8';
// What one entry of each color is worth against the average entry: every color
// wins 1 in 8 days, and its prizes split over entries in proportion to how often
// tickets carry it, so value = (1/8) / (weight/256) = 32 / weight.
// Pink/purple/green 0.5x, red 1x, blue 2x, orange 4x, silver 5.3x, gold 16x.
// Below average reads red, average yellow, better ones deepening greens, gold the best.
const VALUE_TONES = Object.freeze(['low', 'low', 'low', 'even', 'good', 'better', 'best', 'gold']);
export const COLOR_VALUES = Object.freeze(COLOR_WEIGHTS.map((weight, col) => {
  const value = 32 / weight;
  // Gold reads 16x+: drawn golds also arm the Golden Ticket ladder.
  return (Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/^0/, '')) + 'x' + (col === 7 ? '+' : '');
}));
const QUADRANT_NAMES = ['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM-LEFT', 'BOTTOM-RIGHT'];

function ticketPack(level) {
  // Same markup and classes as the reveal overlay's reward pack art.
  return '<div class="rvl-pack rvl-reward-pack tut-pack__art" data-pack-level-tone="unknown">'
    + '<div class="rvl-pack-brand"><img class="rvl-pack-logo" src="/whitepaper/flame-logo.svg" alt="">'
    + '<span class="rvl-pack-wordmark">DEGENERUS</span><span class="rvl-pack-edition">TICKET PACK</span></div>'
    + '<span class="rvl-pack-level">LEVEL ' + level + '</span><span class="rvl-pack-count">1 TICKET</span></div>';
}

export function renderBadgeLesson(root, page, selected, buildPaperTicket, { opened = false } = {}) {
  const key = page + ':' + selected + ':' + opened;
  if (root.dataset.renderedKey === key) return;
  root.dataset.renderedKey = key;
  root.dataset.page = page;
  root.scrollTop = 0;

  if (page === 'pack') {
    root.innerHTML = '<header class="tut-badges__heading"><span>YOUR TICKET · LEVEL 3</span></header>'
      + '<div class="tut-pack"><div class="tut-pack__left" data-ticket="0">' + (opened ? ''
        : '<button type="button" class="tut-pack__open" data-tut-open-pack aria-label="Open your ticket pack">' + ticketPack(3) + '</button>')
      + '</div><div class="tut-pack__right">' + (opened
        ? '<ol class="tut-pack__entries">' + ACTIVE_TICKET_TRAITS.map((badgeId, index) => {
          const badge = badgeDetail(badgeId);
          return '<li class="tut-pack__entry"><img src="' + badge.image + '" alt="">'
            + '<span><strong>ENTRY ' + (index + 1) + '</strong><em>' + badge.name + '</em><small>'
            + QUADRANT_NAMES[badge.q] + ' · ' + badge.category.toUpperCase() + '</small></span></li>';
        }).join('') + '</ol>'
        : '<div class="tut-pack__empty" aria-hidden="true"></div>') + '</div></div>';
    if (opened) root.querySelector('[data-ticket="0"]').appendChild(buildPaperTicket(ACTIVE_TICKET_TRAITS, false));
    return;
  }

  const badge = badgeDetail(selected);
  const colors = page === 'badge-colors';
  const choices = badgePossibilities(selected)[colors ? 'colors' : 'symbols'];
  const eyebrow = QUADRANT_NAMES[badge.q] + ' QUADRANT · ' + badge.category.toUpperCase();
  const yours = '<figure class="tut-badges__yours"><span>YOUR TICKET</span><img src="' + badge.image + '" alt="' + badge.name + ' badge">'
    + '<figcaption>' + badge.name + '</figcaption></figure>';
  const drawOdds = choice => colors ? TICKET_ODDS[dgnTraitIdToQSC(choice.badgeId).col] : WIN_ODDS;
  root.innerHTML = '<header class="tut-badges__heading"><span>' + eyebrow + '</span></header>'
    + '<div class="tut-badges__layout">' + yours
    + '<div class="tut-odds ' + (colors ? 'tut-badges__colors' : 'tut-badges__symbols') + '" role="table" aria-label="' + (colors ? 'Colors' : 'Symbols') + '">'
    + '<div class="tut-odds__row tut-odds__head" role="row"><span role="columnheader">' + (colors ? 'COLOR' : 'SYMBOL')
    + '</span><span role="columnheader">BUY CHANCE</span><span role="columnheader">WIN CHANCE</span>'
    + (colors ? '<span role="columnheader">VALUE</span>' : '') + '</div>'
    + choices.map(choice => '<div class="tut-odds__row tut-badges__choice' + (choice.selected ? ' is-selected' : '') + '" role="row"'
      + ' data-chance="' + choice.frequency + '" data-badge-id="' + choice.badgeId + '">'
      + '<span class="tut-odds__badge" role="cell">' + (colors ? plainBadge(dgnTraitIdToQSC(choice.badgeId).col) : '<img src="' + choice.image + '" alt="">')
      + '<strong>' + choice.name + '</strong></span>'
      + '<span class="tut-odds__draw" role="cell">' + drawOdds(choice) + '</span>'
      + '<span class="tut-odds__win" role="cell">' + WIN_ODDS + '</span>'
      + (colors ? '<span class="tut-odds__value" role="cell" data-tone="' + VALUE_TONES[dgnTraitIdToQSC(choice.badgeId).col] + '">'
        + COLOR_VALUES[dgnTraitIdToQSC(choice.badgeId).col] + '</span>' : '') + '</div>').join('')
    + '</div></div>';
}
