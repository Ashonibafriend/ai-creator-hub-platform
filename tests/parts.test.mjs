import test from "node:test"; import assert from "node:assert";
import { lessonParts, resumePartId } from "../lib/parts.ts";
const base={slug:"ugc-videos",steps:[["Idea",""]],videoProvider:"youtube",videoId:""};
test("Lesson 2 defaults Theory + 6 stages",()=>{
  const p=lessonParts(base); assert.equal(p.length,7);
  assert.match(p[0].title,/Theory/); assert.match(p[6].title,/Edit/);});
test("existing lesson video becomes Part 1 fallback",()=>{
  const p=lessonParts({...base,videoId:"abc123",videoProvider:"vimeo"});
  assert.equal(p[0].videoId,"abc123"); assert.equal(p[0].videoProvider,"vimeo");
  assert.equal(p[1].videoId,"");});
test("stored parts win over defaults and fallback",()=>{
  const p=lessonParts({...base,videoId:"old",parts:[{id:"a",title:"Intro",videoProvider:"youtube",videoId:"new",duration:"2:10"}]});
  assert.equal(p.length,1); assert.equal(p[0].videoId,"new");});
test("other lessons derive Theory + existing steps",()=>{
  const p=lessonParts({slug:"animation",steps:[["Idea",""],["Create",""]],videoProvider:"youtube",videoId:""});
  assert.deepEqual(p.map(x=>x.title),["Theory","Idea","Create"]);});
test("resume: current, else first undone",()=>{
  const p=lessonParts(base);
  assert.equal(resumePartId(p,{done:[p[0].id],current:p[2].id}),p[2].id);
  assert.equal(resumePartId(p,{done:[p[0].id],current:""}),p[1].id);});
