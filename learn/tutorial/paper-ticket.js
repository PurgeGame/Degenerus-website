import {
  DGN_COLORS,
  applyDgnTicketAccent,
  dgnBadgePath,
  dgnTraitIdsToQuadrants,
  issuedTicketBadgePath,
} from '../../app/app/dgn-traits.js';

// Shared with the trait lesson and ticket peek so a revealed ticket keeps the
// same paper, quadrant scale, color accents, and center mark as reveal-overlay
// without pulling the 327 KB reveal-overlay + 106 KB GSAP graph onto cold boot.
export function buildPaperTicket(traitIds, foil = false, { issued = false } = {}) {
  const quads = dgnTraitIdsToQuadrants(traitIds);
  const hasGold = quads.some((trait) => trait?.col === 7);
  const wrap = document.createElement('div');
  wrap.className = `rvl-paper${foil ? ' rvl-paper--foil' : ''}${hasGold ? ' rvl-paper--gold' : ''}`;
  if (foil) {
    const shine = document.createElement('span');
    shine.className = 'rvl-paper-shine';
    wrap.appendChild(shine);
  }
  const card = document.createElement('div');
  card.className = `ticket-card tc-small${foil ? ' ticket-card--foil' : ''}`;
  applyDgnTicketAccent(card, traitIds);
  for (let q = 0; q < 4; q++) {
    const cell = document.createElement('div');
    cell.className = 'trait-quadrant';
    const t = quads[q];
    if (t) {
      if (foil) cell.setAttribute('data-trait-color', DGN_COLORS[t.col]);
      if (t.col === 7) cell.classList.add('trait-quadrant--gold');
      const img = document.createElement('img');
      img.src = issued ? issuedTicketBadgePath(q, t.sym, t.col) : dgnBadgePath(q, t.sym, t.col);
      img.alt = '';
      cell.appendChild(img);
    }
    card.appendChild(cell);
  }
  const center = document.createElement('div');
  center.className = 'ticket-card-center';
  const flame = document.createElement('img');
  flame.src = '/whitepaper/flame-center.svg';
  flame.alt = '';
  center.appendChild(flame);
  card.appendChild(center);
  wrap.appendChild(card);
  return wrap;
}
