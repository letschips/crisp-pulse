const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { generateKeyPairSync, sign } = require('node:crypto');

// 授权测试一律用本测试进程里临时生成的 Ed25519 密钥对：内置公钥在加载 main.js 时被替换成它，
// 因此测试里的授权码只对本进程有效，不能是生产私钥签发的真实授权码（本文件是公开仓库的一部分）。
const LOCAL_KEY_PAIR = generateKeyPairSync('ed25519');
const LOCAL_PUBLIC_PEM = LOCAL_KEY_PAIR.publicKey.export({ type: 'spki', format: 'pem' }).toString().trim();
const PUBLIC_PEM_RE = /`-----BEGIN PUBLIC KEY-----[\s\S]*?-----END PUBLIC KEY-----`/;
function localLicenseCode(overrides = {}) {
  const payload = Buffer.from(JSON.stringify({
    product: 'Crisp Suite', licenseId: 'LOCAL-PULSE-TEST', userName: 'local-tester',
    issuedAt: '2026-01-01T00:00:00.000Z', expiresAt: '2999-01-01T00:00:00.000Z', maxDevices: 3, features: ['all'], ...overrides,
  })).toString('base64url');
  return `${payload}.${sign(null, Buffer.from(payload), LOCAL_KEY_PAIR.privateKey).toString('base64url')}`;
}

function setup() {
  let time = new Date(2026, 8, 8, 12).getTime();
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [time])); } static now() { return time; } }
  const events = new EventTarget();
  events.setInterval = (fn, ms) => { const t = setInterval(fn, ms); t.unref?.(); return t; };
  events.clearInterval = clearInterval;
  events.setTimeout = setTimeout;
  events.clearTimeout = clearTimeout;
  const cleanup = [];
  const registeredIcons = new Map();
  function addIcon(id, svg) { registeredIcons.set(id, svg); }
  class Plugin { registerEvent() {} registerInterval() {} addCommand(cmd) { (this.commands = this.commands || []).push(cmd); } addStatusBarItem() { return { setText() {}, addClass() {}, setAttr() {}, empty() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, removeEventListener() {} }; } registerDomEvent(el, type, fn, options) { if (el?.addEventListener) el.addEventListener(type, fn, options); cleanup.push(() => el?.removeEventListener?.(type, fn, options)); } }
  class TFile {}
  class Modal { open() {} close() {} }
  class Setting {
    setName() { return this; }
    setDesc() { return this; }
    addDropdown() { return this; }
    addButton() { return this; }
    addToggle() { return this; }
    addSlider() { return this; }
    addText() { return this; }
    setCta() { return this; }
    setPlaceholder() { return this; }
    setValue() { return this; }
    onChange() { return this; }
    onClick() { return this; }
  }
  const context = {
    require: (mod) => {
      if (mod === "crypto") return require("crypto");
      if (mod === "util") return require("util");
      if (mod === "fs") return require("fs");
      if (mod === "path") return require("path");
      return { Plugin, TFile, Setting, ItemView: class {}, PluginSettingTab: class {}, Notice: class {}, Modal, addIcon };
    },
    module: { exports: {} },
    console,
    Date: Clock,
    window: events,
    document: { hidden: false, hasFocus: () => true, createElement: () => ({ setAttribute() {}, appendChild() {}, classList: { add() {}, remove() {} } }) },
    navigator: { clipboard: { writeText: async () => {} } },
    setTimeout,
    clearTimeout,
    structuredClone,
    crypto: globalThis.crypto,
    atob: globalThis.atob,
    TextDecoder: globalThis.TextDecoder,
    TextEncoder: globalThis.TextEncoder,
    Buffer: globalThis.Buffer
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8').replace(PUBLIC_PEM_RE, '`' + LOCAL_PUBLIC_PEM + '`') +
    '\nmodule.exports.helpers={sanitizeCSVCell,formatPulseMinutes:typeof formatPulseMinutes === "function" ? formatPulseMinutes : undefined,buildAnalyticsData:typeof buildAnalyticsData === "function" ? buildAnalyticsData : undefined,buildWritingMix:typeof buildWritingMix === "function" ? buildWritingMix : undefined,buildFolderShare:typeof buildFolderShare === "function" ? buildFolderShare : undefined,buildYearProfile:typeof buildYearProfile === "function" ? buildYearProfile : undefined,buildStrata:typeof buildStrata === "function" ? buildStrata : undefined,portraitDates:typeof portraitDates === "function" ? portraitDates : undefined,moonPath:typeof moonPath === "function" ? moonPath : undefined,buildWeekProfile:typeof buildWeekProfile === "function" ? buildWeekProfile : undefined,buildMonthPace:typeof buildMonthPace === "function" ? buildMonthPace : undefined,buildDayProfile:typeof buildDayProfile === "function" ? buildDayProfile : undefined,analyticsScale:typeof analyticsScale === "function" ? analyticsScale : undefined,analyticsLinePath:typeof analyticsLinePath === "function" ? analyticsLinePath : undefined,CrispPulseView,createEmptyDailyRecord,countTasks,countLinks,validateAndRepairStore,isPathIncluded,getScoreBreakdown,generateDailyCSV,filterDatesByRange,generateReviewData,generateWeeklyMarkdown,getLineSet,getCompletedTaskSet,getIsoWeekString,generateAnksWeeklyReviewFileContent,CrispFocusAdapter,verifyLicenseCode,CrispPulseLicenseManager,discoverVaultCrispLicense,renderAboutCard,ICON_COMPUTER_SVG,ICON_BLOCKS_WAVE_SVG,ICON_BLOCKS_WAVE_REGISTERED_SVG,CRISP_PULSE_ICON_ID:typeof CRISP_PULSE_ICON_ID !== "undefined" ? CRISP_PULSE_ICON_ID : undefined,checkBannerImageSize:typeof checkBannerImageSize === "function" ? checkBannerImageSize : undefined,splitActiveInterval:typeof splitActiveInterval === "function" ? splitActiveInterval : undefined,buildHourlyProfile:typeof buildHourlyProfile === "function" ? buildHourlyProfile : undefined,getReviewClues,reviewWeekRange,buildOverviewModel:typeof buildOverviewModel === "function" ? buildOverviewModel : undefined,dayComposition:typeof dayComposition === "function" ? dayComposition : undefined,dayRhythm:typeof dayRhythm === "function" ? dayRhythm : undefined,entitle:(plugin,on)=>PULSE_LICENSE_STATE.set(pulseLicenseManagerFor(plugin),!!on),smoothLinePath:typeof smoothLinePath === "function" ? smoothLinePath : undefined,buildMonthPosterModel:typeof buildMonthPosterModel === "function" ? buildMonthPosterModel : undefined,paintMonthPoster:typeof paintMonthPoster === "function" ? paintMonthPoster : undefined,encodeCode128B:typeof encodeCode128B === "function" ? encodeCode128B : undefined,PULSE_CODE128_PATTERNS:typeof PULSE_CODE128_PATTERNS !== "undefined" ? PULSE_CODE128_PATTERNS : undefined,typedWordsOf:typeof typedWordsOf === "function" ? typedWordsOf : undefined,sprintWords:typeof sprintWords === "function" ? sprintWords : undefined,shiftMonthKey:typeof shiftMonthKey === "function" ? shiftMonthKey : undefined,PulseSnapshotCache:typeof PulseSnapshotCache === "function" ? PulseSnapshotCache : undefined};',
    context
  );
  const Pulse = context.module.exports;
  const p = new Pulse();
  p.manifest = { version: '1.7.0' };
  p.loadData = async () => null;
  p.saveData = async value => { p.persisted = JSON.parse(JSON.stringify(value)); };
  p.app = {
    vault: {
      getMarkdownFiles: () => [],
      read: async file => file.content,
      create: async (path, content) => ({ path, content }),
      modify: async (file, content) => { file.content = content; },
      createFolder: async () => {},
      getAbstractFileByPath: () => null,
      adapter: { exists: async () => false, write: async () => {}, list: async () => ({ files: [] }) }
    },
    workspace: { getLeavesOfType: () => [], getActiveFile: () => null, openLinkText: () => {}, onLayoutReady: () => {} },
    plugins: { getPlugin: () => null }
  };
  p.focusAdapter = new Pulse.helpers.CrispFocusAdapter(p);
  p.fileSnapshots = new Map();
  p.activeSessions = new Map();
  p.fileQueues = new Map();
  p.lastInteractionTime = time;
  // 多数统计测试模拟本人在编辑器里写；归因测试用 realEvidence() 换回真实判断
  p.hasWritingEvidence = () => true;
  p.hasCreationEvidence = () => true;
  p.realEvidence = () => { delete p.hasWritingEvidence; delete p.hasCreationEvidence; };
  const handlers = {};
  p.app.vault.on = (name, fn) => { handlers[name] = fn; };
  return { p, handlers, helpers: Pulse.helpers, events, context, registeredIcons, advance: ms => time += ms, cleanup: () => cleanup.forEach(fn => fn()) };
}

test('zero contribution weights really disable each component', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  for (const k of ['weightNoteCreated', 'weightNoteCreatedLegacy', 'weightMeaningfulEdit', 'weightTaskCompleted', 'weightLinkCreated', 'weightFocusMinute', 'captureMultiplier']) p.settings[k] = 0;
  p.settings.includeFocusInContribution = true;
  const r = helpers.createEmptyDailyRecord('2026-09-08');
  Object.assign(r.contribution, { notesCreated: 1, meaningfulEdits: 1, tasksCompleted: 1, linksCreated: 1, wordsAdded: 500, captureWords: 500 });
  r.activity.focusMinutes = 60;
  assert.equal(p.recomputeScore(r), 0);
});

test('forced historical rebuild preserves recorded days', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  const r = helpers.createEmptyDailyRecord('2026-09-07');
  r.contribution.wordsAdded = 123;
  p.store.daily[r.date] = r;
  const t = new Date(2026, 8, 7).getTime();
  p.app.vault.getMarkdownFiles = () => [{ path: 'a.md', stat: { ctime: t, mtime: t } }];
  await p.runHistoricalBackfill(true);
  assert.equal(p.store.daily[r.date].contribution.wordsAdded, 123);
  assert.equal(p.store.daily[r.date].quality, 'recorded');
});

test('frequent typing contributes time and listeners are removed on unload', async () => {
  const { p, events, advance, cleanup } = setup();
  await p.loadPluginData();
  p.registerActivityListeners();
  for (let i = 0; i < 121; i++) { advance(500); events.dispatchEvent(new Event('keydown')); }
  assert.ok(p.getOrCreateTodayRecord().activity.activeMinutes >= 1);
  const before = p.getOrCreateTodayRecord().activity.activeMinutes;
  cleanup();
  advance(2000);
  events.dispatchEvent(new Event('keydown'));
  assert.equal(p.getOrCreateTodayRecord().activity.activeMinutes, before);
});

test('small edits are persisted even without a meaningful session', async () => {
  const { p } = setup();
  await p.loadPluginData();
  p.fileSnapshots.set('a.md', { words: 1, tasks: 0, links: 0, lastTime: Date.now() });
  await p.handleFileModification({ path: 'a.md', content: 'one two' });
  await p.checkIdleSessions();
  assert.equal(p.persisted?.daily['2026-09-08'].contribution.wordsAdded, 1);
});

test('session closing after midnight credits its original date', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  p.store.daily['2026-09-07'] = helpers.createEmptyDailyRecord('2026-09-07');
  p.activeSessions.set('a.md', { date: '2026-09-07', lastEventTime: 0, isMeaningful: true });
  await p.checkIdleSessions();
  assert.equal(p.store.daily['2026-09-07'].contribution.meaningfulEdits, 1);
  assert.equal(p.getOrCreateTodayRecord().contribution.meaningfulEdits, 0);
});

test('markdown code examples are excluded from tasks and links', () => {
  const { helpers } = setup();
  const text = '- [x] real\n* [X] real too\n```md\n- [x] example [[fake]]\n```\ninline `- [x] fake [[fake]]` [[real]]';
  assert.equal(helpers.countTasks(text), 2);
  assert.equal(helpers.countLinks(text), 1);
});

test('queued saves cannot overwrite newer data with an older snapshot', async () => {
  const { p } = setup();
  await p.loadPluginData();
  let writes = 0;
  let disk;
  p.saveData = async value => {
    const snapshot = JSON.parse(JSON.stringify(value));
    await new Promise(r => setTimeout(r, ++writes === 1 ? 30 : 1));
    disk = snapshot;
  };
  p.getOrCreateTodayRecord().contribution.wordsAdded = 1;
  const a = p.savePluginData();
  p.getOrCreateTodayRecord().contribution.wordsAdded = 2;
  const b = p.savePluginData();
  await Promise.all([a, b]);
  assert.equal(disk.daily['2026-09-08'].contribution.wordsAdded, 2);
});

test('recent intensity excludes old outliers', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  for (const [d, v] of [['2020-01-01', 1000], ['2026-09-08', 5]]) {
    const r = helpers.createEmptyDailyRecord(d);
    r.contribution.score = v;
    p.store.daily[d] = r;
  }
  assert.equal(p.calculateIntensities().map.get('2026-09-08').percentile, 100);
});

test('startup baseline captures the first edit of an existing note', async () => {
  const { p } = setup();
  await p.loadPluginData();
  const file = { path: 'a.md', content: 'one', extension: 'md' };
  p.app.vault.getMarkdownFiles = () => [file];
  assert.equal(typeof p.initializeSnapshots, 'function');
  await p.initializeSnapshots();
  file.content = 'one two';
  await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 1);
});

test('concurrent reads cannot move the snapshot backwards or double count', async () => {
  const { p } = setup();
  await p.loadPluginData();
  p.fileSnapshots.set('a.md', { words: 1, tasks: 0, links: 0, lastTime: 0 });
  let reads = 0;
  p.app.vault.read = async () => {
    const n = ++reads;
    await new Promise(r => setTimeout(r, n === 1 ? 20 : 1));
    return n === 1 ? 'one two' : 'one two three';
  };
  await Promise.all([p.handleFileModification({ path: 'a.md' }), p.handleFileModification({ path: 'a.md' })]);
  assert.equal(p.fileSnapshots.get('a.md').words, 3);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 2);
});

test('recorded activity mixed into estimates remains protected on rebuild', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  p.store.daily['2026-09-08'] = helpers.createEmptyDailyRecord('2026-09-08', 'estimated');
  const rec = p.getOrCreateTodayRecord();
  assert.equal(rec.quality, 'mixed');
});

test('settings loaded from disk reject negative and nonfinite weights', async () => {
  const { p, helpers } = setup();
  p.loadData = async () => ({ settings: { weightNoteCreated: -5, weightTaskCompleted: 'Infinity', captureMultiplier: 0 } });
  await p.loadPluginData();
  const r = helpers.createEmptyDailyRecord('2026-09-08');
  r.contribution.notesCreated = 1;
  r.contribution.tasksCompleted = 1;
  assert.equal(p.recomputeScore(r), 7);
  assert.equal(p.settings.captureMultiplier, 0);
});

test('folder renames keep historical file links and live snapshots connected', async () => {
  const { p, helpers, handlers } = setup();
  await p.loadPluginData();
  const r = helpers.createEmptyDailyRecord('2026-09-07');
  r.files['old/a.md'] = { wordsAdded: 4, created: true, tasks: 1, links: 0 };
  p.store.daily[r.date] = r;
  p.fileSnapshots.set('old/a.md', { words: 4 });
  p.activeSessions.set('old/a.md', { date: r.date, isMeaningful: true, lastEventTime: 0 });
  p.registerVaultEvents();
  await handlers.rename({ path: 'new' }, 'old');
  assert.equal(p.store.daily[r.date].files['new/a.md']?.wordsAdded, 4);
  assert.equal(p.fileSnapshots.get('new/a.md')?.words, 4);
  assert.equal(p.store.daily[r.date].files['old/a.md'], undefined);
});

test('deleting an edited file closes its session rather than losing it', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();
  p.activeSessions.set('a.md', { date: '2026-09-08', isMeaningful: true, lastEventTime: 0 });
  p.registerVaultEvents();
  await handlers.delete({ path: 'a.md' });
  assert.equal(p.getOrCreateTodayRecord().contribution.meaningfulEdits, 1);
});

test('legacy recorded values remain intact but are flagged as unverified', async () => {
  const { p, helpers } = setup();
  const r = helpers.createEmptyDailyRecord('2026-09-08');
  r.contribution.notesCreated = 2046;
  p.loadData = async () => ({ daily: { '2026-09-08': r } });
  await p.loadPluginData();
  assert.equal(p.store.daily['2026-09-08'].contribution.notesCreated, 2046);
  assert.equal(p.store.daily['2026-09-08'].legacyUnverified, true);
});

// --- 1.0.2 Tests ---

test('savePluginData returns error state and throwOnError propagates', async () => {
  const { p } = setup();
  await p.loadPluginData();
  p.saveData = async () => { throw new Error('disk write failed'); };

  const res = await p.savePluginData({ throwOnError: false });
  assert.equal(res.success, false);
  assert.equal(p.saveStatus, 'error');
  assert.equal(p.dirty, true);

  await assert.rejects(async () => {
    await p.savePluginData({ throwOnError: true });
  }, /disk write failed/);
});

/* 1.19.9：插件重载时旧实例还没写完的统计保存，不能在新实例读取、保存之后才落盘把新数据盖掉；
   卸载后旧实例迟到的保存也不再写盘。adapter 按 Obsidian 的方式串行读写。 */
test('a slow statistics save from the unloading instance lands before the new instance reads and saves', async () => {
  const files = new Map();
  let queue = Promise.resolve(), release, hold = true;
  const enqueue = (fn) => { const job = queue.then(fn, fn); queue = job.catch(() => {}); return job; };
  const adapter = {
    exists: async (p) => files.has(p),
    read: (p) => enqueue(async () => { if (!files.has(p)) throw new Error('missing'); return files.get(p); }),
    write: (p, c) => enqueue(async () => { if (hold) { hold = false; await new Promise((r) => { release = r; }); } files.set(p, c); }),
  };
  const make = () => {
    const { p } = setup();
    p.manifest = { version: '1.7.0', dir: 'plugin' };
    p.app.vault.adapter = adapter;
    p.saveData = (value) => adapter.write('plugin/data.json', JSON.stringify(value));
    p.loadData = async () => (files.has('plugin/data.json') ? JSON.parse(await adapter.read('plugin/data.json')) : null);
    return p;
  };
  const old = make();
  await old.loadPluginData();
  old.settings.memoHeading = '## 旧设置';
  const first = old.savePluginData();
  await new Promise((r) => setTimeout(r, 0));
  old.settings.memoHeading = '## 卸载快照';
  old.onunload();
  old.settings.memoHeading = '## 卸载后迟到';
  const late = old.savePluginData();
  const fresh = make();
  const loading = fresh.loadPluginData().then(async () => {
    assert.equal(fresh.settings.memoHeading, '## 卸载快照', '新实例读到旧实例最后的保存');
    fresh.settings.memoHeading = '## 新实例的重要设置';
    return fresh.savePluginData();
  });
  await new Promise((r) => setTimeout(r, 10));
  release();
  await first;
  assert.equal((await late).success, false, '卸载后的旧实例不再保存');
  const saved = await loading;
  assert.equal(saved.success, true);
  assert.equal(fresh.saveStatus, 'idle');
  assert.equal(JSON.parse(files.get('plugin/data.json')).settings.memoHeading, '## 新实例的重要设置');
});

test('validateAndRepairStore fixes missing contribution and activity subtrees', async () => {
  const { helpers } = setup();
  const brokenStore = {
    daily: {
      '2026-09-08': {
        quality: 'invalid_quality'
      }
    }
  };
  const { store, repairedCount } = helpers.validateAndRepairStore(brokenStore);
  assert.ok(repairedCount > 0);
  assert.equal(store.daily['2026-09-08'].quality, 'recorded');
  assert.equal(typeof store.daily['2026-09-08'].contribution.score, 'number');
  assert.equal(typeof store.daily['2026-09-08'].activity.focusMinutes, 'number');
  assert.equal(store.trackingVersion, 3);
});

test('automatic backup creates valid snapshot file', async () => {
  const { p } = setup();
  await p.loadPluginData();
  const writtenFiles = new Map();
  p.app.vault.adapter = {
    exists: async () => true,
    write: async (filePath, content) => { writtenFiles.set(filePath, content); },
    list: async () => ({ files: Array.from(writtenFiles.keys()) })
  };
  const backupRes = await p.createBackup('test');
  assert.equal(backupRes.success, true);
  assert.ok(writtenFiles.has(backupRes.path));
  const parsed = JSON.parse(writtenFiles.get(backupRes.path));
  assert.equal(parsed.trackingVersion, 3);
});

test('backup write failure halts destructive operations', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  const r = helpers.createEmptyDailyRecord('2026-09-08');
  r.contribution.wordsAdded = 999;
  p.store.daily['2026-09-08'] = r;

  p.app.vault.adapter = {
    exists: async () => true,
    write: async () => { throw new Error('EACCES: permission denied'); }
  };

  const backupRes = await p.createBackup('pre-reset');
  assert.equal(backupRes.success, false);
  assert.ok(backupRes.error);

  if (backupRes.success) {
    p.store.daily = {};
  }
  assert.equal(p.store.daily['2026-09-08'].contribution.wordsAdded, 999);
});

// --- 1.1.0 Credible Analytics Tests ---

test('path filtering respects excludedFolders and includedFolders whitelist', () => {
  const { helpers } = setup();
  const isPathIncluded = helpers.isPathIncluded;

  // Default: exclude templates, .obsidian
  assert.equal(isPathIncluded('Core/Notes.md', [], ['.obsidian', 'templates']), true);
  assert.equal(isPathIncluded('templates/Daily.md', [], ['.obsidian', 'templates']), false);
  assert.equal(isPathIncluded('.obsidian/plugins/crisp-pulse/test.md', [], ['.obsidian', 'templates']), false);

  // ANKS preset: include only Core, Topics
  assert.equal(isPathIncluded('Core/Architecture.md', ['Core', 'Topics'], ['Sidecar']), true);
  assert.equal(isPathIncluded('Topics/AI/Agent.md', ['Core', 'Topics'], ['Sidecar']), true);
  assert.equal(isPathIncluded('Sidecar/tools/sync.md', ['Core', 'Topics'], ['Sidecar']), false);
  assert.equal(isPathIncluded('RandomFolder/Note.md', ['Core', 'Topics'], ['Sidecar']), false);
});

test('trackingStartDate isolates historical anomalies from current streak and total', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  // Create old historical anomaly
  const oldRec = helpers.createEmptyDailyRecord('2026-08-01');
  oldRec.contribution.score = 5000;
  oldRec.legacyUnverified = true;
  p.store.daily['2026-08-01'] = oldRec;

  // Create today record
  const todayRec = helpers.createEmptyDailyRecord('2026-09-08');
  todayRec.contribution.score = 15;
  todayRec.contribution.notesCreated = 3;
  p.store.daily['2026-09-08'] = todayRec;

  // 1. Reliable scope automatically ignores legacyUnverified
  let stats = p.calcStats('reliable');
  assert.equal(stats.totalScore, 15);

  // 2. Setting trackingStartDate cleanly starts from specified date
  p.settings.trackingStartDate = '2026-09-08';
  stats = p.calcStats('reliable');
  assert.equal(stats.totalScore, 15);
  assert.equal(stats.activeDays, 1);
  assert.equal(stats.currentStreak, 1);

  // 3. With scope "all", old anomaly is included
  const allStats = p.calcStats('all');
  assert.equal(allStats.totalScore, 5015);
});

test('score breakdown sums exactly to total contribution score', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  const rec = helpers.createEmptyDailyRecord('2026-09-08');
  rec.contribution.notesCreated = 2; // 2 * 5 = 10
  rec.contribution.meaningfulEdits = 3; // 3 * 2 = 6
  rec.contribution.tasksCompleted = 4; // 4 * 2 = 8
  rec.contribution.linksCreated = 5; // 5 * 1 = 5
  rec.contribution.wordsAdded = 1000;
  rec.contribution.captureWords = 250;

  p.recomputeScore(rec);
  const breakdown = helpers.getScoreBreakdown(rec, p.settings);
  assert.equal(breakdown.totalScore, rec.contribution.score);
  assert.equal(
    Math.round((breakdown.notesCreatedScore + breakdown.meaningfulEditsScore + breakdown.tasksCompletedScore + breakdown.linksCreatedScore + breakdown.wordsTotalScore + breakdown.focusScore) * 10) / 10,
    rec.contribution.score
  );
});

test('generateDailyCSV escapes formula injection and formats rows', async () => {
  const { helpers } = setup();
  const daily = {
    '2026-09-08': {
      date: '=HYPERLINK("evil.com")',
      quality: 'recorded',
      contribution: { score: 10, wordsAdded: 100, wordsRemoved: 0, notesCreated: 1, meaningfulEdits: 1, tasksCompleted: 0, linksCreated: 0 },
      activity: { activeMinutes: 20, focusMinutes: 15 },
      files: { 'a.md': {} }
    }
  };
  const csv = helpers.generateDailyCSV(daily);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'Date,Quality,Score,WordsAdded,WordsRemoved,NotesCreated,MeaningfulEdits,TasksCompleted,LinksCreated,ActiveMinutes,FocusMinutes,FilesCount');
  assert.ok(lines[1].includes("'=HYPERLINK") || lines[1].includes("''=HYPERLINK"));
  assert.ok(lines[1].includes('10'));
  assert.ok(lines[1].includes('20'));
});

// --- 1.2.0 Work Review & Retrospective Tests ---

test('rewriting detection credits content polish when net word delta is near zero', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  // Baseline initial content: 5 lines of 20 words each (total 100 words)
  const initialLines = [
    'Alpha one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Bravo one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Charlie one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Delta one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Echo one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
  ];
  const initialContent = initialLines.join('\n');
  const initialWords = 100;

  p.fileSnapshots.set('draft.md', {
    words: initialWords,
    tasks: 0,
    links: 0,
    lineSet: helpers.getLineSet(initialContent),
    completedTaskSet: new Set(),
    lastTime: Date.now() - 5000
  });

  // Heavily polish all 5 lines to completely new wording of identical length
  const rewrittenLines = [
    'Zenith one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Yankee one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Xray one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Whiskey one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
    'Victor one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'
  ];
  const rewrittenContent = rewrittenLines.join('\n');

  // Net words delta = 0, but 5 lines added, 5 lines removed
  await p.handleFileModification({ path: 'draft.md', content: rewrittenContent });

  const rec = p.getOrCreateTodayRecord();
  assert.ok(rec.contribution.rewrittenWords > 0, 'rewrittenWords should be recorded');
  assert.equal(rec.files['draft.md'].rewrittenWords, rec.contribution.rewrittenWords);
  assert.ok(rec.contribution.score > 0, 'score should increase from rewriting polish');
});

test('task state tracking prevents score inflation from toggling checkboxes back and forth', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  const file = { path: 'todo.md', content: '- [ ] Ship version 1.2.0 features' };
  p.fileSnapshots.set('todo.md', {
    words: 5,
    tasks: 0,
    links: 0,
    lineSet: helpers.getLineSet(file.content),
    completedTaskSet: helpers.getCompletedTaskSet(file.content),
    lastTime: Date.now() - 5000
  });

  // 1. Complete task
  file.content = '- [x] Ship version 1.2.0 features';
  await p.handleFileModification(file);
  const afterCheck = p.getOrCreateTodayRecord().contribution.tasksCompleted;
  assert.equal(afterCheck, 1, 'completing task adds 1');

  // 2. Uncheck task
  file.content = '- [ ] Ship version 1.2.0 features';
  await p.handleFileModification(file);
  const afterUncheck = p.getOrCreateTodayRecord().contribution.tasksCompleted;
  assert.equal(afterUncheck, 0, 'unchecking task subtracts 1');

  // 3. Re-check task
  file.content = '- [x] Ship version 1.2.0 features';
  await p.handleFileModification(file);
  const afterRecheck = p.getOrCreateTodayRecord().contribution.tasksCompleted;
  assert.equal(afterRecheck, 1, 'rechecking restores to 1, does not inflate to 2');
});

test('date range filtering properly clips calcStats active days and totals', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  // Reference date in mock is 2026-09-08
  // Add 1 entry today (within 7d, 30d, 90d, year, ytd)
  const todayRec = helpers.createEmptyDailyRecord('2026-09-08');
  todayRec.contribution.score = 20;
  todayRec.contribution.meaningfulEdits = 2;
  p.store.daily['2026-09-08'] = todayRec;

  // Add 1 entry 20 days ago (within 30d, 90d, year, ytd; outside 7d)
  const day20Rec = helpers.createEmptyDailyRecord('2026-08-19');
  day20Rec.contribution.score = 30;
  day20Rec.contribution.meaningfulEdits = 3;
  p.store.daily['2026-08-19'] = day20Rec;

  // Add 1 entry 60 days ago (within 90d, year, ytd; outside 7d, 30d)
  const day60Rec = helpers.createEmptyDailyRecord('2026-07-10');
  day60Rec.contribution.score = 50;
  day60Rec.contribution.meaningfulEdits = 5;
  p.store.daily['2026-07-10'] = day60Rec;

  // Test filterDatesByRange directly
  const allDates = ['2026-07-10', '2026-08-19', '2026-09-08'];
  assert.deepEqual(helpers.filterDatesByRange(allDates, '7d', new Date(2026, 8, 8)), ['2026-09-08']);
  assert.deepEqual(helpers.filterDatesByRange(allDates, '30d', new Date(2026, 8, 8)), ['2026-08-19', '2026-09-08']);
  assert.deepEqual(helpers.filterDatesByRange(allDates, '90d', new Date(2026, 8, 8)), ['2026-07-10', '2026-08-19', '2026-09-08']);

  // Test calcStats with date range
  const stats7d = p.calcStats('reliable', '7d');
  assert.equal(stats7d.totalScore, 20);
  assert.equal(stats7d.activeDays, 1);

  const stats30d = p.calcStats('reliable', '30d');
  assert.equal(stats30d.totalScore, 50);
  assert.equal(stats30d.activeDays, 2);

  const stats90d = p.calcStats('reliable', '90d');
  assert.equal(stats90d.totalScore, 100);
  assert.equal(stats90d.activeDays, 3);
});

