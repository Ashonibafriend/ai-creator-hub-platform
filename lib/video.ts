// Per-lesson video source picker: build a safe embed from a pasted link or ID.
// Providers: youtube | vimeo | bunny | cloudflare | mux | wistia | sproutvideo | direct
//
// Save-data mode (Sam, 2026-12-25): when opts.saveData is on, ask each host
// for its lowest usable quality (~360p — readable slides/screen text, not
// 144p mush). Honest best-effort per host:
//   youtube    vq=small hint only; YouTube may override by connection.
//   vimeo      quality=360p.
//   bunny      levelCap=true caps quality at the player's rendered size
//              (~phone width), preload=false.
//   cloudflare no quality-cap parameter exists; preload=none only, the
//              player still adapts to the connection.
//   mux        max-resolution=360p (renditions above are excluded).
//   wistia     qualityMax=360 + qualityControl=false (true cap).
//   sprout     maxQuality=360 ceiling for adaptive bitrate, preload=false.
//   direct     MP4 is a single file (quality can't change; preload=none in
//              the player). HLS: pickHlsVariant() chooses the ~360p variant
//              playlist from the master playlist.
export type VideoProvider = "youtube"|"vimeo"|"bunny"|"cloudflare"|"mux"|"wistia"|"sproutvideo"|"direct";
export const VIDEO_PROVIDERS: {id:VideoProvider;label:string;hint:string}[] = [
  {id:"youtube",label:"YouTube",hint:"Paste the video link or ID"},
  {id:"vimeo",label:"Vimeo",hint:"Paste the Vimeo link or numeric ID"},
  {id:"bunny",label:"Bunny Stream",hint:"Paste libraryId/videoId or the Bunny embed link"},
  {id:"cloudflare",label:"Cloudflare Stream",hint:"Paste the video UID or embed link"},
  {id:"mux",label:"Mux",hint:"Paste the Mux playback ID"},
  {id:"wistia",label:"Wistia",hint:"Paste the Wistia link or media ID"},
  {id:"sproutvideo",label:"SproutVideo",hint:"Paste accountId/videoId or the SproutVideo embed link"},
  {id:"direct",label:"Direct MP4 / HLS link",hint:"Paste a direct .mp4, .webm or .m3u8 URL"},
];
export interface Embed { kind:"iframe"|"video"; src:string }
export interface EmbedOptions { saveData?:boolean }
const clean = (s:string)=> (s||"").trim();
// Append/override query params on an embed URL, preserving any already there
// (e.g. a pasted Bunny/SproutVideo link with token params).
function withParams(src:string, params:Record<string,string>): string {
  try {
    const u = new URL(src);
    for (const [k,v] of Object.entries(params)) u.searchParams.set(k,v);
    return u.toString();
  } catch { return src; }
}
export function buildEmbed(provider:VideoProvider, input:string, opts:EmbedOptions={}): Embed|null {
  const v = clean(input); if(!v) return null;
  const save = !!opts.saveData;
  switch(provider){
    case "youtube": {
      const m = v.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/) || v.match(/^([\w-]{6,})$/);
      if(!m) return null;
      const src = `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
      return {kind:"iframe",src: save ? withParams(src,{vq:"small"}) : src};
    }
    case "vimeo": {
      const m = v.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\w]+))?/) || v.match(/^(\d+)$/);
      if(!m) return null;
      const hash = m[2] ? `?h=${m[2]}` : "";
      const src = `https://player.vimeo.com/video/${m[1]}${hash}`;
      return {kind:"iframe",src: save ? withParams(src,{quality:"360p"}) : src};
    }
    case "bunny": {
      const base = /^https?:\/\//.test(v) ? v
        : (()=>{ const m = v.match(/^(\d+)\/([\w-]+)$/);
            return m ? `https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}` : null; })();
      if(!base) return null;
      return {kind:"iframe",src: save ? withParams(base,{levelCap:"true",preload:"false"}) : base};
    }
    case "cloudflare": {
      const base = /^https?:\/\//.test(v) ? v
        : /^[\w-]+$/.test(v) ? `https://iframe.videodelivery.net/${v}` : null;
      if(!base) return null;
      return {kind:"iframe",src: save ? withParams(base,{preload:"none"}) : base};
    }
    case "mux": {
      const m = v.match(/player\.mux\.com\/([\w-]+)/) || v.match(/^([\w-]+)$/);
      if(!m) return null;
      const src = `https://player.mux.com/${m[1]}`;
      return {kind:"iframe",src: save ? withParams(src,{"max-resolution":"360p"}) : src};
    }
    case "wistia": {
      const m = v.match(/wistia\.(?:com|net)\/(?:medias|embed\/iframe)\/([\w]+)/) || v.match(/^([\w]+)$/);
      if(!m) return null;
      const src = `https://fast.wistia.net/embed/iframe/${m[1]}`;
      return {kind:"iframe",src: save ? withParams(src,{qualityMax:"360",qualityControl:"false"}) : src};
    }
    case "sproutvideo": {
      const base = /^https?:\/\//.test(v) ? v
        : (()=>{ const m = v.match(/^([\w-]+)\/([\w-]+)$/);
            return m ? `https://videos.sproutvideo.com/embed/${m[1]}/${m[2]}` : null; })();
      if(!base) return null;
      return {kind:"iframe",src: save ? withParams(base,{maxQuality:"360",preload:"false"}) : base};
    }
    case "direct": {
      return /^https?:\/\/\S+\.(mp4|webm|m3u8)(\?\S*)?$/i.test(v) ? {kind:"video",src:v} : null;
    }
  }
}

// Save-data HLS: choose the variant playlist closest to 360p from a master
// playlist (prefer a 300–400p rung, else the smallest rung ≥240p, else the
// largest below that; no RESOLUTION tags → lowest BANDWIDTH). Returns an
// absolute URL, or null if the text has no variants (caller keeps master).
export function pickHlsVariant(masterText:string, masterUrl:string): string|null {
  const lines = (masterText||"").split(/\r?\n/);
  const variants:{height:number|null;bandwidth:number|null;uri:string}[] = [];
  for (let i=0;i<lines.length;i++){
    if (!lines[i].startsWith("#EXT-X-STREAM-INF")) continue;
    const res = lines[i].match(/RESOLUTION=\d+x(\d+)/);
    const bw = lines[i].match(/BANDWIDTH=(\d+)/);
    const uri = lines.slice(i+1).find(l=>l.trim() && !l.startsWith("#"))?.trim();
    if (uri) variants.push({height:res?Number(res[1]):null,
      bandwidth:bw?Number(bw[1]):null,uri});
  }
  if (!variants.length) return null;
  const withHeight = variants.filter(v=>v.height!==null);
  let pick: typeof variants[number];
  if (withHeight.length){
    const near360 = withHeight.filter(v=>v.height!>=300 && v.height!<=400)
      .sort((a,b)=>Math.abs(a.height!-360)-Math.abs(b.height!-360));
    const atLeast240 = withHeight.filter(v=>v.height!>=240)
      .sort((a,b)=>a.height!-b.height!);
    const below = [...withHeight].sort((a,b)=>b.height!-a.height!);
    pick = near360[0] || atLeast240[0] || below[0];
  } else {
    pick = [...variants].sort((a,b)=>(a.bandwidth??Infinity)-(b.bandwidth??Infinity))[0];
  }
  try { return new URL(pick.uri, masterUrl).toString(); }
  catch { return null; }
}
export const isHlsUrl = (src:string)=> /\.m3u8(\?|$)/i.test(src||"");
