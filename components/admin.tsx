"use client";
import { usePathname } from "next/navigation";
import { useStore, PRODUCTION } from "./store";
import Link from "next/link";
export function AdminShell({title,children}:{title:string;children:React.ReactNode}){
  const {s,set,ready}=useStore(); const path=usePathname()||"";
  if(!ready) return <section><div className="wrap"><p className="lead" role="status">Loading…</p></div></section>;
  if(!s.user || s.user.role!=="admin") return <section><div className="wrap">
    <h1>Admin area</h1><p className="lead">This area is for Sam only.</p>
    {PRODUCTION
      ? <><p className="small muted">Log in with the admin account to continue.</p>
        <p><Link className="btn" href="/login">Log in</Link></p></>
      : <><p className="small muted">Demo preview: use the demo admin shortcut to look around. Live admin access is protected by secure login and database rules.</p>
        <button className="btn" onClick={()=>set(x=>({...x,user:{name:"Sam (Admin)",email:"sam@demo.local",role:"admin"}}))}>
          Continue as demo admin</button></>}</div></section>;
  const links:[string,string][]=[["/admin","KPI Dashboard"],["/admin/lessons","Lessons"],["/admin/resources","Resources"],
    ["/admin/students","Students (CRM)"],["/admin/announcements","Announcements"],["/admin/coupons","Coupons & Order Bump"],
    ["/admin/referrals","Referrals"],["/admin/analytics","Funnel Analytics"],["/admin/payments","Payments"],
    ["/admin/submissions","Submissions"],["/admin/moderation","Moderation"],["/admin/settings","Settings"]];
  return <section><div className="wrap admin-wrap">
    <p className="eyebrow">Lecturer / Admin</p><h1>{title}</h1>
    <nav className="admin-nav" aria-label="Admin sections">
      {links.map(([h,l])=><Link key={h} href={h}
        aria-current={(h==="/admin"?path===h:path.startsWith(h))?"page":undefined}>{l}</Link>)}
    </nav>{children}
  </div></section>;
}
