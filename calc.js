'use strict';

// Single-source-of-truth adapter delegating all US 2026 ACA Premium Tax Credit (IRC § 36B),
// 400% FPL hard subsidy cliff, and P.L. 119-21 § 71305 uncapped excess APTC repayment
// exact BigInt calculations to calculator-kit v1.1.0 + calc-descriptor.js.
const UsAcaCliffCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const US_2026 = DESCRIPTOR.params.us2026;

const LAW_META = Object.freeze({
  region: 'US',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function getNewYorkTodayIso(now = new Date()) {
  if (!now || typeof now.getTime !== 'function' || Number.isNaN(now.getTime())) {
    throw new TypeError('getNewYorkTodayIso requires a valid Date');
  }
  const safeDate = new Date(now.getTime());
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: LAW_META.timeZone || 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(safeDate).map(p => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function isLawReviewDue(now = new Date()) {
  const iso = getNewYorkTodayIso(now);
  return Number(iso.replaceAll('-', '')) >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const MAX_MAGI_CENTS = Number(US_2026.maxMagiCents); // 100000000 ($1,000,000.00)
const MOOP_SELF_2026_CENTS = Number(US_2026.moopSelfCents); // 1060000 ($10,600.00)
const MOOP_FAMILY_2026_CENTS = Number(US_2026.moopFamilyCents); // 2120000 ($21,200.00)
const IRA_UNDER50_2026_CENTS = Number(US_2026.iraLimitUnder50Cents); // 750000 ($7,500.00)
const IRA_50PLUS_2026_CENTS = Number(US_2026.iraLimit50PlusCents); // 860000 ($8,600.00)
const HSA_SELF_2026_CENTS = Number(US_2026.hsaSelfCents); // 440000 ($4,400.00)
const HSA_FAMILY_2026_CENTS = Number(US_2026.hsaFamilyCents); // 875000 ($8,750.00)
const HSA_CATCHUP55_2026_CENTS = Number(US_2026.hsaCatchup55Cents); // 100000 ($1,000.00)

const VALID_REGIONS = Object.freeze(['contiguous', 'alaska', 'hawaii']);
const VALID_FILING_STATUS = Object.freeze(['single', 'mfj', 'hoh', 'qss', 'mfs_no_exception', 'mfs_exception2']);
const VALID_PLAN_TIERS = Object.freeze(['bronze', 'silver', 'gold', 'platinum', 'catastrophic', 'off_exchange_or_non_qhp']);
const VALID_COVERAGE_TYPES = Object.freeze(['self_only', 'family']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);

const DEFAULT_STATE = Object.freeze({
  region: 'contiguous',
  familySize: 1,
  filingStatus: 'single',
  mfsException2Prior3Years: '0',
  planTier: 'silver',
  coverageType: 'self_only',
  claimableAsDependent: '0',
  hasOtherMec: '0',
  incomeBasedSepWithoutQle: '0',
  below100SafeHarbor: '0',
  householdMagiCents: 6260100,
  plannedMagiReductionCents: 0,
  coverageMonths: 12,
  monthlyEnrollmentPremiumCents: 90000,
  monthlySlcspPremiumCents: 95000,
  annualAptcPaidCents: 480000
});

const SCENARIO_PRESETS = Object.freeze({
  singleOverCliff2026: Object.freeze({ ...DEFAULT_STATE }),
  coupleCliffRescue2026: Object.freeze({
    ...DEFAULT_STATE,
    familySize: 2,
    filingStatus: 'mfj',
    coverageType: 'family',
    householdMagiCents: 8800000,
    plannedMagiReductionCents: 350000,
    monthlyEnrollmentPremiumCents: 180000,
    monthlySlcspPremiumCents: 200000,
    annualAptcPaidCents: 1200000
  }),
  familyUncappedRepay2026: Object.freeze({
    ...DEFAULT_STATE,
    familySize: 4,
    filingStatus: 'mfj',
    coverageType: 'family',
    householdMagiCents: 7250000,
    plannedMagiReductionCents: 0,
    monthlyEnrollmentPremiumCents: 160000,
    monthlySlcspPremiumCents: 185000,
    annualAptcPaidCents: 1800000
  }),
  alaskaCouple175Fpl2026: Object.freeze({
    ...DEFAULT_STATE,
    region: 'alaska',
    familySize: 2,
    filingStatus: 'mfj',
    coverageType: 'family',
    householdMagiCents: 4630000,
    plannedMagiReductionCents: 0,
    monthlyEnrollmentPremiumCents: 190000,
    monthlySlcspPremiumCents: 210000,
    annualAptcPaidCents: 2200000
  })
});

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze(Object.keys(DEFAULT_STATE));
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const MONEY_FIELDS = Object.freeze([
  { usdKey: 'householdMagiUsd', centsKey: 'householdMagiCents', max: 100000000 },
  { usdKey: 'plannedMagiReductionUsd', centsKey: 'plannedMagiReductionCents', max: 100000000 },
  { usdKey: 'monthlyEnrollmentPremiumUsd', centsKey: 'monthlyEnrollmentPremiumCents', max: 10000000 },
  { usdKey: 'monthlySlcspPremiumUsd', centsKey: 'monthlySlcspPremiumCents', max: 10000000 },
  { usdKey: 'annualAptcPaidUsd', centsKey: 'annualAptcPaidCents', max: 100000000 }
]);

const INT_FIELDS = Object.freeze([
  { key: 'familySize', min: 1, max: 20 },
  { key: 'coverageMonths', min: 1, max: 12 }
]);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  ...MONEY_FIELDS.map(f => f.usdKey),
  ...INT_FIELDS.map(f => f.key)
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_KEY_SET = new Set([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  ...MONEY_FIELDS.map(f => f.usdKey),
  'evaluationDate'
]);

function formatCentsForInput(cents) {
  const n = typeof cents === 'bigint' ? Number(cents) : Number(cents);
  if (!Number.isSafeInteger(n) || n < 0) return '0.00';
  const whole = Math.floor(n / 100);
  const frac = String(n % 100).padStart(2, '0');
  return `${whole}.${frac}`;
}

function fmtUsdCents(cents, lang = 'en') {
  const bi = typeof cents === 'bigint' ? cents : BigInt(Math.round(Number(cents || 0)));
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  const whole = (abs / 100n).toString();
  const frac = (abs % 100n).toString().padStart(2, '0');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = neg ? '−' : '';
  return lang === 'es' ? `${sign}US$${grouped}.${frac}` : `${sign}$${grouped}.${frac}`;
}

function fmtBpsPct(bps) {
  const n = Number(bps || 0);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `${(n / 100).toFixed(2)}%`;
}

function parseUsdCentsStrict(raw, maxCents = MAX_MAGI_CENTS) {
  if (typeof raw !== 'string') return { ok: false, cents: null, reason: 'not-string' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, cents: null, reason: 'empty' };
  // Reject negative, grouping commas, or >2 decimal places BEFORE rounding
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    return { ok: false, cents: null, reason: 'invalid-format' };
  }
  const parsed = CK.parseStrictInputNumber(trimmed, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: 0n,
    max: BigInt(maxCents)
  });
  if (parsed.status !== 'ok') return { ok: false, cents: null, reason: parsed.reason || 'out-of-range' };
  return { ok: true, cents: Number(parsed.value), reason: null };
}

function parseIntStrict(raw, min, max) {
  if (typeof raw !== 'string') return { ok: false, value: null, reason: 'not-string' };
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return { ok: false, value: null, reason: 'invalid-integer' };
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < min || num > max) {
    return { ok: false, value: null, reason: 'out-of-range' };
  }
  return { ok: true, value: num, reason: null };
}

function checkPlainObjectStrict(obj, allowedKeySet) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, reason: 'invalid-object' };
  }
  const proto = Object.getPrototypeOf(obj);
  if (proto !== null && Object.getPrototypeOf(proto) !== null) {
    return { ok: false, reason: 'invalid-prototype' };
  }
  if (Object.getOwnPropertySymbols(obj).length > 0) {
    return { ok: false, reason: 'symbol-key-disallowed' };
  }
  for (const key of Object.getOwnPropertyNames(obj)) {
    const desc = Object.getOwnPropertyDescriptor(obj, key);
    if (!desc || !desc.enumerable) return { ok: false, reason: 'non-enumerable-key' };
    if (allowedKeySet && !allowedKeySet.has(key)) return { ok: false, reason: `unknown-key:${key}` };
  }
  return { ok: true, reason: null };
}

