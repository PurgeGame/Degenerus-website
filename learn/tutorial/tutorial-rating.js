import {
  LESSON_2_WHALE_PRICE_ETH, LESSON_2_WHALE_BOON_PRICE_ETH, LESSON_2_WHALE_DISCOUNT, LESSON_2_SCORE,
  LESSON_3_PASS_TICKETS, LESSON_3_PASS_BOX_ETH, LESSON_3_SCORE, LESSON_3_RATING_EFFECTS, LESSON_3_NO_EFFECT,
  PASS_STREAK_POINTS, PASS_COUNT_POINTS, PASS_BONUS_POINTS, tutorialScoreBreakdown,
} from './tutorial-state.js?v=85';

// Lesson 3's closeup pages, in the same panel as the ticket and badge pages: what the whale pass
// came with, what the Degen Rating is made of, and what it changes.
const heading = (title, note = '') => '<header class="tut-page__heading"><h2>' + title + '</h2>' + (note && '<p>' + note + '</p>') + '</header>';
const PASS_ROWS = [
  ['Tickets', LESSON_3_PASS_TICKETS + ' tickets', '5 per level through Level 9, then 1 every other level through Level 102'],
  ['Bonus Luckbox', LESSON_3_PASS_BOX_ETH + ' ETH', '10% of what you paid'],
  ['afKing subscription token', 'Free', 'One with your first pass, while the 5,000 free ones last'],
  ['DGNRS', '1% of the pool', 'From the DGNRS set aside for whale passes'],
  ['Craps Battles', '1 day pass', 'Automatic entries for one day'],
  ['Degen Rating', (PASS_STREAK_POINTS + PASS_COUNT_POINTS + PASS_BONUS_POINTS.whale) + '% minimum', 'For as long as the pass lasts'],
];
function passPage() {
  return heading('Your whale pass') + '<div class="tut-pass"><figure class="tut-pass__card">'
    + '<img src="/app/assets/whale-pass-mark.svg" alt=""><figcaption><strong>Whale pass</strong><span>Levels 3 to 102</span></figcaption>'
    + '<p><s>' + LESSON_2_WHALE_PRICE_ETH + ' ETH</s><b>' + LESSON_2_WHALE_BOON_PRICE_ETH + ' ETH</b><small>' + LESSON_2_WHALE_DISCOUNT + '% off with your boon</small></p></figure>'
    + '<dl class="tut-pass__rows">' + PASS_ROWS.map(([name, value, note]) => '<div><dt>' + name + '<small>' + note + '</small></dt><dd>' + value + '</dd></div>').join('') + '</dl></div>';
}

// The player's own rating before and after the pass: one bar each, built from the parts, and the
// parts listed under them in the same colors and order.
const PARTS = [
  ['pass', 'Pass', '10% lazy, 40% whale, 80% deity', score => score.passBonus?.points || 0],
  ['row', 'Levels in a row with a ticket', '1% per level, up to 50%', score => score.mintLevelStreakPoints],
  ['share', 'Share of all levels you’ve played', 'Up to 25%', score => score.mintCountPoints],
  ['quests', 'Quest streak', '1% for every 2 points of streak, no limit', score => score.questStreakCreditedPoints],
  ['referrals', 'Referrals', 'Up to 50%', score => score.affiliatePoints],
];
function howPage(state) {
  const now = tutorialScoreBreakdown(state), before = tutorialScoreBreakdown({ ...state, whalePass: false });
  const parts = PARTS.map(([key, name, note, points]) => ({ key, name, note, was: points(before), is: points(now) }));
  const raised = parts.filter(part => part.is > part.was).length;
  const bar = (label, which, total) => '<div class="tut-build__bar' + (which === 'is' ? ' is-now' : '') + '"><span>' + label + '</span>'
    + '<div role="img" aria-label="' + label + ': ' + parts.filter(part => part[which]).map(part => part.name + ' ' + part[which] + '%').join(', ') + '">'
    + parts.filter(part => part[which]).map(part => '<i data-part="' + part.key + '" style="width:' + (part[which] / LESSON_3_SCORE * 100).toFixed(2) + '%" title="' + part.name + ': ' + part[which] + '%">'
      + (part[which] >= 20 ? part[which] + '%' : '') + '</i>').join('') + '</div><strong>' + total + '%</strong></div>';
  return heading('What your Degen Rating is made of', 'Five parts add up to your rating. Your whale pass raised ' + ['none', 'one', 'two', 'three', 'four', 'all five'][raised] + ' of them.')
    + '<div class="tut-build">' + bar('Before', 'was', LESSON_2_SCORE) + bar('Now', 'is', LESSON_3_SCORE)
    + '<ul>' + parts.map(part => '<li' + (part.is ? '' : ' class="is-empty"') + '><i data-part="' + part.key + '"></i><span>' + part.name + '<small>' + part.note + '</small></span>'
      + (part.is > part.was ? '<em>was ' + part.was + '%</em>' : '') + '<b>' + (part.is ? '+' : '') + part.is + '%</b></li>').join('') + '</ul></div>';
}

// A name the lessons have not explained yet links to its Learn page, in a new tab.
const effectName = ({ name, link }) => link
  ? name.replace(link.text, () => '<a href="' + link.href + '" target="_blank" rel="noopener noreferrer" data-learn-link>' + link.text + '</a>') : name;
function affectsPage() {
  return heading('Where your rating gives you an edge', 'You at ' + LESSON_3_SCORE + '%, next to a rating of 0% and 300%.') + '<div class="tut-rating tut-rating--affects" role="table" aria-label="What the Degen Rating affects">'
    + '<div class="tut-rating__row tut-rating__head" role="row"><span role="columnheader">AT A RATING OF</span><span role="columnheader">0%</span><span role="columnheader">YOU: '
    + LESSON_3_SCORE + '%</span><span role="columnheader">300%</span></div>'
    + LESSON_3_RATING_EFFECTS.map(({ name, link, values, tones }) => '<div class="tut-rating__row" role="row"><span role="rowheader">' + effectName({ name, link }) + '</span>'
      + values.map((value, index) => '<span role="cell"' + (tones ? ' data-tone="' + tones[index] + '"' : '') + '>' + value + '</span>').join('') + '</div>').join('')
    + '</div>';
}
function fairPage() {
  return heading('The same for every player', 'Your Degen Rating has no effect on any of these.')
    + '<ul class="tut-fair">' + LESSON_3_NO_EFFECT.map(({ name, why, icon }) => '<li><img src="' + icon + '" alt=""><span>' + name + '<small>' + why + '</small></span></li>').join('') + '</ul>';
}

const PAGES = { 'l3-pass': passPage, 'l3-rating-how': howPage, 'l3-rating-affects': affectsPage, 'l3-rating-fair': fairPage };
export const PASS_PAGES = Object.freeze(Object.keys(PAGES));
export function renderPassPage(root, page, state) {
  const key = page + ':' + state.degenScore;
  if (root.dataset.renderedKey === key) return;
  root.dataset.renderedKey = key;
  root.dataset.page = page;
  root.scrollTop = 0;
  root.innerHTML = PAGES[page](state);
}
