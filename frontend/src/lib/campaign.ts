/** Which campaign brought the visitor here. Kept for the visit, because few people enroll at once. */

const names = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const storageKey = "instaviv-campaign";

export type Campaign = Partial<Record<(typeof names)[number], string>>;

let remembered = "";

function read(search: string): Campaign {
  const params = new URLSearchParams(search);
  return Object.fromEntries(
    names.flatMap((name) => {
      const value = params.get(name)?.trim();
      return value ? [[name, value]] : [];
    }),
  );
}

/** Takes the campaign from an address and returns it. An address without one changes nothing. */
export function rememberCampaign(search = ""): Campaign | null {
  const campaign = read(search);
  if (Object.keys(campaign).length === 0) return null;
  remembered = new URLSearchParams(campaign).toString();
  try {
    sessionStorage.setItem(storageKey, remembered);
  } catch {
    // Some in-app browsers block storage. Then it lasts until the page is reloaded.
  }
  return campaign;
}

export function currentCampaign(): Campaign {
  try {
    remembered ||= sessionStorage.getItem(storageKey) ?? "";
  } catch {
    // Storage is blocked, see above.
  }
  return read(remembered);
}
