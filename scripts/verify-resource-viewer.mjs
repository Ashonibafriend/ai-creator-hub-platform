// Clickable lesson resources verify (demo :3100, 390px): free tap ->
// locked sheet + unlock CTA, no body leak; paid tap -> viewer sheet with
// body + copy/download; Esc closes; resources above notes; no overflow.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/);
if (page.url().includes("/onboarding")) {
  await page.getByRole("button", { name: /Skip for now/i }).click();
  await page.waitForURL("**/dashboard");
}
await page.goto(base + "/course", { waitUntil: "networkidle" });
const href = await page.locator('a[href^="/learn/"]').first().getAttribute("href");
await page.goto(base + href, { waitUntil: "networkidle" });
const order = await page.evaluate(() => {
  const y = sel => document.querySelector(sel)?.getBoundingClientRect().top + scrollY;
  return [y(".lesson-resources-card"), y(".lesson-notes-card")];
});
check("resources above notes", order[0] < order[1]);
check("no footer in lesson area", await page.locator("footer.site").count() === 0);
const rows = page.locator(".resource-row");
check("free: tappable resource rows", await rows.count() >= 2);
check("free: row height >=44", await rows.first().evaluate(el => el.getBoundingClientRect().height) >= 44);
await rows.first().scrollIntoViewIfNeeded();
await rows.first().click();
await page.waitForSelector(".resource-sheet");
let sheet = await page.locator(".resource-sheet").innerText();
check("free sheet: lock explanation + unlock CTA",
  /Resources \+ Community/.test(sheet) && /₦1,500/.test(sheet));
check("free sheet: no body leak", !sheet.includes("EXAMPLE CONTENT"));
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/resource-free-sheet.png" });
await page.keyboard.press("Escape");
check("Esc closes sheet", await page.locator(".resource-sheet").count() === 0);
// Unlock via sheet CTA (demo checkout).
await rows.first().click();
await page.waitForSelector(".resource-sheet");
await page.locator(".resource-sheet").getByRole("button", { name: /Unlock with Resources/ }).click();
await page.waitForURL(/payment-success/, { timeout: 10000 });
await page.goto(base + href, { waitUntil: "networkidle" });
let body = await page.locator("main").innerText();
check("paid list clean: no inline body", !body.includes("EXAMPLE CONTENT"));
await page.locator(".resource-row").first().scrollIntoViewIfNeeded();
await page.locator(".resource-row").first().click();
await page.waitForSelector(".resource-sheet");
sheet = await page.locator(".resource-sheet").innerText();
check("paid sheet: body + Unlocked", sheet.includes("EXAMPLE CONTENT") && sheet.includes("Unlocked"));
check("paid sheet: copy + download",
  await page.locator(".resource-sheet").getByRole("button", { name: /Copy/ }).count() >= 1 &&
  await page.locator(".resource-sheet").getByRole("button", { name: /Download/ }).count() >= 1);
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/resource-paid-viewer.png" });
check("no h-overflow 390", await page.evaluate(() =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
await page.locator(".resource-sheet").getByRole("button", { name: /Close resource/ }).click();
check("close button closes", await page.locator(".resource-sheet").count() === 0);
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors.join("\n"));
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);
