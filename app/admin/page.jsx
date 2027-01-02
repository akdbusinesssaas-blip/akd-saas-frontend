"use client";
import React, { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://akd-saas-backend.onrender.com";

const PRO_FEATURES = [
  { key: "crm_inbox", label: "WhatsApp + CRM Chat Inbox" },
  { key: "quotes_invoices", label: "Saved Quotes (QT), Invoices (INV) & PDF" },
  { key: "team_seats", label: "Team Seats (Multi-User, up to 5)" },
  { key: "followups", label: "Auto Follow-Up Reminders" },
  { key: "csv_import_export", label: "Bulk CSV Import / Export" },
  { key: "voice_ai", label: "Unlimited 11-Language Voice AI" },
  { key: "live_translator", label: "2-Way Live Translator" },
];

export default function AdminDashboardPage({ accessToken }) {
  const [tab, setTab] = useState("sellers");
  const [syncData, setSyncData] = useState(null);
  const [overviewClients, setOverviewClients] = useState([]);
  const [logs, setLogs] = useState([]);
  const [queue, setQueue] = useState([]);
  const [aiHealth, setAiHealth] = useState(null);
  const [unmoderated, setUnmoderated] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Full Edit / Inspect Modal State
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const authHeaders = () => ({
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  });

  async function refreshAll() {
    setLoading(true);
    try {
      const [oRes, sRes, lRes, qRes, aRes, uRes, auRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/overview`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/sync-status`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/webhook-logs?limit=60`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/webhook-queue`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/ai-health`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/unmoderated`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/admin/audit-logs?limit=50`, { headers: authHeaders() }),
      ]);
      const [o, s, l, q, a, u, au] = await Promise.all([
        oRes.json().catch(() => ({})),
        sRes.json().catch(() => ({})),
        lRes.json().catch(() => ({})),
        qRes.json().catch(() => ({})),
        aRes.json().catch(() => ({})),
        uRes.json().catch(() => ({})),
        auRes.json().catch(() => ({})),
      ]);
      if (o.clients) setOverviewClients(o.clients);
      if (s.ok) setSyncData(s);
      if (l.logs) setLogs(l.logs);
      if (q.items) setQueue(q.items);
      if (a.providers) setAiHealth(a.providers);
      if (u.items) setUnmoderated(u.items);
      if (au.logs) setAuditLogs(au.logs);
      setMsg("Dashboard refreshed.");
    } catch (e) {
      setMsg(`Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
  }, [accessToken]);

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setMsg(`Copied ${label}: ${text}`);
    } catch {
      setMsg(`Copy failed. URL: ${text}`);
    }
  }

  function openEditModal(seller) {
    const rawFlags = seller.feature_flags && typeof seller.feature_flags === "object" ? seller.feature_flags : {};
    const feature_flags = {};
    for (const f of PRO_FEATURES) {
      feature_flags[f.key] = Boolean(rawFlags[f.key]);
    }
    const ai = seller.ai_settings && typeof seller.ai_settings === "object" ? seller.ai_settings : {};
    setEditing({
      id: seller.client_id || seller.id,
      company_name: seller.company_name || "",
      email: seller.email || seller.supplier_details?.email || "",
      phone: seller.phone || seller.supplier_details?.phone || "",
      plan_tier: String(seller.plan_tier || "trial").toLowerCase(),
      is_suspended: Boolean(seller.is_suspended),
      plivo_number: seller.plivo_number || "",
      voice_minutes_limit: Number(seller.voice_minutes_limit ?? 100),
      admin_notes: seller.admin_notes || "",
      feature_flags,
      ai_settings: {
        auto_reply_enabled: ai.auto_reply_enabled !== false,
        max_replies_per_lead: Number(ai.max_replies_per_lead ?? 6),
        default_language: ai.default_language || "auto",
        knowledge_base: ai.knowledge_base || "",
        faqs: ai.faqs || "",
        guardrails: ai.guardrails || "",
      },
    });
  }

  async function saveSellerChanges() {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/crm/admin/clients/${editing.id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          company_name: editing.company_name,
          email: editing.email,
          phone: editing.phone,
          plan_tier: editing.plan_tier,
          is_suspended: editing.is_suspended,
          is_active: !editing.is_suspended,
          plivo_number: editing.plivo_number,
          voice_minutes_limit: Number(editing.voice_minutes_limit || 100),
          admin_notes: editing.admin_notes,
          feature_flags: editing.feature_flags,
          ai_settings: editing.ai_settings,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) {
        setMsg(`Saved all changes for "${editing.company_name}".`);
        setEditing(null);
        refreshAll();
      } else {
        setMsg(`Save failed: ${data.error || "Unknown error"}`);
      }
    } catch (e) {
      setMsg(`Save error: ${e.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function quickPatchSeller(sellerId, payload, label) {
    const res = await fetch(`${API_BASE}/api/crm/admin/clients/${sellerId}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(data.ok ? `${label} updated.` : `Error: ${data.error || "Failed"}`);
    refreshAll();
  }

  async function deleteSeller(sellerId, mode = "soft") {
    const confirmText =
      mode === "hard"
        ? "Permanently delete this seller? This cannot be undone."
        : "Suspend & archive this seller safely?";
    if (!window.confirm(confirmText)) return;
    const res = await fetch(`${API_BASE}/api/crm/admin/clients/${sellerId}?mode=${mode}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(data.message || data.error || "Deleted");
    if (data.ok) {
      setEditing(null);
      refreshAll();
    }
  }

  async function makeLive(item) {
    const res = await fetch(`${API_BASE}/api/crm/admin/unmoderated/activate`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        item_type: item.item_type,
        id: item.id,
        company_name: item.company_name || item.name,
        email: item.email,
        phone: item.phone,
        plan_tier: "trial",
      }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(data.message || data.error || "Updated");
    refreshAll();
  }

  // Merge overview + syncStatus rows so Edit modal always has full fields
  const mergedSellers = (syncData?.sellers || overviewClients || []).map((s) => {
    const ov = overviewClients.find((c) => c.id === (s.client_id || s.id)) || {};
    return { ...ov, ...s, id: s.client_id || s.id };
  });

  const filteredSellers = mergedSellers.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      String(s.company_name || "").toLowerCase().includes(q) ||
      String(s.email || "").toLowerCase().includes(q) ||
      String(s.phone || "").toLowerCase().includes(q) ||
      String(s.plivo_number || "").toLowerCase().includes(q);
    if (!matchSearch) return false;
    if (filter === "basic") return s.plan_tier === "basic";
    if (filter === "pro") return s.plan_tier === "pro";
    if (filter === "suspended") return Boolean(s.is_suspended);
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">BS Sangnex AI CRM — Admin Control</h1>
            <p className="text-sm text-slate-400">
              Full Seller Override • 6-AI Connector • Lead Sync • Webhook Logs • Security & Audit
            </p>
          </div>
          <button
            onClick={refreshAll}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
          >
            {loading ? "Refreshing..." : "Refresh All"}
          </button>
        </div>

        {msg && (
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-emerald-300">
            {msg}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            ["sellers", `Sellers (${mergedSellers.length})`],
            ["lead_sync", "Lead Sync"],
            ["ai_health", "AI & Meta Health"],
            ["webhook_logs", "Webhook Logs"],
            ["unmoderated", `Unmoderated (${unmoderated.length})`],
            ["queue", `Retry Queue (${queue.length})`],
            ["audit", "Audit Logs"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-lg text-sm ${
                tab === key ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "sellers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 items-center">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, email, phone, or Plivo number..."
                className="flex-1 min-w-[240px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm"
              />
              {["all", "basic", "pro", "suspended"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs capitalize ${
                    filter === f ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredSellers.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-base">{s.company_name || "Unnamed Seller"}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] uppercase bg-amber-500/20 text-amber-300">
                        {s.plan_tier || "trial"}
                      </span>
                      {s.is_suspended && (
                        <span className="px-2 py-0.5 rounded text-[11px] uppercase bg-rose-500/20 text-rose-300">
                          Suspended
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {s.email || "No email"} • {s.phone || "No phone"} • Leads: {s.leads?.total || 0}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        quickPatchSeller(
                          s.id,
                          {
                            plan_tier: "trial",
                            trial_ends_at: new Date(Date.now() + 7 * 86400000).toISOString(),
                          },
                          "7d Trial"
                        )
                      }
                      className="px-2.5 py-1.5 rounded bg-amber-700/60 hover:bg-amber-600 text-xs"
                    >
                      7d Trial
                    </button>
                    <button
                      onClick={() => quickPatchSeller(s.id, { plan_tier: "basic" }, "Plan -> Basic")}
                      className="px-2.5 py-1.5 rounded bg-blue-700/60 hover:bg-blue-600 text-xs"
                    >
                      Basic
                    </button>
                    <button
                      onClick={() => quickPatchSeller(s.id, { plan_tier: "pro" }, "Plan -> Pro")}
                      className="px-2.5 py-1.5 rounded bg-indigo-700/60 hover:bg-indigo-600 text-xs"
                    >
                      Pro
                    </button>
                    <button
                      onClick={() =>
                        quickPatchSeller(
                          s.id,
                          { is_suspended: !s.is_suspended, is_active: Boolean(s.is_suspended) },
                          s.is_suspended ? "Resumed" : "Suspended"
                        )
                      }
                      className={`px-2.5 py-1.5 rounded text-xs ${
                        s.is_suspended
                          ? "bg-emerald-700/60 hover:bg-emerald-600"
                          : "bg-rose-700/60 hover:bg-rose-600"
                      }`}
                    >
                      {s.is_suspended ? "Resume" : "Suspend"}
                    </button>
                    <button
                      onClick={() => openEditModal(s)}
                      className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-xs font-medium"
                    >
                      Edit / Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "ai_health" && aiHealth && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(aiHealth).map(([k, ok]) => (
              <div key={k} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-xs text-slate-400">{k}</div>
                <div className={`mt-1 text-sm font-bold ${ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {ok ? "OK" : "ACTION NEEDED"}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "lead_sync" && (
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => copyText(`${API_BASE}/api/webhooks/indiamart/<TOKEN>`, "IndiaMART URL")}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Copy IM URL
              </button>
              <button
                onClick={() => copyText(`${API_BASE}/api/webhooks/bssangnex/<TOKEN>`, "BS SANGNEX URL")}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Copy BS URL
              </button>
              <button
                onClick={() => copyText(`${API_BASE}/api/webhooks/justdial/<TOKEN>`, "Justdial URL")}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700"
              >
                Copy Justdial URL
              </button>
            </div>
            {(syncData?.sellers || []).map((s) => (
              <div
                key={s.client_id}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap justify-between gap-4"
              >
                <div>
                  <div className="font-semibold">
                    {s.company_name} <span className="text-xs text-slate-400">({s.plan_tier})</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Leads: {s.leads?.total || 0} • BS: {s.bs_sangnex?.enabled ? "ON" : "OFF"} • IM:{" "}
                    {s.indiamart?.enabled ? "ON" : "OFF"} • TI: {s.tradeindia?.ready ? "READY" : "OFF"} • WA:{" "}
                    {s.whatsapp?.enabled ? "ON" : "OFF"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "webhook_logs" && (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="p-2">Time</th>
                  <th className="p-2">Source</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">HTTP</th>
                  <th className="p-2">Message</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((lg) => (
                  <tr key={lg.id} className="border-t border-slate-800">
                    <td className="p-2">{new Date(lg.created_at).toLocaleString()}</td>
                    <td className="p-2">{lg.provider}</td>
                    <td className="p-2">{lg.status}</td>
                    <td className="p-2">{lg.http_status || "-"}</td>
                    <td className="p-2">{lg.error_message || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "unmoderated" && (
          <div className="space-y-2">
            {unmoderated.map((u) => (
              <div
                key={`${u.item_type}-${u.id}`}
                className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between"
              >
                <div className="text-xs">
                  <div className="font-semibold text-sm">
                    {u.name} <span className="text-amber-400">({u.item_type})</span>
                  </div>
                  <div className="text-slate-400">
                    {u.email} • {u.phone}
                  </div>
                </div>
                {u.item_type === "signup" && (
                  <button
                    onClick={() => makeLive(u)}
                    className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium"
                  >
                    Make Live
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "queue" && (
          <div className="space-y-2 text-xs">
            {queue.map((q) => (
              <div key={q.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                {q.provider} • <b>{q.status}</b> • Attempts: {q.attempts}/{q.max_attempts} • {q.last_error}
              </div>
            ))}
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-2 text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <b>{a.action}</b> by {a.actor_email || a.actor_role} •{" "}
                {new Date(a.created_at).toLocaleString()}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FULL EDIT / INSPECT SELLER MODAL */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-900 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold">Edit / Inspect Seller</h2>
              <button
                onClick={() => setEditing(null)}
                className="text-slate-500 hover:text-slate-900 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-slate-600 mb-1">Company Name</label>
                <input
                  value={editing.company_name}
                  onChange={(e) => setEditing({ ...editing, company_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input
                  value={editing.email}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                <input
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Plan Tier</label>
                <select
                  value={editing.plan_tier}
                  onChange={(e) => setEditing({ ...editing, plan_tier: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="trial">Trial</option>
                  <option value="basic">Basic</option>
                  <option value="pro">Pro</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={editing.is_suspended}
                onChange={(e) => setEditing({ ...editing, is_suspended: e.target.checked })}
              />
              Account Suspended
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Assigned Plivo Number (Phase 3)
                </label>
                <input
                  placeholder="+9122..."
                  value={editing.plivo_number}
                  onChange={(e) => setEditing({ ...editing, plivo_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Voice Minutes Limit / Mo
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.voice_minutes_limit}
                  onChange={(e) =>
                    setEditing({ ...editing, voice_minutes_limit: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <div className="font-semibold text-sm">Optional Pro Features (Basic / Trial Override)</div>
                <div className="text-xs text-slate-500">
                  By default, Trial & Basic show only core dashboard. Turn ON any Pro feature below for this seller.
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {PRO_FEATURES.map((f) => (
                  <label
                    key={f.key}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(editing.feature_flags[f.key])}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          feature_flags: {
                            ...editing.feature_flags,
                            [f.key]: e.target.checked,
                          },
                        })
                      }
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 space-y-3">
              <div className="font-semibold text-sm text-indigo-900">AI Auto-Reply Override</div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={editing.ai_settings.auto_reply_enabled}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        ai_settings: {
                          ...editing.ai_settings,
                          auto_reply_enabled: e.target.checked,
                        },
                      })
                    }
                  />
                  Auto-Reply Enabled
                </label>
                <label className="flex items-center gap-2">
                  Max AI Replies / Lead:
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editing.ai_settings.max_replies_per_lead}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        ai_settings: {
                          ...editing.ai_settings,
                          max_replies_per_lead: Number(e.target.value),
                        },
                      })
                    }
                    className="w-20 px-2 py-1 rounded border border-indigo-300 bg-white"
                  />
                </label>
              </div>
              <textarea
                rows={2}
                placeholder="Override AI Knowledge Base / Guardrails (optional)"
                value={editing.ai_settings.guardrails}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    ai_settings: { ...editing.ai_settings, guardrails: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Private Admin Notes</label>
              <textarea
                rows={3}
                placeholder="Internal remarks for this seller..."
                value={editing.admin_notes}
                onChange={(e) => setEditing({ ...editing, admin_notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <div className="flex gap-2">
                <button
                  onClick={() => deleteSeller(editing.id, "soft")}
                  className="px-3 py-2 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 text-xs font-semibold"
                >
                  Delete Seller (Safe)
                </button>
                <button
                  onClick={() => deleteSeller(editing.id, "hard")}
                  className="px-3 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-xs font-semibold"
                >
                  Permanent Delete
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={saveSellerChanges}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold"
                >
                  {saving ? "Saving..." : "Save All Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
