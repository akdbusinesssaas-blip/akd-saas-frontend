'use client';

import { useState, useEffect } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://akd-saas-backend.onrender.com';

const TABS = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'quotes', label: 'Quotes & Invoices' },
  { id: 'team', label: 'Team (5 Seats)' },
  { id: 'followups', label: 'Follow-Ups' },
  { id: 'csv', label: 'Import / Export' },
];

function StatusTicks({ status }) {
  if (status === 'read') return <span className="text-sky-500 font-bold">✓✓</span>;
  if (status === 'delivered') return <span className="text-slate-400 font-bold">✓✓</span>;
  if (status === 'failed') return <span className="text-rose-500 font-bold">!</span>;
  return <span className="text-slate-400">✓</span>;
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function CoreCrmWorkspace({ clientId, leads = [] }) {
  const [activeTab, setActiveTab] = useState('inbox');
  const [toast, setToast] = useState('');

  // Inbox state
  const [selectedLead, setSelectedLead] = useState(leads[0] || null);
  const [messages, setMessages] = useState([]);
  const [draftMsg, setDraftMsg] = useState('');

  // Quotes & Invoices state
  const [quotations, setQuotations] = useState([]);
  const [quoteForm, setQuoteForm] = useState({
    buyer_name: '',
    buyer_phone: '',
    buyer_gstin: '',
    product: '',
    qty: 1,
    rate: 0,
    gst_rate: 18,
  });

  // Team state
  const [members, setMembers] = useState([]);
  const [maxSeats, setMaxSeats] = useState(5);
  const [inviteForm, setInviteForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'executive',
  });

  // Follow-ups state
  const [followupScope, setFollowupScope] = useState('all');
  const [reminders, setReminders] = useState([]);

  // CSV Import state
  const [csvRows, setCsvRows] = useState([]);
  const [csvSummary, setCsvSummary] = useState(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    if (!selectedLead && leads.length > 0) setSelectedLead(leads[0]);
  }, [leads, selectedLead]);

  useEffect(() => {
    if (!clientId) return;
    if (activeTab === 'quotes') loadQuotations();
    if (activeTab === 'team') loadTeam();
    if (activeTab === 'followups') loadFollowups(followupScope);
  }, [activeTab, clientId, followupScope]);

  useEffect(() => {
    if (!clientId || !selectedLead?.id || activeTab !== 'inbox') return;
    loadMessages(selectedLead.id);
  }, [clientId, selectedLead, activeTab]);

  async function apiFetch(path, options = {}) {
    const res = await fetch(`${API_BASE}/api/crm${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId || '',
        ...(options.headers || {}),
      },
    });
    return res.json();
  }

  async function loadMessages(leadId) {
    const json = await apiFetch(`/messages/${leadId}`);
    if (json.ok) setMessages(json.messages || []);
  }

  async function sendChatMessage(e) {
    e.preventDefault();
    if (!draftMsg.trim() || !selectedLead?.id) return;
    const json = await apiFetch('/messages', {
      method: 'POST',
      body: JSON.stringify({
        lead_id: selectedLead.id,
        direction: 'outbound',
        channel: 'whatsapp',
        body: draftMsg.trim(),
        status: 'sent',
      }),
    });
    if (json.ok) {
      setMessages((prev) => [...prev, json.message]);
      setDraftMsg('');
      notify('Message saved to inbox.');
    } else {
      notify(json.error || 'Failed to send message.');
    }
  }

  async function loadQuotations() {
    const json = await apiFetch('/quotations');
    if (json.ok) setQuotations(json.quotations || []);
  }

  async function createQuotation(e) {
    e.preventDefault();
    if (!quoteForm.buyer_name.trim()) return;
    const json = await apiFetch('/quotations', {
      method: 'POST',
      body: JSON.stringify({
        lead_id: selectedLead?.id || null,
        doc_type: 'quotation',
        buyer_name: quoteForm.buyer_name,
        buyer_phone: quoteForm.buyer_phone,
        buyer_gstin: quoteForm.buyer_gstin,
        gst_rate: Number(quoteForm.gst_rate || 18),
        items: [
          {
            name: quoteForm.product || 'Product / Service',
            qty: Number(quoteForm.qty || 1),
            rate: Number(quoteForm.rate || 0),
          },
        ],
      }),
    });
    if (json.ok) {
      setQuotations((prev) => [json.quotation, ...prev]);
      setQuoteForm({
        buyer_name: '',
        buyer_phone: '',
        buyer_gstin: '',
        product: '',
        qty: 1,
        rate: 0,
        gst_rate: 18,
      });
      notify(`Quotation ${json.quotation.doc_number} saved.`);
    } else {
      notify(json.error || 'Could not save quotation.');
    }
  }

  async function convertToInvoice(quoteId) {
    const json = await apiFetch(`/quotations/${quoteId}/convert-invoice`, {
      method: 'POST',
    });
    if (json.ok) {
      notify(`Tax Invoice ${json.invoice.doc_number} created.`);
      loadQuotations();
    } else {
      notify(json.error || 'Conversion failed.');
    }
  }

  async function loadTeam() {
    const json = await apiFetch('/team');
    if (json.ok) {
      setMembers(json.members || []);
      setMaxSeats(json.max_seats || 5);
    }
  }

  async function inviteMember(e) {
    e.preventDefault();
    if (!inviteForm.full_name.trim() || !inviteForm.email.trim()) return;
    const json = await apiFetch('/team/invite', {
      method: 'POST',
      body: JSON.stringify(inviteForm),
    });
    if (json.ok) {
      setMembers((prev) => [...prev, json.member]);
      setInviteForm({ full_name: '', email: '', phone: '', role: 'executive' });
      notify('Team member invited.');
    } else {
      notify(json.error || 'Invite failed.');
    }
  }

  async function loadFollowups(scope) {
    const json = await apiFetch(`/followups?scope=${scope}`);
    if (json.ok) setReminders(json.reminders || []);
  }

  async function updateReminder(id, payload) {
    const json = await apiFetch(`/followups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (json.ok) {
      notify('Follow-up updated.');
      loadFollowups(followupScope);
    }
  }

  function handleCsvFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return notify('CSV must include headers and at least 1 row.');
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const parsed = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const obj = {};
        headers.forEach((h, i) => {
          obj[h] = cols[i] || '';
        });
        return obj;
      });
      setCsvRows(parsed);
      setCsvSummary(null);
    };
    reader.readAsText(file);
  }

  async function importCsvRows() {
    if (csvRows.length === 0) return;
    const json = await apiFetch('/leads/import-csv', {
      method: 'POST',
      body: JSON.stringify({ rows: csvRows }),
    });
    if (json.ok) {
      setCsvSummary(json);
      notify(`Imported ${json.inserted} leads (${json.skipped_duplicates} duplicates skipped).`);
    } else {
      notify(json.error || 'CSV import failed.');
    }
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow">
          {toast}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. WHATSAPP CHAT INBOX */}
      {activeTab === 'inbox' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white md:max-h-[460px]">
            <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
              Conversations ({leads.length})
            </div>
            {leads.length === 0 && (
              <p className="p-4 text-xs text-slate-400">No leads loaded yet.</p>
            )}
            {leads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={`w-full border-b border-slate-100 px-3 py-2.5 text-left transition ${
                  selectedLead?.id === lead.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">
                  {lead.buyer_name || 'Unknown Buyer'}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {lead.product || lead.buyer_phone || 'Enquiry'}
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-white md:col-span-2">
            <div className="border-b border-slate-100 px-4 py-2.5">
              <div className="text-sm font-semibold text-slate-900">
                {selectedLead?.buyer_name || 'Select a conversation'}
              </div>
              {selectedLead?.buyer_phone && (
                <div className="text-[11px] text-slate-500">{selectedLead.buyer_phone}</div>
              )}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3 min-h-[260px] max-h-[340px]">
              {messages.length === 0 && (
                <p className="text-center text-xs text-slate-400 mt-10">
                  No message history yet. Send your first reply below.
                </p>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3 py-2 text-xs shadow-sm ${
                      m.direction === 'outbound'
                        ? 'bg-emerald-100 text-slate-900'
                        : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                  >
                    <p>{m.body}</p>
                    {m.translated_body && (
                      <p className="mt-1 border-t border-slate-200/70 pt-1 text-[11px] italic text-slate-600">
                        {m.translated_body}
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                      <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {m.direction === 'outbound' && <StatusTicks status={m.status} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChatMessage} className="flex gap-2 border-t border-slate-100 p-2.5">
              <input
                type="text"
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                placeholder="Type reply message..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. SAVED QUOTATIONS & GST TAX INVOICES */}
      {activeTab === 'quotes' && (
        <div className="space-y-4">
          <form
            onSubmit={createQuotation}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"
          >
            <input
              required
              placeholder="Buyer Name *"
              value={quoteForm.buyer_name}
              onChange={(e) => setQuoteForm({ ...quoteForm, buyer_name: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="Phone"
              value={quoteForm.buyer_phone}
              onChange={(e) => setQuoteForm({ ...quoteForm, buyer_phone: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="Buyer GSTIN (optional)"
              value={quoteForm.buyer_gstin}
              onChange={(e) => setQuoteForm({ ...quoteForm, buyer_gstin: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="Product / Service"
              value={quoteForm.product}
              onChange={(e) => setQuoteForm({ ...quoteForm, product: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min="1"
              placeholder="Qty"
              value={quoteForm.qty}
              onChange={(e) => setQuoteForm({ ...quoteForm, qty: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min="0"
              placeholder="Unit Rate (₹)"
              value={quoteForm.rate}
              onChange={(e) => setQuoteForm({ ...quoteForm, rate: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white sm:col-span-3"
            >
              Save Quotation (Auto QT Number)
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Number</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Buyer</th>
                  <th className="px-3 py-2">Total (incl. GST)</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((q) => (
                  <tr key={q.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold">{q.doc_number}</td>
                    <td className="px-3 py-2 uppercase text-[10px]">{q.doc_type}</td>
                    <td className="px-3 py-2">{q.buyer_name}</td>
                    <td className="px-3 py-2">₹{Number(q.total_amount).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      {q.doc_type === 'quotation' && q.status !== 'invoiced' ? (
                        <button
                          onClick={() => convertToInvoice(q.id)}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white"
                        >
                          Convert to Invoice
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 capitalize">{q.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                      No saved quotations or invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PRO PLAN TEAM MANAGEMENT (5 SEATS) */}
      {activeTab === 'team' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Team Seats</h3>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {members.filter((m) => m.status !== 'disabled').length} / {maxSeats} seats used
              </span>
            </div>
            <form onSubmit={inviteMember} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                required
                placeholder="Full Name"
                value={inviteForm.full_name}
                onChange={(e) => setInviteForm({ ...inviteForm, full_name: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={inviteForm.role}
                onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="executive">Sales Executive</option>
                <option value="manager">Sales Manager</option>
                <option value="owner">Owner</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Invite Member
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs last:border-b-0"
              >
                <div>
                  <div className="font-semibold text-slate-900">{m.full_name}</div>
                  <div className="text-slate-500">{m.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {m.role}
                  </span>
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
                    {m.status}
                  </span>
                </div>
              </div>
            ))}
            {members.length === 0 && (
              <p className="p-5 text-center text-xs text-slate-400">No team members invited yet.</p>
            )}
          </div>
        </div>
      )}

      {/* 4. FOLLOW-UP REMINDERS */}
      {activeTab === 'followups' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            {['all', 'overdue', 'today', 'upcoming'].map((s) => (
              <button
                key={s}
                onClick={() => setFollowupScope(s)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                  followupScope === s
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 text-xs last:border-b-0"
              >
                <div>
                  <div className="font-semibold text-slate-900">Due: {r.due_date}</div>
                  <div className="text-slate-500">{r.note || 'Follow up with buyer'}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(1) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +1d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(3) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +3d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(7) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +7d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { status: 'done' })}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ))}
            {reminders.length === 0 && (
              <p className="p-5 text-center text-xs text-slate-400">
                No pending follow-up reminders in this view.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 5. BULK CSV IMPORT & EXPORT */}
      {activeTab === 'csv' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">Import Leads (CSV)</h3>
            <p className="text-xs text-slate-500">
              Columns supported: <code>name, phone, city, product, source</code>. Duplicate phone
              numbers are skipped automatically.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="block w-full text-xs text-slate-600"
            />
            {csvRows.length > 0 && (
              <button
                onClick={importCsvRows}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Import {csvRows.length} Leads
              </button>
            )}
            {csvSummary && (
              <p className="text-xs font-medium text-emerald-700">
                Inserted: {csvSummary.inserted} | Skipped duplicates:{' '}
                {csvSummary.skipped_duplicates}
              </p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">Export Leads (CSV / Excel)</h3>
            <p className="text-xs text-slate-500">
              Download all your leads, quote statuses, and follow-up dates in Excel-ready CSV
              format.
            </p>
            <a
              href={`${API_BASE}/api/crm/leads/export-csv?client_id=${encodeURIComponent(
                clientId || ''
              )}`}
              className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Download Leads CSV
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
