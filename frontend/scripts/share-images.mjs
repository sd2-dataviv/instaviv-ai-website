/**
 * Renews the pictures that WhatsApp, Facebook and others show next to a shared link: the top of the
 * home page, without menu and buttons. Run it after a change of the headline or the photo:
 *
 *   npm run dev
 *   node scripts/share-images.mjs http://127.0.0.1:3000 en hi
 */
import { chromium } from "@playwright/test";

const [address, ...locales] = process.argv.slice(2);
if (!address || locales.length === 0)
  throw new Error("Usage: share-images.mjs <address> <locale>…");

const onlyLogoHeadlineAndPhoto = `
  header { position: absolute !important; inset: 1rem 0 auto; background: none !important; border: 0 !important; backdrop-filter: none !important; }
  header a { zoom: 1.4; }
  header nav, header button, header a:not([href="/"], [href="/hi"]), h1 ~ *, nextjs-portal { display: none !important; }
  section:has(h1) { height: 630px; }
  section:has(h1) > div:first-child { padding-top: 11.5rem; }
  section:has(h1) > div:first-child > div { max-width: 31rem; }
  h1 > span { font-size: 4rem; }
  h1 > span + span { font-size: 3.1rem; }
`;

const browser = await chromium.launch();
for (const locale of locales) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: "reduce",
  });
  await page.goto(`${address}/${locale === "en" ? "" : locale}`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: onlyLogoHeadlineAndPhoto });
  await page.screenshot({ path: `public/share-${locale}.jpg`, quality: 85 });
}
await browser.close();