function validateAndNormalizeInput(rawInput) {
  const chk = checkPlainObjectStrict(rawInput, COMPUTE_INPUT_KEY_SET);
  if (!chk.ok) return { ok: false, reason: chk.reason, errorField: null, state: null, kitInputs: null };

  // Reject conflicting Usd + Cents pairs
  for (const mf of MONEY_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(rawInput, mf.usdKey) && Object.prototype.hasOwnProperty.call(rawInput, mf.centsKey)) {
      return { ok: false, reason: `conflicting-keys:${mf.usdKey}`, errorField: mf.usdKey, state: null, kitInputs: null };
    }
  }

  const next = { ...DEFAULT_STATE };

  // Enums
  const enumChecks = [
    ['region', VALID_REGIONS],
    ['filingStatus', VALID_FILING_STATUS],
    ['mfsException2Prior3Years', VALID_BOOL_FLAGS],
    ['planTier', VALID_PLAN_TIERS],
    ['coverageType', VALID_COVERAGE_TYPES],
    ['claimableAsDependent', VALID_BOOL_FLAGS],
    ['hasOtherMec', VALID_BOOL_FLAGS],
    ['incomeBasedSepWithoutQle', VALID_BOOL_FLAGS],
    ['below100SafeHarbor', VALID_BOOL_FLAGS]
  ];
  for (const [k, validList] of enumChecks) {
    if (Object.prototype.hasOwnProperty.call(rawInput, k)) {
      const v = String(rawInput[k]);
      if (!validList.includes(v)) {
        return { ok: false, reason: `invalid-enum:${k}`, errorField: k, state: null, kitInputs: null };
      }
      next[k] = v;
    }
  }

  // Integers
  for (const inf of INT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(rawInput, inf.key)) {
      const raw = rawInput[inf.key];
      if (typeof raw === 'number') {
        if (!Number.isSafeInteger(raw) || raw < inf.min || raw > inf.max) {
          return { ok: false, reason: `invalid-int:${inf.key}`, errorField: inf.key, state: null, kitInputs: null };
        }
        next[inf.key] = raw;
      } else if (typeof raw === 'string') {
        const p = parseIntStrict(raw, inf.min, inf.max);
        if (!p.ok) return { ok: false, reason: `invalid-int:${inf.key}`, errorField: inf.key, state: null, kitInputs: null };
        next[inf.key] = p.value;
      } else {
        return { ok: false, reason: `invalid-int:${inf.key}`, errorField: inf.key, state: null, kitInputs: null };
      }
    }
  }

  // Money fields
  for (const mf of MONEY_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(rawInput, mf.usdKey)) {
      const p = parseUsdCentsStrict(String(rawInput[mf.usdKey]), mf.max);
      if (!p.ok) return { ok: false, reason: `invalid-money:${mf.usdKey}`, errorField: mf.usdKey, state: null, kitInputs: null };
      next[mf.centsKey] = p.cents;
    } else if (Object.prototype.hasOwnProperty.call(rawInput, mf.centsKey)) {
      const c = rawInput[mf.centsKey];
      if (typeof c === 'bigint') {
        if (c < 0n || c > BigInt(mf.max)) return { ok: false, reason: `invalid-money:${mf.centsKey}`, errorField: mf.usdKey, state: null, kitInputs: null };
        next[mf.centsKey] = Number(c);
      } else if (typeof c === 'number' && Number.isSafeInteger(c) && c >= 0 && c <= mf.max) {
        next[mf.centsKey] = c;
      } else {
        return { ok: false, reason: `invalid-money:${mf.centsKey}`, errorField: mf.usdKey, state: null, kitInputs: null };
      }
    }
  }

  // Dual-layer cross-field contradiction guards (exact match with descriptor.json)
  if (next.below100SafeHarbor === '1' && next.annualAptcPaidCents === 0) {
    return { ok: false, reason: 'safe-harbor-requires-aptc', errorField: 'annualAptcPaidUsd', state: null, kitInputs: null };
  }
  if (next.mfsException2Prior3Years === '1' && next.filingStatus !== 'mfs_exception2') {
    return { ok: false, reason: 'mfs-prior3-requires-exception2', errorField: 'mfsException2Prior3Years', state: null, kitInputs: null };
  }
  if (next.plannedMagiReductionCents > next.householdMagiCents) {
    return { ok: false, reason: 'reduction-exceeds-magi', errorField: 'plannedMagiReductionUsd', state: null, kitInputs: null };
  }

  const kitInputs = {
    region: next.region,
    familySize: String(next.familySize),
    filingStatus: next.filingStatus,
    mfsException2Prior3Years: next.mfsException2Prior3Years,
    planTier: next.planTier,
    coverageType: next.coverageType,
    claimableAsDependent: next.claimableAsDependent,
    hasOtherMec: next.hasOtherMec,
    incomeBasedSepWithoutQle: next.incomeBasedSepWithoutQle,
    below100SafeHarbor: next.below100SafeHarbor,
    householdMagiUsd: formatCentsForInput(next.householdMagiCents),
    plannedMagiReductionUsd: formatCentsForInput(next.plannedMagiReductionCents),
    coverageMonths: String(next.coverageMonths),
    monthlyEnrollmentPremiumUsd: formatCentsForInput(next.monthlyEnrollmentPremiumCents),
    monthlySlcspPremiumUsd: formatCentsForInput(next.monthlySlcspPremiumCents),
    annualAptcPaidUsd: formatCentsForInput(next.annualAptcPaidCents)
  };

  return { ok: true, reason: null, errorField: null, state: next, kitInputs };
}

