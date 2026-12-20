import { chromium } from "playwright-core";
import fs from "fs";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport:{width:1280,height:900} });
const base="http://localhost:3100", out=process.env.HOME+"/workspace/ai-creator-hub-platform/preview";
page.on("dialog", d=>d.accept());
await page.goto(base+"/", {waitUntil:"networkidle"});
await page.screenshot({path:out+"/home.png"});
// demo student -> unlock -> lesson + community
await page.goto(base+"/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/demo student/i}).click();
await page.waitForURL("**/dashboard");
await page.goto(base+"/pricing",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/Unlock —/}).first().click();
await page.waitForURL("**/payment-success**");
await page.goto(base+"/learn/short-drama",{waitUntil:"networkidle"});
await page.screenshot({path:out+"/lesson.png"});
await page.goto(base+"/community",{waitUntil:"networkidle"});
await page.screenshot({path:out+"/community.png"});
// admin
await page.evaluate(()=>localStorage.clear());
await page.goto(base+"/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/demo admin/i}).click();
await page.waitForURL("**/admin");
await page.waitForLoadState("networkidle");
await page.screenshot({path:out+"/admin.png"});
await browser.close();
console.log("screenshots done", fs.readdirSync(out));
