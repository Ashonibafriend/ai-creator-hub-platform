// Per-lesson video source picker: build a safe embed from a pasted link or ID.
// Providers: youtube | vimeo | bunny | cloudflare | mux | wistia | sproutvideo | direct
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
const clean = (s:string)=> (s||"").trim();
export function buildEmbed(provider:VideoProvider, input:string): Embed|null {
  const v = clean(input); if(!v) return null;
  switch(provider){
    case "youtube": {
      const m = v.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/) || v.match(/^([\w-]{6,})$/);
      return m ? {kind:"iframe",src:`https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`} : null;
    }
    case "vimeo": {
      const m = v.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\w]+))?/) || v.match(/^(\d+)$/);
      if(!m) return null;
      const hash = m[2] ? `?h=${m[2]}` : "";
      return {kind:"iframe",src:`https://player.vimeo.com/video/${m[1]}${hash}`};
    }
    case "bunny": {
      if(/^https?:\/\//.test(v)) return {kind:"iframe",src:v};
      const m = v.match(/^(\d+)\/([\w-]+)$/);
      return m ? {kind:"iframe",src:`https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}`} : null;
    }
    case "cloudflare": {
      if(/^https?:\/\//.test(v)) return {kind:"iframe",src:v};
      return /^[\w-]+$/.test(v) ? {kind:"iframe",src:`https://iframe.videodelivery.net/${v}`} : null;
    }
    case "mux": {
      const m = v.match(/player\.mux\.com\/([\w-]+)/) || v.match(/^([\w-]+)$/);
      return m ? {kind:"iframe",src:`https://player.mux.com/${m[1]}`} : null;
    }
    case "wistia": {
      const m = v.match(/wistia\.(?:com|net)\/(?:medias|embed\/iframe)\/([\w]+)/) || v.match(/^([\w]+)$/);
      return m ? {kind:"iframe",src:`https://fast.wistia.net/embed/iframe/${m[1]}`} : null;
    }
    case "sproutvideo": {
      if(/^https?:\/\//.test(v)) return {kind:"iframe",src:v};
      const m = v.match(/^([\w-]+)\/([\w-]+)$/);
      return m ? {kind:"iframe",src:`https://videos.sproutvideo.com/embed/${m[1]}/${m[2]}`} : null;
    }
    case "direct": {
      return /^https?:\/\/\S+\.(mp4|webm|m3u8)(\?\S*)?$/i.test(v) ? {kind:"video",src:v} : null;
    }
  }
}
