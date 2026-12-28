// Lazy Chart.js loader + theme synchronization for /theory/ canvas figures.
const CHART_VENDOR_SRC = '/shared/vendor/chart-4.4.7.umd.js';
let chartVendorPromise = null;
let themeTouchedBeforeMount = false;
const renderedChartIds = new Set();

function ensureChartVendor() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (chartVendorPromise) return chartVendorPromise;
  chartVendorPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHART_VENDOR_SRC;
    script.async = true;
    script.onload = () => resolve(window.Chart);
    script.onerror = () => reject(new Error(`Failed to load ${CHART_VENDOR_SRC}`));
    document.head.appendChild(script);
  });
  return chartVendorPromise;
}

function updateChartTheme() {
  if (!window.Chart || !Chart.instances) return;
  const style = getComputedStyle(document.documentElement);
  const text = style.getPropertyValue('--text').trim();
  const muted = style.getPropertyValue('--muted').trim();
  const rule = style.getPropertyValue('--rule').trim();
  for (const chart of Object.values(Chart.instances)) {
    const plugins = chart.options.plugins || {};
    if (plugins.title) plugins.title.color = text;
    if (plugins.legend?.labels) plugins.legend.labels.color = muted;
    for (const scale of Object.values(chart.options.scales || {})) {
      if (scale.title) scale.title.color = muted;
      if (scale.ticks) scale.ticks.color = muted;
      if (scale.grid) scale.grid.color = rule;
      if (scale.border) scale.border.color = rule;
    }
    chart.update('none');
  }
}

function getQueuedCharts() {
  return Array.isArray(window.__theoryCharts) ? window.__theoryCharts : [];
}

function mountChartItem(item) {
  if (!item || renderedChartIds.has(item.id)) return Promise.resolve();
  renderedChartIds.add(item.id);
  return ensureChartVendor().then(() => {
    item.render();
    if (themeTouchedBeforeMount) updateChartTheme();
  });
}

function mountAllCharts() {
  const items = getQueuedCharts();
  if (!items.length) return Promise.resolve();
  return ensureChartVendor().then(() => {
    for (const item of items) {
      if (!renderedChartIds.has(item.id)) {
        renderedChartIds.add(item.id);
        item.render();
      }
    }
    if (themeTouchedBeforeMount) updateChartTheme();
  });
}

function mountChartsForHash(hash) {
  if (!hash || hash.length < 2) return;
  let target = null;
  try {
    target = document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    target = document.getElementById(hash.slice(1));
  }
  if (!target) return;
  const targetSection = target.closest('.theory-cv-sec') || target;
  for (const item of getQueuedCharts()) {
    if (renderedChartIds.has(item.id)) continue;
    const canvas = document.getElementById(item.id);
    if (!canvas) continue;
    const canvasSection = canvas.closest('.theory-cv-sec');
    if (target === canvas || target.contains(canvas) || (canvasSection && canvasSection === targetSection)) {
      void mountChartItem(item);
    }
  }
}

function initLazyCharts() {
  const items = getQueuedCharts();
  if (!items.length) return;

  if (typeof window.IntersectionObserver !== 'function') {
    void mountAllCharts();
    return;
  }

  const itemByCanvas = new Map();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const item = itemByCanvas.get(entry.target);
      if (item) void mountChartItem(item);
    }
  }, { rootMargin: '500px 0px' });

  for (const item of items) {
    const canvas = document.getElementById(item.id);
    if (!canvas) continue;
    itemByCanvas.set(canvas, item);
    observer.observe(canvas);
  }

  if (window.location.hash) {
    mountChartsForHash(window.location.hash);
  }
}

window.__loadAllTheoryCharts = mountAllCharts;

window.addEventListener('reader-theme-change', () => {
  themeTouchedBeforeMount = true;
  updateChartTheme();
});
window.addEventListener('hashchange', () => mountChartsForHash(window.location.hash));
window.addEventListener('beforeprint', () => {
  void mountAllCharts().then(updateChartTheme);
});
window.addEventListener('afterprint', updateChartTheme);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLazyCharts, { once: true });
} else {
  initLazyCharts();
}
