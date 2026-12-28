// Click-to-play facade and same-origin auto-resize for the embedded daily jackpot simulator.
const frame = document.getElementById('theory-game-frame');
const facade = document.getElementById('theory-game-facade');
const loadBtn = document.getElementById('theory-load-demo-btn');

function mountDemoFrame() {
  if (!frame) return;
  const src = frame.dataset.src;
  if (src && !frame.getAttribute('src')) {
    frame.setAttribute('src', src);
  }
  frame.hidden = false;
  if (facade) facade.hidden = true;
}

if (loadBtn) {
  loadBtn.addEventListener('click', mountDemoFrame);
}

window.addEventListener('message', event => {
  if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin
    || event.data?.type !== 'theory-widget-height') return;
  const height = Number(event.data.height);
  if (Number.isFinite(height)) frame.height = String(Math.ceil(Math.max(360, Math.min(2400, height))));
});