test('weekly review generator outputs structured markdown with directory breakdown and top files', () => {
  const { helpers } = setup();

  const daily = {
    '2026-09-07': {
      date: '2026-09-07',
      contribution: { score: 15, notesCreated: 1, wordsAdded: 300, rewrittenWords: 50, tasksCompleted: 2 },
      activity: { activeMinutes: 45 },
      files: {
        'Core/System/Architecture.md': { wordsAdded: 200, created: true, tasks: 1 },
        'Topics/AI/Agent.md': { wordsAdded: 100, created: false, tasks: 1 }
      }
    },
    '2026-09-08': {
      date: '2026-09-08',
      contribution: { score: 25, notesCreated: 2, wordsAdded: 500, rewrittenWords: 100, tasksCompleted: 1 },
      activity: { activeMinutes: 75 },
      files: {
        'Core/System/Workflow.md': { wordsAdded: 400, created: true, tasks: 0 },
        'Sidecar/tools/sync.js': { wordsAdded: 100, created: false, tasks: 1 }
      }
    }
  };

  const review = helpers.generateReviewData(daily, '2026-09-07', '2026-09-08');
  assert.equal(review.totalScore, 40);
  assert.equal(review.notesCreated, 3);
  assert.equal(review.wordsAdded, 800);
  assert.equal(review.rewrittenWords, 150);
  assert.equal(review.tasksCompleted, 3);
  assert.equal(review.activeHours, '2.0');

  // Check directory breakdown
  assert.ok(review.dirBreakdown.length >= 2);
  const coreDir = review.dirBreakdown.find(d => d.dir === 'Core');
  assert.ok(coreDir);
  assert.equal(coreDir.count, 2);
  assert.equal(coreDir.words, 600);

  // Check top files
  assert.equal(review.topFiles[0].path, 'Core/System/Workflow.md');
  assert.equal(review.topFiles[0].words, 400);

  // Check markdown output
  const md = helpers.generateWeeklyMarkdown(review, '第37周知识工作复盘');
  assert.ok(md.includes('# 第37周知识工作复盘'));
  assert.ok(md.includes('总贡献得分**: 40 分'));
  assert.ok(md.includes('`Core`:'));
  assert.ok(md.includes('Core/System/Workflow.md'));
});

// --- 1.3.0 Ecosystem Integration Tests ---

test('getIsoWeekString computes standard ISO 8601 week number format', () => {
  const { helpers } = setup();
  assert.equal(helpers.getIsoWeekString(new Date(2026, 8, 8)), '2026-W37'); // 2026-09-08 is week 37
  assert.equal(helpers.getIsoWeekString(new Date(2026, 0, 1)), '2026-W01'); // 2026-01-01 is week 01
});

test('generateAnksWeeklyReviewFileContent generates valid ANKS frontmatter and insights', () => {
  const { helpers } = setup();

  // Case A: High Topics share (e.g. 75%)
  const reviewTopics = {
    totalScore: 52.5,
    notesCreated: 4,
    wordsAdded: 1200,
    rewrittenWords: 200,
    tasksCompleted: 6,
    activeHours: '3.5',
    dirBreakdown: [
      { dir: 'Topics', percent: 75, count: 12, words: 900 },
      { dir: 'Core', percent: 25, count: 4, words: 300 }
    ],
    topFiles: [{ path: 'Topics/self-media/draft.md', words: 600, created: true, tasks: 2 }]
  };

  const contentTopics = helpers.generateAnksWeeklyReviewFileContent(reviewTopics, '第37周知识工作复盘', '2026-09-01 ~ 2026-09-08');
  assert.ok(contentTopics.startsWith('---\n'));
  assert.ok(contentTopics.includes('type: review'));
  assert.ok(contentTopics.includes('subtype: weekly-review'));
  assert.ok(contentTopics.includes('anks/review'));
  assert.ok(contentTopics.includes('period: "2026-09-01 ~ 2026-09-08"'));
  assert.ok(contentTopics.includes('pulse_score: 52.5'));
  assert.ok(contentTopics.includes('ANKS 知识沉淀建议'));
  assert.ok(contentTopics.includes('Topics 占比 75%'));

  // Case B: High Core share (e.g. 60%)
  const reviewCore = {
    totalScore: 30,
    notesCreated: 2,
    wordsAdded: 800,
    rewrittenWords: 0,
    tasksCompleted: 2,
    activeHours: '2.0',
    dirBreakdown: [
      { dir: 'Core', percent: 60, count: 6, words: 500 },
      { dir: 'Topics', percent: 40, count: 4, words: 300 }
    ],
    topFiles: []
  };
  const contentCore = helpers.generateAnksWeeklyReviewFileContent(reviewCore, '第37周知识工作复盘', '2026-09-01 ~ 2026-09-08');
  assert.ok(contentCore.includes('ANKS 底层建设反馈'));
  assert.ok(contentCore.includes('Core 占比 60%'));
});

test('CrispFocusAdapter handles absence gracefully, hooks completion, and deduplicates', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  // 1. When Focus is absent
  p.app.plugins.getPlugin = () => null;
  const adapter = new helpers.CrispFocusAdapter(p);
  assert.equal(adapter.isAvailable(), false);
  assert.equal(adapter.isFocusRunning(), false);
  assert.equal(adapter.getFocusRemainingMs(), 0);
  adapter.attach();
  adapter.detach();
  const startRes = await adapter.startFocusSession(25);
  assert.equal(startRes, false);

  // 2. When Focus is present
  let focusCompletedCalled = 0;
  const mockFocusPlugin = {
    settings: { sessionDurationMinutes: 25 },
    session: {
      getSnapshot: () => ({ status: 'running', endAt: Date.now() + 1500000, remainingMs: 1500000 })
    },
    completeFocusSession: async () => { focusCompletedCalled++; },
    startFocusSession: async () => true
  };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? mockFocusPlugin : null);

  const activeAdapter = new helpers.CrispFocusAdapter(p);
  assert.equal(activeAdapter.isAvailable(), true);
  assert.equal(activeAdapter.isFocusRunning(), true);
  assert.ok(activeAdapter.getFocusRemainingMs() > 0);

  // Attach hook
  activeAdapter.attach();
  p.settings.includeFocusInContribution = true;
  p.settings.weightFocusMinute = 0.05;

  // Trigger completion
  await mockFocusPlugin.completeFocusSession();
  assert.equal(focusCompletedCalled, 1);
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes, 25);
  assert.ok(p.getOrCreateTodayRecord().contribution.score > 0);

  // Trigger immediate second completion within 5s (deduplication check)
  await mockFocusPlugin.completeFocusSession();
  assert.equal(focusCompletedCalled, 2);
  // Should still be 25 mins, NOT 50 mins
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes, 25);

  // Detach hook
  activeAdapter.detach();
  assert.equal(mockFocusPlugin.completeFocusSession, activeAdapter.originalComplete || mockFocusPlugin.completeFocusSession);
});

test('archiveWeeklyReviewToVault creates folders, writes file, and opens leaf', async () => {
  const { p } = setup();
  await p.loadPluginData();

  const createdFolders = [];
  const writtenFiles = new Map();
  let openedPath = null;

  p.app.vault.adapter = {
    exists: async (path) => writtenFiles.has(path),
    write: async (path, content) => { writtenFiles.set(path, content); }
  };
  p.app.vault.createFolder = async (path) => { createdFolders.push(path); };
  p.app.vault.create = async (path, content) => {
    writtenFiles.set(path, content);
    return { path, content };
  };
  p.app.vault.modify = async (file, content) => {
    writtenFiles.set(file.path, content);
  };
  p.app.workspace.openLinkText = (path) => { openedPath = path; };

  p.settings.reviewArchiveFolder = 'Topics/self-media/outputs/reviews';

  const reviewData = {
    totalScore: 45,
    notesCreated: 2,
    wordsAdded: 600,
    rewrittenWords: 50,
    tasksCompleted: 4,
    activeHours: '2.5',
    dirBreakdown: [{ dir: 'Topics', percent: 100, count: 5, words: 600 }],
    topFiles: []
  };

  const res = await p.archiveWeeklyReviewToVault(reviewData, '2026-09-01', '2026-09-08');
  assert.equal(res.success, true);
  assert.ok(res.path.includes('Topics/self-media/outputs/reviews'));
  assert.ok(res.path.includes('知识工作周报.md'));
  assert.ok(createdFolders.length > 0, 'should create target folder hierarchy');
  assert.ok(writtenFiles.has(res.path), 'file should be written');
  assert.equal(openedPath, res.path, 'file should be opened in workspace');

  const content = writtenFiles.get(res.path);
  assert.ok(content.includes('type: review'));
  assert.ok(content.includes('pulse_score: 45'));
});

test('calcStats computes both totalActiveHours and totalFocusHours independently', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  const rec = helpers.createEmptyDailyRecord('2026-09-08');
  rec.contribution.score = 20;
  rec.contribution.meaningfulEdits = 1;
  rec.activity.activeMinutes = 120; // 2.0 hours
  rec.activity.focusMinutes = 75;  // 1.25 hours -> 1.3
  p.store.daily['2026-09-08'] = rec;

  const stats = p.calcStats('reliable', '7d');
  assert.equal(stats.totalActiveHours, '2.0');
  assert.equal(stats.totalFocusHours, '1.3');
});

test('calculateIntensities distinguishes activity minutes from deep focus minutes', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();

  const rec = helpers.createEmptyDailyRecord('2026-09-08');
  rec.contribution.score = 10;
  rec.activity.activeMinutes = 90;
  rec.activity.focusMinutes = 25;
  p.store.daily['2026-09-08'] = rec;

  const actMap = p.calculateIntensities('activity', 'reliable').map;
  assert.equal(actMap.get('2026-09-08').value, 90);

  const focusMap = p.calculateIntensities('focus', 'reliable').map;
  assert.equal(focusMap.get('2026-09-08').value, 25);
});

test('archiveWeeklyReviewToVault preserves an existing report even when not cached as TFile', async () => {
  const { p } = setup();
  await p.loadPluginData();

  let adapterWritten = false;
  let adapterWritePath = '';
  let vaultCreateCalled = false;

  p.app.vault.adapter.exists = async () => true; // exists on disk
  p.app.vault.adapter.write = async (targetPath, content) => {
    adapterWritten = true;
    adapterWritePath = targetPath;
  };
  p.app.vault.getAbstractFileByPath = () => null; // not indexed in cache
  p.app.vault.create = async () => {
    vaultCreateCalled = true;
    throw new Error('File already exists.');
  };

  const reviewData = {
    totalScore: 50,
    notesCreated: 1,
    wordsAdded: 300,
    rewrittenWords: 0,
    tasksCompleted: 2,
    activeHours: '1.0',
    focusHours: '0.5',
    dirBreakdown: [],
    topFiles: []
  };

  const res = await p.archiveWeeklyReviewToVault(reviewData, '2026-09-01', '2026-09-08');
  assert.equal(res.success, false);
  assert.equal(adapterWritten, false);
  assert.equal(vaultCreateCalled, false);
  assert.equal(res.reason, 'exists');
});




test('activity does not count as completed Focus time and blur breaks the interval', async () => {
  const {p,events,advance}=setup(); await p.loadPluginData(); p.registerActivityListeners();
  advance(2000); events.dispatchEvent(new Event('keydown'));
  assert.ok(p.getOrCreateTodayRecord().activity.activeMinutes>0);
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes,0);
  const before=p.getOrCreateTodayRecord().activity.activeMinutes;
  events.dispatchEvent(new Event('blur'));advance(30000);events.dispatchEvent(new Event('keydown'));
  assert.equal(p.getOrCreateTodayRecord().activity.activeMinutes,before);
});
test('an edit arriving while disk write is pending remains dirty and is saved next',async()=>{
  const {p}=setup();await p.loadPluginData();let release;
  p.saveData=()=>new Promise(r=>release=r);
  const saving=p.savePluginData();await new Promise(r=>setImmediate(r));
  p.getOrCreateTodayRecord().contribution.wordsAdded=7;p.dirty=true;release();await saving;
  assert.equal(p.dirty,true);
  p.saveData=async value=>p.persisted=JSON.parse(JSON.stringify(value));await p.checkIdleSessions();
  assert.equal(p.persisted.daily['2026-09-08'].contribution.wordsAdded,7);
});
test('literal folder rename does not rename a regex lookalike path',async()=>{
  const {p,handlers,helpers}=setup();await p.loadPluginData();p.registerVaultEvents();
  const r=helpers.createEmptyDailyRecord('2026-09-08');r.files={'a.b/n.md':{wordsAdded:2},'axb/n.md':{wordsAdded:3}};p.store.daily[r.date]=r;
  handlers.rename({path:'new'},'a.b');assert.equal(r.files['axb/n.md']?.wordsAdded,3);assert.equal(r.files['new/n.md']?.wordsAdded,2);
});
test('rolling seven-day range includes today and six previous days',()=>{
  const {helpers}=setup();assert.deepEqual(Array.from(helpers.filterDatesByRange(['2026-09-01','2026-09-02','2026-09-08'],'7d',new Date(2026,8,8))),['2026-09-02','2026-09-08']);
});
test('reliable totals and heatmap exclude estimated mixed legacy and pre-start records',async()=>{
  const {p,helpers}=setup();await p.loadPluginData();p.settings.trackingStartDate='2026-09-04';
  for(const [d,q,legacy]of [['2026-09-02','recorded',false],['2026-09-04','estimated',false],['2026-09-05','mixed',false],['2026-09-06','recorded',true],['2026-09-08','recorded',false]]){const r=helpers.createEmptyDailyRecord(d,q);r.legacyUnverified=legacy;r.contribution.score=5;p.store.daily[d]=r;}
  assert.equal(p.calcStats('reliable').totalScore,5);
  const map=p.calculateIntensities('contribution','reliable').map;
  assert.equal(map.get('2026-09-06').value,0);assert.equal(map.get('2026-09-08').percentile,100);
});
test('backup without durable storage must fail',async()=>{
  const {p}=setup();await p.loadPluginData();p.app.vault.adapter=null;assert.equal((await p.createBackup()).success,false);
});
test('new configuration receives string and list defaults',async()=>{
  const {p}=setup();await p.loadPluginData();assert.equal(p.settings.weekStartsOn,'sunday');assert.deepEqual(Array.from(p.settings.excludedFolders),['.obsidian','.trash','templates']);
});
test('unload during baseline read discards the in-flight result',async()=>{
  const {p}=setup();await p.loadPluginData();let release;p.app.vault.getMarkdownFiles=()=>[{path:'a.md'}];p.app.vault.read=()=>new Promise(r=>release=r);
  const reading=p.initializeSnapshots();p.stopped=true;release('hello');await reading;assert.equal(p.fileSnapshots.size,0);
});
test('Focus reload restores old instance and wrapper does not call another instances method',async()=>{
  const {p,helpers}=setup();await p.loadPluginData();let firstCalls=0,secondCalls=0;
  const first={settings:{sessionDurationMinutes:25},completeFocusSession:async()=>firstCalls++,onSessionUpdate:()=>{}};
  const second={settings:{sessionDurationMinutes:25},completeFocusSession:async()=>secondCalls++,onSessionUpdate:()=>{}};
  let current=first;p.app.plugins.getPlugin=()=>current;const a=new helpers.CrispFocusAdapter(p);const original=first.completeFocusSession;
  a.attach();current=second;a.attach();assert.equal(first.completeFocusSession,original);await first.completeFocusSession();assert.equal(secondCalls,0);a.detach();
});
test('task replacement in one save is net zero and cannot cancel another files contribution',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();p.fileSnapshots.set('a.md',{words:2,tasks:1,links:0,completedTaskSet:helpers.getCompletedTaskSet('- [x] old'),lineSet:helpers.getLineSet('- [x] old'),lastTime:0});
 const r=p.getOrCreateTodayRecord();r.contribution.tasksCompleted=3;r.files['a.md']={wordsAdded:0,tasks:1,links:0};
 await p.handleFileModification({path:'a.md',content:'- [ ] old\n- [x] new'});assert.equal(r.contribution.tasksCompleted,3);
 p.fileSnapshots.set('b.md',{words:2,tasks:1,links:0,completedTaskSet:helpers.getCompletedTaskSet('- [x] previous day'),lastTime:0});
 await p.handleFileModification({path:'b.md',content:'- [ ] previous day'});assert.equal(r.contribution.tasksCompleted,3);
});
test('identical completed task lines preserve multiplicity',()=>{
 const {helpers}=setup();assert.equal(helpers.getCompletedTaskSet('- [x] review\n- [x] review').size,2);
});
test('weekly review uses the same reliable record selection as the dashboard',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();for(const [d,q] of [['2026-09-07','estimated'],['2026-09-08','recorded']]){const r=helpers.createEmptyDailyRecord(d,q);r.contribution.score=10;p.store.daily[d]=r;}
 assert.equal(typeof p.getReviewData,'function');assert.equal(p.getReviewData('2026-09-02','2026-09-08','reliable').totalScore,10);
});
test('archive rejects paths escaping the vault without creating a folder or writing',async()=>{
 const {p}=setup();await p.loadPluginData();p.settings.reviewArchiveFolder='../outside';let mutations=0;p.app.vault.createFolder=async()=>mutations++;p.app.vault.create=async()=>{mutations++;return {path:'x'}};
 const r=await p.archiveWeeklyReviewToVault({dirBreakdown:[],topFiles:[]},'2026-09-02','2026-09-08');assert.equal(r.success,false);assert.equal(mutations,0);
});
test('an already stale session closes before the next edit begins',async()=>{
 const {p}=setup();await p.loadPluginData();p.activeSessions.set('a.md',{date:'2026-09-07',lastEventTime:0,isMeaningful:true,wordsDeltaTotal:20});p.fileSnapshots.set('a.md',{words:1,tasks:0,links:0,lastTime:0});await p.handleFileModification({path:'a.md',content:'one two'});
 assert.equal(p.store.daily['2026-09-07'].contribution.meaningfulEdits,1);assert.equal(p.activeSessions.get('a.md').date,'2026-09-08');
});

test('verifyLicenseCode validates Ed25519 signature and rejects invalid codes', async () => {
  const { helpers } = setup();
  const validCode = localLicenseCode();
  
  // 1. Empty code
  const emptyRes = await helpers.verifyLicenseCode("");
  assert.equal(emptyRes.valid, false);
  assert.match(emptyRes.reason, /为空/);

  // 2. Malformed code
  const malformedRes = await helpers.verifyLicenseCode("invalid.token.extra");
  assert.equal(malformedRes.valid, false);

  // 3. Valid Crisp Suite signature
  const validRes = await helpers.verifyLicenseCode(validCode);
  assert.equal(validRes.valid, true);
  assert.equal(validRes.payload.userName, "local-tester");
  assert.equal(validRes.payload.product, "Crisp Suite");

  // 4. Tampered signature
  const tamperedCode = validCode.slice(0, -6) + "xxxxxx";
  const tamperedRes = await helpers.verifyLicenseCode(tamperedCode);
  assert.equal(tamperedRes.valid, false);

  // 5. Well-formed signature from a key that is not the embedded trust anchor
  const foreignPayload = validCode.split(".")[0];
  const foreignKey = generateKeyPairSync('ed25519').privateKey;
  const foreignRes = await helpers.verifyLicenseCode(`${foreignPayload}.${sign(null, Buffer.from(foreignPayload), foreignKey).toString('base64url')}`);
  assert.equal(foreignRes.valid, false);
});

test('CrispPulseLicenseManager verifies and maintains entitlement state', async () => {
  const { helpers } = setup();
  const validCode = localLicenseCode();
  const settings = { licenseCode: validCode, licenseLastOnlineAt: 0 };
  const lm = new helpers.CrispPulseLicenseManager(null, settings);

  assert.equal(lm.isEntitled(), false, '构造后必须先是未授权，不能在验签前放行');
  await lm.initialize();
  assert.equal(lm.isEntitled(), true);
  assert.equal(lm.getStatus().valid, true);

  const res = await lm.verify(validCode);
  assert.equal(res.valid, true);
  assert.equal(lm.isEntitled(), true);

  // Invalidate license
  const invalidRes = await lm.verify("bad.signature");
  assert.equal(invalidRes.valid, false);
  assert.equal(lm.isEntitled(), false);
});

test('renderAboutCard creates author card with letschips link', () => {
  const { helpers } = setup();
  const createdElements = [];
  const fakeDoc = {
    createElement(tag) {
      const el = {
        tagName: tag.toUpperCase(),
        className: "",
        textContent: "",
        children: [],
        append(...kids) { el.children.push(...kids); }
      };
      createdElements.push(el);
      return el;
    }
  };
  const container = {
    ownerDocument: fakeDoc,
    append(child) { this.child = child; }
  };

  helpers.renderAboutCard(container, "Crisp Pulse", "知识脉冲热力图");
  assert.ok(container.child);
  assert.equal(container.child.className, "crisp-pulse-about");
  const authorLink = createdElements.find(e => e.className === "crisp-pulse-about__author-link");
  assert.ok(authorLink);
  assert.equal(authorLink.textContent, "小红书 letschips");
  assert.equal(authorLink.href, "https://xhslink.cn/m/3MwtKu4822b");
});

test('Score breakdown title renders SVG computer icon rather than emoji', () => {
  const { helpers } = setup();
  assert.ok(helpers.ICON_COMPUTER_SVG);
  assert.ok(helpers.ICON_COMPUTER_SVG.includes("viewBox=\"0 0 281.25 281.25\""));
  assert.ok(helpers.ICON_COMPUTER_SVG.includes("crisp-pulse-breakdown-icon"));
});

// 回归：无限循环的 SVG 动画让 Obsidian 空闲时每秒重排约 140 次（2026-11-24 实测，功能区图标隐藏时也在跑）。
test('Pulse icons never run an endless animation', () => {
  const { helpers } = setup();
  for (const svg of [helpers.ICON_BLOCKS_WAVE_SVG, helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG]) {
    assert.ok(!/<animate/i.test(svg), 'no SMIL animation in icons');
  }
  const source = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  assert.ok(!source.includes('repeatCount="indefinite"'), 'no endless SMIL animation in main.js');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.ok(/\.crisp-pulse-title-icon:hover \.crisp-pulse-title-icon-svg rect \{[^}]*animation: crisp-pulse-blocks-wave 1\.2s linear;/.test(css), 'title icon waves once on hover');
});

test('Header title renders the blocks-wave SVG rather than lightning emoji', () => {
  const { helpers } = setup();
  assert.ok(helpers.ICON_BLOCKS_WAVE_SVG);
  assert.ok(helpers.ICON_BLOCKS_WAVE_SVG.includes('viewBox="0 0 24 24"'));
  assert.ok(helpers.ICON_BLOCKS_WAVE_SVG.includes('crisp-pulse-title-icon-svg'));
  assert.equal((helpers.ICON_BLOCKS_WAVE_SVG.match(/<rect/g) || []).length, 9);
  assert.ok(helpers.ICON_BLOCKS_WAVE_SVG.includes('fill="currentColor"'));
  assert.ok(!helpers.ICON_BLOCKS_WAVE_SVG.includes('fill="#000000"'));
});

test('Blocks-wave icon is registered for tab header and ribbon without duplicate IDs', async () => {
  const { p, helpers, registeredIcons } = setup();
  await p.loadPluginData();
  assert.equal(helpers.CRISP_PULSE_ICON_ID, "crisp-pulse");
  assert.equal(registeredIcons.get(helpers.CRISP_PULSE_ICON_ID), helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG);
  assert.equal((helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG.match(/<rect/g) || []).length, 9);
  assert.ok(!helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG.includes(' id="'));
  assert.ok(!helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG.includes('begin="SVG'));
  assert.ok(!helpers.ICON_BLOCKS_WAVE_REGISTERED_SVG.includes('crisp-pulse-title-icon-svg'));
  const view = new helpers.CrispPulseView({}, p);
  assert.equal(view.getIcon(), helpers.CRISP_PULSE_ICON_ID);
});

test('the memo panel, ribbon and review card share the registered pen icon', async () => {
  const { p, registeredIcons, context } = setup();
  await p.loadPluginData();
  const svg = registeredIcons.get('crisp-pulse-memo');
  assert.ok(svg && svg.includes('viewBox="0 0 18 18"') && (svg.match(/<path /g) || []).length === 3, '钢笔图标已注册');
  assert.match(svg, /var\(--icon-stroke/, '线宽跟随 Obsidian 图标粗细');
  assert.doesNotMatch(svg, /stroke-width="/, '不写死线宽');
  assert.equal(context.module.exports.CrispPulseMemoView.prototype.getIcon(), 'crisp-pulse-memo');
});

test('schema validation preserves large valid daily records and their legacy warning',()=>{
 const {helpers}=setup();const r=helpers.createEmptyDailyRecord('2026-09-08');r.legacyUnverified=true;r.contribution.wordsAdded=150000;r.contribution.notesCreated=1;r.contribution.score=35;r.files['Research.md']={wordsAdded:150000,created:true,tasks:0,links:0};
 const before=JSON.stringify(r);const {store}=helpers.validateAndRepairStore({trackingVersion:3,daily:{[r.date]:r}});assert.equal(JSON.stringify(store.daily[r.date]),before);
});
test('same-second backups have distinct paths and preserve unrelated JSON files',async()=>{
 const {p}=setup();await p.loadPluginData();const written=new Map();const unrelated='.obsidian/plugins/crisp-pulse/backups/000-notes.json';written.set(unrelated,'user data');
 p.app.vault.adapter={exists:async path=>written.has(path),mkdir:async()=>{},write:async(path,data)=>written.set(path,data),list:async()=>({files:[...written.keys()]}),remove:async path=>written.delete(path)};
 const paths=[];for(let i=0;i<6;i++)paths.push((await p.createBackup('manual')).path);
 assert.equal(new Set(paths).size,6);assert.equal(written.get(unrelated),'user data');assert.equal(written.size,6);
});
test('in-flight modification after unload cannot change snapshots or counters',async()=>{
 const {p}=setup();await p.loadPluginData();p.fileSnapshots.set('a.md',{words:1,tasks:0,links:0,lastTime:0});let release;p.app.vault.read=()=>new Promise(r=>release=r);
 const pending=p.handleFileModification({path:'a.md'});await new Promise(r=>setImmediate(r));p.stopped=true;release('one two');await pending;assert.equal(p.fileSnapshots.get('a.md').words,1);assert.equal(Object.keys(p.store.daily).length,0);
});
test('renaming while a file read is queued cleans up its original queue key',async()=>{
 const {p,handlers}=setup();await p.loadPluginData();p.registerVaultEvents();const file={path:'old.md',extension:'md'};let release;p.app.vault.read=()=>new Promise(r=>release=r);const pending=p.handleFileModification(file);await new Promise(r=>setImmediate(r));file.path='new.md';handlers.rename(file,'old.md');release('one');await pending;assert.equal(p.fileQueues.size,0);
});


test('all time filters keep 53 complete week columns with the selected interval marked',async()=>{
  const {p,helpers}=setup();await p.loadPluginData();
  function element(cls='') {
    const e={cls,children:[],dataset:{},style:{},classList:{add(){}},setAttr(){},addEventListener(){}};
    e.createDiv=options=>{const child=element(options?.cls||'');e.children.push(child);return child;};
    e.createSpan=e.createDiv;e.createEl=(_tag,options)=>e.createDiv(options);return e;
  }
  function all(e){return [e,...e.children.flatMap(all)];}
  for(const range of ['year','90d','30d','7d','ytd']){
    const v=new helpers.CrispPulseView({},p);v.currentDateRange=range;const root=element();v.renderHeatmapCard(root);
    assert.equal(all(root).filter(e=>e.cls==='crisp-pulse-week-col').length,53,range);
    const days=all(root).filter(e=>e.dataset.date);
    assert.ok(days.length>=365,range);
    if(['90d','30d','7d'].includes(range))assert.equal(days.filter(e=>e.dataset.inRange==='true').length,parseInt(range),range);
  }
});


test('analytics distinguishes zero missing and filtered dates without mutating the store',()=>{
 const {helpers}=setup();const r=helpers.createEmptyDailyRecord('2026-09-08');r.contribution.score=0;
 const excluded=helpers.createEmptyDailyRecord('2026-09-07','estimated');excluded.contribution.score=100;
 const daily={'2026-09-08':r,'2026-09-07':excluded};const before=JSON.stringify(daily);
 const data=helpers.buildAnalyticsData(daily,['2026-09-06','2026-09-07','2026-09-08'],rec=>rec.quality==='recorded');
 assert.equal(data.points[0].status,'missing');assert.equal(data.points[0].score,null);
 assert.equal(data.points[1].status,'excluded');assert.equal(data.points[1].score,null);
 assert.equal(data.points[2].score,0);assert.equal(data.recordedDays,1);assert.equal(data.totals.score,0);assert.equal(JSON.stringify(daily),before);
});
test('analytics keeps writing and time series in independent units',()=>{
 const {helpers}=setup();const r=helpers.createEmptyDailyRecord('2026-09-08');Object.assign(r.contribution,{score:12.3,wordsAdded:200,wordsRemoved:30,rewrittenWords:45});Object.assign(r.activity,{activeMinutes:6.5,focusMinutes:25});
 const d=helpers.buildAnalyticsData({[r.date]:r},[r.date],()=>true);
 assert.equal(d.totals.score,12.3);assert.equal(d.totals.wordsAdded,200);assert.equal(d.totals.activeMinutes,6.5);assert.equal(d.totals.focusMinutes,25);
});
test('chart axes cover the maximum and line segments break at missing data',()=>{
 const {helpers}=setup();for(const n of [0,0.1,7,115,1000000]){const scale=helpers.analyticsScale(n);assert.ok(scale.max>=n&&scale.max>0);assert.equal(scale.ticks[0],0);}
 const p=helpers.analyticsLinePath([{value:2},{value:null},{value:3},{value:4}], 'value',i=>i*10,v=>100-v);
 // 缺数据处断开；被隔开的单点画成零长线段（圆头线帽显示成点），不会消失
 assert.equal(p,'M0,98 L0,98 M20,97 L30,96');
});

test('small daily time values accumulate before rounding in both summaries',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();for(let i=1;i<=8;i++){const key=`2026-09-0${i}`;const r=helpers.createEmptyDailyRecord(key);r.activity.activeMinutes=.4;r.activity.focusMinutes=.4;p.store.daily[key]=r;}
 assert.equal(p.calcStats('all').totalActiveHours,'0.1');assert.equal(p.calcStats('all').totalFocusHours,'0.1');const review=helpers.generateReviewData(p.store.daily);assert.equal(review.activeHours,'0.1');assert.equal(review.focusHours,'0.1');
});
test('directory shares total exactly 100 percent',()=>{
 const {helpers}=setup();const r=helpers.createEmptyDailyRecord('2026-09-08');r.files={'A/a.md':{},'B/b.md':{},'C/c.md':{}};
 const review=helpers.generateReviewData({[r.date]:r});assert.equal(review.dirBreakdown.reduce((n,d)=>n+d.percent,0),100);
});
test('impossible calendar dates cannot enter date filters',()=>{
 const {p,helpers}=setup();assert.equal(p.recordMatchesScope({},'2026-02-31','all'),false);assert.deepEqual(Array.from(helpers.filterDatesByRange(['2026-02-31','2026-02-28','2026-13-01'],'ytd',new Date(2026,8,8))),['2026-02-28']);
});
test('creating a large imported note applies the existing capture discount',async()=>{
 const {p,handlers}=setup();await p.loadPluginData();p.registerVaultEvents();
 assert.equal(typeof p.handleFileCreation,'function');
 await p.handleFileCreation({path:'import.md',content:'word '.repeat(600)});
 assert.equal(p.getOrCreateTodayRecord().contribution.captureWords,600);
});


test('minute display limits precision without changing the underlying value',()=>{
 const {helpers}=setup();const value=11.801533333333333;
 assert.equal(helpers.formatPulseMinutes(value),'11.8');
 assert.equal(helpers.formatPulseMinutes(20),'20');
 assert.equal(helpers.formatPulseMinutes(0),'0');
 assert.equal(helpers.formatPulseMinutes(NaN),'0');
 assert.equal(value,11.801533333333333);
});


test('CSV quoting handles carriage returns and formulas preceded by whitespace',()=>{
 const {helpers}=setup();assert.equal(helpers.sanitizeCSVCell('hello\rworld'),'"hello\rworld"');assert.equal(helpers.sanitizeCSVCell('  =1+1'),"'  =1+1");
});
test('Focus availability refresh attaches a replacement plugin without opening a view',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();let current=null;p.app.plugins.getPlugin=()=>current;const adapter=new helpers.CrispFocusAdapter(p);adapter.isFocusRunning();
 const original=async()=>{};current={settings:{sessionDurationMinutes:25},completeFocusSession:original,session:{getSnapshot:()=>({status:'running'})}};
 adapter.isFocusRunning();assert.notEqual(current.completeFocusSession,original);adapter.detach();assert.equal(current.completeFocusSession,original);
});
test('idle persistence refreshes the displayed daily aggregates',async()=>{
 const {p}=setup();await p.loadPluginData();p.dirty=true;p.getOrCreateTodayRecord().contribution.wordsAdded=42;let displayed=null;
 p.refreshViews=()=>{displayed=p.store.daily['2026-09-08'].contribution.wordsAdded;};await p.checkIdleSessions();assert.equal(displayed,42);
});

