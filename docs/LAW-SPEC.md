# LAW-SPEC — `us-aca-cliff` (`United States` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `us-aca-cliff`
- **Primary Model / Region**: `M20` (L2, secondary `M31` verified pre-tax MAGI-reduction cliff-avoidance planning) · `US` (`timeZone`: `America/New_York`)
- **Active Law Window**: `2026-01-01` to `2026-12-31` (`reviewDue`: `2026-12-31`)
  - *Single-Year Statutory Reference (`2026`)*: Evaluates the **2026** U.S. Federal Affordable Care Act (ACA) **Premium Tax Credit (PTC)**, the reinstated **400% FPL hard subsidy cliff**, **uncapped excess Advance PTC (APTC) repayment** under **IRC § 36B** as amended by **Public Law 119-21** (*One, Big, Beautiful Bill Act*, enacted `2025-07-04`), **IRS Rev. Proc. 2025-25**, **2026 IRS Form 8962** (final) & **2026 Instructions for Form 8962** (early-release draft `2026-10-20`), **2025 HHS Poverty Guidelines** (statutory benchmark for 2026 ACA coverage), and **2026 CMS ACA Out-of-Pocket Maximum (MOOP)** plus **2026 Traditional IRA & HSA** pre-tax MAGI-reduction reference ceilings.
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `us-aca-ptc-cliff-2026` (`v2026.01.01`, in-force `2026-01-01`–`2026-12-31`, `IRC § 36B`, `P.L. 119-21 §§ 71302, 71304, 71305, 71307`, `IRS Rev. Proc. 2025-25`, `2026 Form 8962`, `90 Fed. Reg. 5917` [2025 HHS FPL], `90 Fed. Reg. 27074` [2026 CMS MOOP], `IRS Rev. Proc. 2025-19`, `IRS Notice 2025-67`, `IRS Notice 2026-5`):
    - **2026 Expiration of Enhanced ARPA/IRA Subsidies → Reinstated 400% FPL Hard Cliff**: Enhanced PTC subsidies under ARPA (2021) and IRA (2022) **expired on `2025-12-31`** without enacted Congressional extension for tax year 2026. Under `IRC § 36B(c)(1)(A)` and 2026 Form 8962 Lines 5–6, households with MAGI **strictly greater than `400.00%` of FPL** enter **`401%`** on Line 5 and are **ineligible for PTC (`$0.00`)**. Exact **`400.00%` FPL** (`MAGI === 4 × FPL`) remains eligible (`Line 5 = 400%`). *Whole-dollar rounding note*: This engine models exact USD cents (`$62,600.01 > $62,600.00` triggers `401%`); taxpayers who consistently elect IRS whole-dollar rounding on Form 1040 round Line 3 to the nearest whole dollar before Worksheet 2.
    - **2026 Applicable Percentage Table (`IRS Rev. Proc. 2025-25 § 3.01` & 2026 Form 8962 Table 2)**: Indexed applicable percentages span **`2.10%`** (`<133%` FPL) to **`9.96%`** (`300%–400%` FPL) across **169 Table 2 entries** (`<133`, `133`–`299` [167 integer points], and `300 thru 400`), with a statutory jump at `132% → 133%` (`0.0210 → 0.0314`). Employer-sponsored coverage **Required Contribution Percentage** for 2026 is **`9.96%`** (`Rev. Proc. 2025-25 § 3.02`, up from `9.02%` in 2025; requires minimum value, evaluated separately for employee self-only vs family coverage, subject to Marketplace affordability safe harbor).
    - **2026 Elimination of APTC Excess Repayment Caps (`P.L. 119-21 § 71305`)**: Effective for taxable years beginning after `2025-12-31`, `IRC § 36B(f)(2)(B)` is struck. Final 2026 Form 8962 Lines 28–29 are **`Reserved for future use`**. Taxpayers whose APTC exceeds allowed PTC must repay **100% of excess APTC** on Schedule 2 (Form 1040), Line 1a, with **NO statutory income-tiered repayment cap** at any FPL level.
    - **Complete Statutory Eligibility Gates (`IRC § 36B` + `P.L. 119-21 §§ 71302, 71304, 71307`)**:
      - **Dependent Exclusion**: Taxpayers claimable as a dependent on another person's return (`claimableAsDependent === true`) are ineligible (`PTC = $0`).
      - **QHP & Catastrophic Separation**: Only Marketplace **Bronze, Silver, Gold, or Platinum** QHPs qualify for PTC. **Catastrophic plans** are HSA-compatible HDHPs starting `2026-01-01` (`P.L. 119-21 § 71307` & `Notice 2026-5`), but are **NOT PTC-eligible QHPs (`PTC = $0`)**; off-Exchange and SHOP plans are likewise PTC-ineligible.
      - **Other Minimum Essential Coverage (MEC)**: Actual *enrollment* in MEC-qualifying employer coverage disqualifies PTC for those months even if unaffordable or lacking minimum value; an *offer* of employer coverage disqualifies only if it provides **minimum value** AND meets the `≤ 9.96%` affordability threshold (self-only for employee; family cost for family members, absent Marketplace affordability safe harbor). Government MEC (Medicare Part A/C, Medicaid/CHIP without Marketplace ineligibility determination, TRICARE enrollment) similarly disqualifies the eligible individual for those months. In mixed-eligibility tax families (e.g., one spouse on Medicare, the other on a Self-Only Marketplace plan), only the MEC-eligible individual is excluded from the coverage family (`hasOtherMec === true` applies when the covered PTC member(s) have disqualifying MEC → `PTC = $0`).
      - **Income-Based SEP Disallowance (`P.L. 119-21 § 71304`, eff. plan years after `2025-12-31`)**: Coverage enrolled via a Marketplace income-based special enrollment period without a qualifying life event (QLE) or HHS-specified change is PTC-ineligible (`incomeBasedSepWithoutQle === true` → `PTC = $0`).
      - **Married Filing Separately & Exception 2 (`IRC § 36B(c)(1)(C)`)**: MFS filers are ineligible unless **Exception 2** (living apart at filing due to domestic abuse or spousal abandonment, Line A checked, AND **not already used for 3 consecutive prior years `2023–2025`**) applies.
      - **`<100%` FPL (`P.L. 119-21 § 71302`, eff. tax years after `2025-12-31`)**: The pre-2026 lawfully present noncitizen `<100%` FPL exception is repealed. Below `100%` FPL is ineligible unless the Marketplace **"Estimated household income at least 100% of FPL"** safe harbor applies (enrolled in QHP, Marketplace estimated **`100%–400%` FPL** at enrollment, APTC paid for ≥1 month, no intentional/reckless disregard, not claimable as a dependent, and otherwise qualifies as an applicable taxpayer).
    - **2025 HHS Federal Poverty Level (FPL) Guidelines (Used for 2026 ACA Coverage — Form 8962 Tables 1-1, 1-2, 1-3)**:
      - **48 Contiguous States + DC**: **`$15,650`** (1 person) + **`$5,500`** per additional person.
      - **Alaska**: **`$19,550`** (1 person) + **`$6,880`** per additional person.
      - **Hawaii**: **`$17,990`** (1 person) + **`$6,330`** per additional person.
      - *Cross-state / Move Rule*: Taxpayers who moved during 2026 involving Alaska or Hawaii, or MFJ spouses living in different states, use the **higher** FPL table (`Alaska > Hawaii > 48 States + DC`).
    - **2026 ACA Maximum Out-of-Pocket (MOOP) (`90 Fed. Reg. 27074` / HealthCare.gov)**: **`$10,600`** self-only / **`$21,200`** family (selected explicitly by Marketplace plan `coverageType: 'self_only' | 'family'`, NOT inferred from tax `familySize`, because a 2-person tax household with one spouse on Medicare and one on a Self-Only Marketplace plan has a `$10,600` MOOP; applies to in-network Essential Health Benefits only; excludes premiums, out-of-network charges, and non-covered services).
    - **2026 Pre-Tax MAGI-Reduction Reference Ceilings (Cliff-Avoidance Planning)**:
      - **Traditional IRA (`IRS Notice 2025-67`)**: **`$7,500`** (`<50`) / **`$8,600`** (`50+`, incl. `$1,100` catch-up) per eligible individual (actual deductible amount is constrained by earned income and `IRC § 219` workplace-plan phase-outs).
      - **HSA (`IRS Rev. Proc. 2025-19` + `P.L. 119-21 § 71307` + `Notice 2026-5`)**: **`$4,400`** self-only / **`$8,750`** family + **`$1,000`** catch-up per eligible individual age `55+`; **all individual Bronze and Catastrophic plans** qualify as HDHPs starting `2026-01-01` (actual deductible contribution must subtract any employer HSA contributions and requires no disqualifying coverage).
      - `plannedMagiReductionCents` represents **verified additional deductible above-the-line contributions not already reflected in `householdMagiCents`** (never auto-capped or double-counted).
  - **Scope Exclusions**: Part IV multi-tax-family policy allocations (divorce or MFS shared spousal policies — Case 9 assumes single-tax-family policy), Part V Alternative Calculation for Year of Marriage, `IRC § 162(l)` self-employed health insurance deduction circularity (Pub. 974), QSEHRA/ICHRA monthly adjustments, state-specific additional exchange subsidies (CA/NJ/CO/MA/NY/WA), non-uniform month-by-month Form 1095-A schedules or mid-year plan switches with differing monthly premiums (Line 11 applies only when all 12 months have identical Col A & Col B premiums; partial-year `1–11` months assumes uniform covered months), and P.L. 119-21 § 71301 (effective tax years after `2026-12-31`, NOT applicable to 2026).
  - **Input Validation**: Refuse calculation and retract outputs on negative/non-numeric amounts, `familySize < 1` or `> 20` or non-integer, `coverageMonths < 1` or `> 12` or non-integer, unknown `region` / `filingStatus` / `planTier`, `below100SafeHarbor === true && annualAptcPaidCents === 0n` (contradicts statutory safe-harbor prerequisite), `mfsException2Prior3Years === true && filingStatus !== 'mfs_exception2'`, or `plannedMagiReductionCents > householdMagiCents`.
