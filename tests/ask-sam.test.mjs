// Ask Sam format (Sam, 2026-12-29): natural answer, no references in the
// body, at most one final "For more details, check Lesson X in the course."
import { test } from "node:test";
import assert from "node:assert";
import { retrieve, fallbackAnswer, formatAnswer, lessonFooter, SYSTEM } from "../lib/server/ask-sam.ts";

const lesson2 = [{ source: "Lesson 2 — UGC Videos", text: "x" }];
const platform = [{ source: "AI Creator Hub", text: "x" }];

test("model references are stripped; one footer at the very end", () => {
  const out = formatAnswer(
    "According to Sam's knowledge, as covered in Lesson 2, Stage 1, start with a hook. [Lesson 2 — UGC Videos]\n\nFor more details, check Lesson 2 in the course.",
    lesson2);
  assert.equal(out,
    "start with a hook.\n\nFor more details, check Lesson 2 in the course.");
  assert.equal(out.match(/Lesson \d/g).length, 1);
});

test("platform/general and unknown answers get no lesson footer", () => {
  assert.equal(lessonFooter(platform), "");
  assert.equal(lessonFooter([]), "");
  assert.ok(!fallbackAnswer("zzzqqq", []).includes("Lesson"));
});

test("fallback extract has no source label, only the final pointer", () => {
  const chunks = retrieve("how do I keep my character face consistent");
  const out = fallbackAnswer("how do I keep my character face consistent", chunks);
  assert.ok(!/^From /m.test(out));
  assert.ok(!/according to/i.test(out));
  assert.ok(out.endsWith("For more details, check Lesson 1 in the course."));
  assert.equal(out.match(/Lesson \d/g).length, 1);
});

test("system prompt forbids referencing", () => {
  assert.match(SYSTEM, /NEVER cite or reference/);
  assert.match(SYSTEM, /Do not add a closing lesson pointer/);
});
