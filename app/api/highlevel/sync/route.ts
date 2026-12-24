import { NextRequest, NextResponse } from "next/server";
import { syncToHighLevel } from "@/lib/server/highlevel";
import { requireUser } from "@/lib/server/auth";
// Called by the app on signup (tag: free-student) and on cohort/private
// interest. Payment tags are applied server-side in grantAccess().
const ALLOWED = ["free-student","cohort-interest","private-interest"];
export async function POST(req:NextRequest){
  const user = await requireUser(req);
  if(!user) return NextResponse.json({error:"login required"},{status:401});
  const { name, tag } = await req.json().catch(()=>({}));
  const email = user.email;
  if(!email || !ALLOWED.includes(tag))
    return NextResponse.json({error:"email and a valid tag are required"},{status:400});
  try{
    const r = await syncToHighLevel({ name:name||email, email, tag });
    return NextResponse.json({ok:true,...r});
  }catch(e:any){ return NextResponse.json({ok:false,error:e.message},{status:502}); }
}
