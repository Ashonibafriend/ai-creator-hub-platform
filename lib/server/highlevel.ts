import { PUBLIC } from "../public-config";
// HighLevel CRM sync: add/update the student as a contact and apply a tag,
// so Sam's email workflows (welcome, follow-up, upsell) run automatically.
// Tags: free-student | paid-resources | cohort-interest | private-interest
export async function syncToHighLevel(opts:{name:string;email:string;tag:string}){
  const token = process.env.HIGHLEVEL_API_TOKEN;
  const locationId = PUBLIC.highlevelLocationId;
  if(!token || !locationId) return { skipped:true, reason:"HighLevel not configured" };
  const headers = { Authorization:`Bearer ${token}`, "Content-Type":"application/json", Version:"2021-07-28" };
  const [firstName,...rest] = opts.name.split(" ");
  const upsert = await fetch("https://services.leadconnectorhq.com/contacts/upsert", {
    method:"POST", headers,
    body: JSON.stringify({ locationId, firstName, lastName:rest.join(" "), email:opts.email, tags:[opts.tag] }),
  });
  if(!upsert.ok) throw new Error(`HighLevel sync failed: ${upsert.status} ${await upsert.text()}`);
  return { skipped:false };
}
