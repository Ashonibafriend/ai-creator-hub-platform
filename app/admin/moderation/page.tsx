"use client";
import { useStore } from "@/components/store";
import { AdminShell } from "@/components/admin";
export default function AdminModeration(){
  const {s,set}=useStore();
  return <AdminShell title="Community moderation">
    <p className="lead">Hide any post that breaks the rules. Hidden posts disappear for students immediately.</p>
    {s.posts.map(p=><div className="card" key={p.id} style={{marginBottom:14,opacity:p.hidden?.55:1}}>
      <span className="badge">{p.category}</span>{p.example && <> <span className="badge lock">Example post</span></>}
      {p.hidden && <> <span className="badge lock">Hidden</span></>}
      <h3>{p.title}</h3><p>{p.body}</p>
      <p className="small muted">By {p.author} · {p.likes.length} likes · {s.comments.filter(c=>c.postId===p.id).length} comments</p>
      <button className="btn ghost small" onClick={()=>set(x=>({...x,posts:x.posts.map(y=>y.id===p.id?{...y,hidden:!y.hidden}:y)}))}>
        {p.hidden?"Restore post":"Hide post"}</button>
    </div>)}
  </AdminShell>;
}