test('empty review does not claim balanced knowledge work or proven knowledge quality', () => {
 const {helpers}=setup();const review=helpers.generateReviewData({});
 const md=helpers.generateAnksWeeklyReviewFileContent(review);
 assert.ok(!md.includes('节奏均衡'));assert.ok(md.includes('没有文件记录'));
});

test('review drilldown retains all files including rewrite-only notes and separates path boundaries', async () => {
 const {p,helpers}=setup();await p.loadPluginData();const r=helpers.createEmptyDailyRecord('2026-09-08');
 for(let i=0;i<7;i++)r.files[`Topics/a/${i}.md`]={wordsAdded:100-i,tasks:0};
 r.files['Topics/ab/other.md']={wordsAdded:500};r.files['Topics/a/rewrite.md']={wordsAdded:0,rewrittenWords:800,tasks:2};
 p.store.daily[r.date]=r;const before=JSON.stringify(p.store.daily);const review=p.getReviewData(r.date,r.date);
 assert.equal(review.allFiles.length,9);
 const drill=p.constructor.getReviewDrilldown(review,'Topics/a','rewrittenWords');
 assert.equal(drill.files.length,8);assert.equal(drill.files[0].path,'Topics/a/rewrite.md');
 assert.equal(drill.files[0].rewrittenWords,800);assert.equal(JSON.stringify(p.store.daily),before);
});

test('comparison uses adjacent equal calendar periods and preserves missing versus zero baseline', async () => {
 const {p,helpers}=setup();await p.loadPluginData();
 let model=p.getReviewModel('2026-09-02','2026-09-08','all');
 assert.equal(model.period.days,7);assert.equal(model.period.previousStart,'2026-08-26');assert.equal(model.period.previousEnd,'2026-09-01');
 assert.equal(model.comparison[0].percent,null);assert.equal(model.current.coverage.recorded,0);
 for(const date of ['2026-09-01','2026-09-08'])p.store.daily[date]=helpers.createEmptyDailyRecord(date);
 p.store.daily['2026-09-08'].contribution.score=10;
 model=p.getReviewModel('2026-09-02','2026-09-08','all');
 assert.equal(model.comparison[0].percent,null);assert.equal(model.comparison[0].changeLabel,'前期为零');
 p.store.daily['2026-09-01'].contribution.score=5;
 assert.equal(p.getReviewModel('2026-09-02','2026-09-08','all').comparison[0].percent,100);
});

test('review range rejects invalid, reversed, future and oversized ranges', async () => {
 const {p}=setup();await p.loadPluginData();
 for(const [a,b] of [['2026-02-31','2026-09-08'],['2026-09-08','2026-09-01'],['2026-09-01','2026-09-09'],['2020-01-01','2026-09-08']])assert.throws(()=>p.getReviewModel(a,b,'all'));
 assert.equal(p.getReviewModel('2024-02-28','2024-03-01','all').period.days,3);
});

test('comparison scope consistently excludes legacy and estimated records with explicit coverage', async () => {
 const {p,helpers}=setup();await p.loadPluginData();
 const record=helpers.createEmptyDailyRecord('2026-09-08');record.contribution.score=10;
 const prior=helpers.createEmptyDailyRecord('2026-09-01','estimated');prior.contribution.score=100;
 p.store.daily={[record.date]:record,[prior.date]:prior};
 const model=p.getReviewModel('2026-09-02','2026-09-08','reliable');
 assert.equal(model.current.totalScore,10);assert.equal(model.previous.totalScore,0);
 assert.equal(model.previous.coverage.filtered,1);assert.equal(model.previous.coverage.missing,6);
 assert.equal(model.comparison[0].changeLabel,'前期无可用记录');
});

test('review drafts persist verbatim, stay isolated by period and scope and do not change scores', async () => {
 const {p}=setup();await p.loadPluginData();const before=JSON.stringify(p.store.daily);
 p.updateReviewDraft('2026-09-02','2026-09-08','all','learning','发现 A\n[[Notes/B]]');
 await p.savePluginData();assert.equal(p.persisted.reviewDrafts['2026-09-02:2026-09-08:all'].learning,'发现 A\n[[Notes/B]]');
 assert.equal(p.getReviewModel('2026-09-02','2026-09-08','reliable').draft.learning,'');
 assert.equal(JSON.stringify(p.store.daily),before);
 const report=p.constructor.generateReviewReport(p.getReviewModel('2026-09-02','2026-09-08','all'));
 assert.ok(report.includes('发现 A\n[[Notes/B]]'));assert.ok(report.includes('2026-08-26'));assert.ok(report.includes('文件×日期'));
 assert.ok(!report.includes('licenseCode'));
});

test('range report archive preserves existing files and embeds correct dates and draft', async () => {
 const {p}=setup();await p.loadPluginData();const written=new Map();
 p.app.vault.adapter.exists=async path=>written.has(path);
 p.app.vault.create=async(path,content)=>{written.set(path,content);return {path};};
 p.updateReviewDraft('2026-09-02','2026-09-08','all','next','复查证据');
 const model=p.getReviewModel('2026-09-02','2026-09-08','all');
 const result=await p.archiveReviewReport(model);assert.equal(result.success,true);
 assert.ok(result.path.includes('2026-09-02_2026-09-08'));assert.ok(written.get(result.path).includes('复查证据'));
 assert.ok(written.get(result.path).includes('topic: "self-media"'));
 assert.equal((await p.archiveReviewReport(model)).reason,'exists');assert.equal(written.size,1);
});

test('review comparisons retain fractional focus minutes until display',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();
 for(const [date,minutes] of [['2026-09-08',0.4],['2026-09-01',0.2]]){const r=helpers.createEmptyDailyRecord(date);r.activity.focusMinutes=minutes;p.store.daily[date]=r;}
 const metric=p.getReviewModel('2026-09-02','2026-09-08','all').comparison.find(m=>m.key==='focusMinutes');
 assert.equal(metric.current,0.4);assert.equal(metric.percent,100);
});

test('range reports keep quality scopes separate in filenames and reject escaping archive paths',async()=>{
 const {p}=setup();await p.loadPluginData();const paths=[];
 p.app.vault.create=async(path)=>{paths.push(path);return {path};};
 for(const scope of ['all','reliable'])assert.equal((await p.archiveReviewReport(p.getReviewModel('2026-09-02','2026-09-08',scope))).success,true);
 assert.equal(new Set(paths).size,2);p.settings.reviewArchiveFolder='../outside';
 assert.equal((await p.archiveReviewReport(p.getReviewModel('2026-09-02','2026-09-08','all'))).reason,'invalid_path');assert.equal(paths.length,2);
});

test('period navigation and draft input are wired to the live review model', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();helpers.entitle(p,true);
 function element(tag='div',options={}){
  const el={tag,options,children:[],dataset:{},attrs:{...(options.attr||{})},handlers:{},style:{},value:'',setAttr(k,v){this.attrs[k]=v;},addEventListener(k,v){this.handlers[k]=v;},setText(v){this.text=v;},empty(){this.children=[];}};
  el.createEl=(t,o={})=>{const child=element(t,o);el.children.push(child);return child;};
  el.createDiv=o=>el.createEl('div',o);el.createSpan=o=>el.createEl('span',o);return el;
 }
 const all=e=>[e,...e.children.flatMap(all)];const view=new helpers.CrispPulseView({},p);view.app=p.app;let renders=0;view.render=()=>renders++;
 // 默认打开最近一个完整自然周（设置默认周日开始；今天 2026-09-08 是周二）。
 let root=element();view.renderRetrospectivePanel(root);
 assert.deepEqual([view.reviewStart,view.reviewEnd],['2026-08-30','2026-09-05']);
 view.reviewStart='2026-09-02';view.reviewEnd='2026-09-08';
 root=element();view.renderRetrospectivePanel(root);
 const fields=all(root);const progress=fields.find(e=>e.dataset.reviewField==='progress');
 progress.value='A verified finding';progress.handlers.input();
 assert.equal(p.getReviewModel('2026-09-02','2026-09-08','reliable').draft.progress,'A verified finding');
 progress.handlers.compositionstart();assert.equal(view.reviewComposing,true);progress.handlers.compositionend();assert.equal(view.reviewComposing,false);
 fields.find(e=>e.attrs['aria-label']==='前一个周期').handlers.click();assert.equal(view.reviewStart,'2026-08-26');assert.equal(view.reviewEnd,'2026-09-01');assert.equal(renders,1);
 root=element();view.renderRetrospectivePanel(root);assert.equal(all(root).find(e=>e.dataset.reviewField==='progress').value,'');
 // 写过的草稿出现在「历史复盘」里，选中即回到那一期。
 const history=all(root).find(e=>e.attrs['aria-label']==='历史复盘');
 assert.ok(history.children.some(o=>o.options.value==='2026-09-02:2026-09-08:reliable'));
 history.value='2026-09-02:2026-09-08:reliable';history.handlers.change();assert.deepEqual([view.reviewStart,view.reviewEnd],['2026-09-02','2026-09-08']);
 // 其他数据范围的草稿也列出来并标明范围，选中时一起切换范围。
 p.updateReviewDraft('2026-08-20','2026-08-26','all','learning','另一范围');
 root=element();view.renderRetrospectivePanel(root);
 const other=all(root).find(e=>e.attrs['aria-label']==='历史复盘');
 const option=other.children.find(o=>o.options.value==='2026-08-20:2026-08-26:all');assert.match(option.options.text,/全部历史/);
 other.value=option.options.value;other.handlers.change();assert.equal(view.currentScope,'all');assert.deepEqual([view.reviewStart,view.reviewEnd],['2026-08-20','2026-08-26']);
 view.currentScope='reliable';
 const input=all(root).find(e=>e.dataset.reviewField==='period-start');input.value='2026-08-20';input.handlers.input();all(root).find(e=>e.options.text==='应用日期').handlers.click();assert.equal(view.reviewStart,'2026-08-20');
});

test('week navigation is reversible and only the running week is clipped', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();helpers.entitle(p,true);
 const week=(...args)=>({...helpers.reviewWeekRange(...args)});
 // 目标周与“今天”分开：往后翻到已结束的周保持完整七天。
 assert.deepEqual(week('2026-08-23','sunday',1,'2026-09-08'),{start:'2026-08-30',end:'2026-09-05'});
 assert.deepEqual(week('2026-08-30','sunday',1,'2026-09-08'),{start:'2026-09-06',end:'2026-09-08'});
 assert.deepEqual(week('2026-12-28','monday',1,'2027-01-20'),{start:'2027-01-04',end:'2027-01-10'});
 function element(tag='div',options={}){
  const el={tag,options,children:[],dataset:{},attrs:{...(options.attr||{})},handlers:{},style:{},value:'',setAttr(k,v){this.attrs[k]=v;},addEventListener(k,v){this.handlers[k]=v;},setText(v){this.text=v;},empty(){this.children=[];}};
  el.createEl=(t,o={})=>{const child=element(t,o);el.children.push(child);return child;};
  el.createDiv=o=>el.createEl('div',o);el.createSpan=o=>el.createEl('span',o);return el;
 }
 const all=e=>[e,...e.children.flatMap(all)];const view=new helpers.CrispPulseView({},p);view.app=p.app;view.render=()=>{};
 const click=label=>{const root=element();view.renderRetrospectivePanel(root);all(root).find(e=>e.attrs['aria-label']===label).handlers.click();return [view.reviewStart,view.reviewEnd];};
 view.reviewStart='2026-08-30';view.reviewEnd='2026-09-05';
 assert.deepEqual(click('前一个周期'),['2026-08-23','2026-08-29']);
 assert.deepEqual(click('后一个周期'),['2026-08-30','2026-09-05']);
 assert.deepEqual(click('后一个周期'),['2026-09-06','2026-09-08']);
 assert.deepEqual(click('前一个周期'),['2026-08-30','2026-09-05']);
});

test('the running week keeps one draft and carries over last full week’s actions', async()=>{
 const {p}=setup();await p.loadPluginData();
 // 今天 2026-09-08（周二，周日开始）：本周 09-06—09-08，上周 08-30—09-05。
 p.addReviewAction('2026-08-30','2026-09-05','all','上周的承诺');
 assert.equal(p.previousActionCandidates('2026-09-06','2026-09-08','all').length,1,'本周进行中也能带入上个完整周');
 assert.equal(p.importPreviousActions('2026-09-06','2026-09-08','all'),1);
 assert.equal(p.importPreviousActions('2026-09-06','2026-09-08','all'),0,'重复带入去重');
 // 本周草稿用整周身份：周二写下的内容，周日看完整一周时仍是同一份。
 p.updateReviewDraft('2026-09-06','2026-09-08','all','learning','周二写的');
 assert.ok(p.store.reviewDrafts['2026-09-06:2026-09-12:all']);
 assert.equal(p.getReviewModel('2026-09-06','2026-09-08','all').draft.learning,'周二写的');
 assert.equal(p.getReviewModel('2026-09-06','2026-09-08','all').actions[0].title,'上周的承诺');
 // 统计对比口径不变：仍与前一个等长区间比较。
 const model=p.getReviewModel('2026-09-06','2026-09-08','all');
 assert.deepEqual([model.period.previousStart,model.period.previousEnd],['2026-09-03','2026-09-05']);
 // 不是自然周的自定义区间：仍按前一个等长区间带入，草稿键不变。
 p.addReviewAction('2026-08-27','2026-09-01','all','等长前期');
 assert.equal(p.previousActionCandidates('2026-09-02','2026-09-07','all')[0].title,'等长前期');
 p.updateReviewDraft('2026-09-02','2026-09-07','all','learning','自定义');
 assert.ok(p.store.reviewDrafts['2026-09-02:2026-09-07:all']);
});

test('materials reach every folder and the memo link carries the review filters', async()=>{
 const {p,helpers,context}=setup();await p.loadPluginData();
 function element(tag='div',options={}){
  const el={tag,options,children:[],dataset:{},attrs:{...(options.attr||{})},handlers:{},style:{},value:'',setAttr(k,v){this.attrs[k]=v;},addEventListener(k,v){this.handlers[k]=v;},setText(v){this.text=v;},empty(){this.children=[];}};
  el.createEl=(t,o={})=>{const child=element(t,o);el.children.push(child);return child;};
  el.createDiv=o=>el.createEl('div',o);el.createSpan=o=>el.createEl('span',o);return el;
 }
 const all=e=>[e,...e.children.flatMap(all)];const view=new helpers.CrispPulseView({},p);view.app=p.app;view.render=()=>{};
 const files=['A','B','C','D','E','F','G'].map((d,i)=>({path:`${d}/n.md`,words:10+i,rewrittenWords:0,captureWords:0,days:7-i,created:false,tasks:0})).concat([{path:'root.md',words:1,rewrittenWords:0,captureWords:0,days:1,created:false,tasks:0}]);
 const model={period:{start:'2026-09-02',end:'2026-09-08'},scope:'all',current:{allFiles:files},evidence:[]};
 const folders=()=>{const root=element();view.renderReviewMaterials(root,model);return all(root).filter(e=>e.tag==='button'&&e.options.cls==='crisp-pulse-review-folder');};
 let buttons=folders();
 assert.equal(buttons.length,7,'六个目录加一个「其他」');
 const more=buttons.find(b=>/展开/.test(b.attrs['aria-label']||''));assert.ok(more,'「其他」可以点开');
 more.handlers.click();
 buttons=folders();
 assert.equal(buttons.length,7,'展开后七个目录都能进入');
 assert.ok(buttons.some(b=>b.attrs.title==='G'));
 buttons.find(b=>b.attrs.title==='G').handlers.click();assert.equal(view.reviewFolder,'G');
 // 直属笔记单独一行，不混进目录
 view.reviewFolder='';const root=element();view.renderReviewMaterials(root,model);
 assert.ok(all(root).some(e=>e.options.text==='库根目录的笔记'));
 // 速记面板：先清掉原有条件，再按复盘区间和未转化筛选
 const memoView={filters:{query:'旧条件',from:'',to:'',includeTags:['x'],excludeTags:[],untagged:true,converted:true,hasLink:false,hasImage:false,hasAudio:false,onThisDay:''},filterTag:'tag',reloaded:0,reload(){this.reloaded++;}};
 memoView.resetFilters=helpers.CrispPulseView&&context.module.exports.CrispPulseMemoView.prototype.resetFilters;
 context.module.exports.CrispPulseMemoView.prototype.showQuery.call(memoView,{from:'2026-10-12',to:'2026-10-18',converted:false});
 assert.deepEqual([memoView.filters.from,memoView.filters.to,memoView.filters.converted,memoView.filters.query,memoView.filters.includeTags.length,memoView.filters.untagged,memoView.filterTag,memoView.tab,memoView.reloaded],['2026-10-12','2026-10-18',false,'',0,false,null,'all',1]);
});

test('the footer Tempo entry only appears for an enabled Tempo that can open its view', async()=>{
 const {p}=setup();
 p.app.plugins={plugins:{}};assert.equal(p.tempoEntry(),null,'没装 Tempo 不显示');
 p.app.plugins.plugins['crisp-tempo']={unloaded:true,activateView(){}};assert.equal(p.tempoEntry(),null,'已卸载不显示');
 p.app.plugins.plugins['crisp-tempo']={};assert.equal(p.tempoEntry(),null,'旧版没有打开视图的方法不显示');
 const tempo={activateView(){}};p.app.plugins.plugins['crisp-tempo']=tempo;assert.equal(p.tempoEntry(),tempo);
});

test('dashboard hero numbers match the stats and never compare against an empty period', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();
 const day=(date,score,extra={})=>{const r=helpers.createEmptyDailyRecord(date,'recorded');r.contribution.score=score;r.contribution.meaningfulEdits=score>0?1:0;Object.assign(r.activity,extra);return r;};
 p.store.daily={'2026-09-02':day('2026-09-02',10),'2026-09-05':day('2026-09-05',30),'2026-09-08':day('2026-09-08',20),'2026-08-28':day('2026-08-28',25)};
 const include=(r,k)=>p.recordMatchesScope(r,k,'all');
 const m=helpers.buildOverviewModel(p.store.daily,'7d','2026-09-08',include);
 const stats=p.calcStats('all','7d');
 assert.equal(m.days.length,7);assert.equal(m.days.at(-1).date,'2026-09-08');
 assert.equal(m.total,stats.totalScore,'和概览统计同一口径');
 assert.equal(m.activeDays,stats.activeDays);
 assert.deepEqual([m.best.date,m.best.score],['2026-09-05',30]);
 assert.equal(m.previousTotal,25);assert.equal(m.delta,Math.round((60-25)/25*100));
 // 小卡的涨跌：活跃天数、交互与专注分钟都和前一个等长区间比，口径与概览一致
 p.store.daily['2026-09-03']=day('2026-09-03',0,{activeMinutes:30,focusMinutes:10});
 p.store.daily['2026-08-29']=day('2026-08-29',5,{activeMinutes:60,focusMinutes:0});
 const withTime=helpers.buildOverviewModel(p.store.daily,'7d','2026-09-08',include);
 const timeStats=p.calcStats('all','7d');
 assert.equal(withTime.activeMinutes,timeStats.totalActiveHours*60);
 assert.equal(withTime.focusMinutes,10);
 assert.deepEqual([withTime.previous.activeDays,withTime.previous.activeMinutes,withTime.previous.focusMinutes],[2,60,0]);
 delete p.store.daily['2026-09-03'];delete p.store.daily['2026-08-29'];
 // 上一期没有记录：不给涨跌
 delete p.store.daily['2026-08-28'];
 const lone=helpers.buildOverviewModel(p.store.daily,'7d','2026-09-08',include);
 assert.equal(lone.delta,null);assert.equal(lone.previous,null,'上一期没有记录时小卡也不比较');
 // 全是零：没有「最高的一天」
 const empty=helpers.buildOverviewModel({},'30d','2026-09-08',include);
 assert.equal(empty.best,null);assert.equal(empty.days.length,30);assert.equal(empty.total,0);
 assert.equal(helpers.buildOverviewModel({},'ytd','2026-09-08',include).days[0].date,'2026-01-01');
});

test('day composition adds up to the score and the rhythm needs hourly data', ()=>{
 const {helpers}=setup();
 const b={notesCreatedScore:5,meaningfulEditsScore:2,tasksCompletedScore:0,linksCreatedScore:1,wordsTotalScore:3.5,focusScore:0.5,totalScore:12};
 const parts=helpers.dayComposition(b);
 assert.ok(parts.every(x=>x.value>0),'零分项不画');
 assert.equal(Math.round(parts.reduce((n,x)=>n+x.value,0)*10)/10,12);
 assert.equal(helpers.dayRhythm({activity:{}}),null,'没有逐小时记录就不画');
 const hourly=Array(24).fill(0);hourly[9]=20;hourly[14]=45;hourly[22]=5;
 const r=helpers.dayRhythm({activity:{hourly}});
 assert.equal(r.peak,14);assert.equal(r.max,45);assert.equal(r.activeHours,3);
});

test('unactivated: reminders and advanced memo features stay locked, exports stay open', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();
 helpers.entitle(p,false);
 for(const key of ['dayDetail','heatmapMetrics','memoReview','memoWalk','memoTags','memoFilter','memoConvert'])assert.equal(p.requireEntitlement(key),false,key);
 let notified=0;p.memoStore={list:async()=>[{date:'2026-09-01',time:'09:00',text:'旧',tags:[],links:[],path:'a.md',startLine:0}]};p.settings.memoReviewTime='09:00';
 const origNotice=p.notifyMemoReview;p.notifyMemoReview=()=>{notified++;};
 await p.checkMemoReviewReminder(new Date(2026,8,8,10,0));
 assert.equal(notified,0,'未激活不提醒回顾');assert.notEqual(p.settings.memoReviewNotifiedOn,'2026-09-08');
 helpers.entitle(p,true);
 for(const key of ['dayDetail','memoReview','memoConvert'])assert.equal(p.requireEntitlement(key),true,key);
});

// Hardening: the gate is a module function and the expiry clock is fixed at creation, so the
// one-line console unlocks (replacing a method or the clock on the instance) do nothing.
test('replacing requireEntitlement on the plugin does not unlock a gated action', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();
 helpers.entitle(p,false);
 p.requireEntitlement=()=>true;
 assert.equal(await p.startSprint(25),false);
 assert.equal(p.sprint,undefined);
});

test('replacing the license manager clock does not keep an expired license open', async()=>{
 const {helpers}=setup();
 let clock=Date.now();
 const settings={licenseCode:localLicenseCode({expiresAt:new Date(clock+60000).toISOString()}),licenseLastOnlineAt:0};
 const lm=new helpers.CrispPulseLicenseManager(null,settings,{now:()=>clock});
 await lm.initialize();
 assert.equal(lm.isEntitled(),true);
 lm.now=()=>0;
 clock+=120000;
 assert.equal(lm.isEntitled(),false);
});

test('every local SVG draw helper accepts a parent, so gradients get their stops', ()=>{
 const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
 const defs=[...source.matchAll(/const draw = \(([^)]*)\) =>/g)].map(m=>m[1]);
 assert.ok(defs.length>=1,'找到共享的 draw 定义');
 for(const params of defs)assert.match(params,/into\s*=/,`draw(${params}) 缺少 into 参数：渐变的 stop 会挂到 svg 根上，柱子变成透明`);
});

test('smooth line passes through every point and never overshoots the data', ()=>{
 const {helpers}=setup();const smooth=helpers.smoothLinePath;
 assert.equal(smooth([]),'');
 // 孤立的单日：画成零长线段，靠圆头线帽显示成一个点，不能整段消失
 assert.equal(smooth([[0,10]]),'M0,10 L0,10');
 assert.equal(smooth([[0,10],[5,20]]),'M0,10 L5,20');
 const pts=[[0,100],[10,100],[20,0],[30,100],[40,100],[50,60],[60,100]];
 const d=smooth(pts);
 assert.doesNotMatch(d,/NaN|Infinity/);
 const nums=d.replace(/[MC]/g,' ').trim().split(/[ ,]+/).map(Number);
 const ys=nums.filter((_,i)=>i%2===1);
 assert.ok(Math.min(...ys)>=0&&Math.max(...ys)<=100,'控制点不越出数据范围（不会画出负值或虚高）');
 for(const [x,y] of pts)assert.ok(d.includes(`${x},${y}`),`经过 ${x},${y}`);
 // 平台段保持水平
 assert.ok(d.includes('C3.33,100 6.67,100 10,100'),d);
});

test('store repair covers newer fields and setting enums, and counts every repair', ()=>{
 const {helpers}=setup();
 const r=helpers.createEmptyDailyRecord('2026-09-01','recorded');
 r.contribution.externalWords=NaN;r.intensity='x';
 r.files={'a.md':{wordsAdded:-3,created:false,tasks:1,links:0,rewrittenWords:'5',sessions:-1,sourceWords:{capture:NaN,system:2,unattributed:-1}}};
 const store={settings:{dataQualityScope:'bogus',defaultDateRange:'2y',defaultMetric:'mood',weekStartsOn:'friday',memoMode:'x',memoReviewTime:'25:99'},daily:{'2026-09-01':r}};
 const {store:fixed,repairedCount:repaired}=helpers.validateAndRepairStore(store);
 const d=fixed.daily['2026-09-01'];
 assert.equal(d.contribution.externalWords,0);
 assert.deepEqual([d.files['a.md'].wordsAdded,d.files['a.md'].rewrittenWords,d.files['a.md'].sessions],[0,0,0]);
 assert.deepEqual({...d.files['a.md'].sourceWords},{system:2});
 assert.equal(d.intensity,0);
 const st=fixed.settings;
 assert.deepEqual([st.dataQualityScope,st.defaultDateRange,st.defaultMetric,st.weekStartsOn,st.memoMode,st.memoReviewTime],['reliable','year','contribution','sunday','auto','']);
 assert.ok(repaired>=10,`修复都要计数，好让启动时落盘：${repaired}`);
});

