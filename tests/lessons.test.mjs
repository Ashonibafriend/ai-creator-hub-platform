import { test } from "node:test";
import assert from "node:assert";
import { blankLesson, certificateState, publishedLessons, uniqueSlug, isScheduled, isPublished, lagosLocalToISO, isoToLagosLocal, formatWAT } from "../lib/lessons.ts";
import { lessonFromRow, syncDiff } from "../lib/prod.ts";
const base=(slug,n,published=true)=>({slug,n,title:slug,subtitle:"",intro:[],definitionTitle:"",definition:[],definitionPoints:[],definitionClose:"",purposeLead:"",purpose:[],audienceLead:"",audience:[],audienceClose:"",steps:[],image:"",videoProvider:"youtube",videoId:"",published});
test("new lesson defaults draft, next number, unique slug, parts ready",()=>{
 const lessons=[base("ai-product-photos",9)];
 const l=blankLesson({title:"AI Product Photos!",subtitle:"Sell",description:"Learn"},lessons);
 assert.equal(l.slug,"ai-product-photos-2"); assert.equal(l.n,10);
 assert.equal(l.published,false); assert.equal(l.parts.length,7);
 assert.deepEqual(l.intro,["Learn"]);
 assert.equal(uniqueSlug("New",lessons),"new");
});
test("drafts hidden and certificate total is published only",()=>{
 const lessons=[base("a",1),base("b",2),base("draft",3,false)];
 assert.deepEqual(publishedLessons(lessons).map(l=>l.slug),["a","b"]);
 assert.deepEqual(certificateState(lessons,["a","b"],false),
  {total:2,done:2,allDone:true,earned:true});
 // New published lesson after issuing: certificate stays earned.
 assert.equal(certificateState([...lessons,base("c",4)],["a","b"],true).earned,true);
 assert.equal(certificateState([...lessons,base("c",4)],["a","b"],true).allDone,false);
});
test("row mapping carries published flag; catalog rows default published",()=>{
 assert.equal(lessonFromRow({slug:"x",position:10,title:"X",body:{},published:false}).published,false);
 assert.equal(lessonFromRow({slug:"x",position:1,title:"X",body:{}}).published,true);
});
test("sync inserts new draft, publishes, deletes draft only",async()=>{
 const writes=[]; const rest={insert:async(t,r)=>writes.push(["insert",t,r]),
  update:async(t,q,r)=>writes.push(["update",t,q,r]),
  remove:async(t,q)=>writes.push(["remove",t,q]),
  upsert:async()=>{},select:async()=>[]};
 const state=lessons=>({user:{id:"admin",name:"Sam",email:"s@x",role:"admin"},
  onboarding:null,started:[],notes:{},playback:{},lastLesson:"",lowData:false,
  partProgress:{},submissions:[],certificate:null,access:{},completed:[],
  lessons,resources:[],resourceCatalog:[],posts:[],comments:[],purchases:[],
  bookings:[],students:[],announcements:[],dismissedAnnouncements:[],
  coupons:[],events:[],referralCode:"",referredBy:"",welcomeDismissedFor:"",
  settings:{prices:{},orderBump:{},referralReward:{},welcome:{},cohortStart:"",cohortEnd:""}});
 const draft={...base("new",10,false),id:"uuid-10",parts:[]};
 await syncDiff(rest,state([base("a",1)]),state([base("a",1),draft]));
 assert.equal(writes[0][0],"insert"); assert.equal(writes[0][2].published,false);
 assert.equal(writes[0][2].position,10);
 writes.length=0;
 await syncDiff(rest,state([draft]),state([{...draft,published:true}]));
 assert.equal(writes[0][0],"update"); assert.equal(writes[0][3].published,true);
 writes.length=0;
 await syncDiff(rest,state([draft,base("a",1)]),state([]));
 assert.deepEqual(writes.map(w=>w[0]),["remove"]); // published never deleted
});

test("scheduled lesson hidden until due, then live; WAT conversion",()=>{
 const future=new Date(Date.now()+86400000).toISOString();
 const past=new Date(Date.now()-60000).toISOString();
 const sched={...base("sched",10,false),publishAt:future};
 const due={...base("due",11,false),publishAt:past};
 assert.equal(isScheduled(sched),true); assert.equal(isPublished(sched),false);
 assert.equal(isScheduled(due),false); assert.equal(isPublished(due),true);
 assert.deepEqual(publishedLessons([base("a",1),sched,due]).map(l=>l.slug),["a","due"]);
 // certificate counts only live lessons
 assert.equal(certificateState([base("a",1),sched],["a"],false).allDone,true);
 // Lagos wall time 9am = 08:00 UTC
 assert.equal(lagosLocalToISO("2027-01-02T09:00"),"2027-01-02T08:00:00.000Z");
 assert.equal(isoToLagosLocal("2027-01-02T08:00:00.000Z"),"2027-01-02T09:00");
 assert.match(formatWAT("2027-01-02T08:00:00.000Z"),/9:00.*WAT/);
 const made=blankLesson({title:"Later",publishAt:future},[base("a",1)]);
 assert.equal(made.published,false); assert.equal(made.publishAt,future);
 assert.equal(lessonFromRow({slug:"x",position:10,title:"X",
   body:{publishAt:future},published:false}).publishAt,future);
});