function deriveIneligibilityReason(st, fplPctLine5) {
  if (st.claimableAsDependent === '1') return 'claimable_as_dependent';
  if (st.planTier === 'catastrophic') return 'catastrophic_not_ptc_eligible';
  if (st.planTier === 'off_exchange_or_non_qhp') return 'non_qhp_plan';
  if (st.hasOtherMec === '1') return 'other_mec_ineligible';
  if (st.incomeBasedSepWithoutQle === '1') return 'income_based_sep_ineligible';
  if (st.filingStatus === 'mfs_no_exception') return 'mfs_no_exception';
  if (st.filingStatus === 'mfs_exception2' && st.mfsException2Prior3Years === '1') return 'mfs_exception2_3yr_limit';
  if (fplPctLine5 === 401) return 'over_400_fpl_cliff';
  if (fplPctLine5 < 100 && !(st.below100SafeHarbor === '1' && st.annualAptcPaidCents > 0)) return 'below_100_fpl';
  return null;
}

function computeUsAcaCliff(rawInput = {}, opts = {}) {
  const norm = validateAndNormalizeInput(rawInput);
  if (!norm.ok) {
    return { ok: false, actionsAllowed: false, reason: norm.reason, errorField: norm.errorField };
  }

  const evaluationDate = opts.evaluationDate ?? rawInput.evaluationDate ?? getNewYorkTodayIso(new Date());
  const evalRes = kitEngine.evaluate(norm.kitInputs, { evaluationDate });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      ok: false,
      actionsAllowed: false,
      reason: evalRes.reason || evalRes.status || 'evaluation-failed',
      errorField: evalRes.errorField || null
    };
  }

  const o = evalRes.snapshot.outputs;
  const toNum = v => Number(v);
  const fplPctLine5 = toNum(o.fplPctLine5);
  const isEligible = Boolean(o.isEligible);

  return {
    ok: true,
    actionsAllowed: true,
    reason: null,
    ruleSetId: evalRes.snapshot.ruleSetId,
    evaluationDate,
    state: norm.state,
    fplCents: toNum(o.fplCents),
    cliffThreshold400Cents: toNum(o.cliffThreshold400Cents),
    effectiveMagiCents: toNum(o.effectiveMagiCents),
    fplPctLine5,
    overCliffAmountCents: toNum(o.overCliffAmountCents),
    headroomToCliffCents: toNum(o.headroomToCliffCents),
    isEligible,
    ineligibilityReason: isEligible ? null : deriveIneligibilityReason(norm.state, fplPctLine5),
    hsaPlanCompatible: Boolean(o.hsaPlanCompatible),
    applicableFigureBps: toNum(o.applicableFigureBps),
    annualContributionCents: toNum(o.annualContributionCents),
    monthlyContributionCents: toNum(o.monthlyContributionCents),
    annualEnrollmentCents: toNum(o.annualEnrollmentCents),
    annualSlcspCents: toNum(o.annualSlcspCents),
    allowedPtcCents: toNum(o.allowedPtcCents),
    additionalRefundablePtcCents: toNum(o.additionalRefundablePtcCents),
    excessAptcRepaymentCents: toNum(o.excessAptcRepaymentCents),
    netAnnualPremiumOutOfPocketCents: toNum(o.netAnnualPremiumOutOfPocketCents),
    at400FplAllowedPtcCents: toNum(o.at400FplAllowedPtcCents),
    cliffLossAmountCents: toNum(o.cliffLossAmountCents),
    moopCeilingCents: toNum(o.moopCeilingCents)
  };
}

