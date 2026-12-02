// 立体热力图（Isometric 2.5D SVG）：平面/立体切换记忆、画家算法无穿模、极值压缩不顶破画布、
// 估算与区间外柱体走线框斜纹、SVG 禁用原生 HTML 气泡避免 isShown 报错、保留 53 周键盘与筛选契约。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createDom() {
  const doc = { activeElement: null };
  function element(tag = 'div', options = {}) {
    const cssProps = new Map();
    const classes = new Set((options.cls || '').split(/\s+/).filter(Boolean));
    const el = {
      tag,
      cls: options.cls || '',
      ownerDocument: doc,
      parentElement: null,
      children: [],
      attrs: { ...(options.attr || {}) },
      textContent: options.text || '',
      innerHTML: '',
      dataset: {},
      handlers: {},
      tabIndex: -1,
      scrollLeft: 0,
      scrollWidth: 900,
      scrollTop: 0,
      clientWidth: 920,
      isConnected: true,
      style: {
        visibility: '',
        gridColumn: '',
        setProperty: (k, v) => cssProps.set(k, String(v)),
        getPropertyValue: (k) => cssProps.get(k) || '',
      },
      classList: {
        add: (...names) => names.forEach((n) => n && classes.add(n)),
        remove: (...names) => names.forEach((n) => classes.delete(n)),
        toggle: (n, on) => {
          const next = on === undefined ? !classes.has(n) : Boolean(on);
          next ? classes.add(n) : classes.delete(n);
          return next;
        },
        contains: (n) => classes.has(n),
      },
      setAttribute(key, value) {
        const str = String(value);
        this.attrs[key] = str;
        if (key === 'class') {
          classes.clear();
          str.split(/\s+/).filter(Boolean).forEach((n) => classes.add(n));
          this.cls = str;
        }
        if (key === 'tabindex') this.tabIndex = Number(str);
        if (key.startsWith('data-')) {
          const prop = key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          this.dataset[prop] = str;
        }
      },
      removeAttribute(key) {
        delete this.attrs[key];
        if (key.startsWith('data-')) {
          const prop = key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          delete this.dataset[prop];
        }
      },
      getAttribute(key) {
        if (key === 'class') return [...classes].join(' ');
        if (key === 'tabindex') return this.attrs.tabindex ?? String(this.tabIndex);
        return this.attrs[key] ?? null;
      },
      setAttr(key, value) { this.setAttribute(key, value); },
      addClass(name) { classes.add(name); },
      toggleClass(name, on) { this.classList.toggle(name, on); },
      setText(value) { this.textContent = String(value); },
      appendChild(child) { child.parentElement = this; this.children.push(child); return child; },
      addEventListener(name, handler) { this.handlers[name] = handler; },
      focus() { doc.activeElement = this; },
      empty() { this.children = []; },
      contains(node) {
        for (let cur = node; cur; cur = cur.parentElement) if (cur === this) return true;
        return false;
      },
      matches(selector) {
        return selector.split(',').map((s) => s.trim()).some((s) => {
          if (s === '[role=button]') return this.getAttribute('role') === 'button';
          return this.tag.toLowerCase() === s.toLowerCase();
        });
      },
      closest(selector) {
        for (let cur = this; cur; cur = cur.parentElement) {
          if (selector === '[data-date]' && cur.dataset.date) return cur;
          if (selector === 'svg' && cur.tag === 'svg') return cur;
        }
        return null;
      },
      querySelectorAll(selector) {
        const nodes = [];
        const visit = (n) => {
          for (const child of n.children) {
            if (matchSimple(child, selector)) nodes.push(child);
            visit(child);
          }
        };
        visit(this);
        return nodes;
      },
      querySelector(selector) {
        return this.querySelectorAll(selector)[0] || null;
      },
    };
    if (options.attr) {
      for (const [k, v] of Object.entries(options.attr)) el.setAttribute(k, v);
    }
    el.createEl = (t, o = {}) => el.appendChild(element(t, o));
    el.createDiv = (o = {}) => el.createEl('div', o);
    el.createSpan = (o = {}) => el.createEl('span', o);
    return el;
  }

  function matchSimple(node, selector) {
    if (selector === '[data-date]') return Boolean(node.dataset.date);
    if (selector === '[data-date][tabindex="0"]') return Boolean(node.dataset.date) && node.getAttribute('tabindex') === '0';
    if (selector.startsWith('.')) return node.classList.contains(selector.slice(1));
    const dateMatch = selector.match(/^\[data-date="([^"]+)"\]$/);
    if (dateMatch) return node.dataset.date === dateMatch[1];
    const wdMatch = selector.match(/^\[data-week="(\d+)"\]\[data-day="(\d+)"\]$/);
    if (wdMatch) return node.dataset.week === wdMatch[1] && node.dataset.day === wdMatch[2];
    return node.tag === selector;
  }

  doc.defaultView = {
    Event: class { constructor(type) { this.type = type; } },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (fn) => setTimeout(fn, 0),
    cancelAnimationFrame: clearTimeout,
  };
  doc.createElement = (tag) => element(tag);
  doc.createElementNS = (_ns, tag) => element(tag);
  return { doc, element };
}

