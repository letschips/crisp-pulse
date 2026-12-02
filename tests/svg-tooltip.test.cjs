// Regression: native [aria-label] tooltips must not call HTMLElement.isShown on SVG roots or targets.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function documentFixture() {
  const doc = { activeElement: null };
  function element(tag = 'div', options = {}) {
    const properties = new Map();
    const el = { tag, ownerDocument: doc, parentElement: null, children: [], attrs: { class: options.cls || '', ...(options.attr || {}) },
      textContent: options.text || '', dataset: {}, handlers: {}, clientWidth: 600,
      style: { setProperty: (key, value) => properties.set(key, value), getPropertyValue: key => properties.get(key) || '' },
      setAttribute(key, value) { this.attrs[key] = String(value); if (key.startsWith('data-')) this.dataset[key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(value); },
      getAttribute(key) { return this.attrs[key] ?? null; },
      setAttr(key, value) { this.setAttribute(key, value); },
      appendChild(child) { child.parentElement = this; this.children.push(child); return child; },
      addClass(name) { this.toggleClass(name, true); },
      toggleClass(name, on) {
        const classes = new Set(this.attrs.class.split(' ').filter(Boolean));
        if (on) classes.add(name); else classes.delete(name);
        this.attrs.class = [...classes].join(' ');
      },
      empty() { this.children = []; },
      addEventListener(name, handler) { this.handlers[name] = handler; },
      focus() { doc.activeElement = this; },
    };
    el.createEl = (tag, options) => el.appendChild(element(tag, options));
    el.createDiv = options => el.createEl('div', options);
    el.createSpan = options => el.createEl('span', options);
    return el;
  }
  doc.createElement = element;
  doc.createElementNS = (_ns, tag) => element(tag);
  return doc;
}

function nativeTooltip(target) {
  for (let el = target; el; el = el.parentElement) {
    const value = el.style.getPropertyValue('--no-tooltip');
    if (value) { if (value.trim() === 'true') return; break; }
  }
  return target.isShown();
}

