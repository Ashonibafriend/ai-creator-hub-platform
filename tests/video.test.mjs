import { test } from "node:test";
import assert from "node:assert";
// Node 24 strips types, so we can import the TS module directly.
import { buildEmbed } from "../lib/video.ts";
test("youtube link and id",()=>{
  assert.equal(buildEmbed("youtube","https://www.youtube.com/watch?v=abc123XYZ_-").src,"https://www.youtube-nocookie.com/embed/abc123XYZ_-?rel=0");
  assert.equal(buildEmbed("youtube","https://youtu.be/abc123XYZ_-").kind,"iframe");
});
test("vimeo with hash",()=>{
  assert.equal(buildEmbed("vimeo","https://vimeo.com/123456789/abcdef").src,"https://player.vimeo.com/video/123456789?h=abcdef");
  assert.equal(buildEmbed("vimeo","123456789").src,"https://player.vimeo.com/video/123456789");
});
test("bunny library/video and embed url",()=>{
  assert.equal(buildEmbed("bunny","12345/vid-abc").src,"https://iframe.mediadelivery.net/embed/12345/vid-abc");
  assert.equal(buildEmbed("bunny","https://iframe.mediadelivery.net/embed/1/2").kind,"iframe");
});
test("cloudflare, mux, wistia, sproutvideo",()=>{
  assert.equal(buildEmbed("cloudflare","abc123").src,"https://iframe.videodelivery.net/abc123");
  assert.equal(buildEmbed("mux","play123").src,"https://player.mux.com/play123");
  assert.equal(buildEmbed("wistia","https://sam.wistia.com/medias/xyz789").src,"https://fast.wistia.net/embed/iframe/xyz789");
  assert.equal(buildEmbed("sproutvideo","acc1/vid2").src,"https://videos.sproutvideo.com/embed/acc1/vid2");
});
test("direct and invalid",()=>{
  assert.deepEqual(buildEmbed("direct","https://cdn.example.com/a.mp4"),{kind:"video",src:"https://cdn.example.com/a.mp4"});
  assert.equal(buildEmbed("direct","https://example.com/page"),null);
  assert.equal(buildEmbed("youtube",""),null);
});
