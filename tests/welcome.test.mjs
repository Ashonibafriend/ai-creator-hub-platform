import { test } from "node:test";
import assert from "node:assert";
// Node 24 strips types, so we can import the TS module directly.
import { DEFAULT_WELCOME, autoplaySrc, welcomeExpanded, welcomeHasContent,
  welcomeParagraphs } from "../lib/welcome.ts";

test("default welcome: draft text, no video (text only), no income claims", () => {
  assert.equal(DEFAULT_WELCOME.enabled, true);
  assert.equal(DEFAULT_WELCOME.draft, true);
  assert.equal(DEFAULT_WELCOME.videoId, "");
  assert.match(DEFAULT_WELCOME.body, /9 lessons/);
  assert.match(DEFAULT_WELCOME.body, /\{price\}/);
  assert.doesNotMatch(DEFAULT_WELCOME.body, /guarantee|make ₦|earn ₦|million/i);
});

test("paragraphs fill in name and price, split on blank lines", () => {
  const ps = welcomeParagraphs("Hi {name}.\n\nUnlock for {price}.\n\n\nBye {name}.", "Adaeze", "₦1,500");
  assert.deepEqual(ps, ["Hi Adaeze.", "Unlock for ₦1,500.", "Bye Adaeze."]);
  assert.deepEqual(welcomeParagraphs("", "Adaeze", "₦1,500"), []);
});

test("expanded until dismissed; editing (new stamp) re-shows; off hides", () => {
  const w = { ...DEFAULT_WELCOME };
  assert.equal(welcomeExpanded(w, ""), true);                 // new student
  assert.equal(welcomeExpanded(w, w.updatedAt), false);       // dismissed -> slim bar
  const edited = { ...w, updatedAt: "2026-12-21T00:00:00.000Z" };
  assert.equal(welcomeExpanded(edited, w.updatedAt), true);   // Sam edited -> expanded again
  assert.equal(welcomeHasContent({ ...w, enabled: false }), false);
  assert.equal(welcomeHasContent({ ...w, heading: "", body: "", videoId: "" }), false);
  assert.equal(welcomeHasContent({ ...w, heading: "", body: "", videoId: "abc123" }), true);
});

test("autoplay params per host, preserving existing query", () => {
  assert.equal(autoplaySrc("youtube", "https://www.youtube-nocookie.com/embed/x?rel=0"),
    "https://www.youtube-nocookie.com/embed/x?rel=0&autoplay=1");
  assert.equal(autoplaySrc("vimeo", "https://player.vimeo.com/video/123"),
    "https://player.vimeo.com/video/123?autoplay=1");
  assert.equal(autoplaySrc("wistia", "https://fast.wistia.net/embed/iframe/xyz"),
    "https://fast.wistia.net/embed/iframe/xyz?autoPlay=true");
  assert.equal(autoplaySrc("mux", "https://player.mux.com/abc"),
    "https://player.mux.com/abc?autoplay=true");
});
