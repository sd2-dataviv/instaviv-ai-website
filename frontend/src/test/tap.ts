import { fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

/** Chrome gives the focus to the button or the answer that is tapped. */
async function inChrome(element: HTMLElement) {
  await userEvent.setup({ delay: null }).click(element);
}

/** Safari gives it to the nearest ancestor that can have it. On our pages that is `<main>`. */
function inSafari(element: HTMLElement) {
  const area = element.parentElement?.closest<HTMLElement>("[tabindex]");
  if (area) area.focus();
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  fireEvent.click(element);
}

export const tap = { Chrome: inChrome, Safari: inSafari } as const;
export const browsers = Object.keys(tap) as (keyof typeof tap)[];
