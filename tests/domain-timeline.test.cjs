// 领域时间带：标签候选、按「笔记 × 周」去重、今天不提前计入、范围外与无标签留空、
// 选中领域与周数写回设置、点开明细能回到对应笔记。失败模式：把今天尚未结束的一周画成整段、
// 同一篇笔记一周重复计数、或把没有记录的周补成零。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createDom() {
  const doc = { activeElement: null };
  function element(tag = 'div', options = {}) {
    const css = new Map();
    const classes = new Set((options.cls || '').split(/\s+/).filter(Boolean));
    const el = {
      tag, ownerDocument: doc, parentElement: null, children: [], attrs: { ...(options.attr || {}) },
      textContent: options.text || '', dataset: {}, handlers: {}, tabIndex: -1, isConnected: true, hidden: false,
      clientWidth: 920, clientHeight: 600, scrollWidth: 920, scrollLeft: 0, scrollTop: 0,
      style: { setProperty: (k, v) => css.set(k, String(v)), getPropertyValue: (k) => css.get(k) || '' },
      classList: {
        add: (...n) => n.forEach((x) => x && classes.add(x)), remove: (...n) => n.forEach((x) => classes.delete(x)),
        toggle: (n, on) => { const next = on === undefined ? !classes.has(n) : Boolean(on); next ? classes.add(n) : classes.delete(n); return next; },
        contains: (n) => classes.has(n),
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'class') { classes.clear(); String(v).split(/\s+/).filter(Boolean).forEach((n) => classes.add(n)); }
        if (k === 'tabindex') this.tabIndex = Number(v);
        if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = String(v);
      },
      getAttribute(k) { return k === 'class' ? [...classes].join(' ') : k === 'tabindex' ? String(this.tabIndex) : this.attrs[k] ?? null; },
      setAttr(k, v) { this.setAttribute(k, v); },
      addClass(n) { classes.add(n); }, removeClass(n) { classes.delete(n); }, toggleClass(n, on) { this.classList.toggle(n, on); }, setText(v) { this.textContent = String(v); },
      appendChild(c) { c.parentElement = this; this.children.push(c); return c; },
      addEventListener(n, fn) { this.handlers[n] = fn; }, focus() { doc.activeElement = this; }, empty() { this.children = []; },
      remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((x) => x !== this); },
      contains(node) { for (let cur = node; cur; cur = cur.parentElement) if (cur === this) return true; return false; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 120, height: 24, right: 120, bottom: 24 }; },
      querySelectorAll(selector) { const out = []; const visit = (n) => n.children.forEach((c) => { if (matchSimple(c, selector)) out.push(c); visit(c); }); visit(this); return out; },
      querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
    };
    if (options.attr) for (const [k, v] of Object.entries(options.attr)) el.setAttribute(k, v);
    el.createEl = (t, o = {}) => el.appendChild(element(t, o));
    el.createDiv = (o = {}) => el.createEl('div', o);
    el.createSpan = (o = {}) => el.createEl('span', o);
    return el;
  }
  function matchSimple(node, selector) {
    const attr = selector.match(/^\[data-(\w+)="([^"]+)"\]$/);
    if (attr) return node.dataset[attr[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] === attr[2];
    if (selector.startsWith('.')) return node.classList.contains(selector.slice(1));
    return node.tag === selector;
  }
  doc.defaultView = { Event: class { constructor(type) { this.type = type; } }, setTimeout, clearTimeout, requestAnimationFrame: (fn) => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout };
  doc.createElement = (tag) => element(tag);
  doc.createElementNS = (_ns, tag) => element(tag);
  return { doc, element };
}