function viewFixture(doc) {
  const context = { module: { exports: {} }, console, document: doc,
    require: () => ({ Plugin: class {}, ItemView: class {}, Setting: class {}, PluginSettingTab: class {}, Notice: class {}, TFile: class {}, Modal: class {}, moment: { locale: () => 'en' } }),
    window: { setTimeout, clearTimeout, setInterval, clearInterval, localStorage: { getItem: () => 'en' } },
    localStorage: { getItem: () => 'en' },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8'), context);
  const view = Object.create(context.module.exports.CrispPulseView.prototype);
  view.analyticsSection = parent => parent.createDiv();
  view.renderDataTable = () => {};
  return view;
}
const all = root => [root, ...root.children.flatMap(all)];

test('the shared SVG factory preserves names and keyboard targets while suppressing inherited native tooltips', () => {
  const doc = documentFixture(), view = viewFixture(doc), parent = doc.createElement();
  const { svg, draw } = view.analyticsSvg(parent, 600, 112, 'Daily score');
  assert.equal(svg.getAttribute('aria-label'), 'Daily score');
  assert.equal(svg.getAttribute('role'), 'group');
  assert.doesNotThrow(() => nativeTooltip(svg));
  const target = draw('rect', { 'aria-label': '2026-11-13: 12 points', role: 'button', tabindex: 0, 'data-analytics-date': '2026-11-13' });
  assert.doesNotThrow(() => nativeTooltip(target));
  assert.equal(target.getAttribute('aria-label'), '2026-11-13: 12 points');
  assert.equal(target.getAttribute('tabindex'), '0');
  target.focus();
  assert.equal(doc.activeElement, target);
  assert.equal(view.analyticsSvg(parent, 44, 44).svg.getAttribute('aria-hidden'), 'true');
});

test('standalone analytics charts suppress root and day-target tooltips, retaining readouts and navigation', () => {
  const doc = documentFixture(), view = viewFixture(doc), parent = doc.createElement(), opened = [];
  view.openAnalyticsDay = date => opened.push(date);
  const points = ['2026-11-12', '2026-11-13'].map((date, i) => ({ date, status: 'included', quality: 'recorded', value: i + 2 }));
  view.renderAnalyticsChart(parent, { points, totals: { value: 5 } }, {
    title: 'Score', total: 'value', totalLabel: 'Total', type: 'bar', unit: 'pts',
    description: 'Daily points', series: [{ key: 'value', label: 'Score', color: 'blue' }],
  });
  const svg = all(parent).find(el => el.tag === 'svg');
  const targets = all(svg).filter(el => el.attrs['data-analytics-date']);
  assert.doesNotThrow(() => nativeTooltip(svg));
  assert.equal(targets.length, 2);
  targets.forEach(target => assert.doesNotThrow(() => nativeTooltip(target)));
  const readout = all(parent).find(el => el.attrs['aria-live'] === 'polite');
  targets[1].handlers.pointerenter();
  assert.ok(readout.textContent.includes('2026-11-13'));
  targets[1].handlers.keydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(doc.activeElement, targets[0]);
  assert.equal(targets[0].getAttribute('tabindex'), '0');
  targets[0].handlers.keydown({ key: 'Enter', preventDefault() {} });
  assert.deepEqual(opened, ['2026-11-12']);
});

test('year portrait moon calendar finishes every month and supports navigation across months', () => {
  const doc = documentFixture(), view = viewFixture(doc), parent = doc.createElement(), opened = [];
  view.describeYearDay = day => day.date;
  view.openAnalyticsDay = date => opened.push(date);
  view.renderYearMoons(parent, { recordedDays: 1, days: [
    { date: '2026-11-30', status: 'included', intensity: 1, score: 8 },
    { date: '2026-12-01', status: 'missing' },
    { date: '2026-12-02', status: 'future' },
  ] });
  const nodes = all(parent);
  const dates = nodes.filter(el => el.dataset.analyticsDate);
  assert.deepEqual(dates.map(el => el.dataset.analyticsDate), ['2026-11-30', '2026-12-01']);
  assert.ok(nodes.some(el => el.attrs.class.includes('pulse-moon-future')));
  assert.ok(nodes.some(el => el.attrs.class.includes('crisp-pulse-moon-legend')), 'calendar reaches its final legend');
  dates[0].handlers.pointerenter();
  assert.equal(nodes.find(el => el.attrs['aria-live'] === 'polite').textContent, '2026-11-30');
  dates[0].handlers.keydown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(doc.activeElement, dates[1]);
  dates[1].handlers.keydown({ key: 'Enter', preventDefault() {} });
  assert.deepEqual(opened, ['2026-12-01']);
});

test('contribution stream preserves recorded totals, missing dates, zero scores and the bar view', () => {
  const doc = documentFixture(), view = viewFixture(doc), parent = doc.createElement(), opened = [];
  const dates = Array.from({ length: 6 }, (_, i) => `2026-11-${10 + i}`);
  const record = (score, tasksCompleted = 0) => ({ contribution: { score, wordsAdded: 0, notesCreated: 0, meaningfulEdits: 0, tasksCompleted, linksCreated: 0 } });
  const daily = Object.fromEntries([[0, record(4, 2)], [1, record(91, 2)], [3, record(0)], [4, record(6, 3)], [5, record(2, 1)]].map(([i, item]) => [dates[i], item]));
  const scores = [4, 91, null, 0, null, 2];
  const points = dates.map((date, i) => ({ date, status: i === 2 ? 'missing' : i === 4 ? 'excluded' : 'included', score: scores[i] }));
  const data = { points, totals: { score: 97 } };
  view.plugin = { store: { daily }, settings: { weightTaskCompleted: 2 } };
  view.openAnalyticsDay = date => opened.push(date);
  let table;
  view.renderDataTable = (_card, _title, columns, rows) => { table = { columns, rows }; };
  view.render = () => { parent.empty(); view.renderContributionChart(parent, data); };
  view.render();
  const find = cls => all(parent).filter(el => (el.attrs.class || '').split(' ').includes(cls));
  assert.equal(find('pulse-contribution-band').length, 2, 'an unavailable interval must split the ribbon');
  assert.equal(find('pulse-contribution-gap').length, 4, 'inconsistent total, missing, excluded and zero days are all hatched gaps');
  assert.equal(find('is-zero').length, 1, 'a recorded zero is marked as such on its gap');
  // A zero day between two scored days opens the ribbon instead of pinching it to a point.
  const mainTable = table;
  const zeroSplit = doc.createElement();
  const splitDates = ['2026-11-20', '2026-11-21', '2026-11-22'];
  view.plugin = { store: { daily: { [splitDates[0]]: record(4, 2), [splitDates[1]]: record(0), [splitDates[2]]: record(2, 1) } }, settings: { weightTaskCompleted: 2 } };
  view.renderContributionChart(zeroSplit, { points: splitDates.map((date, i) => ({ date, status: 'included', score: [4, 0, 2][i] })), totals: { score: 6 } });
  const splitFind = cls => all(zeroSplit).filter(el => (el.attrs.class || '').split(' ').includes(cls));
  assert.equal(splitFind('pulse-contribution-band').length, 2, 'zero day splits the ribbon into two runs');
  assert.equal(splitFind('pulse-contribution-gap').length, 1, 'the zero day is a hatched gap');
  assert.ok(all(zeroSplit).some(el => el.textContent === '0 pts'), 'legend names the zero-day hatch');
  view.plugin = { store: { daily }, settings: { weightTaskCompleted: 2 } };
  table = mainTable;
  assert.equal(table.columns.length, 8, 'date, total and the six components');
  assert.equal(table.rows[0][1], '4');
  assert.equal(table.rows[0].slice(2).reduce((sum, value) => sum + Number(value), 0), 4);
  assert.equal(table.rows[1][1], '91', 'an unavailable decomposition does not change the recorded score');
  assert.equal(table.rows[1][2], '—');
  assert.match(table.rows[2][1], /not recorded/i);
  assert.match(table.rows[4][1], /out of scope/i);
  const targets = all(parent).filter(el => el.attrs['data-analytics-date']);
  targets.forEach(target => assert.doesNotThrow(() => nativeTooltip(target)));
  targets[0].handlers.pointerenter();
  const tip = find('pulse-contribution-tip')[0];
  assert.equal(tip.hidden, false);
  assert.ok(all(tip).some(node => node.textContent === '4 pts'));
  targets[1].handlers.pointerenter();
  assert.ok(all(tip).some(node => /breakdown unavailable/i.test(node.textContent)));
  view.lastPointerType = 'touch';
  targets[5].handlers.click();
  assert.deepEqual(opened, []);
  targets[5].handlers.click();
  assert.deepEqual(opened, [dates[5]]);
  targets[5].handlers.keydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(doc.activeElement, targets[4]);
  targets[4].handlers.keydown({ key: 'Enter', preventDefault() {} });
  assert.deepEqual(opened, [dates[5], dates[4]]);
  all(parent).find(el => el.tag === 'button' && el.textContent === 'Bars').handlers.click();
  assert.equal(find('pulse-chart-bar').length, 3);
  const gradient = all(parent).find(el => el.tag === 'linearGradient');
  assert.deepEqual(gradient.children.map(el => el.tag), ['stop', 'stop']);
  assert.equal(find('pulse-contribution-band').length, 0);
  assert.equal(table.rows[1][1], '91');
  assert.ok(all(parent).some(el => el.textContent === '97 pts'));
});

// 1.54.4：流图从 0 往上堆叠，纵轴是真实分数：一天的顶边对着的刻度就是当天贡献分，底边落在 0。
test('contribution stream stacks from zero so the axis reads the daily score', () => {
  const doc = documentFixture(), view = viewFixture(doc), parent = doc.createElement();
  const dates = ['2026-11-10', '2026-11-11'];
  const rec = (score, tasksCompleted, wordsAdded = 0) => ({ contribution: { score, wordsAdded, notesCreated: 0, meaningfulEdits: 0, tasksCompleted, linksCreated: 0 } });
  view.plugin = { store: { daily: { [dates[0]]: rec(6, 3) } }, settings: { weightTaskCompleted: 2 } };
  view.renderDataTable = () => {};
  view.renderContributionChart(parent, { points: [{ date: dates[0], status: 'included', score: 6 }], totals: { score: 6 } });
  const nodes = all(parent);
  const ticks = nodes.filter(el => el.tag === 'text' && /^[\d.]+$/.test(el.textContent));
  assert.deepEqual(ticks.map(el => el.textContent), ['0', '2', '4', '6', '8']);
  const yOf = label => Number(ticks.find(el => el.textContent === label).attrs.y) - 4;
  const band = nodes.find(el => (el.attrs.class || '').includes('pulse-contribution-band'));
  const gap = .6;
  assert.ok(Math.abs(Number(band.attrs.y) - gap - yOf('6')) < .05, 'top edge sits on the 6 gridline');
  assert.ok(Math.abs(Number(band.attrs.y) + Number(band.attrs.height) + gap - yOf('0')) < .05, 'bottom edge sits on 0');
  // Two-day run: the stack starts at the baseline on every day.
  const two = doc.createElement();
  view.plugin = { store: { daily: { [dates[0]]: rec(6, 3), [dates[1]]: rec(4, 2) } }, settings: { weightTaskCompleted: 2 } };
  view.renderContributionChart(two, { points: dates.map((date, i) => ({ date, status: 'included', score: [6, 4][i] })), totals: { score: 10 } });
  const path = all(two).find(el => (el.attrs.class || '').includes('pulse-contribution-band')).attrs.d;
  const zero = Number(all(two).filter(el => el.tag === 'text' && el.textContent === '0')[0].attrs.y) - 4;
  const startY = Number(path.match(/^M[\d.]+,([\d.]+)/)[1]);
  assert.ok(Math.abs(startY + gap - zero) < .05, 'lowest band starts on the zero line');
});
