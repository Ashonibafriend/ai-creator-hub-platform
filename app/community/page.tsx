"use client";
import { useState } from "react"; import Link from "next/link";
import { useStore, uid } from "@/components/store";
import { LockedBox, NeedLogin } from "@/components/ui";
import { IconHeart } from "@/components/icons";
export default function Community(){
  const {s,set}=useStore();
  const [title,setTitle]=useState(""); const [body,setBody]=useState(""); const [cat,setCat]=useState("My first result");
  const [posted,setPosted]=useState(false); const [error,setError]=useState("");
  if(!s.user) return <NeedLogin what="enter the community"/>;
  if(!s.access.resources) return <section><div className="wrap">
    <h1>Student community</h1>
    <p className="lead">This is where students post their first results, ask questions and help each other.
    Seeing somebody else succeed is often the push you need.</p>
    <LockedBox title="The community is part of Resources + Community">
      <p>Unlock once to read posts, share your wins and get help from other students — plus every prompt pack and guide.</p>
    </LockedBox></div></section>;
  const posts=s.posts.filter(p=>!p.hidden);
  const create=(e:React.FormEvent)=>{ e.preventDefault();
    if(!title.trim()||!body.trim()){ setError("Please add a title and write your post before posting."); return; }
    setError("");
    set(x=>({...x,posts:[{id:uid(),author:x.user!.name,title,body,category:cat,likes:[],createdAt:new Date().toISOString()},...x.posts]}));
    setTitle(""); setBody(""); setPosted(true); };
  const like=(id:string)=>set(x=>({...x,posts:x.posts.map(p=>p.id===id
    ? {...p,likes:p.likes.includes(x.user!.id||x.user!.email)?p.likes.filter(l=>l!==(x.user!.id||x.user!.email)):[...p.likes,x.user!.id||x.user!.email]}:p)}));
  return <section><div className="wrap">
    <h1>Student community</h1>
    <p className="lead">Post your first result. Ask your question. Help somebody else. That is how this room works.</p>
    <form className="card" onSubmit={create} aria-label="Create a post">
      <h3>Share something</h3>
      <label htmlFor="cat">Type of post</label>
      <select id="cat" value={cat} onChange={e=>setCat(e.target.value)}>
        <option>My first result</option><option>Win</option><option>Question</option><option>Feedback wanted</option><option>General</option>
      </select>
      <label htmlFor="ptitle">Title</label>
      <input id="ptitle" required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. I made my first short drama scene"/>
      <label htmlFor="pbody">Your post</label>
      <textarea id="pbody" required rows={4} value={body} onChange={e=>setBody(e.target.value)}
        placeholder="Tell us what you made, what worked, or where you are stuck."/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit">Post to community</button>
      {posted && <p className="form-status" role="status">Your post is live below. Well done for sharing.</p>}
    </form>
    <div style={{marginTop:28}}>{posts.length===0 &&
      <div className="empty"><p><strong>No posts yet.</strong></p><p>Share your first result above.</p></div>}
      {posts.map(p=><article className="card" key={p.id} style={{marginBottom:16}}>
      <span className="badge">{p.category}</span>{p.example && <> <span className="badge lock">Example post</span></>}
      <h3><Link href={`/community/${p.id}`}>{p.title}</Link></h3>
      <p>{p.body}</p>
      <p className="small muted">By {p.author} · {new Date(p.createdAt).toLocaleDateString("en-NG")} ·{" "}
        {s.comments.filter(c=>c.postId===p.id).length} comments</p>
      <button className="btn ghost small like-btn" onClick={()=>like(p.id)}
        aria-pressed={p.likes.includes(s.user!.id||s.user!.email)}
        aria-label={`${p.likes.includes(s.user!.id||s.user!.email)?"Remove like from":"Like"} post: ${p.title}`}>
        <IconHeart size={17} filled={p.likes.includes(s.user!.id||s.user!.email)}/> {p.likes.length}</button>{" "}
      <Link className="btn ghost small" href={`/community/${p.id}`}>Join discussion</Link>
    </article>)}</div>
  </div></section>;
}
