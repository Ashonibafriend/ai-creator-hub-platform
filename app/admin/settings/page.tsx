"use client";
import { useStore, type WelcomeSettings, PRODUCTION } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { VIDEO_PROVIDERS, VideoProvider, buildEmbed } from "@/lib/video";
import { DEFAULT_WELCOME } from "@/lib/welcome";
import { WelcomeMessageView } from "@/components/welcome";
import { IconAlert, IconCheck } from "@/components/icons";
export default function AdminSettings(){
  const {s,set}=useStore();
  const setPrice=(p:ProductId,v:number)=>set(x=>({...x,settings:{...x.settings,prices:{...x.settings.prices,[p]:v}}}));
  const setField=(k:string,v:any)=>set(x=>({...x,settings:{...x.settings,[k]:v}}));
  const welcome=s.settings.welcome;
  const welcomeEmbed=buildEmbed(welcome.videoProvider,welcome.videoId);
  // Any edit bumps the version stamp, so students who collapsed the old
  // message see the new one expanded. Editing the words clears "draft".
  const setWelcome=(patch:Partial<WelcomeSettings>)=>set(x=>({...x,settings:{...x.settings,
    welcome:{...x.settings.welcome,...patch,updatedAt:new Date().toISOString(),
      draft:patch.draft??(("heading" in patch||"body" in patch)?false:x.settings.welcome.draft)}}}));
  return <AdminShell title="Settings">
    <div className="card" style={{marginBottom:20}}>
      <h3>Welcome message {welcome.draft
        ? <span className="badge lock">Draft text — edit it to make it yours</span>
        : <span className="badge"><IconCheck size={13}/> Your text</span>}</h3>
      <p className="small muted">Shown at the top of every student&apos;s dashboard, above their
      progress. Text always shows; add a video and it appears under the text behind a
      tap-to-play poster, so students use no data until they tap. Leave the video empty
      for text only. Students can collapse it to a slim bar and reopen it anytime —
      editing it here shows the new version to everyone again.
      Write <code>{"{name}"}</code> for the student&apos;s first name and{" "}
      <code>{"{price}"}</code> for the Resources + Community price.</p>
      <label className="toggle-row">
        <input type="checkbox" checked={welcome.enabled}
          onChange={e=>setWelcome({enabled:e.target.checked})}/>
        Show the welcome message on student dashboards
      </label>
      <label htmlFor="welcome-heading">Heading</label>
      <input id="welcome-heading" value={welcome.heading}
        onChange={e=>setWelcome({heading:e.target.value})}/>
      <label htmlFor="welcome-body">Message text</label>
      <textarea id="welcome-body" rows={9} value={welcome.body}
        onChange={e=>setWelcome({body:e.target.value})}/>
      <p className="field-hint">Leave a blank line between paragraphs.</p>
      <label htmlFor="welcome-provider">Welcome video host (optional)</label>
      <select id="welcome-provider" value={welcome.videoProvider}
        onChange={e=>setWelcome({videoProvider:e.target.value as VideoProvider})}>
        {VIDEO_PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
      <label htmlFor="welcome-video">Welcome video link or ID (optional)</label>
      <input id="welcome-video" value={welcome.videoId} inputMode="url" autoComplete="off"
        spellCheck={false}
        placeholder={VIDEO_PROVIDERS.find(p=>p.id===welcome.videoProvider)?.hint}
        onChange={e=>setWelcome({videoId:e.target.value})}/>
      <p>{welcome.videoId.trim()
        ? (welcomeEmbed
          ? <span className="badge"><IconCheck size={13}/> Video set — tap-to-play on the dashboard</span>
          : <span className="badge lock"><IconAlert size={13}/> Link not recognised — students see text only</span>)
        : <span className="badge lock">No video yet — students see text only</span>}</p>
      {welcome.draft || <p><button type="button" className="btn ghost small"
        onClick={()=>setWelcome({heading:DEFAULT_WELCOME.heading,body:DEFAULT_WELCOME.body,draft:true})}>
        Restore the draft text</button></p>}
      <h4>Preview — as students see it</h4>
      <p className="small muted">Each student sees their own first name where this preview
      says “Student”.{welcome.enabled?"":" The message is switched off, so students do not see this right now."}</p>
      <WelcomeMessageView welcome={welcome} firstName="Student"
        price={naira(s.settings.prices.resources)}/>
      <p className="small muted" role="status">Changes save automatically
      {welcome.enabled?" and are live on student dashboards.":" — switch it on above to show it to students."}</p>
    </div>
    <div className="card" style={{marginBottom:20}}>
      <h3>Prices (₦)</h3>
      <p className="small muted">Your chosen prices: Resources + Community ₦1,500, Cohort ₦25,000, Private 1-on-1 ₦65,000.
      Change them here and every page updates.</p>
      {(Object.keys(PRODUCTS) as ProductId[]).map(p=><div key={p}>
        <label htmlFor={`price-${p}`}>{PRODUCTS[p].name} price (₦)</label>
        <input id={`price-${p}`} type="number" inputMode="numeric" min={0} value={s.settings.prices[p]}
          onChange={e=>setPrice(p,Number(e.target.value))}/></div>)}
    </div>
    <div className="card" style={{marginBottom:20}}>
      <h3>Cohort dates</h3>
      <label htmlFor="cs">Cohort start date</label>
      <input id="cs" type="date" value={s.settings.cohortStart} onChange={e=>setField("cohortStart",e.target.value)}/>
      <label htmlFor="ce">Cohort end date</label>
      <input id="ce" type="date" value={s.settings.cohortEnd} onChange={e=>setField("cohortEnd",e.target.value)}/>
    </div>
    <div className="card">
      <h3>HighLevel connection</h3>
      <p className="small muted">When live, every new student is sent to HighLevel automatically with tags:
      free-student, paid-resources, cohort-interest, private-interest — so your email follow-ups run themselves.
      Connection keys go in the server settings (.env), never on this page.</p>
      <label htmlFor="hl">HighLevel location (sub-account) ID</label>
      <input id="hl" autoComplete="off" spellCheck={false} value={s.settings.highlevelLocationId} placeholder="Paste after connecting HighLevel"
        onChange={e=>setField("highlevelLocationId",e.target.value)}/>
      <p>Status: {s.settings.highlevelLocationId
        ? <span className="badge">Location ID saved — connect API key on the server to go live</span>
        : <span className="badge lock">Not connected yet</span>}</p>
    </div>
    <div className="card" style={{marginTop:20}}>
      <h3>Owner tools</h3>
      <p className="small muted">Coupons and the order-bump price live in Coupons &amp; Order Bump.
      The referral reward (off by default) lives in Referrals. Announcements are in-app only — no email.</p>
      <p><a href="/admin/coupons">Coupons &amp; order bump →</a><br/>
      <a href="/admin/referrals">Referrals &amp; reward →</a><br/>
      <a href="/admin/announcements">Announcements →</a><br/>
      <a href="/admin/analytics">Funnel analytics →</a></p>
    </div>
    {!PRODUCTION && <p className="small muted">Demo preview: settings save on this device. Live settings save to the database.</p>}
  </AdminShell>;
}
