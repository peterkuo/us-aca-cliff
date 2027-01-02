'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof UsAcaCliffCalc !== 'undefined' ? UsAcaCliffCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);

if (!calcMod || !CK) {
  throw new Error('UsAcaCliffCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
  LAW_META,
  getNewYorkTodayIso,
  isLawReviewDue,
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
  parseScenarioHashStatus,
  computeUsAcaCliff,
  evaluateRuntimeWithDrafts
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'us-aca-cliff.storageOptIn';
  const OPTIN_GEN_KEY = 'us-aca-cliff.storageOptInGen';
  const STORAGE_V2_KEY = 'us-aca-cliff.state.v2';
  const STORAGE_V1_KEY = 'us-aca-cliff.state.v1';
  const STORAGE_MIRROR_KEY = 'us-aca-cliff.state.v2.mirror';
  const LANG_KEY = 'us-aca-cliff.language';

  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barPtcVal', 'barAptcVal', 'barRepayVal', 'barOopVal',
    'cliffOut', 'cliffSub',
    'repayOut', 'repaySub',
    'refundOut', 'refundSub',
    'oopOut', 'oopSub',
    'rowFplOut', 'rowFigOut', 'rowCliffValOut', 'rowHsaIraOut', 'rowPlanHsaOut',
    'traceRuleVal'
  ]);

  // Guardrail #3: Strict V2 schema using ONLY supported 'enum' and 'int' (with v2String: true on cent fields)
  const stateSchema = CK.createStrictStateSchema({
    region: { type: 'enum', options: [...VALID_REGIONS], default: DEFAULT_STATE.region },
    familySize: { type: 'int', min: 1, max: 20, default: DEFAULT_STATE.familySize },
    filingStatus: { type: 'enum', options: [...VALID_FILING_STATUS], default: DEFAULT_STATE.filingStatus },
    mfsException2Prior3Years: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.mfsException2Prior3Years },
    planTier: { type: 'enum', options: [...VALID_PLAN_TIERS], default: DEFAULT_STATE.planTier },
    coverageType: { type: 'enum', options: [...VALID_COVERAGE_TYPES], default: DEFAULT_STATE.coverageType },
    claimableAsDependent: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.claimableAsDependent },
    hasOtherMec: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.hasOtherMec },
    incomeBasedSepWithoutQle: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.incomeBasedSepWithoutQle },
    below100SafeHarbor: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.below100SafeHarbor },
    householdMagiCents: { type: 'int', min: 0, max: 100000000, default: DEFAULT_STATE.householdMagiCents, v2String: true },
    plannedMagiReductionCents: { type: 'int', min: 0, max: 100000000, default: DEFAULT_STATE.plannedMagiReductionCents, v2String: true },
    coverageMonths: { type: 'int', min: 1, max: 12, default: DEFAULT_STATE.coverageMonths },
    monthlyEnrollmentPremiumCents: { type: 'int', min: 0, max: 10000000, default: DEFAULT_STATE.monthlyEnrollmentPremiumCents, v2String: true },
    monthlySlcspPremiumCents: { type: 'int', min: 0, max: 10000000, default: DEFAULT_STATE.monthlySlcspPremiumCents, v2String: true },
    annualAptcPaidCents: { type: 'int', min: 0, max: 100000000, default: DEFAULT_STATE.annualAptcPaidCents, v2String: true }
  });

  let currentLang = typeof detectLanguage === 'function'
    ? detectLanguage(typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : ['en'])
    : 'en';
  let storageOptIn = false;
  let optInGen = null;
  let lastKnownV2Raw = null;
  let storageCorruptError = false;
  let corruptSeenGen = null;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let lastEvalDate = getNewYorkTodayIso(new Date());
  let dateRolloverTimer = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  function t(key) {
    const dict = (typeof messages !== 'undefined' && (messages[currentLang] || messages.en)) || {};
    return dict[key] ?? key;
  }

  // Guardrail #10: Localize BOTH data-text and data-aria-label attributes
  function applyLocaleTexts() {
    document.documentElement.lang = currentLang;
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.getAttribute('data-text');
      if (k) node.textContent = t(k);
    }
    for (const node of document.querySelectorAll('[data-aria-label]')) {
      const k = node.getAttribute('data-aria-label');
      if (k) node.setAttribute('aria-label', t(k));
    }
    if (storageBannerMode !== 'none') updateStorageBanner(storageBannerMode);
  }

  // Guardrail #4: safeGetStorageItem(key) returning { ok, value }
  function safeGetStorageItem(key) {
    try {
      return { ok: true, value: localStorage.getItem(key) };
    } catch {
      return { ok: false, value: null };
    }
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return '00000000-0000-4000-8000-000000000000';
  }

  function updateStorageBanner(mode) {
    storageBannerMode = mode;
    const banner = el('storageBanner');
    const txt = el('storageBannerText');
    const btn = el('recoverStorageBtn');
    if (!banner) return;
    if (mode === 'none') {
      banner.hidden = true;
      return;
    }
    if (mode === 'corrupt') {
      if (txt) txt.textContent = t('storageRecoveryMsg');
      if (btn) btn.textContent = t('storageRecoverBtn');
      banner.hidden = false;
    } else if (mode === 'conflict') {
      if (txt) txt.textContent = t('storageConflictMsg');
      if (btn) btn.textContent = t('storageDismissBtn');
      banner.hidden = false;
    }
  }

  // Guardrail #5: Fail-fast clearAllAppStorage() — delete data keys FIRST;
  // if ANY data key fails removeItem(), return false IMMEDIATELY without deleting OPTIN_KEY or OPTIN_GEN_KEY!
  function clearAllAppStorage() {
    for (const k of [STORAGE_V2_KEY, STORAGE_V1_KEY, STORAGE_MIRROR_KEY, LANG_KEY]) {
      try {
        localStorage.removeItem(k);
      } catch {
        return false;
      }
    }
    for (const k of [OPTIN_KEY, OPTIN_GEN_KEY]) {
      try {
        localStorage.removeItem(k);
      } catch {
        return false;
      }
    }
    return true;
  }

  function createGatedAdapter(ctrlGen) {
    return {
      writeV2(v2Obj) {
        if (!ctrlGen) return { ok: false, reason: 'no-gen', raw: null };
        const liveOptRes = safeGetStorageItem(OPTIN_KEY);
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        if (!liveOptRes.ok || !liveGenRes.ok) {
          return { ok: false, reason: 'storage-read-error', raw: null };
        }
        if (liveOptRes.value !== '1' || liveGenRes.value !== ctrlGen) {
          return { ok: false, reason: 'stale-gen', raw: null };
        }
        const liveV2Res = safeGetStorageItem(STORAGE_V2_KEY);
        if (!liveV2Res.ok) {
          return { ok: false, reason: 'storage-read-error', raw: null };
        }
        if (lastKnownV2Raw !== null && liveV2Res.value !== lastKnownV2Raw) {
          return { ok: false, reason: 'stale-gen', raw: null };
        }
        const raw = JSON.stringify(v2Obj);
        try {
          localStorage.setItem(STORAGE_V2_KEY, raw);
          return { ok: true, reason: null, raw };
        } catch (err) {
          return { ok: false, reason: 'quota-error', err, raw: null };
        }
      }
    };
  }

  let historyStack = null;

  function syncUndoButtons() {
    if (!historyStack) return;
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState = state) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    if (historyStack) historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function handleCrossTabRevoke() {
    storageOptIn = false;
    optInGen = null;
    lastKnownV2Raw = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    updateStorageBanner('conflict');
  }

  // Guardrail #6: Keep optInGen intact on write failure so owned retry & Clear Saved preserve ownership
  function saveStateIfOptIn() {
    if (!storageOptIn || !optInGen || !lastValidResult || !lastValidResult.ok || activeHashError || storageCorruptError || Object.keys(drafts).length > 0) return true;
    const adapter = createGatedAdapter(optInGen);
    const res = adapter.writeV2(stateSchema.runtimeToV2(state));
    if (!res.ok && res.reason === 'stale-gen') {
      handleCrossTabRevoke();
      return false;
    }
    if (!res.ok) {
      storageOptIn = false;
      if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
      showToast(t('toastSaveFailed'));
      return false;
    }
    lastKnownV2Raw = res.raw;
    return true;
  }

  function loadInitialStorageAndHash() {
    const initHash = parseScenarioHashStatus(location.hash);

    // Guardrail #7: Invalid scenario hash loads DEFAULT_STATE (never shows existing private saved data)
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
      state = { ...DEFAULT_STATE };
      return;
    }

    const optRes = safeGetStorageItem(OPTIN_KEY);
    if (!optRes.ok) {
      storageCorruptError = true;
      corruptSeenGen = null;
      updateStorageBanner('corrupt');
    } else if (optRes.value === '1') {
      const genRes = safeGetStorageItem(OPTIN_GEN_KEY);
      const bootGen = genRes.ok ? genRes.value : null;
      storageOptIn = true;
      optInGen = bootGen || newGenToken();

      const langRes = safeGetStorageItem(LANG_KEY);
      if (langRes.ok && (langRes.value === 'en' || langRes.value === 'es')) {
        currentLang = langRes.value;
      }

      const rawRes = safeGetStorageItem(STORAGE_V2_KEY);
      if (!rawRes.ok) {
        storageCorruptError = true;
        corruptSeenGen = bootGen;
        updateStorageBanner('corrupt');
      } else if (rawRes.value !== null) {
        try {
          const parsed = JSON.parse(rawRes.value);
          if (stateSchema.isValidV2(parsed)) {
            const candidate = { ...stateSchema.v2ToRuntime(parsed) };
            if (computeUsAcaCliff(candidate, { evaluationDate: '2026-06-15' }).ok) {
              state = candidate;
              lastKnownV2Raw = rawRes.value;
            } else {
              storageCorruptError = true;
              corruptSeenGen = bootGen;
              updateStorageBanner('corrupt');
            }
          } else {
            storageCorruptError = true;
            corruptSeenGen = bootGen;
            updateStorageBanner('corrupt');
          }
        } catch {
          storageCorruptError = true;
          corruptSeenGen = bootGen;
          updateStorageBanner('corrupt');
        }
      }
    }

    if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();

  historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 3000);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['singleOverCliff2026', 'presetCliffBtn'],
    ['coupleCliffRescue2026', 'presetRescueBtn'],
    ['familyUncappedRepay2026', 'presetRepayBtn'],
    ['alaskaCouple175Fpl2026', 'presetAlaskaBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => {
      const node = el(id);
      if (!node) return;
      node.value = String(v);
      node.classList.remove('is-invalid');
      if (typeof node.removeAttribute === 'function') node.removeAttribute('aria-invalid');
    };
    setSel('regionIn', state.region);
    setSel('filingStatusIn', state.filingStatus);
    setSel('mfsException2Prior3YearsIn', state.mfsException2Prior3Years);
    setSel('planTierIn', state.planTier);
    setSel('coverageTypeIn', state.coverageType);
    setSel('claimableAsDependentIn', state.claimableAsDependent);
    setSel('hasOtherMecIn', state.hasOtherMec);
    setSel('incomeBasedSepWithoutQleIn', state.incomeBasedSepWithoutQle);
    setSel('below100SafeHarborIn', state.below100SafeHarbor);

    const syncMoney = (domId, draftKey, valCents) => {
      const inp = el(domId);
      if (!inp) return;
      const hasDraftErr = Object.prototype.hasOwnProperty.call(drafts, draftKey);
      if (editingDomId !== domId && !hasDraftErr) {
        inp.value = formatCentsForInput(valCents);
      }
      inp.classList.toggle('is-invalid', hasDraftErr);
      if (hasDraftErr) inp.setAttribute('aria-invalid', 'true');
      else if (typeof inp.removeAttribute === 'function') inp.removeAttribute('aria-invalid');
    };
    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      const hasDraftErr = Object.prototype.hasOwnProperty.call(drafts, draftKey);
      if (editingDomId !== domId && !hasDraftErr) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', hasDraftErr);
      if (hasDraftErr) inp.setAttribute('aria-invalid', 'true');
      else if (typeof inp.removeAttribute === 'function') inp.removeAttribute('aria-invalid');
    };

    syncInt('familySizeIn', 'familySize', state.familySize);
    syncMoney('householdMagiIn', 'householdMagiUsd', state.householdMagiCents);
    syncMoney('plannedMagiReductionIn', 'plannedMagiReductionUsd', state.plannedMagiReductionCents);
    syncInt('coverageMonthsIn', 'coverageMonths', state.coverageMonths);
    syncMoney('monthlyEnrollmentPremiumIn', 'monthlyEnrollmentPremiumUsd', state.monthlyEnrollmentPremiumCents);
    syncMoney('monthlySlcspPremiumIn', 'monthlySlcspPremiumUsd', state.monthlySlcspPremiumCents);
    syncMoney('annualAptcPaidIn', 'annualAptcPaidUsd', state.annualAptcPaidCents);

    if (el('mfsPrior3Field')) {
      el('mfsPrior3Field').hidden = state.filingStatus !== 'mfs_exception2';
    }

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  const ERROR_FIELD_DOM_MAP = Object.freeze({
    region: 'regionIn',
    familySize: 'familySizeIn',
    filingStatus: 'filingStatusIn',
    mfsException2Prior3Years: 'mfsException2Prior3YearsIn',
    planTier: 'planTierIn',
    coverageType: 'coverageTypeIn',
    claimableAsDependent: 'claimableAsDependentIn',
    hasOtherMec: 'hasOtherMecIn',
    incomeBasedSepWithoutQle: 'incomeBasedSepWithoutQleIn',
    below100SafeHarbor: 'below100SafeHarborIn',
    householdMagiUsd: 'householdMagiIn',
    plannedMagiReductionUsd: 'plannedMagiReductionIn',
    coverageMonths: 'coverageMonthsIn',
    monthlyEnrollmentPremiumUsd: 'monthlyEnrollmentPremiumIn',
    monthlySlcspPremiumUsd: 'monthlySlcspPremiumIn',
    annualAptcPaidUsd: 'annualAptcPaidIn'
  });

  function setRetracted(message, errorField = null) {
    lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t('statusInvalid');
      pill.dataset.status = 'error';
    }
    for (const id of ['barPtcFill', 'barAptcFill', 'barRepayFill', 'barOopFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    for (const id of ['validationMsg', 'inputValidationMsg']) {
      const msgEl = el(id);
      if (msgEl) {
        msgEl.textContent = message;
        msgEl.hidden = false;
      }
    }
    if (errorField && ERROR_FIELD_DOM_MAP[errorField]) {
      const ctrl = el(ERROR_FIELD_DOM_MAP[errorField]);
      if (ctrl) {
        ctrl.classList.add('is-invalid');
        ctrl.setAttribute('aria-invalid', 'true');
      }
    }
    if (el('policyNotice')) el('policyNotice').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = true;
    }
  }

  function reasonLabelFor(reason) {
    switch (reason) {
      case 'claimable_as_dependent': return t('reasonDependent');
      case 'catastrophic_not_ptc_eligible': return t('reasonCatastrophic');
      case 'non_qhp_plan': return t('reasonNonQhp');
      case 'other_mec_ineligible': return t('reasonOtherMec');
      case 'income_based_sep_ineligible': return t('reasonBadSep');
      case 'mfs_no_exception': return t('reasonMfsNoEx');
      case 'mfs_exception2_3yr_limit': return t('reasonMfs3Yr');
      case 'over_400_fpl_cliff': return t('reasonOverCliff');
      case 'below_100_fpl': return t('reasonBelow100');
      default: return t('statusIneligible');
    }
  }

  // Guardrail #9: Map date-outside-all-rulesets -> errOutOfWindow
  function errorMessageForReason(reason) {
    switch (reason) {
      case 'safe-harbor-requires-aptc': return t('errSafeHarborAptc');
      case 'mfs-prior3-requires-exception2': return t('errMfsPrior3');
      case 'reduction-exceeds-magi': return t('errRedExceedsMagi');
      case 'out-of-effective-window':
      case 'no-matching-rule-set':
      case 'date-outside-all-rulesets': return t('errOutOfWindow');
      default: return t('errInvalidInput');
    }
  }

  function render() {
    syncControlsFromState();

    try {
      if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue(new Date());
    } catch { /* ignore */ }

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return false;
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return false;
    }

    // Guardrail #9: Live America/New_York evaluationDate on every render
    const liveDate = getNewYorkTodayIso(new Date());
    lastEvalDate = liveDate;
    const res = evaluateRuntimeWithDrafts(state, drafts, { evaluationDate: liveDate });
    if (!res.ok || !res.actionsAllowed) {
      setRetracted(errorMessageForReason(res.reason), res.errorField);
      return false;
    }

    lastValidResult = res;
    if (el('validationMsg')) el('validationMsg').hidden = true;
    if (el('inputValidationMsg')) el('inputValidationMsg').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    const f = c => fmtUsdCents(c, currentLang);
    const isEs = currentLang === 'es';

    if (el('heroTotalOut')) el('heroTotalOut').textContent = f(res.allowedPtcCents);
    if (el('heroSubOut')) {
      if (res.ineligibilityReason === 'over_400_fpl_cliff') {
        el('heroSubOut').textContent = isEs
          ? `Línea 5: 401% FPL · ${f(res.overCliffAmountCents)} sobre límite 400%`
          : `Line 5: 401% FPL · ${f(res.overCliffAmountCents)} over 400% cliff`;
      } else if (!res.isEligible) {
        const localizedReason = reasonLabelFor(res.ineligibilityReason);
        el('heroSubOut').textContent = isEs
          ? `Línea 5: ${res.fplPctLine5}% FPL · ${localizedReason}`
          : `Line 5: ${res.fplPctLine5}% FPL · ${localizedReason}`;
      } else {
        el('heroSubOut').textContent = isEs
          ? `Línea 5: ${res.fplPctLine5}% FPL · Porcentaje ${fmtBpsPct(res.applicableFigureBps)} · Aporte ${f(res.annualContributionCents)}/año`
          : `Line 5: ${res.fplPctLine5}% FPL · Applicable ${fmtBpsPct(res.applicableFigureBps)} · Contrib ${f(res.annualContributionCents)}/yr`;
      }
    }

    const pill = el('statusPill');
    if (pill) {
      if (res.isEligible) {
        pill.textContent = t('statusEligible');
        pill.dataset.status = 'ok';
      } else if (res.ineligibilityReason === 'over_400_fpl_cliff') {
        pill.textContent = t('statusCliff');
        pill.dataset.status = 'error';
      } else {
        pill.textContent = t('statusIneligible');
        pill.dataset.status = 'warn';
      }
    }

    const maxBar = Math.max(
      res.allowedPtcCents,
      state.annualAptcPaidCents,
      res.excessAptcRepaymentCents,
      res.netAnnualPremiumOutOfPocketCents,
      1
    );
    const pct = v => `${Math.min(100, Math.round((v / maxBar) * 100))}%`;
    if (el('barPtcFill')) el('barPtcFill').style.width = pct(res.allowedPtcCents);
    if (el('barAptcFill')) el('barAptcFill').style.width = pct(state.annualAptcPaidCents);
    if (el('barRepayFill')) el('barRepayFill').style.width = pct(res.excessAptcRepaymentCents);
    if (el('barOopFill')) el('barOopFill').style.width = pct(res.netAnnualPremiumOutOfPocketCents);

    if (el('barPtcVal')) el('barPtcVal').textContent = f(res.allowedPtcCents);
    if (el('barAptcVal')) el('barAptcVal').textContent = f(state.annualAptcPaidCents);
    if (el('barRepayVal')) el('barRepayVal').textContent = f(res.excessAptcRepaymentCents);
    if (el('barOopVal')) el('barOopVal').textContent = f(res.netAnnualPremiumOutOfPocketCents);

    if (el('cliffOut')) el('cliffOut').textContent = f(res.cliffThreshold400Cents);
    if (el('cliffSub')) {
      if (res.overCliffAmountCents > 0) {
        if (res.cliffLossAmountCents > 0) {
          el('cliffSub').textContent = isEs
            ? `Exceso: ${f(res.overCliffAmountCents)} (deduzca para rescatar)`
            : `Over by ${f(res.overCliffAmountCents)} (reduce MAGI to rescue)`;
        } else {
          el('cliffSub').textContent = isEs
            ? `Exceso: ${f(res.overCliffAmountCents)} (${reasonLabelFor(res.ineligibilityReason)})`
            : `Over by ${f(res.overCliffAmountCents)} (${reasonLabelFor(res.ineligibilityReason)})`;
        }
      } else {
        el('cliffSub').textContent = isEs
          ? `Margen: ${f(res.headroomToCliffCents)} bajo 400%`
          : `Headroom: ${f(res.headroomToCliffCents)} below 400%`;
      }
    }

    if (el('repayOut')) el('repayOut').textContent = f(res.excessAptcRepaymentCents);
    if (el('repaySub')) {
      el('repaySub').textContent = res.excessAptcRepaymentCents > 0
        ? (isEs ? '100% sin tope (Anexo 2 L1a)' : '100% uncapped (Sched. 2 L1a)')
        : (isEs ? 'Sin devolución pendiente' : 'No repayment owed');
    }

    if (el('refundOut')) el('refundOut').textContent = f(res.additionalRefundablePtcCents);
    if (el('refundSub')) {
      el('refundSub').textContent = isEs ? 'Crédito reembolsable (Anexo 3 L9)' : 'Refundable credit (Sched. 3 L9)';
    }

    if (el('oopOut')) el('oopOut').textContent = f(res.netAnnualPremiumOutOfPocketCents);
    if (el('oopSub')) {
      el('oopSub').textContent = isEs
        ? `MOOP 2026 (EHB red): ${f(res.moopCeilingCents)}`
        : `2026 MOOP (in-net EHB): ${f(res.moopCeilingCents)}`;
    }

    if (el('rowFplOut')) el('rowFplOut').textContent = `${f(res.fplCents)} · ${res.fplPctLine5}%`;
    if (el('rowFigOut')) {
      el('rowFigOut').textContent = res.isEligible
        ? `${fmtBpsPct(res.applicableFigureBps)} · ${f(res.annualContributionCents)} / ${f(res.monthlyContributionCents)}`
        : '—';
    }
    if (el('rowCliffValOut')) {
      if (res.cliffLossAmountCents > 0) {
        el('rowCliffValOut').textContent = isEs
          ? `${f(res.cliffLossAmountCents)} perdidos`
          : `${f(res.cliffLossAmountCents)} lost at cliff`;
      } else if (!res.isEligible && res.ineligibilityReason && res.ineligibilityReason !== 'over_400_fpl_cliff') {
        el('rowCliffValOut').textContent = `${f(0)} · ${reasonLabelFor(res.ineligibilityReason)}`;
      } else {
        el('rowCliffValOut').textContent = isEs
          ? `${f(res.at400FplAllowedPtcCents)} al 400% · Margen ${f(res.headroomToCliffCents)}`
          : `${f(res.at400FplAllowedPtcCents)} at 400% · ${f(res.headroomToCliffCents)} room`;
      }
    }
    if (el('rowHsaIraOut')) {
      el('rowHsaIraOut').textContent = `IRA $7,500/$8,600 · HSA $4,400/$8,750 · MOOP ${f(res.moopCeilingCents)}`;
    }
    if (el('rowPlanHsaOut')) {
      if (state.planTier === 'catastrophic') {
        el('rowPlanHsaOut').textContent = isEs ? 'Catastrófico: HSA Sí · PTC No' : 'Catastrophic: HSA Yes · PTC No';
      } else if (state.planTier === 'bronze') {
        el('rowPlanHsaOut').textContent = isEs ? 'Bronce: HSA Sí (2026) · QHP PTC' : 'Bronze: HSA Yes (2026) · PTC QHP';
      } else if (state.planTier === 'off_exchange_or_non_qhp') {
        el('rowPlanHsaOut').textContent = isEs ? 'Fuera del Mercado: PTC No' : 'Off-Exchange / SHOP: PTC No';
      } else {
        el('rowPlanHsaOut').textContent = isEs ? 'QHP PTC · HSA según HDHP' : 'PTC QHP · HSA if HDHP';
      }
    }
    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.ruleSetId} (${liveDate})`;

    const pNotice = el('policyNotice');
    if (pNotice) {
      if (state.planTier === 'catastrophic') {
        pNotice.textContent = t('catastrophicNotice');
        pNotice.hidden = false;
      } else if (res.ineligibilityReason === 'over_400_fpl_cliff') {
        pNotice.textContent = t('cliffNotice');
        pNotice.hidden = false;
      } else if (!res.isEligible && res.overCliffAmountCents > 0 && res.cliffLossAmountCents === 0) {
        pNotice.textContent = t('noRescueNote');
        pNotice.hidden = false;
      } else if (res.excessAptcRepaymentCents > 0) {
        pNotice.textContent = t('repayNotice');
        pNotice.hidden = false;
      } else if (res.additionalRefundablePtcCents > 0) {
        pNotice.textContent = t('refundNote');
        pNotice.hidden = false;
      } else {
        pNotice.hidden = true;
      }
    }
    return true;
  }

  function commitState(nextState, { pushHistory = true } = {}) {
    state = { ...nextState };
    if (pushHistory && historyStack) {
      historyStack.push({ state: { ...state }, drafts: { ...drafts } });
      syncUndoButtons();
    }
    const ok = render();
    if (ok) saveStateIfOptIn();
    return ok;
  }

  // Bind selects with hidden-field draft pruning (Guardrail #7)
  const bindSelect = (domId, key, onAfter) => {
    el(domId)?.addEventListener('change', e => {
      clearHashErrorOnUserAction();
      const next = { ...state, [key]: e.target.value };
      if (typeof onAfter === 'function') onAfter(next);
      commitState(next);
    });
  };
  bindSelect('regionIn', 'region');
  bindSelect('filingStatusIn', 'filingStatus', next => {
    if (next.filingStatus !== 'mfs_exception2') {
      next.mfsException2Prior3Years = '0';
    }
  });
  bindSelect('mfsException2Prior3YearsIn', 'mfsException2Prior3Years');
  bindSelect('planTierIn', 'planTier');
  bindSelect('coverageTypeIn', 'coverageType');
  bindSelect('claimableAsDependentIn', 'claimableAsDependent');
  bindSelect('hasOtherMecIn', 'hasOtherMec');
  bindSelect('incomeBasedSepWithoutQleIn', 'incomeBasedSepWithoutQle');
  bindSelect('below100SafeHarborIn', 'below100SafeHarbor');

  const bindMoney = (domId, draftKey, centsKey, maxCents, onAfter) => {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('blur', () => {
      editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(state[centsKey]);
      }
    });
    inp.addEventListener('input', () => {
      clearHashErrorOnUserAction();
      const raw = inp.value;
      const parsed = parseUsdCentsStrict(raw, maxCents);
      if (parsed.ok) {
        delete drafts[draftKey];
        const next = { ...state, [centsKey]: parsed.cents };
        if (typeof onAfter === 'function') onAfter(next);
        commitState(next);
      } else {
        drafts[draftKey] = raw;
        render();
      }
    });
  };
  bindMoney('householdMagiIn', 'householdMagiUsd', 'householdMagiCents', 100000000);
  bindMoney('plannedMagiReductionIn', 'plannedMagiReductionUsd', 'plannedMagiReductionCents', 100000000);
  bindMoney('monthlyEnrollmentPremiumIn', 'monthlyEnrollmentPremiumUsd', 'monthlyEnrollmentPremiumCents', 10000000);
  bindMoney('monthlySlcspPremiumIn', 'monthlySlcspPremiumUsd', 'monthlySlcspPremiumCents', 10000000);
  bindMoney('annualAptcPaidIn', 'annualAptcPaidUsd', 'annualAptcPaidCents', 100000000);

  const bindInt = (domId, key, min, max) => {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('blur', () => {
      editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, key)) {
        inp.value = String(state[key]);
      }
    });
    inp.addEventListener('input', () => {
      clearHashErrorOnUserAction();
      const raw = inp.value;
      const parsed = parseIntStrict(raw, min, max);
      if (parsed.ok) {
        delete drafts[key];
        commitState({ ...state, [key]: parsed.value });
      } else {
        drafts[key] = raw;
        render();
      }
    });
  };
  bindInt('familySizeIn', 'familySize', 1, 20);
  bindInt('coverageMonthsIn', 'coverageMonths', 1, 12);

  for (const [presetKey, btnId] of PRESET_BTN_MAP) {
    el(btnId)?.addEventListener('click', () => {
      clearHashErrorOnUserAction();
      drafts = {};
      editingDomId = null;
      commitState({ ...SCENARIO_PRESETS[presetKey] });
    });
  }

  function performReset() {
    clearHashErrorOnUserAction();
    toastUndoSnapshot = { state: { ...state }, drafts: { ...drafts } };
    drafts = {};
    editingDomId = null;
    state = { ...DEFAULT_STATE };
    if (historyStack) {
      historyStack.push({ state: { ...state }, drafts: {} });
      syncUndoButtons();
    }
    const ok = render();
    const savedOk = ok ? saveStateIfOptIn() : true;
    if (savedOk) {
      showToast(t('toastReset'), { withUndo: true });
    }
  }
  el('resetBtn')?.addEventListener('click', performReset);
  el('errorReset')?.addEventListener('click', () => {
    if (el('errorBanner')) el('errorBanner').hidden = true;
    performReset();
  });

  el('undoBtn')?.addEventListener('click', () => {
    if (!toastUndoSnapshot) return;
    state = { ...toastUndoSnapshot.state };
    drafts = { ...toastUndoSnapshot.drafts };
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    render();
    saveStateIfOptIn();
  });

  el('undoStepBtn')?.addEventListener('click', () => {
    if (!historyStack || !historyStack.canUndo()) return;
    const prev = historyStack.undo();
    if (prev) {
      state = { ...prev.state };
      drafts = { ...prev.drafts };
      syncUndoButtons();
      render();
      saveStateIfOptIn();
    }
  });

  el('redoStepBtn')?.addEventListener('click', () => {
    if (!historyStack || !historyStack.canRedo()) return;
    const next = historyStack.redo();
    if (next) {
      state = { ...next.state };
      drafts = { ...next.drafts };
      syncUndoButtons();
      render();
      saveStateIfOptIn();
    }
  });

  el('langToggleBtn')?.addEventListener('click', () => {
    currentLang = currentLang === 'en' ? 'es' : 'en';
    applyLocaleTexts();
    render();
    if (storageOptIn && optInGen) {
      const liveOptRes = safeGetStorageItem(OPTIN_KEY);
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      if (liveOptRes.ok && liveGenRes.ok && liveOptRes.value === '1' && liveGenRes.value === optInGen) {
        try { localStorage.setItem(LANG_KEY, currentLang); } catch { /* ignore */ }
      }
    }
  });

  for (const btn of document.querySelectorAll('.tab-btn')) {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab || 'result';
      const grid = document.querySelector('.workbench-grid');
      if (grid) grid.dataset.activeTab = tab;
      for (const b of document.querySelectorAll('.tab-btn')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
  }

  // Guardrail #9: Re-evaluate live America/New_York date at the start of EVERY action handler
  function ensureFreshValidResult() {
    const ok = render();
    return ok && lastValidResult && lastValidResult.ok && lastValidResult.actionsAllowed ? lastValidResult : null;
  }

  function buildSummaryText(r) {
    const f = c => fmtUsdCents(c, currentLang);
    const covLabel = state.coverageType === 'family' ? t('covFamily') : t('covSelfOnly');
    return [
      `${t('appTitle')} (2026 · IRC § 36B / P.L. 119-21)`,
      `Rule: ${r.ruleSetId} (${r.evaluationDate})`,
      `${t('coverageTypeLabel')}: ${covLabel}`,
      `${t('heroLabel')}: ${f(r.allowedPtcCents)}`,
      `${t('rowFplLabel')}: ${f(r.fplCents)} · ${r.fplPctLine5}%`,
      `${t('kpiCliffLabel')}: ${f(r.cliffThreshold400Cents)}`,
      `${t('kpiRepayLabel')}: ${f(r.excessAptcRepaymentCents)}`,
      `${t('kpiRefundLabel')}: ${f(r.additionalRefundablePtcCents)}`,
      `${t('kpiOopLabel')}: ${f(r.netAnnualPremiumOutOfPocketCents)} (MOOP: ${f(r.moopCeilingCents)})`
    ].join('\n');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  el('copySummaryBtn')?.addEventListener('click', async () => {
    const r = ensureFreshValidResult();
    if (!r) return;
    const ok = await copyText(buildSummaryText(r));
    showToast(ok ? t('copied') : t('shareFailed'));
  });

  el('exportCsvBtn')?.addEventListener('click', () => {
    const r = ensureFreshValidResult();
    if (!r) return;
    const rows = [
      ['Metric', 'Value_USD', 'RuleSet', 'EvaluationDate'],
      ['Allowed_PTC_Line24', formatCentsForInput(r.allowedPtcCents), r.ruleSetId, r.evaluationDate],
      ['HHS_FPL_2025_Line4', formatCentsForInput(r.fplCents), r.ruleSetId, r.evaluationDate],
      ['Cliff_Threshold_400_FPL', formatCentsForInput(r.cliffThreshold400Cents), r.ruleSetId, r.evaluationDate],
      ['Effective_MAGI', formatCentsForInput(r.effectiveMagiCents), r.ruleSetId, r.evaluationDate],
      ['FPL_Pct_Line5', String(r.fplPctLine5), r.ruleSetId, r.evaluationDate],
      ['Applicable_Figure_Bps', String(r.applicableFigureBps), r.ruleSetId, r.evaluationDate],
      ['Annual_Contribution_Line8a', formatCentsForInput(r.annualContributionCents), r.ruleSetId, r.evaluationDate],
      ['Monthly_Contribution_Line8b', formatCentsForInput(r.monthlyContributionCents), r.ruleSetId, r.evaluationDate],
      ['Additional_Refundable_PTC_Line26', formatCentsForInput(r.additionalRefundablePtcCents), r.ruleSetId, r.evaluationDate],
      ['Uncapped_Excess_APTC_Repay_Line27', formatCentsForInput(r.excessAptcRepaymentCents), r.ruleSetId, r.evaluationDate],
      ['Net_Annual_Premium_OOP', formatCentsForInput(r.netAnnualPremiumOutOfPocketCents), r.ruleSetId, r.evaluationDate],
      ['Cliff_Subsidy_At_Stake_400', formatCentsForInput(r.at400FplAllowedPtcCents), r.ruleSetId, r.evaluationDate],
      ['Coverage_Type', state.coverageType, r.ruleSetId, r.evaluationDate],
      ['ACA_MOOP_2026_Ceiling', formatCentsForInput(r.moopCeilingCents), r.ruleSetId, r.evaluationDate]
    ];
    const csv = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `us-aca-cliff-2026-${r.evaluationDate}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  });

  el('printBtn')?.addEventListener('click', () => {
    const r = ensureFreshValidResult();
    if (!r) return;
    window.print();
  });

  el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
    shareIncludeScenario = !shareIncludeScenario;
    el('shareIncludeScenarioBtn')?.setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
  });

  // Guardrail #7: navigator.share() AbortError returns silently with 0 clipboard writes; file:// uses canonical URL
  const CANONICAL_SHARE_URL = 'https://peterkuo.github.io/us-aca-cliff/';
  async function handleShare(withScenario) {
    const r = ensureFreshValidResult();
    if (!r) return;
    const isFileOrOpaque = location.protocol === 'file:' || !location.origin || location.origin === 'null';
    const base = isFileOrOpaque
      ? CANONICAL_SHARE_URL
      : `${location.origin}${location.pathname}${location.search}`;
    const url = withScenario ? `${base}${encodeScenarioHash(state)}` : base;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: t('appTitle'), url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyText(url);
    showToast(ok ? t('shareCopied') : t('shareFailed'));
  }

  el('shareBtn')?.addEventListener('click', () => handleShare(shareIncludeScenario));
  el('share')?.addEventListener('click', () => handleShare(false));

  const helpDialog = el('helpDialog');
  el('help')?.addEventListener('click', () => {
    if (helpDialog && typeof helpDialog.showModal === 'function') helpDialog.showModal();
  });
  el('closeHelpBtn')?.addEventListener('click', () => helpDialog?.close());

  // Guardrails #4, #5, #6, #9: saveLocalBtn with fail-fast clear, owned retry + lastKnownV2Raw conflict check + prevStateRaw rollback
  el('saveLocalBtn')?.addEventListener('click', () => {
    if (storageOptIn) {
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      if (!liveGenRes.ok) {
        showToast(t('toastClearFailed'));
        return;
      }
      const canDelete = !liveGenRes.value || (optInGen !== null && liveGenRes.value === optInGen);
      if (!canDelete) {
        handleCrossTabRevoke();
        return;
      }
      if (lastKnownV2Raw !== null) {
        const liveV2Res = safeGetStorageItem(STORAGE_V2_KEY);
        if (!liveV2Res.ok) {
          showToast(t('toastClearFailed'));
          return;
        }
        if (liveV2Res.value !== lastKnownV2Raw) {
          handleCrossTabRevoke();
          return;
        }
      }
      const removedOk = clearAllAppStorage();
      if (!removedOk) {
        storageOptIn = false;
        el('saveLocalBtn')?.setAttribute('aria-pressed', 'false');
        showToast(t('toastClearFailed'));
        return;
      }
      storageOptIn = false;
      optInGen = null;
      lastKnownV2Raw = null;
      el('saveLocalBtn')?.setAttribute('aria-pressed', 'false');
      updateStorageBanner('none');
      showToast(t('toastSavedClear'));
      return;
    }

    const fresh = ensureFreshValidResult();
    if (!fresh || Object.keys(drafts).length > 0 || activeHashError || storageCorruptError) {
      showToast(t('errInvalidInput'));
      return;
    }

    const liveOptRes = safeGetStorageItem(OPTIN_KEY);
    const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
    if (!liveOptRes.ok || !liveGenRes.ok) {
      showToast(t('toastQuotaFail'));
      return;
    }

    // Guardrail #6: Owned retry path (storageOptIn was paused while this tab still owns OPTIN_GEN_KEY)
    const isOwnedRetry = liveOptRes.value === '1' && optInGen !== null && liveGenRes.value === optInGen;
    if (liveOptRes.value === '1' && !isOwnedRetry) {
      handleCrossTabRevoke();
      return;
    }

    const nextV2Raw = JSON.stringify(stateSchema.runtimeToV2(state));
    if (isOwnedRetry) {
      const liveV2Res = safeGetStorageItem(STORAGE_V2_KEY);
      if (!liveV2Res.ok) {
        showToast(t('toastQuotaFail'));
        return;
      }
      if (lastKnownV2Raw !== null && liveV2Res.value !== lastKnownV2Raw) {
        handleCrossTabRevoke();
        return;
      }
      const prevStateRaw = liveV2Res.value;
      let v2Written = false;
      try {
        localStorage.setItem(STORAGE_V2_KEY, nextV2Raw);
        v2Written = true;
        localStorage.setItem(LANG_KEY, currentLang);
        storageOptIn = true;
        lastKnownV2Raw = nextV2Raw;
        el('saveLocalBtn')?.setAttribute('aria-pressed', 'true');
        updateStorageBanner('none');
      } catch {
        // Restore prevStateRaw if LANG_KEY failed after STORAGE_V2_KEY succeeded; NEVER clearAllAppStorage() on owned retry!
        if (v2Written && prevStateRaw !== null) {
          try { localStorage.setItem(STORAGE_V2_KEY, prevStateRaw); } catch {}
        }
        storageOptIn = false;
        el('saveLocalBtn')?.setAttribute('aria-pressed', 'false');
        showToast(t('toastQuotaFail'));
      }
      return;
    }

    const nextGen = newGenToken();
    try {
      localStorage.setItem(OPTIN_GEN_KEY, nextGen);
      localStorage.setItem(OPTIN_KEY, '1');
      localStorage.setItem(STORAGE_V2_KEY, nextV2Raw);
      localStorage.setItem(LANG_KEY, currentLang);
      storageOptIn = true;
      optInGen = nextGen;
      lastKnownV2Raw = nextV2Raw;
      el('saveLocalBtn')?.setAttribute('aria-pressed', 'true');
      updateStorageBanner('none');
    } catch {
      const rbGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      let rollbackOk = false;
      if (rbGenRes.ok && (rbGenRes.value === nextGen || rbGenRes.value === null)) {
        rollbackOk = clearAllAppStorage();
      }
      storageOptIn = false;
      optInGen = rollbackOk ? null : nextGen;
      lastKnownV2Raw = null;
      el('saveLocalBtn')?.setAttribute('aria-pressed', 'false');
      showToast(t('toastQuotaFail'));
    }
  });

  // Guardrails #4, #5, #7: On !liveGenRes.ok NEVER drop optInGen/corruptSeenGen; re-render after corrupt Clear Saved succeeds
  el('clearSavedBtn')?.addEventListener('click', () => {
    const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
    if (!liveGenRes.ok) {
      showToast(t('toastClearFailed'));
      return;
    }
    const canDelete = !liveGenRes.value || (optInGen !== null && liveGenRes.value === optInGen);
    if (!canDelete) {
      handleCrossTabRevoke();
      return;
    }
    if (!storageCorruptError && lastKnownV2Raw !== null) {
      const liveV2Res = safeGetStorageItem(STORAGE_V2_KEY);
      if (!liveV2Res.ok) {
        showToast(t('toastClearFailed'));
        return;
      }
      if (liveV2Res.value !== lastKnownV2Raw) {
        handleCrossTabRevoke();
        return;
      }
    }
    const deleted = clearAllAppStorage();
    if (!deleted) {
      showToast(t('toastClearFailed'));
      return;
    }
    const wasCorrupt = storageCorruptError;
    storageOptIn = false;
    optInGen = null;
    lastKnownV2Raw = null;
    storageCorruptError = false;
    corruptSeenGen = null;
    el('saveLocalBtn')?.setAttribute('aria-pressed', 'false');
    updateStorageBanner('none');
    if (wasCorrupt) render();
    showToast(t('toastSavedClear'));
  });

  el('recoverStorageBtn')?.addEventListener('click', () => {
    if (storageBannerMode === 'conflict') {
      updateStorageBanner('none');
      return;
    }
    const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
    if (!liveGenRes.ok) {
      showToast(t('toastClearFailed'));
      return;
    }
    const canDelete = !liveGenRes.value || (corruptSeenGen !== null && liveGenRes.value === corruptSeenGen);
    if (canDelete) {
      const deleted = clearAllAppStorage();
      if (!deleted) {
        showToast(t('toastClearFailed'));
        return;
      }
    }
    storageCorruptError = false;
    corruptSeenGen = null;
    storageOptIn = false;
    optInGen = null;
    lastKnownV2Raw = null;
    updateStorageBanner('none');
    render();
  });

  window.addEventListener('storage', e => {
    if (!e.key || e.key === OPTIN_KEY || e.key === OPTIN_GEN_KEY || e.key === STORAGE_V2_KEY) {
      const liveOptRes = safeGetStorageItem(OPTIN_KEY);
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      const liveV2Res = safeGetStorageItem(STORAGE_V2_KEY);
      const genChanged = !liveOptRes.ok || !liveGenRes.ok || liveOptRes.value !== '1' || liveGenRes.value !== optInGen;
      const v2Changed = e.key === STORAGE_V2_KEY && (!liveV2Res.ok || (lastKnownV2Raw !== null && liveV2Res.value !== lastKnownV2Raw));
      if (storageOptIn && (genChanged || v2Changed)) {
        handleCrossTabRevoke();
      }
    }
  });

  // Guardrail #9: Re-evaluate live America/New_York date on beforeprint, visibilitychange, focus, 60s rollover, and bfcache pageshow/pagehide
  function startDateRolloverWatch() {
    if (dateRolloverTimer !== null || typeof setInterval !== 'function') return;
    dateRolloverTimer = setInterval(() => {
      try {
        const nowIso = getNewYorkTodayIso(new Date());
        if (nowIso !== lastEvalDate) render();
      } catch { /* ignore */ }
    }, 60000);
  }
  function stopDateRolloverWatch() {
    if (dateRolloverTimer !== null && typeof clearInterval === 'function') {
      clearInterval(dateRolloverTimer);
      dateRolloverTimer = null;
    }
  }
  startDateRolloverWatch();
  window.addEventListener('pagehide', stopDateRolloverWatch);
  window.addEventListener('pageshow', () => {
    startDateRolloverWatch();
    render();
  });
  window.addEventListener('beforeprint', () => render());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') render();
  });
  window.addEventListener('focus', () => render());

  window.addEventListener('hashchange', () => {
    const h = parseScenarioHashStatus(location.hash);
    if (h.status === 'invalid') {
      activeHashError = h.reason || 'invalid-hash';
      state = { ...DEFAULT_STATE };
    } else if (h.status === 'valid' && h.state) {
      activeHashError = null;
      drafts = {};
      state = { ...h.state };
    } else {
      activeHashError = null;
    }
    render();
  });

  applyLocaleTexts();
  render();
}

if (isNodeCjs) {
  module.exports = calcMod;
}
})();
/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
