// E2E for the demo homepage: key scenarios from ux/demo-home.md (S1–S5) and layout guards.
// Uses playwright-core from the studio tools (~/.veon/tools) and the installed Chrome, so nothing is downloaded.
// Usage: node tests/e2e/home.mjs [url]   (default http://localhost:4321/)
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const url = process.argv[2] || "http://localhost:4321/";
const tools = process.env.VEON_TOOLS || path.join(os.homedir(), ".veon", "tools");
const require = createRequire(path.join(tools, "package.json"));
const { chromium } = require("playwright-core");
let executablePath = process.env.CHROME_PATH;
try { executablePath ||= JSON.parse(fs.readFileSync(path.join(os.homedir(), ".veon", "env.json"), "utf8")).chrome_path; } catch {}

let failed = 0;
const ok = (cond, name, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!cond) failed++; };

const browser = await chromium.launch({ executablePath, headless: true });

// 1. Layout: no horizontal scroll and nothing visible past the right edge, 320–1440.
for (const width of [320, 375, 390, 768, 1024, 1280, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest(".visually-hidden, .panel, .future-link__note, astro-dev-toolbar")) continue;
      const b = el.getBoundingClientRect();
      if (b.width && b.height && (b.right > vw + 1 || b.left < -1)) out.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 60));
    }
    return { sw: document.documentElement.scrollWidth, vw, out: out.slice(0, 5) };
  });
  ok(r.sw <= r.vw && r.out.length === 0, `no horizontal overflow at ${width}px`, r.out.join(", "));
  await page.close();
}

// 2. Content rules: H1, section order, allowed links only.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  const h1 = await page.evaluate(() => [...document.querySelectorAll("h1")].map((h) => h.textContent.replace(/\s+/g, " ").trim()));
  ok(h1.length === 1, "exactly one h1");
  ok(h1[0] === "Приватний садок РІО у Львові та Брюховичах", "h1 text", h1[0]);
  const ids = await page.$$eval("main > section", (s) => s.map((x) => x.id).join(","));
  ok(ids === "hero,sadky,formaty,den,spokii,kontakty", "section order", ids);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((x) => x.getAttribute("href")));
  const bad = hrefs.filter((h) => !(/^#[a-z]/.test(h) || /^tel:\+380\d{9}$/.test(h) || h === "mailto:kids.rio2015@gmail.com"
    || h.startsWith("https://www.google.com/maps/search/") || h === "https://www.instagram.com/kids_rio/" || h === "https://www.facebook.com/kids.rio.lviv/"));
  ok(bad.length === 0 && !hrefs.some((h) => h.includes("kids-rio.com.ua")), "only anchors, tel, mailto, maps and confirmed socials", bad.join(" "));
  ok(await page.$$eval('[aria-disabled="true"]', (f) => f.every((x) => !x.hasAttribute("href"))), "FutureLink without href");
  ok(await page.evaluate(() => (document.querySelector('meta[name="robots"]') || {}).content === "noindex"), "noindex");

  // S2 desktop: «Подзвонити» dropdown, outside click closes.
  await page.click(".call-toggle");
  ok(await page.isVisible("#call-panel"), "1440: call panel opens");
  ok((await page.locator("#call-panel a[href^='tel:']").count()) === 3, "1440: three phones in panel");
  await page.mouse.click(300, 600);
  await page.waitForTimeout(300);
  ok(!(await page.isVisible("#call-panel")), "1440: outside click closes panel");

  // S2 1440: the contacts block ends the page with three phones and the e-mail.
  ok((await page.locator("#kontakty a[href^='tel:']").count()) === 3, "1440 S2: three phones in #kontakty");
  ok((await page.locator("#kontakty a[href^='mailto:']").count()) === 1, "1440 S2: e-mail in #kontakty");

  // S4 1440: the Брюховичі plate leads to its card, focus on its heading, phone in the card.
  await page.click('a.hplate__link[href="#sadok-bryukhovychi"]');
  await page.waitForTimeout(1200);
  const br = await page.evaluate(() => ({
    target: document.querySelector("#sadok-bryukhovychi").matches(":target"),
    focus: document.activeElement?.id,
    tel: document.querySelector("#sadok-bryukhovychi a[href^='tel:']")?.getAttribute("href"),
  }));
  ok(br.target && br.focus === "sadok-bryukhovychi-title" && br.tel === "tel:+380986393774", "1440 S4: plate 13а → Брюховичі card, focus, tel", JSON.stringify(br));

  // S3 1440: Формати → «Обрати свій садок» → #sadky → card phone.
  await page.evaluate(() => document.querySelector("#formaty").scrollIntoView());
  const cta = page.locator('#formaty a[href="#sadky"]');
  ok((await cta.count()) === 1, "1440 S3: button in #formaty points to #sadky");
  await cta.click();
  await page.waitForTimeout(1200);
  ok(await page.evaluate(() => { const b = document.querySelector("#sadky").getBoundingClientRect(); return Math.abs(b.top) < 120 && location.hash === "#sadky"; }), "1440 S3: #sadky in view after the button");
  ok(await page.isVisible("#sadok-lychakivska a[href^='tel:']"), "1440 S3: card phone reachable");

  // Path A 1440: phone visible as text in the first screen.
  ok(await page.isVisible(".hplate__tel"), "1440: phones in the first screen");
  await page.close();
}

