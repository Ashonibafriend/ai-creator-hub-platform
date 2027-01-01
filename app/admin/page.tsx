"use client";
// Lecturer / admin dashboard — the first screen for the admin ("/" sends a
// logged-in admin here). All the relevant KPIs in one place.
//
// DEMO DATA, clearly labelled: student/conversion/completion figures come
// from the seeded example students (lib/seed.ts) and "example revenue" is
// those example students valued at Sam's real prices. Real activity on
// this device (demo checkouts, bookings, community posts) is shown
// separately. Once Supabase + Paystack are connected, every KPI below reads
// live data instead: students/progress/community from Supabase, revenue and
// purchases from Paystack-confirmed payments.
import Link from "next/link";
import { useStore, PRODUCTION } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { AdminShell } from "@/components/admin";
import { accessLabel } from "@/lib/owner";
import { PRODUCTS, ProductId, naira } from "@/lib/config";

function Bar({label,pct,display,tan}:{label:string;pct:number;display:string;tan?:boolean}){
  const w=Math.max(0,Math.min(100,pct));
  return <div className="bar-row">
    <span>{label}</span>
    <span className="bar-track" role="img" aria-label={`${label}: ${display}`}>
      <span className={`bar-fill${tan?" tan":""}`} style={{display:"block",width:`${w}%`}}/></span>
    <strong>{display}</strong>
  </div>;
}
function Kpi({num,label,sub}:{num:string;label:string;sub?:string}){
  return <div className="kpi"><div className="num">{num}</div>
    <div className="label">{label}</div>
    {sub && <div className="small muted">{sub}</div>}</div>;
}