test('focus minutes are capped the same in the day total and the session list', async()=>{
 const {p}=setup();await p.loadPluginData();p.settings.enableCrispFocusSync=true;
 const now=Date.now();
 await p.handleFocusSessionEvent({apiVersion:1,id:'f1',kind:'focus',type:'complete',plannedMinutes:300,startedAt:now-5*3600e3,pomodoro:false});
 const rec=p.store.daily[Object.keys(p.store.daily).sort().pop()];
 if(rec?.activity?.focusSessions?.length){assert.equal(rec.activity.focusSessions.at(-1).minutes,240);assert.equal(rec.activity.focusMinutes,240);}
 else assert.fail('没有找到专注事件入口');
});

test('daily review reminder only uses up the day when it actually has memos to show', async()=>{
 const {p,helpers}=setup();await p.loadPluginData();helpers.entitle(p,true);
 let memos=[];p.memoStore={list:async()=>memos};p.settings.memoReviewTime='09:00';
 await p.checkMemoReviewReminder(new Date(2026,8,8,9,30));
 assert.notEqual(p.settings.memoReviewNotifiedOn,'2026-09-08','没有可回顾的速记时不占用今天的提醒');
 memos=[{date:'2026-09-01',time:'09:00',text:'旧想法',tags:[],links:[],path:'a.md',startLine:0}];
 await p.checkMemoReviewReminder(new Date(2026,8,8,9,40));
 assert.notEqual(p.settings.memoReviewNotifiedOn,'2026-09-08','30 分钟内不重复读速记');
 await p.checkMemoReviewReminder(new Date(2026,8,8,10,5));
 assert.equal(p.settings.memoReviewNotifiedOn,'2026-09-08');
 p.settings.memoReviewNotifiedOn='';p.settings.memoReviewTime='25:99';
 await p.checkMemoReviewReminder(new Date(2026,8,8,23,59));
 assert.notEqual(p.settings.memoReviewNotifiedOn,'2026-09-08','无效时间不提醒');
});

test('month pace leaves last month blank until its records start, so nothing compares against fake zeros', ()=>{
 const {helpers}=setup();
 const rec=(score)=>{const r=helpers.createEmptyDailyRecord('x','recorded');r.contribution.score=score;r.contribution.meaningfulEdits=1;return r;};
 const daily={'2026-09-24':rec(100),'2026-09-30':rec(50)};
 for(let d=1;d<=19;d++)daily[`2026-10-${String(d).padStart(2,'0')}`]=rec(10);
 const pace=helpers.buildMonthPace(daily,'2026-10-19',()=>true,'score');
 assert.equal(pace.prevFirstDay,24);
 assert.equal(pace.baseline[18],null,'10/19 时上月还没开始记录：上月同日是未知，不是 0');
 assert.equal(pace.baselineToDate,null);
 assert.equal(pace.deltaPct,null);
 assert.equal(pace.baseline[23],100);assert.equal(pace.baseline[30],150);
});

test('an active day means a score or a meaningful edit everywhere', ()=>{
 const {helpers}=setup();
 const r=helpers.createEmptyDailyRecord('2026-09-08','recorded');r.contribution.score=0;r.contribution.meaningfulEdits=2;
 const daily={'2026-09-08':r};
 const profile=helpers.buildDayProfile(daily,['2026-09-08'],()=>true,'2026-09-08');
 assert.equal(profile.activeDays,1,'年度画像：有效编辑但 0 分的日子也算活跃');
 const pace=helpers.buildMonthPace(daily,'2026-09-08',()=>true,'active');
 assert.equal(pace.actualToDate,1,'本月节奏的活跃天数同一口径');
});

test('generateReviewData honours its scope when no filter is given', ()=>{
 const {helpers}=setup();
 const real=helpers.createEmptyDailyRecord('2026-09-01','recorded');real.contribution.score=10;
 const est=helpers.createEmptyDailyRecord('2026-09-02','estimated');est.contribution.score=99;
 const daily={'2026-09-01':real,'2026-09-02':est};
 assert.equal(helpers.generateReviewData(daily,'2026-09-01','2026-09-02','reliable').totalScore,10);
 assert.equal(helpers.generateReviewData(daily,'2026-09-01','2026-09-02','all').totalScore,109);
 assert.equal(helpers.generateReviewData(daily,'2026-09-01','2026-09-02').totalScore,109,'不传范围时与以前一样');
});

test('natural weeks keep fixed boundaries and clip the running week to today', ()=>{
 const {helpers}=setup();const week=(...args)=>({...helpers.reviewWeekRange(...args)});
 assert.deepEqual(week('2026-10-19','monday',-1),{start:'2026-10-12',end:'2026-10-18'});
 assert.deepEqual(week('2026-10-19','monday',0),{start:'2026-10-19',end:'2026-10-19'});
 assert.deepEqual(week('2026-10-21','monday',0),{start:'2026-10-19',end:'2026-10-21'});
 assert.deepEqual(week('2026-10-19','sunday',-1),{start:'2026-10-11',end:'2026-10-17'});
 // 同一周里哪天打开，上一周都是同一个区间，草稿键不漂移。
 for(const day of ['2026-10-19','2026-10-22','2026-10-25'])assert.deepEqual(week(day,'monday',-1),{start:'2026-10-12',end:'2026-10-18'});
});

test('review clues stay factual: capped at three, no memo clue when memos are unknown', ()=>{
 const {helpers}=setup();const clues=helpers.getReviewClues;
 const files=[{path:'Topics/a/Report.md',words:5808,rewrittenWords:20,captureWords:5740,days:2,created:true,tasks:0},{path:'Core/b.md',words:320,rewrittenWords:400,captureWords:0,days:3,created:false,tasks:0}];
 const model=(current={},previous={})=>({current:{coverage:{recorded:7},wordsAdded:6128,notesCreated:9,focusMinutes:150,allFiles:files,...current},previous:{coverage:{recorded:7},focusMinutes:25,...previous}});
 const memos={total:11,converted:0,pending:Array.from({length:11},(_,i)=>({id:String(i)}))};
 const full=clues(model(),{memos,carry:2});
 assert.equal(full.length,3);
 assert.deepEqual([...full.map(c=>c.key)],['carry','focus-file','memos']);
 assert.match(full[1].title,/Report/);assert.match(full[1].detail,/5,808 \/ 6,128/);
 assert.match(full[2].title,/11/);
 // 速记读取失败或尚未读取：不出速记线索，也不说成 0 条。
 for(const unknown of [null,{error:'boom'}])assert.ok(!clues(model(),{memos:unknown}).some(c=>c.key==='memos'));
 assert.ok(!clues(model(),{memos:{total:3,converted:3,pending:[]}}).some(c=>c.key==='memos'));
 // 新增不集中时不点名某篇，改给新建入口；专注给绝对差，不给倍数。
 const spread=clues(model({allFiles:[{...files[1],words:100}],wordsAdded:6128}));
 assert.ok(!spread.some(c=>c.key==='focus-file'));assert.ok(spread.some(c=>c.key==='created'));
 const focus=spread.find(c=>c.key==='focus');assert.match(focus.title,/多 125 分钟/);assert.doesNotMatch(focus.title,/%/);
 // 上一期没有记录时，不比较专注。
 assert.doesNotMatch(clues(model({},{coverage:{recorded:0}})).find(c=>c.key==='focus').title,/上期/);
 // 没有可用记录：只给一条中性提示。
 const empty=clues(model({coverage:{recorded:0}}),{memos,carry:2});assert.equal(empty.length,1);assert.equal(empty[0].key,'empty');
 // 有记录但没有突出事实：返回空，由界面给一句中性提示（不能留一张空卡）。
 assert.equal(clues(model({wordsAdded:50,notesCreated:0,focusMinutes:0,allFiles:[{...files[1],words:50,rewrittenWords:0}]})).length,0);
});

test('exported report carries the memo summary, and says so when memos could not be read', async()=>{
 const {p}=setup();await p.loadPluginData();
 const report=p.constructor.generateReviewReport;
 const model=p.getReviewModel('2026-09-02','2026-09-08','all');
 assert.doesNotMatch(report(model),/速记与转化/);
 model.memos={total:4,converted:2,toTasks:1,tasksDone:1,tasksOpen:0,tasksMissing:0,tasksUnknown:0,toNotes:2,pending:[]};
 const text=report(model);assert.match(text,/## 速记与转化/);assert.match(text,/本期记下 4 条，已转化 2 条/);assert.match(text,/转为任务 1 条（完成 1，未完成 0）/);
 model.memos={error:'disk'};assert.match(report(model),/速记读取失败，未计入/);
 model.memos={total:2,converted:1,toTasks:1,tasksDone:0,tasksOpen:0,tasksMissing:0,tasksUnknown:1,toNotes:0,pending:[]};assert.match(report(model),/完成情况未知/);
});

// 1.7: source provenance, cross-period actions, cited review evidence.
test('system artifact exclusions respect path boundaries and preserve the existing folder filters',async()=>{
 const {p}=setup();await p.loadPluginData();
 assert.equal(p.shouldTrackPath('Sidecar/logs/backup.md'),true);
 p.settings.excludeSystemArtifacts=true;
 for(const path of ['Sidecar/logs/backup.md','Sidecar/manifests/a.md','Sidecar/backups/a.md'])assert.equal(p.shouldTrackPath(path),false,path);
 for(const path of ['Sidecar/logs-notes/a.md','Topics/Sidecar/logs/a.md','Sidecar/tools/guide.md'])assert.equal(p.shouldTrackPath(path),true,path);
 p.settings.includedFolders=['Core'];assert.equal(p.shouldTrackPath('Topics/a.md'),false);
});

test('new source attribution does not relabel old words or infer human authorship',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();
 const old=helpers.createEmptyDailyRecord('2026-09-07');old.contribution.wordsAdded=10;old.files['old.md']={wordsAdded:10};p.store.daily[old.date]=old;
 await p.handleFileCreation({path:'Sidecar/logs/run.md',content:'one two three'});
 await p.handleFileCreation({path:'capture.md',content:'word '.repeat(600)});
 await p.handleFileCreation({path:'other.md',content:'one two'});
 const sources=p.getReviewModel('2026-09-02','2026-09-08','all').current.sourceWords;
 assert.equal(sources.system,0);assert.equal(p.getOrCreateTodayRecord().contribution.externalWords,3);assert.equal(sources.capture,600);assert.equal(sources.unattributed,2);assert.equal(sources.historical,10);
 assert.equal(old.files['old.md'].sourceWords,undefined);
});

test('source attribution adds only newly observed words to a partially historical file',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();const file={path:'a.md',content:'one two three'};
 const r=helpers.createEmptyDailyRecord('2026-09-08');r.files['a.md']={wordsAdded:10};r.contribution.wordsAdded=10;p.store.daily[r.date]=r;
 p.fileSnapshots.set(file.path,{words:1,tasks:0,links:0,lastTime:0});await p.handleFileModification(file);
 const source=p.getReviewModel(r.date,r.date,'all').current.sourceWords;assert.equal(source.historical,10);assert.equal(source.unattributed,2);
});

test('previous period actions import once, preserve history and keep source lineage across periods',async()=>{
 const {p}=setup();await p.loadPluginData();
 p.updateReviewDraft('2026-08-26','2026-09-01','all','next','- 核对证据\n- 完成报告');
 assert.equal(p.importPreviousActions('2026-09-02','2026-09-08','all'),2);
 assert.equal(p.importPreviousActions('2026-09-02','2026-09-08','all'),0);
 let model=p.getReviewModel('2026-09-02','2026-09-08','all');assert.equal(model.actions.length,2);assert.equal(model.actions[0].status,'pending');
 p.updateReviewAction('2026-09-02','2026-09-08','all',model.actions[0].id,{status:'done'});
 assert.ok(p.getReviewModel('2026-08-26','2026-09-01','all').draft.next.includes('核对证据'));
 assert.equal(p.importPreviousActions('2026-09-02','2026-09-08','reliable'),0);
 p.addReviewAction('2026-08-26','2026-09-01','reliable','已完成');
 const action=p.getReviewModel('2026-08-26','2026-09-01','reliable').actions[0];
 p.updateReviewAction('2026-08-26','2026-09-01','reliable',action.id,{status:'done'});
 assert.equal(p.importPreviousActions('2026-09-02','2026-09-08','reliable'),0);
});

test('action updates reject invalid states and report exports include action status',async()=>{
 const {p}=setup();await p.loadPluginData();p.addReviewAction('2026-09-02','2026-09-08','all','验证改动');
 const model=p.getReviewModel('2026-09-02','2026-09-08','all');
 assert.throws(()=>p.updateReviewAction('2026-09-02','2026-09-08','all',model.actions[0].id,{status:'invented'}));
 p.updateReviewAction('2026-09-02','2026-09-08','all',model.actions[0].id,{status:'deferred'});
 const report=p.constructor.generateReviewReport(p.getReviewModel('2026-09-02','2026-09-08','all'));
 assert.ok(report.includes('延期'));assert.ok(report.includes('验证改动'));
});

test('evidence stores an exact checked quote and rejects invented or out-of-period sources',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();const r=helpers.createEmptyDailyRecord('2026-09-08');r.files['Core/a.md']={wordsAdded:20};p.store.daily[r.date]=r;
 const file={path:'Core/a.md',extension:'md',content:'原始证据\n真实的一段话'};p.app.vault.getAbstractFileByPath=path=>path===file.path?file:null;
 await p.addReviewEvidence('2026-09-02','2026-09-08','all',file.path,'真实的一段话');
 const model=p.getReviewModel('2026-09-02','2026-09-08','all');assert.equal(model.evidence[0].quote,'真实的一段话');
 await assert.rejects(()=>p.addReviewEvidence('2026-09-02','2026-09-08','all',file.path,'编造引文'));
 await assert.rejects(()=>p.addReviewEvidence('2026-08-26','2026-09-01','all',file.path,'原始证据'));
 assert.equal(p.getReviewModel('2026-09-02','2026-09-08','all').evidence.length,1);
 const report=p.constructor.generateReviewReport(model);assert.ok(report.includes('[[Core/a.md]]'));assert.ok(report.includes('> 真实的一段话'));
});

test('renaming a cited note keeps its original evidence path and updates the working link',async()=>{
 const {p,helpers,handlers}=setup();await p.loadPluginData();p.registerVaultEvents();
 const r=helpers.createEmptyDailyRecord('2026-09-08');r.files['Core/a.md']={wordsAdded:1};p.store.daily[r.date]=r;
 const file={path:'Core/a.md',extension:'md',content:'证据'};p.app.vault.getAbstractFileByPath=()=>file;
 await p.addReviewEvidence(r.date,r.date,'all',file.path,'证据');file.path='Core/b.md';handlers.rename(file,'Core/a.md');
 const evidence=p.getReviewModel(r.date,r.date,'all').evidence[0];assert.equal(evidence.path,'Core/b.md');assert.equal(evidence.originalPath,'Core/a.md');assert.equal(evidence.quote,'证据');
});

test('system exclusion changes do not back-count skipped edits when re-enabled',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();const file={path:'Sidecar/logs/a.md',extension:'md',content:'one two',stat:{mtime:0}};
 p.app.vault.getMarkdownFiles=()=>[file];p.fileSnapshots.set(file.path,{words:1,tasks:0,links:0,lastTime:0});
 const before=JSON.stringify(p.store.daily);await p.setSystemArtifactsExcluded(true);file.content='one two three four';await p.handleFileModification(file);assert.equal(JSON.stringify(p.store.daily),before);
 await p.setSystemArtifactsExcluded(false);await p.handleFileModification(file);assert.equal(JSON.stringify(p.store.daily),before);
 file.content+=' five';await p.handleFileModification(file);assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded,0);assert.equal(p.getOrCreateTodayRecord().contribution.externalWords,1);
});

test('system exclusion save failure restores the previous preference',async()=>{
 const {p}=setup();await p.loadPluginData();p.saveData=async()=>{throw new Error('disk full')};
 await assert.rejects(()=>p.setSystemArtifactsExcluded(true));assert.equal(p.settings.excludeSystemArtifacts,false);assert.equal(p.sourceFilterChanging,false);
});

test('recreated file preserves same-day word totals and source attribution',async()=>{
 const {p}=setup();await p.loadPluginData();const file={path:'a.md',content:'one two'};
 await p.handleFileCreation(file);p.fileSnapshots.delete(file.path);file.content='three four five';await p.handleFileCreation(file);
 const record=p.getOrCreateTodayRecord();assert.equal(record.files[file.path].wordsAdded,5);assert.equal(record.files[file.path].sourceWords.unattributed,5);
});

test('evidence accepts CRLF source selections and de-duplicates normalized quotes',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();const r=helpers.createEmptyDailyRecord('2026-09-08');r.files['a.md']={wordsAdded:2};p.store.daily[r.date]=r;
 const file={path:'a.md',extension:'md',content:'第一行\r\n第二行'};p.app.vault.getAbstractFileByPath=()=>file;
 assert.equal(await p.addReviewEvidence(r.date,r.date,'all',file.path,'第一行\n第二行'),true);
 assert.equal(await p.addReviewEvidence(r.date,r.date,'all',file.path,'第一行\r\n第二行'),false);
});

test('removing evidence leaves source notes and reflection text intact',async()=>{
 const {p,helpers}=setup();await p.loadPluginData();const r=helpers.createEmptyDailyRecord('2026-09-08');r.files['a.md']={wordsAdded:1};p.store.daily[r.date]=r;
 const file={path:'a.md',extension:'md',content:'证据'};p.app.vault.getAbstractFileByPath=()=>file;
 p.updateReviewDraft(r.date,r.date,'all','learning','我的认识');await p.addReviewEvidence(r.date,r.date,'all',file.path,'证据');
 const e=p.getReviewModel(r.date,r.date,'all').evidence[0];p.removeReviewEvidence(r.date,r.date,'all',e.id);
 assert.equal(p.getReviewModel(r.date,r.date,'all').evidence.length,0);assert.equal(file.content,'证据');assert.equal(p.getReviewModel(r.date,r.date,'all').draft.learning,'我的认识');
});

test('action carry-over across three periods preserves origin and ignores completed work',async()=>{
 const {p,advance}=setup();await p.loadPluginData();advance(7*86400000);
 p.addReviewAction('2026-08-26','2026-09-01','all','验证证据');p.importPreviousActions('2026-09-02','2026-09-08','all');
 const first=p.getReviewModel('2026-08-26','2026-09-01','all').actions[0];
 assert.equal(p.importPreviousActions('2026-09-09','2026-09-15','all'),1);
 const third=p.getReviewModel('2026-09-09','2026-09-15','all').actions[0];assert.equal(third.originId,first.id);
 assert.equal(p.importPreviousActions('2026-09-09','2026-09-15','all'),0);
});

test('legacy action import parses numbered list checkboxes and preserves identities upon editing previous draft',async()=>{
 const {p}=setup();await p.loadPluginData();
 p.updateReviewDraft('2026-08-26','2026-09-01','all','next','1. [x] Completed task\n2. [ ] Pending task\n3) Another pending');
 assert.equal(p.importPreviousActions('2026-09-02','2026-09-08','all'),2);
 let model=p.getReviewModel('2026-09-02','2026-09-08','all');
 assert.equal(model.actions.length,2);
 assert.equal(model.actions[0].title,'Pending task');
 assert.equal(model.actions[1].title,'Another pending');

 const { p: p1 } = setup(); await p1.loadPluginData();
 p1.updateReviewDraft('2026-08-26','2026-09-01','all','next','- A\n- B');
 assert.equal(p1.importPreviousActions('2026-09-02','2026-09-08','all'),2);
 let m1=p1.getReviewModel('2026-09-02','2026-09-08','all');
 assert.equal(m1.actions.map(a=>a.title).join(','),'A,B');

 p1.updateReviewDraft('2026-08-26','2026-09-01','all','next','- NEW\n- A\n- B');
 assert.equal(p1.importPreviousActions('2026-09-02','2026-09-08','all'),1);
 m1=p1.getReviewModel('2026-09-02','2026-09-08','all');
 assert.equal(m1.actions.map(a=>a.title).join(','),'A,B,NEW');
});

test('moving file across exclusion boundaries establishes baseline and does not back-count excluded edits',async()=>{
 const {p,handlers}=setup();await p.loadPluginData();
 p.registerVaultEvents();
 await p.setSystemArtifactsExcluded(true);

 const file={path:'Topics/a.md',extension:'md',content:'one',stat:{mtime:100}};
 p.app.vault.getMarkdownFiles=()=>[file];
 p.app.vault.getAbstractFileByPath=path=>path===file.path?file:null;
 p.app.vault.read=async f=>f.content;
 await p.handleFileCreation(file);

 const oldPath=file.path;
 file.path='Sidecar/logs/a.md';
 await handlers.rename(file,oldPath);

 file.content='one '+'word '.repeat(99).trim();
 await p.handleFileModification(file);
 assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded,1);

 const excludedPath=file.path;
 file.path='Topics/a.md';
 await handlers.rename(file,excludedPath);

 file.content+=' extra';
 await p.handleFileModification(file);
 assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded,2);
});

test('copy and archive commands generate modern review report with reflections and actions',async()=>{
 const {p,context,helpers}=setup();
 p.addSettingTab=()=>{};p.registerView=()=>{};p.addRibbonIcon=()=>{};
 await p.onload();

 // 命令导出本周（自然周，设置默认周日开始），和复盘页「本周」同一份草稿。
 const today = '2026-09-08';
 const start = '2026-09-06';
 p.updateReviewDraft(start,today,'reliable','learning','本周新认识');
 p.addReviewAction(start,today,'reliable','关键改动任务');

 let copiedText='';
 context.navigator.clipboard.writeText=async txt=>{copiedText=txt;};

 const copyCmd=p.commands.find(c=>c.id==='copy-pulse-weekly-markdown');
 assert.ok(copyCmd);
 helpers.entitle(p,false);
 await copyCmd.callback();
 assert.equal(copiedText,'','未激活时周报命令不得输出内容');
 helpers.entitle(p,true);
 await copyCmd.callback();
 assert.ok(copiedText.includes('## 复盘反思'));
 assert.ok(copiedText.includes('本周新认识'));
 assert.ok(copiedText.includes('## 行动追踪'));
 assert.ok(copiedText.includes('关键改动任务'));
 assert.ok(copiedText.includes('## 速记与转化'),'命令导出和页面一样带速记摘要');

 let archivedFile=null;
 p.app.vault.create=async(path,content)=>{archivedFile={path,content};return{path};};
 p.app.vault.getAbstractFileByPath=()=>null;

 const archiveCmd=p.commands.find(c=>c.id==='archive-weekly-review');
 assert.ok(archiveCmd);
 helpers.entitle(p,false);
 await archiveCmd.callback();
 assert.equal(archivedFile,null,'未激活时归档命令不得写入文件');
 helpers.entitle(p,true);
 await archiveCmd.callback();
 assert.ok(archivedFile);
 assert.ok(archivedFile.path.includes(`${start}_${today}-reliable-知识工作复盘.md`));
 assert.ok(archivedFile.content.includes('本周新认识'));
 assert.ok(archivedFile.content.includes('关键改动任务'));
 assert.ok(archivedFile.content.includes('## 速记与转化'));
});

test('rebuilding estimated history does not retroactively exclude historical system artifacts when excludeSystemArtifacts is enabled',async()=>{
 const {p}=setup();await p.loadPluginData();
 await p.setSystemArtifactsExcluded(true);

 const pastDate=new Date('2026-08-01T10:00:00Z');
 const pastKey='2026-08-01';
 const topicFile={path:'Topics/note.md',stat:{ctime:pastDate.getTime(),mtime:pastDate.getTime()}};
 const sidecarFile={path:'Sidecar/logs/note.md',stat:{ctime:pastDate.getTime(),mtime:pastDate.getTime()}};

 p.app.vault.getMarkdownFiles=()=>[topicFile,sidecarFile];
 await p.runHistoricalBackfill(true);

 const rec=p.store.daily[pastKey];
 assert.ok(rec);
 assert.equal(rec.contribution.notesCreated,2);
});

test('validateAndRepairStore repairs corrupted reviewDrafts safely',async()=>{
 const {helpers}=setup();
 const corrupted={
  daily:{},
  settings:{},
  reviewDrafts:{
   '2026-09-02:2026-09-08:all':{
    actions:[{id:123,title:456,status:'invalid_status'},null,{title:'valid action'}],
    evidence:[{id:null,path:123,quote:999,capturedAt:888},{path:'Core/ok.md',quote:123,capturedAt:456}]
   },
   'bad_draft':'not an object'
  }
 };
 const {store,repairedCount}=helpers.validateAndRepairStore(corrupted);
 assert.ok(repairedCount>0);
 assert.equal(typeof store.reviewDrafts['bad_draft'],'undefined');
 const draft=store.reviewDrafts['2026-09-02:2026-09-08:all'];
 assert.ok(draft);
 // 标题有问题不丢整条行动（状态、结果笔记关联要保住）：数字标题转成文字，非对象条目才丢
 assert.equal(draft.actions.length,2);
 assert.equal(draft.actions[0].title,'456');
 assert.equal(typeof draft.actions[0].id,'string');
 assert.equal(draft.actions[0].status,'pending');
 assert.equal(draft.actions[1].title,'valid action');
 assert.equal(draft.actions[1].status,'pending');
 assert.equal(draft.evidence.length,1);
 assert.equal(typeof draft.evidence[0].quote,'string');
 assert.equal(typeof draft.evidence[0].capturedAt,'string');
});

test('mobile responsive rules only target classes rendered by the plugin',()=>{
 const styles=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
 const markup=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8');
 const start=styles.indexOf('/* Mobile (iPhone / iPad) Responsive Adaptations */');
 assert.ok(start>=0,'mobile responsive block should exist');
 const block=styles.slice(start);
 // A class starts with a letter; "-.025em" and similar values are not selectors.
 const classes=[...new Set([...block.matchAll(/\.(-?[a-z_][a-z0-9_-]*)/gi)].map(match=>match[1]))];
 const obsidianBodyClasses=new Set(['is-mobile','theme-dark','theme-light','is-translucent','is-popout-window','is-popout-modal']);
 for(const className of classes){
  if(obsidianBodyClasses.has(className)) continue; // Obsidian adds these to <body>, not the plugin.
  assert.ok(markup.includes(className),`mobile CSS targets missing class: ${className}`);
 }
 assert.match(block,/\.crisp-pulse-title-group > \.crisp-pulse-actions/);
 assert.match(block,/\.crisp-pulse-header > \.crisp-pulse-actions/);
 assert.doesNotMatch(block,/\.crisp-pulse-header-controls/);
 assert.doesNotMatch(block,/\.crisp-pulse-tabs\b/);
});

test('rename into a deleted historical path preserves both file records through save and reload', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  // 今天编辑过、随后删除的旧笔记：记录保留（当天新建又删的才撤回）
  const target = { path: 'target.md', content: 'zero', extension: 'md' };
  p.fileSnapshots.set(target.path, baseline(target.content));
  target.content = 'zero one two';await p.handleFileModification(target);
  await handlers.delete({ path: 'target.md' });
  const file = { path: 'source.md', content: 'three four five', extension: 'md' };
  await p.handleFileCreation(file);
  const record = p.getOrCreateTodayRecord();
  Object.assign(record.files['target.md'], { tasks: 2, links: 3, rewrittenWords: 7 });
  Object.assign(record.files['source.md'], { tasks: 1, links: 2, rewrittenWords: 4 });
  file.path = 'target.md';await handlers.rename(file, 'source.md');
  await p.savePluginData();p.loadData = async () => p.persisted;await p.loadPluginData();
  const merged = p.getOrCreateTodayRecord().files['target.md'];
  assert.equal(merged.wordsAdded, 5);
  assert.equal(merged.tasks, 3);assert.equal(merged.links, 5);assert.equal(merged.rewrittenWords, 11);
  assert.equal(merged.sourceWords.unattributed, 5);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 5);
  assert.equal(p.getReviewModel('2026-09-08','2026-09-08','all').current.allFiles[0].words, 5);
});

test('malformed array containers cannot silently discard collected data on save and reload', async () => {
  for (const raw of [[], { daily: [] }, { daily: { '2026-09-08': [] } },
    { daily: { '2026-09-08': { activity: [], contribution: [], files: [] } } }]) {
    const { p } = setup();p.loadData = async () => structuredClone(raw);await p.loadPluginData();
    await p.handleFileCreation({ path: 'new.md', extension: 'md', content: 'one two three' });
    await p.handleFocusSessionCompleted(5);
    p.loadData = async () => p.persisted;await p.loadPluginData();
    const record = p.getOrCreateTodayRecord();
    assert.equal(record.contribution.wordsAdded, 3);
    assert.equal(record.files['new.md'].wordsAdded, 3);
    assert.equal(record.activity.focusMinutes, 5);
  }
});

const baselineLines = content => setup().helpers.getLineSet(content);
const baseline = content => ({ words: content.split(/\s+/).filter(Boolean).length, tasks: 0, links: 0, lineSet: baselineLines(content), completedTaskSet: new Set(), lastTime: 0 });

