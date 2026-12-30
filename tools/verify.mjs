import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const CK = require('../calc-kit.js');
const DESCRIPTOR = require('../calc-descriptor.js');
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const {
  LAW_META,
  getNewYorkTodayIso,
  isLawReviewDue,
  DEFAULT_STATE,
  fmtUsdCents,
  formatCentsForInput,
  parseUsdCentsStrict,
  parseIntStrict,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  evaluateRuntimeWithDrafts,
  computeUsAcaCliff
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', () => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
});

test('HTML invariants, zero inline style attrs, static traceRuleVal = —, and offline SHA-256 CSP bundle', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="en"[^>]*\bdata-region="US"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.doesNotMatch(page, /\sstyle="/i, 'index.html must have zero inline style="..." attributes for strict CSP');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);

  const builtOffline = offlineHTML();
  assert.equal(read('offline.html'), builtOffline, 'offline.html must match tools/offline.mjs output');
  assert.doesNotMatch(builtOffline, /data-text="(?:updates|browserUpdates|downloadHelp)"/);
  assert.match(builtOffline, /http-equiv="Content-Security-Policy"/);
  assert.match(builtOffline, /script-src 'sha256-/);
  assert.match(builtOffline, /style-src 'sha256-/);
  assert.doesNotMatch(builtOffline, /unsafe-inline/i);
  assert.doesNotMatch(builtOffline, /script-src 'self'/i);
});

test('Bilingual en + es dictionary completeness (data-text & data-aria-label) and safe fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'es']);
  const enKeys = Object.keys(messages.en).sort();
  const esKeys = Object.keys(messages.es).sort();
  assert.deepEqual(esKeys, enKeys);
  const html = read('index.html');
  for (const [lang, dict] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of enKeys) assert.ok(dict[field]?.trim(), `${lang}.${field}`);
    for (const [, field] of html.matchAll(/data-text="([^"]+)"/g)) {
      assert.ok(dict[field], `Missing ${lang}.${field} referenced in index.html`);
    }
    for (const [, field] of html.matchAll(/data-aria-label="([^"]+)"/g)) {
      assert.ok(dict[field], `Missing ${lang}.${field} aria-label referenced in index.html`);
    }
  }
  assert.equal(matchLanguage('en-US'), 'en');
  assert.equal(matchLanguage('es-US'), 'es');
  assert.equal(detectLanguage(['fr-FR']), 'en');
});

test('All 32 independent-hand-calculation Oracles match BOTH computeUsAcaCliff AND native descriptor engine', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);
  assert.ok(oracleDoc.cases.length >= 30, 'Must have 30+ independent Oracles');
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeUsAcaCliff(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} computeUsAcaCliff failed: ${res.reason}`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);

    const nat = nativeEngine.evaluate(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(nat.actionsAllowed, true, `${c.id} native engine failed: ${nat.reason}`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      const natVal = nat.snapshot.outputs[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
        assert.equal(natVal, exp, `${c.id}.native.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
        assert.equal(String(natVal), String(exp), `${c.id}.native.${k}`);
      }
    }
  }
});

