import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const base = "http://localhost:3100";
let fails = 0;
const check = (n, c) => { console.log((c ? "PASS " : "FAIL ") + n); if (!c) fails++; };
const noOverflow = async (page, label) => {
  const ok = await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  check(`no h-overflow ${label}`, ok);
};

const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", e => errors.push(String(e)));
page.on("dialog", d => d.accept());

// Logged-out home + drawer
await page.goto(base + "/", { waitUntil: "networkidle" });
check("floating pill header", await page.locator("header.site .burger").count() === 1);
check("Start free CTA", (await page.locator(".header-cta").innerText()).includes("Start free"));
check("free pills on lesson cards", await page.locator(".free-pill").count() >= 9);
await noOverflow(page, "home 390");
await page.screenshot({ path: "preview/acs-home.png" });
await page.locator(".burger").click();
await page.waitForSelector(".drawer");
let body = await page.locator(".drawer").innerText();
check("drawer groups", body.includes("Learn") && body.includes("Unlock more") && body.includes("Account"));
check("drawer lock price badges", body.includes("₦1,500") && body.includes("₦25,000") && body.includes("₦65,000"));
check("drawer free badge", body.includes("9 free lessons"));
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/acs-drawer.png" });
await page.keyboard.press("Escape");
check("Esc closes drawer", await page.locator(".drawer").count() === 0);

// Pricing + lessons logged out
await page.goto(base + "/pricing", { waitUntil: "networkidle" });
await noOverflow(page, "pricing 390");
await page.screenshot({ path: "preview/acs-pricing.png" });
await page.goto(base + "/course", { waitUntil: "networkidle" });
await noOverflow(page, "lessons 390");
await page.screenshot({ path: "preview/acs-lessons.png" });

// Demo student (free) -> dashboard, header CTA + badge, lesson player pill
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo student/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/);
if (page.url().includes("/onboarding")) {
  await page.getByRole("button", { name: /Skip for now/i }).click();
  await page.waitForURL("**/dashboard");
}
await page.waitForLoadState("networkidle");
check("unlock CTA in header", (await page.locator(".header-cta").innerText()).includes("Unlock ₦1,500"));
await noOverflow(page, "dashboard 390");
await page.screenshot({ path: "preview/acs-dashboard.png" });
await page.locator(".burger").click();
await page.waitForSelector(".drawer");
body = await page.locator(".drawer").innerText();
check("student drawer free account", body.includes("Free account"));
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/acs-drawer-student.png" });
await page.locator(".drawer-close").click();

await page.goto(base + "/learn/talking-head-videos", { waitUntil: "networkidle" });
check("curriculum pill", (await page.locator(".curriculum-pill").innerText()).includes("Curriculum · 1/9"));
check("status row lesson n of 9", (await page.locator(".lesson-status-row").innerText()).includes("Lesson 1 of 9"));
await noOverflow(page, "lesson player 390");
await page.screenshot({ path: "preview/acs-lesson-player.png" });
await page.locator(".curriculum-pill").click();
await page.waitForSelector(".curriculum-sheet");
body = await page.locator(".curriculum-sheet").innerText();
check("sheet lists lessons + here badge", body.toLowerCase().includes("lesson 9") && body.includes("You are here"));
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/acs-curriculum.png" });
await page.keyboard.press("Escape");
check("Esc closes sheet", await page.locator(".curriculum-sheet").count() === 0);

await page.goto(base + "/community", { waitUntil: "networkidle" });
await noOverflow(page, "community 390");
await page.screenshot({ path: "preview/acs-community.png" });

// 360px header fit (free student: burger+logo+badge hidden+CTA+avatar)
await page.setViewportSize({ width: 360, height: 740 });
await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
await noOverflow(page, "dashboard 360");
const headerBox = await page.locator("header.site").boundingBox();
check("header fits 360", headerBox.x >= 0 && headerBox.x + headerBox.width <= 360);
await page.screenshot({ path: "preview/acs-dashboard-360.png" });
await page.setViewportSize({ width: 390, height: 844 });

// Demo admin -> KPI + lecturer drawer
await page.evaluate(() => localStorage.clear());
await page.goto(base + "/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /demo admin/i }).click();
await page.waitForURL("**/admin");
await page.waitForLoadState("networkidle");
check("lecturer badge", (await page.locator(".account-badge").innerText()).includes("Lecturer"));
await noOverflow(page, "admin 390");
await page.screenshot({ path: "preview/acs-admin.png" });
await page.locator(".burger").click();
await page.waitForSelector(".drawer");
body = await page.locator(".drawer").innerText();
check("admin drawer items", body.includes("Lecturer") && body.includes("Students") && body.includes("Moderation"));
await page.waitForTimeout(450);
await page.screenshot({ path: "preview/acs-drawer-admin.png" });

check("no page errors", errors.length === 0);
if (errors.length) console.log(errors);
await browser.close();
console.log(fails === 0 ? "ALL CHECKS PASSED" : `${fails} CHECKS FAILED`);
process.exit(fails ? 1 : 0);