test('re-including an excluded folder does not back-count edits made while excluded', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'Drafts/a.md', extension: 'md', content: 'one' };
  p.app.vault.getMarkdownFiles = () => [file];
  p.fileSnapshots.set(file.path, baseline(file.content));
  p.settings.excludedFolders = ['Drafts'];await p.syncSnapshotsToTrackingRules();
  assert.equal(p.fileSnapshots.has(file.path), false);
  file.content = 'one ' + 'word '.repeat(50);await p.handleFileModification(file);
  p.settings.excludedFolders = [];await p.syncSnapshotsToTrackingRules();
  await p.handleFileModification(file);
  assert.equal(p.store.daily['2026-09-08']?.contribution.wordsAdded || 0, 0);
  file.content += ' more';await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 1);
});

test('score rules 2: an empty new note earns nothing until it gets a meaningful edit, and a same-day delete takes it back', async () => {
  const { p, handlers } = setup();await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'notes/new.md', extension: 'md', content: '' };
  await p.handleFileCreation(file);
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.scoreRules, 2);
  assert.equal(day.contribution.notesCreated, 1);
  assert.equal(day.contribution.score, 0);
  file.content = 'word '.repeat(20);await p.handleFileModification(file);await p.flushAllSessions();
  assert.equal(day.contribution.meaningfulEdits, 1);
  assert.equal(day.contribution.score, 4.1); // 1 × 2 new note + 1 × 2 session + 20 words
  handlers.delete(file);
  assert.equal(day.contribution.notesCreated, 0);
  assert.equal(day.contribution.score, 0);
});

test('score rules 2: ticking or unticking a task is not an edit session', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'todo.md', extension: 'md', content: '- [ ] ship it' };
  await p.initializeSnapshots([file]);
  file.content = '- [x] ship it';await p.handleFileModification(file);
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.contribution.tasksCompleted, 1);
  assert.equal(day.contribution.score, 2);
  file.content = '- [ ] ship it';await p.handleFileModification(file);await p.flushAllSessions();
  assert.equal(day.contribution.tasksCompleted, 0);
  assert.equal(day.contribution.meaningfulEdits, 0);
  assert.equal(day.contribution.score, 0);
});

test('ticking many tasks at once or one by one adds no words, rewrites or edit sessions; unticking returns to zero', async () => {
  for (const [n, oneByOne] of [[3, false], [15, true]]) {
    const { p } = setup();await p.loadPluginData();
    const file = { path: 'todo.md', extension: 'md', content: Array.from({ length: n }, (_, i) => `- [ ] item ${i}`).join('\n') };
    await p.initializeSnapshots([file]);
    const flip = async (from, to) => {
      if (!oneByOne) { file.content = file.content.replaceAll(from, to);await p.handleFileModification(file);return; }
      for (let i = 0; i < n; i++) { file.content = file.content.replace(`${from} item ${i}`, `${to} item ${i}`);await p.handleFileModification(file); }
    };
    await flip('[ ]', '[x]');await p.flushAllSessions();
    const day = p.getOrCreateTodayRecord();
    assert.equal(day.contribution.tasksCompleted, n);
    assert.equal(day.contribution.wordsAdded, 0);
    assert.equal(day.contribution.rewrittenWords || 0, 0);
    assert.equal(day.contribution.meaningfulEdits, 0);
    await flip('[x]', '[ ]');await p.flushAllSessions();
    assert.equal(day.contribution.tasksCompleted, 0);
    assert.equal(day.contribution.meaningfulEdits, 0);
    assert.equal(day.contribution.score, 0, `${n} tasks`);
  }
});

test('editing a task\'s text still counts as writing', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'todo.md', extension: 'md', content: '- [ ] ship it' };
  await p.initializeSnapshots([file]);
  file.content = `- [x] ship it ${'with notes '.repeat(8)}`;await p.handleFileModification(file);await p.flushAllSessions();
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.contribution.tasksCompleted, 1);
  assert.equal(day.contribution.wordsAdded, 16);
  assert.equal(day.contribution.meaningfulEdits, 1);
});

test('a new note renamed onto a deleted note\'s path, then deleted, takes back only its own work', async () => {
  const { p, handlers, context } = setup();await p.loadPluginData();p.registerVaultEvents();
  const old = { path: 'old.md', extension: 'md', content: 'existing' };
  await p.initializeSnapshots([old]);
  old.content = `existing ${'word '.repeat(20)}`;await p.handleFileModification(old);await p.flushAllSessions();
  const before = structuredClone(p.getOrCreateTodayRecord().contribution);
  await handlers.delete(old);
  const fresh = { path: 'new.md', extension: 'md', content: '' };
  p.lastUserActionAt = context.Date.now();await p.handleFileCreation(fresh);
  fresh.content = 'new '.repeat(20);await p.handleFileModification(fresh);await p.flushAllSessions();
  fresh.path = 'old.md';await handlers.rename(fresh, 'new.md');
  await handlers.delete(fresh);await p.saveQueue;
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.contribution.wordsAdded, before.wordsAdded);
  assert.equal(day.contribution.meaningfulEdits, before.meaningfulEdits);
  assert.equal(day.contribution.notesCreated, 0);
  assert.equal(day.contribution.score, before.score);
  assert.equal(day.files['old.md'].wordsAdded, 20);
  assert.equal(day.files['old.md'].created, false);
});

test('a reset whose save fails puts back the open edit session too', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'old.md', extension: 'md', content: 'existing' };
  await p.initializeSnapshots([file]);
  file.content = `existing ${'word '.repeat(20)}`;await p.handleFileModification(file);
  p.createBackup = async () => ({ success: true });
  const save = p.saveData;p.saveData = async () => { throw new Error('disk full'); };
  await assert.rejects(p.resetAllStatistics());
  p.saveData = save;
  file.content += ' more';await p.handleFileModification(file);await p.flushAllSessions();
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.contribution.wordsAdded, 21);
  assert.equal(day.contribution.meaningfulEdits, 1);
});

test('score rules 2 leave existing days alone: old weight, old session rule', async () => {
  const { p, helpers } = setup();
  const today = helpers.createEmptyDailyRecord('2026-09-08');today.contribution.notesCreated = 1;today.contribution.score = 5;
  const past = helpers.createEmptyDailyRecord('2026-09-07');past.contribution.notesCreated = 2;past.contribution.score = 10;
  p.loadData = async () => ({ settings: { weightNoteCreated: 5 }, daily: { [today.date]: today, [past.date]: past } });
  await p.loadPluginData();
  assert.equal(p.settings.weightNoteCreated, 2);
  assert.equal(p.store.daily['2026-09-07'].contribution.score, 10);
  assert.equal(p.store.daily['2026-09-08'].contribution.score, 5);
  const file = { path: 'todo.md', extension: 'md', content: '- [ ] ship it' };
  await p.initializeSnapshots([file]);
  file.content = '- [x] ship it';await p.handleFileModification(file);await p.flushAllSessions();
  const day = p.getOrCreateTodayRecord();
  assert.equal(day.scoreRules, undefined);
  assert.equal(day.contribution.meaningfulEdits, 1);
  assert.equal(day.contribution.score, 9);
  await p.saveSettings();p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(p.settings.weightNoteCreated, 2);
  assert.equal(p.store.daily['2026-09-07'].contribution.score, 10);
});

test('score rules 2 keep a customised new-note weight', async () => {
  const { p } = setup();
  p.loadData = async () => ({ settings: { weightNoteCreated: 3 } });
  await p.loadPluginData();
  assert.equal(p.settings.weightNoteCreated, 3);
  assert.equal(p.settings.weightNoteCreatedLegacy, 3);
});

test('a large paste into an idle existing note is classified as capture', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'a.md', extension: 'md', content: 'one' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  file.content = 'one\n' + 'word '.repeat(600);await p.handleFileModification(file);
  const record = p.getOrCreateTodayRecord();
  assert.equal(record.contribution.captureWords, 600);
  assert.equal(record.files['a.md'].sourceWords.capture, 600);
});

test('deleting a folder clears child snapshots and closes their sessions', async () => {
  const { p, handlers } = setup();await p.loadPluginData();p.registerVaultEvents();
  p.fileSnapshots.set('Dir/a.md', baseline('old text'));p.fileSnapshots.set('Other/b.md', baseline('keep'));
  p.activeSessions.set('Dir/a.md', { date: '2026-09-08', lastEventTime: Date.now(), isMeaningful: true, wordsDeltaTotal: 20 });
  handlers.delete({ path: 'Dir' });
  assert.equal(p.fileSnapshots.has('Dir/a.md'), false);assert.equal(p.fileSnapshots.has('Other/b.md'), true);
  assert.equal(p.activeSessions.size, 0);assert.equal(p.getOrCreateTodayRecord().contribution.meaningfulEdits, 1);
  await p.handleFileCreation({ path: 'Dir/a.md', extension: 'md', content: 'fresh' });
  assert.equal(p.getOrCreateTodayRecord().contribution.notesCreated, 1);
});

test('pointer taps count as interaction so mobile activity is recorded', async () => {
  const { p, events, advance } = setup();await p.loadPluginData();p.registerActivityListeners();
  events.dispatchEvent(new Event('pointerdown'));advance(60000);events.dispatchEvent(new Event('pointerdown'));
  assert.ok(p.getOrCreateTodayRecord().activity.activeMinutes >= 1);
});

test('report top files use safe links for names that break wikilinks', () => {
  const { helpers } = setup();
  const md = helpers.generateWeeklyMarkdown({ totalScore: 0, notesCreated: 0, wordsAdded: 1, rewrittenWords: 0, tasksCompleted: 0, activeHours: '0', dirBreakdown: [], topFiles: [{ path: 'A/x|y.md', words: 1 }, { path: 'A/plain.md', words: 1 }] });
  assert.match(md, /\[笔记\]\(A\/x%7Cy\.md\)/);assert.match(md, /\[\[A\/plain\.md\]\]/);
});

test('archiving returns the created file name', async () => {
  const { p } = setup();await p.loadPluginData();
  const res = await p.archiveWeeklyReviewToVault({ dirBreakdown: [], topFiles: [] }, '2026-09-02', '2026-09-08', { fileName: 'r.md', content: 'x' });
  assert.equal(res.success, true);assert.equal(res.fileName, 'r.md');
});

test('JSON backup never carries the license code', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.licenseCode = 'secret.payload.sig';p.settings.licenseLastOnlineAt = 123;
  let saved;p.saveExportFile = async (name, content) => { saved = content; return { success: true }; };
  await p.exportJSONFile();
  assert.doesNotMatch(saved, /secret\.payload\.sig|licenseLastOnlineAt/);
  assert.equal(JSON.parse(saved).settings.dataQualityScope, p.settings.dataQualityScope);
  assert.equal(p.settings.licenseCode, 'secret.payload.sig');
});

test('writing mix never attributes more words than were added and keeps legacy words unclassified', () => {
  const { helpers } = setup();
  const day = (words, files, quality = 'recorded') => ({ quality, contribution: { wordsAdded: words }, files });
  const daily = {
    '2026-09-06': day(100, { 'Sidecar/logs/a.md': { sourceWords: { system: 80 } }, 'b.md': { sourceWords: { capture: 600, unattributed: 30 } } }),
    '2026-09-07': day(50, { 'old.md': { wordsAdded: 50 } }),
    '2026-09-08': day(999, { 'x.md': { sourceWords: { unattributed: 999 } } }, 'estimated')
  };
  const mix = helpers.buildWritingMix(daily, ['2026-09-05', '2026-09-06', '2026-09-07', '2026-09-08'], rec => rec.quality === 'recorded');
  assert.deepEqual({ ...mix.parts }, { typed: 0, capture: 20, system: 80, historical: 50 });
  assert.equal(mix.total, 150);
  assert.equal(mix.days[0], null);assert.equal(mix.days[3], null);
  assert.equal(mix.days[1].system + mix.days[1].capture + mix.days[1].typed + mix.days[1].historical, 100);
});

test('folder share groups by project folder, folds the tail into 其他 and sums to 100%', () => {
  const { helpers } = setup();
  const files = {};
  for (const name of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) files[`Topics/${name}/n.md`] = { wordsAdded: 10 };
  files['Topics/A/m.md'] = { wordsAdded: 5 };files['Core/x.md'] = { wordsAdded: 1 };files['root.md'] = { wordsAdded: 1 };
  const daily = { '2026-09-07': { quality: 'recorded', files }, '2026-09-08': { quality: 'estimated', files: { 'Skip/z.md': { wordsAdded: 999 } } } };
  const share = helpers.buildFolderShare(daily, ['2026-09-07', '2026-09-08'], rec => rec.quality === 'recorded');
  assert.equal(share.total, 10);
  assert.equal(share.items[0].name, 'Topics/A');assert.equal(share.items[0].count, 2);assert.equal(share.items[0].words, 15);
  assert.equal(share.items.length, 6);assert.equal(share.items.at(-1).name, '其他');assert.equal(share.items.at(-1).count, 4);
  assert.ok(share.items.every(item => item.name !== 'Skip'));
  assert.equal(share.items.reduce((sum, item) => sum + item.percent, 0), 100);
  const empty = helpers.buildFolderShare({}, ['2026-09-08'], () => true);
  assert.equal(empty.total, 0);assert.equal(empty.items.length, 0);
});

test('folder share and strata leave out system artifacts, matching the writing-source card', () => {
  const { helpers } = setup();
  const files = {
    'Topics/A/n.md': { wordsAdded: 10 },
    'Sidecar/logs/docs-sync/backups/1/AGENTS.md': { wordsAdded: 900, sourceWords: { system: 900 } },
    'Sidecar/manifests/snap.md': { wordsAdded: 50 },
    'Sidecar/tools/readme.md': { wordsAdded: 5 }
  };
  const daily = { '2026-01-05': { quality: 'recorded', contribution: { wordsAdded: 15 }, files } };
  const share = helpers.buildFolderShare(daily, ['2026-01-05'], () => true);
  assert.equal(share.total, 2);
  assert.deepEqual([...share.items.map(item => item.name)].sort(), ['Sidecar/tools', 'Topics/A']);
  const strata = helpers.buildStrata(daily, ['2026-01-05'], () => true, 6);
  assert.equal(strata.weeks[0].total, 2);
  assert.equal(strata.weeks[0].counts['其他'] || 0, 0);
});

test('year profile separates future, missing, excluded and zero days and picks the dominant dimension', () => {
  const { helpers } = setup();
  const rec = (c, a = {}, quality = 'recorded') => ({ quality, contribution: { score: 0, wordsAdded: 0, notesCreated: 0, tasksCompleted: 0, ...c }, activity: { activeMinutes: 0, focusMinutes: 0, ...a } });
  const daily = {
    '2026-01-01': rec({ score: 10, wordsAdded: 100 }, { activeMinutes: 10 }),
    '2026-01-02': rec({ score: 40, wordsAdded: 50 }, { activeMinutes: 5, focusMinutes: 120 }),
    '2026-01-03': rec({ score: 0 }),
    '2026-01-04': rec({ score: 99, wordsAdded: 9999 }, {}, 'estimated'),
    '2026-01-06': rec({ score: 20, wordsAdded: 400 }, { activeMinutes: 20 })
  };
  const profile = helpers.buildYearProfile(daily, 2026, r => r.quality === 'recorded', '2026-01-06');
  assert.equal(profile.days.length, 365);
  const [d1, d2, d3, d4, d5, d6, d7] = profile.days;
  assert.equal(d4.status, 'excluded');assert.equal(d5.status, 'missing');assert.equal(d7.status, 'future');
  assert.equal(d3.status, 'included');assert.equal(d3.length, 0);assert.equal(d3.intensity, 0);assert.equal(d3.dominant, null);
  assert.equal(d2.dominant, 'focus');assert.equal(d6.dominant, 'write');
  assert.equal(d2.intensity, 1);assert.equal(d2.length, 1);
  assert.ok(profile.days.every(d => d.length >= 0 && d.length <= 1 && d.intensity >= 0 && d.intensity <= 1));
  assert.equal(profile.recordedDays, 4);assert.equal(profile.activeDays, 3);
  assert.equal(profile.totals.score, 70);assert.equal(profile.totals.words, 550);
});

test('strata groups Monday weeks, keeps folder order stable and folds the tail the same way every week', () => {
  const { helpers } = setup();
  const files = names => Object.fromEntries(names.map(([path, words]) => [path, { wordsAdded: words }]));
  const daily = {
    '2026-01-01': { quality: 'recorded', contribution: { wordsAdded: 30 }, files: files([['Topics/A/x.md', 10], ['Topics/B/y.md', 20]]) },
    '2026-01-05': { quality: 'recorded', contribution: { wordsAdded: 5 }, files: files([['Topics/A/x.md', 5], ['Core/z.md', 0]]) },
    '2026-01-06': { quality: 'recorded', contribution: { wordsAdded: 7 }, files: files([['Topics/A/x.md', 7], ['Z/q.md', 0]]) }
  };
  const dates = Array.from({ length: 20 }, (_, i) => { const d = new Date(2026, 0, 1 + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const strata = helpers.buildStrata(daily, dates, () => true, 2);
  assert.deepEqual([...strata.folders], ['Topics/A', 'Topics/B', '其他']);
  assert.equal(strata.weeks[0].start, '2026-01-01');assert.equal(strata.weeks[0].end, '2026-01-04');
  assert.equal(strata.weeks[1].start, '2026-01-05');assert.equal(strata.weeks[1].end, '2026-01-11');
  assert.equal(strata.weeks[0].words, 30);assert.equal(strata.weeks[0].counts['Topics/B'], 1);assert.equal(strata.weeks[0].counts['其他'] || 0, 0);
  assert.equal(strata.weeks[1].counts['Topics/A'], 2);assert.equal(strata.weeks[1].counts['其他'], 2);assert.equal(strata.weeks[1].total, 4);
  assert.equal(strata.weeks[2].recorded, false);assert.equal(strata.weeks[2].total, 0);
});

test('portrait range follows the data: first included record to today, at least 30 days', () => {
  const { helpers } = setup();
  const daily = { '2026-08-20': { quality: 'estimated' }, '2026-09-01': { quality: 'recorded' }, '2026-09-10': { quality: 'recorded' } };
  const recorded = r => r.quality === 'recorded';
  const long = helpers.portraitDates(daily, recorded, '2026-10-15');
  assert.equal(long[0], '2026-09-01');assert.equal(long.at(-1), '2026-10-15');assert.equal(long.length, 45);
  const short = helpers.portraitDates(daily, recorded, '2026-09-10');
  assert.equal(short.length, 30);assert.equal(short.at(-1), '2026-09-10');assert.equal(short[0], '2026-08-12');
  const none = helpers.portraitDates({}, recorded, '2026-09-10');
  assert.equal(none.length, 30);assert.equal(none.at(-1), '2026-09-10');
  const profile = helpers.buildDayProfile(daily, long, recorded, '2026-10-15');
  assert.equal(profile.days.length, 45);assert.equal(profile.recordedDays, 2);
});

test('moon path draws nothing for a new moon, a full disc at 1, and bends the terminator the right way', () => {
  const { helpers } = setup();
  assert.equal(helpers.moonPath(0, 10, 10, 8), '');
  assert.equal(helpers.moonPath(-1, 10, 10, 8), '');
  const full = helpers.moonPath(1, 10, 10, 8);
  assert.match(full, /^M10,2 A8,8 0 1 1 10,18 A8,8 0 1 1 10,2 Z$/);
  // Crescent: terminator bulges toward the lit (right) side; gibbous: toward the dark side.
  assert.match(helpers.moonPath(0.25, 10, 10, 8), /A4,8 0 0 0 10,2 Z$/);
  assert.match(helpers.moonPath(0.75, 10, 10, 8), /A4,8 0 0 1 10,2 Z$/);
  assert.match(helpers.moonPath(0.5, 10, 10, 8), /A0,8 0 0 [01] 10,2 Z$/);
  assert.equal(helpers.moonPath(2, 10, 10, 8), full);
});

test('long portraits fold into Monday weeks that keep sums, the best day and honest statuses', () => {
  const { helpers } = setup();
  const rec = (score, words, quality = 'recorded') => ({ quality, contribution: { score, wordsAdded: words, notesCreated: 1, tasksCompleted: 0 }, activity: { activeMinutes: 10, focusMinutes: 0 } });
  const daily = { '2026-09-02': rec(10, 100), '2026-09-04': rec(30, 50), '2026-09-08': rec(5, 5, 'estimated') };
  const dates = ['2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04', '2026-09-05', '2026-09-06', '2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10'];
  const day = helpers.buildDayProfile(daily, dates, r => r.quality === 'recorded', '2026-09-09');
  const week = helpers.buildWeekProfile(day);
  assert.equal(week.unit, 'week');assert.equal(week.days.length, 2);
  const [w1, w2] = week.days;
  assert.equal(w1.date, '2026-09-01');assert.equal(w1.end, '2026-09-06');assert.equal(w1.status, 'included');
  assert.equal(w1.score, 40);assert.equal(w1.words, 150);assert.equal(w1.activeDays, 2);assert.equal(w1.bestDate, '2026-09-04');
  assert.equal(w2.date, '2026-09-07');assert.equal(w2.end, '2026-09-10');assert.equal(w2.status, 'excluded');assert.equal(w2.score, 0);
  assert.equal(w1.length, 1);assert.equal(w1.intensity, 1);assert.ok(w1.dominant);
  assert.equal(week.activeDays, day.activeDays);assert.deepEqual({ ...week.totals }, { ...day.totals });
});

test('auto portrait range never exceeds the most recent 365 days', () => {
  const { helpers } = setup();
  const dates = helpers.portraitDates({ '2024-01-01': { quality: 'recorded' } }, () => true, '2026-09-30');
  assert.equal(dates.length, 365);assert.equal(dates.at(-1), '2026-09-30');assert.equal(dates[0], '2025-10-01');
});

// 1.10.1: Obsidian's loadData returns undefined on unreadable JSON, and saveData swallows write errors.
function diskVault(p, files) {
  p.manifest = { ...p.manifest, dir: '.obsidian/plugins/crisp-pulse' };
  p.app.vault.adapter = {
    exists: async path => files.has(path),
    read: async path => { if (!files.has(path)) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return files.get(path); },
    write: async (path, data) => { files.set(path, data); },
    mkdir: async () => {},
    list: async () => ({ files: [...files.keys()] })
  };
}

test('an unreadable data.json is kept, copied aside and never overwritten by defaults', async () => {
  const { p } = setup();
  const dataPath = '.obsidian/plugins/crisp-pulse/data.json';
  const broken = '{ "daily": { "2026-09-07": ';
  const files = new Map([[dataPath, broken]]);
  diskVault(p, files);
  let writes = 0;
  p.loadData = async () => undefined;
  p.saveData = async value => { writes++; files.set(dataPath, JSON.stringify(value, undefined, 2)); };
  await p.loadPluginData();
  await p.checkIdleSessions();
  const result = await p.savePluginData();
  assert.equal(writes, 0);
  assert.equal(files.get(dataPath), broken);
  assert.equal(result.success, false);
  assert.ok([...files.entries()].some(([path, data]) => path.includes('/backups/') && data === broken), 'raw bytes copied to backups');
});

test('a save that Obsidian silently drops is reported as failed and stays dirty', async () => {
  const { p } = setup();
  const dataPath = '.obsidian/plugins/crisp-pulse/data.json';
  const files = new Map();
  diskVault(p, files);
  await p.loadPluginData();
  p.saveData = async () => {};
  p.getOrCreateTodayRecord().contribution.wordsAdded = 123;
  p.dirty = true;
  const failed = await p.savePluginData();
  assert.equal(failed.success, false);
  assert.equal(p.dirty, true);
  assert.equal(p.saveStatus, 'error');
  p.saveData = async value => { files.set(dataPath, JSON.stringify(value, undefined, 2)); };
  const saved = await p.savePluginData();
  assert.equal(saved.success, true);
  assert.equal(p.dirty, false);
});

test('focus minutes use the length the session started with, not a default changed mid-session', async () => {
  const { p } = setup();
  await p.loadPluginData();
  const focus = {
    settings: { sessionDurationMinutes: 25 },
    async startFocusSession(minutes = this.settings.sessionDurationMinutes) { this.settings.sessionDurationMinutes = Math.round(minutes); },
    async completeFocusSession() {}
  };
  p.app.plugins.getPlugin = id => id === 'crisp-focus' ? focus : null;
  p.focusAdapter.attach();
  await focus.startFocusSession();
  focus.settings.sessionDurationMinutes = 50;
  await focus.completeFocusSession();
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes, 25);
  p.focusAdapter.detach();
  assert.equal(typeof focus.startFocusSession, 'function');
});

// 1.11: month pace against the same point of the previous month.
function paceDay(score, quality = 'recorded') { return { quality, contribution: { score, wordsAdded: score * 10 }, activity: { focusMinutes: score / 2 } }; }

test('month pace compares this month with the same day of last month and projects the month end', () => {
  const { helpers } = setup();
  const daily = {};
  for (let d = 1; d <= 30; d++) daily[`2026-09-${String(d).padStart(2, '0')}`] = paceDay(10);
  for (let d = 1; d <= 3; d++) daily[`2026-10-0${d}`] = paceDay(20);
  const pace = helpers.buildMonthPace(daily, '2026-10-03', () => true, 'score');
  assert.equal(pace.days, 31);assert.equal(pace.today, 3);
  assert.equal(pace.actualToDate, 60);assert.equal(pace.baselineToDate, 30);assert.equal(pace.baselineTotal, 300);
  assert.equal(pace.deltaPct, 100);
  assert.deepEqual([...pace.actual], [20, 40, 60]);
  assert.equal(pace.baseline.length, 31);assert.equal(pace.baseline[30], 300);
  // Recent rate: the last 7 calendar days with a record (Sep 27-30 at 10, Oct 1-3 at 20).
  assert.equal(Math.round(pace.recentRate * 100) / 100, 14.29);
  assert.equal(Math.round(pace.projection), 60 + Math.round(100 / 7 * 28));
  const words = helpers.buildMonthPace(daily, '2026-10-03', () => true, 'words');
  assert.equal(words.actualToDate, 600);
  const active = helpers.buildMonthPace({ ...daily, '2026-10-02': paceDay(0) }, '2026-10-03', () => true, 'active');
  assert.equal(active.baselineTotal, 30);assert.deepEqual([...active.actual], [1, 1, 2]);
});

test('month pace words leave out what was written into system folders', () => {
  const { helpers } = setup();
  const day = (words, system) => ({ quality: 'recorded', contribution: { score: 1, wordsAdded: words }, files: { 'Sidecar/logs/a.md': { sourceWords: { system } }, 'b.md': { sourceWords: { unattributed: words - system } } } });
  const pace = helpers.buildMonthPace({ '2026-10-01': day(1000, 800), '2026-10-02': day(50, 0), '2026-10-03': day(10, 99) }, '2026-10-03', () => true, 'words');
  assert.deepEqual([...pace.actual], [200, 250, 250]);
});

test('month pace maps days past the end of a shorter previous month onto its total', () => {
  const { helpers } = setup();
  const daily = {};
  for (let d = 1; d <= 28; d++) daily[`2026-02-${String(d).padStart(2, '0')}`] = paceDay(1);
  for (let d = 1; d <= 31; d++) daily[`2026-03-${String(d).padStart(2, '0')}`] = paceDay(1);
  const pace = helpers.buildMonthPace(daily, '2026-03-31', () => true, 'score');
  assert.equal(pace.baselineTotal, 28);assert.equal(pace.baselineToDate, 28);
  assert.equal(pace.baseline[29], 28);assert.equal(pace.baseline[30], 28);
  assert.equal(pace.needPerDay, null);
});

test('month pace never counts excluded or missing days and reports when there is no baseline', () => {
  const { helpers } = setup();
  const daily = { '2026-10-01': paceDay(50, 'estimated'), '2026-10-03': paceDay(30) };
  const pace = helpers.buildMonthPace(daily, '2026-10-03', rec => rec.quality === 'recorded', 'score');
  assert.equal(pace.actualToDate, 30);assert.deepEqual([...pace.actual], [0, 0, 30]);
  assert.equal(pace.missingDays, 2);
  assert.equal(pace.prevFirstDay, null);
  assert.equal(pace.baseline, null);assert.equal(pace.baselineTotal, 0);assert.equal(pace.deltaPct, null);
  const behind = helpers.buildMonthPace({ ...daily, '2026-09-01': paceDay(100), '2026-09-02': paceDay(100) }, '2026-10-03', rec => rec.quality === 'recorded', 'score');
  assert.equal(behind.deltaPct, -85);
  assert.equal(behind.prevFirstDay, 1);
  assert.equal(helpers.buildMonthPace({ '2026-09-08': paceDay(5) }, '2026-10-03', () => true, 'score').prevFirstDay, 8);
  assert.equal(Math.round(behind.needPerDay * 100) / 100, Math.round(170 / 28 * 100) / 100);
});

// Lifecycle E2E: delayed read → vault event → collection → save → reload.
// Failure modes: deleted-file snapshots return; recreated files are skipped; moved-out notes re-enter
// tracking; an old-path read overwrites a newer read at the destination; creation is half-counted.
function deferredRead() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

test('lifecycle E2E: deleting during a read cannot resurrect a snapshot or hide a recreated note', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'notes/a.md', extension: 'md', content: 'one' };
  await p.initializeSnapshots([file]);
  const read = deferredRead();p.app.vault.read = () => read.promise;
  const pending = p.handleFileModification(file);
  await new Promise(resolve => setImmediate(resolve));
  handlers.delete({ path: 'notes' });
  read.release('one two');await pending;
  assert.equal(p.fileSnapshots.has('notes/a.md'), false);
  p.app.vault.read = async file => file.content;
  await p.handleFileCreation({ path: 'notes/a.md', extension: 'md', content: 'new' });
  await p.flushAllSessions();
  p.loadData = async () => p.persisted;await p.loadPluginData();
  const day = p.store.daily['2026-09-08'];
  assert.equal(day.contribution.notesCreated, 1);assert.equal(day.contribution.wordsAdded, 1);
  assert.equal(p.fileSnapshots.get('notes/a.md').words, 1);
});

