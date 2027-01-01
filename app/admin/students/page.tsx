"use client";
// Student CRM (owner tool, 2026-12-20): search, segment filters,
// per-student detail, CSV export, manual grant/revoke of Resources
// access (for students who pay Sam directly). Demo data is labelled;
// live students come from Supabase profiles + access_grants, where the
// admin RLS policy on access_grants permits exactly this grant/revoke.
import { Fragment, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin";
import { useStore, PRODUCTION } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { PRODUCTS, naira } from "@/lib/config";
import { SEGMENTS, Segment, accessLabel, csvCell, inSegment } from "@/lib/owner";
import { IconCheck, IconDownload, IconLock, IconSearch } from "@/components/icons";

export default function AdminStudents() {
  const { s, set } = useStore();
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [openId, setOpenId] = useState("");
  const [notice, setNotice] = useState("");

  const rows = useMemo(() => s.students.filter(st =>
    inSegment(st, segment) &&
    (st.name + " " + st.email).toLowerCase().includes(query.trim().toLowerCase())),
    [s.students, segment, query]);

  const toggleResources = (id: string, grant: boolean) => {
    const st = s.students.find(x => x.id === id);
    set(x => ({ ...x, students: x.students.map(y => y.id !== id ? y : {
      ...y, products: grant
        ? (y.products.includes("resources") ? y.products : [...y.products, "resources" as const])
        : y.products.filter(p => p !== "resources"),
    }) }));
    setNotice(grant
      ? `Resources + Community granted to ${st?.name}. They can open resources, community and assignments now.`
      : `Resources + Community removed from ${st?.name}. Their free lessons stay open.`);
  };

  const exportCsv = () => {
    const head = ["Name", "Email", "Access", `Progress (of ${publishedLessons(s.lessons).length})`, "Goal", "Level",
      "Joined", "Last active", "Referral code", "Referred by", "Total paid (NGN)"];
    const lines = [head.map(csvCell).join(",")].concat(rows.map(st => [
      st.name, st.email, accessLabel(st), st.progress, st.goal, st.level,
      st.joined, st.lastActive, st.referralCode, st.referredBy,
      st.purchases.reduce((a, p) => a + p.amount, 0),
    ].map(csvCell).join(",")));
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = `ai-creator-hub-students-${segment}.csv`; a.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${rows.length} student(s) to CSV.`);
  };

  return <AdminShell title="Students (CRM)">
    <p className="lead">Every student in one place. Search, filter by segment,
      open a student to see progress and purchases, export the list, or grant
      Resources access manually when somebody pays you directly.
      Example students are labelled; live students come from the database.</p>

    <label htmlFor="crm-search"><IconSearch size={15} /> Search by name or email</label>
    <input id="crm-search" type="search" value={query} placeholder="e.g. Adaeze or adaeze@example.com"
      onChange={e => setQuery(e.target.value)} />
    <div className="chip-row" role="group" aria-label="Filter students by segment">
      {SEGMENTS.map(seg => <button key={seg.id} type="button" className="chip"
        aria-pressed={segment === seg.id} onClick={() => setSegment(seg.id)}>
        {seg.label} ({s.students.filter(st => inSegment(st, seg.id)).length})</button>)}
    </div>
    <p><button type="button" className="btn ghost small" onClick={exportCsv}>
      <IconDownload size={16} /> Export these {rows.length} to CSV</button></p>
    {notice && <p className="form-status" role="status">{notice}</p>}

    {rows.length === 0
      ? <div className="empty"><p><strong>No students match.</strong></p>
          <p>Try a different search or segment.</p></div>
      : <div className="table-wrap"><table className="crm-table">
        <thead><tr><th>Student</th><th>Access</th><th>Progress</th><th className="hide-sm">Joined</th><th className="hide-sm">Last active</th><th></th></tr></thead>
        <tbody>{rows.map(st => <Fragment key={st.id}>
          <tr key={st.id}>
            <td><strong>{st.name}</strong>{st.example && <> <span className="badge lock">Example</span></>}
              <br /><span className="small muted">{st.email}</span></td>
            <td>{accessLabel(st)}</td>
            <td>{st.progress}/9</td>
            <td className="hide-sm">{st.joined}</td><td className="hide-sm">{st.lastActive}</td>
            <td><button type="button" className="btn ghost small"
              aria-expanded={openId === st.id}
              onClick={() => setOpenId(openId === st.id ? "" : st.id)}>
              {openId === st.id ? "Close" : "Details"}</button></td>
          </tr>
          {openId === st.id && <tr key={st.id + "-detail"}><td colSpan={6}>
            <p style={{ marginTop: 0 }}>
              <strong>Goal:</strong> {st.goal || "—"} · <strong>Level:</strong> {st.level || "—"}<br />
              <strong>Referral code:</strong> {st.referralCode} ·
              <strong> Referred by:</strong> {st.referredBy || "nobody (joined directly)"}<br />
              <strong>Total paid:</strong> {naira(st.purchases.reduce((a, p) => a + p.amount, 0))}</p>
            {st.purchases.length === 0
              ? <p className="small muted">No purchases yet.</p>
              : <ul className="small">{st.purchases.map((p, i) => <li key={i}>
                  {PRODUCTS[p.product].name} — {naira(p.amount)} · {p.date}
                  {p.couponCode && <> · code {p.couponCode}</>}</li>)}</ul>}
            {st.products.includes("resources")
              ? <button type="button" className="btn ghost small"
                  onClick={() => toggleResources(st.id, false)}>
                  <IconLock size={15} /> Revoke Resources + Community</button>
              : <button type="button" className="btn small"
                  onClick={() => toggleResources(st.id, true)}>
                  <IconCheck size={15} /> Grant Resources + Community</button>}
            <span className="small muted"> Use this when a student pays you directly
              (transfer/cash) instead of through the checkout.</span>
          </td></tr>}
        </Fragment>)}</tbody>
      </table></div>}
    {!PRODUCTION && <p className="small muted">Demo preview: changes save on this device. Live, grant/revoke
      writes to the access_grants table (admin-only by database rules) and takes effect immediately.</p>}
  </AdminShell>;
}
