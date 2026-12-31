import { vi } from "vitest";
import { isLocale } from "@/i18n/config";

/**
 * Stands in for `next/navigation`:
 * `vi.mock("next/navigation", () => import("@/test/navigation"));`
 * After `goTo`, everything that is drawn again learns the new address. With Next.js that includes
 * pages the visitor has left, because it keeps them alive but hidden.
 */
let address = new URL("http://localhost:3000/");

export const usePathname = () => address.pathname;
export const useSearchParams = () => address.searchParams;
export const useSelectedLayoutSegments = () =>
  address.pathname.split("/").filter((segment) => segment && !isLocale(segment));

export const router = { push: vi.fn(), replace: vi.fn() };
export const useRouter = () => router;

export function goTo(path: string): void {
  address = new URL(path, address.origin);
  window.history.replaceState(null, "", address);
}
