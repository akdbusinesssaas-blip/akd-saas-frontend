"use client";
import React, { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://akd-saas-backend.onrender.com";

export default function AiSettingsPanel({ accessToken }) {
  const [form, setForm] = useState({
    auto_reply_enabled: true,
    max_replies_per_lead: 6,
    default_language: "auto",
    knowledge_base: "",
    faqs: "",
    guardrails: "Never promise unapproved discounts or credit terms. Escalate complaints and final quotes to our sales team.",
  });
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!accessToken) return;
    fetch(`${API_BASE}/api/crm/ai-settings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.ai_settings) setForm((prev) => ({ ...prev, ...d.ai_settings }));
      })
      .catch(() => {});
  }, [accessToken]);

  async function save(e) {
    e.preventDefault();
    setStatus("Saving...");
    const res = await fetch(`${API_BASE}/api/crm/ai-settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setStatus(data.ok ? "Saved! AI replies will now use this knowledge base." : data.error || "Failed to save.");
  }

  return (
    <form onSubmit={save} className="max-w-2xl p-5 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 space-y-4">
      <h2 className="text-lg font-bold">AI Assistant & Knowledge Base</h2>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.auto_reply_enabled}
          onChange={(e) => setForm({ ...form, auto_reply_enabled: e.target.checked })}
        />
        Enable instant AI auto-reply on WhatsApp enquiries
      </label>
      <div>
        <label className="block text-xs text-slate-400 mb-1">Max AI replies per lead (human takes over after)</label>
        <input
          type="number"
          min={1}
          max={15}
          value={form.max_replies_per_lead}
          onChange={(e) => setForm({ ...form, max_replies_per_lead: Number(e.target.value) })}
          className="w-32 px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1">Company Intro, Products, MOQ & Price Range</label>
        <textarea
          rows={5}
          value={form.knowledge_base}
          onChange={(e) => setForm({ ...form, knowledge_base: e.target.value })}
          className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-sm"
          placeholder="Add company intro, products, specs, MOQ, dispatch timeline..."
        />
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1">FAQs & Payment / Delivery Terms</label>
        <textarea
          rows={3}
          value={form.faqs}
          onChange={(e) => setForm({ ...form, faqs: e.target.value })}
          className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-slate-400 mb-1">Guardrails (What AI must NOT do)</label>
        <textarea
          rows={2}
          value={form.guardrails}
          onChange={(e) => setForm({ ...form, guardrails: e.target.value })}
          className="w-full p-2 rounded bg-slate-800 border border-slate-700 text-sm"
        />
      </div>
      <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium">
        Save AI Settings
      </button>
      {status && <p className="text-xs text-emerald-300">{status}</p>}
    </form>
  );
}
