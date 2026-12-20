import { chromium } from "playwright-core";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport:{width:390,height:844} });
const base="http://localhost:3100";
const errors=[]; page.on("pageerror",e=>errors.push(String(e)));
page.on("dialog", d=>d.accept());
const check=(name,cond)=>console.log((cond?"PASS":"FAIL")+" "+name);

// 1. Public visitor sees marketing home, no redirect
await page.goto(base+"/",{waitUntil:"networkidle"});
check("public home stays on /", new URL(page.url()).pathname==="/");
check("public home shows hero", (await page.locator("h1").first().innerText()).includes("create videos with AI"));

// 2. Demo student login -> dashboard; then "/" redirects to /dashboard
await page.goto(base+"/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/demo student/i}).click();
await page.waitForURL("**/dashboard");
let body=await page.locator("body").innerText();
check("student dashboard 0% hero", body.includes("0%")&&body.includes("0 of 9 lessons completed"));
check("student dashboard locked resources", body.includes("Locked"));
await page.goto(base+"/",{waitUntil:"networkidle"});
check("logged-in student / -> /dashboard", new URL(page.url()).pathname==="/dashboard");

// 3. Complete lesson 1 -> dashboard shows 11%, 1/9, next lesson 2
await page.goto(base+"/learn/talking-head-videos",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/Mark lesson complete/i}).click();
await page.goto(base+"/",{waitUntil:"networkidle"});
body=await page.locator("body").innerText();
check("progress 11% / 1 of 9", body.includes("11%")&&body.includes("1 of 9 lessons completed"));
check("continue next lesson shown", body.includes("Continue where you stopped")&&body.includes("Lesson 2"));
check("per-lesson list completed badge", body.includes("Completed")&&body.includes("Up next"));
await page.screenshot({path:"preview/dashboard-student.png",fullPage:true});

// 4. Demo unlock -> dashboard unlocked + recent community visible
await page.goto(base+"/pricing",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/Unlock —/}).first().click();
await page.waitForURL("**/payment-success**");
await page.goto(base+"/dashboard",{waitUntil:"networkidle"});
body=await page.locator("body").innerText();
check("resources unlocked on dashboard", body.includes("✓ Unlocked"));
check("recent community activity shown", body.includes("Recent community activity")&&body.includes("Example post"));

// 5. Admin: fresh storage, demo admin -> /admin KPI; "/" -> /admin
await page.evaluate(()=>localStorage.clear());
await page.goto(base+"/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:/demo admin/i}).click();
await page.waitForURL("**/admin");
body=await page.locator("body").innerText();
for (const t of ["Lecturer dashboard","Total students","Free students","Paid students",
  "Free → paid conversion","67%","Average lesson completion","Example revenue","₦26,500",
  "Example revenue by offer","Lessons with video added","0/9","Resources (prompt packs",
  "Community posts","Community comments","Cohort members","Private session requests",
  "Recent students","Recent payments","example data","Supabase","Paystack"])
  check("admin KPI contains: "+t, body.includes(t));
await page.goto(base+"/",{waitUntil:"networkidle"});
check("logged-in admin / -> /admin", new URL(page.url()).pathname==="/admin");
await page.screenshot({path:"preview/dashboard-admin.png",fullPage:true});

// 6. All 29 routes return 200
const routes=["/","/course","/pricing","/cohort","/private","/about","/signup","/login",
"/forgot-password","/dashboard","/learn/talking-head-videos","/resources","/community",
"/community/ex1","/profile","/purchases","/payment-success","/cohort-room","/my-sessions",
"/admin","/admin/lessons","/admin/resources","/admin/students","/admin/payments",
"/admin/moderation","/admin/settings","/terms","/privacy","/refund"];
let ok=0;
for(const r of routes){ const res=await page.request.get(base+r); if(res.status()===200) ok++; else console.log("route FAIL",r,res.status()); }
check(`all 29 routes 200 (${ok}/29)`, ok===29);
check("no page errors", errors.length===0);
if(errors.length) console.log(errors);
await browser.close();
