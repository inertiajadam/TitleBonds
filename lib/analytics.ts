/**
 * Conversion events.
 *
 * Both outcomes happen off this site: the visitor either leaves for the
 * partner's application form or picks up the phone. Both are ordinary link
 * clicks, invisible to analytics unless declared, which is why the property
 * recorded no conversions at all for the twelve months before this was added.
 *
 * Because the Apply Now buttons hand off to A1, the click is the last thing
 * this site can see, so it is the outcome as far as GA4 is concerned and
 * reports APPLY_CLICK. APPLY_START exists for the on-site application under
 * /apply, where the click really is only navigation and the submitted form is
 * the outcome; it is unused while the handoff stands. Reporting the handoff as
 * APPLY_START instead would leave the site CTAs recording no conversions at
 * all, which is the hole this file was written to close.
 */

/** Event names. Mark these as key events in GA4; code cannot do that part. */

/** The outcome: an Apply Now handoff to A1, or a quote form submitted here. */
export const APPLY_CLICK = "apply_click";
/** Intent, not an outcome: do not mark this. Unused while Apply Now hands off
 *  to A1; it belongs to the on-site application under /apply. */
export const APPLY_START = "apply_start";
export const PHONE_CLICK = "phone_click";

/** Where on the page the link was, so a weak CTA can be told from a weak page. */
export type LinkLocation =
  | "header"
  | "footer"
  | "hero"
  | "masthead"
  | "state_cta"
  | "post_cta"
  | "contact"
  | "faq_cta";

type Gtag = (command: "event", name: string, params: Record<string, string>) => void;

/**
 * Send an event if, and only if, analytics actually loaded. It is absent on
 * preview deployments, when the measurement ID is unset, and whenever a
 * blocker gets there first, so every call has to survive that.
 */
export function track(name: string, params: Record<string, string | undefined> = {}) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag !== "function") return;

  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value) clean[key] = value;
  }
  gtag("event", name, clean);
}

/** Attributes a link carries so the delegated listener knows what to report. */
export function trackAttrs(event: string, location: LinkLocation, stateName?: string) {
  return {
    "data-track": event,
    "data-track-location": location,
    ...(stateName ? { "data-track-state": stateName } : {}),
  };
}
