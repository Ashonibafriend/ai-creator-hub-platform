// Student features approved by Sam 2026-12-20: onboarding paths +
// per-lesson assignments (paid Resources+Community students only).
export const GOALS = [
  { id:"money", label:"Make money with AI videos", path:["ugc-videos","cinematic-adverts","product-demonstration-comedy-skit","talking-head-videos","short-drama"],
    why:"UGC, cinematic adverts and product videos are the formats businesses pay for, so your path starts there." },
  { id:"channel", label:"Grow my channel", path:["short-drama","talking-head-videos","videos-with-voice-over-youtube-videos","3d-cartoons","animation"],
    why:"Short drama and talking-head videos hold attention best, so your path starts with the formats that grow channels." },
  { id:"client", label:"Client work", path:["cinematic-adverts","ugc-videos","product-demonstration-comedy-skit","videos-with-music-for-adverts","talking-head-videos"],
    why:"Clients ask for adverts first, so your path starts with cinematic adverts, UGC and product videos." },
  { id:"brand", label:"Personal brand", path:["talking-head-videos","ugc-videos","short-drama","videos-with-voice-over-youtube-videos","cinematic-adverts"],
    why:"Your face and voice build a brand fastest, so your path starts with talking-head videos." },
] as const;
export type GoalId = typeof GOALS[number]["id"];
export const LEVELS = ["Complete beginner","Some experience","Advanced"] as const;
export const WEEKLY_TIME = ["Under 2 hours a week","2–5 hours a week","5+ hours a week"] as const;
export interface Onboarding { goal:string; level:string; weeklyTime:string; done:boolean; skipped:boolean }
export const goalInfo = (id:string) => GOALS.find(g=>g.id===id);

export interface Assignment { title:string; prompt:string; checklist:string[] }
export const ASSIGNMENTS: Record<string, Assignment> = {
  "talking-head-videos": { title:"Your first talking-head video",
    prompt:"Create a 20–30 second talking-head video where your AI character introduces you and one thing you help people with. Submit the video link.",
    checklist:["Same face from start to finish","Mouth movement matches the words","Clear audio, no background noise","Vertical 9:16, captions added"] },
  "ugc-videos": { title:"A UGC-style product video",
    prompt:"Pick one real product near you and create a 20–30 second UGC-style video of a character using it and talking about it honestly. Submit the video link. Do not invent fake testimonials or results.",
    checklist:["Character holds/uses the product","Sounds like a real person, not an advert","Honest claims only — no fake results","Hook in the first 3 seconds"] },
  "product-demonstration-comedy-skit": { title:"Product demo or comedy skit",
    prompt:"Create a short product demonstration or comedy skit (30–45 seconds) with a clear problem, a funny or surprising moment, and the product solving it. Submit the video link.",
    checklist:["Problem clear in the first 3 seconds","Only the assigned speaker talks in each line","Product shown clearly at the end","Ending makes people smile or think"] },
  "cinematic-adverts": { title:"A cinematic advert",
    prompt:"Create a 15–30 second cinematic advert for any business or product: strong opening shot, three beautiful scenes, one clear message at the end. Submit the video link.",
    checklist:["Opening shot stops the scroll","Consistent character/product across scenes","Clean colour and lighting","One clear message or call to action"] },
  "short-drama": { title:"Episode 1 of your short drama",
    prompt:"Create episode 1 (45–90 seconds) of a short drama: a hook in the first 3 seconds, one conflict, and a cliffhanger ending. Submit the video link.",
    checklist:["Hook in the first 3 seconds","Only the assigned speaker talks; other mouths stay still","Same faces in every scene","Ends on a cliffhanger"] },
  "3d-cartoons": { title:"A 3D cartoon scene",
    prompt:"Create a 20–40 second 3D cartoon scene with one consistent character and a simple story: want, problem, funny ending. Submit the video link.",
    checklist:["Character looks the same in every shot","Expressive face and movement","Simple story anybody can follow","Clean, bright 3D look"] },
  "videos-with-voice-over-youtube-videos": { title:"A voice-over YouTube video",
    prompt:"Create a 1–2 minute voice-over video (story, facts or teaching) with matching visuals for every sentence. Submit the video link.",
    checklist:["Voice is clear and natural","Every sentence has a matching visual","No long silent gaps","Title and opening line create curiosity"] },
  "videos-with-music-for-adverts": { title:"An advert with music",
    prompt:"Create a 15–30 second advert where the cuts move with the music and the product/brand is the hero. Submit the video link.",
    checklist:["Cuts land on the beat","Music fits the product mood","Product shown clearly","Brand name or message at the end"] },
  "animation": { title:"A motion-graphics animation",
    prompt:"Create a 15–30 second animation/motion-graphics video that explains one idea or promotes one offer with moving text and shapes. Submit the video link.",
    checklist:["Text is big and readable on a phone","Movement is smooth, not shaky","One idea only — not crowded","Your colours stay consistent"] },
};