function loadPulse(doc) {
  const context = {
    module: { exports: {} }, console, Date, Buffer, TextEncoder, TextDecoder, atob, crypto: globalThis.crypto, structuredClone,
    setTimeout, clearTimeout, requestAnimationFrame: (fn) => setTimeout(fn, 0), document: doc, localStorage: { getItem: () => 'zh' },
    window: { setTimeout, clearTimeout, setInterval, clearInterval, localStorage: { getItem: () => 'zh' } },
    require: () => ({
      Plugin: class { constructor(app, manifest) { this.app = app; this.manifest = manifest; } },
      ItemView: class { constructor() { this.containerEl = doc.createElement('div'); this.containerEl.createDiv(); this.contentEl = this.containerEl.createDiv(); } },
      Setting: class {}, PluginSettingTab: class {}, Notice: class {}, TFile: class { constructor(p) { this.path = p; this.basename = p.split('/').pop().replace(/\.md$/, ''); } },
      Modal: class {}, moment: { locale: () => 'zh' }, addIcon: () => {}, setIcon: () => {},
    }),
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8'), context);
  return context.module.exports;
}

const all = (root) => [root, ...root.children.flatMap(all)];
const shift = (key, days) => { const [y, m, d] = key.split('-').map(Number); const date = new Date(y, m - 1, d + days); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };

async function setup({ tags = {}, files = {}, meta = {}, today = '2026-12-02' } = {}) {
  const { doc, element } = createDom();
  const Pulse = loadPulse(doc);
  class NoteFile {
    constructor(p) { this.path = p; this.basename = p.split('/').pop().replace(/\.md$/, ''); this.parent = { path: p.split('/').slice(0, -1).join('/') }; }
  }
  const notes = Object.keys(tags).map((p) => new NoteFile(p));
  const cache = new Map(Object.entries(tags).map(([p, list]) => [p, { tags: list.map((tag) => ({ tag })), frontmatter: { ...(meta[p]?.frontmatter || {}) }, headings: meta[p]?.headings || [] }]));
  const app = {
    vault: {
      configDir: '.obsidian', adapter: { exists: async () => false },
      getMarkdownFiles: () => notes,
      getAbstractFileByPath: (p) => notes.find((n) => n.path === p) || null,
    },
    metadataCache: { getFileCache: (file) => cache.get(file.path) || null },
    workspace: { on: () => ({}), getLeaf: () => ({ openFile: () => {} }) },
    plugins: { plugins: {} },
  };
  const plugin = new Pulse(app, { id: 'crisp-pulse', version: '1.53.0', dir: '.obsidian/plugins/crisp-pulse' });
  plugin.loadData = async () => null;
  plugin.saveData = async () => {};
  await plugin.loadPluginData();
  plugin.isPathIncluded = () => true;
  plugin.settings.domainTimeline = [{ tag: '写作', color: 'writing' }, { tag: '阅读', color: 'product' }];
  plugin.settings.domainTimelineSpan = 12;
  const [y, m, d] = today.split('-').map(Number);
  for (const [daysAgo, record] of Object.entries(files)) {
    const date = new Date(y, m - 1, d - Number(daysAgo));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    plugin.store.daily[key] = { date: key, quality: 'recorded', contribution: { score: 1 }, activity: { activeMinutes: 1 }, files: record };
  }
  return { Pulse, plugin, element, today, app };
}

test('domain timeline counts a note once per week and leaves missing weeks empty', async () => {
  const { Pulse, plugin, today } = await setup({
    tags: { 'Topics/a/x.md': ['#写作'], 'Topics/b/y.md': ['#写作', '#阅读'], 'Topics/c/z.md': ['#阅读'], 'Topics/d/out.md': ['#写作'] },
    files: {
      1: { 'Topics/a/x.md': {}, 'Topics/b/y.md': {} },
      2: { 'Topics/a/x.md': {} },
      8: { 'Topics/b/y.md': {} },
      20: { 'Topics/d/out.md': {} },
    },
  });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  const include = () => true;
  const days = await view.domainTimelineDays(plugin.settings.domainTimeline, 12, 'sunday', include, today);
  const weeks = view.domainTimelineWeeks(plugin.settings.domainTimeline, days, 'sunday');
  assert.ok(weeks.length === 2);
  const thisWeek = shift(today, -(((new Date(`${today}T00:00:00`).getDay()) + 7) % 7));
  assert.deepEqual([...weeks[0].perWeek.get(thisWeek)].sort(), ['Topics/a/x.md', 'Topics/b/y.md'], 'one note per week, but two distinct notes');
  const lastWeek = shift(thisWeek, -7);
  assert.deepEqual([...weeks[0].perWeek.get(lastWeek)], ['Topics/b/y.md']);
  assert.ok([...weeks[1].perWeek.values()].some((set) => set.has('Topics/b/y.md')), 'a note with both tags appears in both domains');
  assert.ok(!weeks[0].perWeek.has(shift(thisWeek, -70)), 'a week without records is absent, not zero-filled');
});

test('domain timeline renders one segment per week, marks today, and opens the notes of the selected week', async () => {
  const { Pulse, plugin, element } = await setup({
    tags: { 'Topics/a/x.md': ['#写作'], 'Topics/b/y.md': ['#阅读'] },
    files: { 1: { 'Topics/a/x.md': {} }, 2: { 'Topics/b/y.md': {} } },
  });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  view.analyticsSection = (parent) => parent.createDiv();
  const originalDraw = view.drawDomainTimeline.bind(view);
  view.drawDomainTimeline = (card, domains, span, starts, weeks) => originalDraw(card, domains, span, starts, weeks, '2026-12-02');
  const host = element('div');
  view.render = () => { host.empty(); view.renderDomainTimeline(host); };
  view.renderDomainTimeline(host);
  await new Promise((r) => setTimeout(r, 20));
  const weeks = all(host).filter((n) => n.classList?.contains('pulse-domain-week'));
  assert.equal(weeks.length, 24, '12 weeks for each of the two domains');
  assert.equal(all(host).filter((n) => n.classList?.contains('pulse-domain-name')).length, 2);
  assert.ok(weeks.some((n) => n.dataset.current === 'true'), 'today column is marked');
  const range = all(host).find((n) => n.classList.contains('pulse-domain-range'));
  assert.match(all(range).find((n) => n.tag === 'strong').textContent, /12\/2$/, 'display includes edits through today');
  const target = weeks.find((n) => n.dataset.domain === '写作' && n.dataset.count === '1');
  target.handlers.click();
  await new Promise((r) => setTimeout(r, 20));
  const notes = all(host).filter((n) => n.classList?.contains('pulse-domain-note'));
  assert.equal(notes.length, 1);
  assert.match(notes[0].getAttribute('aria-label'), /Topics\/a\/x\.md/);
  const empty = all(host).filter((n) => n.classList?.contains('pulse-domain-week') && n.dataset.count === '0');
  assert.equal(empty.length, 22, 'weeks without records still render as selectable cells');
});

test('clicking a domain lists every note in the range once, newest first, using real titles', async () => {
  const { Pulse, plugin, element } = await setup({
    tags: { 'a/system.md': ['#obsidian'], 'b/entry.md': ['#obsidian'], 'c/x/article.md': ['#obsidian'], 'd/y/article.md': ['#obsidian'], 'e/other.md': ['#阅读'] },
    meta: {
      'a/system.md': { frontmatter: { title: '知识系统笔记' } },
      'b/entry.md': { headings: [{ level: 2, heading: '次要标题' }, { level: 1, heading: 'Obsidian 入口' }] },
    },
    files: {
      1: { 'a/system.md': {}, 'b/entry.md': {}, 'e/other.md': {} },
      8: { 'a/system.md': {}, 'c/x/article.md': {}, 'd/y/article.md': {} },
    },
  });
  plugin.settings.domainTimeline = [{ tag: 'obsidian', color: 'writing' }];
  plugin.settings.domainTimelineSpan = 12;
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  view.analyticsSection = (parent) => parent.createDiv();
  const host = element('div');
  view.render = () => { host.empty(); view.renderDomainTimeline(host); };
  view.renderDomainTimeline(host);
  await new Promise((r) => setTimeout(r, 30));
  const names = all(host).filter((n) => n.classList?.contains('pulse-domain-name'));
  names[0].handlers.click();
  await new Promise((r) => setTimeout(r, 30));
  const detail = all(host).find((n) => n.classList?.contains('pulse-domain-detail'));
  const titles = all(detail).filter((n) => n.classList?.contains('pulse-domain-note-title')).map((n) => n.textContent);
  const dates = all(detail).filter((n) => n.classList?.contains('pulse-domain-note-path')).map((n) => n.textContent);
  assert.equal(titles.length, 4, 'four distinct notes across the whole range');
  assert.equal(titles[0], 'Obsidian 入口', 'newest edit first');
  assert.equal(dates[0], '12/1');
  assert.ok(titles.includes('知识系统笔记'), 'frontmatter title wins over file name');
  assert.ok(titles.includes('x/article') && titles.includes('y/article'), 'duplicate file names carry their folder');
  assert.ok(!titles.includes('other'), 'a note outside the domain is not listed');
  assert.match(all(detail).find((n) => n.classList?.contains('pulse-domain-detail-meta')).textContent, /4 篇笔记/);
});

test('tag candidates merge case variants into one domain', async () => {
  const { Pulse, plugin } = await setup({ tags: { 'a.md': ['#Obsidian'], 'b.md': ['#obsidian', '#Obsidian'], 'c.md': ['#阅读'] } });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  assert.equal(JSON.stringify(view.domainTagCandidates()), JSON.stringify([{ tag: 'Obsidian', count: 2 }, { tag: '阅读', count: 1 }]));
});

test('picker searches tags beyond the initial 60 suggestions', async () => {
  const { Pulse, plugin, element } = await setup();
  const view = new Pulse.CrispPulseView({}, plugin);
  view.domainTagCandidates = () => [...Array.from({ length: 60 }, (_, i) => ({ tag: `popular-${i}`, count: 2 })), { tag: 'rare-tag', count: 1 }];
  const card = element('div');
  view.renderDomainPicker(card, []);
  assert.equal(all(card).filter(n => n.dataset.tag).length, 60);
  const input = all(card).find(n => n.tag === 'input');
  input.value = '#RARE';
  input.handlers.input();
  assert.deepEqual(all(card).filter(n => n.dataset.tag && !n.classList.contains('is-hidden')).map(n => n.dataset.tag), ['rare-tag']);
});

test('a selected tag whose notes no longer exist can still be removed', async () => {
  const { Pulse, plugin, element } = await setup({ tags: { 'a.md': ['#写作'] } });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  view.render = () => {};
  plugin.settings.domainTimeline = [{ tag: '已删标签', color: 'writing' }];
  const panel = element('div');
  view.renderDomainPicker(panel, plugin.settings.domainTimeline);
  const stale = all(panel).find((n) => n.classList?.contains('pulse-domain-tag') && n.dataset.tag === '已删标签');
  assert.ok(stale, 'stale selected tag is listed');
  stale.handlers.click();
  assert.equal(plugin.settings.domainTimeline.length, 0);
});

test('choosing a domain writes it back to settings and stops at eight', async () => {
  const names = ['写作', '阅读', '设计', '生活', '产品', '旅行', '效率', '系统', '备份'];
  const { Pulse, plugin, element } = await setup({ tags: { 'a.md': names.map((tag) => `#${tag}`) } });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  plugin.settings.domainTimeline = [];
  view.render = () => {};
  for (const tag of names.slice(0, 8)) {
    const panel = element('div');
    view.renderDomainPicker(panel, plugin.settings.domainTimeline);
    all(panel).filter((n) => n.classList?.contains('pulse-domain-tag')).find((n) => n.dataset.tag === tag).handlers.click();
    assert.ok(plugin.settings.domainTimeline.some((domain) => domain.tag === tag));
  }
  assert.equal(plugin.settings.domainTimeline.length, 8);
  assert.deepEqual([...plugin.settings.domainTimeline.map((domain) => domain.color)], ['writing', 'product', 'design', 'reading', 'life', 'amber', 'teal', 'red']);
  const panel = element('div');
  view.renderDomainPicker(panel, plugin.settings.domainTimeline);
  all(panel).filter((n) => n.classList?.contains('pulse-domain-tag')).find((n) => n.dataset.tag === '备份').handlers.click();
  assert.equal(plugin.settings.domainTimeline.length, 8, 'a ninth domain is refused');
  const after = element('div');
  view.renderDomainPicker(after, plugin.settings.domainTimeline);
  assert.ok(all(after).some((n) => n.classList?.contains('pulse-domain-hint')));
  assert.equal(Pulse.validateAndRepairStore({ settings: { domainTimeline: names.map((tag) => ({ tag })) } }).store.settings.domainTimeline.length, 8);
});

// 1.54.2 回归：切周数要落盘（之前只改内存，重开就回到 12 周）；本周明细不写到未来日期；
// 选标签后搜索词保留；单周明细按这一周内最后一次编辑排序，不按整个区间。
test('span choice is saved, the current week ends today, and the picker keeps its search', async () => {
  const { Pulse, plugin, element } = await setup({
    tags: { 'a/old.md': ['#写作'], 'b/new.md': ['#写作'] },
    // 今天 12/2（周三）：old 今天又改过、但本周内更早的是 new 昨天
    files: { 0: { 'a/old.md': {} }, 1: { 'b/new.md': {} }, 9: { 'b/new.md': {} } },
  });
  let saves = 0;
  plugin.savePluginData = async () => { saves++; };
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  view.analyticsSection = (parent) => parent.createDiv();
  const originalDraw = view.drawDomainTimeline.bind(view);
  view.drawDomainTimeline = (card, domains, span, starts, weeks) => originalDraw(card, domains, span, starts, weeks, '2026-12-02');
  const host = element('div');
  view.render = () => { host.empty(); view.renderDomainTimeline(host); };
  view.renderDomainTimeline(host);
  await new Promise((r) => setTimeout(r, 20));
  const meta = all(host).find((n) => n.classList?.contains('pulse-domain-detail-meta'));
  assert.match(meta.textContent, /^11\/29–12\/2 /, 'current week is shown up to today, not 12/5');
  const titles = all(host).filter((n) => n.classList?.contains('pulse-domain-note-title')).map((n) => n.textContent);
  assert.deepEqual(titles, ['old', 'new'], 'newest edit within the week first');
  const six = all(host).filter((n) => n.tag === 'button').find((n) => n.textContent === '6 周');
  six.handlers.click();
  assert.equal(plugin.settings.domainTimelineSpan, 6);
  assert.ok(saves > 0, 'span change is persisted');

  view.domainPickerOpen = true;
  const panel = element('div');
  view.renderDomainPicker(panel, plugin.settings.domainTimeline);
  const input = all(panel).find((n) => n.tag === 'input');
  input.value = '写';
  input.handlers.input();
  assert.equal(view.domainPickerQuery, '写');
  const again = element('div');
  view.renderDomainPicker(again, plugin.settings.domainTimeline);
  assert.equal(all(again).find((n) => n.tag === 'input').value, '写', 'search survives a re-render');
});

// 1.54.3：和 Obsidian 标签搜索一致，父标签包含子标签；但「写作」不能误认「写作课」这类前缀相同的兄弟标签。
test('a parent tag domain includes nested child tags but not look-alike siblings', async () => {
  const { Pulse, plugin, today } = await setup({
    tags: { 'a.md': ['#写作/小说'], 'b.md': ['#写作课'], 'c.md': ['#写作'], 'd.md': ['#阅读'] },
    files: { 1: { 'a.md': {}, 'b.md': {}, 'c.md': {}, 'd.md': {} } },
  });
  const view = new Pulse.CrispPulseView({}, plugin);
  view.app = plugin.app;
  const domains = [{ tag: '写作', color: 'writing' }];
  const days = await view.domainTimelineDays(domains, 12, 'sunday', () => true, today);
  const weeks = view.domainTimelineWeeks(domains, days, 'sunday');
  const notes = [...weeks[0].perWeek.values()].flatMap((set) => [...set]).sort();
  assert.deepEqual(notes, ['a.md', 'c.md']);
  const counts = Object.fromEntries(view.domainTagCandidates().map((item) => [item.tag, item.count]));
  assert.equal(counts['写作'], 2, 'parent count includes notes that only carry a child tag');
  assert.equal(counts['写作/小说'], 1);
  assert.equal(counts['写作课'], 1);
});
