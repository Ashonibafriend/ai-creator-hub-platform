"use client";
import { use, useState } from "react"; import Link from "next/link";
import { useStore, uid } from "@/components/store";
import { LockedBox, NeedLogin } from "@/components/ui";
import { Avatar } from "@/components/personalisation";
export default function PostPage({params}:{params:Promise<{id:string}>}){
  const {id}=use(params); const {s,set}=useStore(); const [body,setBody]=useState(""); const [error,setError]=useState("");
  if(!s.user) return <NeedLogin what="join this discussion"/>;
  if(!s.access.resources) return <section><div className="wrap"><h1>Student community</h1>
    <LockedBox title="This discussion is inside the community">
    <p>Unlock Resources + Community to read and reply.</p></LockedBox></div></section>;
  const post=s.posts.find(p=>p.id===id && !p.hidden);
  if(!post) return <section><div className="wrap"><h1>Post not found</h1><p><Link href="/community">Back to community</Link></p></div></section>;
  const comments=s.comments.filter(c=>c.postId===id);
  return <section><div className="wrap" style={{maxWidth:760}}>
    <p className="small"><Link href="/community">← Community</Link></p>
    <span className="badge">{post.category}</span>{post.example && <> <span className="badge lock">Example post</span></>}
    <h1>{post.title}</h1>
    <p className="small muted byline"><Avatar name={post.author} src={post.authorAvatar} size="sm"/> By {post.author} · {new Date(post.createdAt).toLocaleDateString("en-NG")}</p>
    <p className="lead">{post.body}</p>
    <h2>Comments ({comments.length})</h2>
    {comments.length===0 && <div className="empty"><p><strong>No comments yet.</strong></p><p>Start the conversation below.</p></div>}
    {comments.map(c=><div className="card" key={c.id} style={{marginBottom:12}}>
      <p>{c.body}</p><p className="small muted byline"><Avatar name={c.author} src={c.authorAvatar} size="sm"/> {c.author} · {new Date(c.createdAt).toLocaleDateString("en-NG")}</p></div>)}
    <form noValidate onSubmit={e=>{e.preventDefault();
      if(!body.trim()){setError("Write your comment before posting.");return;} setError("");
      set(x=>({...x,comments:[...x.comments,{id:uid(),postId:id,author:x.user!.name,authorAvatar:x.user!.avatarUrl,body,createdAt:new Date().toISOString()}]})); setBody("");}}>
      <label htmlFor="comment">Add your comment</label>
      <textarea id="comment" rows={3} required value={body} onChange={e=>setBody(e.target.value)}
        placeholder="Encourage them, answer the question, or share what worked for you."/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit">Comment</button>
    </form>
  </div></section>;
}
