'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "us-aca-cliff",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "US",
    "jurisdiction": "United States",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2026-12-31",
    "authority": "IRS / HHS / CMS / U.S. Congress — IRC § 36B, P.L. 119-21 (§§ 71302, 71304, 71305, 71307), IRS Rev. Proc. 2025-25, 2026 Form 8962 & Instructions, 90 Fed. Reg. 5917 (2025 HHS FPL), 90 Fed. Reg. 27074 (2026 CMS MOOP), IRS Rev. Proc. 2025-19, Notice 2025-67, Notice 2026-5",
    "officialUrl": "https://www.irs.gov/pub/irs-drop/rp-25-25.pdf",
    "checkedAt": "2026-12-30",
    "timeZone": "America/New_York",
    "sources": [
      "irs.gov — Rev. Proc. 2025-25 (2026 Applicable Percentage Table 2.10%–9.96% under IRC § 36B(b)(3)(A)(i); 9.96% employer affordability threshold).",
      "irs.gov — 2026 Form 8962 (Final, Lines 28–29 Reserved) & 2026 Instructions for Form 8962 (Draft 2026-10-20: Tables 1-1/1-2/1-3, Worksheet 2 truncation & 401% cliff, 169-entry Table 2, uncapped Line 27 repayment).",
      "govinfo.gov — Public Law 119-21 (139 Stat. 322–326, enacted 2025-07-04): § 71302 (<100% lawfully-present repeal), § 71304 (income-based SEP disallowance), § 71305 (APTC repayment cap elimination), § 71307 (Bronze/Catastrophic HSA eligibility).",
      "federalregister.gov & healthcare.gov — 2025 HHS Poverty Guidelines (90 Fed. Reg. 5917, used for 2026 ACA coverage); 2026 CMS in-network EHB MOOP ($10,600 / $21,200, 90 Fed. Reg. 27074); IRS Rev. Proc. 2025-19, Notice 2025-67, Notice 2026-5."
    ],
    "exclusions": [
      "Excludes Part IV multi-tax-family policy allocations (divorce or MFS shared spousal policies), Part V Year-of-Marriage alternative calculation, IRC § 162(l) self-employed health insurance deduction circularity, QSEHRA/ICHRA monthly adjustments, and state-funded exchange subsidies.",
      "Excludes non-uniform month-by-month Form 1095-A schedules or mid-year plan switches with differing monthly premiums (Line 11 applies only when all 12 months have identical Col A & Col B amounts; partial-year 1–11 months assumes uniform covered months).",
      "Excludes P.L. 119-21 § 71301 (effective tax years after 2026-12-31, not applicable to 2026)."
    ],
    "assumptions": [
      "All monetary arithmetic uses exact BigInt integer USD cents (zero IEEE-754 floats) with Form 8962 Worksheet 2 truncation on Line 5 and half-up whole-dollar rounding on Lines 8a & 8b.",
      "Monthly enrollment and SLCSP inputs represent adjusted qualifying Form 1095-A Col A (paid EHB portion) and Col B (corrected applicable SLCSP for the PTC coverage family).",
      "Planned MAGI reduction represents verified additional deductible above-the-line contributions (e.g., deductible Traditional IRA, HSA net of employer contributions, pre-tax 401(k)) not yet subtracted from household MAGI."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "us-aca-ptc-cliff-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "us2026"
    }
  ],
  "format": {
    "currency": "USD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "region",
      "type": "enum",
      "options": [
        "contiguous",
        "alaska",
        "hawaii"
      ],
      "default": "contiguous",
      "privacy": "public",
      "required": true
    },
    {
      "id": "familySize",
      "type": "integer",
      "min": "1",
      "max": "20",
      "default": "1",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "filingStatus",
      "type": "enum",
      "options": [
        "single",
        "mfj",
        "hoh",
        "qss",
        "mfs_no_exception",
        "mfs_exception2"
      ],
      "default": "single",
      "privacy": "private",
      "required": true
    },
    {
      "id": "mfsException2Prior3Years",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "planTier",
      "type": "enum",
      "options": [
        "bronze",
        "silver",
        "gold",
        "platinum",
        "catastrophic",
        "off_exchange_or_non_qhp"
      ],
      "default": "silver",
      "privacy": "private",
      "required": true
    },
    {
      "id": "coverageType",
      "type": "enum",
      "options": [
        "self_only",
        "family"
      ],
      "default": "self_only",
      "privacy": "private",
      "required": true
    },
    {
      "id": "claimableAsDependent",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "hasOtherMec",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "incomeBasedSepWithoutQle",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "below100SafeHarbor",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "householdMagiUsd",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "62601.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "plannedMagiReductionUsd",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "coverageMonths",
      "type": "integer",
      "min": "1",
      "max": "12",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyEnrollmentPremiumUsd",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "900.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlySlcspPremiumUsd",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "950.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualAptcPaidUsd",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "4800.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "singleOverCliff2026",
      "kind": "official",
      "values": {
        "region": "contiguous",
        "familySize": "1",
        "filingStatus": "single",
        "mfsException2Prior3Years": "0",
        "planTier": "silver",
        "coverageType": "self_only",
        "claimableAsDependent": "0",
        "hasOtherMec": "0",
        "incomeBasedSepWithoutQle": "0",
        "below100SafeHarbor": "0",
        "householdMagiUsd": "62601.00",
        "plannedMagiReductionUsd": "0.00",
        "coverageMonths": "12",
        "monthlyEnrollmentPremiumUsd": "900.00",
        "monthlySlcspPremiumUsd": "950.00",
        "annualAptcPaidUsd": "4800.00"
      }
    },
    {
      "id": "coupleCliffRescue2026",
      "kind": "official",
      "values": {
        "region": "contiguous",
        "familySize": "2",
        "filingStatus": "mfj",
        "mfsException2Prior3Years": "0",
        "planTier": "silver",
        "coverageType": "family",
        "claimableAsDependent": "0",
        "hasOtherMec": "0",
        "incomeBasedSepWithoutQle": "0",
        "below100SafeHarbor": "0",
        "householdMagiUsd": "88000.00",
        "plannedMagiReductionUsd": "3500.00",
        "coverageMonths": "12",
        "monthlyEnrollmentPremiumUsd": "1800.00",
        "monthlySlcspPremiumUsd": "2000.00",
        "annualAptcPaidUsd": "12000.00"
      }
    },
    {
      "id": "familyUncappedRepay2026",
      "kind": "official",
      "values": {
        "region": "contiguous",
        "familySize": "4",
        "filingStatus": "mfj",
        "mfsException2Prior3Years": "0",
        "planTier": "silver",
        "coverageType": "family",
        "claimableAsDependent": "0",
        "hasOtherMec": "0",
        "incomeBasedSepWithoutQle": "0",
        "below100SafeHarbor": "0",
        "householdMagiUsd": "72500.00",
        "plannedMagiReductionUsd": "0.00",
        "coverageMonths": "12",
        "monthlyEnrollmentPremiumUsd": "1600.00",
        "monthlySlcspPremiumUsd": "1850.00",
        "annualAptcPaidUsd": "18000.00"
      }
    },
    {
      "id": "alaskaCouple175Fpl2026",
      "kind": "official",
      "values": {
        "region": "alaska",
        "familySize": "2",
        "filingStatus": "mfj",
        "mfsException2Prior3Years": "0",
        "planTier": "silver",
        "coverageType": "family",
        "claimableAsDependent": "0",
        "hasOtherMec": "0",
        "incomeBasedSepWithoutQle": "0",
        "below100SafeHarbor": "0",
        "householdMagiUsd": "46300.00",
        "plannedMagiReductionUsd": "0.00",
        "coverageMonths": "12",
        "monthlyEnrollmentPremiumUsd": "1900.00",
        "monthlySlcspPremiumUsd": "2100.00",
        "annualAptcPaidUsd": "22000.00"
      }
    }
  ],
  "params": {
    "us2026": {
      "fplContigBaseCents": "1565000",
      "fplContigAddCents": "550000",
      "fplAlaskaBaseCents": "1955000",
      "fplAlaskaAddCents": "688000",
      "fplHawaiiBaseCents": "1799000",
      "fplHawaiiAddCents": "633000",
      "bpsUnder133": "210",
      "bps133Start": "314",
      "bps133Diff": "105",
      "bps150Start": "419",
      "bps150Diff": "241",
      "bps200Start": "660",
      "bps200Diff": "184",
      "bps250Start": "844",
      "bps250Diff": "152",
      "bps300To400": "996",
      "employerAffordabilityBps": "996",
      "moopSelfCents": "1060000",
      "moopFamilyCents": "2120000",
      "iraLimitUnder50Cents": "750000",
      "iraLimit50PlusCents": "860000",
      "hsaSelfCents": "440000",
      "hsaFamilyCents": "875000",
      "hsaCatchup55Cents": "100000",
      "maxMagiCents": "100000000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "const",
      "value": {
        "int": "0"
      }
    },
    {
      "id": "one",
      "op": "const",
      "value": {
        "int": "1"
      }
    },
    {
      "id": "four",
      "op": "const",
      "value": {
        "int": "4"
      }
    },
    {
      "id": "twelve",
      "op": "const",
      "value": {
        "int": "12"
      }
    },
    {
      "id": "seventeen",
      "op": "const",
      "value": {
        "int": "17"
      }
    },
    {
      "id": "fifty",
      "op": "const",
      "value": {
        "int": "50"
      }
    },
    {
      "id": "hundred",
      "op": "const",
      "value": {
        "int": "100"
      }
    },
    {
      "id": "c133",
      "op": "const",
      "value": {
        "int": "133"
      }
    },
    {
      "id": "c150",
      "op": "const",
      "value": {
        "int": "150"
      }
    },
    {
      "id": "c200",
      "op": "const",
      "value": {
        "int": "200"
      }
    },
    {
      "id": "c250",
      "op": "const",
      "value": {
        "int": "250"
      }
    },
    {
      "id": "c300",
      "op": "const",
      "value": {
        "int": "300"
      }
    },
    {
      "id": "c401",
      "op": "const",
      "value": {
        "int": "401"
      }
    },
    {
      "id": "oneMillion",
      "op": "const",
      "value": {
        "int": "1000000"
      }
    },
    {
      "id": "twelveHundred",
      "op": "const",
      "value": {
        "int": "1200"
      }
    },
    {
      "id": "isSafeHarborOn",
      "op": "logic.eq",
      "args": [
        "$in.below100SafeHarbor",
        "1"
      ]
    },
    {
      "id": "hasAptcPaid",
      "op": "logic.gt",
      "args": [
        "$in.annualAptcPaidUsd",
        "$n.zero"
      ]
    },
    {
      "id": "safeHarborNotOn",
      "op": "logic.not",
      "args": [
        "$n.isSafeHarborOn"
      ]
    },
    {
      "id": "guardSafeHarborBool",
      "op": "logic.or",
      "args": [
        "$n.safeHarborNotOn",
        "$n.hasAptcPaid"
      ]
    },
    {
      "id": "guardSafeHarborNum",
      "op": "logic.if",
      "args": [
        "$n.guardSafeHarborBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardSafeHarbor",
      "op": "round.clamp",
      "args": [
        "$n.guardSafeHarborNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "annualAptcPaidUsd"
    },
    {
      "id": "isMfsEx2",
      "op": "logic.eq",
      "args": [
        "$in.filingStatus",
        "mfs_exception2"
      ]
    },
    {
      "id": "isMfsPrior3",
      "op": "logic.eq",
      "args": [
        "$in.mfsException2Prior3Years",
        "1"
      ]
    },
    {
      "id": "notMfsPrior3",
      "op": "logic.not",
      "args": [
        "$n.isMfsPrior3"
      ]
    },
    {
      "id": "guardMfsPrior3Bool",
      "op": "logic.or",
      "args": [
        "$n.notMfsPrior3",
        "$n.isMfsEx2"
      ]
    },
    {
      "id": "guardMfsPrior3Num",
      "op": "logic.if",
      "args": [
        "$n.guardMfsPrior3Bool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardMfsPrior3",
      "op": "round.clamp",
      "args": [
        "$n.guardMfsPrior3Num"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "mfsException2Prior3Years"
    },
    {
      "id": "guardRedLeMagiBool",
      "op": "logic.lte",
      "args": [
        "$in.plannedMagiReductionUsd",
        "$in.householdMagiUsd"
      ]
    },
    {
      "id": "guardRedLeMagiNum",
      "op": "logic.if",
      "args": [
        "$n.guardRedLeMagiBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardRedLeMagi",
      "op": "round.clamp",
      "args": [
        "$n.guardRedLeMagiNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "plannedMagiReductionUsd"
    },
    {
      "id": "isAlaska",
      "op": "logic.eq",
      "args": [
        "$in.region",
        "alaska"
      ]
    },
    {
      "id": "isHawaii",
      "op": "logic.eq",
      "args": [
        "$in.region",
        "hawaii"
      ]
    },
    {
      "id": "fplBaseH",
      "op": "logic.if",
      "args": [
        "$n.isHawaii",
        "$p.fplHawaiiBaseCents",
        "$p.fplContigBaseCents"
      ]
    },
    {
      "id": "fplBaseFinal",
      "op": "logic.if",
      "args": [
        "$n.isAlaska",
        "$p.fplAlaskaBaseCents",
        "$n.fplBaseH"
      ]
    },
    {
      "id": "fplAddH",
      "op": "logic.if",
      "args": [
        "$n.isHawaii",
        "$p.fplHawaiiAddCents",
        "$p.fplContigAddCents"
      ]
    },
    {
      "id": "fplAddFinal",
      "op": "logic.if",
      "args": [
        "$n.isAlaska",
        "$p.fplAlaskaAddCents",
        "$n.fplAddH"
      ]
    },
    {
      "id": "extraPersons",
      "op": "math.sub",
      "args": [
        "$in.familySize",
        "$n.one"
      ]
    },
    {
      "id": "fplExtraCents",
      "op": "math.mul",
      "args": [
        "$n.extraPersons",
        "$n.fplAddFinal"
      ]
    },
    {
      "id": "fplCents",
      "op": "math.add",
      "args": [
        "$n.fplBaseFinal",
        "$n.fplExtraCents"
      ],
      "requires": [
        "$n.guardSafeHarbor",
        "$n.guardMfsPrior3",
        "$n.guardRedLeMagi"
      ]
    },
    {
      "id": "cliffThreshold400Cents",
      "op": "math.mul",
      "args": [
        "$n.fplCents",
        "$n.four"
      ]
    },
    {
      "id": "effectiveMagiCents",
      "op": "math.sub",
      "args": [
        "$in.householdMagiUsd",
        "$in.plannedMagiReductionUsd"
      ]
    },
    {
      "id": "isOverCliff",
      "op": "logic.gt",
      "args": [
        "$n.effectiveMagiCents",
        "$n.cliffThreshold400Cents"
      ]
    },
    {
      "id": "fplPctTrunc",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveMagiCents",
        "$n.hundred",
        "$n.fplCents"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "fplPctLine5",
      "op": "logic.if",
      "args": [
        "$n.isOverCliff",
        "$n.c401",
        "$n.fplPctTrunc"
      ]
    },
    {
      "id": "overCliffRaw",
      "op": "math.sub",
      "args": [
        "$n.effectiveMagiCents",
        "$n.cliffThreshold400Cents"
      ]
    },
    {
      "id": "overCliffAmountCents",
      "op": "math.max",
      "args": [
        "$n.overCliffRaw",
        "$n.zero"
      ]
    },
    {
      "id": "headroomRaw",
      "op": "math.sub",
      "args": [
        "$n.cliffThreshold400Cents",
        "$n.effectiveMagiCents"
      ]
    },
    {
      "id": "headroomToCliffCents",
      "op": "math.max",
      "args": [
        "$n.headroomRaw",
        "$n.zero"
      ]
    },
    {
      "id": "isDep",
      "op": "logic.eq",
      "args": [
        "$in.claimableAsDependent",
        "1"
      ]
    },
    {
      "id": "notDep",
      "op": "logic.not",
      "args": [
        "$n.isDep"
      ]
    },
    {
      "id": "isCatastrophic",
      "op": "logic.eq",
      "args": [
        "$in.planTier",
        "catastrophic"
      ]
    },
    {
      "id": "isBronze",
      "op": "logic.eq",
      "args": [
        "$in.planTier",
        "bronze"
      ]
    },
    {
      "id": "isOffEx",
      "op": "logic.eq",
      "args": [
        "$in.planTier",
        "off_exchange_or_non_qhp"
      ]
    },
    {
      "id": "isNonQhp",
      "op": "logic.or",
      "args": [
        "$n.isCatastrophic",
        "$n.isOffEx"
      ]
    },
    {
      "id": "isQhp",
      "op": "logic.not",
      "args": [
        "$n.isNonQhp"
      ]
    },
    {
      "id": "hsaPlanCompatible",
      "op": "logic.or",
      "args": [
        "$n.isBronze",
        "$n.isCatastrophic"
      ]
    },
    {
      "id": "hasMec",
      "op": "logic.eq",
      "args": [
        "$in.hasOtherMec",
        "1"
      ]
    },
    {
      "id": "noMec",
      "op": "logic.not",
      "args": [
        "$n.hasMec"
      ]
    },
    {
      "id": "isBadSep",
      "op": "logic.eq",
      "args": [
        "$in.incomeBasedSepWithoutQle",
        "1"
      ]
    },
    {
      "id": "noBadSep",
      "op": "logic.not",
      "args": [
        "$n.isBadSep"
      ]
    },
    {
      "id": "isMfsNoEx",
      "op": "logic.eq",
      "args": [
        "$in.filingStatus",
        "mfs_no_exception"
      ]
    },
    {
      "id": "isMfsEx2Blocked",
      "op": "logic.and",
      "args": [
        "$n.isMfsEx2",
        "$n.isMfsPrior3"
      ]
    },
    {
      "id": "isMfsBlocked",
      "op": "logic.or",
      "args": [
        "$n.isMfsNoEx",
        "$n.isMfsEx2Blocked"
      ]
    },
    {
      "id": "filingOk",
      "op": "logic.not",
      "args": [
        "$n.isMfsBlocked"
      ]
    },
    {
      "id": "nonIncOk1",
      "op": "logic.and",
      "args": [
        "$n.notDep",
        "$n.isQhp"
      ]
    },
    {
      "id": "nonIncOk2",
      "op": "logic.and",
      "args": [
        "$n.noMec",
        "$n.noBadSep"
      ]
    },
    {
      "id": "nonIncOk3",
      "op": "logic.and",
      "args": [
        "$n.nonIncOk1",
        "$n.nonIncOk2"
      ]
    },
    {
      "id": "nonIncomeEligible",
      "op": "logic.and",
      "args": [
        "$n.nonIncOk3",
        "$n.filingOk"
      ]
    },
    {
      "id": "notOverCliff",
      "op": "logic.not",
      "args": [
        "$n.isOverCliff"
      ]
    },
    {
      "id": "isAtLeast100",
      "op": "logic.gte",
      "args": [
        "$n.fplPctLine5",
        "$n.hundred"
      ]
    },
    {
      "id": "safeHarborValid",
      "op": "logic.and",
      "args": [
        "$n.isSafeHarborOn",
        "$n.hasAptcPaid"
      ]
    },
    {
      "id": "floor100Ok",
      "op": "logic.or",
      "args": [
        "$n.isAtLeast100",
        "$n.safeHarborValid"
      ]
    },
    {
      "id": "incomeEligible",
      "op": "logic.and",
      "args": [
        "$n.notOverCliff",
        "$n.floor100Ok"
      ]
    },
    {
      "id": "isEligible",
      "op": "logic.and",
      "args": [
        "$n.nonIncomeEligible",
        "$n.incomeEligible"
      ]
    },
    {
      "id": "lt133",
      "op": "logic.lt",
      "args": [
        "$n.fplPctLine5",
        "$n.c133"
      ]
    },
    {
      "id": "lt150",
      "op": "logic.lt",
      "args": [
        "$n.fplPctLine5",
        "$n.c150"
      ]
    },
    {
      "id": "lt200",
      "op": "logic.lt",
      "args": [
        "$n.fplPctLine5",
        "$n.c200"
      ]
    },
    {
      "id": "lt250",
      "op": "logic.lt",
      "args": [
        "$n.fplPctLine5",
        "$n.c250"
      ]
    },
    {
      "id": "lt300",
      "op": "logic.lt",
      "args": [
        "$n.fplPctLine5",
        "$n.c300"
      ]
    },
    {
      "id": "off133",
      "op": "math.sub",
      "args": [
        "$n.fplPctLine5",
        "$n.c133"
      ]
    },
    {
      "id": "off133Pos",
      "op": "math.max",
      "args": [
        "$n.off133",
        "$n.zero"
      ]
    },
    {
      "id": "inc133",
      "op": "math.mulDivRound",
      "args": [
        "$n.off133Pos",
        "$p.bps133Diff",
        "$n.seventeen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bps133Val",
      "op": "math.add",
      "args": [
        "$p.bps133Start",
        "$n.inc133"
      ]
    },
    {
      "id": "off150",
      "op": "math.sub",
      "args": [
        "$n.fplPctLine5",
        "$n.c150"
      ]
    },
    {
      "id": "off150Pos",
      "op": "math.max",
      "args": [
        "$n.off150",
        "$n.zero"
      ]
    },
    {
      "id": "inc150",
      "op": "math.mulDivRound",
      "args": [
        "$n.off150Pos",
        "$p.bps150Diff",
        "$n.fifty"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bps150Val",
      "op": "math.add",
      "args": [
        "$p.bps150Start",
        "$n.inc150"
      ]
    },
    {
      "id": "off200",
      "op": "math.sub",
      "args": [
        "$n.fplPctLine5",
        "$n.c200"
      ]
    },
    {
      "id": "off200Pos",
      "op": "math.max",
      "args": [
        "$n.off200",
        "$n.zero"
      ]
    },
    {
      "id": "inc200",
      "op": "math.mulDivRound",
      "args": [
        "$n.off200Pos",
        "$p.bps200Diff",
        "$n.fifty"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bps200Val",
      "op": "math.add",
      "args": [
        "$p.bps200Start",
        "$n.inc200"
      ]
    },
    {
      "id": "off250",
      "op": "math.sub",
      "args": [
        "$n.fplPctLine5",
        "$n.c250"
      ]
    },
    {
      "id": "off250Pos",
      "op": "math.max",
      "args": [
        "$n.off250",
        "$n.zero"
      ]
    },
    {
      "id": "inc250",
      "op": "math.mulDivRound",
      "args": [
        "$n.off250Pos",
        "$p.bps250Diff",
        "$n.fifty"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "bps250Val",
      "op": "math.add",
      "args": [
        "$p.bps250Start",
        "$n.inc250"
      ]
    },
    {
      "id": "bpsUnder133Num",
      "op": "math.add",
      "args": [
        "$p.bpsUnder133",
        "$n.zero"
      ]
    },
    {
      "id": "bps300To400Num",
      "op": "math.add",
      "args": [
        "$p.bps300To400",
        "$n.zero"
      ]
    },
    {
      "id": "bpsStage1",
      "op": "logic.if",
      "args": [
        "$n.lt300",
        "$n.bps250Val",
        "$n.bps300To400Num"
      ]
    },
    {
      "id": "bpsStage2",
      "op": "logic.if",
      "args": [
        "$n.lt250",
        "$n.bps200Val",
        "$n.bpsStage1"
      ]
    },
    {
      "id": "bpsStage3",
      "op": "logic.if",
      "args": [
        "$n.lt200",
        "$n.bps150Val",
        "$n.bpsStage2"
      ]
    },
    {
      "id": "bpsStage4",
      "op": "logic.if",
      "args": [
        "$n.lt150",
        "$n.bps133Val",
        "$n.bpsStage3"
      ]
    },
    {
      "id": "bpsRaw",
      "op": "logic.if",
      "args": [
        "$n.lt133",
        "$n.bpsUnder133Num",
        "$n.bpsStage4"
      ]
    },
    {
      "id": "applicableFigureBps",
      "op": "logic.if",
      "args": [
        "$n.isEligible",
        "$n.bpsRaw",
        "$n.zero"
      ]
    },
    {
      "id": "annContribDollars",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveMagiCents",
        "$n.applicableFigureBps",
        "$n.oneMillion"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "annualContributionCents",
      "op": "math.mul",
      "args": [
        "$n.annContribDollars",
        "$n.hundred"
      ]
    },
    {
      "id": "moContribDollars",
      "op": "math.divRound",
      "args": [
        "$n.annualContributionCents",
        "$n.twelveHundred"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthlyContributionCents",
      "op": "math.mul",
      "args": [
        "$n.moContribDollars",
        "$n.hundred"
      ]
    },
    {
      "id": "annualEnrollmentCents",
      "op": "math.mul",
      "args": [
        "$in.monthlyEnrollmentPremiumUsd",
        "$in.coverageMonths"
      ]
    },
    {
      "id": "annualSlcspCents",
      "op": "math.mul",
      "args": [
        "$in.monthlySlcspPremiumUsd",
        "$in.coverageMonths"
      ]
    },
    {
      "id": "isFullYear",
      "op": "logic.eq",
      "args": [
        "$in.coverageMonths",
        "$n.twelve"
      ]
    },
    {
      "id": "annMaxAssistRaw",
      "op": "math.sub",
      "args": [
        "$n.annualSlcspCents",
        "$n.annualContributionCents"
      ]
    },
    {
      "id": "annMaxAssist",
      "op": "math.max",
      "args": [
        "$n.annMaxAssistRaw",
        "$n.zero"
      ]
    },
    {
      "id": "annAllowedPtc",
      "op": "math.min",
      "args": [
        "$n.annualEnrollmentCents",
        "$n.annMaxAssist"
      ]
    },
    {
      "id": "moMaxAssistRaw",
      "op": "math.sub",
      "args": [
        "$in.monthlySlcspPremiumUsd",
        "$n.monthlyContributionCents"
      ]
    },
    {
      "id": "moMaxAssist",
      "op": "math.max",
      "args": [
        "$n.moMaxAssistRaw",
        "$n.zero"
      ]
    },
    {
      "id": "moAllowedPtc",
      "op": "math.min",
      "args": [
        "$in.monthlyEnrollmentPremiumUsd",
        "$n.moMaxAssist"
      ]
    },
    {
      "id": "partialAllowedPtc",
      "op": "math.mul",
      "args": [
        "$n.moAllowedPtc",
        "$in.coverageMonths"
      ]
    },
    {
      "id": "ptcBeforeGate",
      "op": "logic.if",
      "args": [
        "$n.isFullYear",
        "$n.annAllowedPtc",
        "$n.partialAllowedPtc"
      ]
    },
    {
      "id": "allowedPtcCents",
      "op": "logic.if",
      "args": [
        "$n.isEligible",
        "$n.ptcBeforeGate",
        "$n.zero"
      ]
    },
    {
      "id": "refundRaw",
      "op": "math.sub",
      "args": [
        "$n.allowedPtcCents",
        "$in.annualAptcPaidUsd"
      ]
    },
    {
      "id": "additionalRefundablePtcCents",
      "op": "math.max",
      "args": [
        "$n.refundRaw",
        "$n.zero"
      ]
    },
    {
      "id": "repayRaw",
      "op": "math.sub",
      "args": [
        "$in.annualAptcPaidUsd",
        "$n.allowedPtcCents"
      ]
    },
    {
      "id": "excessAptcRepaymentCents",
      "op": "math.max",
      "args": [
        "$n.repayRaw",
        "$n.zero"
      ]
    },
    {
      "id": "netAnnualPremiumOutOfPocketCents",
      "op": "math.sub",
      "args": [
        "$n.annualEnrollmentCents",
        "$n.allowedPtcCents"
      ]
    },
    {
      "id": "cfAnnContribDollars",
      "op": "math.mulDivRound",
      "args": [
        "$n.cliffThreshold400Cents",
        "$p.bps300To400",
        "$n.oneMillion"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cfAnnContribCents",
      "op": "math.mul",
      "args": [
        "$n.cfAnnContribDollars",
        "$n.hundred"
      ]
    },
    {
      "id": "cfMoContribDollars",
      "op": "math.divRound",
      "args": [
        "$n.cfAnnContribCents",
        "$n.twelveHundred"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cfMoContribCents",
      "op": "math.mul",
      "args": [
        "$n.cfMoContribDollars",
        "$n.hundred"
      ]
    },
    {
      "id": "cfAnnMaxRaw",
      "op": "math.sub",
      "args": [
        "$n.annualSlcspCents",
        "$n.cfAnnContribCents"
      ]
    },
    {
      "id": "cfAnnMax",
      "op": "math.max",
      "args": [
        "$n.cfAnnMaxRaw",
        "$n.zero"
      ]
    },
    {
      "id": "cfAnnPtc",
      "op": "math.min",
      "args": [
        "$n.annualEnrollmentCents",
        "$n.cfAnnMax"
      ]
    },
    {
      "id": "cfMoMaxRaw",
      "op": "math.sub",
      "args": [
        "$in.monthlySlcspPremiumUsd",
        "$n.cfMoContribCents"
      ]
    },
    {
      "id": "cfMoMax",
      "op": "math.max",
      "args": [
        "$n.cfMoMaxRaw",
        "$n.zero"
      ]
    },
    {
      "id": "cfMoPtc",
      "op": "math.min",
      "args": [
        "$in.monthlyEnrollmentPremiumUsd",
        "$n.cfMoMax"
      ]
    },
    {
      "id": "cfPartialPtc",
      "op": "math.mul",
      "args": [
        "$n.cfMoPtc",
        "$in.coverageMonths"
      ]
    },
    {
      "id": "cfPtcRaw",
      "op": "logic.if",
      "args": [
        "$n.isFullYear",
        "$n.cfAnnPtc",
        "$n.cfPartialPtc"
      ]
    },
    {
      "id": "at400FplAllowedPtcCents",
      "op": "logic.if",
      "args": [
        "$n.nonIncomeEligible",
        "$n.cfPtcRaw",
        "$n.zero"
      ]
    },
    {
      "id": "isCliffLossActive",
      "op": "logic.and",
      "args": [
        "$n.nonIncomeEligible",
        "$n.isOverCliff"
      ]
    },
    {
      "id": "cliffLossAmountCents",
      "op": "logic.if",
      "args": [
        "$n.isCliffLossActive",
        "$n.at400FplAllowedPtcCents",
        "$n.zero"
      ]
    },
    {
      "id": "isSelfOnly",
      "op": "logic.eq",
      "args": [
        "$in.coverageType",
        "self_only"
      ]
    },
    {
      "id": "moopSelfNum",
      "op": "math.add",
      "args": [
        "$p.moopSelfCents",
        "$n.zero"
      ]
    },
    {
      "id": "moopFamilyNum",
      "op": "math.add",
      "args": [
        "$p.moopFamilyCents",
        "$n.zero"
      ]
    },
    {
      "id": "moopCeilingCents",
      "op": "logic.if",
      "args": [
        "$n.isSelfOnly",
        "$n.moopSelfNum",
        "$n.moopFamilyNum"
      ]
    }
  ],
  "outputs": [
    {
      "id": "allowedPtcCents",
      "ref": "$n.allowedPtcCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "fplCents",
      "ref": "$n.fplCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "cliffThreshold400Cents",
      "ref": "$n.cliffThreshold400Cents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "effectiveMagiCents",
      "ref": "$n.effectiveMagiCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "fplPctLine5",
      "ref": "$n.fplPctLine5",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "overCliffAmountCents",
      "ref": "$n.overCliffAmountCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "headroomToCliffCents",
      "ref": "$n.headroomToCliffCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "isEligible",
      "ref": "$n.isEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "hsaPlanCompatible",
      "ref": "$n.hsaPlanCompatible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "applicableFigureBps",
      "ref": "$n.applicableFigureBps",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "annualContributionCents",
      "ref": "$n.annualContributionCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "monthlyContributionCents",
      "ref": "$n.monthlyContributionCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualEnrollmentCents",
      "ref": "$n.annualEnrollmentCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualSlcspCents",
      "ref": "$n.annualSlcspCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "additionalRefundablePtcCents",
      "ref": "$n.additionalRefundablePtcCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "excessAptcRepaymentCents",
      "ref": "$n.excessAptcRepaymentCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "netAnnualPremiumOutOfPocketCents",
      "ref": "$n.netAnnualPremiumOutOfPocketCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "at400FplAllowedPtcCents",
      "ref": "$n.at400FplAllowedPtcCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "cliffLossAmountCents",
      "ref": "$n.cliffLossAmountCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "moopCeilingCents",
      "ref": "$n.moopCeilingCents",
      "type": "money",
      "role": "secondary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "allowedPtcCents",
          "excessAptcRepaymentCents",
          "cliffThreshold400Cents",
          "netAnnualPremiumOutOfPocketCents"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "us-01-exact-400-fpl-eligible",
      "us-02-one-dollar-over-cliff-loss",
      "us-03-couple-cliff-rescue-ira-hsa",
      "us-04-family4-225-fpl-uncapped-repay",
      "us-05-alaska-couple-175-tie-break",
      "us-06-hawaii-single-136-bronze-cap",
      "us-07-partial-year-7mo-monthly",
      "us-08-below-100-safe-harbor-eligible",
      "us-09-below-100-no-safe-harbor-ineligible",
      "us-10-mfs-no-exception-uncapped-repay",
      "us-11-132-fpl-pre-jump",
      "us-12-133-fpl-statutory-jump",
      "us-13-99-fpl-no-safe-harbor-repay",
      "us-14-mfs-exception2-eligible",
      "us-15-mfs-exception2-3yr-limit-blocked",
      "us-16-catastrophic-hsa-yes-ptc-zero",
      "us-17-off-exchange-non-qhp-blocked",
      "us-18-claimable-dependent-blocked",
      "us-19-other-mec-blocked",
      "us-20-income-based-sep-disallowed",
      "us-21-exact-one-cent-over-cliff",
      "us-22-exact-one-cent-under-cliff",
      "us-23-149-to-150-bracket-boundary",
      "us-24-199-to-200-bracket-boundary",
      "us-25-249-to-250-bracket-boundary",
      "us-26-299-to-300-flat-996-boundary",
      "us-27-large-family-9-persons-contiguous",
      "us-28-large-family-9-persons-alaska",
      "us-29-large-family-9-persons-hawaii",
      "us-30-zero-income-safe-harbor-full-ptc",
      "us-31-jan1-2026-window-start",
      "us-32-dec31-2026-window-end",
      "us-33-mixed-household-2person-self-only-moop"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