test('Dual-layer cross-field contradiction rejection in BOTH calc.js AND native descriptor engine', () => {
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);
  const baseDefaults = Object.fromEntries(DESCRIPTOR.inputs.map(i => [i.id, i.default]));

  const contradictions = [
    { name: 'below100SafeHarbor without APTC', patch: { below100SafeHarbor: '1', annualAptcPaidUsd: '0.00' }, errField: 'annualAptcPaidUsd' },
    { name: 'mfsException2Prior3Years without mfs_exception2', patch: { filingStatus: 'single', mfsException2Prior3Years: '1' }, errField: 'mfsException2Prior3Years' },
    { name: 'plannedMagiReduction exceeds householdMagi', patch: { householdMagiUsd: '50000.00', plannedMagiReductionUsd: '50000.01' }, errField: 'plannedMagiReductionUsd' }
  ];

  for (const c of contradictions) {
    const r = computeUsAcaCliff(c.patch, { evaluationDate: '2026-06-15' });
    assert.equal(r.ok, false, `calc.js must reject: ${c.name}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, c.errField);

    const nat = nativeEngine.evaluate({ ...baseDefaults, ...c.patch }, { evaluationDate: '2026-06-15' });
    assert.equal(nat.actionsAllowed, false, `native engine must reject: ${c.name}`);
  }

  // Out-of-window 2027-01-01 retracts immediately
  const oow = computeUsAcaCliff({}, { evaluationDate: '2027-01-01' });
  assert.equal(oow.ok, false);
  assert.equal(oow.actionsAllowed, false);

  // Negative rejected BEFORE rounding
  assert.equal(parseUsdCentsStrict('-0.001').ok, false);
  assert.equal(parseUsdCentsStrict('-1.00').ok, false);

  // Conflicting Usd + Cents rejected
  assert.equal(computeUsAcaCliff({ householdMagiUsd: '62600.00', householdMagiCents: 6260000 }, { evaluationDate: '2026-06-15' }).ok, false);

  // Unknown key, Symbol key, non-enumerable key rejected
  assert.equal(computeUsAcaCliff({ unknownField: 1 }, { evaluationDate: '2026-06-15' }).ok, false);
  assert.equal(computeUsAcaCliff({ [Symbol('x')]: 1 }, { evaluationDate: '2026-06-15' }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'familySize', { value: 2, enumerable: false });
  assert.equal(computeUsAcaCliff(nonEnum, { evaluationDate: '2026-06-15' }).ok, false);
});

test('Scenario hash round-trip, hidden-field omission, invalid hash rejection, formatters & directory names', () => {
  const hash = encodeScenarioHash(DEFAULT_STATE);
  assert.doesNotMatch(hash, /\bmp3=/, 'hidden mfsException2Prior3Years omitted when not mfs_exception2');
  const parsed = parseScenarioHash(hash);
  assert.deepEqual(parsed, DEFAULT_STATE);
  assert.equal(parseScenarioHashStatus('#bad=1').status, 'invalid');
  assert.equal(parseScenarioHashStatus('#st=single&mp3=1').status, 'invalid');

  assert.equal(fmtUsdCents(6260000, 'en'), '$62,600.00');
  assert.equal(fmtUsdCents(6260000, 'es'), 'US$62,600.00');
  assert.equal(formatCentsForInput(516500), '5165.00');
  assert.equal(parseUsdCentsStrict('62600.50').cents, 6260050);
  assert.equal(parseUsdCentsStrict('62,600.50').ok, false);
  assert.equal(parseIntStrict('12', 1, 12).value, 12);
  assert.equal(parseIntStrict('13', 1, 12).ok, false);

  assert.equal(typeof getNewYorkTodayIso(new Date('2026-06-15T12:00:00Z')), 'string');
  assert.equal(isLawReviewDue(new Date('2026-06-15T12:00:00Z')), false);
  assert.equal(isLawReviewDue(new Date('2027-01-01T12:00:00Z')), true);
  assert.equal(LAW_META.timeZone, 'America/New_York');

  assert.equal(evaluateRuntimeWithDrafts(DEFAULT_STATE, { familySize: 'abc' }, { evaluationDate: '2026-06-15' }).ok, false);
  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
});

test('V2 persistence round-trip, fail-fast clear, owned retry snapshot, invalid hash privacy, AbortError share, and 2027 cross-year guard', async () => {
  function bootApp({
    initialStorage = {},
    initialHash = '',
    nowIso = '2026-12-30T12:00:00Z',
    locationProtocol = 'https:',
    locationOrigin = 'https://example.test',
    locationPathname = '/us-aca-cliff/',
    failSetOnKey = null,
    failRemoveOnKey = null,
    failGetOnKey = null,
    shareImpl = null
  } = {}) {
    const store = new Map(Object.entries(initialStorage));
    let currentNow = new Date(nowIso);
    let throwSetKey = failSetOnKey;
    let throwRemoveKey = failRemoveOnKey;
    let throwGetKey = failGetOnKey;
    let clipboardWrites = 0;
    let lastClipboardText = null;
    const intervals = new Map();
    let nextIntervalId = 1;

    const nodes = new Map();
    const makeEl = id => {
      if (nodes.has(id)) return nodes.get(id);
      const listeners = new Map();
      const attrs = new Map();
      const n = {
        id,
        value: '',
        textContent: '',
        hidden: false,
        disabled: false,
        dataset: {},
        style: {},
        classList: {
          _set: new Set(),
          add(c) { this._set.add(c); },
          remove(c) { this._set.delete(c); },
          toggle(c, f) { if (f === undefined ? !this._set.has(c) : f) this._set.add(c); else this._set.delete(c); }
        },
        getAttribute: k => attrs.get(k) ?? null,
        setAttribute: (k, v) => attrs.set(k, String(v)),
        removeAttribute: k => attrs.delete(k),
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatch(ev, eventObj = {}) {
          const res = [];
          for (const fn of listeners.get(ev) || []) res.push(fn({ target: n, ...eventObj }));
          return Promise.all(res);
        },
        click() {
          return n.dispatch('click');
        }
      };
      nodes.set(id, n);
      return n;
    };

    const FakeDate = class extends Date {
      constructor(...args) {
        super(...(args.length ? args : [currentNow.getTime()]));
      }
      static now() { return currentNow.getTime(); }
    };

    const localStorage = {
      getItem: k => {
        if (throwGetKey && k === throwGetKey) throw new Error('StorageReadBlocked');
        return store.has(k) ? store.get(k) : null;
      },
      setItem: (k, v) => {
        if (throwSetKey && k === throwSetKey) throw new Error('QuotaExceededError');
        store.set(k, String(v));
      },
      removeItem: k => {
        if (throwRemoveKey && (throwRemoveKey === '*' || k === throwRemoveKey)) throw new Error('StorageRemoveBlocked');
        store.delete(k);
      }
    };

    const winListeners = new Map();
    const ctx = {
      Date: FakeDate,
      Intl,
      URLSearchParams,
      Math,
      JSON,
      BigInt,
      Object,
      Array,
      Number,
      String,
      Boolean,
      Map,
      Set,
      Promise,
      setTimeout: fn => { fn(); return 1; },
      clearTimeout: () => {},
      setInterval: fn => {
        const id = nextIntervalId++;
        intervals.set(id, fn);
        return id;
      },
      clearInterval: id => { intervals.delete(id); },
      console,
      localStorage,
      location: { protocol: locationProtocol, origin: locationOrigin, pathname: locationPathname, search: '', hash: initialHash },
      history: { state: null, replaceState: () => {} },
      navigator: {
        languages: ['en-US'],
        language: 'en-US',
        clipboard: { writeText: async txt => { clipboardWrites++; lastClipboardText = txt; } },
        ...(shareImpl ? { share: shareImpl } : {})
      },
      document: {
        documentElement: { lang: 'en' },
        visibilityState: 'visible',
        getElementById: id => makeEl(id),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
      },
      window: {
        print: () => {},
        addEventListener: (ev, fn) => {
          if (!winListeners.has(ev)) winListeners.set(ev, []);
          winListeners.get(ev).push(fn);
        }
      },
      CalculatorKit: CK,
      CalculatorDescriptor: DESCRIPTOR,
      UsAcaCliffCalc: require('../calc.js'),
      messages,
      detectLanguage
    };
    runInNewContext(read('app.js'), ctx, { filename: 'app.js' });
    return {
      store,
      nodes,
      setNow: iso => { currentNow = new Date(iso); },
      setFailSetKey: k => { throwSetKey = k; },
      setFailRemoveKey: k => { throwRemoveKey = k; },
      setFailGetKey: k => { throwGetKey = k; },
      getClipboardWrites: () => clipboardWrites,
      getLastClipboardText: () => lastClipboardText,
      triggerWindow: (ev, eventObj = {}) => {
        for (const fn of winListeners.get(ev) || []) fn(eventObj);
      },
      tickIntervals: () => {
        for (const fn of intervals.values()) fn();
      },
      getIntervalCount: () => intervals.size
    };
  }

  // 1. V2 Persistence Round-Trip: select preset -> save -> reload -> restore -> recompute
  const s1 = bootApp();
  await s1.nodes.get('presetRescueBtn').click();
  assert.equal(s1.nodes.get('heroTotalOut').textContent, '$15,584.00');
  await s1.nodes.get('saveLocalBtn').click();
  assert.equal(s1.store.get('us-aca-cliff.storageOptIn'), '1');
  assert.ok(s1.store.get('us-aca-cliff.state.v2'));

  // Reload from persisted storage snapshot
  const savedSnapshot = Object.fromEntries(s1.store.entries());
  const s2 = bootApp({ initialStorage: savedSnapshot });
  assert.equal(s2.nodes.get('heroTotalOut').textContent, '$15,584.00', 'Reloaded V2 state must restore & recompute $15,584.00');
  assert.equal(s2.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'true');

  // 2. Fail-fast clearAllAppStorage(): if data key fails removeItem(), OPTIN_KEY and OPTIN_GEN_KEY remain untouched
  s2.setFailRemoveKey('us-aca-cliff.state.v2');
  await s2.nodes.get('clearSavedBtn').click();
  assert.equal(s2.store.get('us-aca-cliff.storageOptIn'), '1', 'OPTIN_KEY must NOT be deleted when data key removeItem fails');
  assert.ok(s2.store.get('us-aca-cliff.storageOptInGen'), 'OPTIN_GEN_KEY must NOT be deleted when data key removeItem fails');

  // Retry succeeds once storage unblocked
  s2.setFailRemoveKey(null);
  await s2.nodes.get('clearSavedBtn').click();
  assert.equal(s2.store.size, 0, 'Retry Clear Saved must clean all keys');

  // 3. Owned Retry: snapshot prevStateRaw restored if LANG_KEY throws after STORAGE_V2_KEY succeeded
  const s3 = bootApp({ initialStorage: savedSnapshot });
  // Pause auto-save via a quota failure on next write
  s3.setFailSetKey('us-aca-cliff.state.v2');
  await s3.nodes.get('presetAlaskaBtn').click();
  assert.equal(s3.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');
  // Now retry saveLocalBtn, but fail on LANG_KEY after STORAGE_V2_KEY writes -> prevStateRaw must be restored!
  s3.setFailSetKey('us-aca-cliff.language');
  await s3.nodes.get('saveLocalBtn').click();
  assert.equal(s3.store.get('us-aca-cliff.state.v2'), savedSnapshot['us-aca-cliff.state.v2'], 'prevStateRaw must be restored on LANG_KEY write failure');
  assert.equal(s3.store.get('us-aca-cliff.storageOptIn'), '1', 'Owned retry failure must NEVER call clearAllAppStorage()');

  // 4. Invalid scenario hash loads DEFAULT_STATE (never shows existing private saved data)
  const s4 = bootApp({ initialStorage: savedSnapshot, initialHash: '#bad=1' });
  assert.equal(s4.nodes.get('heroTotalOut').textContent, '—');
  assert.equal(s4.nodes.get('householdMagiIn').value, '62601.00', 'Invalid hash must load DEFAULT_STATE, not private saved MAGI 88000.00');

  // 5. navigator.share() AbortError returns silently with 0 clipboard writes
  const s5 = bootApp({
    shareImpl: async () => {
      const e = new Error('User cancelled');
      e.name = 'AbortError';
      throw e;
    }
  });
  await s5.nodes.get('shareBtn').click();
  assert.equal(s5.getClipboardWrites(), 0, 'AbortError must not trigger clipboard fallback');

  // 6. Cross-year 2027-01-01 saveLocalBtn retracts with 0 writes
  const s6 = bootApp({ nowIso: '2026-12-31T23:00:00Z' });
  s6.setNow('2027-01-01T12:00:00Z');
  await s6.nodes.get('saveLocalBtn').click();
  assert.equal(s6.store.size, 0, 'saveLocalBtn must perform 0 writes once date crosses into 2027');
  assert.equal(s6.nodes.get('heroTotalOut').textContent, '—');

  // 7. P1-01: coverageType switches MOOP independently of familySize & persists in V2
  const s7 = bootApp();
  await s7.nodes.get('presetRescueBtn').click();
  assert.match(s7.nodes.get('oopSub').textContent, /\$21,200\.00/);
  s7.nodes.get('coverageTypeIn').value = 'self_only';
  await s7.nodes.get('coverageTypeIn').dispatch('change');
  assert.match(s7.nodes.get('oopSub').textContent, /\$10,600\.00/);
  await s7.nodes.get('saveLocalBtn').click();
  const s7Reload = bootApp({ initialStorage: Object.fromEntries(s7.store.entries()) });
  assert.equal(s7Reload.nodes.get('coverageTypeIn').value, 'self_only');
  assert.match(s7Reload.nodes.get('oopSub').textContent, /\$10,600\.00/);

  // 8. P1-03 & P2-04: No "reduce MAGI to rescue" when cliffLossAmountCents === 0; localized reason labels
  const s8 = bootApp();
  s8.nodes.get('hasOtherMecIn').value = '1';
  await s8.nodes.get('hasOtherMecIn').dispatch('change');
  assert.doesNotMatch(s8.nodes.get('cliffSub').textContent, /reduce MAGI to rescue/i);
  assert.doesNotMatch(s8.nodes.get('heroSubOut').textContent, /other_mec_ineligible/);
  assert.match(s8.nodes.get('heroSubOut').textContent, /Other MEC disqualifies PTC/);

  // 9. P1-04: Same-generation concurrent write detected by saveStateIfOptIn AND storage event on STORAGE_V2_KEY
  const s9 = bootApp({ initialStorage: savedSnapshot });
  const peerV2 = JSON.stringify({ ...JSON.parse(savedSnapshot['us-aca-cliff.state.v2']), familySize: 5 });
  s9.store.set('us-aca-cliff.state.v2', peerV2);
  await s9.nodes.get('presetAlaskaBtn').click();
  assert.equal(s9.store.get('us-aca-cliff.state.v2'), peerV2, 'saveStateIfOptIn must NOT overwrite concurrent same-gen V2 write');
  assert.equal(s9.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  const s9b = bootApp({ initialStorage: savedSnapshot });
  s9b.store.set('us-aca-cliff.state.v2', peerV2);
  s9b.triggerWindow('storage', { key: 'us-aca-cliff.state.v2' });
  assert.equal(s9b.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  // Same-generation conflict on clearSavedBtn and fresh opt-in must NOT clobber peer tab
  const s9c = bootApp({ initialStorage: savedSnapshot });
  s9c.store.set('us-aca-cliff.state.v2', peerV2);
  await s9c.nodes.get('clearSavedBtn').click();
  assert.equal(s9c.store.get('us-aca-cliff.state.v2'), peerV2, 'clearSavedBtn must NOT delete concurrent same-gen V2 write');
  assert.equal(s9c.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  const s9d = bootApp();
  s9d.store.set('us-aca-cliff.storageOptIn', '1');
  s9d.store.set('us-aca-cliff.state.v2', peerV2);
  await s9d.nodes.get('saveLocalBtn').click();
  assert.equal(s9d.store.get('us-aca-cliff.state.v2'), peerV2, 'Fresh opt-in must NOT overwrite concurrent opt-in');

  // 10. P2-02: 60s America/New_York rollover + pagehide/pageshow bfcache hygiene
  const s10 = bootApp({ nowIso: '2026-12-31T23:00:00Z' });
  assert.equal(s10.getIntervalCount(), 1);
  s10.setNow('2027-01-01T12:00:00Z');
  s10.tickIntervals();
  assert.equal(s10.nodes.get('heroTotalOut').textContent, '—');
  s10.triggerWindow('pagehide');
  assert.equal(s10.getIntervalCount(), 0);
  s10.triggerWindow('pageshow');
  assert.equal(s10.getIntervalCount(), 1);

  // 11. P2-03: file:// canonical share URL
  const s11 = bootApp({ locationProtocol: 'file:', locationOrigin: 'null', locationPathname: '/C:/offline.html' });
  await s11.nodes.get('shareBtn').click();
  assert.equal(s11.getLastClipboardText(), 'https://peterkuo.github.io/us-aca-cliff/');

  // 12. P2-05: Mobile #inputValidationMsg + aria-invalid on invalid draft
  const s12 = bootApp();
  s12.nodes.get('householdMagiIn').value = '-5';
  await s12.nodes.get('householdMagiIn').dispatch('input');
  assert.equal(s12.nodes.get('inputValidationMsg').hidden, false);
  assert.equal(s12.nodes.get('householdMagiIn').getAttribute('aria-invalid'), 'true');
});

test('sw.js scoped cache cleanup, scoped fetch match, install reject on addAll failure, and null on primeCache failure', async () => {
  const listeners = new Map();
  let skipWaitingCalled = 0;
  let clientsClaimCalled = 0;
  const deletedCaches = [];
  const openedCaches = [];
  let globalMatchCalled = 0;
  const cacheKeys = ['us-aca-cliff-v0', 'us-aca-cliff-v1', 'other-app-v1'];
  let failAddAll = false;

  const swCtx = {
    RELEASE: 'v1',
    importScripts: () => {},
    Request: class { constructor(url, opts) { this.url = url; this.opts = opts; } },
    URL,
    Promise,
    Number,
    fetch: async () => ({ ok: true, text: async () => "const RELEASE = 'v2';" }),
    caches: {
      open: async name => {
        openedCaches.push(name);
        return {
          addAll: async () => { if (failAddAll) throw new Error('NetworkError'); },
          match: async () => ({ ok: true, fromScopedCache: true })
        };
      },
      keys: async () => [...cacheKeys],
      delete: async k => { deletedCaches.push(k); return true; },
      match: async () => { globalMatchCalled++; return null; }
    },
    self: null
  };
  swCtx.self = {
    location: { origin: 'https://peterkuo.github.io' },
    skipWaiting: () => { skipWaitingCalled++; return Promise.resolve(); },
    clients: { claim: () => { clientsClaimCalled++; return Promise.resolve(); } },
    addEventListener: (ev, fn) => listeners.set(ev, fn)
  };
  runInNewContext(read('sw.js'), swCtx, { filename: 'sw.js' });

  // install rejects on addAll failure WITHOUT calling skipWaiting()
  failAddAll = true;
  let installFailP;
  listeners.get('install')({ waitUntil: p => { installFailP = p; } });
  await assert.rejects(installFailP, /NetworkError/);
  assert.equal(skipWaitingCalled, 0, 'install failure must NOT call skipWaiting()');
  failAddAll = false;

  // install succeeds -> calls skipWaiting()
  let installOkP;
  listeners.get('install')({ waitUntil: p => { installOkP = p; } });
  await installOkP;
  assert.equal(skipWaitingCalled, 1);

  // fetch uses caches.open(CACHE).then(c => c.match(req)), NOT global caches.match()
  let fetchRespP;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://peterkuo.github.io/us-aca-cliff/index.html' },
    respondWith: p => { fetchRespP = p; }
  });
  const fetchResp = await fetchRespP;
  assert.equal(fetchResp.fromScopedCache, true);
  assert.equal(globalMatchCalled, 0, 'fetch must NOT call global caches.match()');
  assert.ok(openedCaches.includes('us-aca-cliff-v1'));

  // activate deletes ONLY us-aca-cliff-* != CACHE
  let actP;
  listeners.get('activate')({ waitUntil: p => { actP = p; } });
  await actP;
  assert.deepEqual(deletedCaches, ['us-aca-cliff-v0']);
  assert.equal(clientsClaimCalled, 1);

  // SKIP_WAITING
  listeners.get('message')({ data: 'SKIP_WAITING', ports: [] });
  assert.equal(skipWaitingCalled, 2);

  // prime-browser & prime-installed
  let pMsg;
  const replies = [];
  listeners.get('message')({ data: 'prime-installed', ports: [{ postMessage: v => replies.push(v) }], waitUntil: p => { pMsg = p; } });
  await pMsg;
  assert.deepEqual(replies, [true]);

  // check-and-update succeeds -> returns 2
  listeners.get('message')({ data: 'check-and-update', ports: [{ postMessage: v => replies.push(v) }], waitUntil: p => { pMsg = p; } });
  await pMsg;
  assert.equal(replies[1], 2);

  // check-and-update returns null if primeCache() fails
  failAddAll = true;
  listeners.get('message')({ data: 'check-and-update', ports: [{ postMessage: v => replies.push(v) }], waitUntil: p => { pMsg = p; } });
  await pMsg;
  assert.equal(replies[2], null);
});