function all(root) {
  return [root, ...root.children.flatMap(all)];
}

function nativeTooltip(target) {
  for (let el = target; el; el = el.parentElement) {
    const value = el.style.getPropertyValue('--no-tooltip');
    if (value) { if (value.trim() === 'true') return; break; }
  }
  return target.isShown();
}

function loadPulse(doc) {
  const context = {
    module: { exports: {} },
    console,
    Date,
    Buffer,
    TextEncoder,
    TextDecoder,
    atob,
    crypto: globalThis.crypto,
    structuredClone,
    setTimeout,
    clearTimeout,
    document: doc,
    window: { setTimeout, clearTimeout, setInterval, clearInterval, localStorage: { getItem: () => 'zh' } },
    localStorage: { getItem: () => 'zh' },
    require: () => ({
      Plugin: class { constructor(app, manifest) { this.app = app; this.manifest = manifest; } },
      ItemView: class {
        constructor(leaf) {
          this.leaf = leaf;
          this.containerEl = doc.createElement('div');
          this.containerEl.createDiv();
          this.contentEl = this.containerEl.createDiv();
        }
      },
      Setting: class {},
      PluginSettingTab: class {},
      Notice: class {},
      TFile: class {},
      Modal: class {},
      setIcon() {},
      addIcon() {},
      moment: { locale: () => 'zh-cn' },
    }),
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8'), context);
  return context.module.exports;
}

test('heatmapViewMode and heatmapIsoStyle validate enums and migrate legacy iso-tint', () => {
  const { doc } = createDom();
  const Pulse = loadPulse(doc);
  const fresh = Pulse.validateAndRepairStore(null).store.settings;
  assert.equal(fresh.heatmapViewMode, 'flat');
  assert.equal(fresh.heatmapIsoStyle, 'tint');
  const kept = Pulse.validateAndRepairStore({ settings: { heatmapViewMode: 'iso', heatmapIsoStyle: 'wireframe' } }).store.settings;
  assert.equal(kept.heatmapViewMode, 'iso');
  assert.equal(kept.heatmapIsoStyle, 'wireframe');
  const migrated = Pulse.validateAndRepairStore({ settings: { heatmapViewMode: 'iso-tint' } }).store.settings;
  assert.equal(migrated.heatmapViewMode, 'iso');
  assert.equal(migrated.heatmapIsoStyle, 'tint');
  const repaired = Pulse.validateAndRepairStore({ settings: { heatmapViewMode: 'webgl', heatmapIsoStyle: 'neon' } });
  assert.equal(repaired.store.settings.heatmapViewMode, 'flat');
  assert.equal(repaired.store.settings.heatmapIsoStyle, 'tint');
  assert.ok(repaired.repairedCount > 0);
});

test('isometric projection satisfies Painter non-overlap invariant and clamps outlier heights inside viewBox', () => {
  const { doc } = createDom();
  const Pulse = loadPulse(doc);
  const { isoCellPrism, isoHeightScale, ISO_VIEWBOX } = Pulse.dashboardHelpers;
  assert.ok(isoCellPrism && isoHeightScale && ISO_VIEWBOX, 'isometric helpers exported');

  // When w2 > w1 and d1 > d2, (w1, d1) is painted earlier in column order; its screen X span must never overlap (w2, d2).
  for (let w1 = 0; w1 < 52; w1 += 7) {
    for (let d2 = 0; d2 < 6; d2++) {
      const a = isoCellPrism(w1, d2 + 1, 66);
      const b = isoCellPrism(w1 + 1, d2, 66);
      assert.ok(a.xMax < b.xMin, `column order safe at w=${w1}, d=${d2}: ${a.xMax} < ${b.xMin}`);
    }
  }

  // Single extreme outlier must not flatten normal active days or clip top/edges of viewBox.
  const scale = isoHeightScale([3, 4, 6, 8, 10, 12, 15, 18, 22, 50000]);
  const normalH = scale(6, 2);
  const peakH = scale(50000, 5);
  assert.ok(normalH >= 14, `normal day stays clearly raised: ${normalH}`);
  assert.ok(peakH <= 66, `outlier capped: ${peakH}`);

  for (const [w, d, h] of [[0, 0, peakH], [0, 6, peakH], [52, 0, peakH], [52, 6, 0]]) {
    const p = isoCellPrism(w, d, h);
    for (const [x, y] of p.points) {
      assert.ok(x >= 0 && x <= ISO_VIEWBOX.width, `x=${x} within [0, ${ISO_VIEWBOX.width}]`);
      assert.ok(y >= 0 && y <= ISO_VIEWBOX.height, `y=${y} within [0, ${ISO_VIEWBOX.height}]`);
    }
  }
});

test('3D heatmap renders wireframe hatch for estimated and out-of-range prisms, suppresses native SVG tooltips, and keeps 53-week navigation', async () => {
  const { doc, element } = createDom();
  const Pulse = loadPulse(doc);
  const app = { vault: { configDir: '.obsidian', adapter: { exists: async () => false } }, workspace: { on: () => ({}) }, plugins: { plugins: {} } };
  const plugin = new Pulse(app, { id: 'crisp-pulse', version: '1.52.8', dir: '.obsidian/plugins/crisp-pulse' });
  plugin.loadData = async () => null;
  plugin.saveData = async () => {};
  await plugin.loadPluginData();

  const today = Pulse.dashboardHelpers.todayKey();
  const dayOffset = (delta) => {
    const [y, m, d] = today.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };
  const inRangeRecorded = dayOffset(-3);
  const inRangeEstimated = dayOffset(-5);
  const outOfRangeRecorded = dayOffset(-45);

  plugin.store.daily[inRangeRecorded] = { date: inRangeRecorded, quality: 'recorded', contribution: { score: 18, wordsAdded: 900 }, activity: { activeMinutes: 30, focusMinutes: 25 }, files: {} };
  plugin.store.daily[inRangeEstimated] = { date: inRangeEstimated, quality: 'estimated', contribution: { score: 12, wordsAdded: 600 }, activity: { activeMinutes: 15, focusMinutes: 0 }, files: {} };
  plugin.store.daily[outOfRangeRecorded] = { date: outOfRangeRecorded, quality: 'recorded', contribution: { score: 24, wordsAdded: 1200 }, activity: { activeMinutes: 40, focusMinutes: 20 }, files: {} };

  const view = new Pulse.CrispPulseView({}, plugin);
  plugin.settings.heatmapIsoStyle = 'wireframe';
  view.heatmapViewMode = 'iso';
  view.currentScope = 'all';
  view.currentDateRange = '30d';

  const host = element('div');
  view.renderHeatmapCard(host);

  const svg = all(host).find((n) => n.tag === 'svg' && n.classList.contains('crisp-pulse-iso-svg'));
  assert.ok(svg, 'renders isometric SVG');
  assert.doesNotThrow(() => nativeTooltip(svg), 'SVG root suppresses native HTML tooltip');

  const cols = all(svg).filter((n) => n.classList.contains('crisp-pulse-week-col'));
  assert.equal(cols.length, 53, 'keeps 53 week columns in iso mode');

  const cells = all(svg).filter((n) => n.dataset.date);
  assert.ok(cells.length >= 365);
  assert.equal(cells.filter((n) => n.dataset.inRange === 'true').length, 30);
  cells.forEach((c) => assert.doesNotThrow(() => nativeTooltip(c), 'day targets inherit --no-tooltip'));

  const solidCell = cells.find((n) => n.dataset.date === inRangeRecorded);
  const estCell = cells.find((n) => n.dataset.date === inRangeEstimated);
  const outCell = cells.find((n) => n.dataset.date === outOfRangeRecorded);
  const zeroCell = cells.find((n) => n.dataset.level === '0');

  assert.ok(solidCell && !solidCell.classList.contains('is-wireframe'), 'in-range recorded day is solid');
  assert.equal(solidCell.children.filter((c) => c.classList.contains('pulse-iso-face')).length, 3);
  assert.ok(!solidCell.children[0].getAttribute('fill')?.startsWith('url(#'), 'solid prism does not use hatch pattern');

  assert.ok(estCell && estCell.classList.contains('is-wireframe'), 'estimated day uses wireframe hatch');
  assert.ok(estCell.children.some((c) => c.classList.contains('pulse-iso-wire-back')), 'wireframe prism has inner back edges');
  assert.match(estCell.children.find((c) => c.classList.contains('pulse-iso-top')).getAttribute('fill') || '', /^url\(#crisp-pulse-iso-hatch-/);

  assert.ok(outCell && outCell.classList.contains('is-wireframe'), 'out-of-range active day uses wireframe hatch');
  assert.ok(zeroCell && !zeroCell.classList.contains('is-wireframe'), 'zero-level day stays flat floor tile');
  assert.equal(zeroCell.children.filter((c) => c.classList.contains('pulse-iso-floor')).length, 1);

  // Hover readout + keyboard arrow navigation + legend filter all work on SVG grid.
  const readout = all(host).find((n) => n.getAttribute('aria-live') === 'polite');
  const grid = all(svg).find((n) => n.classList.contains('crisp-pulse-weeks-grid'));
  grid.handlers.mouseover({ target: solidCell.children[0] });
  assert.match(readout.textContent, /贡献 18 分/);

  const w = Number(solidCell.dataset.week), d = Number(solidCell.dataset.day);
  const prevKey = d > 0 ? { week: w, day: d - 1 } : { week: w - 1, day: 6 };
  const expectedPrev = cells.find((n) => Number(n.dataset.week) === prevKey.week && Number(n.dataset.day) === prevKey.day);
  solidCell.handlers.keydown({ key: 'ArrowUp', preventDefault() {} });
  assert.equal(doc.activeElement, expectedPrev);
  assert.equal(expectedPrev.getAttribute('tabindex'), '0');

  const swatches = all(host).filter((n) => n.classList.contains('crisp-pulse-legend-cell'));
  swatches[3].handlers.click();
  assert.equal(grid.getAttribute('data-filter-level'), '3');

  // The SVG opts out of the native tooltip, so its visible readout must show
  // the selected metric even when that metric is not in the usual day summary.
  plugin.store.daily[inRangeRecorded].contribution.tasksCompleted = 3;
  for (const mode of ['iso', 'flat']) {
    view.heatmapViewMode = mode;
    view.selectedMetric = 'tasks';
    const host = element('div');
    view.renderHeatmapCard(host);
    const selected = all(host).find(n => n.dataset.date === inRangeRecorded);
    const grid = all(host).find(n => n.classList.contains('crisp-pulse-weeks-grid'));
    const readout = all(host).find(n => n.getAttribute('aria-live') === 'polite');
    grid.handlers.mouseover({ target: selected });
    assert.match(readout.textContent, /完成 3 项任务/);
    grid.handlers.focusin({ target: selected });
    assert.match(readout.textContent, /完成 3 项任务/);
  }
});

test('dashboard 2D/3D icon toggle switches view mode, remembers choice, and styles ban GPU ghost-frame properties', async () => {
  const { doc } = createDom();
  const Pulse = loadPulse(doc);
  const saved = [];
  const app = { vault: { configDir: '.obsidian', adapter: { exists: async () => false } }, workspace: { on: () => ({}) }, plugins: { plugins: {} } };
  const plugin = new Pulse(app, { id: 'crisp-pulse', version: '1.52.8', dir: '.obsidian/plugins/crisp-pulse' });
  plugin.loadData = async () => null;
  plugin.saveData = async (data) => { saved.push(data); };
  await plugin.loadPluginData();

  const view = new Pulse.CrispPulseView({}, plugin);
  view.renderBanner = () => {};
  view.renderFooter = () => {};
  view.render();

  let modeButtons = all(view.contentEl).filter((n) => n.classList.contains('pulse-heat-mode-btn'));
  assert.equal(modeButtons.length, 2, 'dashboard renders only flat / 3D icon toggle buttons');
  assert.equal(modeButtons[0].getAttribute('aria-selected'), 'true');
  assert.equal(modeButtons[1].getAttribute('aria-selected'), 'false');
  assert.equal(modeButtons[1].getAttribute('title'), null, 'uses Obsidian aria-label tooltip rather than native title');
  assert.equal(all(view.contentEl).filter((n) => n.classList.contains('crisp-pulse-iso-svg')).length, 0);

  const today = Pulse.dashboardHelpers.todayKey();
  const [y, m, d] = today.split('-').map(Number);
  const old = new Date(y, m - 1, d - 45);
  const oldKey = `${old.getFullYear()}-${String(old.getMonth() + 1).padStart(2, '0')}-${String(old.getDate()).padStart(2, '0')}`;
  plugin.store.daily[oldKey] = { date: oldKey, quality: 'recorded', contribution: { score: 20, wordsAdded: 1000 }, activity: { activeMinutes: 30, focusMinutes: 0 }, files: {} };
  view.currentDateRange = '30d';

  modeButtons[1].handlers.click();
  await plugin.saveQueue;
  assert.equal(view.heatmapViewMode, 'iso');
  assert.equal(plugin.settings.heatmapViewMode, 'iso');
  assert.ok(saved.length > 0, 'persists heatmapViewMode choice');
  assert.equal(all(view.contentEl).filter((n) => n.classList.contains('crisp-pulse-iso-svg')).length, 1);

  // Default heatmapIsoStyle = 'tint' renders frosted translucent blocks; switching setting to 'wireframe' renders wireframe hatch.
  let outCell = all(view.contentEl).find((n) => n.dataset?.date === oldKey);
  assert.ok(outCell && outCell.classList.contains('is-tinted') && !outCell.classList.contains('is-wireframe'), 'default tint setting renders frosted translucent prism');
  assert.ok(outCell.children.some((c) => c.classList.contains('pulse-iso-tint-body')), 'has unified silhouette body');

  plugin.settings.heatmapIsoStyle = 'wireframe';
  view.render();
  outCell = all(view.contentEl).find((n) => n.dataset?.date === oldKey);
  assert.ok(outCell && outCell.classList.contains('is-wireframe') && !outCell.classList.contains('is-tinted'), 'wireframe setting renders hatched wireframe prism');

  const scroll = () => view.contentEl.querySelector('.crisp-pulse-heatmap-scroll');
  scroll().scrollLeft = 0;
  const firstCell = scroll().querySelector('[data-date]');
  firstCell.handlers.click();
  assert.equal(view.selectedDate, firstCell.dataset.date);
  assert.equal(scroll().scrollLeft, 0, 'clicking an old day at the left edge does not jump back to today');

  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  const isoCss = css.slice(css.indexOf('/* ==========================================================================\n   Isometric 2.5D Heatmap'));
  assert.ok(isoCss.length > 200, 'isometric CSS section exists');
  assert.doesNotMatch(css, /preserve-3d|translate3d\s*\(/i, 'no 3D GPU layer transforms');
  assert.doesNotMatch(isoCss, /backdrop-filter\s*:|will-change\s*:/i, 'no GPU ghost-frame properties in isometric CSS');
});
