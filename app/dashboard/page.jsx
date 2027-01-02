"use client";
import React, { useEffect, useState } from "react";
import AiSettingsPanel from "../../components/AiSettingsPanel";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://akd-saas-backend.onrender.com";

function scoreBadgeClass(score) {
  const s = String(score || "warm").toLowerCase();
  if (s === "hot") return "bg-rose-500/20 text-rose-300 border-rose-500/40";
  if (s === "cold") return "bg-sky-500/20 text-sky-300 border-sky-500/40";
  return "bg-amber-500/20 text-amber-300 border-amber-500/40";
}

export default function SellerDashboardPage({ accessToken }) {
  const [tab, setTab] = useState("leads");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // Core data
  const [access, setAccess] = useState(null);
  const [onboarding, setOnboarding] = useState(null);
  const [leads, setLeads] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [followups, setFollowups] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [humanOnly, setHumanOnly] = useState(false);

  // Selected lead & chat drawer
  const [selectedLead, setSelectedLead] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [targetLang, setTargetLang] = useState("Hindi");
  const [specProduct, setSpecProduct] = useState("");
  const [specResult, setSpecResult] = useState("");

  // New Quotation Form
  const [qtForm, setQtForm] = useState({
    buyer_name: "",
    buyer_phone: "",
    item_name: "",
    qty: 1,
    rate: 0,
    gst_rate: 18,
  });

  // New Follow-up Form
  const [fuForm, setFuForm] = useState({
    lead_id: "",
    note: "",
    due_at: "",
  });

  const authHeaders = () => ({
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  });

  async function refreshAll() {
    if (!accessToken) {
      setMsg("Please sign in to load your Seller Dashboard.");
      return;
    }
    setLoading(true);
    try {
      const [acRes, obRes, lRes, qRes, fRes] = await Promise.all([
        fetch(`${API_BASE}/api/crm/access`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/onboarding-status`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/leads`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/quotations`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/crm/followups`, { headers: authHeaders() }),
      ]);
      const [ac, ob, l, q, f] = await Promise.all([
        acRes.json().catch(() => ({})),
        obRes.json().catch(() => ({})),
        lRes.json().catch(() => ({})),
        qRes.json().catch(() => ({})),
        fRes.json().catch(() => ({})),
      ]);
      if (ac.ok) setAccess(ac);
      if (ob.ok) setOnboarding(ob);
      if (Array.isArray(l.leads)) setLeads(l.leads);
      if (Array.isArray(q.quotations)) setQuotations(q.quotations);
      if (Array.isArray(f.followups)) setFollowups(f.followups);
      setMsg("");
    } catch (e) {
      setMsg(`Load error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
  }, [accessToken]);

  async function openLeadChat(lead) {
    setSelectedLead(lead);
    setMessages([]);
    setReplyText("");
    try {
      const res = await fetch(`${API_BASE}/api/crm/messages/${lead.id}`, {
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch (e) {
      setMsg(`Could not load chat: ${e.message}`);
    }
  }

  async function toggleAiStatus(lead, aiPaused) {
    try {
      const res = await fetch(`${API_BASE}/api/crm/leads/${lead.id}/ai-status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ ai_paused: aiPaused, needs_human: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.lead) {
        setLeads((prev) => prev.map((x) => (x.id === lead.id ? { ...x, ...data.lead } : x)));
        if (selectedLead?.id === lead.id) {
          setSelectedLead((prev) => ({ ...prev, ...data.lead }));
        }
        setMsg(aiPaused ? "AI paused for this lead (Human mode ON)." : "AI resumed for this lead.");
      } else {
        setMsg(data.error || "Failed to update AI status.");
      }
    } catch (e) {
      setMsg(`Error: ${e.message}`);
    }
  }

  async function sendWhatsAppReply(e) {
    e.preventDefault();
    if (!selectedLead || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/reply`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          lead_id: selectedLead.id,
          to: selectedLead.buyer_phone || selectedLead.phone,
          message: replyText.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      // Save outbound message in CRM log
      await fetch(`${API_BASE}/api/crm/messages`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          lead_id: selectedLead.id,
          direction: "outbound",
          channel: "whatsapp",
          body: replyText.trim(),
        }),
      }).catch(() => {});

      if (data.ok) {
        setReplyText("");
        setMsg("WhatsApp reply sent & AI auto-paused for this lead.");
        setLeads((prev) =>
          prev.map((x) => (x.id === selectedLead.id ? { ...x, ai_paused: true, needs_human: false } : x))
        );
        setSelectedLead((prev) => (prev ? { ...prev, ai_paused: true, needs_human: false } : prev));
        openLeadChat(selectedLead);
      } else {
        setMsg(data.error || "Reply failed. Check WhatsApp credentials in Render.");
      }
    } catch (e2) {
      setMsg(`Reply error: ${e2.message}`);
    } finally {
      setSendingReply(false);
    }
  }

  async function translateDraft() {
    if (!replyText.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/ai/translate`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ text: replyText, target_lang: targetLang }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.translated_text) {
        setReplyText(data.translated_text);
        setMsg(`Translated to ${targetLang} via ${data.provider || "AI"}.`);
      } else {
        setMsg(data.error || "Translation failed.");
      }
    } catch (e) {
      setMsg(`Translate error: ${e.message}`);
    }
  }

  async function generateSpecs(e) {
    e.preventDefault();
    if (!specProduct.trim()) return;
    setSpecResult("Generating specs...");
    try {
      const res = await fetch(`${API_BASE}/api/ai/generate-specs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ product_name: specProduct.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) {
        setSpecResult(data.specs_text || "");
        setMsg(`Generated via ${data.provider || "AI"}.`);
      } else {
        setSpecResult(data.error || "Could not generate specs.");
      }
    } catch (e2) {
      setSpecResult(`Error: ${e2.message}`);
    }
  }

  async function createQuotation(e) {
    e.preventDefault();
    if (!qtForm.buyer_name.trim() || !qtForm.item_name.trim()) return;
    const subtotal = Number(qtForm.qty || 1) * Number(qtForm.rate || 0);
    const gstAmount = (subtotal * Number(qtForm.gst_rate || 18)) / 100;
    const res = await fetch(`${API_BASE}/api/crm/quotations`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        buyer_name: qtForm.buyer_name,
        buyer_phone: qtForm.buyer_phone,
        doc_type: "quotation",
        items: [
          {
            name: qtForm.item_name,
            qty: Number(qtForm.qty || 1),
            rate: Number(qtForm.rate || 0),
          },
        ],
        gst_rate: Number(qtForm.gst_rate || 18),
        subtotal,
        gst_amount: gstAmount,
        total_amount: subtotal + gstAmount,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.ok) {
      setMsg("Quotation created.");
      setQtForm({ buyer_name: "", buyer_phone: "", item_name: "", qty: 1, rate: 0, gst_rate: 18 });
      refreshAll();
    } else {
      setMsg(data.error || "Quotation failed.");
    }
  }

  async function convertToInvoice(qtId) {
    const res = await fetch(`${API_BASE}/api/crm/quotations/${qtId}/convert-invoice`, {
      method: "POST",
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(data.ok ? "Converted to Tax Invoice." : data.error || "Conversion failed.");
    refreshAll();
  }

  async function addFollowup(e) {
    e.preventDefault();
    if (!fuForm.note.trim() || !fuForm.due_at) return;
    const res = await fetch(`${API_BASE}/api/crm/followups`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        lead_id: fuForm.lead_id || null,
        note: fuForm.note.trim(),
        due_at: new Date(fuForm.due_at).toISOString(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.ok) {
      setFuForm({ lead_id: "", note: "", due_at: "" });
      setMsg("Follow-up reminder saved.");
      refreshAll();
    } else {
      setMsg(data.error || "Failed to save follow-up.");
    }
  }

  async function toggleFollowupDone(fu) {
    const nextStatus = fu.status === "done" ? "pending" : "done";
    await fetch(`${API_BASE}/api/crm/followups/${fu.id}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus }),
    });
    refreshAll();
  }

  async function exportCsv() {
    try {
      const res = await fetch(`${API_BASE}/api/crm/leads/export-csv`, { headers: authHeaders() });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bs-sangnex-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setMsg(e.message);
    }
  }

  const filteredLeads = leads.filter((ld) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      String(ld.buyer_name || "").toLowerCase().includes(q) ||
      String(ld.buyer_phone || ld.phone || "").toLowerCase().includes(q) ||
      String(ld.product_name || ld.message || "").toLowerCase().includes(q);
    if (!matchText) return false;
    if (scoreFilter !== "all" && String(ld.lead_score || "warm").toLowerCase() !== scoreFilter) {
      return false;
    }
    if (humanOnly && !ld.needs_human) return false;
    return true;
  });

  const needsHumanCount = leads.filter((l) => l.needs_human).length;
  const hotCount = leads.filter((l) => String(l.lead_score || "").toLowerCase() === "hot").length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">BS Sangnex AI CRM — Seller Dashboard</h1>
            <p className="text-sm text-slate-400">
              Plan: <span className="uppercase text-amber-300 font-semibold">{access?.plan_tier || "trial"}</span>
              {" • "}Total Leads: {leads.length} • Hot: {hotCount} • Needs Human: {needsHumanCount}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportCsv}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
            >
              Export CSV
            </button>
            <button
              onClick={refreshAll}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Onboarding Progress */}
        {onboarding && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <span className="font-semibold">Onboarding Progress:</span>{" "}
              <span className="text-emerald-400 font-bold">
                {onboarding.completed_count ?? 0}/{onboarding.total_steps ?? 4}
              </span>
              <span className="text-xs text-slate-400 ml-2">
                {Array.isArray(onboarding.steps)
                  ? onboarding.steps.map((st) => `${st.done ? "✅" : "⬜"} ${st.label}`).join("  •  ")
                  : ""}
              </span>
            </div>
          </div>
        )}

        {msg && (
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-emerald-300">
            {msg}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            ["leads", `Leads & Chat (${leads.length})`],
            ["quotes", `Quotations & Invoices (${quotations.length})`],
            ["followups", `Follow-ups (${followups.length})`],
            ["ai_tools", "AI Specs Tool"],
            ["ai_settings", "AI Knowledge Base"],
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

        {/* TAB: LEADS & WHATSAPP INBOX */}
        {tab === "leads" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search buyer name, phone, or product..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm"
                />
                {["all", "hot", "warm", "cold"].map((sc) => (
                  <button
                    key={sc}
                    onClick={() => setScoreFilter(sc)}
                    className={`px-3 py-1.5 rounded-lg text-xs capitalize ${
                      scoreFilter === sc ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {sc}
                  </button>
                ))}
                <button
                  onClick={() => setHumanOnly((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs ${
                    humanOnly ? "bg-rose-600 text-white" : "bg-slate-800 text-rose-300"
                  }`}
                >
                  Needs Human ({needsHumanCount})
                </button>
              </div>

              <div className="space-y-2">
                {filteredLeads.map((ld) => (
                  <div
                    key={ld.id}
                    className={`p-4 rounded-xl border transition cursor-pointer ${
                      selectedLead?.id === ld.id
                        ? "bg-slate-800/90 border-indigo-500"
                        : "bg-slate-900 border-slate-800 hover:border-slate-700"
                    }`}
                    onClick={() => openLeadChat(ld)}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{ld.buyer_name || "Buyer"}</span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] uppercase ${scoreBadgeClass(
                            ld.lead_score
                          )}`}
                        >
                          {ld.lead_score || "warm"}
                        </span>
                        {ld.needs_human && (
                          <span className="px-2 py-0.5 rounded bg-rose-600/30 text-rose-200 text-[11px]">
                            Needs Human
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] ${
                            ld.ai_paused
                              ? "bg-slate-700 text-slate-300"
                              : "bg-emerald-600/20 text-emerald-300"
                          }`}
                        >
                          {ld.ai_paused ? "AI Paused" : `AI ON (${ld.ai_reply_count || 0})`}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAiStatus(ld, !ld.ai_paused);
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium ${
                          ld.ai_paused
                            ? "bg-emerald-700 hover:bg-emerald-600 text-white"
                            : "bg-amber-700 hover:bg-amber-600 text-white"
                        }`}
                      >
                        {ld.ai_paused ? "Resume AI" : "Pause AI"}
                      </button>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {ld.buyer_phone || ld.phone || "No phone"} • Source: {ld.source || "crm"} •{" "}
                      {ld.product_name || ld.message || "Enquiry"}
                    </div>
                  </div>
                ))}
                {filteredLeads.length === 0 && (
                  <div className="p-6 text-center rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-400">
                    No leads match your filter yet.
                  </div>
                )}
              </div>
            </div>

            {/* Chat & Reply Drawer */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col min-h-[420px]">
              <div className="border-b border-slate-800 pb-2 mb-3">
                <div className="font-semibold text-sm">
                  {selectedLead ? selectedLead.buyer_name || "Buyer Chat" : "Select a lead to chat"}
                </div>
                {selectedLead && (
                  <div className="text-xs text-slate-400">
                    {selectedLead.buyer_phone || selectedLead.phone || "No phone"}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 mb-3 max-h-[260px]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2 rounded-lg text-xs max-w-[90%] ${
                      m.direction === "outbound"
                        ? "ml-auto bg-indigo-600/30 border border-indigo-500/40"
                        : "bg-slate-800 border border-slate-700"
                    }`}
                  >
                    <div>{m.body}</div>
                  </div>
                ))}
                {selectedLead && messages.length === 0 && (
                  <div className="text-xs text-slate-500">No messages recorded yet.</div>
                )}
              </div>

              {selectedLead && (
                <form onSubmit={sendWhatsAppReply} className="space-y-2">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type WhatsApp reply (sending pauses AI automatically)..."
                    className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-xs"
                    >
                      <option>Hindi</option>
                      <option>English</option>
                      <option>Marathi</option>
                      <option>Gujarati</option>
                      <option>Tamil</option>
                    </select>
                    <button
                      type="button"
                      onClick={translateDraft}
                      className="px-2.5 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-xs"
                    >
                      AI Translate
                    </button>
                    <button
                      type="submit"
                      disabled={sendingReply}
                      className="ml-auto px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium"
                    >
                      {sendingReply ? "Sending..." : "Send Reply"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* TAB: QUOTATIONS & INVOICES */}
        {tab === "quotes" && (
          <div className="space-y-4">
            <form
              onSubmit={createQuotation}
              className="p-4 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-1 md:grid-cols-6 gap-2"
            >
              <input
                required
                placeholder="Buyer Name"
                value={qtForm.buyer_name}
                onChange={(e) => setQtForm({ ...qtForm, buyer_name: e.target.value })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <input
                placeholder="Phone"
                value={qtForm.buyer_phone}
                onChange={(e) => setQtForm({ ...qtForm, buyer_phone: e.target.value })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <input
                required
                placeholder="Product / Item"
                value={qtForm.item_name}
                onChange={(e) => setQtForm({ ...qtForm, item_name: e.target.value })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={qtForm.qty}
                onChange={(e) => setQtForm({ ...qtForm, qty: Number(e.target.value) })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <input
                type="number"
                min={0}
                placeholder="Rate (₹)"
                value={qtForm.rate}
                onChange={(e) => setQtForm({ ...qtForm, rate: Number(e.target.value) })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-medium"
              >
                Create Quotation
              </button>
            </form>

            <div className="space-y-2">
              {quotations.map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <b className="text-sm">{q.doc_number || q.id}</b> • {q.buyer_name} •{" "}
                    <span className="uppercase text-amber-300">{q.doc_type}</span> • Total: ₹
                    {q.total_amount || 0}
                  </div>
                  {q.doc_type !== "invoice" && (
                    <button
                      onClick={() => convertToInvoice(q.id)}
                      className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-600"
                    >
                      Convert to Tax Invoice
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: FOLLOW-UPS */}
        {tab === "followups" && (
          <div className="space-y-4">
            <form
              onSubmit={addFollowup}
              className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap gap-2"
            >
              <input
                required
                placeholder="Follow-up note (e.g., Call buyer for final quote)"
                value={fuForm.note}
                onChange={(e) => setFuForm({ ...fuForm, note: e.target.value })}
                className="flex-1 min-w-[220px] px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <input
                required
                type="datetime-local"
                value={fuForm.due_at}
                onChange={(e) => setFuForm({ ...fuForm, due_at: e.target.value })}
                className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-medium"
              >
                Add Reminder
              </button>
            </form>

            <div className="space-y-2">
              {followups.map((f) => (
                <div
                  key={f.id}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className={f.status === "done" ? "line-through text-slate-500" : ""}>
                      {f.note}
                    </span>
                    <div className="text-slate-400">
                      Due: {f.due_at ? new Date(f.due_at).toLocaleString() : "-"}
                    </div>
                  </div>
                  <button
                    onClick={() => toggleFollowupDone(f)}
                    className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700"
                  >
                    {f.status === "done" ? "Mark Pending" : "Mark Done"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: AI SPECS GENERATOR */}
        {tab === "ai_tools" && (
          <div className="max-w-2xl p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-lg font-bold">6-AI Product Specs Generator</h2>
            <form onSubmit={generateSpecs} className="flex gap-2">
              <input
                required
                placeholder="Enter product name (e.g., PET Blow Molding Machine)"
                value={specProduct}
                onChange={(e) => setSpecProduct(e.target.value)}
                className="flex-1 px-3 py-2 rounded bg-slate-800 border border-slate-700 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
              >
                Generate
              </button>
            </form>
            {specResult && (
              <pre className="whitespace-pre-wrap p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200">
                {specResult}
              </pre>
            )}
          </div>
        )}

        {/* TAB: AI KNOWLEDGE BASE */}
        {tab === "ai_settings" && <AiSettingsPanel accessToken={accessToken} />}
      </div>
    </div>
  );
}
