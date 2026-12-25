// Clean lesson area verify (demo build on :3100): video → notes →
// resources order, notes auto-save + reload persistence, locked titles
// with NO body leak for free, paid copy/download, folds collapsed,
// light + dark, zero overflow at 390px.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const noOverflow = async (page, label) => check(`no h-overflow ${label}`,
  await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));

// Logged out: lesson visible, notes prompt, locked titles, no body leak.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());
await page.goto(base + "/course", { waitUntil: "networkidle" });
const href = await page.locator('a[href^="/learn/"]').first().getAttribute("href");
await page.goto(base + href, { waitUntil: "networkidle" });
let body = await page.locator("main").innerText();
check("logged-out lesson + notes prompt",
  body.includes("Your notes") && body.includes("Create free account to save notes"));
check("logged-out locked resource titles visible",
  body.includes("Resources for this lesson") && body.includes("copy-and-paste prompt pack"));
check("no resource body leak logged-out",
  !body.includes("EXAMPLE CONTENT") && !body.includes("Character prompt"));
check("unlock CTA with price", /Unlock with Resources \+ Community — ₦1,500/.test(body));
check("folds collapsed by default",
  await page.locator("details.lesson-fold[open]").count() === 0 &&
  await page.locator("details.lesson-fold").count() === 2);
await noOverflow(page, "lesson logged-out 390");

// Demo free student: notes under video, auto-save, reload persistence.
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/);
if (page.url().includes("/onboarding")) {
  await page.getByRole("button", { name: /Skip for now/i }).click();
  await page.waitForURL("**/dashboard");
}
await page.goto(base + href, { waitUntil: "networkidle" });
const order = await page.evaluate(() => {
  const y = sel => document.querySelector(sel)?.getBoundingClientRect().top + scrollY;
  return [y(".player"), y(".lesson-notes-card"), y(".lesson-resources-card"),
    y("details.lesson-fold")];
});
check("order video < notes < resources < folds",
  order.every((v, i) => i === 0 || v > order[i - 1]));
await page.locator("#lesson-notes").fill("Keep character description word-for-word.");
await page.waitForTimeout(1200);
body = await page.locator("main").innerText();
check("notes Saved indicator", body.includes("Saved"));
await page.reload({ waitUntil: "networkidle" });
check("notes persist after reload",
  await page.locator("#lesson-notes").inputValue() ===
    "Keep character description word-for-word.");
body = await page.locator("main").innerText();
check("free: titles locked, no body leak",
  body.includes("copy-and-paste prompt pack") && !body.includes("EXAMPLE CONTENT"));
await noOverflow(page, "lesson free 390");
await page.screenshot({ path: "preview/lesson-free-light.png", fullPage: false });

// Unlock (demo checkout) -> paid resources inline with copy + download.
await page.getByRole("button", { name: /Unlock with Resources/ }).click();
await page.waitForURL(/payment-success/, { timeout: 10000 });
await page.goto(base + href, { waitUntil: "networkidle" });
body = await page.locator("main").innerText();
check("paid: resource body + Unlocked badge",
  body.includes("EXAMPLE CONTENT") && body.includes("Unlocked"));
check("paid: copy + download buttons",
  await page.getByRole("button", { name: /Copy prompt/ }).count() >= 1 &&
  await page.getByRole("button", { name: /Download/ }).count() >= 2);
check("notes still there when paid",
  await page.locator("#lesson-notes").inputValue() ===
    "Keep character description word-for-word.");
await noOverflow(page, "lesson paid 390");
await page.screenshot({ path: "preview/lesson-paid-light.png" });

// Dark: force via localStorage personalisation, reload.
await page.evaluate(() => {
  const k = Object.keys(localStorage).find(k => k.includes("personal")) ;
  if (k) { const v = JSON.parse(localStorage.getItem(k)); v.theme = "dark";
    localStorage.setItem(k, JSON.stringify(v)); }
});
await page.emulateMedia({ colorScheme: "dark" });
await page.reload({ waitUntil: "networkidle" });
check("dark theme applies", await page.evaluate(() =>
  document.documentElement.dataset.theme) === "dark");
await noOverflow(page, "lesson dark 390");
await page.screenshot({ path: "preview/lesson-paid-dark.png" });
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors.join("\n"));
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);
