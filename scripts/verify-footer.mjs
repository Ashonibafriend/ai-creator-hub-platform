import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };

for (const width of [390, 360]) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check(`no h-overflow home ${width}`, overflow);
  const foot = await page.locator("footer.site").innerText();
  for (const t of ["AI Creator Hub", "Learn", "Account", "Legal", "Free Course",
    "Pricing", "Cohort", "Private Lessons", "About Sam", "Log in",
    "Create free account", "Dashboard", "Terms of Use", "Privacy Policy",
    "Refund Policy", "hi.aicreatorhub@gmail.com", "Results vary.",
    "not part of, endorsed by, or affiliated with YouTube",
    "Built by Sam in Nigeria"])
    check(`footer has "${t}" ${width}`, foot.toLowerCase().includes(t.toLowerCase()));
  const hrefs = await page.locator("footer.site a").evaluateAll(as =>
    as.map(a => a.getAttribute("href")));
  console.log("hrefs", width, JSON.stringify(hrefs));
  const minTap = await page.locator("footer.site a").evaluateAll(as =>
    Math.min(...as.map(a => a.getBoundingClientRect().height)));
  check(`footer link tap height >=44 (${width}: ${minTap})`, minTap >= 44);
  await page.locator("footer.site").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  if (width === 390) await page.screenshot({ path: "preview/footer-home.png" });
  // full footer element shot for review
  if (width === 390) await page.locator("footer.site").screenshot({ path: "preview/footer-panel.png" });
  await page.goto(base + "/pricing", { waitUntil: "networkidle" });
  check(`no h-overflow pricing ${width}`, await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.locator("footer.site").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  if (width === 390) await page.screenshot({ path: "preview/footer-pricing.png" });
  check(`no page errors ${width}`, errors.length === 0);
  if (errors.length) console.log(errors);
  await page.close();
}
// legal routes resolve
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
for (const [route, title] of [["/terms", "Terms of Use"], ["/privacy", "Privacy Policy"], ["/refund", "Refund Policy"]]) {
  const res = await page.goto(base + route, { waitUntil: "networkidle" });
  check(`${route} 200 + title`, res.status() === 200 && (await page.locator("h1").innerText()).includes(title));
}
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);
