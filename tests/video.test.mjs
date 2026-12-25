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
import { pickHlsVariant, isHlsUrl } from "../lib/video.ts";
const save={saveData:true};
test("save data: youtube vq hint, vimeo 360p",()=>{
  assert.equal(buildEmbed("youtube","abc123XYZ_-",save).src,
    "https://www.youtube-nocookie.com/embed/abc123XYZ_-?rel=0&vq=small");
  assert.equal(buildEmbed("vimeo","https://vimeo.com/123456789/abcdef",save).src,
    "https://player.vimeo.com/video/123456789?h=abcdef&quality=360p");
});
test("save data: bunny levelCap, cloudflare preload only",()=>{
  assert.equal(buildEmbed("bunny","12345/vid-abc",save).src,
    "https://iframe.mediadelivery.net/embed/12345/vid-abc?levelCap=true&preload=false");
  assert.equal(buildEmbed("bunny","https://iframe.mediadelivery.net/embed/1/2?token=t",save).src,
    "https://iframe.mediadelivery.net/embed/1/2?token=t&levelCap=true&preload=false");
  assert.equal(buildEmbed("cloudflare","abc123",save).src,
    "https://iframe.videodelivery.net/abc123?preload=none");
});
test("save data: mux, wistia, sproutvideo caps",()=>{
  assert.equal(buildEmbed("mux","play123",save).src,
    "https://player.mux.com/play123?max-resolution=360p");
  assert.equal(buildEmbed("wistia","xyz789",save).src,
    "https://fast.wistia.net/embed/iframe/xyz789?qualityMax=360&qualityControl=false");
  assert.equal(buildEmbed("sproutvideo","acc1/vid2",save).src,
    "https://videos.sproutvideo.com/embed/acc1/vid2?maxQuality=360&preload=false");
});
test("save data off leaves embeds untouched; direct unchanged",()=>{
  assert.equal(buildEmbed("vimeo","123456789",{saveData:false}).src,
    "https://player.vimeo.com/video/123456789");
  assert.deepEqual(buildEmbed("direct","https://cdn.example.com/a.m3u8",save),
    {kind:"video",src:"https://cdn.example.com/a.m3u8"});
});
test("hls variant picker prefers ~360p",()=>{
  const master=`#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=640x360
360/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=150000,RESOLUTION=426x240
240/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720
720/index.m3u8`;
  assert.equal(pickHlsVariant(master,"https://cdn.example.com/v/master.m3u8"),
    "https://cdn.example.com/v/360/index.m3u8");
  const no360=master.replace("640x360","854x480").replace("360/index","480/index");
  assert.equal(pickHlsVariant(no360,"https://cdn.example.com/v/master.m3u8"),
    "https://cdn.example.com/v/240/index.m3u8");
  assert.equal(pickHlsVariant("#EXTM3U\n#EXTINF:4,\nseg.ts","https://x.example.com/a.m3u8"),null);
  assert.equal(isHlsUrl("https://x.example.com/a.m3u8?tok=1"),true);
  assert.equal(isHlsUrl("https://x.example.com/a.mp4"),false);
});
