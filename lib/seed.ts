import lessonsJson from "./lessons-data.json";
import type { VideoProvider } from "./video";
import type { Announcement, Coupon, CrmStudent, DemoEvent } from "./owner";
export interface LessonPart { id:string; title:string; videoProvider:VideoProvider; videoId:string; duration?:string }
export interface Lesson { id?:string; parts?:LessonPart[]; n:number; slug:string; title:string; subtitle:string; intro:string[];
  definitionTitle:string; definition:string[]; definitionPoints:[string,string][]; definitionClose:string;
  purposeLead:string; purpose:[string,string][]; audienceLead:string; audience:string[]; audienceClose:string;
  steps:[string,string][]; stepCount?:number; published?:boolean; publishAt?:string; image:string; videoProvider:VideoProvider; videoId:string; }
export const SEED_LESSONS: Lesson[] = (lessonsJson as any[]).map(l=>({...l, videoProvider:"youtube" as VideoProvider, videoId:""}));
export interface Resource { id:string; lessonSlug:string; kind:"Prompt pack"|"Guide"; title:string; body:string; example?:boolean }
// Example resource content — Sam replaces these with his real prompts/guides in Admin → Resources.
export const SEED_RESOURCES: Resource[] = SEED_LESSONS.flatMap(l=>[
  { id:`${l.slug}-prompts`, lessonSlug:l.slug, kind:"Prompt pack" as const, example:true,
    title:`${l.title} — copy-and-paste prompt pack`,
    body:`EXAMPLE CONTENT (replace with Sam's real prompts before launch).\n\nCharacter prompt: "Consistent character, same face in every scene, natural skin, soft daylight, clean background, vertical 9:16."\n\nScene prompt: "Same character, [describe the place], [describe the action], calm camera, realistic movement."\n\nNegative prompt: "No extra fingers, no changing face, no text, no watermark."\n\nTip from the lesson: keep the character description word-for-word the same in every prompt. That is how the face stays consistent.` },
  { id:`${l.slug}-guide`, lessonSlug:l.slug, kind:"Guide" as const, example:true,
    title:`${l.title} — step-by-step checklist`,
    body:`EXAMPLE CONTENT (replace before launch).\n\n` + l.steps.map((s,i)=>`${i+1}. ${s[0]} — ${s[1]}`).join("\n\n") + `\n\nBefore you post: check the face is consistent, captions are clear, and the first 3 seconds make somebody stop scrolling.` },
]);
export interface Post { id:string; authorId?:string; author:string; authorAvatar?:string; title:string; body:string; category:string; likes:string[]; createdAt:string; hidden?:boolean; example?:boolean }
export interface Comment { id:string; postId:string; authorId?:string; author:string; authorAvatar?:string; body:string; createdAt:string }
// Example community posts — clearly labelled, so Sam can see how the forum feels.
export const SEED_POSTS: Post[] = [
  { id:"ex1", author:"Example — Chiamaka", category:"My first result", example:true, likes:["seed-a","seed-b"],
    title:"I made my first talking head video today",
    body:"This is an example post. I followed Lesson 1 step by step and my AI character finally said my full script without the face changing. The trick for me was keeping the character description exactly the same in every prompt.",
    createdAt:"2026-12-18T10:00:00.000Z" },
  { id:"ex2", author:"Example — Tunde", category:"Question", example:true, likes:["seed-a"],
    title:"How do you keep the same character in short drama?",
    body:"This is an example post. My character looks different in scene 3. What do you people do to keep the face the same from clip to clip?",
    createdAt:"2026-12-19T09:30:00.000Z" },
  { id:"ex3", author:"Example — Blessing", category:"Win", example:true, likes:["seed-a","seed-b","seed-c"],
    title:"A small business asked me for a UGC-style video",
    body:"This is an example post. I posted my practice UGC video on my status and a shop owner in my area asked if I can make one for her products. Still learning, but this encouraged me.",
    createdAt:"2026-12-19T16:45:00.000Z" },
];
export const SEED_COMMENTS: Comment[] = [
  { id:"exc1", postId:"ex2", author:"Example — Chiamaka", createdAt:"2026-12-19T10:05:00.000Z",
    body:"Save your character description and paste it word for word every time. Do not rewrite it. That fixed mine." },
  { id:"exc2", postId:"ex1", author:"Example — Sam (admin)", createdAt:"2026-12-18T11:20:00.000Z",
    body:"Well done. Post the video here when you are ready so others can learn from it." },
];
// Example CRM students — labelled, covering every segment (free / paid /
// cohort / private / inactive / referred) so Sam can test filters,
// grant/revoke and the referral report. Live students come from Supabase.
export const SEED_STUDENTS: CrmStudent[] = [
  { id:"stu-ex1", name:"Example Student — Adaeze", email:"adaeze@example.com", example:true,
    products:[], progress:3, goal:"Make money with AI videos", level:"Complete beginner",
    joined:"2026-12-15", lastActive:"2026-12-20", referralCode:"ADAEZE-EX01", referredBy:"", purchases:[] },
  { id:"stu-ex2", name:"Example Student — Ibrahim", email:"ibrahim@example.com", example:true,
    products:["resources"], progress:6, goal:"Client work", level:"Some experience",
    joined:"2026-12-16", lastActive:"2026-12-20", referralCode:"IBRAHIM-EX02", referredBy:"ADAEZE-EX01",
    purchases:[{product:"resources",amount:1500,date:"2026-12-16"}] },
  { id:"stu-ex3", name:"Example Student — Funke", email:"funke@example.com", example:true,
    products:["resources","cohort"], progress:9, goal:"Grow my channel", level:"Advanced",
    joined:"2026-12-17", lastActive:"2026-12-19", referralCode:"FUNKE-EX03", referredBy:"ADAEZE-EX01",
    purchases:[{product:"resources",amount:1500,date:"2026-12-17"},{product:"cohort",amount:25000,date:"2026-12-18"}] },
  { id:"stu-ex4", name:"Example Student — Chiamaka", email:"chiamaka@example.com", example:true,
    products:["resources"], progress:4, goal:"Personal brand", level:"Complete beginner",
    joined:"2026-12-18", lastActive:"2026-12-20", referralCode:"CHIAMAKA-E04", referredBy:"FUNKE-EX03",
    purchases:[{product:"resources",amount:1350,date:"2026-12-18",couponCode:"EXAMPLE10"}] },
  { id:"stu-ex5", name:"Example Student — Tunde", email:"tunde@example.com", example:true,
    products:[], progress:1, goal:"Make money with AI videos", level:"Complete beginner",
    joined:"2026-11-02", lastActive:"2026-11-05", referralCode:"TUNDE-EX05", referredBy:"", purchases:[] },
  { id:"stu-ex6", name:"Example Student — Blessing", email:"blessing@example.com", example:true,
    products:["resources","private"], progress:7, goal:"Client work", level:"Some experience",
    joined:"2026-12-10", lastActive:"2026-12-20", referralCode:"BLESSING-E06", referredBy:"IBRAHIM-EX02",
    purchases:[{product:"resources",amount:1500,date:"2026-12-10"},{product:"private",amount:65000,date:"2026-12-14"}] },
  { id:"stu-ex7", name:"Example Student — Ngozi", email:"ngozi@example.com", example:true,
    products:[], progress:0, goal:"Grow my channel", level:"Complete beginner",
    joined:"2026-12-19", lastActive:"2026-12-19", referralCode:"NGOZI-EX07", referredBy:"FUNKE-EX03", purchases:[] },
  { id:"stu-ex8", name:"Example Student — Yusuf", email:"yusuf@example.com", example:true,
    products:["cohort"], progress:5, goal:"Make money with AI videos", level:"Some experience",
    joined:"2026-12-12", lastActive:"2026-12-18", referralCode:"YUSUF-EX08", referredBy:"",
    purchases:[{product:"cohort",amount:25000,date:"2026-12-12"}] },
];