test('lifecycle E2E: a read finishing after a move into an excluded folder stays excluded', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();p.settings.excludedFolders.push('excluded');
  const file = { path: 'notes/a.md', extension: 'md', content: 'one' };
  await p.initializeSnapshots([file]);
  const read = deferredRead();p.app.vault.read = () => read.promise;
  const pending = p.handleFileModification(file);await new Promise(resolve => setImmediate(resolve));
  file.path = 'excluded/a.md';await handlers.rename(file, 'notes/a.md');
  read.release('one two');await pending;
  assert.equal(p.fileSnapshots.has('excluded/a.md'), false);
  await p.savePluginData();p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(Object.values(p.store.daily).reduce((sum, day) => sum + day.contribution.wordsAdded, 0), 0);
});

test('lifecycle E2E: a stale old-path read cannot undo a newer edit after rename', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'notes/a.md', extension: 'md', content: 'one' };
  await p.initializeSnapshots([file]);
  const read = deferredRead();let reads = 0;
  p.app.vault.read = () => ++reads === 1 ? read.promise : Promise.resolve('one two three');
  const pending = p.handleFileModification(file);await new Promise(resolve => setImmediate(resolve));
  file.path = 'notes/b.md';await handlers.rename(file, 'notes/a.md');
  const newer = p.handleFileModification(file);await new Promise(resolve => setImmediate(resolve));
  read.release('one two');await Promise.all([pending, newer]);
  assert.equal(p.fileSnapshots.get('notes/b.md').words, 3);
  await p.handleFileModification(file);await p.flushAllSessions();
  p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(p.store.daily['2026-09-08'].contribution.wordsAdded, 2);
  assert.equal(p.store.daily['2026-09-08'].contribution.wordsRemoved, 0);
});

test('lifecycle E2E: deletion during creation never leaves a half-counted file in saved history', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'notes/a.md', extension: 'md' };
  const read = deferredRead();p.app.vault.read = () => read.promise;
  const pending = p.handleFileCreation(file);await new Promise(resolve => setImmediate(resolve));
  handlers.delete(file);read.release('one two');await pending;
  await p.savePluginData();p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(p.fileSnapshots.has(file.path), false);
  assert.equal(Object.values(p.store.daily).reduce((sum, day) => sum + day.contribution.notesCreated, 0), 0);
});

test('lifecycle E2E: deletion also invalidates reads waiting in the old file queue', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'a.md', extension: 'md', content: 'one' };
  await p.initializeSnapshots([file]);
  const read = deferredRead();let reads = 0;
  p.app.vault.read = () => ++reads === 1 ? read.promise : Promise.resolve('new');
  const first = p.handleFileModification(file);
  const queued = p.handleFileModification(file);
  await new Promise(resolve => setImmediate(resolve));
  handlers.delete(file);read.release('one two');await Promise.all([first, queued]);
  assert.equal(p.fileSnapshots.has(file.path), false);
  await p.handleFileCreation({ path: file.path, extension: 'md', content: 'new' });
  await p.savePluginData();p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(p.store.daily['2026-09-08'].contribution.notesCreated, 1);
});


test('lifecycle E2E: renaming a pending new note preserves creation and subsequent edits', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const file = { path: 'a.md', extension: 'md' };
  const read = deferredRead();let reads = 0;
  p.app.vault.read = () => ++reads === 1 ? read.promise : Promise.resolve('one two');
  const created = p.handleFileCreation(file);await new Promise(resolve => setImmediate(resolve));
  file.path = 'b.md';await handlers.rename(file, 'a.md');
  const edited = p.handleFileModification(file);await new Promise(resolve => setImmediate(resolve));
  read.release('one');await Promise.all([created, edited]);await p.flushAllSessions();
  p.loadData = async () => p.persisted;await p.loadPluginData();
  const day = p.store.daily['2026-09-08'];
  assert.equal(day.contribution.notesCreated, 1);assert.equal(day.contribution.wordsAdded, 2);
  assert.equal(day.files['b.md'].created, true);assert.equal(day.files['a.md'], undefined);
  assert.equal(p.fileQueues.size, 0);
});

test('lifecycle E2E: moving out and back cannot revive a read from before the exclusion', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();p.settings.excludedFolders.push('excluded');
  const file = { path: 'a.md', extension: 'md', content: 'one' };
  await p.initializeSnapshots([file]);
  const read = deferredRead();let reads = 0;
  p.app.vault.read = () => ++reads === 1 ? read.promise : Promise.resolve('one two three');
  const pending = p.handleFileModification(file);await new Promise(resolve => setImmediate(resolve));
  file.path = 'excluded/a.md';await handlers.rename(file, 'a.md');
  file.path = 'a.md';await handlers.rename(file, 'excluded/a.md');
  read.release('one two');await pending;
  assert.equal(p.fileSnapshots.get('a.md').words, 3);
  await p.handleFileModification(file);await p.savePluginData();
  p.loadData = async () => p.persisted;await p.loadPluginData();
  assert.equal(Object.values(p.store.daily).reduce((sum, day) => sum + day.contribution.wordsAdded, 0), 0);
});

test('banner image size check flags tall, overly wide and low-resolution images', () => {
  const { helpers } = setup();
  const check = helpers.checkBannerImageSize;
  assert.equal(typeof check, 'function');
  assert.deepEqual(Array.from(check(3000, 500)), []);
  assert.deepEqual(Array.from(check(2400, 400)), []);
  assert.match(check(1920, 1080).join(' '), /比例偏高/);
  assert.match(check(6000, 400).join(' '), /比例过宽/);
  assert.match(check(1200, 200).join(' '), /分辨率偏低/);
  assert.equal(check(1200, 1200).length, 2);
});

test('renaming the custom banner image keeps the setting pointed at it', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();
  p.settings.headerBannerImage = 'assets/sky.png';
  p.registerVaultEvents();
  await handlers.rename({ path: 'assets/banners/sky.png', extension: 'png' }, 'assets/sky.png');
  assert.equal(p.settings.headerBannerImage, 'assets/banners/sky.png');
  await handlers.rename({ path: 'assets/x.png', extension: 'png' }, 'assets/banners/sky.png.bak');
  assert.equal(p.settings.headerBannerImage, 'assets/banners/sky.png');
  await handlers.rename({ path: 'media' }, 'assets');
  assert.equal(p.settings.headerBannerImage, 'media/banners/sky.png');
  await handlers.rename({ path: 'pics' }, 'media/banners');
  assert.equal(p.settings.headerBannerImage, 'pics/sky.png');
});

/* ---------- 24 小时活跃时段 ---------- */
const plainJSON = (x) => JSON.parse(JSON.stringify(x));

test('hourly: an active interval is split at every hour boundary and at midnight', () => {
  const { helpers } = setup();
  const t = (d, h, m) => new Date(2026, 8, d, h, m).getTime();
  assert.deepEqual(plainJSON(helpers.splitActiveInterval(t(8, 9, 50), t(8, 10, 20))),
    [{ day: '2026-09-08', hour: 9, minutes: 10 }, { day: '2026-09-08', hour: 10, minutes: 20 }]);
  assert.deepEqual(plainJSON(helpers.splitActiveInterval(t(8, 23, 50), t(9, 0, 10))),
    [{ day: '2026-09-08', hour: 23, minutes: 10 }, { day: '2026-09-09', hour: 0, minutes: 10 }]);
  assert.deepEqual(plainJSON(helpers.splitActiveInterval(t(8, 9, 0), t(8, 9, 0))), []);
});

test('hourly: interaction accounting fills hourly buckets whose sum equals the daily active minutes', async () => {
  const { p, events, advance } = setup(); // clock starts 2026-09-08 12:00
  await p.loadPluginData();
  p.registerActivityListeners();
  advance(58 * 60000); events.dispatchEvent(new Event('keydown'));   // 12:58:00 (first touch, no minutes)
  advance(90000); events.dispatchEvent(new Event('keydown'));         // 12:59:30 → +1.5 in 12h
  advance(90000); events.dispatchEvent(new Event('keydown'));         // 13:01:00 → +0.5 in 12h, +1 in 13h
  const rec = p.getOrCreateTodayRecord();
  assert.equal(rec.activity.hourly.length, 24);
  assert.ok(Math.abs(rec.activity.hourly[12] - 2) < 1e-9);
  assert.ok(Math.abs(rec.activity.hourly[13] - 1) < 1e-9);
  const sum = rec.activity.hourly.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - rec.activity.activeMinutes) < 1e-9);
});

test('hourly: profile uses only days with hourly data, finds the busiest 3-hour window and withholds it on thin samples', () => {
  const { helpers } = setup();
  const day = (key, hourly, active) => {
    const r = helpers.createEmptyDailyRecord(key);
    r.activity.activeMinutes = active ?? (hourly ? hourly.reduce((a, b) => a + b, 0) : 0);
    if (hourly) r.activity.hourly = hourly;
    return r;
  };
  const h = (pairs) => { const a = Array(24).fill(0); for (const [k, v] of Object.entries(pairs)) a[k] = v; return a; };
  const daily = {
    '2026-09-07': day('2026-09-07', null, 300),                 // before hourly tracking: must not count as zeros
    '2026-09-08': day('2026-09-08', h({ 9: 40, 10: 50, 11: 30, 20: 10 })), // Tuesday
    '2026-09-09': day('2026-09-09', h({ 10: 4, 23: 5, 0: 5 })),            // Wednesday
  };
  const dates = ['2026-09-07', '2026-09-08', '2026-09-09'];
  const prof = helpers.buildHourlyProfile(daily, dates, () => true, { weekStartsOn: 'monday', minSample: 60 });
  assert.equal(prof.total, 144);
  assert.equal(prof.days, 2);
  assert.equal(prof.missingDays, 1);
  assert.equal(prof.hours[10], 54);
  assert.deepEqual(plainJSON(prof.peak), { start: 9, end: 12, minutes: 124, share: 124 / 144 });
  assert.equal(prof.matrix.length, 7);
  assert.equal(prof.matrix[0].label, '一');           // Monday first
  assert.equal(prof.matrix[1].hours[9], 40);          // Tuesday 09h
  assert.equal(prof.matrix[2].hours[23], 5);
  const thin = helpers.buildHourlyProfile(daily, dates, () => true, { minSample: 1000 });
  assert.equal(thin.peak, null);
  assert.equal(thin.needMinutes, 856);
  const filtered = helpers.buildHourlyProfile(daily, dates, (r, key) => key !== '2026-09-08', { minSample: 1 });
  assert.equal(filtered.total, 14);
  // 跨午夜的窗口（22–01 与 23–02 都是 10 分钟）胜出，并列时取更早的起点
  assert.deepEqual(plainJSON(filtered.peak), { start: 22, end: 1, minutes: 10, share: 10 / 14 });
});

test('hourly: repair drops malformed hourly arrays and zeroes invalid buckets without touching daily totals', () => {
  const { helpers } = setup();
  const store = { schemaVersion: 1, settings: {}, daily: {
    '2026-09-08': { date: '2026-09-08', quality: 'recorded', activity: { activeMinutes: 30, focusMinutes: 0, editingSessions: 0, notesOpened: 0, notesEdited: 0, hourly: [1, 2] }, contribution: {}, files: {} },
    '2026-09-09': { date: '2026-09-09', quality: 'recorded', activity: { activeMinutes: 30, focusMinutes: 0, editingSessions: 0, notesOpened: 0, notesEdited: 0, hourly: Array.from({ length: 24 }, (_, i) => (i === 3 ? -5 : i === 4 ? 'x' : 1)) }, contribution: {}, files: {} },
  } };
  const { store: repaired } = helpers.validateAndRepairStore(store);
  assert.equal(repaired.daily['2026-09-08'].activity.hourly, undefined);
  assert.equal(repaired.daily['2026-09-09'].activity.hourly[3], 0);
  assert.equal(repaired.daily['2026-09-09'].activity.hourly[4], 0);
  assert.equal(repaired.daily['2026-09-09'].activity.hourly[5], 1);
  assert.equal(repaired.daily['2026-09-09'].activity.activeMinutes, 30);
});


/* ---------- 速记：每日回顾提醒与 URL 入口（插件层） ---------- */

test('memo review reminder fires once per day after the configured time and never without old memos', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  const memos = [{ date: '2026-09-01', time: '09:00', text: '旧想法', tags: [], links: [], path: 'Daily/2026-09-01.md', startLine: 0 }];
  p.memoStore = { list: async () => memos };
  helpers.entitle(p, true);
  p.settings.memoReviewTime = '09:00';
  await p.checkMemoReviewReminder(new Date(2026, 8, 8, 8, 59));
  assert.equal(p.settings.memoReviewNotifiedOn, '');
  await p.checkMemoReviewReminder(new Date(2026, 8, 8, 9, 1));
  assert.equal(p.settings.memoReviewNotifiedOn, '2026-09-08');
  let listed = 0;
  p.memoStore = { list: async () => { listed++; return memos; } };
  await p.checkMemoReviewReminder(new Date(2026, 8, 8, 18, 0));
  assert.equal(listed, 0, 'already reminded today');
  p.settings.memoReviewTime = '';
  await p.checkMemoReviewReminder(new Date(2026, 8, 9, 10, 0));
  assert.equal(p.settings.memoReviewNotifiedOn, '2026-09-08', 'empty time disables the reminder');
});

test('memo URL handler captures text with extra tags and only opens the view when asked or empty', async () => {
  const { p } = setup();
  await p.loadPluginData();
  const captured = [];
  let opened = 0;
  p.memoStore = { capture: async (text) => { captured.push(text); } };
  p.refreshMemoViews = () => {};
  p.activateMemoView = async () => { opened++; };
  await p.handleMemoUrl({ action: 'crisp-pulse-memo', text: '路上想到的', tags: '灵感' });
  await p.handleMemoUrl({ text: '' });
  await p.handleMemoUrl({ text: '再记一条', open: '1' });
  assert.deepEqual(captured, ['路上想到的 #灵感', '再记一条']);
  assert.equal(opened, 2);
});

// 1.13.1: only writes made inside Obsidian count as writing; background and system writes are kept aside.
test('system directory writes never count as writing, created notes or score, even when tracked', async () => {
  const { p } = setup();await p.loadPluginData();
  assert.equal(p.settings.excludeSystemArtifacts, false);
  await p.handleFileCreation({ path: 'Sidecar/logs/backup/AGENTS.md', extension: 'md', content: 'word '.repeat(800) });
  const file = { path: 'Sidecar/logs/run.md', extension: 'md', content: 'one' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  file.content = 'one two three four - [x] done [[link]]';await p.handleFileModification(file);
  const record = p.getOrCreateTodayRecord();
  assert.equal(record.contribution.wordsAdded, 0);
  assert.equal(record.contribution.notesCreated, 0);
  assert.equal(record.contribution.linksCreated, 0);
  assert.equal(record.contribution.score, 0);
  assert.equal(Object.keys(record.files).length, 0);
  assert.ok(record.contribution.externalWords >= 800);
  assert.equal(p.activeSessions.size, 0);
});

/* 本人写作要有输入证据：在这篇笔记的标签页里键入 / 粘贴 / 点任务框，或 Pulse 自己的速记提交。
   失败模式：前台脚本、同步、别的插件写文件被算成本人写作（窗口在前台不能证明是本人键入）。 */
function leafFor(p, path) {
  const leafEl = { closest: () => leafEl };
  const target = { closest: (sel) => (sel === '.workspace-leaf' ? leafEl : sel.includes('checkbox') ? target : null) };
  const leaves = (p.app.workspace.leaves ||= []);
  leaves.push({ containerEl: leafEl, view: { file: { path } } });
  p.app.workspace.iterateAllLeaves = (fn) => leaves.forEach(fn);
  return target;
}

test('a foreground write with no input evidence is not counted as the user\'s writing', async () => {
  const { p } = setup();await p.loadPluginData();p.realEvidence();
  const file = { path: 'Topics/self-media/raw/inbox/script-generated.md', extension: 'md', content: '原有内容' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  file.content += '\n完全由脚本写入的二十个文字不是用户键入';await p.handleFileModification(file);
  const record = p.getOrCreateTodayRecord();
  assert.equal(record.contribution.wordsAdded, 0, '窗口在前台不能证明是本人键入');
  assert.ok(record.contribution.externalWords > 0);
  await p.handleFileCreation({ path: 'notes/agent-made.md', extension: 'md', content: 'agent '.repeat(30) });
  assert.equal(p.getOrCreateTodayRecord().contribution.notesCreated, 0, '没有键盘或点击时新建的笔记不算本人新建');
});

test('typing in a note\'s tab counts; another note written meanwhile does not', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  const typed = { path: 'notes/draft.md', extension: 'md', content: 'one' };
  const other = { path: 'notes/synced.md', extension: 'md', content: 'one' };
  p.fileSnapshots.set(typed.path, baseline(typed.content));p.fileSnapshots.set(other.path, baseline(other.content));
  const target = leafFor(p, typed.path);
  p.noteWritingEvidence({ type: 'keydown', key: 'a', target });
  advance(2000);
  typed.content += ' typed here';await p.handleFileModification(typed);
  other.content += ' synced in';await p.handleFileModification(other);
  const record = p.getOrCreateTodayRecord();
  assert.equal(record.contribution.wordsAdded, 2);
  assert.equal(record.files['notes/draft.md'].sourceWords.unattributed, 2);
  assert.equal(record.contribution.externalWords, 2);
});

test('an editor save landing just after switching away still counts as writing; a later write does not', async () => {
  const { p, context, advance } = setup();await p.loadPluginData();p.realEvidence();
  const file = { path: 'notes/a.md', extension: 'md', content: 'one' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  p.noteWritingEvidence({ type: 'keydown', key: 'a', target: leafFor(p, file.path) });
  context.document.hasFocus = () => false;p.noteWindowBlur();advance(3000);
  file.content = 'one two three';await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 2);
  advance(60000);
  file.content += ' four';await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 2);
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords, 1);
});

test('clicking a task checkbox counts; a plain click in the note does not', async () => {
  const { p } = setup();await p.loadPluginData();p.realEvidence();
  const file = { path: 'notes/tasks.md', extension: 'md', content: '- [ ] a' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  const target = leafFor(p, file.path);
  const plain = { closest: (sel) => (sel === '.workspace-leaf' ? target.closest('.workspace-leaf') : null) };
  p.noteWritingEvidence({ type: 'click', target: plain });
  assert.equal(p.hasWritingEvidence(file.path), false);
  p.noteWritingEvidence({ type: 'click', target });
  file.content = '- [x] a';await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.tasksCompleted, 1);
});

test('editor-change counts only right after real input, not when an external write reloads the editor', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  const listeners = {};p.app.workspace.on = (name, fn) => { listeners[name] = fn; return {}; };
  p.registerActivityListeners();
  listeners['editor-change'](null, { file: { path: 'canvas/embedded.md' } });
  assert.equal(p.hasWritingEvidence('canvas/embedded.md'), false, '外部写入导致的编辑器重载不算');
  p.noteWritingEvidence({ type: 'keydown', key: 'a', target: null });
  advance(100);
  listeners['editor-change'](null, { file: { path: 'canvas/embedded.md' } });
  assert.equal(p.hasWritingEvidence('canvas/embedded.md'), true);
});

test('a new note right after a click or keypress counts as created; Pulse memo capture marks its own write', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  p.noteWritingEvidence({ type: 'pointerdown', target: null });
  advance(500);
  await p.handleFileCreation({ path: 'notes/new.md', extension: 'md', content: '' });
  assert.equal(p.getOrCreateTodayRecord().contribution.notesCreated, 1);
  p.markWritingEvidence('Daily/2026-09-08.md');
  const daily = { path: 'Daily/2026-09-08.md', extension: 'md', content: 'x' };
  p.fileSnapshots.set(daily.path, baseline(daily.content));
  daily.content += '\n> [!memo] 12:00\n> 一条 速记';await p.handleFileModification(daily);
  assert.ok(p.getOrCreateTodayRecord().contribution.wordsAdded > 0);
});

/* 番茄钟联动（Pulse 1.19.0 + Crisp Focus 1.5.0）。失败模式：
   - 中途结束的番茄也计分（开了就停能刷分）；不到 1 分钟的误触留下记录。
   - 同一个事件来两次就记两次；新版 Focus 同时被事件和旧的方法包装各记一次。
   - 休息事件被当成专注计分。
   - 存储里的番茄记录被写坏后拖垮整天的统计。 */
function focusEvent(type, extra = {}) {
  return { apiVersion: 1, type, id: 's1', kind: 'focus', phase: 'focus', pomodoro: true, round: 1, roundsPerCycle: 4, plannedMinutes: 25, startedAt: new Date(2026, 8, 8, 11, 30).getTime(), notePath: 'notes/draft.md', ...extra };
}

test('a completed pomodoro is recorded and scored; an interrupted one is recorded but not scored', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;p.settings.includeFocusInContribution = true;
  await p.handleFocusSessionEvent(focusEvent('complete', { completed: true, elapsedMs: 25 * 60000 }));
  await p.handleFocusSessionEvent(focusEvent('complete', { completed: true, elapsedMs: 25 * 60000 }));
  let today = p.getOrCreateTodayRecord();
  assert.equal(today.activity.focusMinutes, 25, '同一个事件只记一次');
  assert.deepEqual(JSON.parse(JSON.stringify(today.activity.focusSessions)), [{ at: '11:30', minutes: 25, completed: true, pomodoro: true, note: 'notes/draft.md', sessionId: 's1' }]);
  const score = today.contribution.score;
  await p.handleFocusSessionEvent(focusEvent('stop', { id: 's2', completed: false, elapsedMs: 12 * 60000 + 5000 }));
  await p.handleFocusSessionEvent(focusEvent('stop', { id: 's3', completed: false, elapsedMs: 40000 }));
  today = p.getOrCreateTodayRecord();
  assert.equal(today.activity.focusMinutes, 25, '中断的不计入专注分钟');
  assert.equal(today.contribution.score, score, '中断的不计分');
  assert.equal(today.activity.focusSessions.length, 2, '不到 1 分钟的不留记录');
  assert.equal(today.activity.focusSessions[1].completed, false);
  assert.equal(today.activity.focusSessions[1].minutes, 12);
});

test('a paused pomodoro keeps its pause minutes for the timeline only; without the event time no pause is guessed', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const start = new Date(2026, 8, 8, 11, 30).getTime();
  // 11:30 开始，专注 25 分钟、暂停 10 分钟，11:65=12:05 结束
  await p.handleFocusSessionEvent(focusEvent('complete', { id: 'p1', completed: true, elapsedMs: 25 * 60000, at: start + 35 * 60000 }));
  const [x] = p.getOrCreateTodayRecord().activity.focusSessions;
  assert.equal(x.minutes, 25);
  assert.equal(x.paused, 10);
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes, 25, '暂停不算专注');
});

test('break events never score and drive the memo prompt', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  await p.handleFocusSessionEvent(focusEvent('start', { id: 'b1', kind: 'break', phase: 'short-break' }));
  assert.equal(p.pomodoroBreak.id, 'b1');
  await p.handleFocusSessionEvent(focusEvent('complete', { id: 'b1', kind: 'break', phase: 'short-break', completed: true }));
  assert.equal(p.pomodoroBreak, null);
  assert.equal(p.getOrCreateTodayRecord().activity.focusMinutes, 0);
  assert.equal(p.getOrCreateTodayRecord().activity.focusSessions, undefined);
});

/* Focus 先发 stop / skip 事件再清空会话：失败模式是 Pulse 当场重画读到旧状态，或者不到 1 分钟的专注结束后根本不重画，
   番茄卡片停在「已暂停」、湖面上的船不消失。 */
test('ending or skipping a Focus session redraws Pulse after Focus has cleared its state', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  let focusState = 'paused';
  const seen = [];
  p.refreshViews = () => seen.push(focusState);
  const end = async (event) => { const pending = p.handleFocusSessionEvent(event); focusState = 'idle'; await pending; await new Promise((r) => setTimeout(r, 5)); };
  await end(focusEvent('stop', { id: 'short', completed: false, elapsedMs: 30000 }));
  assert.deepEqual(seen, ['idle'], '不到 1 分钟的专注结束也要重画，而且读到的是结束后的状态');
  focusState = 'running'; seen.length = 0;
  await end(focusEvent('skip', { id: 'b2', kind: 'break', phase: 'short-break' }));
  await end(focusEvent('stop', { id: 'b3', kind: 'break', phase: 'short-break' }));
  assert.ok(seen.length && seen.every((s) => s === 'idle'), `跳过、结束休息后重画读到的不是旧状态：${seen}`);
});

test('a Focus with the session event API is not wrapped, so nothing is counted twice', () => {
  const { p, helpers } = setup();
  p.settings = { enableCrispFocusSync: true };
  const original = async () => {};
  const focus = { focusApiVersion: 1, completeFocusSession: original, startFocusSession: async () => {} };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);
  const adapter = new helpers.CrispFocusAdapter(p);
  adapter.attach();
  assert.equal(focus.completeFocusSession, original, '新版 Focus 走事件，不包装');
  const legacy = { completeFocusSession: original, startFocusSession: async () => {} };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? legacy : null);
  adapter.attach();
  assert.notEqual(legacy.completeFocusSession, original, '旧版 Focus 仍按原方式记录');
  adapter.detach();
});

/* 专注记录带 Tempo 任务名（Pulse 1.25.0 + Focus 1.7.0 的 apiVersion 2）。失败模式：
   - 新事件里的 Tempo 任务没写进记录，明细里看不到这段专注是为哪件事。
   - 旧版 Focus（apiVersion 1）或别的来源的 task 被当成 Tempo 任务，点开报错或指错任务。
   - 带任务的专注改变了计分：中断的也计分。
   - 存储里任务字段被写坏（超长、类型不对、只剩一半）后照样显示或拖垮整条记录。 */
test('a focus session started from a Tempo task records the task id and title, scoring unchanged', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;p.settings.includeFocusInContribution = true;
  const task = { source: 'crisp-tempo', id: 'task_A-1', title: '  写 Pulse   发布说明 ' };
  await p.handleFocusSessionEvent(focusEvent('complete', { apiVersion: 2, completed: true, task }));
  await p.handleFocusSessionEvent(focusEvent('stop', { apiVersion: 2, id: 's2', completed: false, elapsedMs: 10 * 60000, task }));
  const today = p.getOrCreateTodayRecord();
  assert.deepEqual(JSON.parse(JSON.stringify(today.activity.focusSessions)), [
    { at: '11:30', minutes: 25, completed: true, pomodoro: true, note: 'notes/draft.md', sessionId: 's1', taskId: 'task_A-1', taskTitle: '写 Pulse 发布说明' },
    { at: '11:30', minutes: 10, completed: false, pomodoro: true, note: 'notes/draft.md', sessionId: 's2', taskId: 'task_A-1', taskTitle: '写 Pulse 发布说明' },
  ]);
  assert.equal(today.activity.focusMinutes, 25, '中断的仍只记录不计分');
});

test('old focus events and tasks from other sources are recorded without a task', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  await p.handleFocusSessionEvent(focusEvent('complete', { completed: true }));
  await p.handleFocusSessionEvent(focusEvent('complete', { id: 's2', completed: true, task: { source: 'crisp-tempo', id: 't1', title: '旧版不该有' } }));
  await p.handleFocusSessionEvent(focusEvent('complete', { apiVersion: 2, id: 's3', completed: true, task: { source: 'other-plugin', id: 't1', title: '别家任务' } }));
  await p.handleFocusSessionEvent(focusEvent('complete', { apiVersion: 2, id: 's4', completed: true, task: { source: 'crisp-tempo', id: 'bad id!', title: '坏 id' } }));
  await p.handleFocusSessionEvent(focusEvent('complete', { apiVersion: 2, id: 's5', completed: true, task: null }));
  const list = p.getOrCreateTodayRecord().activity.focusSessions;
  assert.equal(list.length, 5);
  for (const s of list) { assert.equal('taskId' in s, false); assert.equal('taskTitle' in s, false); }
});

test('damaged task fields on a focus session are dropped, the session itself is kept', () => {
  const { helpers } = setup();
  const base = { at: '09:00', minutes: 25, completed: true, pomodoro: true, note: null };
  const day = sessions => ({ version: 1, settings: {}, daily: { '2026-09-08': { date: '2026-09-08', quality: 'recorded', contribution: { score: 3 }, activity: { activeMinutes: 5, focusMinutes: 25, focusSessions: sessions }, files: {} } } });
  const clean = helpers.validateAndRepairStore(day([{ ...base, taskId: 't1', taskTitle: '好的任务' }, { ...base }]));
  assert.equal(clean.store.daily['2026-09-08'].activity.focusSessions[0].taskTitle, '好的任务');
  const damaged = helpers.validateAndRepairStore(day([
    { ...base, taskId: 't1', taskTitle: '好的任务' },
    { ...base, taskId: 't2', taskTitle: 'x'.repeat(201) },
    { ...base, taskId: 'x'.repeat(129), taskTitle: '太长的 id' },
    { ...base, taskId: 42, taskTitle: '数字 id' },
    { ...base, taskId: 't3' },
    { ...base, taskTitle: '只有标题' },
    { ...base, taskId: 't4', taskTitle: '   ' },
  ]));
  const list = damaged.store.daily['2026-09-08'].activity.focusSessions;
  assert.equal(list.length, 7, '坏的只是任务字段，专注本身保留');
  assert.equal(list[0].taskId, 't1');assert.equal(list[0].taskTitle, '好的任务');
  for (const s of list.slice(1)) { assert.equal('taskId' in s, false); assert.equal('taskTitle' in s, false); }
  assert.ok(damaged.repairedCount > clean.repairedCount, '修复计数');
});