// 3. S1 mobile: plate → card outlined, heading focused; call sheet → tel, Esc returns focus; menu → contacts.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.goto(url, { waitUntil: "networkidle" });
  const fold = await page.evaluate(() => {
    const vis = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0; };
    return vis("h1") && vis(".hero__cta") && vis(".hero__plates") && vis(".call-toggle") && vis(".menu-toggle");
  });
  ok(fold, "390: H1, CTA, three plates, Подзвонити and Меню in 390×844");
  ok(await page.isVisible(".hero__pick"), "390: caption above the plates");
  await page.click('a.hplate__link[href="#sadok-stryjska"]');
  await page.waitForTimeout(900);
  const sel = await page.evaluate(() => ({
    target: document.querySelector("#sadok-stryjska").matches(":target"),
    focus: document.activeElement?.id,
    outline: getComputedStyle(document.querySelector("#sadok-stryjska"), "::after").opacity,
  }));
  ok(sel.target && sel.outline === "1" && sel.focus === "sadok-stryjska-title", "390: plate leads to outlined card with focus", JSON.stringify(sel));

  await page.click(".call-toggle");
  ok(await page.isVisible("#call-panel"), "390: call sheet opens");
  ok(await page.getAttribute(".call-toggle", "aria-expanded") === "true", "390: aria-expanded true");
  const rows = await page.$$eval("#call-panel .call-row", (r) => r.map((x) => x.getBoundingClientRect().height));
  ok(rows.length === 3 && rows.every((h) => h >= 56), "390: three call rows ≥ 56px", rows.join(","));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  ok(!(await page.isVisible("#call-panel")), "390: Esc closes sheet");
  ok(await page.evaluate(() => document.activeElement?.classList.contains("call-toggle")), "390: focus returns to toggle");

  await page.click(".menu-toggle");
  ok(await page.isVisible("#site-menu"), "390: menu opens");
  await page.click('#site-menu a[href="#kontakty"]');
  await page.waitForTimeout(1200);
  ok(!(await page.isVisible("#site-menu")), "390: menu closes after anchor");
  ok(await page.evaluate(() => { const b = document.querySelector("#kontakty").getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; }), "390: contacts in view");
  ok(await page.isVisible('#kontakty a[href^="mailto:"]'), "390: e-mail reachable (S5)");
  await page.close();
}

// 4. Reduced motion and no JS: everything visible.
for (const [name, opts] of [["reduced motion", { reducedMotion: "reduce" }], ["no JS", { javaScriptEnabled: false }]]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const hidden = await page.$$eval("[data-reveal], .rise", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
  ok(hidden === 0, `${name}: content visible`, `hidden=${hidden}`);
  await ctx.close();
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll e2e checks passed");
process.exit(failed ? 1 : 0);