// Example announcement (in-app only — announcements never send email).
export const SEED_ANNOUNCEMENTS: Announcement[] = [
  { id:"ann-ex1", example:true, active:true, segment:"all", expiresAt:"",
    title:"Example announcement — welcome to AI Creator Hub",
    body:"This is an example announcement Sam can edit or switch off in Admin → Announcements. Students see it on their dashboard and can dismiss it. No email is sent.",
    createdAt:"2026-12-20T09:00:00.000Z" },
];

// Example coupons — labelled; Sam creates his own codes in Admin → Coupons.
// Includes an expired and a used-up code so error messages can be tested.
export const SEED_COUPONS: Coupon[] = [
  { id:"cpn-ex1", code:"EXAMPLE10", kind:"percent", value:10, product:"resources",
    expiresAt:"2027-12-31", maxUses:100, used:3, active:true, example:true },
  { id:"cpn-ex2", code:"EXPIRED500", kind:"fixed", value:500, product:"any",
    expiresAt:"2025-01-31", maxUses:0, used:12, active:true, example:true },
  { id:"cpn-ex3", code:"FULLCODE", kind:"percent", value:20, product:"cohort",
    expiresAt:"", maxUses:5, used:5, active:true, example:true },
];

// Example funnel events (labelled) spread over the last 30 days, so the
// analytics page and its 7/30/all ranges can be tested before launch.
// Real demo activity (page views, signup, lesson complete, purchase) is
// recorded on top of these in the demo store.
export const SEED_EVENTS: DemoEvent[] = (() => {
  const out: DemoEvent[] = []; const now = Date.now(); const DAY = 86400000;
  const add = (type: DemoEvent["type"], n: number, daysAgo: number, extra: Partial<DemoEvent> = {}) => {
    for (let i = 0; i < n; i++) out.push({ id: `ev-ex-${out.length}`, type, example: true,
      at: new Date(now - daysAgo * DAY - i * 3600000).toISOString(), ...extra });
  };
  add("page_view", 140, 2, { path: "/" }); add("page_view", 90, 12, { path: "/pricing" });
  add("page_view", 70, 25, { path: "/course" });
  add("signup", 42, 2); add("signup", 30, 12); add("signup", 18, 25);
  add("lesson_complete", 26, 2, { lessonSlug: "talking-head-videos" });
  add("lesson_complete", 17, 12, { lessonSlug: "talking-head-videos" });
  add("lesson_complete", 9, 25, { lessonSlug: "talking-head-videos" });
  add("purchase", 11, 2, { product: "resources" }); add("purchase", 7, 12, { product: "resources" });
  add("purchase", 3, 25, { product: "resources" });
  add("purchase", 2, 3, { product: "cohort" }); add("purchase", 1, 14, { product: "cohort" });
  return out;
})();