- **Review**: Independently audited against `irs.gov`, `govinfo.gov`, `federalregister.gov`, `aspe.hhs.gov`, and `healthcare.gov` + Codex R0 dual-audit (`01a2c7b2-eddc-7960-abeb-3b223bfa99aa`). All 5 P1 and 6 P2 findings resolved.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Internal Revenue Service (`irs.gov`) — **Rev. Proc. 2025-25** (2026 Applicable Percentage Table `IRC § 36B(b)(3)(A)(i)`: `2.10%`–`9.96%`, and 2026 Employer Required Contribution Percentage: `9.96%`) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.irs.gov/pub/irs-drop/rp-25-25.pdf |
| S2 | Internal Revenue Service (`irs.gov`) — **2026 Form 8962 (Final)** (Lines 1–27, Lines 28–29 Reserved for future use) & **2026 Instructions for Form 8962 (Early-Release Draft `2026-10-20`)** (Tables 1-1/1-2/1-3, Line 5 Worksheet 2, Line 6 safe harbor, 169-entry Table 2, Lines 8a/8b/10/11/12–23/24–27: https://www.irs.gov/pub/irs-dft/i8962--dft.pdf) | `2026-01-01` – `2026-12-31` | `in-force` (Form) / `draft-2026-10-20` (Instr.) | https://www.irs.gov/pub/irs-pdf/f8962.pdf |
| S3 | U.S. Congress / GovInfo (`govinfo.gov`) — **Public Law 119-21** (`139 Stat. 322–326`, enacted `2025-07-04`): **§ 71302** (repeals `<100%` lawfully-present exception eff. tax years after `2025-12-31`), **§ 71304** (income-based SEP disallowance eff. plan years after `2025-12-31`), **§ 71305** (strikes `§ 36B(f)(2)(B)` APTC repayment cap eff. tax years after `2025-12-31`), **§ 71307** (Bronze/Catastrophic HSA HDHP eff. months after `2025-12-31`) (Details: https://www.govinfo.gov/app/details/PLAW-119publ21) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.govinfo.gov/content/pkg/PLAW-119publ21/pdf/PLAW-119publ21.pdf |
| S4 | U.S. Dept. of Health & Human Services (`federalregister.gov` / `aspe.hhs.gov`) — **Annual Update of the HHS Poverty Guidelines (2025)** (`90 Fed. Reg. 5917`, Jan 17, 2025 — used for **2026** ACA coverage: 48 States + DC `$15,650 + $5,500`, Alaska `$19,550 + $6,880`, Hawaii `$17,990 + $6,330`) (ASPE index: https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines/prior-hhs-poverty-guidelines-federal-register-references) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.federalregister.gov/documents/2025/01/17/2025-01377/annual-update-of-the-hhs-poverty-guidelines |
| S5 | Centers for Medicare & Medicaid Services (`healthcare.gov`) — **Out-of-Pocket Maximum/Limit** (2026 ACA in-network EHB MOOP finalized under `90 Fed. Reg. 27074`: **`$10,600`** self-only / **`$21,200`** family; excludes premiums, out-of-network, non-covered services) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/ |
| S6 | Internal Revenue Service (`irs.gov`) — **Rev. Proc. 2025-19** (2026 HSA limits: `$4,400` self-only / `$8,750` family; `$1,000` age 55+ catch-up under `IRC § 223(b)(3)`) & **Notice 2026-5** (2026 HSA eligibility for Bronze & Catastrophic plans under `P.L. 119-21 § 71307`, https://www.irs.gov/pub/irs-drop/n-26-05.pdf) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.irs.gov/pub/irs-drop/rp-25-19.pdf |
| S7 | Internal Revenue Service (`irs.gov`) — **Notice 2025-67** (2026 IRA annual contribution limit **`$7,500`**, age 50+ catch-up **`$1,100`** → `$8,600` total; deductibility subject to `IRC § 219` / Pub. 590-A) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.irs.gov/pub/irs-drop/n-25-67.pdf |
| S8 | Internal Revenue Service (`irs.gov`) — **One, Big, Beautiful Bill Provisions** & **The Premium Tax Credit — The Basics** (Official IRS guidance on 2026 PTC eligibility & uncapped APTC reconciliation: https://www.irs.gov/affordable-care-act/individuals-and-families/the-premium-tax-credit-the-basics) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.irs.gov/newsroom/one-big-beautiful-bill-provisions |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds (`2026`)

| Parameter | `2026` Statutory Value | Exact `BigInt` USD Cents | Statutory Basis |
|---|---|---|---|
| **Effective Tax / Coverage Year** | `2026-01-01` to `2026-12-31` | — | S1, S2, S3 |
| **2025 HHS FPL — 48 States + DC** *(Form 8962 Table 1-1)* | **`$15,650`** (1 person) + **`$5,500`** / add'l person | `1565000n` + `(n-1) × 550000n` | S2, S4 |
| **2025 HHS FPL — Alaska** *(Form 8962 Table 1-2)* | **`$19,550`** (1 person) + **`$6,880`** / add'l person | `1955000n` + `(n-1) × 688000n` | S2, S4 |
| **2025 HHS FPL — Hawaii** *(Form 8962 Table 1-3)* | **`$17,990`** (1 person) + **`$6,330`** / add'l person | `1799000n` + `(n-1) × 633000n` | S2, S4 |
| **400% FPL Hard Subsidy Cliff** | Eligible if `MAGI ≤ 4 × FPL`; `$0` PTC if `MAGI > 4 × FPL` (`Line 5 = 401%`) | `cliff = 4n × fplCents` | S2, S3 (`IRC § 36B(c)(1)(A)`) |
| **2026 Applicable Percentage: `<133%` FPL** | **`2.10%`** (`0.0210`) | `210n / 10000n` | S1 (§ 3.01), S2 (Table 2) |
| **2026 Applicable Percentage: `133%` to `<150%` FPL** | **`3.14%` → `4.19%`** (linear over span `17`; statutory jump at `133%`) | `314n` .. `419n` bps | S1 (§ 3.01), S2 (Table 2) |
| **2026 Applicable Percentage: `150%` to `<200%` FPL** | **`4.19%` → `6.60%`** (linear over span `50`) | `419n` .. `660n` bps | S1 (§ 3.01), S2 (Table 2) |
| **2026 Applicable Percentage: `200%` to `<250%` FPL** | **`6.60%` → `8.44%`** (linear over span `50`) | `660n` .. `844n` bps | S1 (§ 3.01), S2 (Table 2) |
| **2026 Applicable Percentage: `250%` to `<300%` FPL** | **`8.44%` → `9.96%`** (linear over span `50`) | `844n` .. `996n` bps | S1 (§ 3.01), S2 (Table 2) |
| **2026 Applicable Percentage: `300%` to `400%` FPL** | **`9.96%`** (`0.0996`) | `996n / 10000n` | S1 (§ 3.01), S2 (Table 2) |
| **2026 Employer Coverage Affordability Threshold** | **`9.96%`** of household MAGI *(self-only vs family, + min. value)* | `996n / 10000n` | S1 (§ 3.02), S2 |
| **2026 Excess APTC Repayment Cap** | **ELIMINATED (`100%` uncapped repayment)** | No cap (`Lines 28–29 Reserved`) | S2, S3 (`P.L. 119-21 § 71305`), S8 |
| **2026 ACA Out-of-Pocket Maximum (In-Network EHB MOOP)** | **`$10,600`** self-only / **`$21,200`** family *(excl. premiums/OON)* | `1060000n` / `2120000n` | S5 (`90 Fed. Reg. 27074`) |
| **2026 HSA Limit (Reference; Bronze/Catastrophic Eligible)** | **`$4,400`** self / **`$8,750`** family (`+$1,000` age 55+; less employer HSA) | `440000n` / `875000n` (`+100000n`) | S3 (`§ 71307`), S6 |
| **2026 Traditional IRA Limit (Reference)** | **`$7,500`** (`<50`) / **`$8,600`** (`50+`, incl. `$1,100` catch-up; `§ 219` rules) | `750000n` / `860000n` | S7 (`Notice 2025-67`) |

### 3.2 Formula, Calculation Order & Exact BigInt Rational Rounding

All monetary arithmetic uses **exact `BigInt` integer USD cents** (`$1.00 = 100n`; zero IEEE-754 floats).

1. **Exact Rounding Primitives**:
   - `roundHalfUpInt(num, den) = (num * 2n + den) / (den * 2n)` for `num >= 0n, den > 0n` (half-up to nearest integer; used for 4-decimal Table 2 basis points where `1n = 0.0001`).
   - `roundHalfUpWholeDollarCents(numCents, den) = ((numCents * 2n + den * 100n) / (den * 200n)) * 100n` (rounds exact USD cents to nearest whole dollar per Form 8962 Lines 8a & 8b instructions).
2. **2025 HHS Federal Poverty Line (Form 8962 Line 4 — Higher-Table Cross-State Rule)**:
   - `contiguous` (48 states + DC): `fplCents = 1565000n + BigInt(familySize - 1) * 550000n`.
   - `alaska`: `fplCents = 1955000n + BigInt(familySize - 1) * 688000n`.
   - `hawaii`: `fplCents = 1799000n + BigInt(familySize - 1) * 633000n`.
   - *(Cross-state / mid-year move rule: if moving to/from Alaska or Hawaii in 2026, or MFJ spouses living in different states, select the highest-FPL region: Alaska > Hawaii > Contiguous.)*
   - `cliffThreshold400Cents = fplCents * 4n`.
3. **Effective Household MAGI & Form 8962 Line 5 (Worksheet 2 Truncation & `401%` Cliff Rule)**:
   - `effectiveMagiCents = householdMagiCents - plannedMagiReductionCents` (validated `0n <= plannedMagiReductionCents <= householdMagiCents`; `plannedMagiReductionCents` is verified additional deductible above-the-line contribution not yet subtracted from `householdMagiCents`).
   - **Cliff test (Worksheet 2, Step 4 — compare `4 × FPL` BEFORE truncating)**:
     - If `effectiveMagiCents > cliffThreshold400Cents`: `fplPctLine5 = 401` (strictly above `400.00%` FPL → **CLIFF HIT**).
     - Else (`effectiveMagiCents <= cliffThreshold400Cents`): `fplPctLine5 = Number((effectiveMagiCents * 100n) / fplCents)` (**exact integer truncation — DO NOT ROUND**). Exact `4.00 × FPL` yields `400` (eligible).
   - `overCliffAmountCents = effectiveMagiCents > cliffThreshold400Cents ? effectiveMagiCents - cliffThreshold400Cents : 0n`.
   - `headroomToCliffCents = cliffThreshold400Cents >= effectiveMagiCents ? cliffThreshold400Cents - effectiveMagiCents : 0n`.
4. **Complete Statutory Eligibility Gate (Ordered Check)**:
   - `isEligible = true`, `ineligibilityReason = null` unless one of (first matching statutory disqualifier):
     1. `claimableAsDependent === true` → `ineligibilityReason = 'claimable_as_dependent'`.
     2. `planTier === 'catastrophic'` → `ineligibilityReason = 'catastrophic_not_ptc_eligible'` *(Note: HSA-compatible under P.L. 119-21 § 71307, but NOT a PTC-eligible QHP!)*.
     3. `planTier === 'off_exchange_or_non_qhp'` → `ineligibilityReason = 'non_qhp_plan'`.
     4. `hasOtherMec === true` → `ineligibilityReason = 'other_mec_ineligible'`.
     5. `incomeBasedSepWithoutQle === true` → `ineligibilityReason = 'income_based_sep_ineligible'` (`P.L. 119-21 § 71304`).
     6. `filingStatus === 'mfs_no_exception'` → `ineligibilityReason = 'mfs_no_exception'`.
     7. `filingStatus === 'mfs_exception2' && mfsException2Prior3Years === true` → `ineligibilityReason = 'mfs_exception2_3yr_limit'`.
     8. `fplPctLine5 === 401` → `ineligibilityReason = 'over_400_fpl_cliff'`.
     9. `fplPctLine5 < 100 && !(below100SafeHarbor && annualAptcPaidCents > 0n)` → `ineligibilityReason = 'below_100_fpl'`.
   - `hsaPlanCompatible = (planTier === 'bronze' || planTier === 'catastrophic')` (2026 P.L. 119-21 § 71307 / Notice 2026-5 statutory Bronze/Catastrophic HDHP compatibility; Silver/Gold/Platinum require plan-specific HDHP verification).
   - When `isEligible === false`: `applicableFigureBps = null`, `annualContributionCents = null`, `monthlyContributionCents = null`, `allowedPtcCents = 0n`, `additionalRefundablePtcCents = 0n`, `excessAptcRepaymentCents = annualAptcPaidCents` (**100% uncapped repayment** under `P.L. 119-21 § 71305`).
5. **2026 Table 2 Applicable Figure (`applicableFigureBps`, Form 8962 Line 7 — Exact 4-Decimal Basis Points)**:
   - Verified 100% bit-for-bit identical across all **169 listed entries** of IRS 2026 Form 8962 Table 2 (`<133`, `133`–`299`, `300 thru 400`):
     - `fplPctLine5 < 133` → `210n` (`0.0210`)
     - `133 <= fplPctLine5 < 150` → `roundHalfUpInt(314n * 17n + BigInt(fplPctLine5 - 133) * 105n, 17n)`
     - `150 <= fplPctLine5 < 200` → `roundHalfUpInt(419n * 50n + BigInt(fplPctLine5 - 150) * 241n, 50n)`
     - `200 <= fplPctLine5 < 250` → `roundHalfUpInt(660n * 50n + BigInt(fplPctLine5 - 200) * 184n, 50n)`
     - `250 <= fplPctLine5 < 300` → `roundHalfUpInt(844n * 50n + BigInt(fplPctLine5 - 250) * 152n, 50n)`
     - `300 <= fplPctLine5 <= 400` → `996n` (`0.0996`)
6. **Annual & Monthly Contribution Amount (Form 8962 Lines 8a & 8b)**:
   - `annualContributionCents = roundHalfUpWholeDollarCents(effectiveMagiCents * applicableFigureBps, 10000n)`.
   - `monthlyContributionCents = roundHalfUpWholeDollarCents(annualContributionCents, 12n)`.
7. **Allowed PTC (Form 8962 Line 11 Uniform Full-Year vs Lines 12–23 Uniform Partial-Year)**:
   - Inputs `monthlyEnrollmentPremiumCents` and `monthlySlcspPremiumCents` represent adjusted qualifying Form 1095-A Col A (paid EHB portion only) and Col B (corrected applicable SLCSP for the PTC coverage family).
   - `annualEnrollmentCents = monthlyEnrollmentPremiumCents * BigInt(coverageMonths)`.
   - `annualSlcspCents = monthlySlcspPremiumCents * BigInt(coverageMonths)`.
   - If `coverageMonths === 12` (Line 10 = Yes, uniform 12-month Col A & Col B → Line 11 Annual Totals):
     - `maxAssistanceCents = annualSlcspCents > annualContributionCents ? annualSlcspCents - annualContributionCents : 0n`.
     - `allowedPtcCents = annualEnrollmentCents < maxAssistanceCents ? annualEnrollmentCents : maxAssistanceCents`.
   - If `1 <= coverageMonths <= 11` (Line 10 = No → Lines 12–23 Uniform Monthly Calculation):
     - `monthlyMaxAssistanceCents = monthlySlcspPremiumCents > monthlyContributionCents ? monthlySlcspPremiumCents - monthlyContributionCents : 0n`.
     - `monthlyAllowedPtcCents = monthlyEnrollmentPremiumCents < monthlyMaxAssistanceCents ? monthlyEnrollmentPremiumCents : monthlyMaxAssistanceCents`.
     - `allowedPtcCents = monthlyAllowedPtcCents * BigInt(coverageMonths)`.
8. **APTC Reconciliation (Form 8962 Lines 24–27 — 2026 Uncapped Repayment)**:
   - If `allowedPtcCents >= annualAptcPaidCents`:
     - `additionalRefundablePtcCents = allowedPtcCents - annualAptcPaidCents` (Form 8962 Line 26 → Schedule 3, Line 9; reduces tax owed or increases refund depending on overall Form 1040 return).
     - `excessAptcRepaymentCents = 0n`.
   - Else (`annualAptcPaidCents > allowedPtcCents`):
     - `additionalRefundablePtcCents = 0n`.
     - `excessAptcRepaymentCents = annualAptcPaidCents - allowedPtcCents` (Form 8962 Line 27 → Schedule 2, Line 1a — **100% uncapped**).
   - `netAnnualPremiumOutOfPocketCents = annualEnrollmentCents - allowedPtcCents`.
9. **Cliff Value Counterfactual (`at400FplAllowedPtcCents`)**:
   - When non-income eligibility gates pass (eligible QHP, not dependent, no other MEC, valid filing status/SEP), computes exact allowed PTC at `MAGI = cliffThreshold400Cents` (`Line 5 = 400%`, `applicableFigure = 0.0996`), quantifying the exact subsidy at stake across the `400%` FPL cliff. When a non-income disqualifier applies (e.g., Catastrophic, MFS without Exception 2), counterfactual is `$0.00`.

### 3.3 Eligibility, Exceptions & Exclusions

- **ACA Modified AGI (`IRC § 36B(d)(2)(B)`, Form 8962 Worksheets 1-1 & 1-2)**: AGI (`Form 1040 Line 11a`) + tax-exempt interest (`Line 2a`) + excluded foreign earned income/housing (`Form 2555`) + nontaxable Social Security (`Line 6a - Line 6b`), plus MAGI of dependents required to file. Verified additional deductible Traditional IRA, HSA (net of employer contributions), and pre-tax 401(k)/403(b)/457(b)/Solo 401(k) contributions reduce ACA MAGI dollar-for-dollar subject to statutory deductibility/contribution limits.
- **Employer-Sponsored Coverage Affordability & Enrollment (`IRC § 36B(c)(2)(C)`, IRS Pub. 974)**: Actual *enrollment* in MEC-qualifying employer coverage disqualifies PTC for those months even if the plan is unaffordable or lacks minimum value. An *offer* of employer coverage disqualifies an employee only if the plan provides **minimum value** AND employee self-only cost `≤ 9.96%` of household MAGI; family-member affordability is tested separately using **family coverage** required contribution `≤ 9.96%` of household MAGI. Under the **Marketplace affordability safe harbor**, if accurate employer-offer data was given to the Marketplace and the Marketplace determined APTC eligibility, the offer does not retroactively disqualify PTC for those months. Mixed-eligibility households exclude only the MEC-eligible spouse/dependent (e.g., Medicare or enrolled TRICARE) from the coverage family while the remaining member may enroll in a Self-Only QHP (`$10,600` MOOP).
- **Married Filing Separately Exception 2**: Requires (1) living apart at filing, (2) inability to file jointly due to domestic abuse or spousal abandonment, (3) checking Form 8962 Line A, and (4) NOT having used Exception 2 for **3 consecutive prior years (`2023–2025`)**.
- **Exclusions**: Part IV multi-tax-family policy allocations (divorce or shared spousal policies), Part V Year-of-Marriage alternative calculation, `IRC § 162(l)` self-employed health insurance deduction circularity, QSEHRA/ICHRA monthly adjustments, state-funded exchange subsidies, non-uniform month-by-month Form 1095-A schedules or mid-year plan switches, and `P.L. 119-21 § 71301` (effective `2027+`).

---

## 4. Independent Ground-Truth Spot Checks（13 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text (`Rev. Proc. 2025-25`, `2026 Form 8962 & Instructions`, `P.L. 119-21`, `90 Fed. Reg. 5917`) BEFORE coding (all cases assume `claimableAsDependent = false`, `hasOtherMec = false`, `incomeBasedSepWithoutQle = false`, `planTier = 'silver'` unless otherwise stated):

1. **Case 1 (Single, Contiguous US, Exact `400.00%` FPL Boundary — Eligible)**: `region = contiguous`, `familySize = 1` (`FPL = $15,650`, `400% = $62,600`), `filingStatus = single`, `MAGI = $62,600.00`, `coverageMonths = 12`, `monthlyEnroll = $900.00` (`$10,800/yr`), `monthlySLCSP = $950.00` (`$11,400/yr`), `annualAPTC = $4,800.00` → `Line 5 = 400%`, `Line 7 = 0.0996`, `Line 8a = $6,235.00`, `Line 8b = $520.00`, Allowed PTC = **`$5,165.00`**, Additional Refundable PTC (Line 26) = **`$365.00`**, Excess APTC Repayment = **`$0.00`**, Net Annual Premium OOP = **`$5,635.00`**.
2. **Case 2 (Single, Contiguous US, `$1.00` Over the 400% FPL Hard Cliff — `$5,165` Loss & Uncapped Repayment)**: Identical to Case 1 except `MAGI = $62,601.00` → `Line 5 = 401%` (`over_400_fpl_cliff`), Allowed PTC = **`$0.00`**, Additional Refundable PTC = **`$0.00`**, **100% Uncapped Excess APTC Repayment (Line 27)** = **`$4,800.00`**, Net Annual Premium OOP = **`$10,800.00`**.
3. **Case 3 (Married Couple, Contiguous US, Cliff Rescue via `$3,500` Verified Additional Pre-Tax Deduction)**: `region = contiguous`, `familySize = 2` (`FPL = $21,150`, `400% = $84,600`), `filingStatus = mfj`, `MAGI = $88,000.00`, `plannedMagiReduction = $3,500.00` (verified additional deductible IRA/HSA, `$100` buffer past `$3,400` minimum) → Effective MAGI = **`$84,500.00`**, `Line 5 = 399%`, `Line 7 = 0.0996`, `Line 8a = $8,416.00`, `Line 8b = $701.00`; with `monthlyEnroll = $1,800` (`$21,600/yr`), `monthlySLCSP = $2,000` (`$24,000/yr`), `annualAPTC = $12,000.00` → Allowed PTC = **`$15,584.00`**, Additional Refundable PTC = **`$3,584.00`**, Repayment = **`$0.00`**.
4. **Case 4 (Family of 4, Contiguous US, Mid-Band `225%` FPL — 2026 Uncapped Excess APTC Repayment)**: `region = contiguous`, `familySize = 4` (`FPL = $32,150`, `400% = $128,600`), `filingStatus = mfj`, `MAGI = $72,500.00`, `coverageMonths = 12`, `monthlyEnroll = $1,600` (`$19,200/yr`), `monthlySLCSP = $1,850` (`$22,200/yr`), `annualAPTC = $18,000.00` → `Line 5 = 225%`, `Line 7 = 0.0752`, `Line 8a = $5,452.00`, `Line 8b = $454.00`, Allowed PTC = **`$16,748.00`**, **100% Uncapped Excess APTC Repayment** = **`$1,252.00`**, Net Annual Premium OOP = **`$2,452.00`**.
5. **Case 5 (Alaska Family of 2 — Also Models Mid-Year CA→AK Higher-FPL Rule, `175%` Tie-Break `0.0540`)**: `region = alaska`, `familySize = 2` (`FPL = $26,430`, `400% = $105,720`), `filingStatus = mfj`, `MAGI = $46,300.00`, `coverageMonths = 12`, `monthlyEnroll = $1,900` (`$22,800/yr`), `monthlySLCSP = $2,100` (`$25,200/yr`), `annualAPTC = $22,000.00` → `Line 5 = 175%`, `Line 7 = 0.0540`, `Line 8a = $2,500.00`, `Line 8b = $208.00`, Allowed PTC = **`$22,700.00`**, Additional Refundable PTC = **`$700.00`**, Net Annual Premium OOP = **`$100.00`**.
6. **Case 6 (Hawaii Single, `136%` FPL `0.0333` + Bronze Enrollment Premium Cap & HSA-Compatible, No Other MEC)**: `region = hawaii`, `familySize = 1` (`FPL = $17,990`), `filingStatus = single`, `planTier = bronze` (`hsaPlanCompatible = true`), `MAGI = $24,500.00`, `coverageMonths = 12`, `monthlyEnroll = $420` (`$5,040/yr`), `monthlySLCSP = $750` (`$9,000/yr`), `annualAPTC = $4,800.00` → `Line 5 = 136%`, `Line 7 = 0.0333`, `Line 8a = $816.00`, `Line 8b = $68.00`, Allowed PTC capped at enrollment = **`$5,040.00`**, Additional Refundable PTC = **`$240.00`**, Net Annual Premium OOP = **`$0.00`**.
7. **Case 7 (Partial-Year Uniform Coverage `7 Months`, Lines 12–23 Monthly Calculation)**: `region = contiguous`, `familySize = 1` (`FPL = $15,650`), `filingStatus = single`, `MAGI = $31,300.00` (`200%`), `coverageMonths = 7`, `monthlyEnroll = $600`, `monthlySLCSP = $650`, `annualAPTC = $3,000.00` → `Line 5 = 200%`, `Line 7 = 0.0660`, `Line 8a = $2,066.00`, `Line 8b = $172.00`, Allowed PTC = `7 × ($650 - $172)` = **`$3,346.00`**, Additional Refundable PTC = **`$346.00`**, Net Annual Premium OOP = **`$854.00`**.
8. **Case 8 (`<100%` FPL `89%`, Marketplace Safe Harbor Eligible vs No Safe Harbor Ineligible)**: `region = contiguous`, `familySize = 1` (`FPL = $15,650`), `filingStatus = single`, `MAGI = $14,000.00` (`Line 5 = 89%`), `coverageMonths = 12`, `monthlyEnroll = $600` (`$7,200/yr`), `monthlySLCSP = $650` (`$7,800/yr`):
   - **8a (`below100SafeHarbor = true`, `annualAPTC = $7,200.00`)**: Eligible → `Line 7 = 0.0210`, `Line 8a = $294.00`, `Line 8b = $25.00`, Allowed PTC = **`$7,200.00`**, Repayment = **`$0.00`**, Net OOP = **`$0.00`**.
   - **8b (`below100SafeHarbor = false`, `annualAPTC = $0.00`)**: Ineligible (`below_100_fpl`) → Allowed PTC = **`$0.00`**, Net OOP = **`$7,200.00`**.
9. **Case 9 (Married Filing Separately Without Exception 2, Single-Tax-Family Policy — Uncapped Repayment)**: `region = contiguous`, `familySize = 1` (`FPL = $15,650`), `filingStatus = mfs_no_exception` (policy covers taxpayer's tax family only, no Part IV spousal split), `MAGI = $45,000.00` (`Line 5 = 287%`), `coverageMonths = 12`, `monthlyEnroll = $700` (`$8,400/yr`), `monthlySLCSP = $750` (`$9,000/yr`), `annualAPTC = $3,600.00` → Ineligible (`mfs_no_exception`), Allowed PTC = **`$0.00`**, **100% Uncapped Excess APTC Repayment** = **`$3,600.00`**, Net OOP = **`$8,400.00`**.
10. **Case 10 (Statutory `132% → 133%` Discontinuous Jump — `0.0210 → 0.0314`)**: `region = contiguous`, `familySize = 1` (`FPL = $15,650`), `filingStatus = single`, `coverageMonths = 12`, `monthlyEnroll = $600`, `monthlySLCSP = $650`, `annualAPTC = $7,000.00`:
    - At `MAGI = $20,814.00` (`132.996%` → truncated **`132%`**): `Line 7 = 0.0210`, `Line 8a = round($437.094) = $437.00`, Allowed PTC = `min($7,200, $7,800 - $437) = $7,200.00`.
    - At `MAGI = $20,815.00` (`133.003%` → truncated **`133%`**): `Line 7 = 0.0314`, `Line 8a = round($653.591) = $654.00`, Allowed PTC = `min($7,200, $7,800 - $654) = $7,146.00` (a `+$217.00` contribution jump from `$1` of MAGI!).
11. **Case 11 (`99%` FPL Without Safe Harbor + APTC Paid — Full Uncapped Repayment)**: `region = contiguous`, `familySize = 1`, `MAGI = $15,500.00` (`Line 5 = 99%`), `below100SafeHarbor = false`, `coverageMonths = 12`, `monthlyEnroll = $600`, `monthlySLCSP = $650`, `annualAPTC = $6,000.00` → Ineligible (`below_100_fpl`), Allowed PTC = **`$0.00`**, **100% Uncapped Excess APTC Repayment** = **`$6,000.00`**.
12. **Case 12 (MFS Exception 2 Eligible vs 3-Consecutive-Year Limit Ineligible)**: `region = contiguous`, `familySize = 1`, `filingStatus = mfs_exception2`, `MAGI = $31,300.00` (`200%`), `coverageMonths = 12`, `monthlyEnroll = $600`, `monthlySLCSP = $650`, `annualAPTC = $4,800.00`:
    - `mfsException2Prior3Years = false` → Eligible (`Line 7 = 0.0660`, `Line 8a = $2,066.00`), Allowed PTC = **`$5,734.00`**, Additional Refundable PTC = **`$934.00`**.
    - `mfsException2Prior3Years = true` (already used `2023–2025`) → Ineligible (`mfs_exception2_3yr_limit`), Allowed PTC = **`$0.00`**, **100% Uncapped Repayment** = **`$4,800.00`**.
13. **Case 13 (Catastrophic Plan at `200%` FPL — HSA-Compatible HDHP in 2026, But PTC-Ineligible)**: `region = contiguous`, `familySize = 1`, `planTier = catastrophic`, `MAGI = $31,300.00` (`200%`), `coverageMonths = 12`, `monthlyEnroll = $350`, `monthlySLCSP = $650`, `annualAPTC = $1,200.00` → `hsaPlanCompatible = true` (`P.L. 119-21 § 71307`), `isEligible = false` (`catastrophic_not_ptc_eligible`), Allowed PTC = **`$0.00`**, **100% Uncapped Repayment** = **`$1,200.00`**, Net OOP = **`$4,200.00`**.

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Codex R1 Jury 2.1 (`84/100`, 0 P0 / 4 P1 / 8 P2) fixes: decoupled MOOP from `familySize` via explicit `coverageType` (`self_only` `$10,600` vs `family` `$21,200`), clarified Pub. 974 employer MEC enrollment vs offer & mixed coverage-family scope, completed `<100%` FPL safe harbor wording (`100%–400%` & applicable taxpayer) | `verified-enacted-in-force` | S2, S5, S8 | Updated `docs/LAW-SPEC.md`, `descriptor.json`, `calc.js`, `app.js`, `locales.js`, Oracles & `verify.mjs` |
