// Free-course gate: return-to-lesson paths + open-redirect safety.
import { test } from "node:test";
import assert from "node:assert";
import { safeNext, signupHref, loginHref, lessonCtaHref } from "../lib/gate.ts";

test("lesson CTA: visitor goes to signup with return ticket, student straight in", () => {
  assert.equal(lessonCtaHref("ugc-videos", false),
    "/signup?next=%2Flearn%2Fugc-videos");
  assert.equal(lessonCtaHref("ugc-videos", true), "/learn/ugc-videos");
});
test("safeNext keeps same-site paths only", () => {
  assert.equal(safeNext("/learn/ugc-videos"), "/learn/ugc-videos");
  assert.equal(safeNext("/pricing"), "/pricing");
  assert.equal(safeNext("https://evil.example/phish"), "");
  assert.equal(safeNext("//evil.example/phish"), "");
  assert.equal(safeNext("/\\evil.example"), "");
  assert.equal(safeNext("javascript:alert(1)"), "");
  assert.equal(safeNext(""), ""); assert.equal(safeNext(null), "");
});
test("safeNext refuses auth-page loops", () => {
  assert.equal(safeNext("/login"), "");
  assert.equal(safeNext("/signup?next=/learn/x"), "");
  assert.equal(safeNext("/onboarding"), "");
});
test("auth hrefs omit empty next", () => {
  assert.equal(signupHref(), "/signup");
  assert.equal(loginHref("/learn/x"), "/login?next=%2Flearn%2Fx");
  assert.equal(loginHref("https://evil.example"), "/login");
});