export interface Submission { id:string; userId?:string; lessonSlug:string; studentName:string; email:string;
  url:string; note:string; status:"pending"|"reviewed"; feedback:string;
  featured:boolean; createdAt:string; reviewedAt?:string; example?:boolean }
// Example submissions — labelled, so Sam can see the feedback queue and Wins showcase.
export const SEED_SUBMISSIONS: Submission[] = [
  { id:"sub-ex1", lessonSlug:"talking-head-videos", studentName:"Example — Chiamaka",
    email:"chiamaka@example.com", url:"https://example.com/my-talking-head-video",
    note:"Example submission. My first talking head video — please check the mouth movement.",
    status:"pending", feedback:"", featured:false, example:true, createdAt:"2026-12-19T12:00:00.000Z" },
  { id:"sub-ex2", lessonSlug:"ugc-videos", studentName:"Example — Blessing",
    email:"blessing@example.com", url:"https://example.com/my-ugc-video",
    note:"Example submission. UGC video for a skincare product.",
    status:"reviewed", featured:true, example:true, createdAt:"2026-12-18T15:00:00.000Z",
    reviewedAt:"2026-12-19T09:00:00.000Z",
    feedback:"Example feedback: strong hook and the character feels real. Next time, show the product closer to the camera in the first 3 seconds." },
];