function evaluateRuntimeWithDrafts(state, drafts = {}, opts = {}) {
  const stChk = checkPlainObjectStrict(state, RUNTIME_STATE_KEY_SET);
  if (!stChk.ok) return { ok: false, actionsAllowed: false, reason: stChk.reason, errorField: null };
  const drChk = checkPlainObjectStrict(drafts, RUNTIME_DRAFT_KEY_SET);
  if (!drChk.ok) return { ok: false, actionsAllowed: false, reason: drChk.reason, errorField: null };

  const merged = { ...state };
  for (const [k, v] of Object.entries(drafts)) {
    const mf = MONEY_FIELDS.find(f => f.usdKey === k);
    if (mf) {
      delete merged[mf.centsKey];
      merged[k] = v;
    } else {
      merged[k] = v;
    }
  }
  return computeUsAcaCliff(merged, opts);
}

// Scenario hash encoding: omits hidden/inapplicable fields (Guardrail #7)
const HASH_ALLOWED_KEYS = new Set([
  'r', 'fs', 'st', 'mp3', 'pt', 'ct', 'dep', 'mec', 'sep', 'sh', 'mg', 'rd', 'mo', 'en', 'sl', 'ap'
]);

function encodeScenarioHash(state) {
  const p = new URLSearchParams();
  p.set('r', state.region);
  p.set('fs', String(state.familySize));
  p.set('st', state.filingStatus);
  if (state.filingStatus === 'mfs_exception2' && state.mfsException2Prior3Years === '1') {
    p.set('mp3', '1');
  }
  p.set('pt', state.planTier);
  p.set('ct', state.coverageType);
  if (state.claimableAsDependent === '1') p.set('dep', '1');
  if (state.hasOtherMec === '1') p.set('mec', '1');
  if (state.incomeBasedSepWithoutQle === '1') p.set('sep', '1');
  if (state.below100SafeHarbor === '1' && state.annualAptcPaidCents > 0) p.set('sh', '1');
  p.set('mg', formatCentsForInput(state.householdMagiCents));
  if (state.plannedMagiReductionCents > 0) p.set('rd', formatCentsForInput(state.plannedMagiReductionCents));
  p.set('mo', String(state.coverageMonths));
  p.set('en', formatCentsForInput(state.monthlyEnrollmentPremiumCents));
  p.set('sl', formatCentsForInput(state.monthlySlcspPremiumCents));
  p.set('ap', formatCentsForInput(state.annualAptcPaidCents));
  return '#' + p.toString();
}