export default function Admin(){
  const {s}=useStore();
  const totalLessons=publishedLessons(s.lessons).length;

  // --- Students (CRM state: labelled examples + demo signups) ---
  const students=s.students;
  const freeStudents=students.filter(st=>st.products.length===0).length;
  const paidStudents=students.length-freeStudents;
  const conversion=students.length?Math.round(paidStudents/students.length*100):0;
  const cohortMembers=students.filter(st=>st.products.includes("cohort")).length;
  const avgProgress=students.length
    ? students.reduce((a,st)=>a+st.progress,0)/students.length : 0;
  const avgCompletion=totalLessons?Math.round(avgProgress/totalLessons*100):0;
  const finished=students.filter(st=>st.progress>=totalLessons).length;

  // --- Revenue ---
  // Example revenue: example students' access valued at Sam's real prices.
  const exampleByOffer=(Object.keys(PRODUCTS) as ProductId[]).map(id=> PRODUCTION ? ({
    id, name:PRODUCTS[id].name,
    count:s.purchases.filter(p=>p.product===id).length,
    amount:s.purchases.filter(p=>p.product===id).reduce((a,p)=>a+p.amount,0),
  }) : ({
    id, name:PRODUCTS[id].name,
    count:students.filter(st=>st.products.includes(id)).length,
    amount:students.filter(st=>st.products.includes(id)).length*s.settings.prices[id],
  }));
  const exampleRevenue=exampleByOffer.reduce((a,o)=>a+o.amount,0);
  const examplePurchases=exampleByOffer.reduce((a,o)=>a+o.count,0);
  const maxExample=Math.max(1,...exampleByOffer.map(o=>o.amount));
  // Demo activity on this device (real demo checkouts, no real money).
  const demoRevenue=s.purchases.reduce((a,p)=>a+p.amount,0);
  const demoByOffer=(Object.keys(PRODUCTS) as ProductId[]).map(id=>({
    id, name:PRODUCTS[id].name,
    count:s.purchases.filter(p=>p.product===id).length,
    amount:s.purchases.filter(p=>p.product===id).reduce((a,p)=>a+p.amount,0),
  }));

  // --- Content & community (from the store) ---
  const videosAdded=publishedLessons(s.lessons).filter(l=>l.videoId).length;
  const exampleResources=s.resources.filter(r=>r.example).length;
  const realResources=s.resources.length-exampleResources;
  const visiblePosts=s.posts.filter(p=>!p.hidden).length;
  const hiddenPosts=s.posts.length-visiblePosts;
  const totalLikes=s.posts.reduce((a,p)=>a+p.likes.length,0);
  const privateBookings=s.bookings.filter(b=>b.type==="private").length;

  const recentStudents=[...students].sort((a,b)=>b.joined.localeCompare(a.joined));
  const recentPayments=s.purchases.slice(0,5);

  return <AdminShell title="Lecturer dashboard">
    <p className="lead">Your KPIs at a glance.{PRODUCTION
      ? " Live students, progress, community and Paystack-confirmed payments."
      : <> Student figures below are <strong>example data</strong> (prices are
        your real ones) — once Supabase and Paystack are connected, this
        dashboard reads live data automatically.</>}</p>

    <h2>Students {!PRODUCTION && <span className="badge lock">Example data</span>}</h2>
    <div className="kpi-grid bento">
      <Kpi num={String(students.length)} label="Total students"/>
      <Kpi num={String(freeStudents)} label="Free students"/>
      <Kpi num={String(paidStudents)} label="Paid students"/>
      <Kpi num={`${conversion}%`} label="Free → paid conversion"/>
      <Kpi num={`${avgCompletion}%`} label="Average lesson completion"
        sub={`${avgProgress.toFixed(1)} of ${totalLessons} lessons per student`}/>
      <Kpi num={String(finished)} label="Finished all lessons"/>
      <Kpi num={String(cohortMembers)} label="Cohort members"
        sub={!PRODUCTION && s.access.cohort?"Plus your demo account is in the cohort":""}/>
      <Kpi num={String(privateBookings)} label="Private session requests"
        sub={PRODUCTION?"Requested by private students":"Booked on this device (demo)"}/>
    </div>
    <div className="card">
      <h3>Free vs paid</h3>
      <Bar label="Free" pct={students.length?freeStudents/students.length*100:0}
        display={`${freeStudents} student${freeStudents===1?"":"s"}`} tan/>
      <Bar label="Paid" pct={conversion} display={`${paidStudents} (${conversion}%)`}/>
      <h3 style={{marginTop:20}}>Student progress</h3>
      {recentStudents.map(st=><Bar key={st.email} label={st.name.replace("Example Student — ","")}
        pct={totalLessons?st.progress/totalLessons*100:0}
        display={`${st.progress}/${totalLessons}`}/>)}
      <p className="small muted"><Link href="/admin/students">See all students →</Link></p>
    </div>

    <h2 style={{marginTop:36}}>Revenue {!PRODUCTION && <span className="badge lock">Example data · real prices</span>}</h2>
    <div className="kpi-grid bento">
      <Kpi num={naira(exampleRevenue)} label={PRODUCTION?"Total revenue":"Example revenue"}
        sub={PRODUCTION?"Paystack-confirmed payments":"Example students at your real prices — not real sales"}/>
      <Kpi num={String(examplePurchases)} label={PRODUCTION?"Purchases":"Example purchases"}/>
      <Kpi num={examplePurchases?naira(Math.round(exampleRevenue/examplePurchases)):"₦0"}
        label={PRODUCTION?"Average order":"Example average order"}/>
      {!PRODUCTION && <Kpi num={naira(demoRevenue)} label="Demo checkout revenue (this device)"
        sub={`${s.purchases.length} demo purchase${s.purchases.length===1?"":"s"} · no real money moved`}/>}
    </div>
    <div className="card">
      <h3>{PRODUCTION?"Revenue by offer":"Example revenue by offer"}</h3>
      {exampleByOffer.map(o=><Bar key={o.id} label={o.name}
        pct={o.amount/maxExample*100}
        display={`${naira(o.amount)} · ${o.count} sale${o.count===1?"":"s"}`}/>)}
      {!PRODUCTION && <><h3 style={{marginTop:20}}>Demo checkouts on this device, by offer</h3>
      {demoByOffer.map(o=><Bar key={o.id} label={o.name} tan
        pct={demoRevenue?o.amount/demoRevenue*100:0}
        display={`${naira(o.amount)} · ${o.count}`}/>)}</>}
      <p className="small muted">Live revenue comes from Paystack-confirmed payments.
        Your prices: Resources + Community {naira(s.settings.prices.resources)},
        Cohort {naira(s.settings.prices.cohort)}, Private {naira(s.settings.prices.private)} —
        editable in <Link href="/admin/settings">Settings</Link>.</p>
    </div>

    <h2 style={{marginTop:36}}>Content &amp; community</h2>
    <div className="kpi-grid bento">
      <Kpi num={`${videosAdded}/${totalLessons}`} label="Lessons with video added"
        sub={videosAdded<totalLessons?`${totalLessons-videosAdded} still to record/add`:"All videos in"}/>
      <Kpi num={String(s.resources.length)} label="Resources (prompt packs + guides)"
        sub={PRODUCTION?`${realResources} in the library`:`${realResources} real · ${exampleResources} example still to replace`}/>
      <Kpi num={String(visiblePosts)} label="Community posts"
        sub={hiddenPosts?`${hiddenPosts} hidden by moderation`:"None hidden"}/>
      <Kpi num={String(s.comments.length)} label="Community comments"
        sub={`${totalLikes} likes in total`}/>
      <Kpi num={String(s.submissions.filter(x=>x.status==="pending").length)}
        label="Assignments waiting for feedback"
        sub={`${s.submissions.length} submissions · ${s.submissions.filter(x=>x.featured).length} featured wins`}/>
    </div>
    <div className="card">
      <Bar label="Lesson videos added" pct={totalLessons?videosAdded/totalLessons*100:0}
        display={`${videosAdded}/${totalLessons}`}/>
      <Bar label="Real resources" tan
        pct={s.resources.length?realResources/s.resources.length*100:0}
        display={`${realResources}/${s.resources.length}`}/>
      <p className="small muted">
        <Link href="/admin/lessons">Manage lessons &amp; videos →</Link>{" · "}
        <Link href="/admin/resources">Manage resources →</Link>{" · "}
        <Link href="/admin/submissions">Review submissions →</Link>{" · "}
        <Link href="/admin/moderation">Moderate community →</Link></p>
      <p className="small muted">
        <Link href="/admin/students">Student CRM →</Link>{" · "}
        <Link href="/admin/announcements">Announcements →</Link>{" · "}
        <Link href="/admin/coupons">Coupons &amp; order bump →</Link>{" · "}
        <Link href="/admin/referrals">Referrals →</Link>{" · "}
        <Link href="/admin/analytics">Funnel analytics →</Link></p>
    </div>

    <h2 style={{marginTop:36}}>Recent students {!PRODUCTION && <span className="badge lock">Example data</span>}</h2>
    <div className="table-wrap"><table>
      <thead><tr><th>Name</th><th>Access</th><th>Joined</th><th>Progress</th></tr></thead>
      <tbody>{recentStudents.map(st=><tr key={st.email}>
        <td data-label="Name">{st.name}<br/><span className="small muted">{st.email}</span></td>
        <td data-label="Access">{accessLabel(st)}</td><td data-label="Joined">{st.joined}</td>
        <td data-label="Progress">{st.progress}/{totalLessons} lessons</td></tr>)}</tbody>
    </table></div>

    <h2 style={{marginTop:36}}>Recent payments {!PRODUCTION && <span className="badge lock">Demo, this device</span>}</h2>
    {recentPayments.length===0
      ? <p className="muted">{PRODUCTION
          ? "No payments yet. They appear here as students pay through Paystack."
          : "No demo purchases yet on this device. Try the demo checkout on the Pricing page, or wait for live Paystack payments after launch."}</p>
      : <div className="table-wrap"><table>
          <thead><tr><th>Product</th><th>Amount</th><th>Date</th><th>Reference</th></tr></thead>
          <tbody>{recentPayments.map(p=><tr key={p.id}>
            <td data-label="Product">{PRODUCTS[p.product].name}</td><td data-label="Amount">{naira(p.amount)}</td>
            <td data-label="Date">{new Date(p.date).toLocaleString("en-NG")}</td><td data-label="Reference">{p.reference}</td></tr>)}</tbody>
        </table></div>}
    <p className="small muted"><Link href="/admin/payments">See all payments →</Link></p>

    <div className="card" style={{marginTop:28}}>
      <h3>Before launch checklist</h3>
      <ul className="small">
        <li>Set cohort dates in Settings (prices are set: ₦1,500 / ₦25,000 / ₦65,000)</li>
        <li>Add the {totalLessons} lesson videos ({videosAdded}/{totalLessons} done)</li>
        <li>Replace example prompts with yours ({exampleResources} example resources left)</li>
        {!PRODUCTION && <li>Connect Supabase, Paystack and HighLevel — then these KPIs go live</li>}
      </ul>
      <Link href="/admin/settings">Open settings →</Link>
    </div>
  </AdminShell>;
}
