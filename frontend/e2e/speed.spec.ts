import { locales } from "@/i18n/config";
import { localePath, paths } from "@/i18n/paths";
import { expect, test } from "./support/test";

/**
 * Most visitors come from Instagram on a phone, and the requirement asks for less than 2.5 seconds.
 * How long a page takes depends on the computer that runs the tests, so these count what a phone has
 * to load instead. Kilobytes, a fifth above the numbers of December 2026, when the slowest page took
 * 2.2 seconds on an imitated slow phone. The font with the Hindi letters alone has 260.
 */
const limits = { en: 420, hi: 730 };

for (const locale of locales) {
  test(`the first page stays light on a phone, ${locale}`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "Wide screens get a larger picture.");
    const sizes: Promise<{ type: string; kilobytes: number }>[] = [];
    page.on("requestfinished", (request) => {
      const type = request.resourceType();
      sizes.push(
        request
          .sizes()
          .then(({ responseBodySize }) => ({ type, kilobytes: responseBodySize / 1000 })),
      );
    });
    await page.goto(localePath(locale, paths.home), { waitUntil: "networkidle" });

    const loaded = await Promise.all(sizes);
    const sums: Record<string, number> = {};
    for (const { type, kilobytes } of loaded) sums[type] = (sums[type] ?? 0) + kilobytes;
    const total = loaded.reduce((sum, { kilobytes }) => sum + kilobytes, 0);
    expect(total, JSON.stringify(sums)).toBeLessThan(limits[locale]);
    // If nothing was counted, nothing could be too much.
    expect(Object.keys(sums)).toEqual(expect.arrayContaining(["image", "font", "script"]));

    const picture = page.getByRole("main").getByRole("img").first();
    const format = await picture.evaluate(async (image: HTMLImageElement) => {
      const accept = { Accept: "image/avif,image/webp" };
      return (await fetch(image.currentSrc, { headers: accept })).headers.get("Content-Type");
    });
    expect(format).toBe("image/avif");
  });
}