function parseScenarioHashStatus(hash) {
  if (!hash || hash === '#') return { status: 'empty', state: null, reason: null };
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw.trim()) return { status: 'empty', state: null, reason: null };

  const params = new URLSearchParams(raw);
  const seen = new Set();
  for (const [k] of params.entries()) {
    if (!HASH_ALLOWED_KEYS.has(k) || seen.has(k)) {
      return { status: 'invalid', state: null, reason: `invalid-hash-key:${k}` };
    }
    seen.add(k);
  }
  if (seen.size === 0) return { status: 'invalid', state: null, reason: 'empty-hash-params' };

  const candidate = {
    region: params.get('r') ?? DEFAULT_STATE.region,
    familySize: params.get('fs') ?? String(DEFAULT_STATE.familySize),
    filingStatus: params.get('st') ?? DEFAULT_STATE.filingStatus,
    mfsException2Prior3Years: params.get('mp3') ?? '0',
    planTier: params.get('pt') ?? DEFAULT_STATE.planTier,
    coverageType: params.get('ct') ?? DEFAULT_STATE.coverageType,
    claimableAsDependent: params.get('dep') ?? '0',
    hasOtherMec: params.get('mec') ?? '0',
    incomeBasedSepWithoutQle: params.get('sep') ?? '0',
    below100SafeHarbor: params.get('sh') ?? '0',
    householdMagiUsd: params.get('mg') ?? formatCentsForInput(DEFAULT_STATE.householdMagiCents),
    plannedMagiReductionUsd: params.get('rd') ?? '0.00',
    coverageMonths: params.get('mo') ?? String(DEFAULT_STATE.coverageMonths),
    monthlyEnrollmentPremiumUsd: params.get('en') ?? formatCentsForInput(DEFAULT_STATE.monthlyEnrollmentPremiumCents),
    monthlySlcspPremiumUsd: params.get('sl') ?? formatCentsForInput(DEFAULT_STATE.monthlySlcspPremiumCents),
    annualAptcPaidUsd: params.get('ap') ?? formatCentsForInput(DEFAULT_STATE.annualAptcPaidCents)
  };

  const res = computeUsAcaCliff(candidate, { evaluationDate: '2026-06-15' });
  if (!res.ok) return { status: 'invalid', state: null, reason: res.reason };
  return { status: 'valid', state: res.state, reason: null };
}

function parseScenarioHash(hash) {
  const r = parseScenarioHashStatus(hash);
  return r.status === 'valid' ? r.state : null;
}

const api = Object.freeze({
  LAW_META,
  getNewYorkTodayIso,
  isLawReviewDue,
  MAX_MAGI_CENTS,
  MOOP_SELF_2026_CENTS,
  MOOP_FAMILY_2026_CENTS,
  IRA_UNDER50_2026_CENTS,
  IRA_50PLUS_2026_CENTS,
  HSA_SELF_2026_CENTS,
  HSA_FAMILY_2026_CENTS,
  HSA_CATCHUP55_2026_CENTS,
  VALID_REGIONS,
  VALID_FILING_STATUS,
  VALID_PLAN_TIERS,
  VALID_COVERAGE_TYPES,
  VALID_BOOL_FLAGS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  formatCentsForInput,
  fmtUsdCents,
  fmtBpsPct,
  parseUsdCentsStrict,
  parseIntStrict,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeUsAcaCliff,
  evaluateRuntimeWithDrafts
});

if (isNodeCjs) module.exports = api;
return api;
})();