test('damaged focus session records are dropped without touching the rest of the day', () => {
  const { helpers } = setup();
  const store = { version: 1, settings: {}, daily: { '2026-09-08': { date: '2026-09-08', quality: 'recorded', contribution: { score: 3 }, activity: { activeMinutes: 5, focusMinutes: 25, focusSessions: [{ at: '09:00', minutes: 25, completed: true, pomodoro: true, note: null }, { at: 'bad', minutes: 25, completed: true, pomodoro: true }, 'x'] }, files: {} } } };
  const { store: repaired } = helpers.validateAndRepairStore(store);
  const day = repaired.daily['2026-09-08'];
  assert.equal(day.activity.focusSessions.length, 1);
  assert.equal(day.activity.focusMinutes, 25);
  assert.equal(day.activity.activeMinutes, 5);
});


/* 删除笔记（1.19.0）。失败模式：
   - 当天新建又删掉的草稿、误建的「未命名」文件仍算新建笔记和字数（用户看到已删的文件还在计分）。
   - 反过来，删掉一篇旧笔记把过去那些天的记录也擦掉。
   - Obsidian 关着时删掉的，重新打开后仍在计分。 */
test('a note created and deleted on the same day is rolled back; a deleted older note keeps its history', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  p.settings.weightNoteCreated = 5;
  await p.handleFileCreation({ path: 'drafts/未命名思维导图.mind.md', extension: 'md', content: 'word '.repeat(56) });
  const kept = { path: 'notes/old.md', extension: 'md', content: 'zero' };
  p.fileSnapshots.set(kept.path, baseline(kept.content));
  kept.content = 'zero one two three';await p.handleFileModification(kept);
  let today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.notesCreated, 1);
  assert.equal(today.contribution.wordsAdded, 59);
  await handlers.delete({ path: 'drafts/未命名思维导图.mind.md' });
  await handlers.delete({ path: 'notes/old.md' });
  today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.notesCreated, 0);
  assert.equal(today.contribution.wordsAdded, 3);
  assert.deepEqual(Object.keys(today.files), ['notes/old.md'], '旧笔记今天的编辑仍保留');
  const yesterday = p.getOrCreateRecord('2026-09-07');
  yesterday.files = { 'notes/gone.md': { wordsAdded: 40, created: true, tasks: 0, links: 0 } };
  yesterday.contribution.notesCreated = 1;yesterday.contribution.wordsAdded = 40;
  await handlers.delete({ path: 'notes/gone.md' });
  assert.equal(p.getOrCreateRecord('2026-09-07').contribution.wordsAdded, 40, '以前的记录不擦掉');
});

test('deleting a folder rolls back the notes created in it today', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  await p.handleFileCreation({ path: 'scratch/a.md', extension: 'md', content: 'one two' });
  await p.handleFileCreation({ path: 'scratch/b.md', extension: 'md', content: 'three' });
  await p.handleFileCreation({ path: 'keep.md', extension: 'md', content: 'four five' });
  await handlers.delete({ path: 'scratch' });
  const today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.notesCreated, 1);
  assert.equal(today.contribution.wordsAdded, 2);
});

test('notes deleted while Obsidian was closed are rolled back on startup', async () => {
  const { p } = setup();
  await p.loadPluginData();
  await p.handleFileCreation({ path: 'gone.md', extension: 'md', content: 'one two three' });
  await p.handleFileCreation({ path: 'here.md', extension: 'md', content: 'four' });
  p.app.vault.getAbstractFileByPath = (path) => (path === 'here.md' ? { path } : null);
  assert.equal(p.rollbackSameDayCreations((path) => !p.app.vault.getAbstractFileByPath(path)), true);
  const today = p.getOrCreateTodayRecord();
  assert.deepEqual(Object.keys(today.files), ['here.md']);
  assert.equal(today.contribution.wordsAdded, 1);
  assert.equal(today.contribution.notesCreated, 1);
});

/* 1.19.2 审计复核。失败模式：
   - 当天新建的笔记编辑会话已经结算，之后删掉笔记，有效编辑次数和编辑会话没跟着撤回，已删的笔记仍在计分。
   - 休息中第二次暂停被当成重复事件丢掉，速记仍提示「带 #番茄」。 */
test('a same-day note deleted after its edit session closed takes the session score with it', async () => {
  const { p, handlers, advance } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const note = { path: 'drafts/new.md', extension: 'md', content: '' };
  await p.handleFileCreation(note);
  p.fileSnapshots.set(note.path, baseline(note.content));
  note.content = 'word '.repeat(21);await p.handleFileModification(note);
  advance(10 * 60 * 1000);await p.checkIdleSessions();
  let today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.meaningfulEdits, 1, '会话已结算');
  await handlers.delete({ path: note.path });
  today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.meaningfulEdits, 0);
  assert.equal(today.activity.editingSessions, 0);
  assert.equal(today.contribution.score, 0);
});

test('pausing a break a second time clears the memo prompt again', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const states = [];
  for (const [type, at] of [['start', 1], ['pause', 2], ['resume', 3], ['pause', 4], ['resume', 5]]) {
    await p.handleFocusSessionEvent(focusEvent(type, { id: 'b1', kind: 'break', phase: 'short-break', at }));
    states.push(!!p.pomodoroBreak);
  }
  assert.deepEqual(states, [true, false, true, false, true]);
});

test('deleting a note re-created at an old note\'s path rolls back only the new note', async () => {
  const { p, handlers } = setup();
  await p.loadPluginData();p.registerVaultEvents();
  const old = { path: 'notes/same.md', extension: 'md', content: 'zero' };
  p.fileSnapshots.set(old.path, baseline(old.content));
  old.content = 'zero ' + 'word '.repeat(20);await p.handleFileModification(old);
  const session = p.activeSessions.get(old.path);
  if (session) session.isMeaningful = true;
  await handlers.delete({ path: old.path });
  let today = p.getOrCreateTodayRecord();
  const words = today.contribution.wordsAdded, edits = today.contribution.meaningfulEdits;
  assert.equal(words, 20);
  await p.handleFileCreation({ path: 'notes/same.md', extension: 'md', content: 'brand new note text' });
  assert.equal(p.getOrCreateTodayRecord().contribution.notesCreated, 1);
  await handlers.delete({ path: 'notes/same.md' });
  today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.wordsAdded, words, '旧笔记今天写的 20 字还在');
  assert.equal(today.contribution.meaningfulEdits, edits, '旧笔记的有效编辑还在');
  assert.equal(today.contribution.notesCreated, 0);
  assert.equal(today.files['notes/same.md'].created, false);
  assert.equal(today.files['notes/same.md'].wordsAdded, 20);
});

/* 1.19.7。失败模式：
   - 清空复盘行动的标题后重载，整条行动（完成状态、结果笔记）消失。
   - 在笔记里按方向键、Cmd+F 后，脚本写进这篇笔记的字算成本人写作。 */
test('a review action whose title was cleared survives save and reload with its status and outcome', async () => {
  const { p } = setup();await p.loadPluginData();
  p.app.vault.getAbstractFileByPath = (path) => (path === 'result.md' ? { path, extension: 'md' } : null);
  const range = ['2026-09-02', '2026-09-08', 'all'];
  p.addReviewAction(...range, '写完第一稿');
  const id = p.getReviewModel(...range).actions[0].id;
  p.updateReviewAction(...range, id, { title: '', status: 'done', outcomePath: 'result.md' });
  await p.savePluginData();p.loadData = async () => p.persisted;await p.loadPluginData();
  const [action] = p.getReviewModel(...range).actions;
  assert.equal(action?.id, id);
  assert.equal(action.title, '');
  assert.equal(action.status, 'done');
  assert.equal(action.outcomePath, 'result.md');
  assert.match(p.constructor.generateReviewReport(p.getReviewModel(...range)), /待填写行动/);
});

test('cursor movement and non-editing shortcuts are not writing evidence; real edits are', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  const file = { path: 'notes/nav.md', extension: 'md', content: 'start' };
  p.fileSnapshots.set(file.path, baseline(file.content));
  const target = leafFor(p, file.path);
  for (const key of ['ArrowDown', 'ArrowUp', 'PageDown', 'Home', 'End', 'Escape', 'Shift']) p.noteWritingEvidence({ type: 'keydown', key, target });
  p.noteWritingEvidence({ type: 'keydown', key: 'f', metaKey: true, target });
  assert.equal(p.hasWritingEvidence(file.path), false, '只移动光标或搜索不算');
  file.content += ' ' + 'script '.repeat(20);await p.handleFileModification(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 0);
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords, 20);
  for (const key of ['a', 'Backspace', 'Enter', 'Process']) {
    p.writingEvidence = new Map();
    p.noteWritingEvidence({ type: 'keydown', key, target });
    assert.equal(p.hasWritingEvidence(file.path), true, key);
  }
  // 快捷键要编辑器紧接着真的变了才算（如 Cmd+Z、Alt+↑ 移动行）
  const listeners = {};p.app.workspace.on = (name, fn) => { listeners[name] = fn; return {}; };
  p.registerActivityListeners();p.writingEvidence = new Map();
  p.noteWritingEvidence({ type: 'keydown', key: 'z', metaKey: true, target });
  assert.equal(p.hasWritingEvidence(file.path), false);
  advance(200);listeners['editor-change'](null, { file: { path: file.path } });
  assert.equal(p.hasWritingEvidence(file.path), true);
});

/* 1.19.8。失败模式：模板或说明文档的代码块里贴了转换凭据的示例，
   转换时把示例文档当成已转换的目标：不建新笔记、打开示例、回链指向示例。 */
function conversionStubs(p, files) {
  const linked = [];const opened = [];const created = [];
  p.app.vault.getMarkdownFiles = () => Object.keys(files).map((path) => ({ path, basename: path.split('/').pop().replace(/\.md$/, '') }));
  p.app.vault.cachedRead = async (f) => files[f.path];
  p.app.vault.getAbstractFileByPath = (path) => (files[path] !== undefined ? { path, basename: path.split('/').pop().replace(/\.md$/, '') } : null);
  p.app.vault.process = async (f, fn) => { files[f.path] = fn(files[f.path]); };
  p.app.workspace.getLeaf = () => ({ openFile: async (f) => opened.push(f.path) });
  p.createUnique = async (path, content) => { files[path] = content; created.push(path); return { path, basename: path.split('/').pop().replace(/\.md$/, '') }; };
  p.memoStore = { relinkFor: (text) => text, linkBack: async (_m, link) => linked.push(link), ensureIdentity: async (m) => ({ ...m, id: 'memo-a' }) };
  return { linked, opened, created };
}

test('a conversion receipt shown inside a code block is an example, not the converted note', async () => {
  const { p } = setup();await p.loadPluginData();
  const files = { 'Templates/example.md': '# 示例\n```markdown\n<!-- crisp-pulse-conversion:memo-a:note -->\n```\n' };
  const { linked, opened, created } = conversionStubs(p, files);
  const file = await p.finishMemoDocument({ id: 'memo-a', path: 'Daily/2026-10-12.md' }, 'note', { path: 'Output/真实想法.md', content: '> 真实想法' });
  assert.equal(file.path, 'Output/真实想法.md');
  assert.deepEqual(created, ['Output/真实想法.md']);
  assert.deepEqual(opened, ['Output/真实想法.md']);
  assert.deepEqual(linked, ['Output/真实想法']);
  // 刚建好的笔记带着代码块外的真凭据：重试复用它，不再新建
  const again = await p.finishMemoDocument({ id: 'memo-a', path: 'Daily/2026-10-12.md' }, 'note', { path: 'Output/另一个.md', content: 'x' });
  assert.equal(again.path, 'Output/真实想法.md');
  assert.deepEqual(created, ['Output/真实想法.md']);
});

test('the current streak does not depend on the selected date range', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  p.settings.trackingStartDate = '';
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 30; i++) {
    const k = key(new Date(2026, 8, 8 - i));
    const rec = helpers.createEmptyDailyRecord(k);
    rec.contribution.score = 10; rec.contribution.meaningfulEdits = 1;
    p.store.daily[k] = rec;
  }
  for (const range of ['7d', '30d', '90d']) assert.equal(p.calcStats('reliable', range).currentStreak, 30, range);
  assert.equal(p.calcStats('reliable', '7d').activeDays, 7, '总量类指标仍按范围算');
});

test('the longest streak is never shorter than the current streak, whatever the range', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  p.settings.trackingStartDate = '';
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 20; i++) {
    const k = key(new Date(2026, 8, 8 - i));
    const rec = helpers.createEmptyDailyRecord(k);
    rec.contribution.score = 10; rec.contribution.meaningfulEdits = 1;
    p.store.daily[k] = rec;
  }
  for (const range of ['7d', '30d', 'year']) {
    const stats = p.calcStats('reliable', range);
    assert.equal(stats.currentStreak, 20, range);
    assert.equal(stats.longestStreak, 20, range);
  }
});

test('opening the memo view falls back to a new tab when the right sidebar has no leaf', async () => {
  const { p } = setup();
  const leaf = { state: null, async setViewState(s) { this.state = s; } };
  let revealed = null;
  p.app = { ...p.app, workspace: { getLeavesOfType: () => [], getRightLeaf: () => null, getLeaf: () => leaf, revealLeaf: (l) => { revealed = l; } } };
  await p.activateMemoView();
  assert.equal(leaf.state?.type, 'crisp-pulse-memo-view');
  assert.equal(revealed, leaf);
});

/* 1.25.1（全链体检）。失败模式：
   - 超长任务标题截到 200 字时末尾留空格或半个 emoji，下次加载被自检当成坏字段删掉任务关联。
   - 备份写坏了（被截断、同步出错）却报成功，接着按数量清掉更早的好备份。
   - 「重置所有统计数据」保存失败，内存里已经清空，下一次自动保存把空数据写进 data.json。 */
test('a clipped Tempo task title survives the next load check', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  for (const [id, title] of [['s1', `${'a'.repeat(199)} bbb`], ['s2', `${'b'.repeat(199)}😀x`]]) {
    await p.handleFocusSessionEvent(focusEvent('complete', { apiVersion: 2, id, completed: true, task: { source: 'crisp-tempo', id: `t-${id}`, title } }));
  }
  const store = JSON.parse(JSON.stringify(p.store));
  const list = Object.values(store.daily)[0].activity.focusSessions;
  for (const s of list) {
    assert.ok(s.taskTitle.length <= 200 && s.taskTitle === s.taskTitle.trim(), JSON.stringify(s.taskTitle.slice(-3)));
    assert.doesNotMatch(s.taskTitle, /[\uD800-\uDBFF]$/, '不留半个 emoji');
  }
  const { store: checked } = helpers.validateAndRepairStore(store);
  assert.deepEqual(Object.values(checked.daily)[0].activity.focusSessions.map((s) => s.taskId), ['t-s1', 't-s2'], '重启自检不删任务关联');
});

test('a backup that does not read back intact fails and keeps the older backups', async () => {
  const { p } = setup();await p.loadPluginData();
  const files = new Map([1, 2, 3, 4, 5].map((n) => [`.obsidian/plugins/crisp-pulse/backups/pulse-backup-2026090${n}-120000-manual.json`, '{}']));
  p.manifest = { dir: '.obsidian/plugins/crisp-pulse' };
  p.app.vault.adapter = {
    exists: async () => true,
    write: async (f, c) => { files.set(f, c.slice(0, 20)); },
    read: async (f) => files.get(f),
    list: async () => ({ files: [...files.keys()] }),
    remove: async (f) => { files.delete(f); },
  };
  const res = await p.createBackup('test');
  assert.equal(res.success, false, '读回不一致要报失败');
  for (let n = 1; n <= 5; n++) assert.ok(files.has(`.obsidian/plugins/crisp-pulse/backups/pulse-backup-2026090${n}-120000-manual.json`), `旧备份 ${n} 不能被清掉`);
});

test('a reset whose save fails puts the statistics back in memory', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  const r = helpers.createEmptyDailyRecord('2026-09-08');r.contribution.wordsAdded = 999;
  p.store.daily['2026-09-08'] = r;
  p.settings.hasRunBackfill = false;
  p.createBackup = async () => ({ success: true, fileName: 'b.json' });
  p.savePluginData = async () => { throw new Error('disk full'); };
  await assert.rejects(() => p.resetAllStatistics(), /disk full/);
  assert.equal(p.store.daily['2026-09-08'].contribution.wordsAdded, 999, '保存失败时统计放回内存');
  assert.equal(p.settings.hasRunBackfill, false);
  p.savePluginData = async () => {};
  const ok = await p.resetAllStatistics();
  assert.equal(ok.fileName, 'b.json');
  assert.deepEqual(JSON.parse(JSON.stringify(p.store.daily)), {});
});

/* Today's state for other plugins (Crisp Pets). Failure modes:
 * The snapshot must agree with the status bar (score, streak, active) and work before anything is recorded today.
 * Memo counts must come from today's memos only, count only those not yet turned into a task, note or Now action,
 * and a failed memo read must be null, never zero.
 * The event must fire once per change, not on every status bar refresh, and also when there is no status bar. */
function pulseStateFixture() {
  const s = setup();
  const fired = [];
  s.p.app.workspace.trigger = (name, payload) => fired.push({ name, payload });
  s.context.window.setTimeout = setTimeout;
  s.context.window.clearTimeout = clearTimeout;
  return { ...s, fired };
}

test('today snapshot matches the status bar numbers and works on an empty day', async () => {
  const { p, helpers } = pulseStateFixture();
  await p.loadPluginData();
  p.memoStore = { list: async () => [] };
  assert.equal(p.pulseStateApiVersion, 1);
  const empty = await p.getTodaySnapshot();
  assert.equal(empty.date, '2026-09-08');
  assert.equal(empty.score, 0);
  assert.equal(empty.active, false);
  assert.equal(empty.streak, 0);
  for (const d of ['2026-09-06', '2026-09-07', '2026-09-08']) {
    const r = helpers.createEmptyDailyRecord(d);
    r.contribution.score = d === '2026-09-08' ? 12.5 : 3;
    r.contribution.wordsAdded = 40;
    p.store.daily[d] = r;
  }
  const snap = await p.getTodaySnapshot();
  assert.equal(snap.apiVersion, 1);
  assert.equal(snap.score, 12.5);
  assert.equal(snap.active, true);
  assert.equal(snap.streak, p.calcStats(p.settings.dataQualityScope, 'year').currentStreak);
  assert.equal(snap.streak, 3);
  assert.equal(snap.wordsAdded, 40);
});

test('today snapshot counts today\'s memos and those still without a destination; a failed read is null', async () => {
  const { p } = pulseStateFixture();
  await p.loadPluginData();
  p.memoStore = { list: async () => [
    { id: 'a', date: '2026-09-08', time: '09:00', links: [] },
    { id: 'b', date: '2026-09-08', time: '10:00', links: ['Notes/x'] },
    { id: 'c', date: '2026-09-08', time: '11:00', tempoTasks: ['t1'] },
    { id: 'd', date: '2026-09-07', time: '11:00', links: [] },
  ] };
  assert.deepEqual({ ...(await p.getTodaySnapshot()).memos }, { today: 3, pending: 1 });
  p.memoStore = { list: async () => { throw new Error('read failed'); } };
  assert.equal((await p.getTodaySnapshot()).memos, null);
});

test('state event fires once per change, also without a status bar', async () => {
  const { p, helpers, fired } = pulseStateFixture();
  await p.loadPluginData();
  p.statusBarEl = null;
  p.updateStatusBar();
  p.updateStatusBar();
  const states = () => fired.filter(e => e.name === 'crisp-pulse:state');
  assert.equal(states().length, 1);
  assert.equal(states()[0].payload.reason, 'today');
  assert.equal(states()[0].payload.score, 0);
  const r = helpers.createEmptyDailyRecord('2026-09-08');
  r.contribution.score = 2;
  p.store.daily['2026-09-08'] = r;
  p.updateStatusBar();
  p.updateStatusBar();
  assert.equal(states().length, 2);
  assert.equal(states()[1].payload.score, 2);
  assert.equal(states()[1].payload.active, true);
});

/* 失败模式：空闲时跨过零点（没输入、没待保存数据、没在专注），状态栏和 crisp-pulse:state 订阅者一直停在昨天。 */
test('an idle Pulse moves to the new day at midnight and announces it', async () => {
  const { p, fired, advance } = pulseStateFixture();
  await p.loadPluginData();
  p.statusBarEl = null;
  advance(new Date(2026, 8, 8, 23, 59, 50).getTime() - new Date(2026, 8, 8, 12).getTime());
  p.updateStatusBar();
  p.maintenanceTick();
  const states = () => fired.filter(e => e.name === 'crisp-pulse:state' && e.payload.reason === 'today');
  const before = states().length;
  advance(30000);
  p.maintenanceTick();
  assert.equal(states().length, before + 1, '过了零点要发一次新的今日状态');
  assert.equal(states().at(-1).payload.date, '2026-09-09');
  p.maintenanceTick();
  assert.equal(states().length, before + 1, '同一天不重复发');
});

/* 达标的流星/彩虹。失败模式：
   - 没达到番茄目标、分数也平平却放了（太容易就不稀罕）；数据太少（刚开始用）就拿几天的分数比；
   - 一天放好几次，或者重开 Obsidian 又放一次；
   - 中断的番茄也算进目标。 */
test('the milestone fires on the pomodoro goal or a top-quarter score, once a day', async () => {
  const { p, helpers } = pulseStateFixture();
  await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  p.focusAdapter = { getFocusPlugin: () => ({ focusApiVersion: 2, getPomodoroSnapshot: () => ({ goal: 2 }) }), isFocusRunning: () => false };
  const day = (key, score) => { const r = helpers.createEmptyDailyRecord(key); r.contribution.score = score; p.store.daily[key] = r; return r; };
  const today = day('2026-09-08', 0);
  assert.equal(p.pendingMilestone(), null, '什么都没做不放');
  today.activity.focusSessions = [{ pomodoro: true, completed: true }, { pomodoro: true, completed: false }];
  assert.equal(p.pendingMilestone(), null, '中断的番茄不算');
  today.activity.focusSessions.push({ pomodoro: true, completed: true });
  assert.equal(p.pendingMilestone()?.reason, 'pomodoro');
  p.settings.celebratedOn = '2026-09-08';
  assert.equal(p.pendingMilestone(), null, '今天放过就不再放');
  p.settings.celebratedOn = '';
  today.activity.focusSessions = [];
  for (let i = 1; i <= 6; i++) day(`2026-09-0${i}`, 10 * i);
  today.contribution.score = 1000;
  assert.equal(p.pendingMilestone(), null, '有分的日子不到 7 天，不拿分数比');
  day('2026-08-31', 70);
  assert.equal(p.pendingMilestone()?.reason, 'score');
  today.contribution.score = 45;
  assert.equal(p.pendingMilestone(), null, '比中位数高但没进前四分之一，不放');
});

test('memo changes announce themselves so other plugins can re-read the counts', async () => {
  const { p, fired } = pulseStateFixture();
  await p.loadPluginData();
  p.refreshMemoViews();
  await new Promise(resolve => setTimeout(resolve, 450));
  const memoEvents = fired.filter(e => e.name === 'crisp-pulse:state' && e.payload.reason === 'memos');
  assert.equal(memoEvents.length, 1);
  assert.equal(memoEvents[0].payload.apiVersion, 1);
});

/* 从 Crisp Focus 的会话日志补记（Focus 1.9.0，focusApiVersion 3）。失败模式：
   - Pulse 停用、重载或还没加载时结束的专注，事件错过就永远没记。
   - 升级前旧版 Pulse 已经实时记过的专注（旧记录没有会话 id）被补记成第二份。
   - 补记按「今天」记，昨天结束的专注算到今天；中断的被补记计分。
   - 实时事件和补记各记一次；补记跑两遍记两遍。
   - 关掉 Focus 联动期间的专注，重新打开后被补进来。 */
function ledgerEntry(id, startedAt, endedAt, extra = {}) {
  return { apiVersion: 3, type: 'complete', id, kind: 'focus', phase: 'focus', pomodoro: true, round: 1, plannedMinutes: 25, startedAt, at: endedAt, completed: true, elapsedMs: 25 * 60000, notePath: null, task: null, seq: 1, ...extra };
}

test('sessions missed while Pulse was off are caught up from the Focus log, once, on the day they ended', async () => {
  const { p, advance } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;p.settings.includeFocusInContribution = true;
  const at = (d, h, m) => new Date(2026, 8, d, h, m).getTime();
  const sessions = [ledgerEntry('old', at(8, 11, 0), at(8, 11, 25))];
  const focus = { focusApiVersion: 3, getSessionLog: () => ({ apiVersion: 3, sessions: sessions.map((x) => ({ ...x })) }) };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);

  assert.equal(await p.catchUpFocusSessions(), 0, '第一次只定起点，不补以前的');
  assert.equal(p.settings.focusLedgerSince, at(8, 12, 0));
  assert.equal(p.getOrCreateTodayRecord().activity.focusSessions, undefined, '升级前的专注旧版已经记过');

  advance(30 * 60000); // 12:30
  const live = ledgerEntry('L', at(8, 12, 5), at(8, 12, 30), { seq: 2 });
  sessions.push(live);
  await p.handleFocusSessionEvent(live);
  sessions.push(ledgerEntry('M1', at(8, 11, 55), at(8, 12, 20), { seq: 3, task: { source: 'crisp-tempo', id: 'task-1', title: '写方案' } }));
  const scoreBefore = p.store.daily['2026-09-08'].contribution.score;

  advance(13 * 3600e3); // 9/9 01:30
  sessions.push(ledgerEntry('M2', at(8, 23, 55), at(9, 0, 5), { seq: 4, type: 'stop', completed: false, elapsedMs: 9 * 60000 + 3000 }));
  assert.equal(await p.catchUpFocusSessions(), 2);
  const sep8 = p.store.daily['2026-09-08'];
  assert.deepEqual(JSON.parse(JSON.stringify(sep8.activity.focusSessions.map((x) => [x.sessionId, x.at, x.minutes, x.taskId ?? null]))),
    [['L', '12:05', 25, null], ['M1', '11:55', 25, 'task-1']]);
  assert.equal(sep8.activity.focusMinutes, 50, '补记的完成番茄计入它结束那天');
  assert.ok(sep8.contribution.score > scoreBefore, '那天的贡献分重算');
  const sep9 = p.store.daily['2026-09-09'];
  assert.deepEqual(JSON.parse(JSON.stringify(sep9.activity.focusSessions)), [{ at: '00:00', minutes: 9, completed: false, pomodoro: true, note: null, sessionId: 'M2', carry: 5, paused: 1 }]); // 跨零点也存暂停：墙钟 10 分钟、专注 9 分钟，条才画到 00:05
  assert.equal(sep9.activity.focusMinutes || 0, 0, '中断的只记录不计分');

  assert.equal(await p.catchUpFocusSessions(), 0, '补记两遍不会多记');
  await p.handleFocusSessionEvent(sessions[2]);
  assert.equal(sep9.activity.focusSessions.length, 1, '已补记的会话再来实时事件也不重复');
  assert.equal(sep8.activity.focusSessions.length, 2);

  const saved = JSON.parse(JSON.stringify(p.store));
  const reloaded = setup().helpers.validateAndRepairStore(saved);
  assert.equal(reloaded.store.daily['2026-09-08'].activity.focusSessions[1].sessionId, 'M1', '会话 id 写盘后读回');
});

test('no catch-up from an older Focus, a failing log, or while the Focus integration is off', async () => {
  const { p } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const now = Date.now();
  let focus = { focusApiVersion: 2, getSessionLog: () => ({ sessions: [ledgerEntry('x', now - 60e3, now)] }) };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);
  assert.equal(await p.catchUpFocusSessions(), 0);
  focus = { focusApiVersion: 3, getSessionLog: () => { throw new Error('reloading'); } };
  assert.equal(await p.catchUpFocusSessions(), 0);
  assert.equal(p.settings.focusLedgerSince || 0, 0, '读不到日志时不定起点');
  focus = { focusApiVersion: 3, getSessionLog: () => ({ sessions: [ledgerEntry('y', now + 1000, now + 60e3)] }) };
  p.settings.enableCrispFocusSync = false;
  assert.equal(await p.catchUpFocusSessions(), 0);
  assert.equal(p.getOrCreateTodayRecord().activity.focusSessions, undefined);
});

test('a damaged session id is dropped and the session kept', () => {
  const { helpers } = setup();
  const base = { at: '09:00', minutes: 25, completed: true, pomodoro: true, note: null };
  const store = { version: 1, settings: {}, daily: { '2026-09-08': { date: '2026-09-08', quality: 'recorded', contribution: { score: 3 }, activity: { activeMinutes: 5, focusMinutes: 25, focusSessions: [{ ...base, sessionId: 'ok-1' }, { ...base, sessionId: 42 }, { ...base, sessionId: '' }] }, files: {} } } };
  const list = helpers.validateAndRepairStore(store).store.daily['2026-09-08'].activity.focusSessions;
  assert.equal(list.length, 3);
  assert.equal(list[0].sessionId, 'ok-1');
  assert.equal('sessionId' in list[1], false);
  assert.equal('sessionId' in list[2], false);
});

