import knowledge from "../ask-sam-knowledge.json";
type Chunk={source:string;text:string};
const STOP=new Set("the a an and or to of in is it i my me how do does can what why when where for with on at be this that".split(" "));
export function retrieve(q:string,n=4):Chunk[]{
 const words=[...new Set(q.toLowerCase().replace(/[^a-z0-9₦ ]/g," ").split(/\s+/).filter(w=>w.length>2&&!STOP.has(w)))];
 const scored=(knowledge as Chunk[]).map(c=>{const t=c.text.toLowerCase();
  let s=0; for(const w of words){ if(t.includes(w)) s+= w.length>5?2:1; }
  if(/character|face|consistent|sheet/.test(q.toLowerCase())&&/character sheet/.test(t)) s+=4;
  if(/script|hook/.test(q.toLowerCase())&&/stage 1/.test(t)) s+=3;
  return {c,s};}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
 return scored.slice(0,n).map(x=>x.c);
}
export const OFF_TOPIC=/\b(football|politics|election|weather|recipe|cook|movie review|betting|forex|crypto price|medical|diagnos|legal advice)\b/i;
export function fallbackAnswer(q:string,chunks:Chunk[]):string{
 if(!chunks.length) return "I don't have that in Sam's lessons yet. Ask in the student community, or check the lesson that covers your topic — and Sam adds new knowledge as each lesson is finished.";
 const c=chunks[0];
 const clean=c.text.replace(/^#+\s*/gm,"").replace(/\s+/g," ").trim();
 return `From ${c.source}:\n\n${clean.slice(0,900)}${clean.length>900?"…":""}\n\nOpen ${c.source.split("—")[0].trim()} in your lessons for the full step-by-step.`;
}
export const SYSTEM=`You are Ask Sam, Sam's knowledge assistant inside AI Creator Hub. You are not Sam live; you answer from Sam's packed knowledge provided below.
Rules: Teach like Sam — simple English, step by step, Nigerian context, practical. Point to the exact lesson and stage when relevant. Only answer about AI video creation and AI Creator Hub; politely redirect anything else. If the knowledge below does not cover it, say you don't have that in Sam's lessons yet and send them to the student community — never invent Sam's method, prices, dates or promises. Keep answers under 220 words unless a prompt is requested; give copy-paste prompts in code blocks. Never mention any external course or brand name from the knowledge.`;
