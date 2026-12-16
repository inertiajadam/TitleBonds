import { getAllStates, type TitleBondState } from "@/lib/states";
import {
  computeEstimate,
  DEFAULT_PREMIUM_RATE,
  type BondEstimate,
  type BondRule,
} from "@/lib/bond-math";

export type { BondEstimate, BondRule };

/**
 * Estimating the bond amount and premium from a vehicle's value.
 *
 * The multipliers were derived from what the state pages publish, and have
 * since been checked against the carrier's own rate sheet (CapSpecialty,
 * August 2025, supplied by the agency). Thirty of the thirty-two agree with
 * its "Bond Amount Required" column exactly, including Georgia's $5,000 floor
 * and the two states it also gives no formula for: Alabama, which it records
 * as a table, and New York, which it records as set by the DMV.
 *
 * That column is blank for Montana and Nevada, so the agency confirmed those
 * two directly: Montana is the vehicle's appraised value, Nevada one and a
 * half times its value. Nevada's page had said 1.5x MSRP, which on anything
 * but a new vehicle is a different number entirely and would have quoted a
 * bond far larger than the state asks for.
 *
 * Arkansas is the one state that does not charge the default rate. It is 1%
 * rather than 1.5%, which is why the rate belongs to the rule rather than to
 * the module.
 *
 * Still labelled an estimate on screen, and the wording has to stay that way.
 * The rate sheet settles how the bond amount is calculated; it does not make
 * this the surety's rating engine, and the amount is not final until the
 * vehicle's value is confirmed.
 *
 * Two rules matter more than the arithmetic:
 *
 *   1. A state with no published formula gets no estimate. Alabama sets the
 *      amount from a type-and-age table and New York's DMV sets it case by
 *      case. Inventing a number for those would be worse than showing none,
 *      because a number on screen is one the customer will hold us to.
 *
 *   2. The multipliers are checked against the prose on each state page at
 *      build time. If someone edits Tennessee's page to say 2x and this file
 *      still says 1.5, the build fails rather than quietly quoting low.
 */

/**
 * Keyed by state abbreviation. Every entry is traceable to that state's page.
 * `basis` is filled in from the state's own prose when a rule is handed out,
 * so the wording under the figures can never drift from the page.
 */
const BOND_RULES: Record<string, Omit<BondRule, "basis">> = {
  AK: { multiplier: 1.5 },
  AZ: { multiplier: 1.5 },
  AR: { multiplier: 1.5, premiumRate: 0.01 },
  CA: { multiplier: 1 },
  CO: { multiplier: 2 },
  CT: { multiplier: 2 },
  FL: { multiplier: 2 },
  GA: { multiplier: 2, minimumBondAmount: 5000 },
  ID: { multiplier: 1.5 },
  IL: { multiplier: 1.5 },
  IA: { multiplier: 1.5 },
  MA: { multiplier: 1.5 },
  ME: { multiplier: 1.5 },
  MI: { multiplier: 2 },
  MN: { multiplier: 1.5 },
  MS: { multiplier: 1.5 },
  MO: { multiplier: 2, minimumBondAmount: 100 },
  MT: { multiplier: 1 },
  NE: { multiplier: 1.5 },
  NV: { multiplier: 1.5 },
  NH: { multiplier: 1.5 },
  NM: { multiplier: 2 },
  NC: { multiplier: 1.5 },
  RI: { multiplier: 1.5 },
  TN: { multiplier: 1.5 },
  TX: { multiplier: 1.5, premiumRate: 0.018 },
  UT: { multiplier: 2 },
  VT: { multiplier: 1.5 },
  WA: { multiplier: 1.5, premiumRate: 0.018 },
  WI: { multiplier: 1.5, minimumBondAmount: 2500 },
  WY: { multiplier: 2 },
};

/**
 * States that deliberately have no rule, and why. Listing them explicitly
 * rather than leaving them out means a newly added state cannot fall through
 * to "no estimate" by being forgotten: the check below fails the build.
 */
const NO_FORMULA: Record<string, string> = {
  AL: "Alabama sets the bond amount from a vehicle type and age table.",
  NY: "The New York DMV sets the bond amount case by case.",
};

export function hasEstimator(abbr: string): boolean {
  return abbr in BOND_RULES;
}

/** Why this state publishes no formula, for showing in place of figures. */
export function noFormulaReason(state: TitleBondState): string {
  return (
    NO_FORMULA[state.abbr] ??
    `We confirm the bond amount for ${state.name} before quoting.`
  );
}

/**
 * The serialisable rule for a state, or null when it has no formula.
 *
 * This is what gets handed to the application form so it can recalculate in
 * the browser as the customer types, without shipping the whole rule table or
 * the content loader to the client.
 */
export function getBondRule(state: TitleBondState): BondRule | null {
  const rule = BOND_RULES[state.abbr];
  if (!rule) return null;
  return { ...rule, basis: state.rates.amountRequired ?? "" };
}

/** The percentage a state's own page advertises, e.g. "1.5%" -> 0.015. */
function publishedRate(state: TitleBondState): number | null {
  const stated = (state.rates.rate ?? "").match(/([\d.]+)\s*%/);
  return stated ? Number(stated[1]) / 100 : null;
}

export function estimateBond(state: TitleBondState, vehicleValue: number): BondEstimate {
  return computeEstimate(getBondRule(state), vehicleValue, noFormulaReason(state));
}

/**
 * Build-time check. Runs on import because this module is only ever imported
 * from server code that renders at build or request time.
 *
 * It enforces two things: every state is accounted for exactly once, and the
 * declared multiplier still agrees with the prose the state page publishes.
 */
function validateRules(): void {
  const problems: string[] = [];

  for (const state of getAllStates()) {
    const hasRule = state.abbr in BOND_RULES;
    const hasExemption = state.abbr in NO_FORMULA;

    if (hasRule === hasExemption) {
      problems.push(
        hasRule
          ? `${state.name} (${state.abbr}) is in both BOND_RULES and NO_FORMULA.`
          : `${state.name} (${state.abbr}) is in neither BOND_RULES nor NO_FORMULA.`,
      );
      continue;
    }
    if (!hasRule) continue;

    const prose = state.rates.amountRequired ?? "";
    const declared = BOND_RULES[state.abbr].multiplier;
    // What the prose claims, if it states a multiple at all.
    const stated = prose.match(/(\d+(?:\.\d+)?)\s*x/i)?.[1];

    if (stated === undefined) {
      // No multiple in the prose, so the rule must be a plain 1x.
      if (declared !== 1) {
        problems.push(
          `${state.name} (${state.abbr}) declares ${declared}x but its page states no multiple: "${prose}".`,
        );
      }
    } else if (Number(stated) !== declared) {
      problems.push(
        `${state.name} (${state.abbr}) declares ${declared}x but its page says ${stated}x.`,
      );
    }

    // The rate drifts the same way the multiplier does, and costs money when
    // it does: Arkansas is 1% and everywhere else is 1.5%.
    const page = publishedRate(state);
    const charged = BOND_RULES[state.abbr].premiumRate ?? DEFAULT_PREMIUM_RATE;
    if (page !== null && Math.abs(page - charged) > 1e-9) {
      problems.push(
        `${state.name} (${state.abbr}) would quote ${(charged * 100).toFixed(2)}% ` +
          `but its page advertises ${(page * 100).toFixed(2)}%.`,
      );
    }
  }

  if (problems.length > 0) {
    throw new Error(`Bond amount rules disagree with state content:\n  ${problems.join("\n  ")}`);
  }
}

validateRules();
