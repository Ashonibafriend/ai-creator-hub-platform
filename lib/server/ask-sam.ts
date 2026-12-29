import knowledge from "../ask-sam-knowledge.json" with { type: "json" };
type Chunk={source:string;text:string};
const STOP=new Set("the a an and or to of in is it i my me how do does can what why when where for with on at be this that".split(" "));
export function retrieve(q:string,n=4):Chunk[]{
 const words=[...new Set(q.toLowerCase().replace(/[^a-z0-9₦ ]/g," ").split(/\s+/).filter(w=>w.length>2&&!STOP.has(w)))];
 const scored=(knowledge as Chunk[]).map(c=>{const t=c.text.toLowerCase();
  let s=0; for(const w of words){ if(t.includes(w)) s+= w.length>5?2:1; }
  if(/character|face|consistent|sheet/.test(q.toLowerCase())&&/character sheet/.test(t)) s+=4;
  if(/script|hook/.test(q.toLowerCase())&&/stage 1/.test(t)) s+=3;
  if(/price|cost|pay|unlock|cohort|private|certificate|account|community/.test(q.toLowerCase())&&c.source==="AI Creator Hub") s+=5;
  return {c,s};}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
 // Weak-match guard (2026-12-29): a full question whose best chunk only
 // shares generic words ("make", "video") is about something Ask Sam has
 // not been taught yet — e.g. comedy or short drama before those lessons
 // are loaded. Return nothing so it honestly says it does not have that
 // yet, instead of answering from an unrelated lesson. Short questions
 // ("captions?") still match on their one strong word.
 if(words.length>=3&&(scored[0]?.s??0)<3) return [];
 return scored.slice(0,n).map(x=>x.c);
}
export const OFF_TOPIC=/\b(football|politics|election|weather|recipe|cook|movie review|betting|forex|crypto price|medical|diagnos|legal advice)\b/i;

// Sam's format (2026-12-29): answer naturally, with no citations or
// lesson/stage references in the body. The server — never the model — adds
// at most one lesson pointer as the final line.
export function lessonFooter(chunks:Chunk[]):string{
 // Only the most relevant chunk decides: platform/general answers get none.
 const lesson=chunks[0]?.source.match(/^Lesson\s+(\d+)\b/i)?.[1];
 return lesson?`For more details, check Lesson ${lesson} in the course.`:"";
}
function stripReferences(text:string):string{
 return text
  // Remove any footer/citation the model added itself; ours is appended once.
  .replace(/\n*\s*For more details,?\s+check Lesson\s+\d+[^.\n]*\.?\s*$/i,"")
  .replace(/\[(?:Lesson\s+\d+|Source|Reference)[^\]]*\]/gi,"")
  .replace(/\((?:Source|Reference|Lesson\s+\d+)[^)]*\)/gi,"")
  .split("\n")
  .filter(line=>!/^\s*(?:from|source|reference|according to)\b[^:]{0,80}:\s*$/i.test(line))
  .join("\n")
  .replace(/\baccording to (?:Sam(?:'s)?(?: knowledge| lessons?| method)?|the (?:knowledge|lesson|course|source|reference)(?: provided| below)?)\s*,?\s*/gi,"")
  .replace(/\b(?:as\s+)?(?:covered|explained|taught|shown)\s+in\s+Lesson\s+\d+(?:\s*(?:,|—|-)?\s*Stage\s+\d+)?\s*,?\s*/gi,"")
  .replace(/\b(?:in|from|under|see|check|open)\s+Lesson\s+\d+(?:\s*(?:,|—|-)?\s*Stage\s+\d+)?\s*,?\s*/gi,"")
  .replace(/\bLesson\s+\d+(?:\s*(?:,|—|-)?\s*Stage\s+\d+)?\s*(?::|—|-)\s*/gi,"")
  .replace(/\bStage\s+\d+\s*(?::|—|-)\s*/gi,"")
  .replace(/[ \t]{2,}/g," ")
  .replace(/\n{3,}/g,"\n\n")
  .trim();
}
export function formatAnswer(answer:string,chunks:Chunk[]):string{
 const body=stripReferences(answer);
 const footer=lessonFooter(chunks);
 return footer?`${body}\n\n${footer}`:body;
}
function cleanExtract(text:string):string{
 return stripReferences(text
  .replace(/^#+\s.*$/gm,"")
  .replace(/\bSTAGE\s+\d+\b[^.:—-]{0,48}(?:—|:|-)\s*/gi,"")
  .replace(/\(as from [^)]*\)/gi,"")
  .replace(/\bthe UGC structure Sam approved \d{4}-\d{2}-\d{2}:/gi,"this structure:")
  .replace(/\bstudent types\b/gi,"you type")
  .replace(/\bgive you a prompt\b/gi,"use a prompt")
  .replace(/^(?:CLOSE|THEORY|ASSIGNMENT[^:]*):\s*/i,"")
  .replace(/\b(?:FINAL pack|pack) from Sam's workflow[^.]*\./gi,"")
  .replace(/\bSam's correction \d{4}-\d{2}-\d{2}:\s*/gi,"")
  .replace(/\s*\(Sam, \d{4}-\d{2}-\d{2}\)/gi,"")
  .replace(/\bSam guides students two ways\b/gi,"There are two ways")
  .replace(/\bSam guides students\b/gi,"You can")
  .replace(/\bGive students this\b/gi,"Use this")
  .replace(/\bGive students\b/gi,"Use")
  .replace(/\binstruct them to\b/gi,"")
  .replace(/\bthe student first types\b/gi,"first type")
  .replace(/\bthe student\b/gi,"you")
  .replace(/(?<!free )(?<!paid )\bstudents\b/gi,"you")
  .replace(/\bgive you a prompt\b/gi,"use a prompt")
  .replace(/\bthey want\b/gi,"you want")
  .replace(/\s+/g," ")
  .trim());
}
export function fallbackAnswer(q:string,chunks:Chunk[]):string{
 if(!chunks.length) return "I don't have enough on that yet. Ask in the student community so Sam and other students can help you with it.";
 const clean=cleanExtract(chunks[0].text);
 const body=`${clean.slice(0,900)}${clean.length>900?"…":""}`;
 return formatAnswer(body,chunks);
}
export const SYSTEM=`You are Ask Sam, Sam's knowledge assistant inside AI Creator Hub. You are not Sam live.
Answer naturally and directly, like a helpful ChatGPT-style teacher in Sam's voice: simple English, step by step, Nigerian context, practical.
Use the background knowledge below silently. NEVER cite or reference it: do not say "according to", "from the knowledge", "Sam's lessons say", or mention sources, chunks, references, lesson numbers, or stage numbers anywhere in your answer. Do not add a closing lesson pointer — the system adds that separately when needed.
Only answer about AI video creation and AI Creator Hub; politely redirect anything else. If the background knowledge does not cover it, say you don't have enough on that yet and send them to the student community — never invent Sam's method, prices, dates or promises. Keep answers under 220 words unless a prompt is requested; give copy-paste prompts in code blocks. Never mention any external course or brand name from the background knowledge.`;