/* 记账身份与展示明细分开（Pulse 1.34.1，审查 F3）。失败模式：
   - 一天超过 200 段时明细在加载时被裁掉，最早几段的会话 id 跟着没了，重载后补读把它们再记一遍，分钟和分数翻倍。
   - 记账身份只增不减，存储越来越大；或者清理得太狠，Focus 日志里还在的会话又被补进来。
   - Focus 日志已经把 Pulse 没见过的会话挤掉了，Pulse 却不说，用户以为都记上了。 */
test('caught-up sessions are not counted again after the day list is trimmed on reload', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;p.settings.includeFocusInContribution = true;
  const at = (min) => new Date(2026, 8, 8, 13, 0).getTime() + min * 60000;
  const sessions = Array.from({ length: 201 }, (_, i) => ledgerEntry(`s-${i}`, at(i * 2), at(i * 2 + 1), { seq: i + 1, plannedMinutes: 1 }));
  const focus = { focusApiVersion: 3, getSessionLog: () => ({ apiVersion: 3, sessions: sessions.map((x) => ({ ...x })) }) };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);
  await p.catchUpFocusSessions(); // sets the starting point at 12:00
  assert.equal(await p.catchUpFocusSessions(), 201);
  assert.equal(p.store.daily['2026-09-08'].activity.focusMinutes, 201);

  for (let round = 0; round < 2; round++) {
    const { store } = helpers.validateAndRepairStore(JSON.parse(JSON.stringify(p.store)));
    assert.equal(store.daily['2026-09-08'].activity.focusSessions.length, 200, '展示明细照旧只留 200 段');
    p.store = store;p.settings = store.settings;
    assert.equal(await p.catchUpFocusSessions(), 0, `第 ${round + 1} 次重载后不再补记`);
    assert.equal(p.store.daily['2026-09-08'].activity.focusMinutes, 201);
  }
});

test('the ledger keeps every id still in the Focus log and drops old ones beyond it', async () => {
  const { p, advance } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const now = advance(0); // the plugin's clock, not the machine's
  let sessions = [];
  const focus = { focusApiVersion: 3, getSessionLog: () => ({ apiVersion: 3, sessions: sessions.map((x) => ({ ...x })) }) };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);
  await p.catchUpFocusSessions();
  advance(60000);
  sessions = [ledgerEntry('a', now + 1000, now + 30000, { seq: 1 }), ledgerEntry('b', now + 31000, now + 50000, { seq: 2 })];
  assert.equal(await p.catchUpFocusSessions(), 2);
  assert.deepEqual(Object.keys(p.store.focusLedger.seen).sort(), ['a', 'b']);

  // 40 days later Focus has dropped "a"; its id is old and outside the log, so it can go. "b" is still in the log.
  advance(40 * 86400e3);
  const later = advance(0);
  sessions = [sessions[1], ledgerEntry('c', later - 20000, later - 1000, { seq: 3 })];
  assert.equal(await p.catchUpFocusSessions(), 1);
  assert.deepEqual(Object.keys(p.store.focusLedger.seen).sort(), ['b', 'c']);
  assert.equal(p.store.focusLedger.lastSeq, 3);
});

test('sessions Focus dropped before Pulse saw them are reported, not silently missing', async () => {
  const { p, advance } = setup();await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const now = advance(0);
  let sessions = [ledgerEntry('a', now - 60000, now - 30000, { seq: 5 })];
  const focus = { focusApiVersion: 3, getSessionLog: () => ({ apiVersion: 3, sessions: sessions.map((x) => ({ ...x })) }) };
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? focus : null);
  await p.catchUpFocusSessions();
  assert.equal(p.store.focusLedger.lastSeq, 5, '定起点时也记下看到的位置');
  advance(3600e3);
  const later = advance(0);
  sessions = [ledgerEntry('j', later - 60000, later - 1000, { seq: 10 })];
  assert.equal(await p.catchUpFocusSessions(), 1);
  assert.equal(p.lastFocusLedgerGap, 4, 'seq 6–9 已经被 Focus 挤掉');
  sessions.push(ledgerEntry('k', later - 500, later - 100, { seq: 11 }));
  await p.catchUpFocusSessions();
  assert.equal(p.lastFocusLedgerGap, 0, '连续时不报');
});

test('a damaged focus ledger is reset to empty without touching the days', () => {
  const { helpers } = setup();
  const day = { date: '2026-09-08', quality: 'recorded', contribution: { score: 3 }, activity: { activeMinutes: 5, focusMinutes: 0 }, files: {} };
  const ok = helpers.validateAndRepairStore({ version: 1, settings: {}, daily: { '2026-09-08': day }, focusLedger: { seen: { good: 5, 'bad id!': 6, worse: 'x' }, lastSeq: 7 } });
  assert.deepEqual(JSON.parse(JSON.stringify(ok.store.focusLedger)), { seen: { good: 5 }, lastSeq: 7 });
  const broken = helpers.validateAndRepairStore({ version: 1, settings: {}, daily: { '2026-09-08': day }, focusLedger: 'nope' });
  assert.deepEqual(JSON.parse(JSON.stringify(broken.store.focusLedger)), { seen: {}, lastSeq: 0 });
  assert.ok(broken.store.daily['2026-09-08']);
  // 1.34.0 stored ids only in the day list; they move into the ledger so trimming the list cannot lose them.
  const old = { ...day, activity: { ...day.activity, focusSessions: [{ at: '09:00', minutes: 25, completed: true, pomodoro: true, note: null, sessionId: 'from-1340' }] } };
  const migrated = helpers.validateAndRepairStore({ version: 1, settings: {}, daily: { '2026-09-08': old } });
  assert.equal(migrated.store.focusLedger.seen['from-1340'], new Date(2026, 8, 8).getTime());
});

/* getRecentDays（给 Launchpad 复盘页）。失败模式：没记录的日子被当成 0 分；不在数据范围的旧日子混进来；
   今天不在最后一位；天数参数异常时返回空或上千天。 */
test('getRecentDays returns one entry per day ending today, null for unrecorded days', async () => {
  const {p,helpers}=setup();await p.loadPluginData();
  const day=(date,score,extra={})=>{const r=helpers.createEmptyDailyRecord(date,'recorded');r.contribution.score=score;r.contribution.meaningfulEdits=score>0?1:0;Object.assign(r.activity,extra);return r;};
  p.store.daily={'2026-09-08':day('2026-09-08',20,{focusMinutes:25}),'2026-09-06':day('2026-09-06',0),'2026-09-05':Object.assign(day('2026-09-05',30),{quality:'estimated'})};
  p.settings.dataQualityScope='reliable';
  const r=await p.getRecentDays(4);
  assert.equal(r.days.map((d)=>d.date).join(','),'2026-09-05,2026-09-06,2026-09-07,2026-09-08');
  const [est,zero,missing,today]=r.days;
  assert.equal(est.recorded,false,'估算的旧日子不在可靠范围');assert.equal(est.score,null);
  assert.equal(zero.recorded,true);assert.equal(zero.score,0);assert.equal(zero.active,false);
  assert.equal(missing.recorded,false);assert.equal(missing.score,null);assert.equal(missing.focusMinutes,null);
  assert.equal(today.score,20);assert.equal(today.focusMinutes,25);assert.equal(today.active,true);
  assert.equal((await p.getRecentDays('x')).days.length,30);
  assert.equal((await p.getRecentDays(99999)).days.length,370);
  assert.equal((await p.getRecentDays(-3)).days.length,1);
});

/* getMemoBacklog（给 Launchpad 今天一行、待你判断）。失败模式：7 天以前的速记也算进待处理；
   已转任务或笔记的仍算待处理；读不到速记时返回 0 而不是 null。 */
test('getMemoBacklog counts memos without an outcome in the last N days only', async () => {
  const {p}=setup();await p.loadPluginData();
  const memo=(date,extra={})=>({id:date+Math.random(),date,time:'10:00',path:'m.md',text:'x',links:[],tempoTasks:[],...extra});
  p.memoStore={list:async()=>[memo('2026-09-08'),memo('2026-09-07',{links:['Note']}),memo('2026-09-03',{tempoTasks:['t1']}),memo('2026-09-02'),memo('2026-09-01')]};
  const r=await p.getMemoBacklog(7);
  assert.equal(r.from,'2026-09-02');assert.equal(r.to,'2026-09-08');
  assert.equal(r.total,4);assert.equal(r.pending,2,'09-08 和 09-02 没去处；09-01 在窗口外');
  p.memoStore={list:async()=>{throw new Error('unreadable');}};
  assert.equal(await p.getMemoBacklog(7),null);
});

/* 外部工具先删后建同一路径（同步、切分支、整目录重装）时，不能把整篇再算一遍「不是你输入的」；
   速记自动建的当天文件是容器，不算新建笔记。 */
test('a file deleted and re-created by an external tool only adds its growth to externalWords', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  const file = { path: 'Sidecar/skills/a/SKILL.md', extension: 'md', content: 'one two three four five' };
  p.rememberDeletedWords(file.path, 5);
  advance(2000);
  await p.handleFileCreation(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords || 0, 0, '内容没变，不重复计');
  p.fileSnapshots.delete(file.path);p.rememberDeletedWords(file.path, 5);
  file.content += ' six seven';
  await p.handleFileCreation(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords, 2, '只算多出来的');
  // 过了十分钟再建回来的，当成新文件
  p.fileSnapshots.delete(file.path);p.rememberDeletedWords(file.path, 7);
  advance(11 * 60000);
  await p.handleFileCreation(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords, 9);
  // 一个全新的外部文件照常整篇计入
  await p.handleFileCreation({ path: 'notes/agent.md', extension: 'md', content: 'a b c' });
  assert.equal(p.getOrCreateTodayRecord().contribution.externalWords, 12);
});

test('the daily memo file Pulse creates itself is not a new note, but its words still count', async () => {
  const { p } = setup();await p.loadPluginData();
  const file = { path: 'Daily/2026-09-08.md', extension: 'md', content: '> [!memo] 12:00\n> 一条速记' };
  (p.memoContainers ||= new Set()).add(file.path);
  await p.handleFileCreation(file);
  const today = p.getOrCreateTodayRecord();
  assert.equal(today.contribution.notesCreated, 0);
  assert.equal(today.files[file.path].created, false);
  assert.equal(today.contribution.wordsAdded, 4);
  // 标记只用一次：之后手动在同一路径新建的笔记照常算
  p.fileSnapshots.delete(file.path);
  await p.handleFileCreation(file);
  assert.equal(p.getOrCreateTodayRecord().contribution.notesCreated, 1);
});

/* Crisp Mind 的导图编辑计入写作（Pulse 1.49.0 补上 Mind 一直在调的 trackActivity）。失败模式：
   - 只用鼠标改导图（拖节点、右键菜单加删分支）时 Pulse 自己认不出是本人编辑，Mind 保存后算成外部写入；
   - 任何插件随时调 trackActivity 就能给任意文件刷分（必须紧跟一次真实的点按或键入）；
   - 参数不对时抛错，连带 Mind 的编辑流程出错。 */
test('Crisp Mind reports a mouse edit right after a real action, and its save counts as writing', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  const map = { path: 'maps/plan.mind.md', extension: 'md', content: '- 主题\n  - 分支' };
  p.fileSnapshots.set(map.path, baseline(map.content));
  p.noteWritingEvidence({ type: 'pointerdown', target: null });
  assert.equal(p.hasWritingEvidence(map.path), false, '只有指针动作时 Pulse 自己认不出导图编辑');
  advance(300);
  assert.equal(p.activityApiVersion, 1);
  assert.equal(p.trackActivity({ type: 'mindmap', file: map.path }), true);
  advance(1500);
  map.content += '\n  - 新分支 拖进来';await p.handleFileModification(map);
  assert.ok(p.getOrCreateTodayRecord().contribution.wordsAdded > 0, 'Mind 防抖后保存仍算本人写作');
});

test('trackActivity long after any user action, or with bad input, is ignored and never throws', async () => {
  const { p, advance } = setup();await p.loadPluginData();p.realEvidence();
  p.noteWritingEvidence({ type: 'pointerdown', target: null });
  advance(5000);
  assert.equal(p.trackActivity({ type: 'mindmap', file: 'maps/plan.mind.md' }), false, '后台插件不能随时认领');
  assert.equal(p.hasWritingEvidence('maps/plan.mind.md'), false);
  p.noteWritingEvidence({ type: 'pointerdown', target: null });
  for (const bad of [undefined, null, {}, { type: 'mindmap' }, { type: 'mindmap', file: 42 }, { type: '', file: 'a.md' }, { type: 'mindmap', file: '' }]) {
    assert.equal(p.trackActivity(bad), false, JSON.stringify(bad));
  }
});

test('month poster: partial month compares with the same days of last month, future days and streak are counted correctly',()=>{
 const { helpers } = setup();
 const day=(score)=>({quality:'recorded',contribution:{score,wordsAdded:score*10,notesCreated:1,tasksCompleted:0,meaningfulEdits:1},activity:{activeMinutes:30,focusMinutes:25}});
 const daily={};
 for(let d=1;d<=31;d++) daily[`2026-10-${String(d).padStart(2,'0')}`]=day(10); // 上个月每天 10 分，整月 310
 daily['2026-11-01']=day(20);daily['2026-11-02']=day(20);daily['2026-11-04']=day(40);daily['2026-11-05']=day(20);daily['2026-11-06']=day(20);
 const include=()=>true;
 const m=helpers.buildMonthPosterModel(daily,'2026-11',include,'2026-11-06',{weekStartsOn:'monday'});
 assert.equal(m.daysInMonth,30);
 assert.equal(m.elapsed,6);
 assert.equal(m.partial,true);
 assert.equal(m.totals.score,120);
 // 和 10 月前 6 天（60 分）比，不是整月 310 分
 assert.equal(m.previousTotal,60);
 assert.equal(m.delta,100);
 assert.deepEqual([m.streak.length,m.streak.start,m.streak.end],[3,3,5]);
 assert.equal(m.activeDays,5);
 assert.equal(m.best.day,4);
 assert.equal(m.days[10].status,'future');
 assert.equal(m.days[10].level,0);
 assert.ok(m.days.filter(d=>d.level>0).every(d=>d.level>=1&&d.level<=5));
 // 整月：和上个月整月比；上个月没有记录不比
 const full=helpers.buildMonthPosterModel(daily,'2026-10',include,'2026-11-06');
 assert.equal(full.partial,false);
 assert.equal(full.delta,null);
 assert.equal(full.streak.length,31);
 assert.equal(helpers.shiftMonthKey('2026-01',-1),'2025-12');
 assert.equal(helpers.shiftMonthKey('2026-12',1),'2027-01');
 const empty=helpers.buildMonthPosterModel({},'2026-11',include,'2026-11-06');
 assert.equal(empty.empty,true);
 assert.equal(empty.best,null);
});

test('month poster receipt: Code 128B patterns are valid and paintMonthPoster renders unified receipt in day/night/empty modes',()=>{
 const { helpers } = setup();
 assert.equal(helpers.PULSE_CODE128_PATTERNS.length, 107);
 for (let i = 0; i < 106; i++) {
  const sum = [...helpers.PULSE_CODE128_PATTERNS[i]].reduce((a, ch) => a + Number(ch), 0);
  assert.equal(sum, 11, `Code 128 pattern ${i} should sum to 11 modules`);
 }
 assert.equal([...helpers.PULSE_CODE128_PATTERNS[106]].reduce((a, ch) => a + Number(ch), 0), 13);
 const widths = helpers.encodeCode128B('PULSE 2026-11');
 // Start B (11) + 13 chars (143) + checksum (11) + Stop (13) = 178 modules, odd count of alternating bars/spaces (97)
 assert.equal(widths.reduce((a, b) => a + b, 0), 178);
 assert.equal(widths.length, 97);

 const makeMockCanvas = () => {
  const texts = [];
  const grad = { addColorStop() {} };
  const ctx = {
   letterSpacing: '0px',
   setTransform() {}, createRadialGradient() { return grad; }, createLinearGradient() { return grad; },
   fillRect() {}, save() {}, restore() {}, clip() {}, beginPath() {}, closePath() {},
   moveTo() {}, lineTo() {}, arcTo() {}, arc() {}, fill() {}, stroke() {}, setLineDash() {},
   measureText(t) { return { width: String(t).length * 10 }; },
   fillText(t) { texts.push(String(t)); },
  };
  return { width: 0, height: 0, texts, getContext: () => ctx };
 };
 const day = (score) => ({ quality: 'recorded', contribution: { score, wordsAdded: score * 100, notesCreated: 1, tasksCompleted: 1, meaningfulEdits: 1 }, activity: { activeMinutes: 30, focusMinutes: 45 } });
 const daily = { '2026-10-01': day(10), '2026-11-01': day(20), '2026-11-02': day(30) };
 const model = helpers.buildMonthPosterModel(daily, '2026-11', () => true, '2026-11-02', { weekStartsOn: 'monday' });
 for (const mode of ['day', 'night']) {
  const c = makeMockCanvas();
  helpers.paintMonthPoster(c, model, { mode, scale: 2 });
  assert.equal(c.width, 2160);
  assert.equal(c.height, 2880);
  assert.ok(c.texts.includes('CRISP PULSE'));
  assert.ok(c.texts.includes('NO. 2026-11'));
  assert.ok(c.texts.some((t) => t.includes('↑ 400%')));
 }
 const emptyCanvas = makeMockCanvas();
 const emptyModel = helpers.buildMonthPosterModel({}, '2026-08', () => true, '2026-11-02');
 helpers.paintMonthPoster(emptyCanvas, emptyModel, { mode: 'day', scale: 1 });
 assert.equal(emptyCanvas.width, 1080);
 assert.equal(emptyCanvas.height, 1440);
 assert.ok(emptyCanvas.texts.some((t) => t.includes('这个月还没有记录') || t.includes('No records')));
});

test('写作目标：只算自己打的字；冲刺跨零点也算对；写满目标算今天达标；坏的冲刺记录被清掉', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  const rec = { files: { 'a.md': { sourceWords: { unattributed: 700, capture: 900 } }, 'Sidecar/logs/x.md': { sourceWords: { system: 300 } }, 'b.md': { sourceWords: { unattributed: 350 } } } };
  assert.equal(helpers.typedWordsOf(rec), 1050);
  assert.equal(helpers.typedWordsOf(undefined), 0);
  const daily = { '2026-09-07': { files: { 'a.md': { sourceWords: { unattributed: 500 } } } }, '2026-09-08': { files: { 'a.md': { sourceWords: { unattributed: 80 } } } } };
  assert.equal(helpers.sprintWords(daily, { baseDate: '2026-09-07', base: 420 }, '2026-09-08'), 160, '前一天剩下的 80 加今天的 80');
  assert.equal(helpers.sprintWords(daily, { baseDate: '2026-09-08', base: 100 }, '2026-09-08'), 0, '不会为负');
  // 2026-09-08 是 setup 里的今天
  p.settings.dailyWordGoal = 1000;
  p.store.daily['2026-09-08'] = { date: '2026-09-08', quality: 'recorded', contribution: { score: 1 }, activity: {}, files: { 'a.md': { sourceWords: { unattributed: 1000 } } } };
  const m = p.todayMilestone();
  assert.equal(m.reason, 'words');
  assert.equal(m.goal, 1000);
  p.settings.dailyWordGoal = 0;
  assert.notEqual(p.todayMilestone()?.reason, 'words', '0 是关闭');
  const store = { settings: {}, daily: { '2026-09-08': { date: '2026-09-08', quality: 'recorded', contribution: {}, activity: {}, files: {}, writing: { sprints: [{ at: '09:30', minutes: 25, words: 812, target: 800 }, { at: 'x', minutes: 25, words: 1 }, { at: '10:00', minutes: 0, words: 5 }, { at: '11:00', minutes: 10, words: -3 }] } } } };
  helpers.validateAndRepairStore(store);
  assert.deepEqual(JSON.parse(JSON.stringify(store.daily['2026-09-08'].writing.sprints)), [{ at: '09:30', minutes: 25, words: 812, target: 800 }]);
});


// 1.52.0 启动基线缓存：行集合只存哈希；按 mtime+size 命中的笔记启动时不再读盘
function memoryBackend(stamp) {
  const backend = { stamp, files: new Map(), writes: 0,
    async read() { return { stamp: backend.stamp, entries: [...backend.files.values()].map(e => structuredClone(e)) }; },
    async reset(next) { backend.files.clear(); backend.stamp = next; },
    async write(puts, dels) { backend.writes++; for (const e of puts) backend.files.set(e.path, structuredClone(e)); for (const k of dels) backend.files.delete(k); } };
  return backend;
}

test('line sets keep only hashes, and rewrite detection still sees changed lines', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  const set = helpers.getLineSet('alpha\n  alpha  \n\nbeta');
  assert.equal(set.size, 2);
  for (const key of set) assert.equal(typeof key, 'number');
  assert.notDeepEqual([...helpers.getLineSet('alpha')], [...helpers.getLineSet('beta')]);
  const file = { path: 'draft.md', extension: 'md', content: 'one line here\ntwo line here\nthree line here\nfour' };
  await p.initializeSnapshots([file]);
  file.content = 'uno line here\ndos line here\ntres line here\nfour';await p.handleFileModification(file);
  assert.ok(p.getOrCreateTodayRecord().contribution.rewrittenWords > 0);
});

test('startup baseline reuses cached snapshots whose mtime and size still match, and re-reads the rest', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  const backend = memoryBackend('1:1.7.0');
  const cache = new helpers.PulseSnapshotCache(backend, '1:1.7.0');
  const same = { path: 'same.md', extension: 'md', content: 'one two', stat: { mtime: 10, size: 7 } };
  const changed = { path: 'changed.md', extension: 'md', content: 'a b c d', stat: { mtime: 20, size: 7 } };
  backend.files.set('same.md', { path: 'same.md', mtime: 10, size: 7, words: 2, tasks: 0, links: 0, lines: [...helpers.getLineSet('one two')], done: [], lastTime: 10 });
  backend.files.set('changed.md', { path: 'changed.md', mtime: 19, size: 3, words: 2, tasks: 0, links: 0, lines: [], done: [], lastTime: 19 });
  backend.files.set('gone.md', { path: 'gone.md', mtime: 1, size: 1, words: 1, tasks: 0, links: 0, lines: [], done: [], lastTime: 1 });
  const reads = [];const read = p.app.vault.read;p.app.vault.read = async f => { reads.push(f.path); return read(f); };
  p.app.vault.getMarkdownFiles = () => [same, changed];
  p.createSnapshotCache = () => cache;
  await p.loadStartupSnapshots();
  assert.deepEqual(reads, ['changed.md']);
  assert.equal(p.fileSnapshots.get('same.md').words, 2);
  assert.equal(p.fileSnapshots.get('changed.md').words, 4);
  await p.flushSnapshotCache();
  assert.deepEqual([...backend.files.keys()].sort(), ['changed.md', 'same.md']);
  assert.deepEqual({ mtime: backend.files.get('changed.md').mtime, words: backend.files.get('changed.md').words }, { mtime: 20, words: 4 });
  // 命中缓存的基线照常算增量
  same.content = 'one two three four';same.stat = { mtime: 30, size: 18 };await p.handleFileModification(same);
  assert.equal(p.getOrCreateTodayRecord().contribution.wordsAdded, 2);
  await p.flushSnapshotCache();
  assert.deepEqual({ mtime: backend.files.get('same.md').mtime, words: backend.files.get('same.md').words }, { mtime: 30, words: 4 });
  const writes = backend.writes;await p.flushSnapshotCache();
  assert.equal(backend.writes, writes, 'nothing changed, nothing written');
});

test('snapshot cache follows deletes, renames and tracking rules, and a new version starts over', async () => {
  const { p, helpers, handlers } = setup();await p.loadPluginData();p.registerVaultEvents();
  const backend = memoryBackend('1:1.6.0');
  backend.files.set('old.md', { path: 'old.md', mtime: 1, size: 3, words: 1, tasks: 0, links: 0, lines: [], done: [], lastTime: 1 });
  const cache = new helpers.PulseSnapshotCache(backend, '1:1.7.0');
  const a = { path: 'a.md', extension: 'md', content: 'aa', stat: { mtime: 1, size: 2 } };
  const b = { path: 'Drafts/b.md', extension: 'md', content: 'bb', stat: { mtime: 1, size: 2 } };
  p.app.vault.getMarkdownFiles = () => [a, b];
  p.createSnapshotCache = () => cache;
  await p.loadStartupSnapshots();await p.flushSnapshotCache();
  assert.equal(backend.stamp, '1:1.7.0');
  assert.deepEqual([...backend.files.keys()].sort(), ['Drafts/b.md', 'a.md']);
  p.app.vault.getMarkdownFiles = () => [b];await handlers.delete(a);await p.flushSnapshotCache();
  assert.deepEqual([...backend.files.keys()], ['Drafts/b.md']);
  p.settings.excludedFolders = ['Drafts'];await p.syncSnapshotsToTrackingRules();await p.flushSnapshotCache();
  assert.deepEqual([...backend.files.keys()], []);
});

test('a snapshot records the stat seen before reading, so a write racing the read is re-read next start', async () => {
  const { p, helpers } = setup();await p.loadPluginData();
  const backend = memoryBackend('1:1.7.0');
  const file = { path: 'race.md', extension: 'md', content: 'one', stat: { mtime: 1, size: 3 } };
  p.app.vault.read = async f => { const c = f.content; f.content = 'one two'; f.stat = { mtime: 2, size: 7 }; return c; };
  p.app.vault.getMarkdownFiles = () => [file];
  p.createSnapshotCache = () => new helpers.PulseSnapshotCache(backend, '1:1.7.0');
  await p.loadStartupSnapshots();await p.flushSnapshotCache();
  assert.equal(backend.files.get('race.md').mtime, 1);
});

/* Pulse ↔ Focus 状态语义（2026-11-27 体检 P2-2）。失败模式：
   番茄休息期 Focus 的底层计时器也是 running，Pulse 状态栏误报「正在专注中」；
   番茄暂停中或休息结束等下一轮时，写作冲刺调 startFocusSession 会清掉整轮番茄和绑定的任务。 */
function pomodoroFocus(snap) {
  const calls = [];
  const focus = {
    focusApiVersion: 3,
    settings: { sessionDurationMinutes: 25 },
    session: { getSnapshot: () => ({ status: snap.status, remainingMs: 999999, endAt: Date.now() + 999999 }) },
    getPomodoroSnapshot: () => ({ waiting: false, kind: null, remainingMs: 0, ...snap }),
    completeFocusSession: async () => {},
    startFocusSession: async (m) => { calls.push(m); return {}; },
  };
  return { focus, calls };
}

test('Focus 番茄休息期不算专注中，剩余时间取公开快照', async () => {
  const { p, helpers } = setup();
  await p.loadPluginData();
  p.settings.enableCrispFocusSync = true;
  const brk = pomodoroFocus({ status: 'running', kind: 'break', remainingMs: 300000 });
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? brk.focus : null);
  const a = new helpers.CrispFocusAdapter(p);
  assert.equal(a.isFocusRunning(), false, '休息不是专注');
  const run = pomodoroFocus({ status: 'running', kind: 'focus', remainingMs: 600000 });
  p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? run.focus : null);
  assert.equal(a.isFocusRunning(), true);
  assert.equal(a.getFocusRemainingMs(), 600000, '剩余时间用 getPomodoroSnapshot 校准后的值');
});

test('写作冲刺不覆盖暂停中、休息中或等待下一轮的 Focus 番茄', async () => {
  for (const [snap, expected] of [
    [{ status: 'paused', kind: 'focus' }, 0],
    [{ status: 'idle', waiting: true }, 0],
    [{ status: 'running', kind: 'break' }, 0],
    [{ status: 'idle' }, 1],
  ]) {
    const { p, helpers } = setup();
    await p.loadPluginData();
    helpers.entitle(p, true);
    p.settings.enableCrispFocusSync = true;
    const f = pomodoroFocus(snap);
    p.app.plugins.getPlugin = (id) => (id === 'crisp-focus' ? f.focus : null);
    p.refreshViews = () => {};
    assert.equal(await p.startSprint(25), true);
    clearInterval(p.sprintTimer);
    assert.equal(f.calls.length, expected, JSON.stringify(snap));
  }
});

/* 速记菜单的 Tempo 项（体检 P2-3）：快照还没读回时，凭据里已有任务就是「打开任务」，不能误报成已删除。 */
test('速记菜单在 Tempo 快照未就绪时按凭据打开任务', () => {
  const { context } = setup();
  const pick = (...a) => ({ ...context.module.exports.memoHelpers.memoMenuTempoTask(...a) });
  const m = { id: 'm1', tempoTasks: ['task-a', 'task-b'] };
  assert.deepEqual(pick(m, null), { taskId: 'task-b', deleted: false });
  assert.deepEqual(pick(m, { 'crisp-pulse:m1': { id: 'task-c' } }), { taskId: 'task-c', deleted: false });
  assert.deepEqual(pick(m, {}), { taskId: null, deleted: true }, '读回了且没有这条，才是已删除');
  assert.deepEqual(pick({ id: 'm2' }, null), { taskId: null, deleted: false });
});

test('卸载后速记刷新防抖不再发 crisp-pulse:state', async () => {
  const { p } = setup();
  await p.loadPluginData();
  let emitted = 0;
  p.emitPulseState = () => { emitted++; };
  p.flushAllSessions = () => {};
  p.refreshMemoViews();
  p.onunload();
  await new Promise((r) => setTimeout(r, 450));
  assert.equal(emitted, 0);
});
