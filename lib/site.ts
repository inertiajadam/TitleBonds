/**
 * Single source of truth for business details and outbound links.
 *
 * `applyUrl()` is deliberately funnelled through one function, so moving every
 * "Apply Now" between A1 Surety Bonds and the on-site flow is a one-line
 * change. It has been moved both ways already. A1 writes the bond either way
 * and is named in the privacy policy and on the About page.
 */
export const site = {
  name: "The Title Bond Agency",
  shortName: "TitleBonds.us",
  url: "https://titlebonds.us",
  description:
    "Replace a lost, stolen, damaged or defective vehicle title with a certificate of title bond. Rates from 1.5%, no credit check under $50,000, instant issue in every state we write.",
  phone: "(800) 737-4880",
  phoneHref: "tel:+18007374880",
  email: "info@a1suretybonds.com",
  address: {
    street: "2740 N. Mt. Juliet Rd. #13",
    city: "Mt. Juliet",
    region: "TN",
    postalCode: "37122",
    country: "US",
  },
  partner: {
    name: "A1 Surety Bonds",
    url: "https://a1suretybonds.com",
  },
} as const;

/**
 * Who actually underwrites the bond.
 *
 * Named with the agency's permission. It matters to a visitor arriving cold
 * from an ad: "a website will sell you a bond" and "Platte River writes it"
 * are different propositions, and only the second is checkable.
 *
 * Texas is written by a different company in the same group, so this is a
 * lookup rather than a constant. Any state not listed gets the default.
 */
export const carriers = {
  default: "Platte River Insurance Company",
  byState: { TX: "Capitol Indemnity Corporation" } as Record<string, string>,
};

export function carrierFor(stateAbbr: string): string {
  return carriers.byState[stateAbbr] ?? carriers.default;
}

/**
 * Verifiable credentials for the About page.
 *
 * Deliberately empty. Every entry here is a claim a visitor could check and
 * that a regulator could hold the agency to, so none of it can be inferred or
 * approximated — a licence number, a rating or a founding year has to come
 * from the business. The About page renders this section only when it has
 * something true to put in it, rather than showing placeholders.
 *
 * To populate: add entries and they appear. Nothing else changes.
 */
export type Credential = {
  /** e.g. "Licensed in", "Founded", "Better Business Bureau" */
  label: string;
  /** The value exactly as it may be stated publicly. */
  value: string;
  /** Optional page where someone can verify the claim. */
  href?: string;
};

export const credentials: Credential[] = [];

/**
 * A1's bond application for each state, keyed by our state slug.
 *
 * These are the "Apply online" links published on A1's own per-state pages,
 * read from those pages on 16 December 2026 and each confirmed to load the
 * "Start your bond application" form. The second path segment is A1's state
 * id and happens to be alphabetical by postal abbreviation, but the first is
 * an opaque bond-form id with no pattern to it, so the table has to be a
 * table. If A1 renumber a form the link will 404 silently: re-read the
 * per-state pages (each serves a plain-text version at the same URL + ".md")
 * rather than guessing.
 *
 * Paths only, so the host stays in one place.
 */
const partnerApplicationPaths: Record<string, string> = {
  "alabama-title-bond": "/application/index/1635/2",
  "alaska-title-bonds": "/application/index/332/1",
  "arizona-title-bonds": "/application/index/190/4",
  "arkansas-title-bonds": "/application/index/1664/3",
  "california-title-bonds": "/application/index/1641/5",
  "colorado-title-bonds": "/application/index/1643/6",
  "connecticut-title-bonds": "/application/index/1663/7",
  "florida-title-bonds": "/application/index/1331/10",
  "georgia-title-bonds": "/application/index/256/11",
  "idaho-title-bonds": "/application/index/1666/14",
  "illinois-title-bonds": "/application/index/267/15",
  iowa: "/application/index/1665/13",
  "maine-title-bonds": "/application/index/1667/22",
  "massachusetts-title-bonds": "/application/index/8758/20",
  "michigan-title-bonds": "/application/index/1668/23",
  "minnesota-title-bonds": "/application/index/1669/24",
  "mississippi-title-bonds": "/application/index/1671/26",
  missouri: "/application/index/1670/25",
  "montana-title-bonds": "/application/index/1672/27",
  "nebraska-title-bonds": "/application/index/1674/30",
  nevada: "/application/index/8609/34",
  "new-hampshire-title-bonds": "/application/index/8320/31",
  "new-mexico-title-bonds": "/application/index/1675/33",
  "new-york-title-bonds": "/application/index/6905/35",
  "north-carolina-title-bonds": "/application/index/1673/28",
  "rhode-island-title-bonds": "/application/index/1677/40",
  "tennessee-title-bonds": "/application/index/789/43",
  "texas-title-bonds": "/application/index/1384/44",
  "utah-title-bonds": "/application/index/1678/45",
  "vermont-title-bonds": "/application/index/1679/47",
  "washington-title-bonds": "/application/index/869/48",
  "wisconsin-title-bonds": "/application/index/1680/49",
  "wyoming-title-bonds": "/application/index/1681/51",
};

/** Whether a state has an A1 application wired up. The state loader fails the
 *  build on any state that does not, so a new state page cannot ship with an
 *  Apply Now button that drops the visitor on the generic hub. */
export function hasPartnerApplication(stateSlug: string): boolean {
  return stateSlug in partnerApplicationPaths;
}

/**
 * Where an "Apply Now" should send the visitor.
 *
 * Today that is A1 Surety Bonds, who write and issue the bond: straight into
 * that state's application, because the button promises an application and
 * every extra click between the ad and the form costs conversions. Without a
 * state — the header, the homepage hero, the blog and FAQ CTAs — there is no
 * application to pick, so it goes to A1's hub page, which carries their own
 * state picker.
 *
 * The on-site application under /apply is built and working but unlinked;
 * switching back to it means returning this function to `/apply/${slug}` and
 * nothing else.
 */
export function applyUrl(stateSlug?: string): string {
  const path = stateSlug ? partnerApplicationPaths[stateSlug] : undefined;
  return `${site.partner.url}${path ?? "/surety-bonds/certificate-of-title-bonds"}`;
}

export const formattedAddress = `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}`;

/**
 * Whether this deployment is the canonical titlebonds.us site.
 *
 * Preview builds and the project's *.vercel.app URLs serve the same content as
 * production. Letting search engines index them would put a duplicate of the
 * whole site in competition with the real domain, which is the one thing this
 * rebuild exists to protect.
 *
 * `VERCEL_PROJECT_PRODUCTION_URL` is the domain Vercel considers this project's
 * production host. It only equals the canonical host once titlebonds.us is
 * attached as the production domain, so indexing turns itself on at cutover
 * with no flag to remember.
 */
/**
 * True on a production deployment, whatever host it is served from.
 *
 * Analytics keys off this rather than the canonical host so that measurement
 * works before titlebonds.us is attached, while indexing stays gated on
 * isCanonicalHost below. Preview and branch builds still send nothing.
 */
export function isProductionDeployment(): boolean {
  return process.env.VERCEL_ENV === "production";
}

export function isCanonicalHost(): boolean {
  if (process.env.VERCEL_ENV !== "production") return false;
  return process.env.VERCEL_PROJECT_PRODUCTION_URL === new URL(site.url).host;
}
