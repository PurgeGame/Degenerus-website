// Loads the jackpot demo on its own once the paper is on screen, so it never holds the text back.
const frame = document.getElementById('theory-game-frame');

function loadDemo() {
  if (frame && !frame.getAttribute('src')) frame.src = frame.dataset.src;
}
function whenIdle() {
  if (window.requestIdleCallback) requestIdleCallback(loadDemo, { timeout: 1500 });
  else setTimeout(loadDemo, 100);
}
if (document.readyState === 'complete') whenIdle();
else window.addEventListener('load', whenIdle, { once: true });

// Only this same-origin frame can resize its place in the paper. Its border adds 2px.
window.addEventListener('message', event => {
  if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin
    || event.data?.type !== 'theory-widget-height') return;
  const height = Number(event.data.height);
  if (Number.isFinite(height)) frame.style.height = Math.ceil(Math.max(360, Math.min(2400, height))) + 2 + 'px';
});
