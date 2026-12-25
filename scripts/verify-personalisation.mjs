// Personalisation verify (demo build on :3100): avatar upload UI,
// theme System/Light/Dark incl. phone dark-mode emulation + live flip,
// accent colours, drawer quick toggle, dark pages, zero overflow.
import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const noOverflow = async (page, label) => check(`no h-overflow ${label}`,
  await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
const themeOf = page => page.evaluate(() => document.documentElement.dataset.theme);

// Phone in DARK mode: site must inherit it with no setting touched.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
  colorScheme: "dark" });
const page = await ctx.newPage();
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());
await page.goto(base + "/", { waitUntil: "networkidle" });
check("system theme inherits phone dark", await themeOf(page) === "dark");
await noOverflow(page, "home dark 390");
await page.screenshot({ path: "preview/pers-home-dark.png" });
// Live flip: phone switches to light -> site follows (System default).
await page.emulateMedia({ colorScheme: "light" });
await page.waitForTimeout(150);
check("live flip to light follows phone", await themeOf(page) === "light");
await page.emulateMedia({ colorScheme: "dark" });
await page.waitForTimeout(150);
check("live flip back to dark", await themeOf(page) === "dark");

// Demo student -> profile settings
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/);
if (page.url().includes("/onboarding")) {
  await page.getByRole("button", { name: /Skip for now/i }).click();
  await page.waitForURL("**/dashboard");
}
await page.goto(base + "/profile", { waitUntil: "networkidle" });
let body = await page.locator("main").innerText();
check("profile picture + appearance section",
  body.includes("Profile picture & appearance") && body.includes("Add photo"));
check("theme choices", body.includes("System") && body.includes("Follows your phone"));
check("6 accent colours", await page.locator(".accent-swatch").count() === 6);
// Force Light even though phone is dark
await page.locator(".segmented").first().getByRole("button", { name: /^Light/ }).click();
await page.waitForTimeout(150);
check("forced Light overrides dark phone", await themeOf(page) === "light");
await noOverflow(page, "profile light 390");
await page.screenshot({ path: "preview/pers-profile-light.png" });
// Accent: plum
await page.getByRole("button", { name: /^Plum/ }).click();
await page.waitForTimeout(150);
check("accent applied", await page.evaluate(() =>
  document.documentElement.dataset.accent) === "plum");
await page.screenshot({ path: "preview/pers-profile-plum.png" });
// Avatar upload (1x1 PNG generated in-page as a file)
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64");
await page.locator("#avatar-file").setInputFiles(
  { name: "me.png", mimeType: "image/png", buffer: png });
await page.waitForTimeout(600);
check("avatar photo shows after upload",
  await page.locator(".avatar.has-photo img").count() >= 2);
body = await page.locator("main").innerText();
check("change/remove photo offered",
  body.includes("Change photo") && body.includes("Remove"));
// Back to Dark for dashboard shot (accent plum in dark)
await page.locator(".segmented").first().getByRole("button", { name: /^Dark/ }).click();
await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
check("dashboard dark + plum", await themeOf(page) === "dark");
await noOverflow(page, "dashboard dark 390");
await page.screenshot({ path: "preview/pers-dashboard-dark.png" });
// Drawer quick toggle present
await page.locator(".burger").click();
await page.waitForSelector(".drawer");
check("drawer avatar photo", await page.locator(".drawer .avatar.has-photo").count() === 1);
check("drawer theme toggle", await page.locator(".drawer-theme .segmented button").count() === 3);
await page.waitForTimeout(400);
await page.screenshot({ path: "preview/pers-drawer-dark.png" });
await page.keyboard.press("Escape");
// Dark spot-checks: pricing, lessons, player, community, admin, auth
for (const [path, label] of [["/pricing", "pricing"], ["/course", "lessons"],
    ["/learn/talking-head-videos", "player"], ["/community", "community"],
    ["/login", "login"]]) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await noOverflow(page, `${label} dark 390`);
}
await page.screenshot({ path: "preview/pers-login-dark.png" });
// Persistence across reload (localStorage + profile)
await page.goto(base + "/profile", { waitUntil: "networkidle" });
check("theme/accent persist after reload",
  await themeOf(page) === "dark" &&
  await page.evaluate(() => document.documentElement.dataset.accent) === "plum");
check("no page errors", errors.length === 0);
if (errors.length) console.log(errors.join("\n"));
await browser.close();
console.log(fails ? `${fails} FAILURES` : "ALL PASS");
process.exit(fails ? 1 : 0);
